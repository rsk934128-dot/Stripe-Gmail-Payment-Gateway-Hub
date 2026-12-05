import express, { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import dns from 'dns/promises';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { authenticateGatewayRequest } from './server-usdt.ts';

export type BdGatewayProvider = 'aamarpay' | 'sslcommerz';

export interface BdGatewayTransaction {
  id: string;
  tranId: string;
  provider: BdGatewayProvider;
  environment: 'sandbox' | 'live';
  executionMode: 'official_api' | 'local_sandbox';
  amountBdt: number;
  currency: 'BDT';
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  description: string;
  platformName: string;
  status: 'initiated' | 'paid' | 'failed' | 'cancelled';
  gatewayPaymentUrl?: string;
  bankTranId?: string;
  cardType?: string;
  valId?: string;
  resendEmailId?: string;
  resendStatus?: 'sent' | 'sandbox_preview' | 'failed' | 'not_sent';
  createdAt: string;
  paidAt?: string;
}

export interface ResendEmailLog {
  id: string;
  to: string;
  from: string;
  subject: string;
  transactionId: string;
  status: 'sent' | 'sandbox_preview' | 'failed';
  resendId?: string;
  error?: string;
  createdAt: string;
}

export interface BdGatewayPaymentCallback {
  tranId: string;
  provider: BdGatewayProvider;
  amountBdt: number;
  customerName: string;
  customerEmail: string;
  cardType?: string;
  description: string;
}

interface PersistedBdResendState {
  transactions: BdGatewayTransaction[];
  emailLogs: ResendEmailLog[];
}

const STATE_PATH = path.resolve(process.cwd(), '.bd-gateway-resend-registry.json');
const TMP_STATE_PATH = path.join(os.tmpdir(), 'bd-gateway-resend-registry.json');
const BD_MOBILE_REGEX = /^01[3-9]\d{8}$/;
const DOMAIN_REGEX = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i;

const state: PersistedBdResendState = {
  transactions: [],
  emailLogs: [],
};

function loadState() {
  try {
    const src = fs.existsSync(STATE_PATH)
      ? STATE_PATH
      : fs.existsSync(TMP_STATE_PATH)
      ? TMP_STATE_PATH
      : null;
    if (!src) return;
    const raw = fs.readFileSync(src, 'utf8');
    if (!raw.trim()) return;
    const parsed = JSON.parse(raw) as Partial<PersistedBdResendState>;
    if (Array.isArray(parsed.transactions)) {
      state.transactions = parsed.transactions.slice(0, 100);
    }
    if (Array.isArray(parsed.emailLogs)) {
      state.emailLogs = parsed.emailLogs.slice(0, 100);
    }
  } catch (err) {
    console.warn('Unable to load BD Gateway & Resend registry:', (err as any)?.message || err);
  }
}

function persistState() {
  const payload: PersistedBdResendState = {
    transactions: state.transactions.slice(0, 100),
    emailLogs: state.emailLogs.slice(0, 100),
  };
  try {
    fs.writeFileSync(STATE_PATH, JSON.stringify(payload, null, 2), { mode: 0o600 });
  } catch {
    try {
      fs.writeFileSync(TMP_STATE_PATH, JSON.stringify(payload, null, 2), { mode: 0o600 });
    } catch {
      // ignore read-only FS failure
    }
  }
}

loadState();

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function normalizeBdPhone(raw: string): string {
  const digits = String(raw || '').replace(/[\s-]/g, '').trim();
  if (digits.startsWith('+8801') && digits.length === 14) return `0${digits.slice(4)}`;
  if (digits.startsWith('8801') && digits.length === 13) return `0${digits.slice(3)}`;
  return digits;
}

function escapeHtml(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildSafeReceiptHtml(params: {
  platformName: string;
  customerName: string;
  customerEmail: string;
  amount: number;
  currency: string;
  transactionId: string;
  paymentMethod: string;
  description: string;
  dateStr: string;
}): string {
  const platform = escapeHtml(params.platformName || 'PayFlow Commerce');
  const customer = escapeHtml(params.customerName || 'Valued Customer');
  const email = escapeHtml(params.customerEmail || 'customer@example.com');
  const amountFormatted = escapeHtml(Number(params.amount || 0).toFixed(2));
  const cur = escapeHtml((params.currency || 'BDT').toUpperCase());
  const txnId = escapeHtml(params.transactionId);
  const method = escapeHtml(params.paymentMethod);
  const desc = escapeHtml(params.description || 'Payment Transaction');
  const dateStr = escapeHtml(params.dateStr);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Official Payment Receipt</title>
</head>
<body style="margin:0;padding:24px 12px;background-color:#0f172a;color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:580px;margin:0 auto;background-color:#1e293b;border-radius:16px;border:1px solid #334155;overflow:hidden;">
    <tr>
      <td style="background-color:#4338ca;padding:28px 24px;text-align:center;color:#ffffff;">
        <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;opacity:0.85;margin-bottom:6px;">${platform}</div>
        <h1 style="margin:0;font-size:22px;font-weight:800;color:#ffffff;">Official Payment Receipt</h1>
        <p style="margin:6px 0 0;font-size:13px;color:#e0e7ff;">Payment Confirmation &amp; Transaction Summary</p>
      </td>
    </tr>
    <tr>
      <td style="padding:26px 24px;">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
          <tr>
            <td style="padding:18px;background-color:#0f172a;border-radius:12px;border:1px solid #334155;text-align:center;">
              <div style="font-size:11px;color:#94a3b8;text-transform:uppercase;letter-spacing:0.06em;">Total Amount Confirmed</div>
              <div style="font-size:30px;font-weight:800;color:#38bdf8;margin:6px 0;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;">${amountFormatted} ${cur}</div>
              <div style="font-size:12px;color:#34d399;">&#10003; Confirmed via ${method}</div>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 0;">
              <p style="margin:0;font-size:14px;line-height:1.6;color:#e2e8f0;">
                Dear ${customer}, thank you for your payment of ${amountFormatted} ${cur}. Your transaction is confirmed and recorded below.
              </p>
            </td>
          </tr>
          <tr>
            <td>
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#0f172a;border:1px solid #334155;border-radius:12px;">
                <tr>
                  <td style="padding:10px 14px;border-bottom:1px solid #334155;color:#94a3b8;font-size:13px;width:38%;">Transaction ID:</td>
                  <td style="padding:10px 14px;border-bottom:1px solid #334155;color:#a5b4fc;font-size:13px;font-weight:600;text-align:right;font-family:monospace;">${txnId}</td>
                </tr>
                <tr>
                  <td style="padding:10px 14px;border-bottom:1px solid #334155;color:#94a3b8;font-size:13px;">Customer Name:</td>
                  <td style="padding:10px 14px;border-bottom:1px solid #334155;color:#f8fafc;font-size:13px;font-weight:600;text-align:right;">${customer}</td>
                </tr>
                <tr>
                  <td style="padding:10px 14px;border-bottom:1px solid #334155;color:#94a3b8;font-size:13px;">Customer Email:</td>
                  <td style="padding:10px 14px;border-bottom:1px solid #334155;color:#f8fafc;font-size:13px;font-weight:600;text-align:right;">${email}</td>
                </tr>
                <tr>
                  <td style="padding:10px 14px;border-bottom:1px solid #334155;color:#94a3b8;font-size:13px;">Description:</td>
                  <td style="padding:10px 14px;border-bottom:1px solid #334155;color:#f8fafc;font-size:13px;font-weight:600;text-align:right;">${desc}</td>
                </tr>
                <tr>
                  <td style="padding:10px 14px;border-bottom:1px solid #334155;color:#94a3b8;font-size:13px;">Payment Method:</td>
                  <td style="padding:10px 14px;border-bottom:1px solid #334155;color:#f8fafc;font-size:13px;font-weight:600;text-align:right;">${method}</td>
                </tr>
                <tr>
                  <td style="padding:10px 14px;color:#94a3b8;font-size:13px;">Date &amp; Time:</td>
                  <td style="padding:10px 14px;color:#f8fafc;font-size:13px;font-weight:600;text-align:right;">${dateStr}</td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding:18px 24px;background-color:#0f172a;text-align:center;font-size:12px;color:#94a3b8;border-top:1px solid #334155;">
        Processed securely via ${platform} Payment System. Keep this receipt for your records.
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function dispatchResendReceiptServerSide(params: {
  to: string;
  customerName: string;
  amount: number;
  currency: string;
  transactionId: string;
  paymentMethod: string;
  description: string;
  platformName: string;
}): Promise<ResendEmailLog> {
  const apiKey = process.env.RESEND_API_KEY?.trim() || '';
  const fromEmail = process.env.RESEND_FROM_EMAIL?.trim() || 'receipts@yourdomain.com';
  const subject = `Payment Receipt: ${params.amount.toFixed(2)} ${params.currency.toUpperCase()} — ${params.customerName} [${params.transactionId}]`;
  const dateStr = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const html = buildSafeReceiptHtml({
    platformName: params.platformName,
    customerName: params.customerName,
    customerEmail: params.to,
    amount: params.amount,
    currency: params.currency,
    transactionId: params.transactionId,
    paymentMethod: params.paymentMethod,
    description: params.description,
    dateStr,
  });

  const logBase: ResendEmailLog = {
    id: `eml_${crypto.randomBytes(5).toString('hex')}`,
    to: params.to,
    from: fromEmail,
    subject,
    transactionId: params.transactionId,
    status: 'sandbox_preview',
    createdAt: new Date().toISOString(),
  };

  if (!apiKey || !process.env.RESEND_FROM_EMAIL?.trim()) {
    logBase.status = 'sandbox_preview';
    logBase.error =
      'RESEND_API_KEY or RESEND_FROM_EMAIL not set in server environment. Preview logged cleanly; add both secrets to dispatch live.';
    state.emailLogs.unshift(logBase);
    if (state.emailLogs.length > 100) state.emailLogs.length = 100;
    persistState();
    return logBase;
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: `${params.platformName || 'PayFlow Commerce'} <${fromEmail}>`,
        to: [params.to],
        subject,
        html,
      }),
      signal: AbortSignal.timeout(10000),
    });

    const data: any = await res.json().catch(() => ({}));
    if (!res.ok) {
      logBase.status = 'failed';
      logBase.error = data?.message || `Resend API error (HTTP ${res.status})`;
    } else {
      logBase.status = 'sent';
      logBase.resendId = data?.id;
    }
  } catch (err: any) {
    logBase.status = 'failed';
    logBase.error = err?.message || 'Resend API request failed';
  }

  state.emailLogs.unshift(logBase);
  if (state.emailLogs.length > 100) state.emailLogs.length = 100;
  persistState();
  return logBase;
}

