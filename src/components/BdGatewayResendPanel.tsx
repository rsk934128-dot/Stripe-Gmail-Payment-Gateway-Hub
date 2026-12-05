import React, { useState, useEffect, useCallback } from 'react';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Copy,
  Check,
  RefreshCw,
  ShieldCheck,
  Send,
  Mail,
  Globe,
  ExternalLink,
  CreditCard,
} from 'lucide-react';
import { fetchWithGatewayAuth } from '../utils/gatewayAuth';
import { parseJsonResponse } from '../utils/safeFetchJson';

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

interface ReadinessInfo {
  aamarpayConfigured: boolean;
  sslcommerzConfigured: boolean;
  resendConfigured: boolean;
  resendFromEmail: string;
}

interface DnsCheckItem {
  type: string;
  host: string;
  status: 'verified' | 'missing';
  currentValue: string | null;
  recommendedHost: string;
  recommendedValue: string;
}

interface BdGatewayResendPanelProps {
  activeApiKey: string;
  setActiveApiKey: React.Dispatch<React.SetStateAction<string>>;
  lang?: 'bn' | 'en';
}

function getSafeHttpsUrl(raw?: string): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export const BdGatewayResendPanel: React.FC<BdGatewayResendPanelProps> = ({
  activeApiKey,
  setActiveApiKey,
  lang = 'bn',
}) => {
  const [readiness, setReadiness] = useState<ReadinessInfo>({
    aamarpayConfigured: false,
    sslcommerzConfigured: false,
    resendConfigured: false,
    resendFromEmail: '',
  });
  const [transactions, setTransactions] = useState<BdGatewayTransaction[]>([]);
  const [emailLogs, setEmailLogs] = useState<ResendEmailLog[]>([]);
  const [loadingStatus, setLoadingStatus] = useState<boolean>(false);

  // Checkout initiation form state
  const [provider, setProvider] = useState<BdGatewayProvider>('aamarpay');
  const [environment, setEnvironment] = useState<'sandbox' | 'live'>('sandbox');
  const [customerName, setCustomerName] = useState<string>('Sheikh Farid');
  const [customerEmail, setCustomerEmail] = useState<string>('customer@example.com');
  const [customerPhone, setCustomerPhone] = useState<string>('01761869921');
  const [amountBdt, setAmountBdt] = useState<string>('480');
  const [description, setDescription] = useState<string>('Pro Wallet Top-up & Order');
  const [platformName, setPlatformName] = useState<string>('PayFlow Commerce');
  const [initiating, setInitiating] = useState<boolean>(false);
  const [initiateError, setInitiateError] = useState<string | null>(null);

  // Active session verification state
  const [activeTx, setActiveTx] = useState<BdGatewayTransaction | null>(null);
  const [callbackCardType, setCallbackCardType] = useState<string>('Nagad / bKash');
  const [verifyingCallback, setVerifyingCallback] = useState<boolean>(false);
  const [callbackFeedback, setCallbackFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  // DNS Audit state
  const [auditDomain, setAuditDomain] = useState<string>('resend.com');
  const [auditingDns, setAuditingDns] = useState<boolean>(false);
  const [dnsError, setDnsError] = useState<string | null>(null);
  const [dnsResult, setDnsResult] = useState<{
    domain: string;
    checkedAt: string;
    checks: DnsCheckItem[];
  } | null>(null);

  // Resend receipt dispatch form state
  const [emailTo, setEmailTo] = useState<string>('customer@example.com');
  const [emailCustomerName, setEmailCustomerName] = useState<string>('Sheikh Farid');
  const [emailAmount, setEmailAmount] = useState<string>('480');
  const [emailPaymentMethod, setEmailPaymentMethod] = useState<string>('aamarPay · Nagad');
  const [emailTxnId, setEmailTxnId] = useState<string>('AAM_943329');
  const [emailDescription, setEmailDescription] = useState<string>('Order Payment Confirmation');
  const [emailPlatformName, setEmailPlatformName] = useState<string>('PayFlow Commerce');
  const [sendingEmail, setSendingEmail] = useState<boolean>(false);
  const [emailFeedback, setEmailFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = (val: string, key: string) => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(val);
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const fetchStatus = useCallback(async () => {
    setLoadingStatus(true);
    try {
      const res = await fetchWithGatewayAuth('/api/v1/bd-gateway/status', activeApiKey, setActiveApiKey);
      if (res.ok) {
        const data = await parseJsonResponse(res);
        if (data.readiness) setReadiness(data.readiness);
        if (Array.isArray(data.transactions)) {
          setTransactions(data.transactions);
          setActiveTx((prev) => {
            if (!prev) return data.transactions[0] || null;
            return data.transactions.find((t: BdGatewayTransaction) => t.tranId === prev.tranId) || prev;
          });
        }
        if (Array.isArray(data.emailLogs)) {
          setEmailLogs(data.emailLogs);
        }
      }
    } catch {
      // keep existing UI state on transient error
    } finally {
      setLoadingStatus(false);
    }
  }, [activeApiKey, setActiveApiKey]);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  const handleInitiateCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setInitiateError(null);
    setCallbackFeedback(null);
    setInitiating(true);

    try {
      const endpoint =
        provider === 'aamarpay'
          ? '/api/v1/bd-gateway/aamarpay/initiate'
          : '/api/v1/bd-gateway/sslcommerz/initiate';

      const res = await fetchWithGatewayAuth(endpoint, activeApiKey, setActiveApiKey, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amountBdt: Number(amountBdt),
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim(),
          customerPhone: customerPhone.trim(),
          description: description.trim(),
          platformName: platformName.trim(),
          environment,
        }),
      });
      const data = await parseJsonResponse(res);
      if (!res.ok || !data.success || !data.transaction) {
        throw new Error(data.error || 'Failed to initiate BDT gateway session.');
      }

      const tx: BdGatewayTransaction = data.transaction;
      setActiveTx(tx);
      setEmailTo(tx.customerEmail);
      setEmailCustomerName(tx.customerName);
      setEmailAmount(String(tx.amountBdt));
      setEmailPaymentMethod(`${tx.provider === 'aamarpay' ? 'aamarPay' : 'SSLCommerz'} · ${callbackCardType}`);
      setEmailTxnId(tx.tranId);
      setEmailDescription(tx.description);
      setEmailPlatformName(tx.platformName);

      setCallbackFeedback({
        ok: true,
        text: data.message || `Session ${tx.tranId} initiated.`,
      });
      await fetchStatus();
    } catch (err: any) {
      setInitiateError(err.message || 'Gateway checkout initiation failed.');
    } finally {
      setInitiating(false);
    }
  };

  const handleTriggerCallback = async (
    tx: BdGatewayTransaction,
    outcome: 'success' | 'failed' | 'cancelled'
  ) => {
    setVerifyingCallback(true);
    setCallbackFeedback(null);
    try {
      const res = await fetchWithGatewayAuth(
        `/api/v1/bd-gateway/callback/${tx.provider}`,
        activeApiKey,
        setActiveApiKey,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tran_id: tx.tranId,
            outcome,
            amount: tx.amountBdt,
            card_type: callbackCardType.trim() || 'Nagad / bKash',
            autoSendResend: true,
          }),
        }
      );
      const data = await parseJsonResponse(res);
      if (!res.ok || !data.success) {
        setCallbackFeedback({
          ok: false,
          text: data.error || 'Gateway callback verification rejected.',
        });
      } else {
        if (data.transaction) {
          setActiveTx(data.transaction);
        }
        setCallbackFeedback({
          ok: true,
          text:
            data.message +
            (data.emailLog
              ? ` · Receipt (${data.emailLog.status}) logged for ${data.emailLog.to}`
              : ''),
        });
      }
      await fetchStatus();
    } catch (err: any) {
      setCallbackFeedback({
        ok: false,
        text: err.message || 'Network error verifying gateway callback.',
      });
    } finally {
      setVerifyingCallback(false);
    }
  };

  const handleRunDnsAudit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDnsError(null);
    setAuditingDns(true);
    try {
      const cleanDomain = auditDomain.trim();
      const res = await fetchWithGatewayAuth(
        `/api/v1/email/dns-audit?domain=${encodeURIComponent(cleanDomain)}`,
        activeApiKey,
        setActiveApiKey
      );
      const data = await parseJsonResponse(res);
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'DNS lookup failed.');
      }
      setDnsResult({
        domain: data.domain,
        checkedAt: data.checkedAt,
        checks: Array.isArray(data.checks) ? data.checks : [],
      });
    } catch (err: any) {
      setDnsError(err.message || 'Unable to run live DNS audit.');
    } finally {
      setAuditingDns(false);
    }
  };

  const handleSendResendReceipt = async (e?: React.FormEvent, txOverride?: BdGatewayTransaction) => {
    if (e) e.preventDefault();
    setEmailFeedback(null);
    setSendingEmail(true);

    const payload = txOverride
      ? {
          to: txOverride.customerEmail,
          customerName: txOverride.customerName,
          amount: txOverride.amountBdt,
          currency: 'BDT',
          transactionId: txOverride.tranId,
          paymentMethod: `${txOverride.provider === 'aamarpay' ? 'aamarPay' : 'SSLCommerz'} · ${
            txOverride.cardType || 'Nagad / bKash'
          }`,
          description: txOverride.description,
          platformName: txOverride.platformName,
        }
      : {
          to: emailTo.trim(),
          customerName: emailCustomerName.trim(),
          amount: Number(emailAmount),
          currency: 'BDT',
          transactionId: emailTxnId.trim(),
          paymentMethod: emailPaymentMethod.trim(),
          description: emailDescription.trim(),
          platformName: emailPlatformName.trim(),
        };

    try {
      const res = await fetchWithGatewayAuth('/api/v1/email/resend/send', activeApiKey, setActiveApiKey, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await parseJsonResponse(res);
      if (Array.isArray(data.emailLogs)) {
        setEmailLogs(data.emailLogs);
      } else {
        await fetchStatus();
      }
      setEmailFeedback({
        ok: Boolean(res.ok && data.success),
        text: data.message || data.error || 'Receipt dispatch processed.',
      });
    } catch (err: any) {
      setEmailFeedback({
        ok: false,
        text: err.message || 'Failed to dispatch receipt via Resend.',
      });
    } finally {
      setSendingEmail(false);
    }
  };

  const safeCheckoutHref = getSafeHttpsUrl(activeTx?.gatewayPaymentUrl);

  return (
    <div className="space-y-6">
      {/* Server Readiness Strip (no secret inputs in UI — env vars set in Settings -> Secrets) */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-bold text-white flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>
              {lang === 'bn'
                ? 'সার্ভার-সাইড প্রোডাকশন স্ট্যাটাস (aamarPay · SSLCommerz · Resend)'
                : 'Server-Side Production Readiness (aamarPay · SSLCommerz · Resend)'}
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            {lang === 'bn'
              ? 'লাইভ মোডের জন্য Settings → Secrets-এ নিচের এনভায়রনমেন্ট ভেরিয়েবলগুলো যোগ করুন; না থাকলে লোকাল স্যান্ডবক্স চালু থাকবে:'
              : 'Configure server secrets in Settings → Secrets for official API execution; local sandbox remains active until set:'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-mono shrink-0">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">aamarPay:</span>
            <span className={readiness.aamarpayConfigured ? 'text-emerald-400 font-bold' : 'text-amber-300'}>
              {readiness.aamarpayConfigured ? 'LIVE CREDS READY' : 'SANDBOX'}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">SSLCommerz:</span>
            <span className={readiness.sslcommerzConfigured ? 'text-emerald-400 font-bold' : 'text-amber-300'}>
              {readiness.sslcommerzConfigured ? 'LIVE CREDS READY' : 'SANDBOX'}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">Resend:</span>
            <span className={readiness.resendConfigured ? 'text-emerald-400 font-bold' : 'text-amber-300'}>
              {readiness.resendConfigured ? readiness.resendFromEmail || 'READY' : 'PREVIEW MODE'}
            </span>
          </div>
          <button
            type="button"
            onClick={fetchStatus}
            disabled={loadingStatus}
            className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-300 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3 h-3 ${loadingStatus ? 'animate-spin' : ''}`} />
            <span>{lang === 'bn' ? 'রিফ্রেশ' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* Required Secrets Quick Reference Line */}
      <div className="bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
        <span className="truncate">
          Secrets: <span className="text-slate-200">AAMARPAY_STORE_ID</span>,{' '}
          <span className="text-slate-200">AAMARPAY_SIGNATURE_KEY</span>,{' '}
          <span className="text-slate-200">SSLCOMMERZ_STORE_ID</span>,{' '}
          <span className="text-slate-200">SSLCOMMERZ_STORE_PASSWD</span>,{' '}
          <span className="text-slate-200">RESEND_API_KEY</span>,{' '}
          <span className="text-slate-200">RESEND_FROM_EMAIL</span>
        </span>
        <button
          type="button"
          onClick={() =>
            handleCopy(
              'AAMARPAY_STORE_ID=\nAAMARPAY_SIGNATURE_KEY=\nSSLCOMMERZ_STORE_ID=\nSSLCOMMERZ_STORE_PASSWD=\nRESEND_API_KEY=\nRESEND_FROM_EMAIL=',
              'envKeys'
            )
          }
          className="px-2.5 py-1 rounded bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 flex items-center gap-1 self-start sm:self-auto shrink-0 cursor-pointer"
        >
          {copiedKey === 'envKeys' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
          <span>{copiedKey === 'envKeys' ? 'Copied' : 'Copy Env Keys'}</span>
        </button>
      </div>

      {/* Checkout Session Initiation + Server-Side IPN Verification */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-4">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-emerald-400" />
                <span>
                  {lang === 'bn'
                    ? 'BD পেমেন্ট গেটওয়ে চেকআউট (aamarPay · SSLCommerz)'
                    : 'BD Payment Gateway Checkout (aamarPay · SSLCommerz)'}
                </span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {lang === 'bn'
                  ? 'সার্ভার-সাইড সেশন তৈরি ও IPN ভেরিফিকেশন — bKash, Nagad, Rocket ও কার্ড সমর্থিত'
                  : 'Server-side checkout session initiation & IPN validation — bKash, Nagad, Rocket & Cards'}
              </p>
            </div>
            <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 rounded-lg p-1 text-[11px] font-mono shrink-0">
              {(['sandbox', 'live'] as const).map((envMode) => (
                <button
                  key={envMode}
                  type="button"
                  onClick={() => setEnvironment(envMode)}
                  className={`px-2.5 py-1 rounded uppercase cursor-pointer transition ${
                    environment === envMode
                      ? 'bg-emerald-600 text-white font-bold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {envMode}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleInitiateCheckout} className="space-y-4">
            {/* Provider Selector */}
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  { id: 'aamarpay', title: 'aamarPay', sub: 'Cost-effective BD Aggregator (bKash/Nagad)' },
                  { id: 'sslcommerz', title: 'SSLCommerz', sub: 'Enterprise BD Gateway & IPN Validator' },
                ] as const
              ).map((item) => {
                const active = provider === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setProvider(item.id);
                      setInitiateError(null);
                    }}
                    className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                      active
                        ? 'bg-slate-950 border-emerald-500/70 ring-1 ring-emerald-500/30'
                        : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="text-xs font-bold text-white">{item.title}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{item.sub}</div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  {lang === 'bn' ? 'ক্রেতার পূর্ণ নাম' : 'Customer Full Name'}
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Sheikh Farid"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  {lang === 'bn' ? 'ক্রেতার ইমেইল' : 'Customer Email'}
                </label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="customer@example.com"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  {lang === 'bn' ? 'বাংলাদেশ মোবাইল (01XXXXXXXXX)' : 'BD Mobile (01XXXXXXXXX)'}
                </label>
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white font-mono tabular-nums focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  {lang === 'bn' ? 'পরিমাণ (10 – 500,000 BDT)' : 'Amount (10 – 500,000 BDT)'}
                </label>
                <input
                  type="number"
                  min={10}
                  max={500000}
                  step="0.01"
                  value={amountBdt}
                  onChange={(e) => setAmountBdt(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white font-mono font-bold tabular-nums focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  {lang === 'bn' ? 'অর্ডারের বিবরণ' : 'Order Description'}
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  {lang === 'bn' ? 'প্ল্যাটফর্ম ব্র্যান্ড নাম' : 'Platform Brand Name'}
                </label>
                <input
                  type="text"
                  value={platformName}
                  onChange={(e) => setPlatformName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                  required
                />
              </div>
            </div>

            {initiateError && (
              <div className="text-xs text-rose-300 bg-rose-950/30 border border-rose-500/30 rounded-xl px-3.5 py-2.5 flex items-start gap-2">
                <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{initiateError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={initiating}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {initiating
                  ? lang === 'bn'
                    ? 'সেশন তৈরি হচ্ছে...'
                    : 'Creating Gateway Session...'
                  : `Create ${provider === 'aamarpay' ? 'aamarPay' : 'SSLCommerz'} Checkout (${environment.toUpperCase()}) · BDT ${Number(amountBdt || 0).toFixed(2)}`}
              </span>
            </button>
          </form>
        </section>

        {/* Right Column: Active Checkout Verification & IPN Callback */}
        <section className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="border-b border-slate-800 pb-3">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-indigo-400" />
              <span>
                {lang === 'bn'
                  ? 'IPN কলব্যাক যাচাই ও অটো-রসিদ'
                  : 'IPN Callback Validation & Auto-Receipt'}
              </span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {lang === 'bn'
                ? 'পেমেন্ট যাচাই সম্পন্ন হলে অ্যামাউন্ট ম্যাচ ও রিপ্লে প্রোটেকশনসহ অটো ইমেইল লগ হবে'
                : 'Enforces exact amount match, blocks duplicate replay, and dispatches Resend receipt'}
            </p>
          </div>

          {!activeTx ? (
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-6 text-center space-y-1.5">
              <div className="text-xs font-semibold text-slate-300">
                {lang === 'bn' ? 'কোনো সেশন নির্বাচিত নেই' : 'No Gateway Session Selected'}
              </div>
              <p className="text-[11px] text-slate-500">
                {lang === 'bn'
                  ? 'বাম দিক থেকে একটি সেশন তৈরি করুন অথবা নিচের তালিকা থেকে সিলেক্ট করুন।'
                  : 'Initiate a session on the left or select one from the ledger below.'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="font-mono font-bold text-white">{activeTx.tranId}</span>
                  <span
                    className={`font-mono font-bold uppercase text-[11px] ${
                      activeTx.status === 'paid'
                        ? 'text-emerald-400'
                        : activeTx.status === 'failed' || activeTx.status === 'cancelled'
                        ? 'text-rose-400'
                        : 'text-amber-300'
                    }`}
                  >
                    {activeTx.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 tabular-nums">
                  <div>
                    <div className="text-[11px] text-slate-400">Provider & Mode</div>
                    <div className="text-slate-200 font-semibold">
                      {activeTx.provider === 'aamarpay' ? 'aamarPay' : 'SSLCommerz'} ·{' '}
                      {activeTx.executionMode === 'official_api' ? 'Official' : 'Sandbox'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">Amount</div>
                    <div className="font-mono font-bold text-white">
                      BDT {activeTx.amountBdt.toFixed(2)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">Customer</div>
                    <div className="text-slate-200 truncate">{activeTx.customerName}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">Receipt Dispatch</div>
                    <div className="font-mono text-slate-200">{activeTx.resendStatus || 'not_sent'}</div>
                  </div>
                </div>
              </div>

              {safeCheckoutHref && (
                <a
                  href={safeCheckoutHref}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-2 transition"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Official {activeTx.provider === 'aamarpay' ? 'aamarPay' : 'SSLCommerz'} Checkout</span>
                </a>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Wallet / Channel Label
                </label>
                <input
                  type="text"
                  value={callbackCardType}
                  onChange={(e) => setCallbackCardType(e.target.value)}
                  placeholder="Nagad / bKash / VISA"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={verifyingCallback || activeTx.status === 'paid'}
                  onClick={() => handleTriggerCallback(activeTx, 'success')}
                  className="sm:col-span-3 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${verifyingCallback ? 'animate-spin' : ''}`} />
                  <span>
                    {activeTx.status === 'paid'
                      ? lang === 'bn'
                        ? 'ভেরিফাইড ও পেইড (রিপ্লে ব্লকড)'
                        : 'Verified & Paid (Replay Protected)'
                      : lang === 'bn'
                      ? 'স্যান্ডবক্স IPN ভেরিফাই ও Resend রসিদ পাঠান'
                      : 'Verify Sandbox IPN & Send Resend Receipt'}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={verifyingCallback || activeTx.status === 'paid'}
                  onClick={() => handleTriggerCallback(activeTx, 'failed')}
                  className="py-1.5 px-3 rounded-lg bg-slate-950 border border-slate-800 hover:border-rose-500/40 text-xs text-rose-300 cursor-pointer disabled:opacity-40"
                >
                  Mark Failed
                </button>
                <button
                  type="button"
                  disabled={verifyingCallback || activeTx.status === 'paid'}
                  onClick={() => handleTriggerCallback(activeTx, 'cancelled')}
                  className="sm:col-span-2 py-1.5 px-3 rounded-lg bg-slate-950 border border-slate-800 hover:border-amber-500/40 text-xs text-amber-300 cursor-pointer disabled:opacity-40"
                >
                  Mark Cancelled
                </button>
              </div>
            </div>
          )}

          {callbackFeedback && (
            <div
              className={`rounded-xl border p-3 text-xs flex items-start gap-2 ${
                callbackFeedback.ok
                  ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
                  : 'bg-rose-950/30 border-rose-500/40 text-rose-200'
              }`}
            >
              {callbackFeedback.ok ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              )}
              <span>{callbackFeedback.text}</span>
            </div>
          )}
        </section>
      </div>

      {/* BD Gateway Transaction Ledger */}
      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-base font-bold text-white">
              {lang === 'bn' ? 'aamarPay / SSLCommerz লেনদেন লেজার' : 'aamarPay / SSLCommerz Transaction Ledger'}
            </h3>
            <p className="text-xs text-slate-400">
              {transactions.length} transactions · Replay & exact-amount validation active
            </p>
          </div>
        </div>

        {transactions.length === 0 ? (
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 text-center text-xs text-slate-400">
            {lang === 'bn'
              ? 'এখনো কোনো গেটওয়ে সেশন তৈরি হয়নি। উপরে একটি চেকআউট তৈরি করুন।'
              : 'No gateway sessions created yet. Initiate a checkout session above.'}
          </div>
        ) : (
          <div className="overflow-x-auto bg-slate-950 border border-slate-800 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] text-slate-400 font-mono">
                  <th className="py-2.5 px-3">Tran ID</th>
                  <th className="py-2.5 px-3">Gateway</th>
                  <th className="py-2.5 px-3">Customer</th>
                  <th className="py-2.5 px-3 text-right">Amount</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Resend Receipt</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 font-mono text-[11px]">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-900/60 transition">
                    <td className="py-2.5 px-3 text-slate-200 font-semibold">{tx.tranId}</td>
                    <td className="py-2.5 px-3 text-slate-300">
                      {tx.provider === 'aamarpay' ? 'aamarPay' : 'SSLCommerz'}
                    </td>
                    <td className="py-2.5 px-3 font-sans text-slate-200">
                      <div>{tx.customerName}</div>
                      <div className="text-[10px] text-slate-500">{tx.customerEmail}</div>
                    </td>
                    <td className="py-2.5 px-3 text-right text-white font-bold tabular-nums">
                      BDT {tx.amountBdt.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={
                          tx.status === 'paid'
                            ? 'text-emerald-400 font-bold uppercase'
                            : tx.status === 'failed' || tx.status === 'cancelled'
                            ? 'text-rose-400 uppercase'
                            : 'text-amber-300 uppercase'
                        }
                      >
                        {tx.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-400">{tx.resendStatus || 'not_sent'}</td>
                    <td className="py-2.5 px-3 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTx(tx);
                          setCallbackFeedback(null);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                      >
                        Select
                      </button>
                      {tx.status === 'paid' && (
                        <button
                          type="button"
                          disabled={sendingEmail}
                          onClick={() => handleSendResendReceipt(undefined, tx)}
                          className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer disabled:opacity-50"
                        >
                          Send Resend Receipt
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Resend Custom Domain DNS Audit (SPF, DKIM, DMARC, Return-Path MX) & Transactional Receipt Dispatch */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Live DNS Audit Panel */}
        <section className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="border-b border-slate-800 pb-3">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Globe className="w-4 h-4 text-cyan-400" />
              <span>
                {lang === 'bn'
                  ? 'Resend নিজস্ব ডোমেইন DNS অডিট (SPF · DKIM · DMARC)'
                  : 'Resend Custom Domain DNS Audit (SPF · DKIM · DMARC)'}
              </span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {lang === 'bn'
                ? 'ইনবক্স ডেলিভারির জন্য আপনার ডোমেইনের লাইভ TXT ও MX রেকর্ড যাচাই করুন'
                : 'Run a live DNS TXT & MX verification on your domain for high inbox deliverability'}
            </p>
          </div>

          <form onSubmit={handleRunDnsAudit} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={auditDomain}
              onChange={(e) => setAuditDomain(e.target.value)}
              placeholder="yourdomain.com"
              className="flex-1 bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-3.5 py-2 text-xs text-white font-mono focus:outline-none"
              required
            />
            <button
              type="submit"
              disabled={auditingDns}
              className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50 shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${auditingDns ? 'animate-spin' : ''}`} />
              <span>{auditingDns ? 'Checking DNS...' : 'Run Live DNS Check'}</span>
            </button>
          </form>

          {dnsError && (
            <div className="text-xs text-rose-300 bg-rose-950/30 border border-rose-500/30 rounded-xl px-3.5 py-2.5 flex items-start gap-2">
              <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{dnsError}</span>
            </div>
          )}

          {dnsResult && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                <span>
                  Domain: <strong className="text-white">{dnsResult.domain}</strong>
                </span>
                <span className="tabular-nums">
                  Checked: {new Date(dnsResult.checkedAt).toLocaleTimeString()}
                </span>
              </div>

              <div className="overflow-x-auto bg-slate-950 border border-slate-800 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 text-[11px] text-slate-400 font-mono">
                      <th className="py-2.5 px-3">Record</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3">Detected / Recommended DNS Value</th>
                      <th className="py-2.5 px-3 text-right">Copy</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80 text-[11px]">
                    {dnsResult.checks.map((chk) => (
                      <tr key={chk.type} className="align-top">
                        <td className="py-2.5 px-3 font-mono">
                          <div className="font-bold text-slate-200">{chk.type}</div>
                          <div className="text-[10px] text-slate-500">{chk.host}</div>
                        </td>
                        <td className="py-2.5 px-3 font-mono">
                          <span
                            className={
                              chk.status === 'verified'
                                ? 'text-emerald-400 font-bold uppercase'
                                : 'text-amber-300 uppercase'
                            }
                          >
                            {chk.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-mono space-y-1">
                          {chk.currentValue ? (
                            <div className="text-emerald-300 break-all">{chk.currentValue}</div>
                          ) : (
                            <div className="text-slate-500">Not found in public DNS</div>
                          )}
                          <div className="text-slate-400 break-all">
                            <span className="text-slate-500">Rec ({chk.recommendedHost}): </span>
                            {chk.recommendedValue}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleCopy(chk.recommendedValue, `dns_${chk.type}`)}
                            className="p-1.5 rounded bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 cursor-pointer"
                          >
                            {copiedKey === `dns_${chk.type}` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>

        {/* Server-Side Resend Receipt Sender */}
        <section className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="border-b border-slate-800 pb-3">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Mail className="w-4 h-4 text-indigo-400" />
              <span>
                {lang === 'bn' ? 'Resend রসিদ ইমেইল পাঠান' : 'Send Transactional Receipt via Resend'}
              </span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {lang === 'bn'
                ? 'ক্লিন HTML টেবিল রসিদ — কোনো ডুপ্লিকেট বা ফরম্যাটিং ত্রুটি ছাড়াই'
                : 'Clean escaped HTML table receipt dispatched from your verified domain'}
            </p>
          </div>

          <form onSubmit={(e) => handleSendResendReceipt(e)} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Recipient Email
                </label>
                <input
                  type="email"
                  value={emailTo}
                  onChange={(e) => setEmailTo(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Customer Name
                </label>
                <input
                  type="text"
                  value={emailCustomerName}
                  onChange={(e) => setEmailCustomerName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Amount (BDT)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={emailAmount}
                  onChange={(e) => setEmailAmount(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-white font-mono tabular-nums focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Transaction ID
                </label>
                <input
                  type="text"
                  value={emailTxnId}
                  onChange={(e) => setEmailTxnId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Payment Method
                </label>
                <input
                  type="text"
                  value={emailPaymentMethod}
                  onChange={(e) => setEmailPaymentMethod(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Platform Name
                </label>
                <input
                  type="text"
                  value={emailPlatformName}
                  onChange={(e) => setEmailPlatformName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                Description
              </label>
              <input
                type="text"
                value={emailDescription}
                onChange={(e) => setEmailDescription(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={sendingEmail}
              className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>
                {sendingEmail
                  ? lang === 'bn'
                    ? 'ইমেইল পাঠানো হচ্ছে...'
                    : 'Sending via Resend...'
                  : lang === 'bn'
                  ? 'Resend দিয়ে রসিদ পাঠান'
                  : 'Dispatch Receipt via Resend'}
              </span>
            </button>
          </form>

          {emailFeedback && (
            <div
              className={`rounded-xl border p-3 text-xs flex items-start gap-2 ${
                emailFeedback.ok
                  ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
                  : 'bg-rose-950/30 border-rose-500/40 text-rose-200'
              }`}
            >
              {emailFeedback.ok ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              )}
              <span>{emailFeedback.text}</span>
            </div>
          )}
        </section>
      </div>

      {/* Resend Email Delivery Log Table */}
      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-base font-bold text-white">
              {lang === 'bn' ? 'Resend ইমেইল ডেলিভারি লগ' : 'Resend Email Delivery Logs'}
            </h3>
            <p className="text-xs text-slate-400">
              {emailLogs.length} receipt logs recorded on server
            </p>
          </div>
        </div>

        {emailLogs.length === 0 ? (
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 text-center text-xs text-slate-400">
            {lang === 'bn'
              ? 'এখনো কোনো Resend ইমেইল লগ নেই।'
              : 'No Resend receipt deliveries logged yet.'}
          </div>
        ) : (
          <div className="overflow-x-auto bg-slate-950 border border-slate-800 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] text-slate-400 font-mono">
                  <th className="py-2.5 px-3">Log ID</th>
                  <th className="py-2.5 px-3">Recipient</th>
                  <th className="py-2.5 px-3">Txn ID</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Details</th>
                  <th className="py-2.5 px-3 text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 font-mono text-[11px]">
                {emailLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-900/60 transition">
                    <td className="py-2.5 px-3 text-slate-300">{log.id}</td>
                    <td className="py-2.5 px-3 text-white">{log.to}</td>
                    <td className="py-2.5 px-3 text-slate-300">{log.transactionId}</td>
                    <td className="py-2.5 px-3">
                      <span
                        className={
                          log.status === 'sent'
                            ? 'text-emerald-400 font-bold uppercase'
                            : log.status === 'failed'
                            ? 'text-rose-400 uppercase'
                            : 'text-amber-300 uppercase'
                        }
                      >
                        {log.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-sans text-slate-400 max-w-xs truncate">
                      {log.resendId ? `Resend ID: ${log.resendId}` : log.error || log.subject}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-500 tabular-nums">
                      {new Date(log.createdAt).toLocaleTimeString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
