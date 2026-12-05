import React, { useState, useEffect, useCallback } from 'react';
import {
  BookOpen,
  Copy,
  Check,
  Terminal,
  ShieldCheck,
  KeyRound,
  RefreshCw,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ListChecks,
} from 'lucide-react';
import pwaMobileShowcase from '../assets/images/pwa_mobile_showcase_1790806977280.jpg';
import { parseJsonResponse } from '../utils/safeFetchJson';

interface DeploymentGuideTabProps {
  activeApiKey?: string;
  setActiveApiKey?: React.Dispatch<React.SetStateAction<string>>;
  lang?: 'bn' | 'en';
}

interface BackendEnvCheckItem {
  name: string;
  provider: string;
  required: boolean;
  status: 'valid' | 'missing' | 'invalid';
  reason: string;
  configured?: boolean;
  keyValid?: boolean;
  serviceReachable?: boolean;
  latencyMs?: number | null;
}

interface IntegrationHealthProbe {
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

interface EnvVarSpec {
  name: string;
  provider: string;
  requiredFor: string;
  exampleValue: string;
  descriptionEn: string;
  descriptionBn: string;
}

const GATEWAY_ENV_SPECS: EnvVarSpec[] = [
  {
    name: 'AAMARPAY_STORE_ID',
    provider: 'aamarPay',
    requiredFor: 'Official Sandbox / Live',
    exampleValue: 'aamarpaytest',
    descriptionEn: 'Merchant Store ID from aamarPay panel (use aamarpaytest for official public sandbox).',
    descriptionBn: 'aamarPay মার্চেন্ট Store ID (অফিসিয়াল পাবলিক স্যান্ডবক্সের জন্য aamarpaytest)।',
  },
  {
    name: 'AAMARPAY_SIGNATURE_KEY',
    provider: 'aamarPay',
    requiredFor: 'Official Sandbox / Live',
    exampleValue: 'dbb74894e82415a2f7ff0ec3a97e4183',
    descriptionEn: 'Server-only signature key used for checkout session creation and trxcheck validation.',
    descriptionBn: 'চেকআউট সেশন ও trxcheck যাচাইয়ের জন্য সার্ভার-সাইড সিগনেচার কী।',
  },
  {
    name: 'SSLCOMMERZ_STORE_ID',
    provider: 'SSLCommerz',
    requiredFor: 'Official Sandbox / Live',
    exampleValue: 'your_sandbox_store_id',
    descriptionEn: 'Store ID issued by developer.sslcommerz.com (sandbox) or SSLCommerz merchant panel.',
    descriptionBn: 'developer.sslcommerz.com (স্যান্ডবক্স) বা লাইভ প্যানেল থেকে প্রাপ্ত Store ID।',
  },
  {
    name: 'SSLCOMMERZ_STORE_PASSWD',
    provider: 'SSLCommerz',
    requiredFor: 'Official Sandbox / Live',
    exampleValue: 'your_sandbox_store_passwd',
    descriptionEn: 'Server-only Store Password for gwprocess/v4 API and validationserverAPI.php IPN checks.',
    descriptionBn: 'সেশন তৈরি ও validationserverAPI.php IPN ভেরিফিকেশনের জন্য Store Password।',
  },
  {
    name: 'RESEND_API_KEY',
    provider: 'Resend',
    requiredFor: 'Live Receipt Dispatch',
    exampleValue: 're_xxxxxxxxxxxxxxxxx',
    descriptionEn: 'Server-only Bearer API token from Resend Dashboard -> API Keys.',
    descriptionBn: 'Resend ড্যাশবোর্ডের API Keys থেকে তৈরি সার্ভার-সাইড Bearer টোকেন (re_...)।',
  },
  {
    name: 'RESEND_FROM_EMAIL',
    provider: 'Resend',
    requiredFor: 'Live Receipt Dispatch',
    exampleValue: 'onboarding@resend.dev',
    descriptionEn: 'Verified sender address (onboarding@resend.dev for test, or receipts@yourdomain.com).',
    descriptionBn: 'ভেরিফায়েড প্রেরক ইমেইল (টেস্টের জন্য onboarding@resend.dev বা নিজস্ব ডোমেইন)।',
  },
  {
    name: 'CUSTOM_GATEWAY_API_KEY',
    provider: 'Custom Gateway',
    requiredFor: 'Optional Override',
    exampleValue: 'gw_live_your_static_key',
    descriptionEn: 'Optional persistent gw_... key for local cURL scripts across server restarts.',
    descriptionBn: 'সার্ভার রিস্টার্টের পরও cURL/স্ক্রিপ্টে ব্যবহারের জন্য ঐচ্ছিক স্থায়ী gw_... কী।',
  },
  {
    name: 'CUSTOM_GATEWAY_WEBHOOK_SECRET',
    provider: 'Custom Gateway',
    requiredFor: 'Optional HMAC Signing',
    exampleValue: 'whsec_local_hmac_secret',
    descriptionEn: 'Optional HMAC-SHA256 signing secret attached to outbound gateway webhook events.',
    descriptionBn: 'আউটবাউন্ড গেটওয়ে ওয়েবহুক ইভেন্টে HMAC-SHA256 সিগনেচার দেওয়ার ঐচ্ছিক সিক্রেট।',
  },
  {
    name: 'ETHERSCAN_API_KEY',
    provider: 'Etherscan V2',
    requiredFor: 'Optional On-Chain Audit',
    exampleValue: 'your_etherscan_v2_key',
    descriptionEn: 'Optional multi-chain explorer key for verifying USDT / EVM transactions.',
    descriptionBn: 'USDT ও EVM অন-চেইন লেনদেন যাচাইয়ের জন্য ঐচ্ছিক Etherscan V2 API কী।',
  },
];

const LOCAL_GATEWAY_ENV_SNIPPET = `# 1. Bangladesh Official Payment Gateways (configure at least one for official API mode)
AAMARPAY_STORE_ID=aamarpaytest
AAMARPAY_SIGNATURE_KEY=dbb74894e82415a2f7ff0ec3a97e4183

SSLCOMMERZ_STORE_ID=
SSLCOMMERZ_STORE_PASSWD=

# 2. Resend Transactional Email (free test sender: onboarding@resend.dev)
RESEND_API_KEY=
RESEND_FROM_EMAIL=onboarding@resend.dev

# 3. Optional Custom Gateway & Explorer Overrides
CUSTOM_GATEWAY_API_KEY=
CUSTOM_GATEWAY_WEBHOOK_SECRET=
ETHERSCAN_API_KEY=

PORT=3000`;

const LOCAL_CURL_VERIFY_SNIPPET = `# Step A: Mint a local session key (or use CUSTOM_GATEWAY_API_KEY)
KEY=$(curl -s -X POST http://127.0.0.1:3000/api/custom-gateway/keys \\
  -H "Content-Type: application/json" \\
  -d '{"name":"Local Verify","mode":"test"}' | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8'));console.log(d.apiKey)")

# Step B: Verify readiness flags (no secrets returned)
curl -s http://127.0.0.1:3000/api/v1/bd-gateway/status \\
  -H "x-gateway-api-key: $KEY" \\
  -H "Authorization: Bearer $KEY"`;

interface ChecklistStep {
  id: string;
  titleEn: string;
  titleBn: string;
  detailEn: string;
  detailBn: string;
  command?: string;
}

const LOCAL_CHECKLIST_STEPS: ChecklistStep[] = [
  {
    id: 'copy-env',
    titleEn: '1. Create your local .env file from .env.example',
    titleBn: '১. .env.example থেকে লোকাল .env ফাইল তৈরি করুন',
    detailEn: 'Keep .env out of git version control so merchant keys and Resend tokens stay private.',
    detailBn: 'টার্মিনালে নিচের কমান্ড চালিয়ে .env ফাইল তৈরি করুন (এটি কখনো গিট-এ কমিট করবেন না)।',
    command: 'cp .env.example .env',
  },
  {
    id: 'gateway-creds',
    titleEn: '2. Populate aamarPay or SSLCommerz sandbox credentials',
    titleBn: '২. aamarPay বা SSLCommerz স্যান্ডবক্স ক্রেডেনশিয়াল বসান',
    detailEn: 'Set AAMARPAY_STORE_ID=aamarpaytest + AAMARPAY_SIGNATURE_KEY=dbb74894e82415a2f7ff0ec3a97e4183 (or SSLCOMMERZ_STORE_ID & SSLCOMMERZ_STORE_PASSWD from developer.sslcommerz.com).',
    detailBn: 'aamarPay টেস্টের জন্য AAMARPAY_STORE_ID ও AAMARPAY_SIGNATURE_KEY বসান, অথবা developer.sslcommerz.com থেকে SSLCommerz স্যান্ডবক্স আইডি/পাসওয়ার্ড নিন।',
  },
  {
    id: 'resend-creds',
    titleEn: '3. Add RESEND_API_KEY and RESEND_FROM_EMAIL',
    titleBn: '৩. RESEND_API_KEY এবং RESEND_FROM_EMAIL সেট করুন',
    detailEn: 'Create a free API key at resend.com. Use onboarding@resend.dev for initial self-tests, or verify your domain DNS (SPF/DKIM/DMARC) for production sender emails.',
    detailBn: 'resend.com থেকে ফ্রি API কী নিয়ে RESEND_API_KEY-তে দিন। শুরুতে onboarding@resend.dev বা নিজস্ব ভেরিফায়েড ডোমেইন ইমেইল ব্যবহার করুন।',
  },
  {
    id: 'restart-server',
    titleEn: '4. Start or restart the local server on port 3000',
    titleBn: '৪. পোর্ট ৩০০০-এ লোকাল সার্ভার চালু বা রিস্টার্ট করুন',
    detailEn: 'Node.js loads .env variables at boot; restart after any edit to .env or Settings -> Secrets.',
    detailBn: '.env বা Secrets পরিবর্তনের পর নতুন মান লোড করতে সার্ভার রিস্টার্ট করুন।',
    command: 'npm run dev',
  },
  {
    id: 'verify-readiness',
    titleEn: '5. Verify non-secret readiness flags via API or Readiness Check button',
    titleBn: '৫. API বা নিচের বাটনের মাধ্যমে সার্ভার রেডিনেস যাচাই করুন',
    detailEn: 'Confirm /api/v1/bd-gateway/status returns true for the configured providers without exposing secret values.',
    detailBn: '/api/v1/bd-gateway/status এন্ডপয়েন্ট থেকে কোন গেটওয়ে ও ইমেইল প্রোভাইডার সক্রিয় আছে তা যাচাই করুন।',
  },
  {
    id: 'e2e-verify',
    titleEn: '6. Test checkout initiation, IPN callback validation & DNS audit',
    titleBn: '৬. চেকআউট, IPN কলব্যাক ও DNS অডিট এন্ড-টু-এন্ড টেস্ট করুন',
    detailEn: 'Open BDT Deposit -> aamarPay / SSLCommerz + Resend DNS, initiate a sandbox session, verify exact-amount IPN replay protection, and run a live DNS check.',
    detailBn: 'BDT Deposit ট্যাবে গিয়ে একটি স্যান্ডবক্স সেশন তৈরি করুন, IPN ভেরিফিকেশন ও Resend রসিদ লগ এবং Run Live DNS Check পরীক্ষা করুন।',
  },
];

const SERVER_JS_CODE = `require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const Stripe = require('stripe');

const app = express();
const stripe = Stripe(process.env.STRIPE_SECRET_KEY);

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ১. ফ্রন্টএন্ডে Publishable Key পাঠানোর রাউট
app.get('/api/config', (req, res) => {
  res.json({ publishableKey: process.env.STRIPE_PUBLISHABLE_KEY });
});

// ২. Secret Key যাচাইকরণ রাউট
app.get('/api/verify-key', async (req, res) => {
  try {
    const balance = await stripe.balance.retrieve();
    res.json({
      success: true,
      message: 'API Key সম্পূর্ণ সঠিক এবং কার্যকর!',
      livemode: balance.livemode ? 'Live Mode' : 'Test Mode',
    });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// ৩. Payment Intent তৈরি
app.post('/api/create-payment-intent', async (req, res) => {
  try {
    const { amount, currency } = req.body;
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amount || 1000,
      currency: currency || 'usd',
      automatic_payment_methods: { enabled: true },
    });
    res.json({ clientSecret: paymentIntent.client_secret });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ৪. সাবস্ক্রিপশন তৈরি
app.post('/api/create-subscription', async (req, res) => {
  try {
    const { email, priceId } = req.body;
    const customer = await stripe.customers.create({ email });
    const subscription = await stripe.subscriptions.create({
      customer: customer.id,
      items: [{ price: priceId }],
      payment_behavior: 'default_incomplete',
      expand: ['latest_invoice.payment_intent'],
    });
    res.json({
      subscriptionId: subscription.id,
      clientSecret: subscription.latest_invoice.payment_intent.client_secret,
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// ৫. Webhook লিসেনার
app.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    return res.status(400).send(\`Webhook Error: \${err.message}\`);
  }

  if (event.type === 'payment_intent.succeeded') {
    console.log('✅ পেমেন্ট সফল:', event.data.object.id);
  }
  res.json({ received: true });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(\`✅ সার্ভার চালু হয়েছে: http://localhost:\${PORT}\`);
});
module.exports = app;`;

const VERCEL_JSON_CODE = `{
  "version": 2,
  "builds": [
    { "src": "server.js", "use": "@vercel/node" }
  ],
  "routes": [
    { "src": "/api/(.*)", "dest": "server.js" },
    { "src": "/(.*)", "dest": "public/$1" }
  ]
}`;

const ENV_CODE = `# Stripe Secret Key
STRIPE_SECRET_KEY=sk_test_your_secret_key_here

# Stripe Publishable Key
STRIPE_PUBLISHABLE_KEY=pk_test_your_publishable_key_here

# Stripe Webhook Secret
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret_here

PORT=3000`;

export interface ConfigurationChecklistProps {
  lang?: 'bn' | 'en';
  refreshSignal?: number;
  onStatusLoaded?: (payload: {
    readiness: {
      aamarpayConfigured: boolean;
      sslcommerzConfigured: boolean;
      resendConfigured: boolean;
      resendFromEmail: string;
      checkedAt: string;
    } | null;
    error: string | null;
    loading: boolean;
  }) => void;
}

export const ConfigurationChecklist: React.FC<ConfigurationChecklistProps> = ({
  lang = 'bn',
  refreshSignal = 0,
  onStatusLoaded,
}) => {
  const [checking, setChecking] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [envChecklist, setEnvChecklist] = useState<BackendEnvCheckItem[]>([]);
  const [integrationProbes, setIntegrationProbes] = useState<IntegrationHealthProbe[]>([]);
  const [checkedAt, setCheckedAt] = useState<string>('');

  const runHealthCheck = useCallback(async () => {
    setChecking(true);
    setError(null);
    onStatusLoaded?.({ readiness: null, error: null, loading: true });

    try {
      const res = await fetch('/api/health-check');
      const data = await parseJsonResponse(res);
      if (!res.ok || !data?.readiness) {
        throw new Error(data?.error || `Health check returned HTTP ${res.status}`);
      }

      const checkedTime = new Date().toLocaleTimeString();
      const items: BackendEnvCheckItem[] = Array.isArray(data.envChecklist)
        ? data.envChecklist
        : data.variables && typeof data.variables === 'object'
        ? Object.values(data.variables)
        : [];

      setEnvChecklist(items);
      if (Array.isArray(data.integrations)) {
        setIntegrationProbes(data.integrations);
      }
      setCheckedAt(checkedTime);

      onStatusLoaded?.({
        readiness: {
          aamarpayConfigured: Boolean(data.readiness.aamarpayConfigured),
          sslcommerzConfigured: Boolean(data.readiness.sslcommerzConfigured),
          resendConfigured: Boolean(data.readiness.resendConfigured),
          resendFromEmail: String(data.readiness.resendFromEmail || ''),
          checkedAt: checkedTime,
        },
        error: null,
        loading: false,
      });
    } catch (err: any) {
      const message = err?.message || 'Unable to reach /api/health-check';
      setError(message);
      onStatusLoaded?.({ readiness: null, error: message, loading: false });
    } finally {
      setChecking(false);
    }
  }, [onStatusLoaded]);

  useEffect(() => {
    runHealthCheck();
  }, [runHealthCheck, refreshSignal]);

  const validEnvCount = envChecklist.filter((item) => item.status === 'valid').length;
  const issueEnvCount = envChecklist.length - validEnvCount;

  return (
    <section
      id="configuration-checklist"
      className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Configuration Checklist</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {lang === 'bn'
              ? 'ব্যাকএন্ড /api/health-check থেকে লাইভ যাচাই — কোন ভেরিয়েবল ও কী সঠিকভাবে সংযুক্ত (সবুজ) এবং কোনগুলো অনুপস্থিত/ত্রুটিপূর্ণ (লাল)'
              : 'Live backend /api/health-check verification — vertical status list for environment keys and upstream reachability'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {envChecklist.length > 0 && (
            <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
              <span className="text-emerald-400 font-bold">{validEnvCount} Valid</span>
              <span className="text-rose-400 font-bold">{issueEnvCount} Missing / Invalid</span>
            </div>
          )}
          <button
            type="button"
            onClick={runHealthCheck}
            disabled={checking}
            className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 hover:border-slate-500 text-xs font-semibold text-white flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} />
            <span>
              {checking
                ? lang === 'bn'
                  ? 'যাচাই চলছে...'
                  : 'Verifying...'
                : lang === 'bn'
                ? 'আবার যাচাই করুন'
                : 'Re-check Backend'}
            </span>
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-rose-950/30 border border-rose-500/40 rounded-xl px-3.5 py-2.5 text-xs text-rose-300 flex items-center gap-2">
          <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {envChecklist.length === 0 ? (
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 text-center text-xs text-slate-400">
          {checking
            ? lang === 'bn'
              ? '/api/health-check থেকে কনফিগারেশন পরীক্ষা করা হচ্ছে...'
              : 'Checking configuration via /api/health-check...'
            : lang === 'bn'
            ? 'ব্যাকএন্ড এনভায়রনমেন্ট ডেটা লোড করতে উপরের বাটনে ক্লিক করুন।'
            : 'Click Re-check Backend to inspect live environment variable status.'}
        </div>
      ) : (
        <ul className="divide-y divide-slate-800 bg-slate-950 border border-slate-800 rounded-xl overflow-hidden">
          {envChecklist.map((item) => {
            const isValid = item.status === 'valid';
            return (
              <li
                key={item.name}
                className={`p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition ${
                  isValid ? 'bg-emerald-950/10' : 'bg-rose-950/10'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <span
                    className={`mt-0.5 shrink-0 ${
                      isValid ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {isValid ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <XCircle className="w-4 h-4" />
                    )}
                  </span>

                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-white">
                        {item.name}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        {item.provider} · {item.required ? 'Required for Live' : 'Optional'}
                      </span>
                    </div>
                    <p
                      className={`text-[11px] leading-snug ${
                        isValid ? 'text-emerald-200/90' : 'text-rose-200/90'
                      }`}
                    >
                      {item.reason}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 pl-7 sm:pl-0 shrink-0 font-mono text-[10px] tabular-nums">
                  <span className={item.keyValid ? 'text-emerald-300' : 'text-rose-300'}>
                    Key: {item.keyValid ? 'VALID' : item.configured ? 'INVALID' : 'MISSING'}
                  </span>
                  <span className={item.serviceReachable ? 'text-emerald-300' : 'text-slate-400'}>
                    Service: {item.serviceReachable ? 'REACHABLE' : 'SKIPPED'}
                    {typeof item.latencyMs === 'number' && item.latencyMs > 0
                      ? ` (${item.latencyMs}ms)`
                      : ''}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-bold uppercase ${
                      isValid
                        ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-400'
                        : 'bg-rose-950/60 border-rose-500/50 text-rose-400'
                    }`}
                  >
                    {isValid ? 'valid' : item.status}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Live Upstream Gateway & Resend Connectivity Probes */}
      {integrationProbes.length > 0 && (
        <div className="space-y-2.5 pt-2">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
              {lang === 'bn'
                ? 'লাইভ গেটওয়ে ও Resend ইমেইল কানেক্টিভিটি যাচাই'
                : 'Live Gateway Key Integrity & Email Connectivity Probes'}
            </h4>
            <span className="text-[11px] font-mono text-slate-400">
              Real-time server-to-provider TLS handshake
            </span>
          </div>

          <div className="overflow-x-auto bg-slate-950 border border-slate-800 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] text-slate-400 font-mono">
                  <th className="py-2.5 px-3">Service</th>
                  <th className="py-2.5 px-3">Key Integrity</th>
                  <th className="py-2.5 px-3">Connectivity</th>
                  <th className="py-2.5 px-3 text-right">Latency</th>
                  <th className="py-2.5 px-3">Health</th>
                  <th className="py-2.5 px-3">Diagnostic Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-[11px]">
                {integrationProbes.map((probe) => {
                  const isHealthy = probe.overallStatus === 'healthy';
                  const isDegraded = probe.overallStatus === 'degraded';
                  return (
                    <tr key={probe.id} className="hover:bg-slate-900/50 transition align-top">
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <div className="font-bold text-white">{probe.name}</div>
                        <div className="text-[10px] font-mono text-slate-500">
                          {probe.endpointChecked}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                        <span
                          className={
                            probe.keyIntegrity === 'valid'
                              ? 'text-emerald-400 font-bold uppercase'
                              : 'text-rose-400 font-bold uppercase'
                          }
                        >
                          {probe.keyIntegrity}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-mono whitespace-nowrap text-slate-300">
                        {probe.connectivity.toUpperCase()}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-300 whitespace-nowrap">
                        {probe.latencyMs !== null ? `${probe.latencyMs} ms` : '—'}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-mono font-bold uppercase ${
                            isHealthy
                              ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-400'
                              : isDegraded
                              ? 'bg-amber-950/60 border-amber-500/50 text-amber-300'
                              : 'bg-rose-950/60 border-rose-500/50 text-rose-400'
                          }`}
                        >
                          {isHealthy ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : isDegraded ? (
                            <AlertTriangle className="w-3 h-3" />
                          ) : (
                            <XCircle className="w-3 h-3" />
                          )}
                          <span>{probe.overallStatus}</span>
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-300 leading-snug min-w-[230px]">
                        {probe.summary}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {checkedAt && (
        <div className="text-[11px] font-mono text-slate-500 flex items-center justify-between pt-1 tabular-nums">
          <span>Server health endpoint: GET /api/health-check (secret values masked)</span>
          <span>Last verified: {checkedAt}</span>
        </div>
      )}
    </section>
  );
};

export const DeploymentGuideTab: React.FC<DeploymentGuideTabProps> = ({
  lang = 'bn',
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});
  const [checkingReadiness, setCheckingReadiness] = useState<boolean>(false);
  const [healthRefreshTick, setHealthRefreshTick] = useState<number>(0);
  const [readinessProbe, setReadinessProbe] = useState<{
    aamarpayConfigured: boolean;
    sslcommerzConfigured: boolean;
    resendConfigured: boolean;
    resendFromEmail: string;
    checkedAt: string;
  } | null>(null);
  const [probeError, setProbeError] = useState<string | null>(null);

  const handleCopy = (text: string, id: string) => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text);
    }
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const toggleStep = (id: string) => {
    setCheckedSteps((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const completedCount = LOCAL_CHECKLIST_STEPS.filter((s) => Boolean(checkedSteps[s.id])).length;

  const handleChecklistStatusLoaded = useCallback(
    (payload: {
      readiness: {
        aamarpayConfigured: boolean;
        sslcommerzConfigured: boolean;
        resendConfigured: boolean;
        resendFromEmail: string;
        checkedAt: string;
      } | null;
      error: string | null;
      loading: boolean;
    }) => {
      setCheckingReadiness(payload.loading);
      setProbeError(payload.error);
      if (payload.readiness) {
        setReadinessProbe(payload.readiness);
        setCheckedSteps((prev) => ({ ...prev, 'verify-readiness': true }));
      }
    },
    []
  );

  const handleVerifyLocalReadiness = () => {
    setHealthRefreshTick((t) => t + 1);
  };

  return (
    <div className="space-y-6 text-left max-w-5xl mx-auto">
      {/* Header */}
      <div className="border-b border-slate-800 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-400" />
            {lang === 'bn' ? 'প্রোজেক্ট ডেপ্লয়মেন্ট ও গেটওয়ে ডকুমেন্টেশন' : 'Deployment & Gateway Documentation'}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {lang === 'bn'
              ? 'লোকাল এনভায়রনমেন্ট ভেরিয়েবল কনফিগারেশন, যাচাই চেকলিস্ট ও ডেপ্লয়মেন্ট রেফারেন্স'
              : 'Local environment variable reference, step-by-step verification checklist, and deployment guides'}
          </p>
        </div>
      </div>

      {/* Dynamic Backend Configuration Checklist Component */}
      <ConfigurationChecklist
        lang={lang}
        refreshSignal={healthRefreshTick}
        onStatusLoaded={handleChecklistStatusLoaded}
      />

      {/* Gateway Documentation Section */}
      <section
        id="gateway-documentation"
        className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-emerald-400" />
              <span>Gateway Documentation</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {lang === 'bn'
                ? 'aamarPay, SSLCommerz, Resend এবং কাস্টম গেটওয়ে সিক্রেটসের পূর্ণাঙ্গ এনভায়রনমেন্ট ভেরিয়েবল তালিকা ও লোকাল সেটআপ চেকলিস্ট'
                : 'Exact server-side environment variables and local verification checklist for aamarPay, SSLCommerz, Resend, and Custom Gateway'}
            </p>
          </div>
          <div className="text-xs font-mono text-slate-400 tabular-nums shrink-0">
            Checklist: <span className="text-white font-bold">{completedCount}/{LOCAL_CHECKLIST_STEPS.length}</span>
          </div>
        </div>

        {/* Exact Environment Variables Reference Table */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
              {lang === 'bn' ? 'সার্ভার এনভায়রনমেন্ট ভেরিয়েবল রেফারেন্স (.env / Secrets)' : 'Server Environment Variables Reference (.env / Secrets)'}
            </h4>
            <span className="text-[11px] font-mono text-slate-400">
              Server-side only · Never prefix with VITE_
            </span>
          </div>

          <div className="overflow-x-auto bg-slate-950 border border-slate-800 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] text-slate-400 font-mono">
                  <th className="py-2.5 px-3">Variable Name</th>
                  <th className="py-2.5 px-3">Provider</th>
                  <th className="py-2.5 px-3">Mode / Scope</th>
                  <th className="py-2.5 px-3">Sandbox / Format Example</th>
                  <th className="py-2.5 px-3">Purpose</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-[11px]">
                {GATEWAY_ENV_SPECS.map((spec) => (
                  <tr key={spec.name} className="hover:bg-slate-900/50 transition align-top">
                    <td className="py-2.5 px-3 font-mono font-bold text-emerald-300 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span>{spec.name}</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(spec.name, `env_${spec.name}`)}
                          aria-label={`Copy ${spec.name}`}
                          className="p-1 rounded bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-white cursor-pointer"
                        >
                          {copiedKey === `env_${spec.name}` ? (
                            <Check className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-200 font-semibold whitespace-nowrap">
                      {spec.provider}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-400 whitespace-nowrap">
                      {spec.requiredFor}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-cyan-300 whitespace-nowrap">
                      {spec.exampleValue}
                    </td>
                    <td className="py-2.5 px-3 text-slate-300 leading-relaxed min-w-[220px]">
                      {lang === 'bn' ? spec.descriptionBn : spec.descriptionEn}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Copyable Local .env Template for Gateways & Resend */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-200 flex items-center gap-2">
              <Terminal className="w-3.5 h-3.5 text-indigo-400" />
              <span>
                {lang === 'bn'
                  ? 'লোকাল .env টেমপ্লেট (aamarPay · SSLCommerz · Resend)'
                  : 'Local .env Template (aamarPay · SSLCommerz · Resend)'}
              </span>
            </h4>
            <button
              type="button"
              onClick={() => handleCopy(LOCAL_GATEWAY_ENV_SNIPPET, 'gw_env_block')}
              className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1 cursor-pointer"
            >
              {copiedKey === 'gw_env_block' ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedKey === 'gw_env_block' ? 'Copied' : 'Copy .env Block'}</span>
            </button>
          </div>
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 font-mono text-xs text-slate-300 overflow-x-auto">
            <pre>{LOCAL_GATEWAY_ENV_SNIPPET}</pre>
          </div>
        </div>

        {/* Step-by-Step Local Configuration & Verification Checklist */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h4 className="text-xs font-bold text-slate-200 flex items-center gap-2">
              <ListChecks className="w-4 h-4 text-emerald-400" />
              <span>
                {lang === 'bn'
                  ? 'লোকাল কনফিগারেশন ও ভেরিফিকেশন চেকলিস্ট (ধাপে ধাপে)'
                  : 'Step-by-Step Local Configuration & Verification Checklist'}
              </span>
            </h4>

            <button
              type="button"
              onClick={handleVerifyLocalReadiness}
              disabled={checkingReadiness}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50 self-start sm:self-auto"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checkingReadiness ? 'animate-spin' : ''}`} />
              <span>
                {checkingReadiness
                  ? lang === 'bn'
                    ? 'যাচাই হচ্ছে...'
                    : 'Checking Local Server...'
                  : lang === 'bn'
                  ? 'লোকাল সার্ভার রেডিনেস যাচাই করুন'
                  : 'Verify Local Readiness Now'}
              </span>
            </button>
          </div>

          {readinessProbe && (
            <div className="bg-slate-950 border border-emerald-500/40 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-mono">
              <div className="flex items-center gap-2 text-emerald-300 font-bold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Live Probe ({readinessProbe.checkedAt})</span>
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                <span>
                  aamarPay:{' '}
                  <strong className={readinessProbe.aamarpayConfigured ? 'text-emerald-400' : 'text-amber-300'}>
                    {readinessProbe.aamarpayConfigured ? 'CONFIGURED' : 'LOCAL_SANDBOX'}
                  </strong>
                </span>
                <span>
                  SSLCommerz:{' '}
                  <strong className={readinessProbe.sslcommerzConfigured ? 'text-emerald-400' : 'text-amber-300'}>
                    {readinessProbe.sslcommerzConfigured ? 'CONFIGURED' : 'LOCAL_SANDBOX'}
                  </strong>
                </span>
                <span>
                  Resend:{' '}
                  <strong className={readinessProbe.resendConfigured ? 'text-emerald-400' : 'text-amber-300'}>
                    {readinessProbe.resendConfigured
                      ? readinessProbe.resendFromEmail || 'CONFIGURED'
                      : 'PREVIEW_MODE'}
                  </strong>
                </span>
              </div>
            </div>
          )}

          {probeError && (
            <div className="bg-rose-950/30 border border-rose-500/30 rounded-xl px-3.5 py-2.5 text-xs text-rose-300">
              {probeError}
            </div>
          )}

          <div className="divide-y divide-slate-800 bg-slate-950 border border-slate-800 rounded-xl">
            {LOCAL_CHECKLIST_STEPS.map((step) => {
              const checked = Boolean(checkedSteps[step.id]);
              return (
                <div key={step.id} className="p-3.5 space-y-2">
                  <label className="flex items-start gap-3 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleStep(step.id)}
                      className="mt-0.5 rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-emerald-500"
                    />
                    <div className="flex-1 min-w-0">
                      <div
                        className={`text-xs font-bold ${
                          checked ? 'text-emerald-300 line-through' : 'text-white'
                        }`}
                      >
                        {lang === 'bn' ? step.titleBn : step.titleEn}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                        {lang === 'bn' ? step.detailBn : step.detailEn}
                      </p>
                    </div>
                  </label>

                  {step.command && (
                    <div className="ml-7 flex items-center justify-between gap-2 bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 font-mono text-[11px] text-indigo-300">
                      <code>{step.command}</code>
                      <button
                        type="button"
                        onClick={() => handleCopy(step.command!, `cmd_${step.id}`)}
                        className="text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        {copiedKey === `cmd_${step.id}` ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>{copiedKey === `cmd_${step.id}` ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Terminal Verification cURL Snippet */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
                <span>
                  {lang === 'bn'
                    ? 'টার্মিনাল cURL ভেরিফিকেশন কমান্ড'
                    : 'Terminal cURL Verification Command'}
                </span>
              </span>
              <button
                type="button"
                onClick={() => handleCopy(LOCAL_CURL_VERIFY_SNIPPET, 'curl_verify')}
                className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1 cursor-pointer"
              >
                {copiedKey === 'curl_verify' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedKey === 'curl_verify' ? 'Copied' : 'Copy cURL'}</span>
              </button>
            </div>
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 font-mono text-[11px] text-cyan-300 overflow-x-auto">
              <pre>{LOCAL_CURL_VERIFY_SNIPPET}</pre>
            </div>
          </div>
        </div>
      </section>

      {/* Visual Multi-Device PWA & Store Packaging Banner */}
      <div className="rounded-2xl border border-indigo-500/20 bg-gradient-to-r from-slate-900 via-indigo-950/25 to-slate-900 p-4 sm:p-5 flex flex-col md:flex-row items-center gap-5 overflow-hidden relative shadow-lg">
        <div className="flex-1 space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
            <span>Microsoft PWABuilder &amp; Store Packaging</span>
          </div>
          <h3 className="text-base font-bold text-white">
            {lang === 'bn' ? 'PWABuilder দিয়ে গুগল প্লে ও উইন্ডোজ স্টোরে প্রকাশ' : 'Export & Package to App Stores via PWABuilder'}
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed max-w-xl">
            {lang === 'bn'
              ? 'ওয়েব অ্যাপ ম্যানিফেস্ট এবং অফলাইন সার্ভিস ওয়ার্কার প্রস্তুত রয়েছে। pwabuilder.com-এ এক ক্লিকে Google Play TWA, Windows MSIX বা iOS অ্যাপ বান্ডল তৈরি করুন।'
              : 'The Web App Manifest, maskable icons, and Workbox offline service worker are 100% compliant for instant export to Google Play, Windows Store, and iOS.'}
          </p>
        </div>

        <div className="w-full md:w-64 h-28 rounded-xl overflow-hidden border border-indigo-500/30 shadow-md relative shrink-0 group">
          <img
            src={pwaMobileShowcase}
            onError={(e) => {
              e.currentTarget.src = '/assets/images/pwa_mobile_showcase_1790806977280.jpg';
            }}
            alt="PWA Mobile Showcase"
            className="w-full h-full object-cover object-center transform group-hover:scale-105 transition duration-500"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent pointer-events-none" />
          <span className="absolute bottom-1.5 left-2 text-[10px] font-mono text-emerald-300 font-semibold bg-slate-950/80 px-2 py-0.5 rounded border border-emerald-500/30">
            PWABuilder 100%
          </span>
        </div>
      </div>

      {/* Guide Steps */}
      <div className="space-y-6">
        {/* Step 1: Local Terminal Setup */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center text-xs font-bold">1</span>
              {lang === 'bn' ? 'ডিপেনডেন্সি ইনস্টলেশন (Terminal Setup)' : 'Project & Dependency Setup'}
            </h3>
            <button
              onClick={() => handleCopy('npm install express stripe dotenv cors', 'step1')}
              className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1 cursor-pointer"
            >
              {copiedKey === 'step1' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedKey === 'step1' ? 'কপি হয়েছে' : 'কপি করুন'}
            </button>
          </div>
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 font-mono text-xs text-indigo-300">
            <code>npm install express stripe dotenv cors</code>
          </div>
        </div>

        {/* Step 2: .env */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center text-xs font-bold">2</span>
              {lang === 'bn' ? '.env ফাইল কনফিগারেশন' : '.env Configuration'}
            </h3>
            <button
              onClick={() => handleCopy(ENV_CODE, 'env')}
              className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1 cursor-pointer"
            >
              {copiedKey === 'env' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedKey === 'env' ? 'কপি হয়েছে' : 'কপি করুন'}
            </button>
          </div>
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 font-mono text-xs text-slate-300 max-h-48 overflow-y-auto">
            <pre>{ENV_CODE}</pre>
          </div>
        </div>

        {/* Step 3: server.js */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center text-xs font-bold">3</span>
              {lang === 'bn' ? 'Express ব্যাকএন্ড কোড (server.js)' : 'Express Backend (server.js)'}
            </h3>
            <button
              onClick={() => handleCopy(SERVER_JS_CODE, 'serverjs')}
              className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1 cursor-pointer"
            >
              {copiedKey === 'serverjs' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedKey === 'serverjs' ? 'কপি হয়েছে' : 'কপি করুন'}
            </button>
          </div>
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 font-mono text-xs text-slate-300 max-h-64 overflow-y-auto">
            <pre>{SERVER_JS_CODE}</pre>
          </div>
        </div>

        {/* Step 4: vercel.json */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center text-xs font-bold">4</span>
              {lang === 'bn' ? 'Vercel ডেপ্লয়মেন্ট কনফিগারেশন (vercel.json)' : 'Vercel Config (vercel.json)'}
            </h3>
            <button
              onClick={() => handleCopy(VERCEL_JSON_CODE, 'verceljson')}
              className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1 cursor-pointer"
            >
              {copiedKey === 'verceljson' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedKey === 'verceljson' ? 'কপি হয়েছে' : 'কপি করুন'}
            </button>
          </div>
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 font-mono text-xs text-slate-300 max-h-48 overflow-y-auto">
            <pre>{VERCEL_JSON_CODE}</pre>
          </div>
        </div>
      </div>
    </div>
  );
};