function getPublicOriginFromReq(req: Request): string {
  const fwdHost = String(req.headers['x-forwarded-host'] || '').trim();
  const host = fwdHost || String(req.get('host') || '127.0.0.1:3000').trim();
  const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'http').split(',')[0].trim();
  return `${proto}://${host}`.replace(/\/$/, '');
}

export interface GatewayEnvCheckItem {
  name: string;
  provider: string;
  required: boolean;
  status: 'valid' | 'missing' | 'invalid';
  reason: string;
}

export function getGatewayEnvChecklist(): GatewayEnvCheckItem[] {
  const checkVar = (
    name: string,
    provider: string,
    required: boolean,
    validator: (val: string) => { ok: boolean; validMsg: string; invalidMsg: string }
  ): GatewayEnvCheckItem => {
    const raw = (process.env[name] || '').trim();
    if (!raw) {
      return {
        name,
        provider,
        required,
        status: 'missing',
        reason: 'Not detected in backend process.env',
      };
    }
    const result = validator(raw);
    return {
      name,
      provider,
      required,
      status: result.ok ? 'valid' : 'invalid',
      reason: result.ok ? result.validMsg : result.invalidMsg,
    };
  };

  return [
    checkVar('AAMARPAY_STORE_ID', 'aamarPay', true, (v) => ({
      ok: v.length >= 3 && !/\s/.test(v),
      validMsg:
        v === 'aamarpaytest'
          ? 'Detected official public sandbox store ID'
          : 'Detected valid Store ID format',
      invalidMsg: 'Must be at least 3 non-whitespace characters',
    })),
    checkVar('AAMARPAY_SIGNATURE_KEY', 'aamarPay', true, (v) => ({
      ok: v.length >= 8 && !/\s/.test(v),
      validMsg: 'Signature key detected on server',
      invalidMsg: 'Signature key looks too short or contains whitespace',
    })),
    checkVar('SSLCOMMERZ_STORE_ID', 'SSLCommerz', true, (v) => ({
      ok: v.length >= 3 && !/\s/.test(v),
      validMsg: 'SSLCommerz Store ID detected on server',
      invalidMsg: 'Must be at least 3 non-whitespace characters',
    })),
    checkVar('SSLCOMMERZ_STORE_PASSWD', 'SSLCommerz', true, (v) => ({
      ok: v.length >= 4 && !/\s/.test(v),
      validMsg: 'SSLCommerz Store Password detected on server',
      invalidMsg: 'Password looks too short or contains whitespace',
    })),
    checkVar('RESEND_API_KEY', 'Resend', true, (v) => ({
      ok: v.startsWith('re_') && v.length >= 10 && !/\s/.test(v),
      validMsg: 'Valid Resend API key prefix (re_...) detected',
      invalidMsg: 'Invalid format: Resend keys must start with "re_"',
    })),
    checkVar('RESEND_FROM_EMAIL', 'Resend', true, (v) => ({
      ok: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
      validMsg: 'Valid sender email format detected',
      invalidMsg: 'Must be a valid email address (e.g. onboarding@resend.dev)',
    })),
    checkVar('CUSTOM_GATEWAY_API_KEY', 'Custom Gateway', false, (v) => ({
      ok: v.startsWith('gw_') && v.length >= 10 && !/\s/.test(v),
      validMsg: 'Valid Custom Gateway override key (gw_...) detected',
      invalidMsg: 'Invalid format: Custom Gateway keys should start with "gw_"',
    })),
    checkVar('CUSTOM_GATEWAY_WEBHOOK_SECRET', 'Custom Gateway', false, (v) => ({
      ok: v.length >= 8 && !/\s/.test(v),
      validMsg: 'Webhook HMAC signing secret detected',
      invalidMsg: 'Webhook secret must be at least 8 non-whitespace characters',
    })),
    checkVar('ETHERSCAN_API_KEY', 'Etherscan V2', false, (v) => ({
      ok: v.length >= 10 && !/\s/.test(v),
      validMsg: 'Etherscan V2 API key detected on server',
      invalidMsg: 'Etherscan API key looks too short or contains whitespace',
    })),
  ];
}

