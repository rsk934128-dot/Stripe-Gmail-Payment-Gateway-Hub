import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Coins,
  Clock,
  Copy,
  Check,
  RefreshCw,
  ArrowRightLeft,
  ShieldCheck,
  Mail,
  TrendingUp,
  Layers,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { BcTokenStateResponse } from '../types';
import { PaymentReceiptEmailData } from '../services/gmail';
import { parseJsonResponse } from '../utils/safeFetchJson';

interface BcTokenPageProps {
  activeApiKey: string;
  setActiveApiKey: React.Dispatch<React.SetStateAction<string>>;
  onDispatchReceiptModal: (data: PaymentReceiptEmailData) => void;
  isGmailConnected: boolean;
  lang?: 'bn' | 'en';
}

const SAMPLE_SOL_BC_TX =
  '3qCtJyzPJnDsuzoJqf3r2xVE1AqxNYo9gpcqJ9Adj7CRFgEhGhVB3FS6iELkuk9MVoMu532NSG1cZqcgc27HiYkD';
const SAMPLE_SOL_BC_RECIPIENT = 'Ejxa27mKn73GeLhjQd7DbLQp7yDVdhpo5WirY5h4Pgsd';

export const BcTokenPage: React.FC<BcTokenPageProps> = ({
  activeApiKey,
  setActiveApiKey,
  onDispatchReceiptModal,
  isGmailConnected,
  lang = 'bn',
}) => {
  const [state, setState] = useState<BcTokenStateResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [countdownSec, setCountdownSec] = useState<number>(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const autoKeyRef = useRef<boolean>(false);

  // Feedback banner
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Card 1: Wager & earn Instant $BC (Auto-staked when you claim)
  const [wagerVolumeUsd, setWagerVolumeUsd] = useState<string>('1200');
  const [instantBcAmount, setInstantBcAmount] = useState<string>('250');
  const [claimingWager, setClaimingWager] = useState<boolean>(false);

  // Card 2: Deposit $BC (Manual stake)
  const [depositMode, setDepositMode] = useState<'onchain' | 'direct'>('onchain');
  const [depositTxSig, setDepositTxSig] = useState<string>('');
  const [depositRecipientCheck, setDepositRecipientCheck] = useState<string>('');
  const [depositDirectAmount, setDepositDirectAmount] = useState<string>('500');
  const [depositingBc, setDepositingBc] = useState<boolean>(false);

  // Card 3: Trade for $BC (Manual stake)
  const [tradeCurrency, setTradeCurrency] = useState<'USDT' | 'BDT' | 'SOL'>('USDT');
  const [tradePayAmount, setTradePayAmount] = useState<string>('25');
  const [tradingBc, setTradingBc] = useState<boolean>(false);

  // Manual Stake / Unstake
  const [stakeAmountInput, setStakeAmountInput] = useState<string>('');
  const [unstakeAmountInput, setUnstakeAmountInput] = useState<string>('');
  const [stakingAction, setStakingAction] = useState<boolean>(false);

  // Hourly Profit Pool & Claim BCD
  const [settlingHour, setSettlingHour] = useState<boolean>(false);
  const [claimingBcd, setClaimingBcd] = useState<boolean>(false);
  const [lastClaimedReceipt, setLastClaimedReceipt] = useState<{
    claimId: string;
    amountBcd: number;
    stakedBcRemaining: number;
  } | null>(null);
  const [poolInHouseInput, setPoolInHouseInput] = useState<string>('1250');
  const [poolThirdPartyInput, setPoolThirdPartyInput] = useState<string>('750');
  const [savingPoolConfig, setSavingPoolConfig] = useState<boolean>(false);
  const [ledgerTab, setLedgerTab] = useState<'settlements' | 'activity'>('settlements');

  // BCSwap AML, KYC & Withdrawal Safeguard
  const [withdrawAmountInput, setWithdrawAmountInput] = useState<string>('');
  const [withdrawAddressInput, setWithdrawAddressInput] = useState<string>(SAMPLE_SOL_BC_RECIPIENT);
  const [submittingWithdraw, setSubmittingWithdraw] = useState<boolean>(false);
  const [kycFullName, setKycFullName] = useState<string>('');
  const [kycDocType, setKycDocType] = useState<string>('Passport / National ID');
  const [kycDocNumber, setKycDocNumber] = useState<string>('');
  const [verifyingKyc, setVerifyingKyc] = useState<boolean>(false);
  const [gameplayWagerInput, setGameplayWagerInput] = useState<string>('500');
  const [loggingGameplay, setLoggingGameplay] = useState<boolean>(false);
  const [resolvingWithdrawalId, setResolvingWithdrawalId] = useState<string | null>(null);

  const copyText = (text: string, id: string) => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text);
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const ensureSessionKey = useCallback(async (): Promise<string> => {
    if (activeApiKey.trim()) return activeApiKey.trim();
    const res = await fetch('/api/custom-gateway/keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'BC Token Session', mode: 'live' }),
    });
    const data = await parseJsonResponse(res);
    if (res.ok && data.apiKey) {
      setActiveApiKey(data.apiKey);
      return data.apiKey;
    }
    throw new Error(data.error || 'Unable to initialize session API key');
  }, [activeApiKey, setActiveApiKey]);

  const fetchBcState = useCallback(async () => {
    setLoading(true);
    try {
      const token = await ensureSessionKey();
      const res = await fetch('/api/v1/bc/state', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await parseJsonResponse(res);
      if (res.ok && data.success) {
        setState(data);
        setCountdownSec(Number(data.secondsUntilNextHour) || 0);
        if (data.hourlyConfig) {
          setPoolInHouseInput(String(data.hourlyConfig.inHouseProfitBcdPerHour));
          setPoolThirdPartyInput(String(data.hourlyConfig.thirdPartyProfitBcdPerHour));
        }
      }
    } catch (err: any) {
      setStatusMsg({ ok: false, text: err?.message || 'Failed to load BC Token state.' });
    } finally {
      setLoading(false);
    }
  }, [ensureSessionKey]);

  useEffect(() => {
    if (activeApiKey.trim()) {
      fetchBcState();
      return;
    }
    if (autoKeyRef.current) return;
    autoKeyRef.current = true;
    fetchBcState();
  }, [activeApiKey, fetchBcState]);

  // Live 1-second UTC hourly settlement countdown
  useEffect(() => {
    const id = setInterval(() => {
      setCountdownSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const formattedCountdown = useMemo(() => {
    const mins = Math.floor(countdownSec / 60);
    const secs = countdownSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }, [countdownSec]);

  const estimatedTradeBc = useMemo(() => {
    const amt = Number(tradePayAmount) || 0;
    if (amt <= 0) return 0;
    const bcPriceUsd = state?.hourlyConfig?.bcPriceUsd || 0.0125;
    const bdtPerUsd = state?.hourlyConfig?.bdtPerUsd || 119.5;
    const usd =
      tradeCurrency === 'BDT' ? amt / bdtPerUsd : tradeCurrency === 'SOL' ? amt * 185 : amt;
    return Math.round((usd / bcPriceUsd) * 100) / 100;
  }, [tradePayAmount, tradeCurrency, state]);

  const handleWagerClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setClaimingWager(true);
    setStatusMsg(null);
    try {
      const token = await ensureSessionKey();
      const res = await fetch('/api/v1/bc/wager-claim', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          wagerVolumeUsd: Number(wagerVolumeUsd) || 0,
          instantBcAmount: Number(instantBcAmount) || 0,
        }),
      });
      const data = await parseJsonResponse(res);
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to claim instant $BC');
      if (data.state) setState(data.state);
      setStatusMsg({ ok: true, text: data.message });
    } catch (err: any) {
      setStatusMsg({ ok: false, text: err.message });
    } finally {
      setClaimingWager(false);
    }
  };

  const handleDepositBc = async (e: React.FormEvent) => {
    e.preventDefault();
    setDepositingBc(true);
    setStatusMsg(null);
    try {
      const token = await ensureSessionKey();
      const payload =
        depositMode === 'onchain'
          ? {
              txSignature: depositTxSig.trim(),
              expectedRecipient: depositRecipientCheck.trim() || undefined,
            }
          : { amountBc: Number(depositDirectAmount) || 0 };

      const res = await fetch('/api/v1/bc/deposit-sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await parseJsonResponse(res);
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to deposit $BC');
      if (data.state) setState(data.state);
      if (data.creditedBc) {
        setStakeAmountInput(String(data.creditedBc));
      }
      setStatusMsg({ ok: true, text: data.message });
    } catch (err: any) {
      setStatusMsg({ ok: false, text: err.message });
    } finally {
      setDepositingBc(false);
    }
  };

  const handleTradeBc = async (e: React.FormEvent) => {
    e.preventDefault();
    setTradingBc(true);
    setStatusMsg(null);
    try {
      const token = await ensureSessionKey();
      const res = await fetch('/api/v1/bc/trade', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          payCurrency: tradeCurrency,
          payAmount: Number(tradePayAmount) || 0,
        }),
      });
      const data = await parseJsonResponse(res);
      if (!res.ok || !data.success) throw new Error(data.error || 'Trade failed');
      if (data.state) setState(data.state);
      if (data.receivedBc) {
        setStakeAmountInput(String(data.receivedBc));
      }
      setStatusMsg({ ok: true, text: data.message });
    } catch (err: any) {
      setStatusMsg({ ok: false, text: err.message });
    } finally {
      setTradingBc(false);
    }
  };

  const handleManualStake = async (stakeAll = false) => {
    setStakingAction(true);
    setStatusMsg(null);
    try {
      const token = await ensureSessionKey();
      const res = await fetch('/api/v1/bc/stake', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(
          stakeAll
            ? { stakeAll: true, source: 'deposit' }
            : { amountBc: Number(stakeAmountInput) || 0, source: 'deposit' }
        ),
      });
      const data = await parseJsonResponse(res);
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to stake $BC');
      if (data.state) setState(data.state);
      setStakeAmountInput('');
      setStatusMsg({ ok: true, text: data.message });
    } catch (err: any) {
      setStatusMsg({ ok: false, text: err.message });
    } finally {
      setStakingAction(false);
    }
  };

  const handleUnstake = async (unstakeAll = false) => {
    setStakingAction(true);
    setStatusMsg(null);
    try {
      const token = await ensureSessionKey();
      const res = await fetch('/api/v1/bc/unstake', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(
          unstakeAll
            ? { unstakeAll: true }
            : { amountBc: Number(unstakeAmountInput) || 0 }
        ),
      });
      const data = await parseJsonResponse(res);
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to unstake $BC');
      if (data.state) setState(data.state);
      setUnstakeAmountInput('');
      setStatusMsg({ ok: true, text: data.message });
    } catch (err: any) {
      setStatusMsg({ ok: false, text: err.message });
    } finally {
      setStakingAction(false);
    }
  };

  const handleSettleHour = async (advanceOneFullHour: boolean) => {
    setSettlingHour(true);
    setStatusMsg(null);
    try {
      const token = await ensureSessionKey();
      const res = await fetch('/api/v1/bc/settle-hour', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ advanceOneFullHour }),
      });
      const data = await parseJsonResponse(res);
      if (!res.ok || !data.success) throw new Error(data.error || 'Hourly settlement failed');
      if (data.state) setState(data.state);
      setStatusMsg({ ok: Boolean(data.settled), text: data.message });
    } catch (err: any) {
      setStatusMsg({ ok: false, text: err.message });
    } finally {
      setSettlingHour(false);
    }
  };

  const handleClaimBcd = async () => {
    setClaimingBcd(true);
    setStatusMsg(null);
    try {
      const token = await ensureSessionKey();
      const res = await fetch('/api/v1/bc/claim-bcd', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({}),
      });
      const data = await parseJsonResponse(res);
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to claim BCD');
      if (data.state) setState(data.state);
      setLastClaimedReceipt({
        claimId: data.claimId,
        amountBcd: data.claimedBcd,
        stakedBcRemaining: data.stakedBcRemaining,
      });
      setStatusMsg({ ok: true, text: data.message });
    } catch (err: any) {
      setStatusMsg({ ok: false, text: err.message });
    } finally {
      setClaimingBcd(false);
    }
  };

  const handleUpdatePoolConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPoolConfig(true);
    try {
      const token = await ensureSessionKey();
      const res = await fetch('/api/v1/bc/pool-config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          inHouseProfitBcdPerHour: Number(poolInHouseInput) || 0,
          thirdPartyProfitBcdPerHour: Number(poolThirdPartyInput) || 0,
        }),
      });
      const data = await parseJsonResponse(res);
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to update pool profits');
      if (data.state) setState(data.state);
      setStatusMsg({ ok: true, text: data.message });
    } catch (err: any) {
      setStatusMsg({ ok: false, text: err.message });
    } finally {
      setSavingPoolConfig(false);
    }
  };

  const handleWithdrawBc = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingWithdraw(true);
    setStatusMsg(null);
    try {
      const token = await ensureSessionKey();
      const res = await fetch('/api/v1/bc/withdraw', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          amountBc: Number(withdrawAmountInput) || 0,
          destinationAddress: withdrawAddressInput.trim(),
        }),
      });
      const data = await parseJsonResponse(res);
      if (!res.ok || !data.success) throw new Error(data.error || 'Withdrawal request failed');
      if (data.state) setState(data.state);
      setWithdrawAmountInput('');
      setStatusMsg({ ok: !data.withheld, text: data.message });
    } catch (err: any) {
      setStatusMsg({ ok: false, text: err.message });
    } finally {
      setSubmittingWithdraw(false);
    }
  };

  const handleVerifyKyc = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifyingKyc(true);
    setStatusMsg(null);
    try {
      const token = await ensureSessionKey();
      const res = await fetch('/api/v1/bc/kyc/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          fullName: kycFullName.trim(),
          documentType: kycDocType.trim(),
          documentNumber: kycDocNumber.trim(),
        }),
      });
      const data = await parseJsonResponse(res);
      if (!res.ok || !data.success) throw new Error(data.error || 'KYC verification failed');
      if (data.state) setState(data.state);
      setStatusMsg({ ok: true, text: data.message });
    } catch (err: any) {
      setStatusMsg({ ok: false, text: err.message });
    } finally {
      setVerifyingKyc(false);
    }
  };

  const handleLogGameplayWager = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingGameplay(true);
    setStatusMsg(null);
    try {
      const token = await ensureSessionKey();
      const res = await fetch('/api/v1/bc/gameplay-wager', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ wagerBc: Number(gameplayWagerInput) || 0 }),
      });
      const data = await parseJsonResponse(res);
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to record gameplay wager');
      if (data.state) setState(data.state);
      setStatusMsg({ ok: true, text: data.message });
    } catch (err: any) {
      setStatusMsg({ ok: false, text: err.message });
    } finally {
      setLoggingGameplay(false);
    }
  };

  const handleResolveWithdrawal = async (
    withdrawalId: string,
    resolution: 'process_kyc' | 'refund_wager_1x'
  ) => {
    setResolvingWithdrawalId(withdrawalId);
    setStatusMsg(null);
    try {
      const token = await ensureSessionKey();
      const res = await fetch(`/api/v1/bc/withdrawals/${encodeURIComponent(withdrawalId)}/resolve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ resolution }),
      });
      const data = await parseJsonResponse(res);
      if (!res.ok || !data.success) throw new Error(data.error || 'Unable to resolve withdrawal');
      if (data.state) setState(data.state);
      setStatusMsg({ ok: true, text: data.message });
    } catch (err: any) {
      setStatusMsg({ ok: false, text: err.message });
    } finally {
      setResolvingWithdrawalId(null);
    }
  };

  const sharedHourlyPoolBcd = useMemo(() => {
    const inH = state?.hourlyConfig?.inHouseProfitBcdPerHour ?? 1250;
    const thirdP = state?.hourlyConfig?.thirdPartyProfitBcdPerHour ?? 750;
    return Math.round((inH + thirdP) * 0.1 * 100) / 100;
  }, [state]);

  return (
    <div className="space-y-6 text-left max-w-6xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Coins className="w-5 h-5 text-emerald-400" />
            <span>{lang === 'bn' ? 'BC টোকেন ($BC) ও আওয়ারলি স্টেকিং' : 'BC Token ($BC) & Hourly BCD Staking'}</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1 max-w-3xl">
            {lang === 'bn'
              ? 'Wager, Deposit বা Trade করে $BC সংগ্রহ করুন এবং প্রতি ঘণ্টায় ১০% গেম প্রফিট শেয়ার থেকে BCD রিওয়ার্ড অর্জন করুন।'
              : 'Get $BC via Wager (auto-staked), Deposit, or Trade (manually staked), earn hourly BCD from 10% profit sharing, and claim anytime.'}
          </p>
        </div>

        <button
          type="button"
          onClick={fetchBcState}
          disabled={loading}
          className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-2 cursor-pointer disabled:opacity-50 self-start sm:self-auto whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{lang === 'bn' ? 'রিফ্রেশ' : 'Refresh Pool'}</span>
        </button>
      </div>

      {/* 4-Column KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-1">
          <div className="text-[11px] font-semibold text-slate-400">Available $BC (Unstaked)</div>
          <div className="text-xl font-black text-white font-mono tabular-nums">
            {(state?.walletBcAvailable ?? 0).toLocaleString('en-US', { maximumFractionDigits: 4 })} BC
          </div>
          <div className="text-[11px] text-slate-500">From Deposit &amp; Trade · Stake manually</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-1">
          <div className="text-[11px] font-semibold text-slate-400">Total Staked $BC</div>
          <div className="text-xl font-black text-emerald-400 font-mono tabular-nums">
            {(state?.totalStakedBc ?? 0).toLocaleString('en-US', { maximumFractionDigits: 4 })} BC
          </div>
          <div className="text-[11px] text-slate-400 font-mono tabular-nums">
            Full-Hr: {(state?.fullHourEligibleBc ?? 0).toLocaleString('en-US', { maximumFractionDigits: 2 })} · Pending:{' '}
            {(state?.pendingNextHourBc ?? 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-1">
          <div className="text-[11px] font-semibold text-slate-400">Unclaimed Earnings (BCD)</div>
          <div className="text-xl font-black text-amber-300 font-mono tabular-nums">
            {(state?.bcdUnclaimed ?? 0).toLocaleString('en-US', { maximumFractionDigits: 6 })} BCD
          </div>
          <div className="text-[11px] text-slate-400 font-mono tabular-nums">
            Claimed Total: {(state?.bcdClaimedTotal ?? 0).toLocaleString('en-US', { maximumFractionDigits: 6 })} BCD
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-1">
          <div className="text-[11px] font-semibold text-slate-400 flex items-center justify-between">
            <span>Next Hourly Settlement</span>
            <Clock className="w-3.5 h-3.5 text-cyan-400" />
          </div>
          <div className="text-xl font-black text-cyan-300 font-mono tabular-nums">{formattedCountdown}</div>
          <div className="text-[11px] text-slate-400 font-mono tabular-nums">
            Est. next hr: +{(state?.projectedNextHourBcd ?? 0).toLocaleString('en-US', { maximumFractionDigits: 6 })} BCD
          </div>
        </div>
      </div>

      {/* Feedback Notice */}
      {statusMsg && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs flex items-center gap-2.5 ${
            statusMsg.ok
              ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
              : 'bg-rose-950/30 border-rose-500/40 text-rose-200'
          }`}
        >
          {statusMsg.ok ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* ===================================================================== */}
      {/* GET $BC — 3 ACQUISITION CHANNELS */}
      {/* ===================================================================== */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-white">Get $BC</h3>
          <span className="text-xs text-slate-400">
            SOL Mint: {state?.bcMintAddress ? `${state.bcMintAddress.slice(0, 8)}...${state.bcMintAddress.slice(-6)}` : 'BCNT4t3r...1SmWin'}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
          {/* Channel 1: Wager & earn Instant $BC -> Auto-staked */}
          <form
            onSubmit={handleWagerClaim}
            className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-4"
          >
            <div className="space-y-3">
              <div>
                <div className="text-sm font-bold text-white">Wager &amp; earn Instant $BC</div>
                <div className="text-xs text-emerald-400 font-medium mt-0.5">
                  Auto-staked when you claim
                </div>
              </div>

              <div className="space-y-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Wagered Volume (USD Equiv.)
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={wagerVolumeUsd}
                    onChange={(e) => {
                      setWagerVolumeUsd(e.target.value);
                      const v = Number(e.target.value) || 0;
                      setInstantBcAmount(String(Math.max(1, Math.round(v * 0.2))));
                    }}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white font-mono tabular-nums focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Instant $BC Reward to Claim
                  </label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={instantBcAmount}
                    onChange={(e) => setInstantBcAmount(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white font-mono tabular-nums focus:outline-none"
                    required
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={claimingWager}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50"
            >
              {claimingWager ? 'Claiming & Staking...' : 'Claim Instant $BC (Auto-Stake)'}
            </button>
          </form>

          {/* Channel 2: Deposit $BC -> Manually stake */}
          <form
            onSubmit={handleDepositBc}
            className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-4"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-bold text-white">Deposit $BC</div>
                  <div className="text-xs text-cyan-400 font-medium mt-0.5">
                    Manually stake to the Staking Pool
                  </div>
                </div>
                <div className="flex items-center gap-1 p-0.5 bg-slate-950 border border-slate-800 rounded-lg text-[11px] font-mono">
                  <button
                    type="button"
                    onClick={() => setDepositMode('onchain')}
                    className={`px-2 py-1 rounded-md cursor-pointer ${
                      depositMode === 'onchain' ? 'bg-indigo-600 text-white' : 'text-slate-400'
                    }`}
                  >
                    SOL Tx
                  </button>
                  <button
                    type="button"
                    onClick={() => setDepositMode('direct')}
                    className={`px-2 py-1 rounded-md cursor-pointer ${
                      depositMode === 'direct' ? 'bg-indigo-600 text-white' : 'text-slate-400'
                    }`}
                  >
                    Amount
                  </button>
                </div>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] text-slate-400">SOL Deposit Address (Case Sensitive)</span>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        state?.solDepositAddress || 'BetRtv9KEPBUkp7MzqWrkV9g4Fi6Ub9EhoHhi5HXDzDJ',
                        'bcPageAddr'
                      )
                    }
                    className="text-slate-400 hover:text-white cursor-pointer"
                  >
                    {copiedId === 'bcPageAddr' ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </button>
                </div>
                <div className="text-[11px] font-mono text-slate-200 truncate">
                  {state?.solDepositAddress || 'BetRtv9KEPBUkp7MzqWrkV9g4Fi6Ub9EhoHhi5HXDzDJ'}
                </div>
                <div className="text-[10px] text-fuchsia-300/90">
                  Min 100 BC · Transfers below 100 BC will not be credited
                </div>
              </div>

              {depositMode === 'onchain' ? (
                <div className="space-y-2">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] font-semibold text-slate-400">
                        Solana BC Tx Signature
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setDepositTxSig(SAMPLE_SOL_BC_TX);
                          setDepositRecipientCheck(SAMPLE_SOL_BC_RECIPIENT);
                        }}
                        className="text-[10px] text-cyan-400 hover:text-cyan-300 underline cursor-pointer"
                      >
                        Use Verified Sample Tx
                      </button>
                    </div>
                    <input
                      type="text"
                      value={depositTxSig}
                      onChange={(e) => setDepositTxSig(e.target.value)}
                      placeholder="Base58 Solana Tx Signature..."
                      className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none"
                      required
                    />
                  </div>
                  <input
                    type="text"
                    value={depositRecipientCheck}
                    onChange={(e) => setDepositRecipientCheck(e.target.value)}
                    placeholder="Optional recipient address (case sensitive)"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-3 py-1.5 text-[11px] text-white font-mono focus:outline-none"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Deposit Amount (Min 100 BC)
                  </label>
                  <input
                    type="number"
                    min="100"
                    step="1"
                    value={depositDirectAmount}
                    onChange={(e) => setDepositDirectAmount(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-3 py-2 text-xs text-white font-mono tabular-nums focus:outline-none"
                    required
                  />
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={depositingBc}
              className="w-full py-2.5 px-4 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50"
            >
              {depositingBc
                ? 'Verifying Deposit...'
                : depositMode === 'onchain'
                ? 'Verify On-Chain & Deposit $BC'
                : 'Deposit $BC to Wallet'}
            </button>
          </form>

          {/* Channel 3: Trade for $BC -> Manually stake */}
          <form
            onSubmit={handleTradeBc}
            className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-4"
          >
            <div className="space-y-3">
              <div>
                <div className="text-sm font-bold text-white flex items-center gap-1.5">
                  <ArrowRightLeft className="w-4 h-4 text-indigo-400" />
                  <span>Trade for $BC</span>
                </div>
                <div className="text-xs text-indigo-400 font-medium mt-0.5">
                  Manually stake to the Staking Pool
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {(['USDT', 'BDT', 'SOL'] as const).map((cur) => (
                  <button
                    key={cur}
                    type="button"
                    onClick={() => setTradeCurrency(cur)}
                    className={`py-1.5 rounded-lg text-xs font-mono font-bold transition cursor-pointer ${
                      tradeCurrency === cur
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {cur}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Pay Amount ({tradeCurrency})
                </label>
                <input
                  type="number"
                  min="0.01"
                  step="any"
                  value={tradePayAmount}
                  onChange={(e) => setTradePayAmount(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-white font-mono tabular-nums focus:outline-none"
                  required
                />
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 flex items-center justify-between text-xs font-mono tabular-nums">
                <span className="text-slate-400">Receive Est.</span>
                <span className="text-emerald-400 font-bold">
                  {estimatedTradeBc.toLocaleString('en-US', { maximumFractionDigits: 2 })} $BC
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={tradingBc}
              className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50"
            >
              {tradingBc ? 'Executing Trade...' : `Trade ${tradeCurrency} for $BC`}
            </button>
          </form>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* STAKE & EARN HOURLY + CLAIM ANYTIME IN BCD */}
      {/* ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Manual Staking Pool Controls & Staked Tranches (6 cols) */}
        <section className="lg:col-span-6 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="border-b border-slate-800 pb-3">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-cyan-400" />
              <span>Staking Pool (Manual Stake &amp; Full-Hour Eligibility)</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Deposited and traded $BC enter your available wallet; stake manually to start earning after 1 full hour.
            </p>
          </div>

          {/* Manual Stake Form */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-200">Stake $BC to Pool</span>
              <span className="font-mono text-slate-400 tabular-nums">
                Available: {(state?.walletBcAvailable ?? 0).toLocaleString('en-US', { maximumFractionDigits: 4 })} BC
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="number"
                min="0.01"
                step="any"
                value={stakeAmountInput}
                onChange={(e) => setStakeAmountInput(e.target.value)}
                placeholder="Amount in $BC"
                className="flex-1 bg-slate-900 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white font-mono tabular-nums focus:outline-none"
              />
              <button
                type="button"
                disabled={stakingAction || !(Number(stakeAmountInput) > 0)}
                onClick={() => handleManualStake(false)}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                Stake $BC
              </button>
              <button
                type="button"
                disabled={stakingAction || !(state && state.walletBcAvailable > 0)}
                onClick={() => handleManualStake(true)}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                Stake All
              </button>
            </div>
          </div>

          {/* Unstake Form */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-200">Unstake $BC</span>
              <span className="font-mono text-slate-400 tabular-nums">
                Staked: {(state?.totalStakedBc ?? 0).toLocaleString('en-US', { maximumFractionDigits: 4 })} BC
              </span>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="number"
                min="0.01"
                step="any"
                value={unstakeAmountInput}
                onChange={(e) => setUnstakeAmountInput(e.target.value)}
                placeholder="Amount to unstake"
                className="flex-1 bg-slate-900 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs text-white font-mono tabular-nums focus:outline-none"
              />
              <button
                type="button"
                disabled={stakingAction || !(Number(unstakeAmountInput) > 0)}
                onClick={() => handleUnstake(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                Unstake
              </button>
            </div>
          </div>

          {/* Active Staked Lots */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-200 flex items-center justify-between">
              <span>Active Staked Tranches</span>
              <span className="text-[11px] font-mono text-slate-400">
                {(state?.stakedLots?.length ?? 0)} lots
              </span>
            </div>

            {!state?.stakedLots?.length ? (
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-center text-xs text-slate-400">
                No $BC staked yet. Claim Instant $BC from Wager (auto-staked) or Deposit/Trade &amp; stake manually.
              </div>
            ) : (
              <div className="divide-y divide-slate-800 bg-slate-950 border border-slate-800 rounded-xl max-h-56 overflow-y-auto">
                {state.stakedLots.map((lot) => (
                  <div key={lot.id} className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="font-mono font-bold text-white tabular-nums">
                        {lot.amountBc.toLocaleString('en-US', { maximumFractionDigits: 4 })} $BC
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {lot.source === 'wager_claim'
                          ? 'Wager Instant Claim (Auto-staked)'
                          : lot.source === 'trade'
                          ? 'Traded & Manual Stake'
                          : 'Deposited & Manual Stake'}
                      </div>
                    </div>
                    <div className="text-right shrink-0 font-mono text-[11px]">
                      <div className={lot.isFullHourEligible ? 'text-emerald-400 font-bold' : 'text-amber-400'}>
                        {lot.isFullHourEligible ? 'Full-Hour Active' : 'Pending Full Hour'}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        From {new Date(lot.eligibleFromIso).toISOString().slice(11, 16)} UTC
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Right: Stake & Earn Hourly (10% Profit Share) + Claim Anytime in BCD (6 cols) */}
        <section className="lg:col-span-6 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="border-b border-slate-800 pb-3">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              <span>Stake &amp; earn hourly · Claim anytime (BCD)</span>
            </h3>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Rewards settle hourly. Only tokens staked for the full hour are counted, with 10% of profits from in-house games and eligible third-party games shared with you.
            </p>
          </div>

          {/* 10% Hourly Profit Pool Breakdown */}
          <form onSubmit={handleUpdatePoolConfig} className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-200">Hourly 10% Profit Share Pool (BCD)</span>
              <span className="font-mono font-bold text-emerald-400 tabular-nums">
                Shared Pool: {sharedHourlyPoolBcd.toLocaleString('en-US', { maximumFractionDigits: 2 })} BCD / hr
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 mb-1">
                  In-House Games Profit (BCD/hr)
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={poolInHouseInput}
                  onChange={(e) => setPoolInHouseInput(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white font-mono tabular-nums focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-400 mb-1">
                  Third-Party Games Profit (BCD/hr)
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={poolThirdPartyInput}
                  onChange={(e) => setPoolThirdPartyInput(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white font-mono tabular-nums focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={savingPoolConfig}
                className="py-1.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer disabled:opacity-50"
              >
                {savingPoolConfig ? 'Updating...' : 'Update Pool'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                disabled={settlingHour}
                onClick={() => handleSettleHour(false)}
                className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer disabled:opacity-50"
              >
                Check Current Hour Settlement
              </button>
              <button
                type="button"
                disabled={settlingHour}
                onClick={() => handleSettleHour(true)}
                className="py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
              >
                Advance +1 Full Hour &amp; Settle BCD
              </button>
            </div>
          </form>

          {/* Claim Anytime Box */}
          <div className="bg-slate-950 border border-emerald-500/35 rounded-xl p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-white">Claim anytime</div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Earnings are paid in BCD. Claim on the BC Token page whenever you want - your stake keeps earning.
                </p>
              </div>
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
            </div>

            <div className="grid grid-cols-2 gap-3 bg-slate-900 border border-slate-800 rounded-xl p-3 tabular-nums">
              <div>
                <div className="text-[11px] text-slate-400">Ready to Claim</div>
                <div className="text-lg font-black text-amber-300 font-mono">
                  {(state?.bcdUnclaimed ?? 0).toLocaleString('en-US', { maximumFractionDigits: 6 })} BCD
                </div>
              </div>
              <div className="border-l border-slate-800 pl-3">
                <div className="text-[11px] text-slate-400">Stake Kept Earning</div>
                <div className="text-lg font-bold text-emerald-400 font-mono">
                  {(state?.totalStakedBc ?? 0).toLocaleString('en-US', { maximumFractionDigits: 4 })} BC
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                disabled={claimingBcd || !(state && state.bcdUnclaimed > 0)}
                onClick={handleClaimBcd}
                className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50"
              >
                {claimingBcd
                  ? 'Claiming BCD...'
                  : `Claim ${(state?.bcdUnclaimed ?? 0).toLocaleString('en-US', { maximumFractionDigits: 6 })} BCD Now`}
              </button>

              {lastClaimedReceipt && (
                <button
                  type="button"
                  onClick={() =>
                    onDispatchReceiptModal({
                      recipientEmail: 'customer@example.com',
                      customerName: 'BC Token Staker',
                      amount: Math.round(lastClaimedReceipt.amountBcd * 100),
                      currency: 'BCD',
                      paymentIntentId: lastClaimedReceipt.claimId,
                      description: `BC Token Hourly Staking Reward Claimed (${lastClaimedReceipt.amountBcd} BCD · ${lastClaimedReceipt.stakedBcRemaining} $BC kept staked)`,
                      paymentMethod: 'BC Staking Pool (BCD)',
                      status: 'succeeded',
                    })
                  }
                  className="py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>{isGmailConnected ? 'Send Gmail Receipt' : 'Email Receipt'}</span>
                </button>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* ===================================================================== */}
      {/* BCSWAP AML PROCEDURES & COIN-SWAPPING WITHDRAWAL GUARD */}
      {/* ===================================================================== */}
      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="space-y-1 max-w-3xl">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
              <span>BCSwap AML Procedures &amp; Withdrawal Verification</span>
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              BC.GAME strictly adheres to anti-money laundering guidelines as specified in our AML procedures within our terms of service. Should deposits and withdrawals appear to be attempts at coin swapping, withdrawals are withheld until: (1) the account is fully verified and KYC procedures completed to process the withdrawal, or (2) gameplay equivalent to 1x the withdrawal amount is achieved for refund.
            </p>
          </div>
          <div className="text-xs font-mono text-right shrink-0 tabular-nums space-y-0.5">
            <div className={state?.amlCompliance?.kycStatus === 'verified' ? 'text-emerald-400 font-bold' : 'text-amber-300 font-bold'}>
              KYC: {state?.amlCompliance?.kycStatus === 'verified' ? 'Verified' : 'Unverified'}
            </div>
            <div className="text-slate-400">
              Deposited/Swapped: {(state?.amlCompliance?.depositedTotalBc ?? 0).toLocaleString('en-US', { maximumFractionDigits: 2 })} BC · Wagered:{' '}
              {(state?.amlCompliance?.wageredTotalBc ?? 0).toLocaleString('en-US', { maximumFractionDigits: 2 })} BC
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          {/* Withdraw $BC Form */}
          <form onSubmit={handleWithdrawBc} className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-white">Request $BC Withdrawal</span>
              <span className="font-mono text-slate-400 tabular-nums">
                Avail: {(state?.walletBcAvailable ?? 0).toLocaleString('en-US', { maximumFractionDigits: 2 })} BC
              </span>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                Withdrawal Amount ($BC)
              </label>
              <input
                type="number"
                min="0.01"
                step="any"
                value={withdrawAmountInput}
                onChange={(e) => setWithdrawAmountInput(e.target.value)}
                placeholder="e.g. 500"
                className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs text-white font-mono tabular-nums focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                Destination Address (SOL / Wallet)
              </label>
              <input
                type="text"
                value={withdrawAddressInput}
                onChange={(e) => setWithdrawAddressInput(e.target.value)}
                placeholder="Case-sensitive destination address"
                className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none"
                required
              />
            </div>
            <button
              type="submit"
              disabled={submittingWithdraw || !(state && state.walletBcAvailable > 0)}
              className="w-full py-2 px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50"
            >
              {submittingWithdraw ? 'Evaluating AML & Submitting...' : 'Submit $BC Withdrawal'}
            </button>
          </form>

          {/* Condition 1: Full KYC Verification */}
          <form onSubmit={handleVerifyKyc} className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-white">01. Complete KYC Verification</span>
              <span className={state?.amlCompliance?.kycStatus === 'verified' ? 'text-emerald-400 font-semibold' : 'text-slate-400'}>
                {state?.amlCompliance?.kycStatus === 'verified' ? 'Completed' : 'Required for Processing'}
              </span>
            </div>
            {state?.amlCompliance?.kycStatus === 'verified' ? (
              <div className="text-xs text-emerald-300 space-y-1.5 py-2">
                <div className="font-semibold">
                  Verified Holder: {state.amlCompliance.kycFullName}
                </div>
                <div className="font-mono text-[11px] text-slate-400">
                  Document: {state.amlCompliance.kycDocumentRef}
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Condition 1 satisfied. Any withheld withdrawals below can be processed immediately.
                </p>
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Full Legal Name
                  </label>
                  <input
                    type="text"
                    value={kycFullName}
                    onChange={(e) => setKycFullName(e.target.value)}
                    placeholder="Account holder full name"
                    className="w-full bg-slate-900 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={kycDocType}
                    onChange={(e) => setKycDocType(e.target.value)}
                    placeholder="ID Type"
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none"
                  />
                  <input
                    type="text"
                    value={kycDocNumber}
                    onChange={(e) => setKycDocNumber(e.target.value)}
                    placeholder="Document # (4+ chars)"
                    className="w-full bg-slate-900 border border-slate-800 focus:border-emerald-500 rounded-xl px-2.5 py-2 text-xs text-white font-mono focus:outline-none"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={verifyingKyc}
                  className="w-full py-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50"
                >
                  {verifyingKyc ? 'Verifying KYC...' : 'Complete Full KYC Verification'}
                </button>
              </>
            )}
          </form>

          {/* Condition 2: 1x Gameplay Wager Requirement */}
          <form onSubmit={handleLogGameplayWager} className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-white">02. Achieve 1x Gameplay Volume</span>
              <span className="font-mono text-cyan-300 tabular-nums">
                {(state?.amlCompliance?.wageredTotalBc ?? 0).toLocaleString('en-US', { maximumFractionDigits: 2 })} BC wagered
              </span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Withheld withdrawals are refunded once cumulative gameplay equivalent to 1x the withdrawal amount is achieved.
            </p>
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                Record Gameplay Wager ($BC Equivalent)
              </label>
              <input
                type="number"
                min="1"
                step="any"
                value={gameplayWagerInput}
                onChange={(e) => setGameplayWagerInput(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 focus:border-cyan-500 rounded-xl px-3 py-2 text-xs text-white font-mono tabular-nums focus:outline-none"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loggingGameplay}
              className="w-full py-2 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50"
            >
              {loggingGameplay ? 'Recording Wager...' : 'Record Gameplay Wager'}
            </button>
          </form>
        </div>

        {/* Withdrawal & AML Hold Queue */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-200">Withdrawal &amp; AML Hold Ledger</span>
            <span className="font-mono text-slate-400 tabular-nums">
              {(state?.withdrawals?.length ?? 0)} requests
            </span>
          </div>
          {!state?.withdrawals?.length ? (
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-center text-xs text-slate-400">
              No $BC withdrawal requests submitted yet. BCSwap policies are committed to resolving all cases effectively and may be adjusted for specific circumstances.
            </div>
          ) : (
            <div className="divide-y divide-slate-800 bg-slate-950 border border-slate-800 rounded-xl">
              {state.withdrawals.map((wd) => {
                const isHeld = wd.status === 'withheld_aml';
                const currentWager = state.amlCompliance?.wageredTotalBc ?? 0;
                const canKycProcess = state.amlCompliance?.kycStatus === 'verified';
                const can1xRefund = currentWager + 1e-6 >= wd.required1xWagerBc;
                const progressPct = Math.min(100, Math.round((currentWager / Math.max(1, wd.required1xWagerBc)) * 100));

                return (
                  <div key={wd.id} className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 font-mono">
                        <span className="font-bold text-white tabular-nums">
                          {wd.amountBc.toLocaleString('en-US', { maximumFractionDigits: 4 })} $BC
                        </span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="text-slate-400 truncate max-w-[220px]">{wd.destinationAddress}</span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span
                          className={
                            wd.status === 'withheld_aml'
                              ? 'text-amber-300 font-bold'
                              : wd.status === 'refunded_wager_1x'
                              ? 'text-cyan-300 font-bold'
                              : 'text-emerald-400 font-bold'
                          }
                        >
                          {wd.status === 'withheld_aml'
                            ? 'WITHHELD (AML COIN-SWAP REVIEW)'
                            : wd.status === 'released_kyc'
                            ? 'PROCESSED (KYC VERIFIED)'
                            : wd.status === 'refunded_wager_1x'
                            ? 'REFUNDED (1X GAMEPLAY MET)'
                            : 'PROCESSED'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">{wd.reason}</p>
                      {isHeld && (
                        <div className="text-[11px] font-mono text-slate-300 tabular-nums">
                          1x Gameplay Progress: {currentWager.toLocaleString('en-US', { maximumFractionDigits: 2 })} /{' '}
                          {wd.required1xWagerBc.toLocaleString('en-US', { maximumFractionDigits: 2 })} $BC ({progressPct}%)
                        </div>
                      )}
                    </div>

                    {isHeld && (
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={resolvingWithdrawalId === wd.id || !canKycProcess}
                          onClick={() => handleResolveWithdrawal(wd.id, 'process_kyc')}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer disabled:opacity-40 whitespace-nowrap"
                        >
                          Process (KYC Verified)
                        </button>
                        <button
                          type="button"
                          disabled={resolvingWithdrawalId === wd.id || !can1xRefund}
                          onClick={() => handleResolveWithdrawal(wd.id, 'refund_wager_1x')}
                          className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-[11px] font-bold cursor-pointer disabled:opacity-40 whitespace-nowrap"
                        >
                          Refund (1x Gameplay Met)
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* HOURLY SETTLEMENTS & ACTIVITY LEDGER */}
      {/* ===================================================================== */}
      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="text-base font-bold text-white">
            Hourly BCD Settlements &amp; $BC Ledger
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-xl text-xs font-semibold">
            <button
              type="button"
              onClick={() => setLedgerTab('settlements')}
              className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                ledgerTab === 'settlements' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Hourly Settlements ({state?.hourlySettlements?.length ?? 0})
            </button>
            <button
              type="button"
              onClick={() => setLedgerTab('activity')}
              className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                ledgerTab === 'activity' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              $BC &amp; BCD Activity ({state?.activities?.length ?? 0})
            </button>
          </div>
        </div>

        {ledgerTab === 'settlements' ? (
          !state?.hourlySettlements?.length ? (
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-6 text-center text-xs text-slate-400">
              No hourly BCD settlements recorded yet. Stake $BC and hold through a full hour (or test with &ldquo;Advance +1 Full Hour &amp; Settle BCD&rdquo; above).
            </div>
          ) : (
            <div className="overflow-x-auto bg-slate-950 border border-slate-800 rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-[11px] text-slate-400 font-mono">
                    <th className="py-2.5 px-3">Hour Window</th>
                    <th className="py-2.5 px-3 text-right">Game Profits</th>
                    <th className="py-2.5 px-3 text-right">10% Shared Pool</th>
                    <th className="py-2.5 px-3 text-right">Your Full-Hr $BC</th>
                    <th className="py-2.5 px-3 text-right">Earned (BCD)</th>
                    <th className="py-2.5 px-3">Mode</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 font-mono text-[11px]">
                  {state.hourlySettlements.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-900/60 transition">
                      <td className="py-2.5 px-3 text-slate-200">{row.hourWindowLabel}</td>
                      <td className="py-2.5 px-3 text-right text-slate-300 tabular-nums">
                        {(row.inHouseProfitBcd + row.thirdPartyProfitBcd).toLocaleString()} BCD
                      </td>
                      <td className="py-2.5 px-3 text-right text-cyan-300 tabular-nums">
                        {row.sharedPoolBcd.toLocaleString()} BCD
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-200 tabular-nums">
                        {row.eligibleStakedBc.toLocaleString()} BC
                      </td>
                      <td className="py-2.5 px-3 text-right text-emerald-400 font-bold tabular-nums">
                        +{row.bcdEarned} BCD
                      </td>
                      <td className="py-2.5 px-3 text-slate-400">{row.mode}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : !state?.activities?.length ? (
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-6 text-center text-xs text-slate-400">
            No $BC or BCD activity yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-800 bg-slate-950 border border-slate-800 rounded-xl max-h-72 overflow-y-auto">
            {state.activities.map((act) => (
              <div key={act.id} className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <div className="text-slate-200 font-medium truncate">{act.label}</div>
                  <div className="text-[10px] font-mono text-slate-500">
                    {new Date(act.createdAt).toLocaleString()}
                  </div>
                </div>
                <div className="font-mono font-bold text-right shrink-0 tabular-nums">
                  {typeof act.amountBcd === 'number' ? (
                    <span className="text-amber-300">+{act.amountBcd} BCD</span>
                  ) : (
                    <span className="text-emerald-400">
                      {act.type === 'unstake_bc' ? '-' : '+'}
                      {(act.amountBc ?? 0).toLocaleString('en-US', { maximumFractionDigits: 4 })} $BC
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
