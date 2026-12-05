import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Radar,
  Download,
  RefreshCw,
  Send,
  Search,
  CheckCircle2,
  AlertCircle,
  Play,
  Trash2,
  ShieldCheck,
  FileCode2,
  FileJson,
  Activity,
  Lock,
  Globe,
  Link2,
} from 'lucide-react';
import { getStoredGatewaySessionKey, mintGatewaySessionKey } from '../utils/gatewayAuth';

interface InventoryEndpoint {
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

interface CapturedTrafficRow {
  id: string;
  timestamp: string;
  isoDate: string;
  method: string;
  endpoint: string;
  statusCode: number;
  durationMs: number;
  status: 'success' | 'failure';
  eventType: string;
}

interface ConnectorState {
  collectorUrl: string;
  hasApiKey: boolean;
  autoMirror: boolean;
  pushedCount: number;
  lastPushAt: string | null;
  lastPushStatus: string | null;
}

interface AktoTrafficTabProps {
  activeApiKey?: string;
  setActiveApiKey?: (key: string) => void;
  lang?: 'bn' | 'en';
}

export const AktoTrafficTab: React.FC<AktoTrafficTabProps> = ({
  activeApiKey = '',
  setActiveApiKey,
  lang = 'bn',
}) => {
  const [loading, setLoading] = useState(true);
  const [inventory, setInventory] = useState<InventoryEndpoint[]>([]);
  const [recentTraffic, setRecentTraffic] = useState<CapturedTrafficRow[]>([]);
  const [capturedCount, setCapturedCount] = useState(0);
  const [origin, setOrigin] = useState('');
  const [connector, setConnector] = useState<ConnectorState>({
    collectorUrl: '',
    hasApiKey: false,
    autoMirror: false,
    pushedCount: 0,
    lastPushAt: null,
    lastPushStatus: null,
  });

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  // Akto Collector Form
  const [collectorUrlInput, setCollectorUrlInput] = useState('');
  const [collectorTokenInput, setCollectorTokenInput] = useState('');
  const [autoMirrorInput, setAutoMirrorInput] = useState(false);

  // Action states
  const [generatingTraffic, setGeneratingTraffic] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [pushingToAkto, setPushingToAkto] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const showToast = (ok: boolean, text: string) => {
    setFeedback({ ok, text });
    setTimeout(() => setFeedback(null), 6000);
  };

  const fetchInventory = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch('/api/traffic-connector/inventory');
      if (res.ok) {
        const data = await res.json();
        setInventory(data.inventory || []);
        setRecentTraffic(data.recentTraffic || []);
        setCapturedCount(data.capturedTrafficCount || 0);
        setOrigin(data.origin || window.location.origin);
        if (data.connector) {
          setConnector(data.connector);
          setCollectorUrlInput((prev) => prev || data.connector.collectorUrl || '');
          setAutoMirrorInput(Boolean(data.connector.autoMirror));
        }
      }
    } catch (err) {
      console.error('Failed to load Akto traffic inventory:', err);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory]);

  const handleGenerateSampleTraffic = async () => {
    setGeneratingTraffic(true);
    try {
      let keyToUse = activeApiKey.trim() || getStoredGatewaySessionKey();
      if (!keyToUse) {
        keyToUse = await mintGatewaySessionKey((k) => {
          setActiveApiKey?.(k);
        });
      }
      const res = await fetch('/api/traffic-connector/sample-traffic', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(keyToUse ? { 'x-gateway-api-key': keyToUse } : {}),
        },
        body: JSON.stringify({ gatewayApiKey: keyToUse }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate traffic');

      await fetchInventory(true);
      showToast(
        true,
        lang === 'bn'
          ? `${data.probedCount}টি লাইভ API রিকোয়েস্ট পাঠানো হয়েছে! এখন HAR বা Akto ব্যাচ ডাউনলোড/আপলোড করতে পারেন।`
          : `Captured ${data.probedCount} live API calls! Ready to download HAR or push to Akto.`
      );
    } catch (err: any) {
      showToast(false, err?.message || 'Failed to run traffic probes');
    } finally {
      setGeneratingTraffic(false);
    }
  };

  const handleSaveConnectorConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      const res = await fetch('/api/traffic-connector/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          collectorUrl: collectorUrlInput.trim(),
          apiKey: collectorTokenInput.trim() || undefined,
          autoMirror: autoMirrorInput,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save connector settings');

      if (data.connector) setConnector(data.connector);
      showToast(
        true,
        lang === 'bn'
          ? 'Akto ট্রাফিক কালেক্টর সেটিংস সংরক্ষিত হয়েছে!'
          : 'Akto collector configuration saved!'
      );
    } catch (err: any) {
      showToast(false, err?.message || 'Failed to save settings');
    } finally {
      setSavingConfig(false);
    }
  };

  const handlePushToAkto = async () => {
    setPushingToAkto(true);
    try {
      const res = await fetch('/api/traffic-connector/push-akto', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          collectorUrl: collectorUrlInput.trim() || undefined,
          apiKey: collectorTokenInput.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to push traffic to Akto');

      await fetchInventory(true);
      showToast(
        true,
        lang === 'bn'
          ? `সফলভাবে ${data.pushedCount}টি API ট্রাফিক ইভেন্ট Akto কালেক্টরে পাঠানো হয়েছে!`
          : `Pushed ${data.pushedCount} captured API calls to Akto collector!`
      );
    } catch (err: any) {
      showToast(false, err?.message || 'Push to Akto failed');
    } finally {
      setPushingToAkto(false);
    }
  };

  const handleClearLogs = async () => {
    try {
      await fetch('/api/traffic-connector/logs', { method: 'DELETE' });
      await fetchInventory(true);
      showToast(true, lang === 'bn' ? 'ট্রাফিক বাফার পরিষ্কার করা হয়েছে।' : 'Captured traffic buffer cleared.');
    } catch {
      // ignore
    }
  };

  const triggerDownload = async (endpoint: string, filename: string) => {
    try {
      const res = await fetch(endpoint);
      if (!res.ok) throw new Error('Download failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      showToast(false, err?.message || 'Could not download file');
    }
  };

  const filteredInventory = useMemo(() => {
    return inventory.filter((item) => {
      const matchesCategory = categoryFilter === 'all' || item.category === categoryFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.path.toLowerCase().includes(q) ||
        item.method.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [inventory, categoryFilter, searchQuery]);

  const liveDiscoveredCount = useMemo(
    () => inventory.filter((i) => i.hits > 0).length,
    [inventory]
  );

  return (
    <div className="space-y-6 text-left max-w-6xl mx-auto">
      {feedback && (
        <div
          className={`px-4 py-3 rounded-2xl border text-xs font-semibold flex items-center gap-2.5 ${
            feedback.ok
              ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-200'
              : 'bg-rose-950/90 border-rose-500/40 text-rose-200'
          }`}
        >
          {feedback.ok ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Radar className="w-5 h-5 text-cyan-400" />
            {lang === 'bn'
              ? 'Akto ট্রাফিক কানেক্টর ও API ইনভেন্টরি'
              : 'Akto Traffic Connector & API Inventory'}
          </h2>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            {lang === 'bn'
              ? 'আপনার অ্যাপের রিয়েল API ট্রাফিক ক্যাপচার করে Akto-তে আপলোড করুন (.har, OpenAPI, Postman অথবা সরাসরি Akto Data Ingestion API দিয়ে)।'
              : 'Capture live HTTP API traffic across Stripe, USDT Gateway, and Virtual Card routes, export HAR / OpenAPI / Postman files, or stream directly to Akto.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleGenerateSampleTraffic}
            disabled={generatingTraffic}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer transition disabled:opacity-50"
          >
            {generatingTraffic ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
            <span>{lang === 'bn' ? 'লাইভ ট্রাফিক জেনারেট করুন' : 'Generate Live Traffic'}</span>
          </button>

          <button
            type="button"
            onClick={() => fetchInventory(false)}
            disabled={loading}
            className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs text-slate-300 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{lang === 'bn' ? 'রিফ্রেশ' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* Overview Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4">
          <span className="text-[11px] text-slate-400 block">
            {lang === 'bn' ? 'মোট ডিসকভার্ড API' : 'Total API Endpoints'}
          </span>
          <span className="text-2xl font-extrabold text-white font-mono mt-1 block tabular-nums">
            {inventory.length}
          </span>
          <span className="text-[11px] text-cyan-400">
            {liveDiscoveredCount} {lang === 'bn' ? 'টি রিয়েল ট্রাফিকে হিট হয়েছে' : 'observed in live traffic'}
          </span>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4">
          <span className="text-[11px] text-slate-400 block">
            {lang === 'bn' ? 'ক্যাপচার্ড রিকোয়েস্ট' : 'Captured Requests'}
          </span>
          <span className="text-2xl font-extrabold text-emerald-400 font-mono mt-1 block tabular-nums">
            {capturedCount}
          </span>
          <span className="text-[11px] text-slate-400">
            {lang === 'bn' ? 'সিকিউরড (কী মাস্ক করা)' : 'Keys & secrets sanitized'}
          </span>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4">
          <span className="text-[11px] text-slate-400 block">
            {lang === 'bn' ? 'বেস সার্ভার URL' : 'Target API Origin'}
          </span>
          <span className="text-xs font-mono text-indigo-300 mt-1.5 block truncate" title={origin}>
            {origin || 'Loading...'}
          </span>
          <span className="text-[11px] text-slate-500 mt-1 block">REST + Webhooks</span>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4">
          <span className="text-[11px] text-slate-400 block">
            {lang === 'bn' ? 'Akto কালেক্টর স্ট্যাটাস' : 'Akto Push Count'}
          </span>
          <span className="text-2xl font-extrabold text-white font-mono mt-1 block tabular-nums">
            {connector.pushedCount}
          </span>
          <span className="text-[11px] text-slate-400 truncate block">
            {connector.lastPushStatus || (lang === 'bn' ? 'ম্যানুয়াল HAR আপলোড প্রস্তুত' : 'Ready for HAR / Ingestion')}
          </span>
        </div>
      </div>

      {/* Step 1: Download Traffic Files for Akto "Upload your traffic" screen */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Download className="w-4 h-4 text-emerald-400" />
              {lang === 'bn'
                ? '১. Akto-তে আপলোডের জন্য ট্রাফিক / স্পেক ডাউনলোড করুন'
                : '1. Download Traffic & Specs for Akto Upload'}
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              {lang === 'bn'
                ? 'Akto ড্যাশবোর্ডের "Upload your traffic to get started" পেজে নিচের যেকোনো একটি ফাইল (বিশেষ করে .har অথবা OpenAPI/Postman) আপলোড করলেই আপনার সব API ইনভেন্টরি স্বয়ংক্রিয়ভাবে যুক্ত হয়ে যাবে।'
                : 'In Akto’s "Connect a traffic connector" screen, choose HAR Upload, Postman, or Swagger/OpenAPI and upload one of these generated files.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => triggerDownload('/api/traffic-connector/export/har', 'akto-api-traffic.har')}
              className="p-3.5 rounded-xl bg-slate-950 hover:bg-slate-800/80 border border-emerald-500/40 text-left space-y-1 cursor-pointer transition"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-300">HAR 1.2 Traffic (.har)</span>
                <Activity className="w-4 h-4 text-emerald-400" />
              </div>
              <p className="text-[11px] text-slate-400">
                {lang === 'bn' ? 'Akto HAR কানেক্টরের জন্য রিয়েল HTTP ট্রাফিক' : 'Best for Akto Upload Traffic / HAR connector'}
              </p>
            </button>

            <button
              type="button"
              onClick={() => triggerDownload('/api/traffic-connector/export/openapi', 'gateway-openapi-3.0.json')}
              className="p-3.5 rounded-xl bg-slate-950 hover:bg-slate-800/80 border border-indigo-500/40 text-left space-y-1 cursor-pointer transition"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-indigo-300">OpenAPI 3.0 (.json)</span>
                <FileCode2 className="w-4 h-4 text-indigo-400" />
              </div>
              <p className="text-[11px] text-slate-400">
                {lang === 'bn' ? 'Akto Swagger / OpenAPI কানেক্টরের জন্য' : 'Full schema for Akto OpenAPI connector'}
              </p>
            </button>

            <button
              type="button"
              onClick={() => triggerDownload('/api/traffic-connector/export/postman', 'gateway-postman-collection.json')}
              className="p-3.5 rounded-xl bg-slate-950 hover:bg-slate-800/80 border border-amber-500/40 text-left space-y-1 cursor-pointer transition"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-300">Postman Collection v2.1</span>
                <FileJson className="w-4 h-4 text-amber-400" />
              </div>
              <p className="text-[11px] text-slate-400">
                {lang === 'bn' ? 'Akto Postman কানেক্টরে ইমপোর্ট করুন' : 'Ready for Akto Postman collection import'}
              </p>
            </button>

            <button
              type="button"
              onClick={() => triggerDownload('/api/traffic-connector/export/akto-batch', 'akto-traffic-batch.json')}
              className="p-3.5 rounded-xl bg-slate-950 hover:bg-slate-800/80 border border-cyan-500/40 text-left space-y-1 cursor-pointer transition"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-cyan-300">Akto Ingestion JSON</span>
                <Globe className="w-4 h-4 text-cyan-400" />
              </div>
              <p className="text-[11px] text-slate-400">
                {lang === 'bn' ? 'Akto Data Ingestion API ফরম্যাট' : 'Native Akto batchData HTTP payload'}
              </p>
            </button>
          </div>
        </div>

        {/* Step 2: Live Akto Data Ingestion Connector */}
        <form
          onSubmit={handleSaveConnectorConfig}
          className="lg:col-span-6 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-3.5"
        >
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Link2 className="w-4 h-4 text-cyan-400" />
              {lang === 'bn'
                ? '২. লাইভ Akto কালেক্টর কানেকশন (অপশনাল)'
                : '2. Direct Akto Collector Stream (Optional)'}
            </h3>
            <p className="text-xs text-slate-400">
              {lang === 'bn'
                ? 'আপনার যদি সেলফ-হোস্টেড বা ক্লাউড Akto Data Ingestion URL থাকে তবে এখানে যুক্ত করে সরাসরি ট্রাফিক পুশ করুন।'
                : 'Connect an Akto HTTP Data Ingestion collector URL to push captured API traffic batches directly.'}
            </p>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">
              Akto Collector / Ingestion URL
            </label>
            <input
              type="url"
              value={collectorUrlInput}
              onChange={(e) => setCollectorUrlInput(e.target.value)}
              placeholder="https://your-akto-collector.example.com/api/ingestData"
              className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">
              {lang === 'bn' ? 'Collector API Token (যদি থাকে)' : 'Collector API Token (optional)'}
            </label>
            <input
              type="password"
              value={collectorTokenInput}
              onChange={(e) => setCollectorTokenInput(e.target.value)}
              placeholder={connector.hasApiKey ? '•••••••• (Saved on server)' : 'akto_token_...'}
              className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={autoMirrorInput}
              onChange={(e) => setAutoMirrorInput(e.target.checked)}
              className="rounded border-slate-700 bg-slate-950 text-cyan-500 focus:ring-0"
            />
            <span>
              {lang === 'bn'
                ? 'নতুন API ট্রাফিক স্বয়ংক্রিয়ভাবে Akto-তে মিরর করুন'
                : 'Auto-mirror new API traffic batches to Akto collector'}
            </span>
          </label>

          <div className="flex flex-wrap items-center gap-2 pt-2">
            <button
              type="submit"
              disabled={savingConfig}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white cursor-pointer transition disabled:opacity-50"
            >
              {savingConfig ? (lang === 'bn' ? 'সেভ হচ্ছে...' : 'Saving...') : (lang === 'bn' ? 'কানেক্টর সেভ করুন' : 'Save Connector')}
            </button>

            <button
              type="button"
              onClick={handlePushToAkto}
              disabled={pushingToAkto}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-emerald-600 hover:from-cyan-500 hover:to-emerald-500 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer transition disabled:opacity-50"
            >
              {pushingToAkto ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              <span>{lang === 'bn' ? 'এখনই Akto-তে ট্রাফিক পাঠান' : 'Push Traffic Batch to Akto'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Discovered API Inventory Table */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            {lang === 'bn' ? 'ডিসকভার্ড API ইনভেন্টরি তালিকা' : 'Discovered API Inventory'}
          </h3>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
            >
              <option value="all">{lang === 'bn' ? 'সব ক্যাটাগরি' : 'All Categories'}</option>
              <option value="usdt-gateway">USDT Gateway</option>
              <option value="stripe">Stripe API</option>
              <option value="virtual-card">Virtual Card</option>
              <option value="webhooks">Webhooks</option>
              <option value="system">System</option>
            </select>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search endpoint..."
                className="bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500 w-48"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 text-[11px]">
                <th className="py-2 pr-3 font-semibold">Method</th>
                <th className="py-2 pr-3 font-semibold">Endpoint Path</th>
                <th className="py-2 pr-3 font-semibold">Auth</th>
                <th className="py-2 pr-3 font-semibold text-right">Hits</th>
                <th className="py-2 pr-3 font-semibold text-right">Avg Latency</th>
                <th className="py-2 font-semibold text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredInventory.map((ep) => (
                <tr key={ep.key} className="hover:bg-slate-950/60">
                  <td className="py-2.5 pr-3 font-mono font-bold">
                    <span
                      className={
                        ep.method === 'GET'
                          ? 'text-emerald-400'
                          : ep.method === 'POST'
                          ? 'text-indigo-400'
                          : 'text-rose-400'
                      }
                    >
                      {ep.method}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3">
                    <div className="font-mono text-slate-200">{ep.path}</div>
                    <div className="text-[11px] text-slate-500">{ep.summary}</div>
                  </td>
                  <td className="py-2.5 pr-3 text-[11px] text-slate-300">
                    <span className="inline-flex items-center gap-1">
                      {ep.authType !== 'Public / Console' && <Lock className="w-3 h-3 text-amber-400" />}
                      <span>{ep.authType}</span>
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-slate-200">
                    {ep.hits}
                  </td>
                  <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-slate-400">
                    {ep.avgLatencyMs}ms
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums">
                    {ep.lastStatusCode ? (
                      <span className={ep.lastStatusCode < 400 ? 'text-emerald-400' : 'text-rose-400'}>
                        {ep.lastStatusCode}
                      </span>
                    ) : (
                      <span className="text-slate-600">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Live Captured Traffic Buffer */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Activity className="w-4 h-4 text-cyan-400" />
            {lang === 'bn' ? 'সাম্প্রতিক ক্যাপচার্ড HTTP ট্রাফিক' : 'Recent Captured HTTP Traffic'}
          </h3>
          <button
            type="button"
            onClick={handleClearLogs}
            className="px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-400 hover:text-rose-300 flex items-center gap-1 cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
            <span>{lang === 'bn' ? 'বাফার মুছুন' : 'Clear Buffer'}</span>
          </button>
        </div>

        {recentTraffic.length > 0 ? (
          <div className="divide-y divide-slate-800/60 max-h-64 overflow-y-auto">
            {recentTraffic.map((item) => (
              <div key={item.id} className="py-2 flex items-center justify-between gap-3 text-xs font-mono">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`font-bold w-12 shrink-0 ${
                      item.method === 'GET' ? 'text-emerald-400' : 'text-indigo-400'
                    }`}
                  >
                    {item.method}
                  </span>
                  <span className="text-slate-200 truncate">{item.endpoint}</span>
                </div>
                <div className="flex items-center gap-3 shrink-0 tabular-nums">
                  <span className={item.statusCode < 400 ? 'text-emerald-400' : 'text-rose-400'}>
                    {item.statusCode}
                  </span>
                  <span className="text-slate-500">{item.durationMs}ms</span>
                  <span className="text-slate-500 hidden sm:inline">{item.timestamp}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-8 text-center text-xs text-slate-500">
            {lang === 'bn'
              ? 'এখনো কোনো ট্রাফিক ক্যাপচার হয়নি। উপরের "লাইভ ট্রাফিক জেনারেট করুন" বাটনে ক্লিক করুন।'
              : 'No HTTP traffic captured yet. Click "Generate Live Traffic" above.'}
          </div>
        )}
      </div>
    </div>
  );
};
