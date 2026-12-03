import express from 'express';
import type { Request, Response } from 'express';

export interface TrafficLogEntry {
  id: string;
  timestamp: string;
  isoDate: string;
  method: string;
  endpoint: string;
  statusCode: number;
  durationMs: number;
  status: 'success' | 'failure';
  eventType: string;
  source: string;
  requestBody?: any;
  requestHeaders?: Record<string, any>;
  responseBody?: any;
  error?: string | null;
}

export interface EndpointMetricRecord {
  endpoint: string;
  method: string;
  count: number;
  totalDurationMs: number;
  minDurationMs: number;
  maxDurationMs: number;
  avgDurationMs: number;
  errors: number;
  lastStatusCode: number;
  lastTimestamp: string;
}

export interface ApiEndpointDefinition {
  method: 'GET' | 'POST' | 'DELETE';
  path: string;
  category: 'usdt-gateway' | 'stripe' | 'virtual-card' | 'webhooks' | 'system';
  authType: 'Bearer (gw_*)' | 'Stripe Key Header' | 'Public / Console';
  summary: string;
  sampleQuery?: string;
  sampleRequestBody?: Record<string, any>;
  sampleResponseBody?: Record<string, any>;
}

export const API_CATALOG: ApiEndpointDefinition[] = [
  // Custom USDT Payment Gateway API
  {
    method: 'GET',
    path: '/api/v1/usdt/health',
    category: 'usdt-gateway',
    authType: 'Bearer (gw_*)',
    summary: 'Verify Custom USDT Gateway API key and list supported networks',
    sampleResponseBody: { success: true, status: 'operational', networks: ['tron-trc20', 'bsc-bep20', 'eth-erc20'] },
  },
  {
    method: 'GET',
    path: '/api/v1/usdt/balance',
    category: 'usdt-gateway',
    authType: 'Bearer (gw_*)',
    summary: 'Fetch real-time on-chain USDT and native gas balance',
    sampleQuery: 'network=tron-trc20&address=TNXoiAJ3dct8Fjg4M9fkLFh9S2v9TXc32G',
    sampleResponseBody: { success: true, network: 'tron-trc20', usdtBalance: 124.5, nativeBalance: 45.2 },
  },
  {
    method: 'GET',
    path: '/api/v1/usdt/transfers',
    category: 'usdt-gateway',
    authType: 'Bearer (gw_*)',
    summary: 'Fetch recent USDT transfers for a wallet via Etherscan V2 / Explorer',
    sampleQuery: 'network=eth-erc20&address=0x8894E0a0c962CB723c1976a4421c95949bE2D4E3',
    sampleResponseBody: { success: true, source: 'blockscout_api', transfers: [] },
  },
  {
    method: 'GET',
    path: '/api/v1/usdt/scan',
    category: 'usdt-gateway',
    authType: 'Bearer (gw_*)',
    summary: 'Multi-chain EVM wallet USDT & gas balance scan (ETH, BSC, Polygon, Arbitrum)',
    sampleQuery: 'address=0xcE55E2e559bd6ADaE9Ef1C900de95494b5D6d4C1',
    sampleResponseBody: { success: true, recommendedNetwork: 'bsc-bep20', chains: [] },
  },
  {
    method: 'GET',
    path: '/api/v1/usdt/invoices',
    category: 'usdt-gateway',
    authType: 'Bearer (gw_*)',
    summary: 'List all created USDT invoices',
    sampleResponseBody: { success: true, invoices: [] },
  },
  {
    method: 'POST',
    path: '/api/v1/usdt/invoices',
    category: 'usdt-gateway',
    authType: 'Bearer (gw_*)',
    summary: 'Create a new on-chain USDT payment invoice',
    sampleRequestBody: {
      network: 'tron-trc20',
      amountUsdt: 10,
      orderId: 'ORD-10291',
      customerEmail: 'customer@example.com',
      description: 'USDT Gateway Order',
    },
    sampleResponseBody: { success: true, invoice: { id: 'inv_usdt_sample', status: 'pending', amountUsdt: 10 } },
  },
  {
    method: 'POST',
    path: '/api/v1/usdt/verify-tx',
    category: 'usdt-gateway',
    authType: 'Bearer (gw_*)',
    summary: 'Verify real blockchain USDT transfer hash and amount',
    sampleRequestBody: {
      network: 'tron-trc20',
      txHash: '8b3b65e0be06d5199f0bb92a9de89c2d634f73843f6fa6c7beeac63b75aa8cd4',
    },
    sampleResponseBody: { success: true, verification: { verified: true, amountUsdt: 10 } },
  },
  {
    method: 'GET',
    path: '/api/custom-gateway/networks',
    category: 'usdt-gateway',
    authType: 'Public / Console',
    summary: 'List supported USDT blockchain networks and RPC metadata',
    sampleResponseBody: { success: true, networks: [{ id: 'tron-trc20', shortName: 'TRC-20' }] },
  },
  {
    method: 'GET',
    path: '/api/custom-gateway/keys',
    category: 'usdt-gateway',
    authType: 'Public / Console',
    summary: 'List registered Custom Gateway API key metadata',
    sampleResponseBody: { success: true, keys: [], hasEnvKey: false },
  },
  {
    method: 'GET',
    path: '/api/custom-gateway/wallets',
    category: 'usdt-gateway',
    authType: 'Public / Console',
    summary: 'Get configured merchant receiving TRON/EVM wallet addresses',
    sampleResponseBody: { success: true, wallets: { tronAddress: '', evmAddress: '' } },
  },
  // Stripe & Payments API
  {
    method: 'GET',
    path: '/api/config',
    category: 'stripe',
    authType: 'Public / Console',
    summary: 'Fetch server Stripe publishable key and environment config',
    sampleResponseBody: { publishableKey: 'pk_test_...', hasServerSecretKey: false },
  },
  {
    method: 'POST',
    path: '/api/verify-key',
    category: 'stripe',
    authType: 'Stripe Key Header',
    summary: 'Validate Stripe Secret/Restricted API key and account capabilities',
    sampleResponseBody: { success: true, livemode: false, currency: 'usd' },
  },
  {
    method: 'GET',
    path: '/api/rate-limit-status',
    category: 'stripe',
    authType: 'Public / Console',
    summary: 'Poll Stripe API rate-limit usage (requests used vs remaining)',
    sampleResponseBody: { success: true, requestsLastSecond: 1, limitPerSecond: 100 },
  },
  {
    method: 'GET',
    path: '/api/exchange-rates',
    category: 'stripe',
    authType: 'Public / Console',
    summary: 'Fetch real-time global currency conversion rates',
    sampleQuery: 'base=USD',
    sampleResponseBody: { success: true, base: 'USD', rates: { BDT: 119.5, EUR: 0.92 } },
  },
  {
    method: 'POST',
    path: '/api/create-payment-intent',
    category: 'stripe',
    authType: 'Stripe Key Header',
    summary: 'Create a Stripe PaymentIntent for checkout simulation',
    sampleRequestBody: { amount: 2500, currency: 'usd', description: 'Pro Plan', customerEmail: 'customer@example.com' },
    sampleResponseBody: { clientSecret: 'pi_sample_secret', id: 'pi_sample', amount: 2500, currency: 'usd' },
  },
  {
    method: 'POST',
    path: '/api/create-subscription',
    category: 'stripe',
    authType: 'Stripe Key Header',
    summary: 'Create a recurring Stripe customer subscription',
    sampleRequestBody: { email: 'subscriber@example.com', planName: 'Pro Monthly', amount: 2900, currency: 'usd' },
    sampleResponseBody: { success: true, subscriptionId: 'sub_sample' },
  },
  {
    method: 'GET',
    path: '/api/payment-intents',
    category: 'stripe',
    authType: 'Stripe Key Header',
    summary: 'List recorded PaymentIntent transaction logs',
    sampleResponseBody: { success: true, paymentIntents: [] },
  },
  // Virtual Card API
  {
    method: 'GET',
    path: '/api/virtual-card',
    category: 'virtual-card',
    authType: 'Public / Console',
    summary: 'Retrieve virtual card details and balance',
    sampleResponseBody: { success: true, card: { network: 'visa', balanceUsd: 250 } },
  },
  {
    method: 'POST',
    path: '/api/virtual-card/authorize-payment',
    category: 'virtual-card',
    authType: 'Public / Console',
    summary: 'Authorize a virtual card payment deduction',
    sampleRequestBody: { merchant: 'bKash Add Money', amountUsd: 10, platformCategory: 'bkash' },
    sampleResponseBody: { success: true, status: 'approved' },
  },
  // Webhooks & System
  {
    method: 'POST',
    path: '/api/webhook',
    category: 'webhooks',
    authType: 'Public / Console',
    summary: 'Receive and inspect Stripe/Gateway webhook events',
    sampleRequestBody: { id: 'evt_sample', type: 'payment_intent.succeeded' },
    sampleResponseBody: { received: true },
  },
  {
    method: 'GET',
    path: '/api/health',
    category: 'system',
    authType: 'Public / Console',
    summary: 'Application liveness health check',
    sampleResponseBody: { status: 'healthy' },
  },
  {
    method: 'GET',
    path: '/api/system-health',
    category: 'system',
    authType: 'Public / Console',
    summary: 'Detailed server memory, latency, and endpoint diagnostics',
    sampleResponseBody: { success: true, uptimeSeconds: 120 },
  },
];

