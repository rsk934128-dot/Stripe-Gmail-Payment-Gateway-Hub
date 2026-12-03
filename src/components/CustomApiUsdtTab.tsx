import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import QRCode from 'qrcode';
import {
  KeyRound,
  Wallet,
  Coins,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Copy,
  Check,
  ExternalLink,
  Plus,
  Trash2,
  Send,
  ShieldCheck,
  Code2,
  Search,
  Mail,
  QrCode,
  Link2,
  History,
  ArrowDownLeft,
  ArrowUpRight,
  Layers,
} from 'lucide-react';
import {
  UsdtNetworkMeta,
  CustomGatewayKeyMeta,
  MerchantUsdtWallets,
  UsdtInvoiceItem,
  UsdtVerificationResponse,
} from '../types';
import { PaymentReceiptEmailData } from '../services/gmail';

interface UsdtTransferFeedItem {
  txHash: string;
  fromAddress: string;
  toAddress: string;
  amountUsdt: number;
  direction: 'in' | 'out';
  blockNumber?: number;
  timestampIso?: string;
  explorerUrl: string;
}

interface MultiChainScanChain {
  network: string;
  networkName: string;
  shortName: string;
  usdtBalance: number;
  nativeBalance: number;
  nativeSymbol: string;
  explorerUrl: string;
  ok: boolean;
}

interface CustomApiUsdtTabProps {
  activeApiKey: string;
  setActiveApiKey: React.Dispatch<React.SetStateAction<string>>;
  newlyCreatedKey: string | null;
  setNewlyCreatedKey: React.Dispatch<React.SetStateAction<string | null>>;
  onDispatchReceiptModal: (data: PaymentReceiptEmailData) => void;
  isGmailConnected: boolean;
  lang?: 'bn' | 'en';
}