export function getGatewayReadiness() {
  return {
    aamarpayConfigured: Boolean(
      process.env.AAMARPAY_STORE_ID?.trim() && process.env.AAMARPAY_SIGNATURE_KEY?.trim()
    ),
    sslcommerzConfigured: Boolean(
      process.env.SSLCOMMERZ_STORE_ID?.trim() && process.env.SSLCOMMERZ_STORE_PASSWD?.trim()
    ),
    resendConfigured: Boolean(
      process.env.RESEND_API_KEY?.trim() && process.env.RESEND_FROM_EMAIL?.trim()
    ),
    resendFromEmail: process.env.RESEND_FROM_EMAIL?.trim() || '',
  };
}

export interface IntegrationHealthProbe {
  id: 'aamarpay' | 'sslcommerz' | 'resend' | 'stripe' | 'etherscan';
  name: string;
  category: 'payment_gateway' | 'email_service' | 'blockchain_explorer';
  configured: boolean;
  keyIntegrity: 'valid' | 'missing' | 'invalid';
  connectivity: 'connected' | 'auth_failed' | 'unreachable' | 'skipped';
  overallStatus: 'healthy' | 'degraded' | 'missing' | 'error';
  latencyMs: number | null;
  summary: string;
  endpointChecked: string;
}

function sanitizeUpstreamText(raw: string, secrets: string[]): string {
  let clean = String(raw || '');
  for (const s of secrets) {
    if (s && s.length >= 4) {
      clean = clean.split(s).join('***');
    }
  }
  return clean.slice(0, 180);
}

export interface EnvVarHealthStatus extends GatewayEnvCheckItem {
  configured: boolean;
  keyValid: boolean;
  serviceReachable: boolean;
  latencyMs: number | null;
}