interface AktoCollectorState {
  collectorUrl: string;
  hasApiKey: boolean;
  apiKey: string;
  autoMirror: boolean;
  pushedCount: number;
  lastPushAt: string | null;
  lastPushStatus: string | null;
}

const aktoState: AktoCollectorState = {
  collectorUrl: '',
  hasApiKey: false,
  apiKey: '',
  autoMirror: false,
  pushedCount: 0,
  lastPushAt: null,
  lastPushStatus: null,
};

const pendingMirrorQueue: TrafficLogEntry[] = [];
let mirrorFlushTimer: ReturnType<typeof setTimeout> | null = null;

function isPrivateOrMetadataUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return true;
    const host = parsed.hostname.toLowerCase();
    if (
      host === '169.254.169.254' ||
      host === 'metadata.google.internal' ||
      host === '0.0.0.0'
    ) {
      return true;
    }
    return false;
  } catch {
    return true;
  }
}

function toSafeJsonString(value: any): string {
  if (value === undefined || value === null) return '';
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value);
  } catch {
    return '';
  }
}

function getBaseOrigin(req: Request): string {
  if (req.headers.origin && typeof req.headers.origin === 'string') {
    return req.headers.origin.replace(/\/$/, '');
  }
  const forwardedHost = req.headers['x-forwarded-host'] as string;
  const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'https';
  if (forwardedHost) {
    return `${proto}://${forwardedHost}`;
  }
  const host = req.get('host');
  return host ? `${proto}://${host}` : 'http://localhost:3000';
}