export const CustomApiUsdtTab: React.FC<CustomApiUsdtTabProps> = ({
  activeApiKey,
  setActiveApiKey,
  newlyCreatedKey,
  setNewlyCreatedKey,
  onDispatchReceiptModal,
  isGmailConnected,
  lang = 'bn',
}) => {
  // Networks & API Keys
  const [networks, setNetworks] = useState<UsdtNetworkMeta[]>([]);
  const [keys, setKeys] = useState<CustomGatewayKeyMeta[]>([]);
  const [hasEnvKey, setHasEnvKey] = useState<boolean>(false);
  const [newKeyName, setNewKeyName] = useState<string>('My E-Commerce Store');
  const [newKeyMode, setNewKeyMode] = useState<'live' | 'test'>('live');
  const [creatingKey, setCreatingKey] = useState<boolean>(false);
  const [apiHealthResult, setApiHealthResult] = useState<{ ok: boolean; message: string; isAuthError?: boolean; details?: any } | null>(null);
  const [testingHealth, setTestingHealth] = useState<boolean>(false);
  const autoBootstrapAttemptedRef = useRef<boolean>(false);

  // Merchant Wallets & On-Chain Balance Checker
  const [wallets, setWallets] = useState<MerchantUsdtWallets>({
    tronAddress: '',
    evmAddress: '',
    defaultWebhookUrl: '',
  });
  const [savingWallets, setSavingWallets] = useState<boolean>(false);
  const [walletStatusMsg, setWalletStatusMsg] = useState<{ text: string; ok: boolean } | null>(null);

  const [balanceNetwork, setBalanceNetwork] = useState<string>('tron-trc20');
  const [balanceAddress, setBalanceAddress] = useState<string>('');
  const [checkingBalance, setCheckingBalance] = useState<boolean>(false);
  const [balanceResult, setBalanceResult] = useState<any>(null);
  const [balanceError, setBalanceError] = useState<string | null>(null);
  const [etherscanApiConfigured, setEtherscanApiConfigured] = useState<boolean>(false);
  const [loadingTransfers, setLoadingTransfers] = useState<boolean>(false);
  const [transfersError, setTransfersError] = useState<string | null>(null);
  const [transfersResult, setTransfersResult] = useState<{
    network: string;
    networkName: string;
    address: string;
    source: string;
    explorerUrl: string;
    transfers: UsdtTransferFeedItem[];
  } | null>(null);
  const [scanningChains, setScanningChains] = useState<boolean>(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<{
    address: string;
    recommendedNetwork: string;
    chains: MultiChainScanChain[];
  } | null>(null);
  const verifySectionRef = useRef<HTMLElement | null>(null);
  const balanceSectionRef = useRef<HTMLDivElement | null>(null);

  // Create USDT Invoice State
  const [invoiceNetwork, setInvoiceNetwork] = useState<string>('tron-trc20');
  const [invoiceAmount, setInvoiceAmount] = useState<number>(10);
  const [invoiceRecipient, setInvoiceRecipient] = useState<string>('');
  const [invoiceOrderId, setInvoiceOrderId] = useState<string>(`ORD-${Date.now().toString().slice(-5)}`);
  const [invoiceEmail, setInvoiceEmail] = useState<string>('customer@example.com');
  const [invoiceDesc, setInvoiceDesc] = useState<string>('USDT Gateway Test Order');
  const [creatingInvoice, setCreatingInvoice] = useState<boolean>(false);
  const [invoiceError, setInvoiceError] = useState<string | null>(null);
  const [activeInvoice, setActiveInvoice] = useState<UsdtInvoiceItem | null>(null);
  const [invoices, setInvoices] = useState<UsdtInvoiceItem[]>([]);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  // Verify Real On-Chain Transaction State
  const [verifyNetwork, setVerifyNetwork] = useState<string>('tron-trc20');
  const [verifyTxHash, setVerifyTxHash] = useState<string>('');
  const [verifyInvoiceId, setVerifyInvoiceId] = useState<string>('');
  const [verifyRecipientOverride, setVerifyRecipientOverride] = useState<string>('');
  const [verifyingTx, setVerifyingTx] = useState<boolean>(false);
  const [verificationResult, setVerificationResult] = useState<UsdtVerificationResponse | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  // Misc UI State
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [snippetLang, setSnippetLang] = useState<'curl' | 'fetch'>('curl');
  const [bdtPerUsdt, setBdtPerUsdt] = useState<number>(119.5);

  const apiBaseUrl = useMemo(() => {
    if (typeof window === 'undefined') return 'https://your-domain.com/api/v1/usdt';
    return `${window.location.origin}/api/v1/usdt`;
  }, []);

  const extractWalletAddress = (raw: string): { address: string; family: 'evm' | 'tron' | null } => {
    const trimmed = raw.trim();
    const evmMatch = trimmed.match(/\b0x[0-9a-fA-F]{40}\b/);
    if (evmMatch) return { address: evmMatch[0], family: 'evm' };
    const tronMatch = trimmed.match(/\bT[1-9A-HJ-NP-Za-km-z]{33}\b/);
    if (tronMatch) return { address: tronMatch[0], family: 'tron' };
    return { address: raw, family: null };
  };

  const copyText = (text: string, id: string) => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text);
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const loadMetadata = useCallback(async () => {
    try {
      const [netRes, keyRes, walRes, fxRes] = await Promise.all([
        fetch('/api/custom-gateway/networks'),
        fetch('/api/custom-gateway/keys'),
        fetch('/api/custom-gateway/wallets'),
        fetch('/api/exchange-rates?base=USD'),
      ]);

      if (netRes.ok) {
        const netJson = await netRes.json();
        if (netJson.networks) setNetworks(netJson.networks);
      }
      if (keyRes.ok) {
        const keyJson = await keyRes.json();
        setKeys(keyJson.keys || []);
        setHasEnvKey(Boolean(keyJson.hasEnvKey));
      }
      if (walRes.ok) {
        const walJson = await walRes.json();
        if (walJson.wallets) {
          setWallets(walJson.wallets);
        }
        if (typeof walJson.etherscanApiConfigured === 'boolean') {
          setEtherscanApiConfigured(walJson.etherscanApiConfigured);
        }
      }
      if (fxRes.ok) {
        const fxJson = await fxRes.json();
        if (fxJson?.rates?.BDT) {
          setBdtPerUsdt(fxJson.rates.BDT);
        }
      }
    } catch (err) {
      console.error('Failed to load Custom Gateway metadata:', err);
    }
  }, []);

  useEffect(() => {
    loadMetadata();
  }, [loadMetadata]);

  // Generate QR code whenever activeInvoice changes
  useEffect(() => {
    if (!activeInvoice?.recipientAddress) {
      setQrDataUrl('');
      return;
    }
    QRCode.toDataURL(activeInvoice.recipientAddress, {
      width: 192,
      margin: 2,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [activeInvoice]);

  const fetchInvoices = useCallback(async (keyOverride?: string) => {
    const token = (keyOverride ?? activeApiKey).trim();
    if (!token) return;
    try {
      const res = await fetch('/api/v1/usdt/invoices', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setInvoices(data.invoices || []);
      }
    } catch {
      // ignore
    }
  }, [activeApiKey]);

  const handleGenerateApiKey = useCallback(async (overrideName?: string, overrideMode?: 'live' | 'test') => {
    setCreatingKey(true);
    setBalanceError(null);
    setInvoiceError(null);
    setVerifyError(null);
    try {
      const res = await fetch('/api/custom-gateway/keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: (overrideName ?? newKeyName).trim() || 'Custom USDT Gateway',
          mode: overrideMode ?? newKeyMode,
        }),
      });
      const data = await res.json();
      if (res.ok && data.apiKey) {
        setNewlyCreatedKey(data.apiKey);
        setActiveApiKey(data.apiKey);
        setApiHealthResult({
          ok: true,
          message:
            lang === 'bn'
              ? 'নতুন API Key তৈরি ও স্বয়ংক্রিয়ভাবে কানেক্ট করা হয়েছে!'
              : 'New API Key created and connected automatically!',
        });
        await loadMetadata();
        await fetchInvoices(data.apiKey);
      }
    } catch (err: any) {
      setApiHealthResult({ ok: false, message: err.message || 'Failed to create key' });
    } finally {
      setCreatingKey(false);
    }
  }, [fetchInvoices, lang, loadMetadata, newKeyMode, newKeyName, setActiveApiKey, setNewlyCreatedKey]);

  // Auto-provision an in-memory session key on initial load if none is active,
  // and keep invoices synchronized when revisiting the tab with an existing session key.
  useEffect(() => {
    if (activeApiKey.trim()) {
      fetchInvoices(activeApiKey);
      return;
    }
    if (autoBootstrapAttemptedRef.current) return;
    autoBootstrapAttemptedRef.current = true;
    handleGenerateApiKey('Console Live Session', 'live');
  }, [activeApiKey, fetchInvoices, handleGenerateApiKey]);

  const handleRevokeKey = async (id: string) => {
    try {
      const res = await fetch(`/api/custom-gateway/keys/${id}`, { method: 'DELETE' });
      if (res.ok) {
        await loadMetadata();
      }
    } catch {
      // ignore
    }
  };

  const handleTestConnection = async () => {
    if (!activeApiKey.trim()) {
      setApiHealthResult({
        ok: false,
        isAuthError: true,
        message:
          lang === 'bn'
            ? 'সক্রিয় Custom API Key নেই। নিচে "নতুন সেশন Key তৈরি ও পুনঃসংযোগ করুন" ক্লিক করুন।'
            : 'No active Custom API Key. Click "Generate & Reconnect Key" below.',
      });
      return;
    }
    setTestingHealth(true);
    setApiHealthResult(null);
    try {
      const res = await fetch('/api/v1/usdt/health', {
        headers: { Authorization: `Bearer ${activeApiKey.trim()}` },
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setApiHealthResult({
          ok: true,
          message:
            lang === 'bn'
              ? `কানেকশন সফল! (${data.keyName} · ${data.mode?.toUpperCase()} মোড)`
              : `Connected successfully! (${data.keyName} · ${data.mode?.toUpperCase()} mode)`,
          details: data,
        });
        await loadMetadata();
        await fetchInvoices();
      } else {
        setApiHealthResult({
          ok: false,
          isAuthError: res.status === 401 || data?.code === 'GATEWAY_UNAUTHORIZED',
          message: data.error || 'Authentication failed',
        });
      }
    } catch (err: any) {
      setApiHealthResult({ ok: false, message: err.message || 'Network error' });
    } finally {
      setTestingHealth(false);
    }
  };

  const handleSaveWallets = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingWallets(true);
    setWalletStatusMsg(null);
    try {
      const res = await fetch('/api/custom-gateway/wallets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(wallets),
      });
      const data = await res.json();
      if (!res.ok) {
        setWalletStatusMsg({ text: data.error || 'Failed to save wallets', ok: false });
      } else {
        if (!wallets.tronAddress.trim() && wallets.evmAddress.trim()) {
          if (balanceNetwork.startsWith('tron') && !balanceAddress.trim()) {
            setBalanceNetwork('bsc-bep20');
          }
          if (invoiceNetwork.startsWith('tron') && !invoiceRecipient.trim()) {
            setInvoiceNetwork('bsc-bep20');
          }
        }
        setWalletStatusMsg({
          text: lang === 'bn' ? 'রিসিভিং ওয়ালেট ঠিকানা সংরক্ষিত হয়েছে!' : 'Merchant USDT wallets saved!',
          ok: true,
        });
        setTimeout(() => setWalletStatusMsg(null), 4000);
      }
    } catch (err: any) {
      setWalletStatusMsg({ text: err.message || 'Error saving wallets', ok: false });
    } finally {
      setSavingWallets(false);
    }
  };

  const runBalanceLookup = async (networkOverride?: string, addressOverride?: string) => {
    if (!activeApiKey.trim()) {
      setBalanceError(
        lang === 'bn'
          ? 'প্রথমে Custom API Key কানেক্ট করুন (উপরে "Generate Key" ক্লিক করুন)।'
          : 'Connect a Custom API Key first (click Generate Key above).'
      );
      return;
    }
    const targetNetwork = networkOverride ?? balanceNetwork;
    const netMeta = networks.find((n) => n.id === targetNetwork);
    const isBalanceTron = netMeta ? netMeta.family === 'tron' : targetNetwork.startsWith('tron');
    const addrToUse =
      (addressOverride ?? balanceAddress).trim() ||
      (isBalanceTron ? wallets.tronAddress : wallets.evmAddress);

    if (!addrToUse) {
      setBalanceError(
        lang === 'bn'
          ? isBalanceTron
            ? 'চেক করার জন্য একটি বৈধ TRON (TRC-20) ওয়ালেট ঠিকানা লিখুন (T দিয়ে শুরু, ৩৪ অক্ষর)।'
            : 'চেক করার জন্য একটি বৈধ EVM ওয়ালেট ঠিকানা লিখুন (0x দিয়ে শুরু, ৪২ অক্ষর)।'
          : isBalanceTron
          ? 'Enter a valid TRON (TRC-20) wallet address starting with "T" (34 characters).'
          : 'Enter a valid EVM wallet address starting with "0x" (42 characters).'
      );
      return;
    }

    setCheckingBalance(true);
    setBalanceError(null);
    setBalanceResult(null);
    try {
      const res = await fetch(
        `/api/v1/usdt/balance?network=${encodeURIComponent(targetNetwork)}&address=${encodeURIComponent(addrToUse)}`,
        {
          headers: { Authorization: `Bearer ${activeApiKey.trim()}` },
        }
      );
      const data = await res.json();
      if (!res.ok || !data.success) {
        setBalanceError(data.error || 'Failed to fetch on-chain balance');
      } else {
        setBalanceResult(data);
        await loadMetadata();
      }
    } catch (err: any) {
      setBalanceError(err.message || 'Blockchain RPC lookup error');
    } finally {
      setCheckingBalance(false);
    }
  };

  const handleCheckOnChainBalance = () => runBalanceLookup();

  const runRecentTransfersLookup = async (networkOverride?: string, addressOverride?: string) => {
    if (!activeApiKey.trim()) {
      setTransfersError(
        lang === 'bn'
          ? 'প্রথমে Custom API Key কানেক্ট করুন।'
          : 'Connect a Custom API Key first.'
      );
      return;
    }
    const targetNetwork = networkOverride ?? balanceNetwork;
    const netMeta = networks.find((n) => n.id === targetNetwork);
    const isBalanceTron = netMeta ? netMeta.family === 'tron' : targetNetwork.startsWith('tron');
    const addrToUse =
      (addressOverride ?? balanceAddress).trim() ||
      (isBalanceTron ? wallets.tronAddress : wallets.evmAddress);

    if (!addrToUse) {
      setTransfersError(
        lang === 'bn'
          ? isBalanceTron
            ? 'ট্রান্সফার দেখার জন্য একটি বৈধ TRON (TRC-20) ওয়ালেট ঠিকানা লিখুন।'
            : 'ট্রান্সফার দেখার জন্য একটি বৈধ EVM ওয়ালেট ঠিকানা লিখুন (0x... ৪২ অক্ষর)।'
          : isBalanceTron
          ? 'Enter a valid TRON (TRC-20) wallet address to load transfers.'
          : 'Enter a valid EVM wallet address (0x... 42 chars) to load transfers.'
      );
      return;
    }

    setLoadingTransfers(true);
    setTransfersError(null);
    setTransfersResult(null);
    try {
      const res = await fetch(
        `/api/v1/usdt/transfers?network=${encodeURIComponent(targetNetwork)}&address=${encodeURIComponent(addrToUse)}`,
        {
          headers: { Authorization: `Bearer ${activeApiKey.trim()}` },
        }
      );
      const data = await res.json();
      if (!res.ok || !data.success) {
        setTransfersError(data.error || 'Failed to load recent USDT transfers');
      } else {
        if (typeof data.etherscanApiConfigured === 'boolean') {
          setEtherscanApiConfigured(data.etherscanApiConfigured);
        }
        setTransfersResult({
          network: data.network,
          networkName: data.networkName,
          address: data.address,
          source: data.source,
          explorerUrl: data.explorerUrl,
          transfers: Array.isArray(data.transfers) ? data.transfers : [],
        });
      }
    } catch (err: any) {
      setTransfersError(err.message || 'Explorer transfer lookup error');
    } finally {
      setLoadingTransfers(false);
    }
  };

  const runMultiChainScan = async (addressOverride?: string, autoSelectBest: boolean = true) => {
    if (!activeApiKey.trim()) {
      setScanError(
        lang === 'bn'
          ? 'প্রথমে Custom API Key কানেক্ট করুন।'
          : 'Connect a Custom API Key first.'
      );
      return;
    }
    const addrToUse = (addressOverride ?? balanceAddress).trim() || wallets.evmAddress;
    if (!addrToUse || !/^0x[0-9a-fA-F]{40}$/.test(addrToUse)) {
      setScanError(
        lang === 'bn'
          ? 'অল-চেইন EVM স্ক্যানের জন্য একটি বৈধ "0x..." (৪২ অক্ষরের) ওয়ালেট অ্যাড্রেস দিন।'
          : 'Enter a valid "0x..." EVM wallet address (42 hex chars) for multi-chain scan.'
      );
      return;
    }

    setScanningChains(true);
    setScanError(null);
    setScanResult(null);
    try {
      const res = await fetch(`/api/v1/usdt/scan?address=${encodeURIComponent(addrToUse)}`, {
        headers: { Authorization: `Bearer ${activeApiKey.trim()}` },
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setScanError(data.error || 'Multi-chain scan failed');
      } else {
        if (typeof data.etherscanApiConfigured === 'boolean') {
          setEtherscanApiConfigured(data.etherscanApiConfigured);
        }
        setScanResult({
          address: data.address,
          recommendedNetwork: data.recommendedNetwork,
          chains: Array.isArray(data.chains) ? data.chains : [],
        });
        if (autoSelectBest && data.recommendedNetwork) {
          setBalanceNetwork(data.recommendedNetwork);
          runBalanceLookup(data.recommendedNetwork, addrToUse);
          runRecentTransfersLookup(data.recommendedNetwork, addrToUse);
        }
      }
    } catch (err: any) {
      setScanError(err.message || 'Multi-chain scan network error');
    } finally {
      setScanningChains(false);
    }
  };

  const routeWalletToLookup = (walletAddr: string, family: 'evm' | 'tron') => {
    setBalanceAddress(walletAddr);
    setBalanceError(null);
    setTransfersError(null);
    setScanError(null);
    setVerifyError(null);
    balanceSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (family === 'tron') {
      setBalanceNetwork('tron-trc20');
      runBalanceLookup('tron-trc20', walletAddr);
      runRecentTransfersLookup('tron-trc20', walletAddr);
    } else {
      runMultiChainScan(walletAddr, true);
    }
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    setInvoiceError(null);
    if (!activeApiKey.trim()) {
      setInvoiceError(
        lang === 'bn'
          ? 'প্রথমে উপরে আপনার নিজের Custom API Key তৈরি বা কানেক্ট করুন।'
          : 'Please generate or connect your Custom API Key first.'
      );
      return;
    }

    const netMeta = networks.find((n) => n.id === invoiceNetwork);
    const isInvoiceTron = netMeta ? netMeta.family === 'tron' : invoiceNetwork.startsWith('tron');
    const recipient =
      invoiceRecipient.trim() ||
      (isInvoiceTron ? wallets.tronAddress : wallets.evmAddress);

    if (!recipient) {
      setInvoiceError(
        lang === 'bn'
          ? `পেমেন্ট গ্রহণের জন্য একটি বৈধ ${netMeta?.name || invoiceNetwork} ওয়ালেট ঠিকানা দিন।`
          : `Enter a valid ${netMeta?.name || invoiceNetwork} receiving wallet address.`
      );
      return;
    }

    setCreatingInvoice(true);
    try {
      const res = await fetch('/api/v1/usdt/invoices', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeApiKey.trim()}`,
        },
        body: JSON.stringify({
          network: invoiceNetwork,
          amountUsdt: invoiceAmount,
          recipientAddress: recipient,
          orderId: invoiceOrderId,
          customerEmail: invoiceEmail,
          description: invoiceDesc,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to create USDT invoice');
      }

      setActiveInvoice(data.invoice);
      setVerifyNetwork(data.invoice.network);
      setVerifyInvoiceId(data.invoice.id);
      setVerifyRecipientOverride(data.invoice.recipientAddress);
      setInvoiceOrderId(`ORD-${Date.now().toString().slice(-5)}`);
      await fetchInvoices();
      await loadMetadata();
    } catch (err: any) {
      setInvoiceError(err.message || 'Error creating USDT invoice');
    } finally {
      setCreatingInvoice(false);
    }
  };

  const runVerifyTransaction = async (overrides?: {
    network?: string;
    txHash?: string;
    invoiceId?: string;
    recipient?: string;
  }) => {
    setVerifyError(null);
    setVerificationResult(null);

    if (!activeApiKey.trim()) {
      setVerifyError(
        lang === 'bn'
          ? 'ভেরিফাই করতে প্রথমে Custom API Key কানেক্ট করুন।'
          : 'Connect your Custom API Key first to verify transactions.'
      );
      return;
    }

    const txToCheck = (overrides?.txHash ?? verifyTxHash).trim();
    const netToUse = overrides?.network ?? verifyNetwork;
    const invToUse = overrides && 'invoiceId' in overrides ? (overrides.invoiceId || '').trim() : verifyInvoiceId.trim();
    const recToUse = overrides && 'recipient' in overrides ? (overrides.recipient || '').trim() : verifyRecipientOverride.trim();

    if (!txToCheck) {
      setVerifyError(
        lang === 'bn'
          ? 'ব্লকচেইন থেকে পাওয়া আসল ৬৪-ক্যারেক্টার Transaction Hash (TxID) পেস্ট করুন (ওয়ালেট অ্যাড্রেস নয়)।'
          : 'Paste a real 64-character blockchain Transaction Hash (TxID), not a wallet address.'
      );
      return;
    }

    setVerifyingTx(true);
    try {
      const res = await fetch('/api/v1/usdt/verify-tx', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeApiKey.trim()}`,
        },
        body: JSON.stringify({
          network: netToUse,
          txHash: txToCheck,
          invoiceId: invToUse || undefined,
          expectedRecipient: recToUse || undefined,
          customerEmail: invoiceEmail,
        }),
      });
      const data = await res.json();
      if (res.status === 400 || res.status === 401) {
        setVerifyError(data.error || 'Verification request rejected');
        return;
      }

      if (data.verification) {
        setVerificationResult(data.verification);
      }
      if (data.invoice) {
        setActiveInvoice(data.invoice);
      }
      await fetchInvoices();
      await loadMetadata();
    } catch (err: any) {
      setVerifyError(err.message || 'Blockchain verification failed');
    } finally {
      setVerifyingTx(false);
    }
  };

  const handleVerifyTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    runVerifyTransaction();
  };

  const selectedInvoiceNet = networks.find((n) => n.id === invoiceNetwork);
  const selectedBalanceNet = networks.find((n) => n.id === balanceNetwork);

  const curlSnippet = `curl -X POST "${apiBaseUrl}/invoices" \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer ${activeApiKey || 'gw_live_YOUR_API_KEY'}" \\
  -d '{
    "network": "${invoiceNetwork}",
    "amountUsdt": ${invoiceAmount || 10},
    "recipientAddress": "${invoiceRecipient || (selectedInvoiceNet?.family === 'tron' ? wallets.tronAddress || 'TYourTronWalletAddressHere...' : wallets.evmAddress || '0xYourEvmWalletAddressHere...')}",
    "orderId": "ORDER-1001",
    "customerEmail": "buyer@example.com"
  }'`;

  const fetchSnippet = `const res = await fetch("${apiBaseUrl}/verify-tx", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "Authorization": "Bearer ${activeApiKey || 'gw_live_YOUR_API_KEY'}"
  },
  body: JSON.stringify({
    network: "${verifyNetwork}",
    txHash: "YOUR_ONCHAIN_TX_HASH",
    invoiceId: "${verifyInvoiceId || 'inv_usdt_...'}"
  })
});
const data = await res.json();
console.log("Verified:", data.verification.verified, data.verification.amountUsdt);`;

  return (
    <div className="space-y-6 text-left max-w-6xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Coins className="w-5 h-5 text-emerald-400" />
            {lang === 'bn'
              ? 'নিজস্ব পেমেন্ট API ও রিয়েল অন-চেইন USDT গেটওয়ে'
              : 'Custom Payment API & Real On-Chain USDT Gateway'}
          </h2>
          <p className="text-xs text-slate-400 mt-1 max-w-3xl">
            {lang === 'bn'
              ? 'নিজস্ব Bearer API Key তৈরি করে আপনার ওয়েবসাইট বা অ্যাপের সাথে কানেক্ট করুন এবং TRON (TRC-20), BSC (BEP-20), Ethereum, Polygon ও Arbitrum-এ রিয়েল USDT পেমেন্ট ও ব্যালেন্স যাচাই করুন।'
              : 'Create your own authenticated REST API keys to connect external apps and verify real on-chain USDT transfers and balances across TRON TRC-20, BSC BEP-20, Ethereum, Polygon, Arbitrum, and testnets.'}
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono shrink-0">
          <span className={activeApiKey ? 'text-emerald-400 font-semibold' : 'text-amber-400 font-semibold'}>
            {activeApiKey
              ? (lang === 'bn' ? 'API কানেক্টেড' : 'API Connected')
              : (lang === 'bn' ? 'API কী প্রয়োজন' : 'Key Required')}
          </span>
          <span className="text-slate-600">·</span>
          <span className="text-slate-400 tabular-nums">{networks.length} Networks</span>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 1. OWN GATEWAY API KEY & CONNECTION STUDIO */}
      {/* ========================================================================= */}
      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-indigo-400" />
              {lang === 'bn' ? '১. নিজস্ব API Key তৈরি ও কানেকশন সেটআপ' : '1. Own API Key & Endpoint Connection'}
            </h3>
            <p className="text-xs text-slate-400">
              {lang === 'bn'
                ? 'এই API এন্ডপয়েন্ট ও Bearer Key ব্যবহার করে বাইরের অ্যাপ বা এই প্যানেল থেকে রিয়েল USDT ইনভয়েস ও ট্রানজ্যাকশন ভেরিফাই করুন।'
                : 'Use this REST endpoint and Bearer key to authenticate external apps or test real USDT flows directly.'}
            </p>
          </div>

          <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono">
            <Link2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="text-slate-200 truncate max-w-[260px] sm:max-w-xs">{apiBaseUrl}</span>
            <button
              type="button"
              onClick={() => copyText(apiBaseUrl, 'baseUrl')}
              className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              title="Copy Base URL"
            >
              {copiedId === 'baseUrl' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Generate & Connect Key */}
          <div className="lg:col-span-6 space-y-4">
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
              <label className="block text-xs font-semibold text-slate-200">
                {lang === 'bn' ? 'সক্রিয় Custom API Key (Bearer Token)' : 'Active Custom API Key (Bearer Token)'}
              </label>
              <div className="flex gap-2">
                <input
                  type="password"
                  value={activeApiKey}
                  onChange={(e) => setActiveApiKey(e.target.value)}
                  placeholder="gw_live_... বা নতুন কী তৈরি করুন"
                  className="flex-1 bg-slate-900 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleTestConnection}
                  disabled={testingHealth}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${testingHealth ? 'animate-spin' : ''}`} />
                  <span>{lang === 'bn' ? 'কানেকশন টেস্ট' : 'Test Connection'}</span>
                </button>
              </div>

              {apiHealthResult && (
                <div
                  className={`text-xs rounded-lg px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border ${
                    apiHealthResult.ok
                      ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-300'
                      : 'bg-rose-950/30 border-rose-500/30 text-rose-300'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {apiHealthResult.ok ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    )}
                    <span>{apiHealthResult.message}</span>
                  </div>
                  {!apiHealthResult.ok && apiHealthResult.isAuthError && (
                    <button
                      type="button"
                      onClick={() => handleGenerateApiKey('Console Live Session', 'live')}
                      disabled={creatingKey}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      {lang === 'bn' ? 'নতুন Key তৈরি ও সংযুক্ত করুন' : 'Generate & Reconnect Key'}
                    </button>
                  )}
                </div>
              )}

              <div className="text-[11px] text-slate-400 leading-relaxed">
                {lang === 'bn'
                  ? 'নোট: সরাসরি ব্রাউজার ট্যাবে /api/v1/usdt/* খুললে হেডার না থাকায় 401 দেখাবে। বাইরে থেকে কল করতে Authorization: Bearer, x-gateway-api-key অথবা x-api-key হেডার পাঠান অথবা উপরের "কানেকশন টেস্ট" বাটন ব্যবহার করুন।'
                  : 'Note: Opening /api/v1/usdt/* directly in a browser tab returns 401 because auth headers are required. Pass Authorization: Bearer, x-gateway-api-key, or x-api-key.'}
              </div>
            </div>

            {/* Create New Key Form */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
              <div className="text-xs font-semibold text-slate-200">
                {lang === 'bn' ? 'নতুন Custom API Key জেনারেট করুন' : 'Generate New Custom API Key'}
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={newKeyName}
                  onChange={(e) => setNewKeyName(e.target.value)}
                  placeholder="App / Store Name"
                  className="flex-1 bg-slate-900 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                />
                <select
                  value={newKeyMode}
                  onChange={(e) => setNewKeyMode(e.target.value as 'live' | 'test')}
                  className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none"
                >
                  <option value="live">LIVE (gw_live_)</option>
                  <option value="test">TEST (gw_test_)</option>
                </select>
                <button
                  type="button"
                  onClick={() => handleGenerateApiKey()}
                  disabled={creatingKey}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'API Key তৈরি' : 'Generate Key'}</span>
                </button>
              </div>

              {newlyCreatedKey && (
                <div className="bg-emerald-950/30 border border-emerald-500/40 rounded-lg p-3 space-y-1.5">
                  <div className="text-[11px] font-semibold text-emerald-300">
                    {lang === 'bn'
                      ? 'আপনার নতুন API Key (নিরাপদ স্থানে কপি করে রাখুন):'
                      : 'Your New API Key (copy and store safely):'}
                  </div>
                  <div className="flex items-center justify-between gap-2 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5">
                    <code className="text-xs font-mono text-white select-all truncate">{newlyCreatedKey}</code>
                    <button
                      type="button"
                      onClick={() => copyText(newlyCreatedKey, 'newKey')}
                      className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs text-emerald-300 flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      {copiedId === 'newKey' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedId === 'newKey' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Registered Keys Ledger */}
          <div className="lg:col-span-6 bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <span className="text-xs font-bold text-slate-200">
                {lang === 'bn' ? 'সার্ভারে নিবন্ধিত API Key তালিকা' : 'Server-Registered API Keys'}
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                {hasEnvKey ? 'Env Key Active · ' : ''}
                {keys.length} {lang === 'bn' ? 'টি কী' : 'Keys'}
              </span>
            </div>

            {keys.length === 0 ? (
              <div className="py-8 text-center space-y-2">
                <KeyRound className="w-6 h-6 text-slate-600 mx-auto" />
                <p className="text-xs text-slate-400">
                  {lang === 'bn'
                    ? 'এখনো কোনো সেশন API Key তৈরি করা হয়নি। শুরু করতে "API Key তৈরি" বাটনে ক্লিক করুন।'
                    : 'No API keys generated yet. Click "Generate Key" to create and auto-connect your first key.'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-800/80 max-h-56 overflow-y-auto">
                {keys.map((k) => (
                  <div key={k.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-200 truncate">{k.name}</div>
                      <div className="text-[11px] font-mono text-slate-400 flex items-center gap-2 mt-0.5">
                        <span>{k.maskedKey}</span>
                        <span>·</span>
                        <span className={k.mode === 'live' ? 'text-emerald-400' : 'text-amber-400'}>
                          {k.mode.toUpperCase()}
                        </span>
                        <span>·</span>
                        <span className="tabular-nums">{k.requestCount} reqs</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRevokeKey(k.id)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer shrink-0"
                      title={lang === 'bn' ? 'বাতিল করুন' : 'Revoke key'}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="text-[11px] text-slate-500 border-t border-slate-800 pt-2.5">
              {lang === 'bn'
                ? 'সুরক্ষা: সব API Key সার্ভারে SHA-256 হ্যাশ হিসেবে যাচাই হয় এবং কখনো প্লেইনটেক্সটে সংরক্ষিত থাকে না।'
                : 'Security: All keys are verified server-side via SHA-256 timing-safe hash comparison.'}
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 2. MERCHANT WALLETS & LIVE ON-CHAIN BALANCE CHECKER */}
      {/* ========================================================================= */}
      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Wallet className="w-4 h-4 text-cyan-400" />
              {lang === 'bn' ? '২. রিসিভিং USDT ওয়ালেট ও লাইভ অন-চেইন ব্যালেন্স চেকার' : '2. Receiving Wallets & Live On-Chain Balance Checker'}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {lang === 'bn'
                ? 'আপনার আসল TRON (TRC-20) বা EVM (BEP-20 / ERC-20 / Polygon / Arbitrum) ওয়ালেট সংযুক্ত করুন এবং সরাসরি ব্লকচেইন থেকে USDT ব্যালেন্স দেখুন।'
                : 'Configure your TRON or EVM receiving wallets and inspect live USDT + gas balances directly from blockchain RPC nodes.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Save Receiving Wallets */}
          <form onSubmit={handleSaveWallets} className="lg:col-span-6 bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3.5">
            <div className="text-xs font-bold text-slate-200">
              {lang === 'bn' ? 'মার্চেন্ট রিসিভিং অ্যাড্রেস কনফিগারেশন' : 'Merchant Receiving Addresses'}
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                TRON (TRC-20) Address (T...)
              </label>
              <input
                type="text"
                value={wallets.tronAddress}
                onChange={(e) => {
                  const extracted = extractWalletAddress(e.target.value);
                  if (extracted.family === 'evm') {
                    setWallets((prev) => ({ ...prev, evmAddress: extracted.address }));
                    setWalletStatusMsg({
                      ok: true,
                      text:
                        lang === 'bn'
                          ? `"0x..." একটি EVM অ্যাড্রেস—এটিকে অটোমেটিকভাবে নিচের EVM Address ঘরে বসানো হয়েছে। Save বাটনে ক্লিক করুন।`
                          : `Detected EVM (0x...) address — placed into the EVM Address field below. Click Save.`,
                    });
                    return;
                  }
                  setWallets((prev) => ({
                    ...prev,
                    tronAddress: extracted.family === 'tron' ? extracted.address : e.target.value,
                  }));
                }}
                placeholder="T9yD14Nj9j7xAB4dbGeiX9h8unkKHxuWwb"
                className="w-full bg-slate-900 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                EVM Address (BEP-20 / ERC-20 / Polygon / Arbitrum / Testnets) (0x...)
              </label>
              <input
                type="text"
                value={wallets.evmAddress}
                onChange={(e) => {
                  const extracted = extractWalletAddress(e.target.value);
                  if (extracted.family === 'tron') {
                    setWallets((prev) => ({ ...prev, tronAddress: extracted.address }));
                    setWalletStatusMsg({
                      ok: true,
                      text:
                        lang === 'bn'
                          ? `"T..." একটি TRON অ্যাড্রেস—এটিকে উপরের TRON (TRC-20) ঘরে বসানো হয়েছে। Save বাটনে ক্লিক করুন।`
                          : `Detected TRON (T...) address — placed into the TRON field above. Click Save.`,
                    });
                    return;
                  }
                  setWallets((prev) => ({
                    ...prev,
                    evmAddress: extracted.family === 'evm' ? extracted.address : e.target.value,
                  }));
                }}
                placeholder="0x742d35Cc6634C0532925a3b844Bc454e4438f44e"
                className="w-full bg-slate-900 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                {lang === 'bn' ? 'অপশনাল Webhook Callback URL (HMAC স্বাক্ষরিত)' : 'Optional Webhook Callback URL (HMAC-SHA256 signed)'}
              </label>
              <input
                type="url"
                value={wallets.defaultWebhookUrl}
                onChange={(e) => setWallets({ ...wallets, defaultWebhookUrl: e.target.value })}
                placeholder="https://your-store.com/webhooks/usdt"
                className="w-full bg-slate-900 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none"
              />
            </div>

            {walletStatusMsg && (
              <div
                className={`text-xs px-3 py-2 rounded-lg border ${
                  walletStatusMsg.ok
                    ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-300'
                    : 'bg-rose-950/30 border-rose-500/30 text-rose-300'
                }`}
              >
                {walletStatusMsg.text}
              </div>
            )}

            <button
              type="submit"
              disabled={savingWallets}
              className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
            >
              {savingWallets
                ? (lang === 'bn' ? 'সংরক্ষণ হচ্ছে...' : 'Saving...')
                : (lang === 'bn' ? 'ওয়ালেট সেটিংস সেভ করুন' : 'Save Receiving Wallets')}
            </button>
          </form>

          {/* Live Blockchain Balance Lookup */}
          <div ref={balanceSectionRef} className="lg:col-span-6 bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3.5">
            <div className="text-xs font-bold text-slate-200 flex items-center justify-between">
              <span>{lang === 'bn' ? 'লাইভ ব্লকচেইন USDT ব্যালেন্স চেক' : 'Live On-Chain USDT Balance Check'}</span>
              <span className="text-[11px] font-mono text-slate-500">GET /v1/usdt/balance</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <select
                value={balanceNetwork}
                onChange={(e) => setBalanceNetwork(e.target.value)}
                className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-semibold focus:outline-none focus:border-indigo-500"
              >
                {networks.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name}
                  </option>
                ))}
              </select>

              <input
                type="text"
                value={balanceAddress}
                onChange={(e) => {
                  const extracted = extractWalletAddress(e.target.value);
                  setBalanceAddress(extracted.family ? extracted.address : e.target.value);
                  if (extracted.family === 'evm' && balanceNetwork.startsWith('tron')) {
                    setBalanceNetwork('bsc-bep20');
                    setBalanceError(null);
                  } else if (extracted.family === 'tron' && !balanceNetwork.startsWith('tron')) {
                    setBalanceNetwork('tron-trc20');
                    setBalanceError(null);
                  }
                }}
                placeholder={
                  (selectedBalanceNet?.family === 'tron' || balanceNetwork.startsWith('tron'))
                    ? wallets.tronAddress || 'TRON Address (T... 34 chars)'
                    : wallets.evmAddress || 'EVM Address (0x... 42 chars)'
                }
                className="bg-slate-900 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="text-slate-500">
                {(selectedBalanceNet?.family === 'tron' || balanceNetwork.startsWith('tron'))
                  ? (lang === 'bn' ? 'ফরম্যাট: "T" দিয়ে শুরু ৩৪ অক্ষর (Base58)' : 'Format: starts with "T", 34 Base58 chars')
                  : (lang === 'bn' ? 'ফরম্যাট: "0x" দিয়ে শুরু ৪২ অক্ষর' : 'Format: starts with "0x", 42 hex chars')}
              </span>
              <button
                type="button"
                onClick={() => {
                  const isTron = selectedBalanceNet?.family === 'tron' || balanceNetwork.startsWith('tron');
                  const sampleAddr = isTron
                    ? 'TNXoiAJ3dct8Fjg4M9fkLFh9S2v9TXc32G'
                    : '0x8894E0a0c962CB723c1976a4421c95949bE2D4E3';
                  setBalanceAddress(sampleAddr);
                  setBalanceError(null);
                  runBalanceLookup(balanceNetwork, sampleAddr);
                }}
                className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2 cursor-pointer shrink-0"
              >
                {lang === 'bn' ? 'পাবলিক টেস্ট অ্যাড্রেস দিয়ে চেক করুন (Read-Only)' : 'Check Public Test Address (Read-Only)'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={handleCheckOnChainBalance}
                disabled={checkingBalance}
                className="w-full py-2 px-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
              >
                <Search className={`w-3.5 h-3.5 ${checkingBalance ? 'animate-spin' : ''}`} />
                <span>
                  {checkingBalance
                    ? (lang === 'bn' ? 'ব্যালেন্স লোড হচ্ছে...' : 'Checking...')
                    : (lang === 'bn' ? 'ব্যালেন্স চেক' : 'Check Balance')}
                </span>
              </button>

              <button
                type="button"
                onClick={() => runRecentTransfersLookup()}
                disabled={loadingTransfers}
                className="w-full py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
              >
                <History className={`w-3.5 h-3.5 ${loadingTransfers ? 'animate-spin' : ''}`} />
                <span>
                  {loadingTransfers
                    ? (lang === 'bn' ? 'লোড হচ্ছে...' : 'Loading...')
                    : (lang === 'bn' ? 'সাম্প্রতিক ট্রান্সফার' : 'Recent Transfers')}
                </span>
              </button>

              <button
                type="button"
                onClick={() => runMultiChainScan(undefined, true)}
                disabled={scanningChains}
                className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
              >
                <Layers className={`w-3.5 h-3.5 ${scanningChains ? 'animate-spin' : ''}`} />
                <span>
                  {scanningChains
                    ? (lang === 'bn' ? 'স্ক্যান হচ্ছে...' : 'Scanning...')
                    : (lang === 'bn' ? 'অল-চেইন EVM স্ক্যান' : 'Scan All EVM')}
                </span>
              </button>
            </div>

            {!balanceNetwork.startsWith('tron') && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 bg-slate-900/70 border border-slate-800 rounded-lg px-3 py-1.5">
                <span>
                  {etherscanApiConfigured
                    ? (lang === 'bn' ? 'Etherscan V2 API সার্ভার থেকে যুক্ত আছে' : 'Etherscan V2 API configured on server')
                    : (lang === 'bn'
                      ? 'Keyless RPC ও Blockscout সক্রিয় (ঐচ্ছিক Etherscan V2 কী সার্ভার env-এ যোগ করা যায়)'
                      : 'Keyless RPC + Blockscout active (optional Etherscan V2 key via server env)')}
                </span>
                <a
                  href="https://etherscan.io/myaccount"
                  target="_blank"
                  rel="noreferrer"
                  className="text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1 font-mono"
                >
                  <span>etherscan.io/myaccount</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}

            {balanceError && (
              <div className="text-xs text-rose-300 bg-rose-950/30 border border-rose-500/30 rounded-lg px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span>{balanceError}</span>
                {balanceError.toLowerCase().includes('unauthorized') ? (
                  <button
                    type="button"
                    onClick={() => handleGenerateApiKey('Console Live Session', 'live')}
                    disabled={creatingKey}
                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {lang === 'bn' ? 'নতুন Key তৈরি ও সংযুক্ত করুন' : 'Reconnect Session Key'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const isTron = selectedBalanceNet?.family === 'tron' || balanceNetwork.startsWith('tron');
                      const sampleAddr = isTron
                        ? 'TNXoiAJ3dct8Fjg4M9fkLFh9S2v9TXc32G'
                        : '0x8894E0a0c962CB723c1976a4421c95949bE2D4E3';
                      setBalanceAddress(sampleAddr);
                      runBalanceLookup(balanceNetwork, sampleAddr);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {lang === 'bn' ? 'নমুনা অ্যাড্রেস দিয়ে টেস্ট করুন' : 'Test Public Address'}
                  </button>
                )}
              </div>
            )}

            {balanceResult && (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">{balanceResult.networkName}</span>
                  <a
                    href={balanceResult.explorerUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1 font-mono text-[11px]"
                  >
                    <span>Explorer</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <div className="text-[11px] text-slate-400">USDT Balance</div>
                    <div className="text-lg font-black text-emerald-400 font-mono tabular-nums">
                      {Number(balanceResult.usdtBalance).toLocaleString('en-US', { maximumFractionDigits: 6 })} USDT
                    </div>
                  </div>
                  <div className="border-l border-slate-800 pl-3">
                    <div className="text-[11px] text-slate-400">Gas ({balanceResult.nativeSymbol})</div>
                    <div className="text-lg font-bold text-slate-200 font-mono tabular-nums">
                      {Number(balanceResult.nativeBalance).toLocaleString('en-US', { maximumFractionDigits: 6 })} {balanceResult.nativeSymbol}
                    </div>
                  </div>
                </div>
                <div className="text-[11px] font-mono text-slate-500 truncate">
                  Contract: {balanceResult.contractAddress}
                </div>
              </div>
            )}

            {scanError && (
              <div className="text-xs text-rose-300 bg-rose-950/30 border border-rose-500/30 rounded-lg px-3 py-2">
                {scanError}
              </div>
            )}

            {scanResult && (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-2.5 text-xs">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-emerald-400" />
                    {lang === 'bn' ? 'মাল্টি-চেইন EVM স্ক্যান ফলাফল' : 'Multi-Chain EVM Scan'}
                  </span>
                  <span className="text-[10px] font-mono text-slate-500 truncate max-w-[180px]">
                    {scanResult.address}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {scanResult.chains.map((chain) => {
                    const hasFunds = chain.usdtBalance > 0 || chain.nativeBalance > 0;
                    const isSelected = balanceNetwork === chain.network;
                    return (
                      <button
                        key={chain.network}
                        type="button"
                        onClick={() => {
                          setBalanceNetwork(chain.network);
                          setBalanceAddress(scanResult.address);
                          runBalanceLookup(chain.network, scanResult.address);
                          runRecentTransfersLookup(chain.network, scanResult.address);
                        }}
                        className={`text-left rounded-lg p-2.5 border transition cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-950/30 border-emerald-500/50'
                            : hasFunds
                            ? 'bg-slate-950 border-cyan-500/40 hover:border-cyan-400'
                            : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold text-slate-200 text-[11px]">{chain.shortName}</span>
                          {hasFunds && (
                            <span className="text-[10px] font-mono text-emerald-400 font-bold">Active</span>
                          )}
                        </div>
                        <div className="font-mono font-bold text-sm text-white tabular-nums mt-0.5">
                          {Number(chain.usdtBalance).toLocaleString('en-US', { maximumFractionDigits: 4 })} USDT
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 tabular-nums">
                          Gas: {Number(chain.nativeBalance).toLocaleString('en-US', { maximumFractionDigits: 4 })} {chain.nativeSymbol}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {transfersError && (
              <div className="text-xs text-rose-300 bg-rose-950/30 border border-rose-500/30 rounded-lg px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span>{transfersError}</span>
                {transfersError.toLowerCase().includes('unauthorized') && (
                  <button
                    type="button"
                    onClick={() => handleGenerateApiKey('Console Live Session', 'live')}
                    disabled={creatingKey}
                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {lang === 'bn' ? 'নতুন Key তৈরি ও সংযুক্ত করুন' : 'Reconnect Session Key'}
                  </button>
                )}
              </div>
            )}

            {transfersResult && (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
                  <div className="font-semibold text-slate-200">
                    {transfersResult.networkName} · {transfersResult.transfers.length}{' '}
                    {lang === 'bn' ? 'টি ট্রান্সফার' : 'Transfers'}
                    <span className="ml-2 text-[10px] font-mono text-slate-500">
                      ({transfersResult.source})
                    </span>
                  </div>
                  <a
                    href={transfersResult.explorerUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1 font-mono text-[11px] shrink-0"
                  >
                    <span>Explorer</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                {transfersResult.transfers.length === 0 ? (
                  <div className="text-[11px] text-slate-400 py-2">
                    {lang === 'bn'
                      ? 'এই ঠিকানায় সাম্প্রতিক কোনো USDT ট্রান্সফার পাওয়া যায়নি। পুরোনো ইতিহাস দেখতে Explorer লিংক ব্যবহার করুন বা সার্ভারে ETHERSCAN_API_KEY সেট করুন।'
                      : 'No recent USDT transfers found for this address in the recent query window. Check Explorer or set ETHERSCAN_API_KEY on server for full history.'}
                  </div>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {transfersResult.transfers.map((tx) => {
                      const shortHash = tx.txHash ? `${tx.txHash.slice(0, 10)}...${tx.txHash.slice(-8)}` : '';
                      const shortFrom = tx.fromAddress ? `${tx.fromAddress.slice(0, 6)}...${tx.fromAddress.slice(-4)}` : '—';
                      const shortTo = tx.toAddress ? `${tx.toAddress.slice(0, 6)}...${tx.toAddress.slice(-4)}` : '—';
                      return (
                        <div
                          key={`${tx.txHash}-${tx.fromAddress}-${tx.toAddress}-${tx.amountUsdt}`}
                          className="bg-slate-950 border border-slate-800/90 rounded-lg px-3 py-2 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-2">
                              <span
                                className={`inline-flex items-center gap-1 font-mono font-bold text-[11px] ${
                                  tx.direction === 'in' ? 'text-emerald-400' : 'text-amber-400'
                                }`}
                              >
                                {tx.direction === 'in' ? (
                                  <ArrowDownLeft className="w-3 h-3" />
                                ) : (
                                  <ArrowUpRight className="w-3 h-3" />
                                )}
                                {tx.direction === 'in' ? '+' : '-'}
                                {Number(tx.amountUsdt).toLocaleString('en-US', { maximumFractionDigits: 4 })} USDT
                              </span>
                              {tx.timestampIso && (
                                <span className="text-[10px] text-slate-500">
                                  {new Date(tx.timestampIso).toLocaleDateString()}
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] font-mono text-slate-400 truncate">
                              {shortFrom} → {shortTo} · {shortHash}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <a
                              href={tx.explorerUrl}
                              target="_blank"
                              rel="noreferrer"
                              title="Open in Explorer"
                              className="p-1.5 rounded-md bg-slate-900 border border-slate-800 text-slate-400 hover:text-white"
                            >
                              <ExternalLink className="w-3 h-3" />
                            </a>
                            <button
                              type="button"
                              onClick={() => {
                                setVerifyNetwork(transfersResult.network);
                                setVerifyTxHash(tx.txHash);
                                setVerifyInvoiceId('');
                                setVerifyRecipientOverride('');
                                setVerifyError(null);
                                verifySectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                runVerifyTransaction({
                                  network: transfersResult.network,
                                  txHash: tx.txHash,
                                  invoiceId: '',
                                  recipient: '',
                                });
                              }}
                              className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer"
                            >
                              {lang === 'bn' ? 'Verify Tx' : 'Verify Tx'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 3. CREATE USDT INVOICE & VERIFY REAL ON-CHAIN TRANSACTION */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Create USDT Invoice + QR Checkout */}
        <section className="lg:col-span-6 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="border-b border-slate-800 pb-3">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <QrCode className="w-4 h-4 text-indigo-400" />
              {lang === 'bn' ? '৩. রিয়েল USDT পেমেন্ট ইনভয়েস তৈরি' : '3. Create USDT Payment Invoice'}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {lang === 'bn'
                ? 'ক্রেতা স্ক্যান বা ট্রান্সফার করার জন্য QR কোড ও ইনভয়েস জেনারেট করুন (POST /v1/usdt/invoices)।'
                : 'Generate a live USDT payment invoice with scannable wallet QR via your Custom API.'}
            </p>
          </div>

          <form onSubmit={handleCreateInvoice} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  {lang === 'bn' ? 'নেটওয়ার্ক' : 'Blockchain Network'}
                </label>
                <select
                  value={invoiceNetwork}
                  onChange={(e) => setInvoiceNetwork(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-semibold focus:outline-none focus:border-indigo-500"
                >
                  {networks.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.name} {n.isTestnet ? '(Testnet)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  {lang === 'bn' ? 'পরিমাণ (USDT)' : 'Amount (USDT)'}
                </label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={invoiceAmount}
                  onChange={(e) => setInvoiceAmount(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-white font-mono tabular-nums focus:outline-none"
                  required
                />
                <div className="text-[11px] font-mono text-slate-500 mt-1 tabular-nums">
                  ≈ ৳{(invoiceAmount * bdtPerUsdt).toLocaleString('en-US', { maximumFractionDigits: 2 })} BDT
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                {lang === 'bn' ? 'রিসিভিং ওয়ালেট অ্যাড্রেস' : 'Receiving Wallet Address'}
              </label>
              <input
                type="text"
                value={invoiceRecipient}
                onChange={(e) => {
                  const extracted = extractWalletAddress(e.target.value);
                  setInvoiceRecipient(extracted.family ? extracted.address : e.target.value);
                  if (extracted.family === 'evm' && invoiceNetwork.startsWith('tron')) {
                    setInvoiceNetwork('bsc-bep20');
                    setInvoiceError(null);
                  } else if (extracted.family === 'tron' && !invoiceNetwork.startsWith('tron')) {
                    setInvoiceNetwork('tron-trc20');
                    setInvoiceError(null);
                  }
                }}
                placeholder={
                  (selectedInvoiceNet?.family === 'tron' || invoiceNetwork.startsWith('tron'))
                    ? wallets.tronAddress || 'T... (TRC-20 Wallet Address)'
                    : wallets.evmAddress || '0x... (EVM Wallet Address)'
                }
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Order ID</label>
                <input
                  type="text"
                  value={invoiceOrderId}
                  onChange={(e) => setInvoiceOrderId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  {lang === 'bn' ? 'ক্রেতার ইমেইল' : 'Customer Email'}
                </label>
                <input
                  type="email"
                  value={invoiceEmail}
                  onChange={(e) => setInvoiceEmail(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                {lang === 'bn' ? 'বিবরণ' : 'Description'}
              </label>
              <input
                type="text"
                value={invoiceDesc}
                onChange={(e) => setInvoiceDesc(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
              />
            </div>

            {invoiceError && (
              <div className="text-xs text-rose-300 bg-rose-950/30 border border-rose-500/30 rounded-lg px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span>{invoiceError}</span>
                {invoiceError.toLowerCase().includes('unauthorized') && (
                  <button
                    type="button"
                    onClick={() => handleGenerateApiKey('Console Live Session', 'live')}
                    disabled={creatingKey}
                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {lang === 'bn' ? 'নতুন Key তৈরি ও সংযুক্ত করুন' : 'Reconnect Session Key'}
                  </button>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={creatingInvoice}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {creatingInvoice
                  ? (lang === 'bn' ? 'ইনভয়েস তৈরি হচ্ছে...' : 'Creating Invoice...')
                  : (lang === 'bn' ? 'USDT পেমেন্ট ইনভয়েস তৈরি করুন' : 'Create USDT Invoice')}
              </span>
            </button>
          </form>

          {/* Active Invoice Checkout & QR Preview */}
          {activeInvoice && (
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                <div>
                  <div className="text-xs font-bold text-white font-mono">{activeInvoice.id}</div>
                  <div className="text-[11px] text-slate-400">{activeInvoice.networkName}</div>
                </div>
                <span
                  className={`text-[11px] font-mono font-bold uppercase ${
                    activeInvoice.status === 'paid'
                      ? 'text-emerald-400'
                      : activeInvoice.status === 'underpaid'
                      ? 'text-amber-400'
                      : 'text-cyan-400'
                  }`}
                >
                  {activeInvoice.status}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-4">
                {qrDataUrl ? (
                  <div className="bg-white p-2 rounded-xl shrink-0">
                    <img
                      src={qrDataUrl}
                      alt={`USDT Wallet QR for ${activeInvoice.recipientAddress}`}
                      className="w-32 h-32 block"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                ) : null}

                <div className="flex-1 min-w-0 space-y-2 text-xs w-full">
                  <div>
                    <div className="text-[11px] text-slate-400">
                      {lang === 'bn' ? 'পাঠাতে হবে (সঠিক পরিমাণ):' : 'Exact Amount to Send:'}
                    </div>
                    <div className="text-lg font-black text-emerald-400 font-mono tabular-nums">
                      {activeInvoice.amountUsdt} USDT
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] text-slate-400">
                      {lang === 'bn' ? 'রিসিভিং অ্যাড্রেস:' : 'Send To Address:'}
                    </div>
                    <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 mt-0.5">
                      <span className="font-mono text-[11px] text-slate-200 truncate">
                        {activeInvoice.recipientAddress}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyText(activeInvoice.recipientAddress, 'invAddr')}
                        className="p-1 text-slate-400 hover:text-white shrink-0 cursor-pointer"
                      >
                        {copiedId === 'invAddr' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      </button>
                    </div>
                  </div>

                  <div className="text-[10px] font-mono text-slate-500 truncate">
                    Contract: {activeInvoice.contractAddress}
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Right: Real On-Chain Transaction Hash Verifier */}
        <section ref={verifySectionRef} className="lg:col-span-6 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="border-b border-slate-800 pb-3">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              {lang === 'bn' ? '৪. রিয়েল অন-চেইন USDT ট্রানজ্যাকশন ভেরিফায়ার' : '4. Real On-Chain USDT TxHash Verifier'}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {lang === 'bn'
                ? 'ওয়ালেট থেকে পেমেন্ট পাঠানোর পর আসল TxHash পেস্ট করুন; সার্ভার সরাসরি ব্লকচেইন নোড থেকে USDT ট্রান্সফার যাচাই করবে।'
                : 'Paste any real blockchain TxHash to verify actual on-chain USDT Transfer events, recipient, amount, and confirmations.'}
            </p>
          </div>

          <form onSubmit={handleVerifyTransaction} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  {lang === 'bn' ? 'ব্লকচেইন নেটওয়ার্ক' : 'Network'}
                </label>
                <select
                  value={verifyNetwork}
                  onChange={(e) => setVerifyNetwork(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-semibold focus:outline-none focus:border-indigo-500"
                >
                  {networks.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  {lang === 'bn' ? 'ইনভয়েস আইডি (অপশনাল)' : 'Invoice ID (Optional)'}
                </label>
                <input
                  type="text"
                  value={verifyInvoiceId}
                  onChange={(e) => setVerifyInvoiceId(e.target.value)}
                  placeholder="inv_usdt_..."
                  className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                {lang === 'bn' ? 'ট্রানজ্যাকশন হ্যাশ (TxHash / TxID)' : 'Blockchain Transaction Hash (TxHash)'}
              </label>
              <input
                type="text"
                value={verifyTxHash}
                onChange={(e) => {
                  const raw = e.target.value;
                  const trimmed = raw.trim();
                  const txMatch = trimmed.match(/\b(?:0x)?[0-9a-fA-F]{64}\b/);
                  const cleanHash = txMatch ? txMatch[0] : raw;
                  setVerifyTxHash(txMatch ? cleanHash : raw);
                  setVerifyError(null);

                  const lower = trimmed.toLowerCase();
                  if (lower.includes('bscscan.com')) setVerifyNetwork('bsc-bep20');
                  else if (lower.includes('tronscan.org')) setVerifyNetwork('tron-trc20');
                  else if (lower.includes('etherscan.io') && lower.includes('sepolia')) setVerifyNetwork('eth-sepolia');
                  else if (lower.includes('etherscan.io')) setVerifyNetwork('eth-erc20');
                  else if (lower.includes('polygonscan.com')) setVerifyNetwork('polygon-pos');
                  else if (lower.includes('arbiscan.io')) setVerifyNetwork('arbitrum-one');
                  else if (txMatch && !verifyInvoiceId.trim()) {
                    if (cleanHash.startsWith('0x') && verifyNetwork.startsWith('tron')) {
                      setVerifyNetwork('bsc-bep20');
                    } else if (!cleanHash.startsWith('0x') && !verifyNetwork.startsWith('tron')) {
                      setVerifyNetwork('tron-trc20');
                    }
                  }
                }}
                placeholder="0x... (৬৬ অক্ষর) অথবা ৬৪ ক্যারেক্টার TRON TxID"
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2.5 text-xs text-white font-mono focus:outline-none"
                required
              />
              <div className="flex items-center justify-between gap-2 text-[11px] mt-1.5">
                <span className="text-slate-500">
                  {lang === 'bn'
                    ? 'পেমেন্ট পাঠানোর পর TxHash/TxID বা Explorer লিংক পেস্ট করুন (ওয়ালেট অ্যাড্রেস নয়)'
                    : 'Paste a 64-hex TxHash or Explorer tx URL (not a wallet address)'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const isTron = verifyNetwork.startsWith('tron');
                    const sampleHash = isTron
                      ? '8b3b65e0be06d5199f0bb92a9de89c2d634f73843f6fa6c7beeac63b75aa8cd4'
                      : '0xcb929f8556725123c38efa4529df3a2ae79a63341d45fe610bdfa9cf584e69d1';
                    const targetNet = isTron ? 'tron-trc20' : 'bsc-bep20';
                    setVerifyNetwork(targetNet);
                    setVerifyTxHash(sampleHash);
                    setVerifyInvoiceId('');
                    setVerifyRecipientOverride('');
                    setVerifyError(null);
                    runVerifyTransaction({
                      network: targetNet,
                      txHash: sampleHash,
                      invoiceId: '',
                      recipient: '',
                    });
                  }}
                  className="text-emerald-400 hover:text-emerald-300 underline underline-offset-2 cursor-pointer shrink-0"
                >
                  {lang === 'bn' ? 'নমুনা রিয়েল TxHash টেস্ট করুন' : 'Test Real Confirmed TxHash'}
                </button>
              </div>
              {(() => {
                const trimmed = verifyTxHash.trim();
                const isTx64 = /^(?:0x)?[0-9a-fA-F]{64}$/.test(trimmed);
                if (isTx64 || !trimmed) return null;
                const detected = extractWalletAddress(trimmed);
                if (!detected.family) return null;
                return (
                  <div className="mt-2 text-xs text-amber-200 bg-amber-950/40 border border-amber-500/40 rounded-lg px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span>
                      {lang === 'bn'
                        ? `এটি একটি ${detected.family === 'evm' ? 'EVM (42 অক্ষর)' : 'TRON (34 অক্ষর)'} ওয়ালেট অ্যাড্রেস—TxHash নয়। এই ওয়ালেটের TxHash বের করতে ক্লিক করুন:`
                        : `Detected a ${detected.family === 'evm' ? '42-char EVM' : '34-char TRON'} wallet address, not a 64-char TxHash.`}
                    </span>
                    <button
                      type="button"
                      onClick={() => routeWalletToLookup(detected.address, detected.family!)}
                      className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {lang === 'bn' ? 'ব্যালেন্স ও TxHash লোড করুন' : 'Load Wallet Balance & TxHashes'}
                    </button>
                  </div>
                );
              })()}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                {lang === 'bn' ? 'প্রত্যাশিত প্রাপক অ্যাড্রেস (অপশনাল)' : 'Expected Recipient Address (Optional)'}
              </label>
              <input
                type="text"
                value={verifyRecipientOverride}
                onChange={(e) => setVerifyRecipientOverride(e.target.value)}
                placeholder={lang === 'bn' ? 'খালি রাখলে যেকোনো রিসিভার দেখাবে' : 'Leave blank to inspect any receiver'}
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none"
              />
            </div>

            {verifyError && (
              <div className="text-xs text-rose-300 bg-rose-950/30 border border-rose-500/30 rounded-lg px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span>{verifyError}</span>
                {verifyError.toLowerCase().includes('unauthorized') ? (
                  <button
                    type="button"
                    onClick={() => handleGenerateApiKey('Console Live Session', 'live')}
                    disabled={creatingKey}
                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {lang === 'bn' ? 'নতুন Key তৈরি ও সংযুক্ত করুন' : 'Reconnect Session Key'}
                  </button>
                ) : (() => {
                  const detected = extractWalletAddress(verifyTxHash.trim());
                  if (detected.family && verifyError.toLowerCase().includes('wallet address')) {
                    return (
                      <button
                        type="button"
                        onClick={() => routeWalletToLookup(detected.address, detected.family!)}
                        className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {lang === 'bn' ? 'এই ওয়ালেটের TxHash দেখুন' : 'Load Wallet TxHashes'}
                      </button>
                    );
                  }
                  return (
                    <button
                      type="button"
                      onClick={() => {
                        const isTron = verifyNetwork.startsWith('tron');
                        const sampleHash = isTron
                          ? '8b3b65e0be06d5199f0bb92a9de89c2d634f73843f6fa6c7beeac63b75aa8cd4'
                          : '0xcb929f8556725123c38efa4529df3a2ae79a63341d45fe610bdfa9cf584e69d1';
                        const targetNet = isTron ? 'tron-trc20' : 'bsc-bep20';
                        setVerifyNetwork(targetNet);
                        setVerifyTxHash(sampleHash);
                        setVerifyInvoiceId('');
                        setVerifyRecipientOverride('');
                        runVerifyTransaction({
                          network: targetNet,
                          txHash: sampleHash,
                          invoiceId: '',
                          recipient: '',
                        });
                      }}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {lang === 'bn' ? 'রিয়েল TxHash দিয়ে টেস্ট করুন' : 'Test Real TxHash'}
                    </button>
                  );
                })()}
              </div>
            )}

            <button
              type="submit"
              disabled={verifyingTx}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
            >
              <ShieldCheck className={`w-4 h-4 ${verifyingTx ? 'animate-spin' : ''}`} />
              <span>
                {verifyingTx
                  ? (lang === 'bn' ? 'ব্লকচেইন যাচাই চলছে...' : 'Verifying On-Chain...')
                  : (lang === 'bn' ? 'ব্লকচেইনে USDT পেমেন্ট যাচাই করুন' : 'Verify USDT Transaction On-Chain')}
              </span>
            </button>
          </form>

          {verificationResult && (
            <div
              className={`rounded-xl border p-4 space-y-3 text-xs ${
                verificationResult.verified
                  ? 'bg-emerald-950/25 border-emerald-500/40'
                  : 'bg-amber-950/25 border-amber-500/40'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold">
                  {verificationResult.verified ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                  )}
                  <span className="text-white">
                    {verificationResult.verified
                      ? (lang === 'bn' ? 'অন-চেইন USDT নিশ্চিত হয়েছে!' : 'On-Chain USDT Verified!')
                      : verificationResult.status.toUpperCase()}
                  </span>
                </div>
                <a
                  href={verificationResult.explorerUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1 font-mono text-[11px]"
                >
                  <span>Explorer</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <p className="text-slate-300 leading-relaxed">{verificationResult.message}</p>

              {typeof verificationResult.amountUsdt === 'number' && (
                <div className="grid grid-cols-2 gap-2.5 bg-slate-950 border border-slate-800 rounded-lg p-3 font-mono text-[11px]">
                  <div>
                    <span className="text-slate-500 block">Verified Amount</span>
                    <span className="text-emerald-400 font-bold text-sm tabular-nums">
                      {verificationResult.amountUsdt} USDT
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Confirmations / Block</span>
                    <span className="text-slate-200 tabular-nums">
                      {verificationResult.confirmations ?? 1} confs · #{verificationResult.blockNumber ?? '—'}
                    </span>
                  </div>
                  {verificationResult.fromAddress && (
                    <div className="col-span-2 truncate">
                      <span className="text-slate-500">From: </span>
                      <span className="text-slate-300">{verificationResult.fromAddress}</span>
                    </div>
                  )}
                  {verificationResult.toAddress && (
                    <div className="col-span-2 truncate">
                      <span className="text-slate-500">To: </span>
                      <span className="text-slate-300">{verificationResult.toAddress}</span>
                    </div>
                  )}
                </div>
              )}

              {verificationResult.verified && (
                <button
                  type="button"
                  onClick={() =>
                    onDispatchReceiptModal({
                      recipientEmail: invoiceEmail || 'customer@example.com',
                      customerName: verificationResult.fromAddress
                        ? `USDT Payer (${verificationResult.fromAddress.slice(0, 8)}...)`
                        : 'USDT Payer',
                      amount: Math.round((verificationResult.amountUsdt || 0) * 100),
                      currency: 'USDT',
                      paymentIntentId: verificationResult.txHash,
                      description: `Verified On-Chain ${verificationResult.networkName} Payment`,
                      paymentMethod: `${verificationResult.networkName} (On-Chain)`,
                      status: 'succeeded',
                    })
                  }
                  className="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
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
        </section>
      </div>

      {/* ========================================================================= */}
      {/* 5. INVOICE LEDGER & EXTERNAL APP INTEGRATION KIT */}
      {/* ========================================================================= */}
      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Code2 className="w-4 h-4 text-indigo-400" />
              {lang === 'bn' ? '৫. এক্সটার্নাল কানেকশন কোড ও USDT ইনভয়েস লগ' : '5. External App Integration Kit & USDT Invoices'}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {lang === 'bn'
                ? 'এই কোড আপনার ই-কমার্স, বট বা ব্যাকএন্ডে পেস্ট করে সরাসরি এই নিজস্ব USDT গেটওয়ের সাথে যুক্ত হন (Authorization: Bearer, x-gateway-api-key বা x-api-key হেডার সমর্থিত)।'
                : 'Copy these ready-to-run snippets into any external backend or store (supports Authorization: Bearer, x-gateway-api-key, or x-api-key headers).'}
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono shrink-0">
            <button
              type="button"
              onClick={() => setSnippetLang('curl')}
              className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                snippetLang === 'curl' ? 'bg-indigo-600 text-white font-semibold' : 'text-slate-400 hover:text-white'
              }`}
            >
              cURL
            </button>
            <button
              type="button"
              onClick={() => setSnippetLang('fetch')}
              className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                snippetLang === 'fetch' ? 'bg-indigo-600 text-white font-semibold' : 'text-slate-400 hover:text-white'
              }`}
            >
              JavaScript / Node
            </button>
          </div>
        </div>

        <div className="relative bg-slate-950 border border-slate-800 rounded-xl p-4">
          <button
            type="button"
            onClick={() => copyText(snippetLang === 'curl' ? curlSnippet : fetchSnippet, 'codeSnippet')}
            className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs text-slate-300 flex items-center gap-1 cursor-pointer"
          >
            {copiedId === 'codeSnippet' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            <span>{copiedId === 'codeSnippet' ? 'Copied' : 'Copy Code'}</span>
          </button>
          <pre className="text-[11px] font-mono text-emerald-300 overflow-x-auto pr-24 leading-relaxed">
            {snippetLang === 'curl' ? curlSnippet : fetchSnippet}
          </pre>
        </div>

        {/* USDT Invoice Ledger Table */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-200">
              {lang === 'bn' ? 'তৈরিকৃত USDT ইনভয়েস সমূহ' : 'USDT Invoice Ledger'}
            </span>
            <span className="font-mono text-slate-400 tabular-nums">{invoices.length} invoices</span>
          </div>

          {invoices.length === 0 ? (
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-6 text-center text-xs text-slate-400">
              {lang === 'bn'
                ? 'এখনো কোনো USDT ইনভয়েস তৈরি হয়নি। উপরে ধাপ ৩ থেকে একটি টেস্ট ইনভয়েস তৈরি করুন।'
                : 'No USDT invoices created yet. Create an invoice in Step 3 above to track it here.'}
            </div>
          ) : (
            <div className="overflow-x-auto bg-slate-950 border border-slate-800 rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-[11px] text-slate-400 font-mono">
                    <th className="py-2.5 px-3">Invoice / Order</th>
                    <th className="py-2.5 px-3">Network</th>
                    <th className="py-2.5 px-3 text-right">Amount</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">TxHash</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 font-mono text-[11px]">
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-900/60 transition">
                      <td className="py-2.5 px-3">
                        <div className="text-slate-200 font-semibold">{inv.id}</div>
                        <div className="text-slate-500">{inv.orderId}</div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-300">{inv.networkName}</td>
                      <td className="py-2.5 px-3 text-right text-emerald-400 font-bold tabular-nums">
                        {inv.amountUsdt} USDT
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={
                            inv.status === 'paid'
                              ? 'text-emerald-400 font-bold'
                              : inv.status === 'underpaid'
                              ? 'text-amber-400 font-bold'
                              : 'text-cyan-400'
                          }
                        >
                          {inv.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-400 truncate max-w-[140px]">
                        {inv.txHash ? `${inv.txHash.slice(0, 14)}...` : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveInvoice(inv);
                            setVerifyNetwork(inv.network);
                            setVerifyInvoiceId(inv.id);
                            setVerifyRecipientOverride(inv.recipientAddress);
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
        </div>
      </section>
    </div>
  );
};