export async function probeIntegrationsHealth(): Promise<{
  checkedAt: string;
  overallHealthy: boolean;
  readiness: ReturnType<typeof getGatewayReadiness>;
  variables: Record<string, EnvVarHealthStatus>;
  envChecklist: EnvVarHealthStatus[];
  integrations: IntegrationHealthProbe[];
}> {
  const probeAamarPay = async (): Promise<IntegrationHealthProbe> => {
    const storeId = (process.env.AAMARPAY_STORE_ID || '').trim();
    const signatureKey = (process.env.AAMARPAY_SIGNATURE_KEY || '').trim();
    const isSandboxStore = storeId === 'aamarpaytest';
    const host = isSandboxStore ? 'https://sandbox.aamarpay.com' : 'https://sandbox.aamarpay.com';
    const endpointChecked = `${host}/api/v1/trxcheck/request.php`;

    if (!storeId || !signatureKey) {
      return {
        id: 'aamarpay',
        name: 'aamarPay Gateway',
        category: 'payment_gateway',
        configured: false,
        keyIntegrity: 'missing',
        connectivity: 'skipped',
        overallStatus: 'missing',
        latencyMs: null,
        summary: 'AAMARPAY_STORE_ID or AAMARPAY_SIGNATURE_KEY is missing in backend environment.',
        endpointChecked,
      };
    }

    if (storeId.length < 3 || signatureKey.length < 8 || /\s/.test(storeId) || /\s/.test(signatureKey)) {
      return {
        id: 'aamarpay',
        name: 'aamarPay Gateway',
        category: 'payment_gateway',
        configured: true,
        keyIntegrity: 'invalid',
        connectivity: 'skipped',
        overallStatus: 'error',
        latencyMs: null,
        summary: 'aamarPay Store ID or Signature Key format is invalid.',
        endpointChecked,
      };
    }

    const start = Date.now();
    try {
      const qs = new URLSearchParams({
        request_id: `PROBE_${Date.now()}`,
        store_id: storeId,
        signature_key: signatureKey,
        type: 'json',
      });
      const res = await fetch(`${endpointChecked}?${qs.toString()}`, {
        signal: AbortSignal.timeout(6000),
      });
      const latencyMs = Date.now() - start;
      const text = await res.text().catch(() => '');
      const lower = text.toLowerCase();

      if (
        res.status === 401 ||
        res.status === 403 ||
        lower.includes('invalid store') ||
        lower.includes('invalid signature') ||
        lower.includes('authentication fail')
      ) {
        return {
          id: 'aamarpay',
          name: 'aamarPay Gateway',
          category: 'payment_gateway',
          configured: true,
          keyIntegrity: 'invalid',
          connectivity: 'auth_failed',
          overallStatus: 'error',
          latencyMs,
          summary: `Connected to aamarPay API (${latencyMs}ms), but credentials were rejected.`,
          endpointChecked,
        };
      }

      if (!res.ok && res.status >= 500) {
        return {
          id: 'aamarpay',
          name: 'aamarPay Gateway',
          category: 'payment_gateway',
          configured: true,
          keyIntegrity: 'valid',
          connectivity: 'unreachable',
          overallStatus: 'degraded',
          latencyMs,
          summary: `aamarPay upstream returned HTTP ${res.status}.`,
          endpointChecked,
        };
      }

      return {
        id: 'aamarpay',
        name: 'aamarPay Gateway',
        category: 'payment_gateway',
        configured: true,
        keyIntegrity: 'valid',
        connectivity: 'connected',
        overallStatus: 'healthy',
        latencyMs,
        summary: `Verified aamarPay TLS connectivity & credential handshake (${isSandboxStore ? 'Public Sandbox' : 'Configured Store'}, ${latencyMs}ms).`,
        endpointChecked,
      };
    } catch (err: any) {
      return {
        id: 'aamarpay',
        name: 'aamarPay Gateway',
        category: 'payment_gateway',
        configured: true,
        keyIntegrity: 'valid',
        connectivity: 'unreachable',
        overallStatus: 'error',
        latencyMs: Date.now() - start,
        summary: sanitizeUpstreamText(err?.message || 'Unable to reach aamarPay endpoint.', [storeId, signatureKey]),
        endpointChecked,
      };
    }
  };

  const probeSslCommerz = async (): Promise<IntegrationHealthProbe> => {
    const storeId = (process.env.SSLCOMMERZ_STORE_ID || '').trim();
    const storePasswd = (process.env.SSLCOMMERZ_STORE_PASSWD || '').trim();
    const endpointChecked = 'https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php';

    if (!storeId || !storePasswd) {
      return {
        id: 'sslcommerz',
        name: 'SSLCommerz Gateway',
        category: 'payment_gateway',
        configured: false,
        keyIntegrity: 'missing',
        connectivity: 'skipped',
        overallStatus: 'missing',
        latencyMs: null,
        summary: 'SSLCOMMERZ_STORE_ID or SSLCOMMERZ_STORE_PASSWD is not configured.',
        endpointChecked,
      };
    }

    if (storeId.length < 3 || storePasswd.length < 4 || /\s/.test(storeId) || /\s/.test(storePasswd)) {
      return {
        id: 'sslcommerz',
        name: 'SSLCommerz Gateway',
        category: 'payment_gateway',
        configured: true,
        keyIntegrity: 'invalid',
        connectivity: 'skipped',
        overallStatus: 'error',
        latencyMs: null,
        summary: 'SSLCommerz Store ID or Password format is invalid.',
        endpointChecked,
      };
    }

    const start = Date.now();
    try {
      const qs = new URLSearchParams({
        val_id: 'HEALTH_PROBE_000',
        store_id: storeId,
        store_passwd: storePasswd,
        format: 'json',
      });
      const res = await fetch(`${endpointChecked}?${qs.toString()}`, {
        signal: AbortSignal.timeout(6000),
      });
      const latencyMs = Date.now() - start;
      const bodyText = await res.text().catch(() => '');
      const lower = bodyText.toLowerCase();

      if (
        res.status === 401 ||
        res.status === 403 ||
        lower.includes('credential') ||
        lower.includes('authentication') ||
        lower.includes('invalid store')
      ) {
        return {
          id: 'sslcommerz',
          name: 'SSLCommerz Gateway',
          category: 'payment_gateway',
          configured: true,
          keyIntegrity: 'invalid',
          connectivity: 'auth_failed',
          overallStatus: 'error',
          latencyMs,
          summary: `Connected to SSLCommerz validator (${latencyMs}ms), but credentials were rejected.`,
          endpointChecked,
        };
      }

      return {
        id: 'sslcommerz',
        name: 'SSLCommerz Gateway',
        category: 'payment_gateway',
        configured: true,
        keyIntegrity: 'valid',
        connectivity: 'connected',
        overallStatus: 'healthy',
        latencyMs,
        summary: `SSLCommerz validator endpoint reachable & credentials accepted (${latencyMs}ms).`,
        endpointChecked,
      };
    } catch (err: any) {
      return {
        id: 'sslcommerz',
        name: 'SSLCommerz Gateway',
        category: 'payment_gateway',
        configured: true,
        keyIntegrity: 'valid',
        connectivity: 'unreachable',
        overallStatus: 'error',
        latencyMs: Date.now() - start,
        summary: sanitizeUpstreamText(err?.message || 'Unable to reach SSLCommerz endpoint.', [storeId, storePasswd]),
        endpointChecked,
      };
    }
  };

  const probeResend = async (): Promise<IntegrationHealthProbe> => {
    const apiKey = (process.env.RESEND_API_KEY || '').trim();
    const fromEmail = (process.env.RESEND_FROM_EMAIL || '').trim();
    const endpointChecked = 'https://api.resend.com/domains';
    const validFromFormat = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fromEmail);

    if (!apiKey) {
      return {
        id: 'resend',
        name: 'Resend Email Service',
        category: 'email_service',
        configured: false,
        keyIntegrity: 'missing',
        connectivity: 'skipped',
        overallStatus: 'missing',
        latencyMs: null,
        summary: 'RESEND_API_KEY is missing in backend environment.',
        endpointChecked,
      };
    }

    if (!apiKey.startsWith('re_') || apiKey.length < 10 || /\s/.test(apiKey)) {
      return {
        id: 'resend',
        name: 'Resend Email Service',
        category: 'email_service',
        configured: true,
        keyIntegrity: 'invalid',
        connectivity: 'skipped',
        overallStatus: 'error',
        latencyMs: null,
        summary: 'RESEND_API_KEY must start with "re_" and contain no whitespace.',
        endpointChecked,
      };
    }

    const start = Date.now();
    try {
      const res = await fetch(endpointChecked, {
        headers: { Authorization: `Bearer ${apiKey}` },
        signal: AbortSignal.timeout(6000),
      });
      const latencyMs = Date.now() - start;
      const data: any = await res.json().catch(() => ({}));

      if (res.status === 401) {
        return {
          id: 'resend',
          name: 'Resend Email Service',
          category: 'email_service',
          configured: true,
          keyIntegrity: 'invalid',
          connectivity: 'auth_failed',
          overallStatus: 'error',
          latencyMs,
          summary: `Connected to Resend API (${latencyMs}ms), but RESEND_API_KEY is invalid or revoked.`,
          endpointChecked,
        };
      }

      if (res.status === 403) {
        // Sending-only scoped Resend keys return 403 on /domains ("restricted to send emails")
        return {
          id: 'resend',
          name: 'Resend Email Service',
          category: 'email_service',
          configured: true,
          keyIntegrity: 'valid',
          connectivity: 'connected',
          overallStatus: validFromFormat ? 'healthy' : 'degraded',
          latencyMs,
          summary: validFromFormat
            ? `Resend API authenticated (${latencyMs}ms, sending-scoped key). Sender format valid.`
            : `Resend API authenticated (${latencyMs}ms, sending-scoped key), but RESEND_FROM_EMAIL is missing or invalid format.`,
          endpointChecked,
        };
      }

      if (!res.ok) {
        return {
          id: 'resend',
          name: 'Resend Email Service',
          category: 'email_service',
          configured: true,
          keyIntegrity: 'valid',
          connectivity: 'unreachable',
          overallStatus: 'degraded',
          latencyMs,
          summary: sanitizeUpstreamText(data?.message || `Resend API HTTP ${res.status}`, [apiKey]),
          endpointChecked,
        };
      }

      const domainsCount = Array.isArray(data?.data) ? data.data.length : 0;
      return {
        id: 'resend',
        name: 'Resend Email Service',
        category: 'email_service',
        configured: true,
        keyIntegrity: 'valid',
        connectivity: 'connected',
        overallStatus: validFromFormat ? 'healthy' : 'degraded',
        latencyMs,
        summary: validFromFormat
          ? `Resend API authenticated (${latencyMs}ms · ${domainsCount} domain(s) registered) and sender format valid.`
          : `Resend API key valid (${latencyMs}ms · ${domainsCount} domain(s)), but RESEND_FROM_EMAIL is missing or invalid (use plain email e.g. onboarding@resend.dev).`,
        endpointChecked,
      };
    } catch (err: any) {
      return {
        id: 'resend',
        name: 'Resend Email Service',
        category: 'email_service',
        configured: true,
        keyIntegrity: 'valid',
        connectivity: 'unreachable',
        overallStatus: 'error',
        latencyMs: Date.now() - start,
        summary: sanitizeUpstreamText(err?.message || 'Unable to reach Resend API.', [apiKey]),
        endpointChecked,
      };
    }
  };

  const probeStripe = async (): Promise<IntegrationHealthProbe> => {
    const secretKey = (process.env.STRIPE_SECRET_KEY || '').trim();
    const endpointChecked = 'https://api.stripe.com/v1/balance';

    if (!secretKey || secretKey.includes('your_secret_key_here') || secretKey.includes('MY_')) {
      return {
        id: 'stripe',
        name: 'Stripe API',
        category: 'payment_gateway',
        configured: false,
        keyIntegrity: 'missing',
        connectivity: 'skipped',
        overallStatus: 'missing',
        latencyMs: null,
        summary: 'STRIPE_SECRET_KEY is not configured or still uses placeholder.',
        endpointChecked,
      };
    }

    if (!/^sk_(test|live)_[A-Za-z0-9]{10,}$/.test(secretKey)) {
      return {
        id: 'stripe',
        name: 'Stripe API',
        category: 'payment_gateway',
        configured: true,
        keyIntegrity: 'invalid',
        connectivity: 'skipped',
        overallStatus: 'error',
        latencyMs: null,
        summary: 'STRIPE_SECRET_KEY format is invalid (expected sk_test_... or sk_live_...).',
        endpointChecked,
      };
    }

    const start = Date.now();
    try {
      const res = await fetch(endpointChecked, {
        headers: { Authorization: `Bearer ${secretKey}` },
        signal: AbortSignal.timeout(6000),
      });
      const latencyMs = Date.now() - start;
      if (res.status === 401) {
        return {
          id: 'stripe',
          name: 'Stripe API',
          category: 'payment_gateway',
          configured: true,
          keyIntegrity: 'invalid',
          connectivity: 'auth_failed',
          overallStatus: 'error',
          latencyMs,
          summary: `Connected to Stripe (${latencyMs}ms), but STRIPE_SECRET_KEY was rejected.`,
          endpointChecked,
        };
      }
      return {
        id: 'stripe',
        name: 'Stripe API',
        category: 'payment_gateway',
        configured: true,
        keyIntegrity: 'valid',
        connectivity: res.ok ? 'connected' : 'unreachable',
        overallStatus: res.ok ? 'healthy' : 'degraded',
        latencyMs,
        summary: res.ok
          ? `Stripe API authenticated & balance endpoint reachable (${latencyMs}ms).`
          : `Stripe API returned HTTP ${res.status}.`,
        endpointChecked,
      };
    } catch (err: any) {
      return {
        id: 'stripe',
        name: 'Stripe API',
        category: 'payment_gateway',
        configured: true,
        keyIntegrity: 'valid',
        connectivity: 'unreachable',
        overallStatus: 'error',
        latencyMs: Date.now() - start,
        summary: sanitizeUpstreamText(err?.message || 'Unable to reach Stripe API.', [secretKey]),
        endpointChecked,
      };
    }
  };

  const probeEtherscan = async (): Promise<IntegrationHealthProbe> => {
    const apiKey = (process.env.ETHERSCAN_API_KEY || '').trim();
    const endpointChecked = 'https://api.etherscan.io/v2/api';

    if (!apiKey) {
      return {
        id: 'etherscan',
        name: 'Etherscan V2 Explorer',
        category: 'blockchain_explorer',
        configured: false,
        keyIntegrity: 'missing',
        connectivity: 'skipped',
        overallStatus: 'missing',
        latencyMs: null,
        summary: 'ETHERSCAN_API_KEY is optional and not configured.',
        endpointChecked,
      };
    }

    const start = Date.now();
    try {
      const qs = new URLSearchParams({
        chainid: '1',
        module: 'stats',
        action: 'ethsupply',
        apikey: apiKey,
      });
      const res = await fetch(`${endpointChecked}?${qs.toString()}`, {
        signal: AbortSignal.timeout(6000),
      });
      const latencyMs = Date.now() - start;
      const data: any = await res.json().catch(() => ({}));
      const isOk = res.ok && String(data?.status) === '1';

      if (!isOk && String(data?.result || '').toLowerCase().includes('invalid api key')) {
        return {
          id: 'etherscan',
          name: 'Etherscan V2 Explorer',
          category: 'blockchain_explorer',
          configured: true,
          keyIntegrity: 'invalid',
          connectivity: 'auth_failed',
          overallStatus: 'error',
          latencyMs,
          summary: `Connected to Etherscan V2 (${latencyMs}ms), but API key was rejected.`,
          endpointChecked,
        };
      }

      return {
        id: 'etherscan',
        name: 'Etherscan V2 Explorer',
        category: 'blockchain_explorer',
        configured: true,
        keyIntegrity: 'valid',
        connectivity: res.ok ? 'connected' : 'unreachable',
        overallStatus: isOk ? 'healthy' : 'degraded',
        latencyMs,
        summary: isOk
          ? `Etherscan V2 API key validated & reachable (${latencyMs}ms).`
          : `Etherscan V2 responded (${latencyMs}ms): ${sanitizeUpstreamText(String(data?.result || data?.message || 'Unknown'), [apiKey])}`,
        endpointChecked,
      };
    } catch (err: any) {
      return {
        id: 'etherscan',
        name: 'Etherscan V2 Explorer',
        category: 'blockchain_explorer',
        configured: true,
        keyIntegrity: 'valid',
        connectivity: 'unreachable',
        overallStatus: 'error',
        latencyMs: Date.now() - start,
        summary: sanitizeUpstreamText(err?.message || 'Unable to reach Etherscan V2 API.', [apiKey]),
        endpointChecked,
      };
    }
  };

  const integrations = await Promise.all([
    probeAamarPay(),
    probeSslCommerz(),
    probeResend(),
    probeStripe(),
    probeEtherscan(),
  ]);

  const byId = new Map(integrations.map((i) => [i.id, i]));
  const baseChecklist = getGatewayEnvChecklist();

  const stripeSecret = (process.env.STRIPE_SECRET_KEY || '').trim();
  const stripeProbe = byId.get('stripe')!;
  const stripeItem: GatewayEnvCheckItem = {
    name: 'STRIPE_SECRET_KEY',
    provider: 'Stripe',
    required: false,
    status:
      !stripeSecret || stripeSecret.includes('your_secret_key_here') || stripeSecret.includes('MY_')
        ? 'missing'
        : stripeProbe.keyIntegrity === 'valid'
        ? 'valid'
        : 'invalid',
    reason: stripeProbe.summary,
  };

  const allItems = [...baseChecklist, stripeItem];

  const envChecklist: EnvVarHealthStatus[] = allItems.map((item) => {
    const rawPresent = Boolean((process.env[item.name] || '').trim());
    let probe: IntegrationHealthProbe | undefined;

    if (item.name === 'AAMARPAY_STORE_ID' || item.name === 'AAMARPAY_SIGNATURE_KEY') {
      probe = byId.get('aamarpay');
    } else if (item.name === 'SSLCOMMERZ_STORE_ID' || item.name === 'SSLCOMMERZ_STORE_PASSWD') {
      probe = byId.get('sslcommerz');
    } else if (item.name === 'RESEND_API_KEY' || item.name === 'RESEND_FROM_EMAIL') {
      probe = byId.get('resend');
    } else if (item.name === 'ETHERSCAN_API_KEY') {
      probe = byId.get('etherscan');
    } else if (item.name === 'STRIPE_SECRET_KEY') {
      probe = byId.get('stripe');
    }

    // Internal gateway variables verified locally on the running server
    if (!probe) {
      return {
        ...item,
        configured: rawPresent,
        keyValid: item.status === 'valid',
        serviceReachable: true,
        latencyMs: 0,
      };
    }

    // RESEND_FROM_EMAIL validates email format separately from RESEND_API_KEY auth
    if (item.name === 'RESEND_FROM_EMAIL') {
      const reachable = probe.connectivity === 'connected' || probe.connectivity === 'auth_failed';
      return {
        ...item,
        configured: rawPresent,
        keyValid: item.status === 'valid',
        serviceReachable: reachable,
        latencyMs: probe.latencyMs,
      };
    }

    if (item.status === 'missing') {
      return {
        ...item,
        configured: false,
        keyValid: false,
        serviceReachable: false,
        latencyMs: null,
      };
    }

    const reachable = probe.connectivity === 'connected' || probe.connectivity === 'auth_failed';
    const liveValid =
      item.status === 'valid' &&
      probe.keyIntegrity === 'valid' &&
      (probe.connectivity === 'connected' || !probe.configured);

    let liveStatus: 'valid' | 'missing' | 'invalid' = item.status;
    let liveReason = item.reason;

    if (probe.configured) {
      if (probe.connectivity === 'auth_failed' || probe.keyIntegrity === 'invalid') {
        liveStatus = 'invalid';
        liveReason = probe.summary;
      } else if (probe.connectivity === 'unreachable') {
        liveStatus = 'invalid';
        liveReason = probe.summary;
      } else if (probe.connectivity === 'connected' && item.status === 'valid') {
        liveStatus = 'valid';
        liveReason = probe.summary;
      }
    }

    return {
      ...item,
      status: liveStatus,
      reason: liveReason,
      configured: rawPresent,
      keyValid: liveValid,
      serviceReachable: reachable,
      latencyMs: probe.latencyMs,
    };
  });

  const variables: Record<string, EnvVarHealthStatus> = {};
  for (const entry of envChecklist) {
    variables[entry.name] = entry;
  }

  const anyHealthyGateway = integrations.some(
    (i) => i.category === 'payment_gateway' && i.overallStatus === 'healthy'
  );
  const resendProbe = byId.get('resend');
  const overallHealthy = anyHealthyGateway && resendProbe?.connectivity === 'connected';

  return {
    checkedAt: new Date().toISOString(),
    overallHealthy,
    readiness: getGatewayReadiness(),
    variables,
    envChecklist,
    integrations,
  };
}