function buildAktoBatchRecords(logs: TrafficLogEntry[], hostHeader: string) {
  return logs.map((log) => {
    const reqHeadersObj: Record<string, string> = {
      host: hostHeader,
      'content-type': 'application/json',
      ...(log.requestHeaders || {}),
    };
    const resHeadersObj: Record<string, string> = {
      'content-type': 'application/json; charset=utf-8',
    };
    const reqPayload = toSafeJsonString(log.requestBody);
    const resPayload = toSafeJsonString(log.responseBody);
    const epochSeconds = Math.floor((new Date(log.isoDate).getTime() || Date.now()) / 1000);

    return {
      path: log.endpoint,
      requestHeaders: JSON.stringify(reqHeadersObj),
      responseHeaders: JSON.stringify(resHeadersObj),
      method: log.method.toUpperCase(),
      requestPayload: reqPayload,
      responsePayload: resPayload,
      ip: '127.0.0.1',
      time: String(epochSeconds),
      statusCode: String(log.statusCode || 200),
      type: 'HTTP/1.1',
      status: String(log.statusCode || 200),
      akto_account_id: '1000000',
      akto_vxlan_id: '0',
      is_pending: 'false',
      source: 'MIRRORING',
    };
  });
}

function buildSynthesizedCatalogLogs(origin: string): TrafficLogEntry[] {
  const now = Date.now();
  return API_CATALOG.map((item, idx) => {
    const urlPath = item.sampleQuery ? `${item.path}?${item.sampleQuery}` : item.path;
    return {
      id: `catalog_sample_${idx + 1}`,
      timestamp: new Date(now - idx * 1000).toLocaleTimeString(),
      isoDate: new Date(now - idx * 1000).toISOString(),
      method: item.method,
      endpoint: urlPath,
      statusCode: 200,
      durationMs: 14 + (idx % 12),
      status: 'success',
      eventType: `catalog.${item.category}`,
      source: 'api',
      requestHeaders: {
        'content-type': 'application/json',
        origin,
        ...(item.authType === 'Bearer (gw_*)' ? { authorization: 'Bearer gw_sample_redacted' } : {}),
        ...(item.authType === 'Stripe Key Header' ? { 'x-stripe-secret-key': 'sk_test_redacted' } : {}),
      },
      requestBody: item.sampleRequestBody,
      responseBody: item.sampleResponseBody || { success: true },
    };
  });
}

