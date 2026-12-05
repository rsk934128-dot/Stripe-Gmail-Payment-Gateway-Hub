import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Copy,
  Check,
  RefreshCw,
  ShieldCheck,
  Send,
  Mail,
  Wallet,
  Code2,
} from 'lucide-react';
import {
  BdtDepositMethodId,
  BdtDepositMethodMeta,
  MerchantBdtConfig,
  BdtDepositOrder,
} from '../types';
import { PaymentReceiptEmailData } from '../services/gmail';
import { parseJsonResponse } from '../utils/safeFetchJson';
import { fetchWithGatewayAuth } from '../utils/gatewayAuth';
import { BdGatewayResendPanel } from './BdGatewayResendPanel';

interface BdtDepositPanelProps {
  activeApiKey: string;
  setActiveApiKey: React.Dispatch<React.SetStateAction<string>>;
  onRequireSessionKey: () => Promise<void>;
  onDispatchReceiptModal: (data: PaymentReceiptEmailData) => void;
  isGmailConnected: boolean;
  lang?: 'bn' | 'en';
}

const PRESET_AMOUNTS = [100, 150, 500, 1000, 5000, 10000, 50000];

const MethodLogo: React.FC<{ method: BdtDepositMethodId }> = ({ method }) => {
  if (method === 'NAGAD') {
    return (
      <svg viewBox="0 0 36 36" className="w-9 h-9 shrink-0" aria-hidden="true">
        <rect width="36" height="36" rx="10" fill="#EA580C" fillOpacity="0.16" />
        <rect x="0.5" y="0.5" width="35" height="35" rx="9.5" stroke="#F97316" strokeOpacity="0.45" fill="none" />
        <path
          d="M11 24.5V11.5h3.1l7.2 8.1v-8.1H25v13h-3l-7.3-8.2v8.2H11z"
          fill="#FB923C"
        />
      </svg>
    );
  }
  if (method === 'BKASH') {
    return (
      <svg viewBox="0 0 36 36" className="w-9 h-9 shrink-0" aria-hidden="true">
        <rect width="36" height="36" rx="10" fill="#E2136E" fillOpacity="0.18" />
        <rect x="0.5" y="0.5" width="35" height="35" rx="9.5" stroke="#E2136E" strokeOpacity="0.5" fill="none" />
        <path
          d="M9.5 19.5l8.8-9.5 3.6 6.2-5.4 5.5 6.8 1.5-8.9 4.5-4.9-8.2z"
          fill="#F43F5E"
        />
        <path d="M18.3 10l6.4 3.4-2.8 2.8-3.6-6.2z" fill="#FDA4AF" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 36 36" className="w-9 h-9 shrink-0" aria-hidden="true">
      <rect width="36" height="36" rx="10" fill="#BE185D" fillOpacity="0.2" />
      <rect x="0.5" y="0.5" width="35" height="35" rx="9.5" stroke="#EC4899" strokeOpacity="0.5" fill="none" />
      <path
        d="M8.5 19.2l7.6-8.2 3.1 5.3-4.6 4.7 5.7 1.3-7.5 3.8-4.3-6.9z"
        fill="#EC4899"
      />
      <text x="23" y="25.5" fill="#F9A8D4" fontSize="11" fontWeight="800" fontFamily="monospace">
        1
      </text>
    </svg>
  );
};

function generateUniqueOrderId(): string {
  const ts = Date.now().toString().slice(-6);
  const rand = Math.floor(100 + Math.random() * 900);
  return `ORD-BDT-${ts}${rand}`;
}

export const BdtDepositPanel: React.FC<BdtDepositPanelProps> = ({
  activeApiKey,
  setActiveApiKey,
  onRequireSessionKey: _onRequireSessionKey,
  onDispatchReceiptModal,
  isGmailConnected,
  lang = 'bn',
}) => {
  const [methods, setMethods] = useState<BdtDepositMethodMeta[]>([]);
  const [config, setConfig] = useState<MerchantBdtConfig>({
    nagadNumber: '',
    bkashNumber: '',
    bkash1Number: '',
    bonusMultiplier: 2.2,
    defaultWebhookUrl: '',
  });
  const [savingConfig, setSavingConfig] = useState<boolean>(false);
  const [configMsg, setConfigMsg] = useState<{ text: string; ok: boolean } | null>(null);

  // Deposit submission form state
  const [selectedMethod, setSelectedMethod] = useState<BdtDepositMethodId>('NAGAD');
  const [amountInput, setAmountInput] = useState<string>('150');
  const [orderId, setOrderId] = useState<string>(() => generateUniqueOrderId());
  const [recipientNumber, setRecipientNumber] = useState<string>('');
  const [customerName, setCustomerName] = useState<string>('');
  const [customerEmail, setCustomerEmail] = useState<string>('customer@example.com');
  const [guidelineAccepted, setGuidelineAccepted] = useState<boolean>(true);
  const [submittingDeposit, setSubmittingDeposit] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Active order & transfer confirmation state
  const [deposits, setDeposits] = useState<BdtDepositOrder[]>([]);
  const [activeOrder, setActiveOrder] = useState<BdtDepositOrder | null>(null);
  const [senderNumber, setSenderNumber] = useState<string>('');
  const [trxId, setTrxId] = useState<string>('');
  const [transferredAmountInput, setTransferredAmountInput] = useState<string>('150');
  const [confirmGuideline, setConfirmGuideline] = useState<boolean>(true);
  const [confirming, setConfirming] = useState<boolean>(false);
  const [confirmResult, setConfirmResult] = useState<{
    ok: boolean;
    message: string;
    deposit?: BdtDepositOrder;
  } | null>(null);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showApiSnippet, setShowApiSnippet] = useState<boolean>(false);
  const [bdtMode, setBdtMode] = useState<'official' | 'manual'>('official');

  const copyText = (text: string, id: string) => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text);
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const loadBdtMetadata = useCallback(async () => {
    try {
      const [mRes, cRes] = await Promise.all([
        fetch('/api/custom-gateway/bdt-methods'),
        fetch('/api/custom-gateway/bdt-config'),
      ]);
      if (mRes.ok) {
        const mJson = await parseJsonResponse(mRes);
        if (Array.isArray(mJson.methods)) {
          setMethods(mJson.methods);
        }
      }
      if (cRes.ok) {
        const cJson = await parseJsonResponse(cRes);
        if (cJson.config) {
          setConfig(cJson.config);
        }
      }
    } catch {
      // ignore initial load error
    }
  }, []);

  const fetchBdtDeposits = useCallback(async () => {
    try {
      const res = await fetchWithGatewayAuth('/api/v1/bdt/deposits', activeApiKey, setActiveApiKey);
      if (res.ok) {
        const data = await parseJsonResponse(res);
        if (Array.isArray(data.deposits)) {
          setDeposits(data.deposits);
        }
      }
    } catch {
      // ignore
    }
  }, [activeApiKey, setActiveApiKey]);

  useEffect(() => {
    loadBdtMetadata();
  }, [loadBdtMetadata]);

  useEffect(() => {
    fetchBdtDeposits();
  }, [fetchBdtDeposits]);

  const currentMethodMeta = useMemo(
    () => methods.find((m) => m.id === selectedMethod),
    [methods, selectedMethod]
  );

  const configuredNumberForSelected = useMemo(() => {
    if (selectedMethod === 'NAGAD') return config.nagadNumber;
    if (selectedMethod === 'BKASH') return config.bkashNumber;
    return config.bkash1Number;
  }, [config, selectedMethod]);

  const parsedAmount = useMemo(() => {
    const n = Number(amountInput);
    return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
  }, [amountInput]);

  const extraBonusBdt = useMemo(() => {
    if (parsedAmount < 100 || parsedAmount > 50000) return 0;
    return Math.round(parsedAmount * (config.bonusMultiplier ?? 2.2) * 100) / 100;
  }, [parsedAmount, config.bonusMultiplier]);

  const totalCreditBdt = useMemo(
    () => Math.round((parsedAmount + extraBonusBdt) * 100) / 100,
    [parsedAmount, extraBonusBdt]
  );

  const isDuplicateOrderId = useMemo(() => {
    const clean = orderId.trim().toLowerCase();
    if (!clean) return false;
    return deposits.some((d) => d.orderId.trim().toLowerCase() === clean);
  }, [deposits, orderId]);

  const isAmountOutOfRange = parsedAmount < 100 || parsedAmount > 50000;

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    setConfigMsg(null);
    try {
      const res = await fetch('/api/custom-gateway/bdt-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });
      const data = await parseJsonResponse(res);
      if (!res.ok || !data.success) {
        setConfigMsg({ ok: false, text: data.error || 'Failed to save BDT receiving numbers.' });
      } else {
        setConfig(data.config);
        if (Array.isArray(data.methods)) setMethods(data.methods);
        setConfigMsg({
          ok: true,
          text:
            lang === 'bn'
              ? 'NAGAD / BKASH / BKASH1 রিসিভিং নম্বর ও বোনাস সেটিংস সংরক্ষিত হয়েছে!'
              : 'BDT receiving numbers & bonus settings saved.',
        });
        setTimeout(() => setConfigMsg(null), 4000);
      }
    } catch (err: any) {
      setConfigMsg({ ok: false, text: err.message || 'Error saving BDT config' });
    } finally {
      setSavingConfig(false);
    }
  };

  const handleSubmitDepositOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setConfirmResult(null);

    const effectiveRecipient = recipientNumber.trim() || configuredNumberForSelected.trim();
    if (!effectiveRecipient) {
      setSubmitError(
        lang === 'bn'
          ? `${selectedMethod} রিসিভিং মোবাইল নম্বর (01XXXXXXXXX) দিন অথবা ডানদিকে/নিচে মার্চেন্ট নম্বরে সেভ করুন।`
          : `Enter a valid 11-digit ${selectedMethod} receiving number (01XXXXXXXXX) or save one in Receiving Accounts.`
      );
      return;
    }

    setSubmittingDeposit(true);
    try {
      const res = await fetchWithGatewayAuth('/api/v1/bdt/deposits', activeApiKey, setActiveApiKey, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          method: selectedMethod,
          amountBdt: parsedAmount,
          orderId: orderId.trim(),
          recipientNumber: effectiveRecipient,
          customerName: customerName.trim() || undefined,
          customerEmail: customerEmail.trim(),
          guidelineAcknowledged: guidelineAccepted,
        }),
      });
      const data = await parseJsonResponse(res);
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to create BDT deposit submission');
      }

      setActiveOrder(data.deposit);
      setTransferredAmountInput(String(data.deposit.amountBdt));
      setTrxId('');
      setOrderId(generateUniqueOrderId());
      await fetchBdtDeposits();
    } catch (err: any) {
      setSubmitError(err.message || 'Failed to submit BDT deposit');
    } finally {
      setSubmittingDeposit(false);
    }
  };

  const handleConfirmTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrder) return;
    setConfirmResult(null);

    setConfirming(true);
    try {
      const res = await fetchWithGatewayAuth('/api/v1/bdt/deposits/confirm', activeApiKey, setActiveApiKey, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          depositId: activeOrder.id,
          orderId: activeOrder.orderId,
          senderNumber: senderNumber.trim(),
          trxId: trxId.trim(),
          transferredAmountBdt: Number(transferredAmountInput),
          guidelineFollowed: confirmGuideline,
        }),
      });
      const data = await parseJsonResponse(res);
      if (data.deposit) {
        setActiveOrder(data.deposit);
      }
      await fetchBdtDeposits();

      if (!res.ok || !data.verified) {
        setConfirmResult({
          ok: false,
          message: data.error || 'Deposit transfer verification failed.',
          deposit: data.deposit,
        });
      } else {
        setConfirmResult({
          ok: true,
          message: data.message || 'BDT deposit verified & credited!',
          deposit: data.deposit,
        });
      }
    } catch (err: any) {
      setConfirmResult({
        ok: false,
        message: err.message || 'Network error confirming BDT transfer.',
      });
    } finally {
      setConfirming(false);
    }
  };

  const apiBaseUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/api/v1/bdt`
      : 'https://your-domain.com/api/v1/bdt';

  const bdtCurlExample = `curl -X POST "${apiBaseUrl}/deposits" \\
  -H "Content-Type: application/json" \\
  -H "x-gateway-api-key: ${activeApiKey || 'gw_live_YOUR_API_KEY'}" \\
  -H "Authorization: Bearer ${activeApiKey || 'gw_live_YOUR_API_KEY'}" \\
  -d '{
    "method": "${selectedMethod}",
    "amountBdt": ${parsedAmount || 150},
    "orderId": "${orderId || 'ORD-BDT-1001'}",
    "recipientNumber": "${recipientNumber.trim() || configuredNumberForSelected || '017XXXXXXXX'}",
    "customerEmail": "${customerEmail || 'buyer@example.com'}",
    "guidelineAcknowledged": true
  }'`;

  return (
    <div className="space-y-6">
      {/* Mode Switcher: Official BD Aggregator + Resend DNS vs Direct Nagad/bKash */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setBdtMode('official')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              bdtMode === 'official'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-300 hover:bg-slate-800/70'
            }`}
          >
            {lang === 'bn'
              ? 'aamarPay / SSLCommerz + Resend DNS'
              : 'aamarPay / SSLCommerz + Resend DNS'}
          </button>
          <button
            type="button"
            onClick={() => setBdtMode('manual')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              bdtMode === 'manual'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-300 hover:bg-slate-800/70'
            }`}
          >
            {lang === 'bn'
              ? 'ডাইরেক্ট Nagad / bKash (ম্যানুয়াল)'
              : 'Direct Nagad / bKash (Manual)'}
          </button>
        </div>
        <div className="px-2 text-[11px] font-mono text-slate-400">
          {bdtMode === 'official'
            ? 'Official BD Gateway + Custom Domain Email'
            : 'Direct Mobile Wallet Order & TrxID'}
        </div>
      </div>

      {bdtMode === 'official' ? (
        <BdGatewayResendPanel
          activeApiKey={activeApiKey}
          setActiveApiKey={setActiveApiKey}
          lang={lang}
        />
      ) : (
        <>
          {/* Main 2-Column Deposit Creation & Verification Workspace */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Currency, Method Selection, Amount + Bonus & Rules (7 cols) */}
        <section className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-4">
            <div>
              <h3 className="text-base font-bold text-white">
                {lang === 'bn'
                  ? 'BDT ডিপোজিট গেটওয়ে (NAGAD · BKASH · BKASH1)'
                  : 'BDT Deposit Gateway (NAGAD · BKASH · BKASH1)'}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {lang === 'bn'
                  ? 'Currency: BDT (৳) · সীমা: ১০০ – ৫০,০০০ BDT · সিঙ্গেল-ইউজ Order ID ও ম্যাচিং অ্যামাউন্ট যাচাই'
                  : 'Currency: BDT (৳) · Limit: 100 – 50,000 BDT · Strict amount match & single-use Order ID enforcement'}
              </p>
            </div>
            <div className="text-xs font-mono text-slate-400 tabular-nums shrink-0">
              Currency: <span className="text-white font-bold">BDT</span>
            </div>
          </div>

          <form onSubmit={handleSubmitDepositOrder} className="space-y-5">
            {/* Deposit Method Cards */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label className="font-semibold text-slate-200">Deposit Method</label>
                <span className="text-slate-400 font-mono text-[11px]">
                  {selectedMethod} selected
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(['NAGAD', 'BKASH', 'BKASH1'] as BdtDepositMethodId[]).map((methodId) => {
                  const meta = methods.find((m) => m.id === methodId);
                  const isActive = selectedMethod === methodId;
                  const savedNum =
                    methodId === 'NAGAD'
                      ? config.nagadNumber
                      : methodId === 'BKASH'
                      ? config.bkashNumber
                      : config.bkash1Number;

                  return (
                    <button
                      key={methodId}
                      type="button"
                      onClick={() => {
                        setSelectedMethod(methodId);
                        setSubmitError(null);
                      }}
                      className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition cursor-pointer ${
                        isActive
                          ? 'bg-slate-950 border-emerald-500/70 ring-1 ring-emerald-500/30'
                          : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <MethodLogo method={methodId} />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-white tracking-wide">
                          {methodId}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {meta?.channelLabel || (methodId === 'NAGAD' ? 'Send Money / Cash Out' : 'Mobile Wallet')}
                        </div>
                        <div className="text-[10px] font-mono text-slate-500 truncate mt-0.5 tabular-nums">
                          {savedNum || 'Number not saved'}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Deposit Amount (100 - 50,000 BDT) & Extra +BDT */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <label className="text-xs font-semibold text-slate-200">
                  Deposit Amount (100 - 50,000 BDT)
                </label>
                <span className="text-xs font-mono font-bold text-emerald-400 tabular-nums">
                  Extra +BDT {extraBonusBdt.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <div className="relative flex-1">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-mono font-bold text-slate-400">
                    BDT
                  </span>
                  <input
                    type="number"
                    min={100}
                    max={50000}
                    step="1"
                    value={amountInput}
                    onChange={(e) => {
                      setAmountInput(e.target.value);
                      setSubmitError(null);
                    }}
                    className="w-full bg-slate-900 border border-slate-800 focus:border-emerald-500 rounded-xl pl-12 pr-4 py-2.5 text-base font-bold text-white font-mono tabular-nums focus:outline-none"
                    required
                  />
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs font-mono tabular-nums flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <span className="text-slate-400">Total Credit</span>
                  <span className="text-white font-bold">
                    BDT {totalCreditBdt.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              {/* Quick Preset Buttons */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {PRESET_AMOUNTS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => {
                      setAmountInput(String(amt));
                      setSubmitError(null);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition cursor-pointer whitespace-nowrap tabular-nums ${
                      parsedAmount === amt
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-900 border border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {amt.toLocaleString()}
                  </button>
                ))}
              </div>

              {isAmountOutOfRange && (
                <div className="text-xs text-rose-300 font-medium pt-1">
                  {lang === 'bn'
                    ? 'পরিমাণ অবশ্যই 100 থেকে 50,000 BDT-এর মধ্যে হতে হবে।'
                    : 'Deposit Amount must be between 100 and 50,000 BDT.'}
                </div>
              )}
            </div>

            {/* Order ID (Unique Single-Use) & Target Receiving Number */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-300">
                    Order ID (Single-Use)
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setOrderId(generateUniqueOrderId());
                      setSubmitError(null);
                    }}
                    className="text-[11px] text-cyan-400 hover:text-cyan-300 cursor-pointer"
                  >
                    {lang === 'bn' ? 'নতুন Order ID' : 'New Order ID'}
                  </button>
                </div>
                <input
                  type="text"
                  value={orderId}
                  onChange={(e) => {
                    setOrderId(e.target.value);
                    setSubmitError(null);
                  }}
                  placeholder="ORD-BDT-100001"
                  className={`w-full bg-slate-950 border rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none ${
                    isDuplicateOrderId
                      ? 'border-rose-500'
                      : 'border-slate-800 focus:border-indigo-500'
                  }`}
                  required
                />
                {isDuplicateOrderId && (
                  <p className="text-[11px] text-rose-400 mt-1">
                    Duplicate Order ID detected. Each Order ID can ONLY be used once.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  {selectedMethod} Receiving Number (01XXXXXXXXX)
                </label>
                <input
                  type="tel"
                  value={recipientNumber}
                  onChange={(e) => {
                    setRecipientNumber(e.target.value);
                    setSubmitError(null);
                  }}
                  placeholder={configuredNumberForSelected || '017XXXXXXXX'}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none tabular-nums"
                />
                <p className="text-[10px] text-slate-500 mt-1">
                  {configuredNumberForSelected
                    ? `Default saved: ${configuredNumberForSelected}`
                    : 'Enter 11-digit BD agent/personal wallet number'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  {lang === 'bn' ? 'ক্রেতার পূর্ণ নাম (রসিদের জন্য)' : 'Customer Full Name (for Receipt)'}
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Sheikh Farid"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  {lang === 'bn' ? 'ক্রেতার ইমেইল (রসিদের জন্য)' : 'Customer Email (for Receipt)'}
                </label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                />
              </div>
            </div>

            {/* 3 Mandatory Deposit Rules */}
            <div className="bg-slate-950 border border-amber-500/30 rounded-xl p-4 space-y-2.5">
              <div className="text-xs font-bold text-amber-300">
                {lang === 'bn' ? 'ডিপোজিট নিয়মাবলী ও গাইডলাইন' : 'Mandatory Deposit Rules & Guidelines'}
              </div>
              <ol className="space-y-1.5 text-xs text-slate-300 leading-relaxed list-decimal list-inside">
                <li>Your transfer amount has to MATCH the submission amount.</li>
                <li>Each Order ID can ONLY be used once to avoid duplicates.</li>
                <li>Please follow the deposit guideline to make deposit, otherwise your deposit will be missing.</li>
              </ol>

              {currentMethodMeta && (
                <div className="border-t border-slate-800 pt-2.5 space-y-1 text-[11px] text-slate-400">
                  <div className="font-semibold text-slate-300">
                    {selectedMethod} Channel Steps:
                  </div>
                  {(lang === 'bn' ? currentMethodMeta.guidelinesBn : currentMethodMeta.guidelines).map(
                    (step, idx) => (
                      <div key={idx}>• {step}</div>
                    )
                  )}
                </div>
              )}

              <label className="flex items-center gap-2 pt-1 text-xs text-slate-200 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={guidelineAccepted}
                  onChange={(e) => setGuidelineAccepted(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-emerald-500"
                />
                <span>
                  {lang === 'bn'
                    ? 'আমি ডিপোজিট গাইডলাইন ও সঠিক অ্যামাউন্ট ম্যাচিং নিয়ম অনুসরণ করছি'
                    : 'I will transfer the exact submission amount and follow the deposit guideline'}
                </span>
              </label>
            </div>

            {submitError && (
              <div className="text-xs text-rose-300 bg-rose-950/30 border border-rose-500/30 rounded-xl px-3.5 py-2.5 flex items-start gap-2">
                <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submittingDeposit || isAmountOutOfRange || !guidelineAccepted}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {submittingDeposit
                  ? lang === 'bn'
                    ? 'ডিপোজিট অর্ডার তৈরি হচ্ছে...'
                    : 'Submitting Deposit...'
                  : `Submit ${selectedMethod} Deposit · BDT ${parsedAmount.toLocaleString()} (+Extra ${extraBonusBdt.toFixed(2)})`}
              </span>
            </button>
          </form>
        </section>

        {/* Right Column: Step 2 Verify Exact Transfer + Merchant Receiving Numbers (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Confirm & Verify BDT Transfer */}
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>
                  {lang === 'bn'
                    ? '২. BDT ট্রান্সফার ম্যাচ ও TrxID ভেরিফিকেশন'
                    : '2. Verify BDT Transfer & Exact Amount'}
                </span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {lang === 'bn'
                  ? 'টাকা পাঠানোর পর TrxID ও আসল ট্রান্সফারকৃত অ্যামাউন্ট যাচাই করুন'
                  : 'Enter your mobile wallet TrxID and transferred BDT amount to verify exact match'}
              </p>
            </div>

            {!activeOrder ? (
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 text-center space-y-2">
                <Wallet className="w-6 h-6 text-slate-500 mx-auto" />
                <div className="text-xs font-semibold text-slate-300">
                  {lang === 'bn'
                    ? 'বাম দিক থেকে একটি BDT ডিপোজিট সাবমিট করুন'
                    : 'Submit a BDT Deposit Order on the Left'}
                </div>
                <p className="text-[11px] text-slate-500">
                  {lang === 'bn'
                    ? 'অর্ডার তৈরি হলে এখানে রিসিভিং নম্বর, সঠিক অ্যামাউন্ট ও TrxID ভেরিফিকেশন স্লিপ দেখাবে।'
                    : 'Once submitted, your receiving number, Order ID, and TrxID verifier will appear here.'}
                </p>
              </div>
            ) : (
              <form onSubmit={handleConfirmTransfer} className="space-y-3.5">
                {/* Active Order Summary Slip */}
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 space-y-2 text-xs">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="font-mono font-bold text-white">{activeOrder.orderId}</span>
                    <span
                      className={`font-mono font-bold text-[11px] uppercase ${
                        activeOrder.status === 'credited'
                          ? 'text-emerald-400'
                          : activeOrder.status === 'amount_mismatch'
                          ? 'text-rose-400'
                          : 'text-amber-400'
                      }`}
                    >
                      {activeOrder.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1 tabular-nums">
                    <div>
                      <div className="text-[11px] text-slate-400">Exact Transfer</div>
                      <div className="text-sm font-bold text-white font-mono">
                        BDT {activeOrder.amountBdt.toFixed(2)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">Extra Bonus</div>
                      <div className="text-sm font-bold text-emerald-400 font-mono">
                        +BDT {activeOrder.extraBonusBdt.toFixed(2)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5">
                    <div className="min-w-0">
                      <span className="text-[10px] text-slate-400 block">
                        Send {activeOrder.method} To:
                      </span>
                      <span className="font-mono text-xs font-bold text-cyan-300 tabular-nums">
                        {activeOrder.recipientNumber}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText(activeOrder.recipientNumber, 'bdtRecNum')}
                      className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer shrink-0"
                    >
                      {copiedId === 'bdtRecNum' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    {lang === 'bn' ? 'প্রেরকের মোবাইল নম্বর (Sender 01...)' : 'Sender Mobile Number'}
                  </label>
                  <input
                    type="tel"
                    value={senderNumber}
                    onChange={(e) => setSenderNumber(e.target.value)}
                    placeholder="018XXXXXXXX"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none tabular-nums"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      {activeOrder.method} TrxID
                    </label>
                    <input
                      type="text"
                      value={trxId}
                      onChange={(e) => setTrxId(e.target.value)}
                      placeholder="BK9A7F21X8"
                      className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-white font-mono uppercase focus:outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Transferred Amount (BDT)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={transferredAmountInput}
                      onChange={(e) => setTransferredAmountInput(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none tabular-nums"
                      required
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={confirmGuideline}
                    onChange={(e) => setConfirmGuideline(e.target.checked)}
                    className="rounded border-slate-700 bg-slate-950 text-emerald-500"
                  />
                  <span>
                    Transferred exact BDT {activeOrder.amountBdt.toFixed(2)} following {activeOrder.method} guidelines
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={confirming || activeOrder.status === 'credited'}
                  className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${confirming ? 'animate-spin' : ''}`} />
                  <span>
                    {confirming
                      ? lang === 'bn'
                        ? 'যাচাই চলছে...'
                        : 'Verifying...'
                      : activeOrder.status === 'credited'
                      ? lang === 'bn'
                        ? 'ইতিমধ্যে ক্রেডিট হয়েছে'
                        : 'Already Credited'
                      : lang === 'bn'
                      ? 'BDT ট্রান্সফার ভেরিফাই ও ক্রেডিট করুন'
                      : 'Verify & Credit BDT Deposit'}
                  </span>
                </button>

                {confirmResult && (
                  <div
                    className={`rounded-xl border p-3 text-xs space-y-2 ${
                      confirmResult.ok
                        ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
                        : 'bg-rose-950/30 border-rose-500/40 text-rose-200'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {confirmResult.ok ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      )}
                      <span>{confirmResult.message}</span>
                    </div>

                    {confirmResult.ok && confirmResult.deposit && (
                      <button
                        type="button"
                        onClick={() => {
                          const dep = confirmResult.deposit!;
                          const methodLabel =
                            dep.method === 'NAGAD'
                              ? 'Nagad'
                              : dep.method === 'BKASH'
                              ? 'bKash'
                              : 'bKash1';
                          const resolvedName =
                            dep.customerName?.trim() ||
                            customerName.trim() ||
                            'Valued Customer';
                          onDispatchReceiptModal({
                            recipientEmail: dep.customerEmail || 'customer@example.com',
                            customerName: resolvedName,
                            amount: Math.round(dep.totalCreditBdt * 100),
                            currency: 'BDT',
                            paymentIntentId: dep.trxId || dep.id,
                            description: `${methodLabel} Order ${dep.orderId} · Principal BDT ${dep.amountBdt.toFixed(2)} + Bonus BDT ${dep.extraBonusBdt.toFixed(2)}`,
                            paymentMethod: dep.senderNumber
                              ? `${methodLabel} (${dep.senderNumber})`
                              : `${methodLabel} (BDT)`,
                            status: 'succeeded',
                          });
                        }}
                        className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>
                          {lang === 'bn' ? 'Gmail রসিদ পাঠান' : 'Send Official Receipt via Gmail'}
                          {!isGmailConnected ? ' (Sign-In Required)' : ''}
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </form>
            )}
          </section>

          {/* Merchant BDT Receiving Numbers & Bonus Multiplier Config */}
          <form
            onSubmit={handleSaveConfig}
            className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <span className="text-xs font-bold text-white">
                {lang === 'bn' ? 'মার্চেন্ট BDT রিসিভিং নম্বর কনফিগারেশন' : 'Merchant BDT Receiving Numbers'}
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                Bonus: {((config.bonusMultiplier ?? 2.2) * 100).toFixed(0)}%
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  NAGAD Number
                </label>
                <input
                  type="tel"
                  value={config.nagadNumber}
                  onChange={(e) => setConfig({ ...config, nagadNumber: e.target.value })}
                  placeholder="017XXXXXXXX"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-orange-500 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none tabular-nums"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  BKASH Number
                </label>
                <input
                  type="tel"
                  value={config.bkashNumber}
                  onChange={(e) => setConfig({ ...config, bkashNumber: e.target.value })}
                  placeholder="018XXXXXXXX"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-pink-500 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none tabular-nums"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  BKASH1 Number
                </label>
                <input
                  type="tel"
                  value={config.bkash1Number}
                  onChange={(e) => setConfig({ ...config, bkash1Number: e.target.value })}
                  placeholder="019XXXXXXXX"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none tabular-nums"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Extra Bonus Multiplier (2.2 = +330 on 150)
                </label>
                <input
                  type="number"
                  min={0}
                  max={10}
                  step="0.1"
                  value={config.bonusMultiplier}
                  onChange={(e) => setConfig({ ...config, bonusMultiplier: Number(e.target.value) })}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none tabular-nums"
                />
              </div>
            </div>

            {configMsg && (
              <div
                className={`text-xs px-3 py-2 rounded-lg border ${
                  configMsg.ok
                    ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-300'
                    : 'bg-rose-950/30 border-rose-500/30 text-rose-300'
                }`}
              >
                {configMsg.text}
              </div>
            )}

            <button
              type="submit"
              disabled={savingConfig}
              className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
            >
              {savingConfig
                ? lang === 'bn'
                  ? 'সংরক্ষণ হচ্ছে...'
                  : 'Saving...'
                : lang === 'bn'
                ? 'BDT নম্বর সেভ করুন'
                : 'Save BDT Numbers'}
            </button>
          </form>
        </div>
      </div>

      {/* BDT Deposit Ledger & cURL Integration Kit */}
      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-base font-bold text-white">
              {lang === 'bn' ? 'BDT ডিপোজিট ও Order ID লেজার' : 'BDT Deposit & Single-Use Order ID Ledger'}
            </h3>
            <p className="text-xs text-slate-400">
              {deposits.length} orders · Strict duplicate Order ID & TrxID protection active
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowApiSnippet((v) => !v)}
            className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 text-xs text-slate-300 flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
          >
            <Code2 className="w-3.5 h-3.5 text-indigo-400" />
            <span>{showApiSnippet ? 'Hide BDT API cURL' : 'Show BDT API cURL'}</span>
          </button>
        </div>

        {showApiSnippet && (
          <div className="relative bg-slate-950 border border-slate-800 rounded-xl p-4">
            <button
              type="button"
              onClick={() => copyText(bdtCurlExample, 'bdtCurl')}
              className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs text-slate-300 flex items-center gap-1 cursor-pointer"
            >
              {copiedId === 'bdtCurl' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              <span>{copiedId === 'bdtCurl' ? 'Copied' : 'Copy'}</span>
            </button>
            <pre className="text-[11px] font-mono text-emerald-300 overflow-x-auto pr-20 leading-relaxed">
              {bdtCurlExample}
            </pre>
          </div>
        )}

        {deposits.length === 0 ? (
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-6 text-center text-xs text-slate-400">
            {lang === 'bn'
              ? 'এখনো কোনো BDT ডিপোজিট সাবমিট করা হয়নি। উপরে NAGAD, BKASH বা BKASH1 সিলেক্ট করে প্রথম ডিপোজিট তৈরি করুন।'
              : 'No BDT deposits submitted yet. Select NAGAD, BKASH, or BKASH1 above to create your first deposit.'}
          </div>
        ) : (
          <div className="overflow-x-auto bg-slate-950 border border-slate-800 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] text-slate-400 font-mono">
                  <th className="py-2.5 px-3">Order ID</th>
                  <th className="py-2.5 px-3">Method</th>
                  <th className="py-2.5 px-3 text-right">Amount</th>
                  <th className="py-2.5 px-3 text-right">Extra</th>
                  <th className="py-2.5 px-3 text-right">Total Credit</th>
                  <th className="py-2.5 px-3">TrxID</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 font-mono text-[11px]">
                {deposits.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-900/60 transition">
                    <td className="py-2.5 px-3 text-slate-200 font-semibold">{d.orderId}</td>
                    <td className="py-2.5 px-3 text-slate-300">{d.method}</td>
                    <td className="py-2.5 px-3 text-right text-slate-200 tabular-nums">
                      BDT {d.amountBdt.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-emerald-400 tabular-nums">
                      +{d.extraBonusBdt.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-white font-bold tabular-nums">
                      BDT {d.totalCreditBdt.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 text-slate-400">{d.trxId || '—'}</td>
                    <td className="py-2.5 px-3">
                      <span
                        className={
                          d.status === 'credited'
                            ? 'text-emerald-400 font-bold'
                            : d.status === 'amount_mismatch'
                            ? 'text-rose-400 font-bold'
                            : 'text-amber-400'
                        }
                      >
                        {d.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveOrder(d);
                          setTransferredAmountInput(String(d.amountBdt));
                          setTrxId(d.trxId || '');
                          setSenderNumber(d.senderNumber || '');
                          setConfirmResult(null);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] cursor-pointer whitespace-nowrap"
                      >
                        {lang === 'bn' ? 'সিলেক্ট' : 'Select'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
        </>
      )}
    </div>
  );
};