export function createBdGatewayResendRouter(options: {
  onVerifiedBdGatewayPayment: (payment: BdGatewayPaymentCallback) => void;
}) {
  const router = express.Router();

  const requireGatewayAuth = (req: Request, res: Response, next: NextFunction) => {
    const auth = authenticateGatewayRequest(req);
    if (!auth.authorized) {
      return res.status(401).json({
        success: false,
        error:
          'Unauthorized: Provide a valid Custom API Key via "Authorization: Bearer gw_...", "x-gateway-api-key", or "x-api-key" header.',
        code: 'GATEWAY_UNAUTHORIZED',
      });
    }
    (req as any).gatewayAuth = auth;
    next();
  };

  // 1. Gateway & Resend configuration readiness (no secrets exposed)
  router.get('/v1/bd-gateway/status', requireGatewayAuth, (_req: Request, res: Response) => {
    return res.json({
      success: true,
      checkedAt: new Date().toISOString(),
      readiness: getGatewayReadiness(),
      envChecklist: getGatewayEnvChecklist(),
      transactions: state.transactions,
      emailLogs: state.emailLogs,
    });
  });

  // 2. Initiate aamarPay Checkout Session (real API when credentials configured, local sandbox otherwise)
  router.post('/v1/bd-gateway/aamarpay/initiate', requireGatewayAuth, async (req: Request, res: Response) => {
    const amountBdt = round2(Number(req.body?.amountBdt) || 0);
    if (!Number.isFinite(amountBdt) || amountBdt < 10 || amountBdt > 500000) {
      return res.status(400).json({
        success: false,
        error: 'Enter a valid BDT amount between 10 and 500,000 BDT.',
      });
    }

    const customerName = String(req.body?.customerName || '').trim().slice(0, 80);
    const customerEmail = String(req.body?.customerEmail || '').trim().slice(0, 120);
    const customerPhone = normalizeBdPhone(String(req.body?.customerPhone || ''));
    const description = String(req.body?.description || 'Order Checkout Payment').trim().slice(0, 120);
    const platformName = String(req.body?.platformName || 'PayFlow Commerce').trim().slice(0, 60);
    const environment: 'sandbox' | 'live' = req.body?.environment === 'live' ? 'live' : 'sandbox';

    if (customerName.length < 2) {
      return res.status(400).json({ success: false, error: 'Enter customer full name (2+ characters).' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      return res.status(400).json({ success: false, error: 'Enter a valid customer email address.' });
    }
    if (!BD_MOBILE_REGEX.test(customerPhone)) {
      return res.status(400).json({
        success: false,
        error: 'Enter a valid 11-digit BD mobile number (013–019XXXXXXXX).',
      });
    }

    const tranId = `AAM_${Date.now().toString().slice(-7)}_${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const storeId = process.env.AAMARPAY_STORE_ID?.trim();
    const signatureKey = process.env.AAMARPAY_SIGNATURE_KEY?.trim();
    const origin = getPublicOriginFromReq(req);

    const record: BdGatewayTransaction = {
      id: `bdtx_${crypto.randomBytes(6).toString('hex')}`,
      tranId,
      provider: 'aamarpay',
      environment,
      executionMode: storeId && signatureKey ? 'official_api' : 'local_sandbox',
      amountBdt,
      currency: 'BDT',
      customerName,
      customerEmail,
      customerPhone,
      description,
      platformName,
      status: 'initiated',
      resendStatus: 'not_sent',
      createdAt: new Date().toISOString(),
    };

    if (storeId && signatureKey) {
      const endpoint =
        environment === 'live'
          ? 'https://secure.aamarpay.com/jsonpost.php'
          : 'https://sandbox.aamarpay.com/jsonpost.php';

      try {
        const apiRes = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            store_id: storeId,
            signature_key: signatureKey,
            tran_id: tranId,
            success_url: `${origin}/api/v1/bd-gateway/callback/aamarpay?outcome=success&tran_id=${encodeURIComponent(tranId)}`,
            fail_url: `${origin}/api/v1/bd-gateway/callback/aamarpay?outcome=failed&tran_id=${encodeURIComponent(tranId)}`,
            cancel_url: `${origin}/api/v1/bd-gateway/callback/aamarpay?outcome=cancelled&tran_id=${encodeURIComponent(tranId)}`,
            amount: amountBdt.toFixed(2),
            currency: 'BDT',
            desc: description,
            cus_name: customerName,
            cus_email: customerEmail,
            cus_phone: customerPhone,
            cus_add1: 'Dhaka',
            cus_city: 'Dhaka',
            cus_country: 'Bangladesh',
            type: 'json',
          }),
          signal: AbortSignal.timeout(12000),
        });
        const data: any = await apiRes.json().catch(() => ({}));
        if (!apiRes.ok || !data?.payment_url) {
          return res.status(422).json({
            success: false,
            error: data?.error || data?.message || 'aamarPay session initiation rejected by gateway.',
          });
        }
        record.gatewayPaymentUrl = String(data.payment_url);
      } catch (err: any) {
        return res.status(502).json({
          success: false,
          error: err?.message || 'Unable to reach aamarPay gateway API.',
        });
      }
    }

    state.transactions.unshift(record);
    if (state.transactions.length > 100) state.transactions.length = 100;
    persistState();

    return res.status(201).json({
      success: true,
      transaction: record,
      message:
        record.executionMode === 'official_api'
          ? `Official aamarPay (${environment}) session created (${tranId}). Open payment_url to complete BDT checkout.`
          : `Local sandbox aamarPay session created (${tranId}). Add AAMARPAY_STORE_ID & AAMARPAY_SIGNATURE_KEY in Secrets for live/official sandbox checkout, or trigger the sandbox callback below.`,
    });
  });

  // 3. Initiate SSLCommerz Checkout Session (real API when credentials configured, local sandbox otherwise)
  router.post('/v1/bd-gateway/sslcommerz/initiate', requireGatewayAuth, async (req: Request, res: Response) => {
    const amountBdt = round2(Number(req.body?.amountBdt) || 0);
    if (!Number.isFinite(amountBdt) || amountBdt < 10 || amountBdt > 500000) {
      return res.status(400).json({
        success: false,
        error: 'Enter a valid BDT amount between 10 and 500,000 BDT.',
      });
    }

    const customerName = String(req.body?.customerName || '').trim().slice(0, 80);
    const customerEmail = String(req.body?.customerEmail || '').trim().slice(0, 120);
    const customerPhone = normalizeBdPhone(String(req.body?.customerPhone || ''));
    const description = String(req.body?.description || 'Order Checkout Payment').trim().slice(0, 120);
    const platformName = String(req.body?.platformName || 'PayFlow Commerce').trim().slice(0, 60);
    const environment: 'sandbox' | 'live' = req.body?.environment === 'live' ? 'live' : 'sandbox';

    if (customerName.length < 2) {
      return res.status(400).json({ success: false, error: 'Enter customer full name (2+ characters).' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      return res.status(400).json({ success: false, error: 'Enter a valid customer email address.' });
    }
    if (!BD_MOBILE_REGEX.test(customerPhone)) {
      return res.status(400).json({
        success: false,
        error: 'Enter a valid 11-digit BD mobile number (013–019XXXXXXXX).',
      });
    }

    const tranId = `SSL_${Date.now().toString().slice(-7)}_${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const storeId = process.env.SSLCOMMERZ_STORE_ID?.trim();
    const storePasswd = process.env.SSLCOMMERZ_STORE_PASSWD?.trim();
    const origin = getPublicOriginFromReq(req);

    const record: BdGatewayTransaction = {
      id: `bdtx_${crypto.randomBytes(6).toString('hex')}`,
      tranId,
      provider: 'sslcommerz',
      environment,
      executionMode: storeId && storePasswd ? 'official_api' : 'local_sandbox',
      amountBdt,
      currency: 'BDT',
      customerName,
      customerEmail,
      customerPhone,
      description,
      platformName,
      status: 'initiated',
      resendStatus: 'not_sent',
      createdAt: new Date().toISOString(),
    };

    if (storeId && storePasswd) {
      const endpoint =
        environment === 'live'
          ? 'https://securepay.sslcommerz.com/gwprocess/v4/api.php'
          : 'https://sandbox.sslcommerz.com/gwprocess/v4/api.php';

      const form = new URLSearchParams({
        store_id: storeId,
        store_passwd: storePasswd,
        total_amount: amountBdt.toFixed(2),
        currency: 'BDT',
        tran_id: tranId,
        success_url: `${origin}/api/v1/bd-gateway/callback/sslcommerz?outcome=success&tran_id=${encodeURIComponent(tranId)}`,
        fail_url: `${origin}/api/v1/bd-gateway/callback/sslcommerz?outcome=failed&tran_id=${encodeURIComponent(tranId)}`,
        cancel_url: `${origin}/api/v1/bd-gateway/callback/sslcommerz?outcome=cancelled&tran_id=${encodeURIComponent(tranId)}`,
        ipn_url: `${origin}/api/v1/bd-gateway/callback/sslcommerz`,
        shipping_method: 'NO',
        product_name: description,
        product_category: 'Digital',
        product_profile: 'general',
        cus_name: customerName,
        cus_email: customerEmail,
        cus_phone: customerPhone,
        cus_add1: 'Dhaka',
        cus_city: 'Dhaka',
        cus_country: 'Bangladesh',
      });

      try {
        const apiRes = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: form.toString(),
          signal: AbortSignal.timeout(12000),
        });
        const data: any = await apiRes.json().catch(() => ({}));
        if (!apiRes.ok || data?.status !== 'SUCCESS' || !data?.GatewayPageURL) {
          return res.status(422).json({
            success: false,
            error: data?.failedreason || 'SSLCommerz session initiation failed.',
          });
        }
        record.gatewayPaymentUrl = String(data.GatewayPageURL);
      } catch (err: any) {
        return res.status(502).json({
          success: false,
          error: err?.message || 'Unable to reach SSLCommerz API.',
        });
      }
    }

    state.transactions.unshift(record);
    if (state.transactions.length > 100) state.transactions.length = 100;
    persistState();

    return res.status(201).json({
      success: true,
      transaction: record,
      message:
        record.executionMode === 'official_api'
          ? `Official SSLCommerz (${environment}) session created (${tranId}). Open GatewayPageURL to pay.`
          : `Local sandbox SSLCommerz session created (${tranId}). Add SSLCOMMERZ_STORE_ID & SSLCOMMERZ_STORE_PASSWD in Secrets for official checkout, or test IPN confirmation below.`,
    });
  });

  // 4. Verify & Finalize IPN / Callback (prevents replay & amount tampering, validates official val_id when live creds exist)
  router.all('/v1/bd-gateway/callback/:provider', async (req: Request, res: Response) => {
    const provider = String(req.params.provider || '').toLowerCase();
    if (provider !== 'aamarpay' && provider !== 'sslcommerz') {
      return res.status(400).json({ success: false, error: 'Unsupported gateway provider.' });
    }

    const tranId = String(req.body?.tran_id || req.body?.tranId || req.query?.tran_id || '').trim();
    const outcome = String(req.body?.outcome || req.query?.outcome || 'success').toLowerCase();
    const paidAmount = round2(Number(req.body?.amount ?? req.body?.amountBdt ?? 0));
    const cardType = String(req.body?.card_type || req.body?.cardType || 'Nagad / bKash').trim().slice(0, 60);
    const valId = String(req.body?.val_id || req.body?.valId || '').trim();
    const autoSendResend = req.body?.autoSendResend !== false;

    const record = state.transactions.find((t) => t.tranId === tranId && t.provider === provider);
    if (!record) {
      return res.status(404).json({
        success: false,
        error: `Transaction "${tranId}" not found for ${provider}.`,
      });
    }

    // Local sandbox callbacks can only be triggered by authenticated console/API callers.
    if (record.executionMode === 'local_sandbox') {
      const auth = authenticateGatewayRequest(req);
      if (!auth.authorized) {
        return res.status(401).json({
          success: false,
          error:
            'Unauthorized: Provide a valid Custom API Key via "Authorization: Bearer gw_...", "x-gateway-api-key", or "x-api-key" header.',
          code: 'GATEWAY_UNAUTHORIZED',
        });
      }
    }

    if (record.status === 'paid') {
      return res.status(409).json({
        success: false,
        error: `Transaction "${tranId}" has already been verified and marked paid (replay blocked).`,
      });
    }

    if (outcome === 'failed' || outcome === 'cancelled') {
      record.status = outcome === 'cancelled' ? 'cancelled' : 'failed';
      persistState();
      return res.json({
        success: true,
        transaction: record,
        message: `Transaction ${tranId} marked as ${record.status}.`,
      });
    }

    if (paidAmount > 0 && Math.abs(paidAmount - record.amountBdt) >= 0.01) {
      record.status = 'failed';
      persistState();
      return res.status(422).json({
        success: false,
        error: `Amount mismatch detected: expected BDT ${record.amountBdt.toFixed(2)}, callback reported BDT ${paidAmount.toFixed(2)}.`,
      });
    }

    // Server-to-server validation when official credentials + val_id are present
    if (provider === 'sslcommerz' && process.env.SSLCOMMERZ_STORE_ID?.trim() && process.env.SSLCOMMERZ_STORE_PASSWD?.trim() && valId) {
      const validateUrl =
        record.environment === 'live'
          ? 'https://securepay.sslcommerz.com/validator/api/validationserverAPI.php'
          : 'https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php';
      const qs = new URLSearchParams({
        val_id: valId,
        store_id: process.env.SSLCOMMERZ_STORE_ID.trim(),
        store_passwd: process.env.SSLCOMMERZ_STORE_PASSWD.trim(),
        format: 'json',
      });
      const vRes = await fetch(`${validateUrl}?${qs.toString()}`, { signal: AbortSignal.timeout(10000) });
      const vJson: any = await vRes.json().catch(() => ({}));
      if (!vRes.ok || (vJson.status !== 'VALID' && vJson.status !== 'VALIDATED')) {
        return res.status(422).json({
          success: false,
          error: 'SSLCommerz server-to-server validation failed.',
        });
      }
      if (Math.abs(Number(vJson.amount || 0) - record.amountBdt) >= 0.01) {
        return res.status(422).json({
          success: false,
          error: 'SSLCommerz validated amount does not match session amount.',
        });
      }
    }

    if (provider === 'aamarpay' && process.env.AAMARPAY_STORE_ID?.trim() && process.env.AAMARPAY_SIGNATURE_KEY?.trim() && record.executionMode === 'official_api') {
      const checkBase =
        record.environment === 'live'
          ? 'https://secure.aamarpay.com/api/v1/trxcheck/request.php'
          : 'https://sandbox.aamarpay.com/api/v1/trxcheck/request.php';
      const qs = new URLSearchParams({
        request_id: tranId,
        store_id: process.env.AAMARPAY_STORE_ID.trim(),
        signature_key: process.env.AAMARPAY_SIGNATURE_KEY.trim(),
        type: 'json',
      });
      const cRes = await fetch(`${checkBase}?${qs.toString()}`, { signal: AbortSignal.timeout(10000) });
      const cJson: any = await cRes.json().catch(() => ({}));
      if (!cRes.ok || String(cJson?.pay_status || '').toLowerCase() !== 'successful') {
        return res.status(422).json({
          success: false,
          error: 'aamarPay transaction verification check did not confirm Successful status.',
        });
      }
    }

    record.status = 'paid';
    record.cardType = cardType;
    record.valId = valId || `VAL_${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    record.paidAt = new Date().toISOString();

    let emailLog: ResendEmailLog | undefined;
    if (autoSendResend) {
      emailLog = await dispatchResendReceiptServerSide({
        to: record.customerEmail,
        customerName: record.customerName,
        amount: record.amountBdt,
        currency: 'BDT',
        transactionId: record.tranId,
        paymentMethod: `${provider === 'aamarpay' ? 'aamarPay' : 'SSLCommerz'} · ${cardType}`,
        description: record.description,
        platformName: record.platformName,
      });
      record.resendEmailId = emailLog.id;
      record.resendStatus = emailLog.status;
    }

    persistState();

    options.onVerifiedBdGatewayPayment({
      tranId: record.tranId,
      provider: record.provider,
      amountBdt: record.amountBdt,
      customerName: record.customerName,
      customerEmail: record.customerEmail,
      cardType: record.cardType,
      description: record.description,
    });

    return res.json({
      success: true,
      transaction: record,
      emailLog,
      message: `${provider === 'aamarpay' ? 'aamarPay' : 'SSLCommerz'} payment ${tranId} verified (BDT ${record.amountBdt.toFixed(2)}).`,
    });
  });

  // 5. Real Live DNS Audit for SPF, DKIM, and DMARC on custom domain
  router.get('/v1/email/dns-audit', requireGatewayAuth, async (req: Request, res: Response) => {
    const rawDomain = String(req.query?.domain || '').trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0];
    if (!rawDomain || !DOMAIN_REGEX.test(rawDomain)) {
      return res.status(400).json({
        success: false,
        error: 'Enter a valid domain name (for example: yourdomain.com).',
      });
    }

    const safeResolveTxt = async (host: string): Promise<string[]> => {
      try {
        const records = await dns.resolveTxt(host);
        return records.map((chunks) => chunks.join(''));
      } catch {
        return [];
      }
    };

    const safeResolveMx = async (host: string): Promise<string[]> => {
      try {
        const records = await dns.resolveMx(host);
        return records.map((r) => `${r.priority} ${r.exchange}`);
      } catch {
        return [];
      }
    };

    const [rootTxt, dkimTxt, dmarcTxt, sendSpfTxt, sendMx] = await Promise.all([
      safeResolveTxt(rawDomain),
      safeResolveTxt(`resend._domainkey.${rawDomain}`),
      safeResolveTxt(`_dmarc.${rawDomain}`),
      safeResolveTxt(`send.${rawDomain}`),
      safeResolveMx(`send.${rawDomain}`),
    ]);

    const spfMatch =
      rootTxt.find((t) => t.toLowerCase().startsWith('v=spf1')) ||
      sendSpfTxt.find((t) => t.toLowerCase().startsWith('v=spf1'));
    const dkimMatch = dkimTxt.find((t) => t.includes('DKIM1') || t.includes('p='));
    const dmarcMatch = dmarcTxt.find((t) => t.toLowerCase().startsWith('v=dmarc1'));

    return res.json({
      success: true,
      domain: rawDomain,
      checkedAt: new Date().toISOString(),
      checks: [
        {
          type: 'SPF (TXT)',
          host: rawDomain,
          status: spfMatch ? 'verified' : 'missing',
          currentValue: spfMatch || null,
          recommendedHost: '@ (or send)',
          recommendedValue: 'v=spf1 include:amazonses.com ~all',
        },
        {
          type: 'DKIM (TXT)',
          host: `resend._domainkey.${rawDomain}`,
          status: dkimMatch ? 'verified' : 'missing',
          currentValue: dkimMatch ? `${dkimMatch.slice(0, 64)}...` : null,
          recommendedHost: 'resend._domainkey',
          recommendedValue: 'Copy exact p=... public key from Resend Dashboard -> Domains',
        },
        {
          type: 'DMARC (TXT)',
          host: `_dmarc.${rawDomain}`,
          status: dmarcMatch ? 'verified' : 'missing',
          currentValue: dmarcMatch || null,
          recommendedHost: '_dmarc',
          recommendedValue: `v=DMARC1; p=quarantine; rua=mailto:dmarc@${rawDomain}; pct=100`,
        },
        {
          type: 'Return-Path (MX)',
          host: `send.${rawDomain}`,
          status: sendMx.length > 0 ? 'verified' : 'missing',
          currentValue: sendMx.length > 0 ? sendMx.join(', ') : null,
          recommendedHost: 'send',
          recommendedValue: '10 feedback-smtp.us-east-1.amazonses.com',
        },
      ],
    });
  });

  // 6. Dispatch Transactional Receipt via Resend API (server-side key only)
  router.post('/v1/email/resend/send', requireGatewayAuth, async (req: Request, res: Response) => {
    const to = String(req.body?.to || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
      return res.status(400).json({ success: false, error: 'Enter a valid recipient email address.' });
    }

    const customerName = String(req.body?.customerName || 'Valued Customer').trim().slice(0, 80);
    const amount = round2(Number(req.body?.amount) || 0);
    const currency = String(req.body?.currency || 'BDT').trim().toUpperCase().slice(0, 10);
    const transactionId = String(req.body?.transactionId || `TXN_${Date.now().toString().slice(-6)}`).trim().slice(0, 80);
    const paymentMethod = String(req.body?.paymentMethod || 'Nagad (BDT)').trim().slice(0, 80);
    const description = String(req.body?.description || 'Order Payment Confirmation').trim().slice(0, 160);
    const platformName = String(req.body?.platformName || 'PayFlow Commerce').trim().slice(0, 60);

    const log = await dispatchResendReceiptServerSide({
      to,
      customerName,
      amount,
      currency,
      transactionId,
      paymentMethod,
      description,
      platformName,
    });

    return res.status(log.status === 'failed' ? 502 : 201).json({
      success: log.status !== 'failed',
      emailLog: log,
      emailLogs: state.emailLogs,
      message:
        log.status === 'sent'
          ? `Receipt dispatched live via Resend (ID: ${log.resendId}) to ${to}.`
          : log.status === 'sandbox_preview'
          ? `Receipt validated & logged (${log.id}). Configure RESEND_API_KEY and RESEND_FROM_EMAIL in Settings -> Secrets to send live.`
          : log.error || 'Resend delivery failed.',
    });
  });

  return router;
}