function buildHarDocument(logs: TrafficLogEntry[], origin: string) {
  const host = (() => {
    try {
      return new URL(origin).host;
    } catch {
      return 'localhost:3000';
    }
  })();

  const entries = logs.map((log) => {
    const cleanPath = log.endpoint.startsWith('/') ? log.endpoint : `/${log.endpoint}`;
    const fullUrl = `${origin}${cleanPath}`;
    let queryString: Array<{ name: string; value: string }> = [];
    try {
      const parsed = new URL(fullUrl);
      queryString = Array.from(parsed.searchParams.entries()).map(([name, value]) => ({ name, value }));
    } catch {
      queryString = [];
    }

    const reqText = toSafeJsonString(log.requestBody);
    const resText = toSafeJsonString(log.responseBody || { success: log.status === 'success' });

    const reqHeaders = Object.entries({
      Host: host,
      Accept: 'application/json',
      ...(reqText ? { 'Content-Type': 'application/json' } : {}),
      ...(log.requestHeaders || {}),
    }).map(([name, value]) => ({ name, value: String(value) }));

    return {
      startedDateTime: log.isoDate || new Date().toISOString(),
      time: Math.max(1, log.durationMs || 15),
      request: {
        method: log.method.toUpperCase(),
        url: fullUrl,
        httpVersion: 'HTTP/1.1',
        cookies: [],
        headers: reqHeaders,
        queryString,
        ...(reqText
          ? {
              postData: {
                mimeType: 'application/json',
                text: reqText,
              },
            }
          : {}),
        headersSize: -1,
        bodySize: reqText ? Buffer.byteLength(reqText, 'utf8') : 0,
      },
      response: {
        status: log.statusCode || 200,
        statusText: log.statusCode >= 400 ? 'Error' : 'OK',
        httpVersion: 'HTTP/1.1',
        cookies: [],
        headers: [
          { name: 'Content-Type', value: 'application/json; charset=utf-8' },
        ],
        content: {
          size: Buffer.byteLength(resText, 'utf8'),
          mimeType: 'application/json',
          text: resText,
        },
        redirectURL: '',
        headersSize: -1,
        bodySize: Buffer.byteLength(resText, 'utf8'),
      },
      cache: {},
      timings: {
        send: 1,
        wait: Math.max(1, (log.durationMs || 15) - 2),
        receive: 1,
      },
    };
  });

  return {
    log: {
      version: '1.2',
      creator: {
        name: 'Stripe & USDT Gateway Traffic Connector',
        version: '1.0.0',
      },
      pages: [],
      entries,
    },
  };
}

function buildOpenApiSpec(origin: string) {
  const paths: Record<string, any> = {};

  for (const ep of API_CATALOG) {
    const methodLower = ep.method.toLowerCase();
    if (!paths[ep.path]) paths[ep.path] = {};

    const security =
      ep.authType === 'Bearer (gw_*)'
        ? [{ BearerAuth: [] }, { GatewayHeaderAuth: [] }]
        : ep.authType === 'Stripe Key Header'
        ? [{ StripeKeyHeader: [] }]
        : [];

    const parameters: any[] = [];
    if (ep.sampleQuery) {
      const sp = new URLSearchParams(ep.sampleQuery);
      sp.forEach((val, key) => {
        parameters.push({
          name: key,
          in: 'query',
          required: false,
          schema: { type: 'string', example: val },
        });
      });
    }

    paths[ep.path][methodLower] = {
      tags: [ep.category],
      summary: ep.summary,
      ...(security.length > 0 ? { security } : {}),
      ...(parameters.length > 0 ? { parameters } : {}),
      ...(ep.sampleRequestBody
        ? {
            requestBody: {
              required: true,
              content: {
                'application/json': {
                  schema: { type: 'object', example: ep.sampleRequestBody },
                },
              },
            },
          }
        : {}),
      responses: {
        '200': {
          description: 'Successful JSON response',
          content: {
            'application/json': {
              schema: { type: 'object', example: ep.sampleResponseBody || { success: true } },
            },
          },
        },
      },
    };
  }

  return {
    openapi: '3.0.3',
    info: {
      title: 'Stripe, Virtual Card & USDT Payment Gateway API',
      version: '1.0.0',
      description: 'Discovered API inventory for Akto OpenAPI / Swagger connector ingestion.',
    },
    servers: [{ url: origin }],
    components: {
      securitySchemes: {
        BearerAuth: { type: 'http', scheme: 'bearer' },
        GatewayHeaderAuth: { type: 'apiKey', in: 'header', name: 'x-gateway-api-key' },
        StripeKeyHeader: { type: 'apiKey', in: 'header', name: 'x-stripe-secret-key' },
      },
    },
    paths,
  };
}

function buildPostmanCollection(origin: string) {
  const folderMap = new Map<string, any[]>();

  for (const ep of API_CATALOG) {
    const cleanHost = origin.replace(/^https?:\/\//, '');
    const proto = origin.startsWith('http://') ? 'http' : 'https';
    const pathSegments = ep.path.replace(/^\//, '').split('/');

    const headers: Array<{ key: string; value: string; type: string }> = [
      { key: 'Content-Type', value: 'application/json', type: 'text' },
    ];
    if (ep.authType === 'Bearer (gw_*)') {
      headers.push({ key: 'Authorization', value: 'Bearer {{gateway_api_key}}', type: 'text' });
    } else if (ep.authType === 'Stripe Key Header') {
      headers.push({ key: 'x-stripe-secret-key', value: '{{stripe_secret_key}}', type: 'text' });
    }

    const queryArr: Array<{ key: string; value: string }> = [];
    if (ep.sampleQuery) {
      new URLSearchParams(ep.sampleQuery).forEach((v, k) => queryArr.push({ key: k, value: v }));
    }

    const item = {
      name: `${ep.method} ${ep.path}`,
      request: {
        method: ep.method,
        header: headers,
        url: {
          raw: `${origin}${ep.path}${ep.sampleQuery ? `?${ep.sampleQuery}` : ''}`,
          protocol: proto,
          host: [cleanHost],
          path: pathSegments,
          ...(queryArr.length > 0 ? { query: queryArr } : {}),
        },
        ...(ep.sampleRequestBody
          ? {
              body: {
                mode: 'raw',
                raw: JSON.stringify(ep.sampleRequestBody, null, 2),
                options: { raw: { language: 'json' } },
              },
            }
          : {}),
      },
      response: [],
    };

    const existing = folderMap.get(ep.category) || [];
    existing.push(item);
    folderMap.set(ep.category, existing);
  }

  return {
    info: {
      name: 'Payment Gateway & USDT API Inventory (Akto)',
      schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
    },
    item: Array.from(folderMap.entries()).map(([folder, items]) => ({
      name: folder.toUpperCase(),
      item: items,
    })),
  };
}

async function pushBatchToAkto(logs: TrafficLogEntry[], hostHeader: string): Promise<{ ok: boolean; count: number; message: string }> {
  if (!aktoState.collectorUrl) {
    return { ok: false, count: 0, message: 'Akto collector URL is not configured.' };
  }
  if (logs.length === 0) {
    return { ok: true, count: 0, message: 'No captured traffic entries to push.' };
  }

  const batchData = buildAktoBatchRecords(logs, hostHeader);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (aktoState.apiKey) {
    headers['Authorization'] = `Bearer ${aktoState.apiKey}`;
    headers['x-akto-token'] = aktoState.apiKey;
  }

  const res = await fetch(aktoState.collectorUrl, {
    method: 'POST',
    headers,
    body: JSON.stringify({ batchData }),
  });

  aktoState.lastPushAt = new Date().toISOString();
  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    aktoState.lastPushStatus = `HTTP ${res.status}: ${errText.slice(0, 120)}`;
    return { ok: false, count: 0, message: aktoState.lastPushStatus };
  }

  aktoState.pushedCount += batchData.length;
  aktoState.lastPushStatus = `HTTP ${res.status} OK (${batchData.length} events pushed)`;
  return { ok: true, count: batchData.length, message: aktoState.lastPushStatus };
}

export function notifyTrafficCaptured(entry: TrafficLogEntry, hostHeader = 'localhost:3000') {
  if (!aktoState.autoMirror || !aktoState.collectorUrl) return;
  if (entry.endpoint.startsWith('/api/traffic-connector')) return;

  pendingMirrorQueue.push(entry);
  if (pendingMirrorQueue.length > 50) {
    pendingMirrorQueue.shift();
  }

  if (!mirrorFlushTimer) {
    mirrorFlushTimer = setTimeout(async () => {
      mirrorFlushTimer = null;
      const batch = pendingMirrorQueue.splice(0, pendingMirrorQueue.length);
      if (batch.length > 0) {
        try {
          await pushBatchToAkto(batch, hostHeader);
        } catch (err: any) {
          aktoState.lastPushAt = new Date().toISOString();
          aktoState.lastPushStatus = err?.message || 'Auto-mirror push failed';
        }
      }
    }, 3000);
  }
}

export function createTrafficConnectorRouter(deps: {
  getEventLogs: () => TrafficLogEntry[];
  clearEventLogs: () => void;
  getEndpointMetrics: () => Map<string, EndpointMetricRecord>;
}) {
  const router = express.Router();

  const getFilteredTrafficLogs = (): TrafficLogEntry[] => {
    return deps
      .getEventLogs()
      .filter((l) => !l.endpoint.startsWith('/api/traffic-connector'));
  };

  // 1. Live Discovered API Inventory + Traffic Buffer Summary
  router.get('/traffic-connector/inventory', (req: Request, res: Response) => {
    const origin = getBaseOrigin(req);
    const logs = getFilteredTrafficLogs();
    const metricsMap = deps.getEndpointMetrics();

    const inventoryMap = new Map<
      string,
      {
        key: string;
        method: string;
        path: string;
        category: string;
        authType: string;
        summary: string;
        hits: number;
        avgLatencyMs: number;
        errors: number;
        lastStatusCode: number | null;
        discoveredFrom: 'catalog+live' | 'catalog' | 'live';
      }
    >();

    for (const def of API_CATALOG) {
      const k = `${def.method} ${def.path}`;
      inventoryMap.set(k, {
        key: k,
        method: def.method,
        path: def.path,
        category: def.category,
        authType: def.authType,
        summary: def.summary,
        hits: 0,
        avgLatencyMs: 0,
        errors: 0,
        lastStatusCode: null,
        discoveredFrom: 'catalog',
      });
    }

    metricsMap.forEach((metric) => {
      if (metric.endpoint.startsWith('/api/traffic-connector')) return;
      const cleanPath = metric.endpoint.split('?')[0];
      const k = `${metric.method.toUpperCase()} ${cleanPath}`;
      const existing = inventoryMap.get(k);
      if (existing) {
        existing.hits += metric.count;
        existing.avgLatencyMs = metric.avgDurationMs;
        existing.errors += metric.errors;
        existing.lastStatusCode = metric.lastStatusCode;
        existing.discoveredFrom = 'catalog+live';
      } else {
        inventoryMap.set(k, {
          key: k,
          method: metric.method.toUpperCase(),
          path: cleanPath,
          category: cleanPath.startsWith('/api/v1/usdt') ? 'usdt-gateway' : 'api',
          authType: cleanPath.startsWith('/api/v1/usdt') ? 'Bearer (gw_*)' : 'Public / Console',
          summary: 'Observed live HTTP traffic route',
          hits: metric.count,
          avgLatencyMs: metric.avgDurationMs,
          errors: metric.errors,
          lastStatusCode: metric.lastStatusCode,
          discoveredFrom: 'live',
        });
      }
    });

    return res.json({
      success: true,
      origin,
      capturedTrafficCount: logs.length,
      inventory: Array.from(inventoryMap.values()),
      recentTraffic: logs.slice(0, 25),
      connector: {
        collectorUrl: aktoState.collectorUrl,
        hasApiKey: aktoState.hasApiKey,
        autoMirror: aktoState.autoMirror,
        pushedCount: aktoState.pushedCount,
        lastPushAt: aktoState.lastPushAt,
        lastPushStatus: aktoState.lastPushStatus,
      },
    });
  });

  // 2. Download HAR 1.2 Traffic File (Akto Traffic Upload / HAR Connector)
  router.get('/traffic-connector/export/har', (req: Request, res: Response) => {
    const origin = getBaseOrigin(req);
    const liveLogs = getFilteredTrafficLogs();
    const logsToExport =
      liveLogs.length >= 5
        ? liveLogs
        : [...liveLogs, ...buildSynthesizedCatalogLogs(origin)];

    const har = buildHarDocument(logsToExport, origin);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="akto-api-traffic.har"');
    return res.send(JSON.stringify(har, null, 2));
  });

  // 3. Download OpenAPI 3.0.3 Spec (Akto Swagger/OpenAPI Connector)
  router.get('/traffic-connector/export/openapi', (req: Request, res: Response) => {
    const origin = getBaseOrigin(req);
    const spec = buildOpenApiSpec(origin);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="gateway-openapi-3.0.json"');
    return res.send(JSON.stringify(spec, null, 2));
  });

  // 4. Download Postman Collection v2.1 (Akto Postman Connector)
  router.get('/traffic-connector/export/postman', (req: Request, res: Response) => {
    const origin = getBaseOrigin(req);
    const collection = buildPostmanCollection(origin);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="gateway-postman-collection.json"');
    return res.send(JSON.stringify(collection, null, 2));
  });

  // 5. Export Akto Batch Data JSON
  router.get('/traffic-connector/export/akto-batch', (req: Request, res: Response) => {
    const origin = getBaseOrigin(req);
    const liveLogs = getFilteredTrafficLogs();
    const logsToExport =
      liveLogs.length > 0 ? liveLogs : buildSynthesizedCatalogLogs(origin);
    const hostHeader = req.get('host') || 'localhost:3000';

    const payload = { batchData: buildAktoBatchRecords(logsToExport, hostHeader) };
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="akto-traffic-batch.json"');
    return res.send(JSON.stringify(payload, null, 2));
  });

  // 6. Generate Real Sample Traffic Burst across local APIs
  router.post('/traffic-connector/sample-traffic', async (req: Request, res: Response) => {
    const port = process.env.PORT || 3000;
    const localBase = `http://127.0.0.1:${port}`;
    const gatewayKey =
      (req.headers['x-gateway-api-key'] as string) ||
      (req.body?.gatewayApiKey as string) ||
      '';

    const probeTargets: Array<{ method: 'GET' | 'POST'; path: string; headers?: Record<string, string>; body?: any }> = [
      { method: 'GET', path: '/api/config' },
      { method: 'GET', path: '/api/rate-limit-status' },
      { method: 'GET', path: '/api/exchange-rates?base=USD' },
      { method: 'GET', path: '/api/custom-gateway/networks' },
      { method: 'GET', path: '/api/custom-gateway/keys' },
      { method: 'GET', path: '/api/custom-gateway/wallets' },
      { method: 'GET', path: '/api/virtual-card' },
      { method: 'GET', path: '/api/payment-intents' },
    ];

    if (gatewayKey.trim()) {
      probeTargets.push(
        {
          method: 'GET',
          path: '/api/v1/usdt/health',
          headers: { Authorization: `Bearer ${gatewayKey.trim()}` },
        },
        {
          method: 'GET',
          path: '/api/v1/usdt/invoices',
          headers: { Authorization: `Bearer ${gatewayKey.trim()}` },
        }
      );
    }

    const results: Array<{ method: string; path: string; status: number }> = [];
    for (const target of probeTargets) {
      try {
        const resp = await fetch(`${localBase}${target.path}`, {
          method: target.method,
          headers: {
            'Content-Type': 'application/json',
            ...(target.headers || {}),
          },
          ...(target.body ? { body: JSON.stringify(target.body) } : {}),
        });
        results.push({ method: target.method, path: target.path, status: resp.status });
      } catch {
        results.push({ method: target.method, path: target.path, status: 0 });
      }
    }

    return res.json({
      success: true,
      probedCount: results.length,
      results,
      capturedTrafficCount: getFilteredTrafficLogs().length,
    });
  });

  // 7. Save Akto Collector Ingestion Configuration
  router.post('/traffic-connector/config', (req: Request, res: Response) => {
    const { collectorUrl, apiKey, autoMirror } = req.body || {};
    const trimmedUrl = typeof collectorUrl === 'string' ? collectorUrl.trim() : '';

    if (trimmedUrl && isPrivateOrMetadataUrl(trimmedUrl)) {
      return res.status(400).json({
        success: false,
        error: 'Please enter a valid http:// or https:// Akto Data Ingestion URL.',
      });
    }

    aktoState.collectorUrl = trimmedUrl;
    if (typeof apiKey === 'string' && apiKey.trim()) {
      aktoState.apiKey = apiKey.trim();
      aktoState.hasApiKey = true;
    } else if (apiKey === '') {
      aktoState.apiKey = '';
      aktoState.hasApiKey = false;
    }
    aktoState.autoMirror = Boolean(autoMirror && trimmedUrl);

    return res.json({
      success: true,
      connector: {
        collectorUrl: aktoState.collectorUrl,
        hasApiKey: aktoState.hasApiKey,
        autoMirror: aktoState.autoMirror,
        pushedCount: aktoState.pushedCount,
        lastPushAt: aktoState.lastPushAt,
        lastPushStatus: aktoState.lastPushStatus,
      },
    });
  });

  // 8. Push Captured Traffic Batch Directly to Configured Akto Collector
  router.post('/traffic-connector/push-akto', async (req: Request, res: Response) => {
    const overrideUrl = typeof req.body?.collectorUrl === 'string' ? req.body.collectorUrl.trim() : '';
    if (overrideUrl) {
      if (isPrivateOrMetadataUrl(overrideUrl)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid collector URL. Use http:// or https://.',
        });
      }
      aktoState.collectorUrl = overrideUrl;
    }

    if (typeof req.body?.apiKey === 'string' && req.body.apiKey.trim()) {
      aktoState.apiKey = req.body.apiKey.trim();
      aktoState.hasApiKey = true;
    }

    if (!aktoState.collectorUrl) {
      return res.status(400).json({
        success: false,
        error: 'Enter your Akto Data Ingestion URL first (or download the .har / OpenAPI file to upload manually).',
      });
    }

    try {
      const origin = getBaseOrigin(req);
      const liveLogs = getFilteredTrafficLogs();
      const logsToPush =
        liveLogs.length > 0 ? liveLogs.slice(0, 50) : buildSynthesizedCatalogLogs(origin);
      const hostHeader = req.get('host') || 'localhost:3000';
      const pushResult = await pushBatchToAkto(logsToPush, hostHeader);

      if (!pushResult.ok) {
        return res.status(502).json({
          success: false,
          error: pushResult.message,
        });
      }

      return res.json({
        success: true,
        pushedCount: pushResult.count,
        message: pushResult.message,
      });
    } catch (err: any) {
      aktoState.lastPushAt = new Date().toISOString();
      aktoState.lastPushStatus = err?.message || 'Network error reaching Akto collector';
      return res.status(502).json({
        success: false,
        error: aktoState.lastPushStatus,
      });
    }
  });

  // 9. Clear Captured Traffic Buffer
  router.delete('/traffic-connector/logs', (_req: Request, res: Response) => {
    deps.clearEventLogs();
    return res.json({ success: true });
  });

  return router;
}
