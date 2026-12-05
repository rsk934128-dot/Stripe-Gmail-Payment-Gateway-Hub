import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';

export interface UsdtNetworkConfig {
  id: string;
  name: string;
  shortName: string;
  family: 'tron' | 'evm' | 'btc' | 'sol';
  tokenSymbol: string;
  contractAddress: string;
  decimals: number;
  chainId?: number;
  isTestnet: boolean;
  nativeSymbol: string;
  minConfirmations?: number;
  minDepositAmount?: number;
  rpcUrls: string[];
  explorerTxBase: string;
  explorerAddressBase: string;
}

export const USDT_NETWORKS: UsdtNetworkConfig[] = [
  {
    id: 'tron-trc20',
    name: 'TRON (TRC-20)',
    shortName: 'TRC-20',
    family: 'tron',
    tokenSymbol: 'USDT',
    contractAddress: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t',
    decimals: 6,
    isTestnet: false,
    nativeSymbol: 'TRX',
    rpcUrls: ['https://api.trongrid.io', 'https://apilist.tronscanapi.com'],
    explorerTxBase: 'https://tronscan.org/#/transaction/',
    explorerAddressBase: 'https://tronscan.org/#/address/',
  },
  {
    id: 'btc-bitcoin',
    name: 'Bitcoin (BTC Mainnet)',
    shortName: 'BTC',
    family: 'btc',
    tokenSymbol: 'BTC',
    contractAddress: 'Native BTC (Bitcoin Mainnet)',
    decimals: 8,
    isTestnet: false,
    nativeSymbol: 'BTC',
    minConfirmations: 2,
    minDepositAmount: 0.00001,
    rpcUrls: ['https://mempool.space/api', 'https://blockstream.info/api'],
    explorerTxBase: 'https://mempool.space/tx/',
    explorerAddressBase: 'https://mempool.space/address/',
  },
  {
    id: 'sol-bc',
    name: 'Solana (BC SPL Token)',
    shortName: 'SOL-BC',
    family: 'sol',
    tokenSymbol: 'BC',
    contractAddress: 'BCNT4t3rv5Hva8RnUtJUJLnxzeFAabcYp8CghC1SmWin',
    decimals: 6,
    isTestnet: false,
    nativeSymbol: 'SOL',
    minConfirmations: 1,
    minDepositAmount: 100,
    rpcUrls: ['https://solana-rpc.publicnode.com', 'https://api.mainnet-beta.solana.com'],
    explorerTxBase: 'https://solscan.io/tx/',
    explorerAddressBase: 'https://solscan.io/account/',
  },
  {
    id: 'bsc-bep20',
    name: 'BNB Smart Chain (BEP-20)',
    shortName: 'BEP-20',
    family: 'evm',
    tokenSymbol: 'USDT',
    contractAddress: '0x55d398326f99059fF775485246999027B3197955',
    decimals: 18,
    chainId: 56,
    isTestnet: false,
    nativeSymbol: 'BNB',
    rpcUrls: ['https://bsc-rpc.publicnode.com', 'https://bsc-dataseed.binance.org'],
    explorerTxBase: 'https://bscscan.com/tx/',
    explorerAddressBase: 'https://bscscan.com/address/',
  },
  {
    id: 'eth-erc20',
    name: 'Ethereum Mainnet (ERC-20)',
    shortName: 'ERC-20',
    family: 'evm',
    tokenSymbol: 'USDT',
    contractAddress: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
    decimals: 6,
    chainId: 1,
    isTestnet: false,
    nativeSymbol: 'ETH',
    rpcUrls: ['https://ethereum-rpc.publicnode.com', 'https://cloudflare-eth.com'],
    explorerTxBase: 'https://etherscan.io/tx/',
    explorerAddressBase: 'https://etherscan.io/address/',
  },
  {
    id: 'polygon-pos',
    name: 'Polygon PoS (USDT)',
    shortName: 'Polygon',
    family: 'evm',
    tokenSymbol: 'USDT',
    contractAddress: '0xc2132D05D31c914a87C6611C10748AEb04B58e8F',
    decimals: 6,
    chainId: 137,
    isTestnet: false,
    nativeSymbol: 'POL',
    rpcUrls: ['https://polygon-bor-rpc.publicnode.com', 'https://polygon-rpc.com'],
    explorerTxBase: 'https://polygonscan.com/tx/',
    explorerAddressBase: 'https://polygonscan.com/address/',
  },
  {
    id: 'arbitrum-one',
    name: 'Arbitrum One (USDT)',
    shortName: 'Arbitrum',
    family: 'evm',
    tokenSymbol: 'USDT',
    contractAddress: '0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9',
    decimals: 6,
    chainId: 42161,
    isTestnet: false,
    nativeSymbol: 'ETH',
    rpcUrls: ['https://arbitrum-one-rpc.publicnode.com'],
    explorerTxBase: 'https://arbiscan.io/tx/',
    explorerAddressBase: 'https://arbiscan.io/address/',
  },
  {
    id: 'bsc-testnet',
    name: 'BSC Testnet (Test USDT)',
    shortName: 'BSC Testnet',
    family: 'evm',
    tokenSymbol: 'USDT (Testnet)',
    contractAddress: '0x337610d27c682E347C9cD60BD4b3b107C9d34dDd',
    decimals: 18,
    chainId: 97,
    isTestnet: true,
    nativeSymbol: 'tBNB',
    rpcUrls: ['https://bsc-testnet-rpc.publicnode.com'],
    explorerTxBase: 'https://testnet.bscscan.com/tx/',
    explorerAddressBase: 'https://testnet.bscscan.com/address/',
  },
  {
    id: 'eth-sepolia',
    name: 'Ethereum Sepolia (Testnet)',
    shortName: 'Sepolia',
    family: 'evm',
    tokenSymbol: 'USDT (Sepolia)',
    contractAddress: '0xaA8E23Fb1079EA71e0a56F48a2aA51851D8433D0',
    decimals: 6,
    chainId: 11155111,
    isTestnet: true,
    nativeSymbol: 'SepoliaETH',
    rpcUrls: ['https://ethereum-sepolia-rpc.publicnode.com'],
    explorerTxBase: 'https://sepolia.etherscan.io/tx/',
    explorerAddressBase: 'https://sepolia.etherscan.io/address/',
  },
];

interface StoredGatewayApiKey {
  id: string;
  name: string;
  mode: 'live' | 'test';
  maskedKey: string;
  keyHash: string;
  createdAt: string;
  lastUsedAt: string | null;
  requestCount: number;
}

export interface UsdtInvoiceRecord {
  id: string;
  orderId: string;
  amountUsdt: number;
  tokenSymbol?: string;
  network: string;
  networkName: string;
  contractAddress: string;
  recipientAddress: string;
  customerEmail: string;
  description: string;
  callbackUrl?: string;
  status: 'pending' | 'paid' | 'underpaid' | 'expired';
  paymentUri: string;
  explorerAddressUrl: string;
  txHash?: string;
  fromAddress?: string;
  verifiedAmountUsdt?: number;
  confirmations?: number;
  blockNumber?: number;
  webhookStatus?: 'not_configured' | 'delivered' | 'failed' | 'blocked_ssrf';
  createdAt: string;
  paidAt?: string;
  expiresAt: string;
}

export interface UsdtTxVerificationResult {
  verified: boolean;
  status: 'confirmed' | 'pending_confirmations' | 'underpaid' | 'recipient_mismatch' | 'not_usdt_transfer' | 'failed_on_chain' | 'not_found' | 'rpc_error';
  network: string;
  networkName: string;
  tokenSymbol?: string;
  txHash: string;
  fromAddress?: string;
  toAddress?: string;
  amountUsdt?: number;
  contractAddress?: string;
  blockNumber?: number;
  confirmations?: number;
  minConfirmations?: number;
  pendingMempool?: boolean;
  nonce?: number;
  gasPriceGwei?: number;
  explorerServiceNote?: string;
  timestampIso?: string;
  explorerUrl: string;
  message: string;
}

export interface VerifiedUsdtPaymentCallback {
  invoiceId: string;
  txHash: string;
  network: string;
  amountUsdt: number;
  tokenSymbol?: string;
  customerEmail: string;
  description: string;
  fromAddress?: string;
  toAddress?: string;
  explorerUrl: string;
}

const REGISTRY_FILE_PATH = path.resolve(process.cwd(), '.usdt-gateway-registry.json');
const LEGACY_TMP_REGISTRY_PATH = path.join(os.tmpdir(), 'usdt-gateway-registry.json');

const gatewayKeys: StoredGatewayApiKey[] = [];
const usdtInvoices: UsdtInvoiceRecord[] = [];
const webhookSecretFallback = crypto.randomBytes(32).toString('hex');

const merchantWalletConfig: {
  tronAddress: string;
  evmAddress: string;
  btcAddress: string;
  solAddress: string;
  defaultWebhookUrl: string;
} = {
  tronAddress: '',
  evmAddress: '',
  btcAddress: '',
  solAddress: '',
  defaultWebhookUrl: '',
};

interface PersistedRegistryShape {
  keys?: StoredGatewayApiKey[];
  wallets?: {
    tronAddress?: string;
    evmAddress?: string;
    btcAddress?: string;
    solAddress?: string;
    defaultWebhookUrl?: string;
  };
  invoices?: UsdtInvoiceRecord[];
}

function loadPersistedRegistry() {
  try {
    const sourcePath = fs.existsSync(REGISTRY_FILE_PATH)
      ? REGISTRY_FILE_PATH
      : fs.existsSync(LEGACY_TMP_REGISTRY_PATH)
      ? LEGACY_TMP_REGISTRY_PATH
      : null;
    if (!sourcePath) return;
    const raw = fs.readFileSync(sourcePath, 'utf8');
    if (!raw.trim()) return;
    const parsed = JSON.parse(raw) as PersistedRegistryShape;

    if (Array.isArray(parsed.keys)) {
      gatewayKeys.length = 0;
      for (const item of parsed.keys.slice(0, 100)) {
        if (
          item &&
          typeof item.id === 'string' &&
          typeof item.keyHash === 'string' &&
          /^[0-9a-f]{64}$/i.test(item.keyHash)
        ) {
          gatewayKeys.push({
            id: item.id,
            name: String(item.name || 'Custom Gateway Key'),
            mode: item.mode === 'test' ? 'test' : 'live',
            maskedKey: String(item.maskedKey || 'gw_****'),
            keyHash: item.keyHash,
            createdAt: String(item.createdAt || new Date().toISOString()),
            lastUsedAt: item.lastUsedAt || null,
            requestCount: Number(item.requestCount) || 0,
          });
        }
      }
    }

    if (parsed.wallets && typeof parsed.wallets === 'object') {
      merchantWalletConfig.tronAddress = String(parsed.wallets.tronAddress || '');
      merchantWalletConfig.evmAddress = String(parsed.wallets.evmAddress || '');
      merchantWalletConfig.btcAddress = String(parsed.wallets.btcAddress || '');
      merchantWalletConfig.solAddress = String(parsed.wallets.solAddress || '');
      merchantWalletConfig.defaultWebhookUrl = String(parsed.wallets.defaultWebhookUrl || '');
    }

    if (Array.isArray(parsed.invoices)) {
      usdtInvoices.length = 0;
      for (const inv of parsed.invoices.slice(0, 100)) {
        if (inv && typeof inv.id === 'string') {
          usdtInvoices.push(inv);
        }
      }
    }
  } catch (err) {
    console.warn('Unable to load persisted USDT gateway registry:', (err as any)?.message || err);
  }
}

let lastPersistUsageMs = 0;
function persistRegistry(force = true) {
  const now = Date.now();
  if (!force && now - lastPersistUsageMs < 3000) return;
  lastPersistUsageMs = now;

  try {
    // Only hashed keys (keyHash) and non-secret metadata are persisted; raw secrets are never written to disk.
    const payload: PersistedRegistryShape = {
      keys: gatewayKeys.slice(0, 100),
      wallets: merchantWalletConfig,
      invoices: usdtInvoices.slice(0, 100),
    };
    fs.writeFileSync(REGISTRY_FILE_PATH, JSON.stringify(payload, null, 2), { mode: 0o600 });
  } catch (err) {
    try {
      const payload: PersistedRegistryShape = {
        keys: gatewayKeys.slice(0, 100),
        wallets: merchantWalletConfig,
        invoices: usdtInvoices.slice(0, 100),
      };
      fs.writeFileSync(LEGACY_TMP_REGISTRY_PATH, JSON.stringify(payload, null, 2), { mode: 0o600 });
    } catch {
      console.warn('Unable to persist USDT gateway registry:', (err as any)?.message || err);
    }
  }
}

loadPersistedRegistry();

const ERC20_TRANSFER_TOPIC = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
const TRON_ADDR_REGEX = /^T[1-9A-HJ-NP-Za-km-z]{33}$/;
const EVM_ADDR_REGEX = /^0x[0-9a-fA-F]{40}$/;
const BTC_ADDR_REGEX = /^(?:bc1[ac-hj-np-z02-9]{25,87}|BC1[AC-HJ-NP-Z02-9]{25,87}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/;
const SOL_ADDR_REGEX = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const TX_HASH_REGEX = /^(0x)?[0-9a-fA-F]{64}$/;
const SOL_TX_REGEX = /^[1-9A-HJ-NP-Za-km-z]{64,96}$/;

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function timingSafeHexEqual(hexA: string, hexB: string): boolean {
  if (hexA.length !== hexB.length) return false;
  return crypto.timingSafeEqual(Buffer.from(hexA, 'hex'), Buffer.from(hexB, 'hex'));
}

function maskApiKey(raw: string): string {
  if (raw.length <= 14) return `${raw.slice(0, 4)}***${raw.slice(-2)}`;
  return `${raw.slice(0, 11)}••••${raw.slice(-4)}`;
}

export function getNetworkConfig(networkId: string): UsdtNetworkConfig | undefined {
  return USDT_NETWORKS.find((n) => n.id === networkId);
}

function formatTokenUnits(rawBigInt: bigint, decimals: number): number {
  const divisor = 10n ** BigInt(decimals);
  const whole = rawBigInt / divisor;
  const frac = rawBigInt % divisor;
  const precision = Math.min(decimals, 8);
  const fracStr = frac.toString().padStart(decimals, '0').slice(0, precision);
  const num = Number(`${whole.toString()}.${fracStr}`);
  const factor = 10 ** precision;
  return Math.round(num * factor) / factor;
}

function normalizeWalletInput(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  if (TRON_ADDR_REGEX.test(trimmed)) return trimmed;
  if (EVM_ADDR_REGEX.test(trimmed)) return trimmed;
  if (BTC_ADDR_REGEX.test(trimmed)) return trimmed;
  if (SOL_ADDR_REGEX.test(trimmed)) return trimmed;

  const btcMatch = trimmed.match(/\b(?:bc1[ac-hj-np-z02-9]{25,87}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})\b/);
  const evmMatch = trimmed.match(/\b0x[0-9a-fA-F]{40}\b/);
  const tronMatch = trimmed.match(/\bT[1-9A-HJ-NP-Za-km-z]{33}\b/);
  const solMatch = trimmed.match(/\b[1-9A-HJ-NP-Za-km-z]{32,44}\b/);

  if (btcMatch && !evmMatch && !tronMatch) return btcMatch[0];
  if (evmMatch && !tronMatch) return evmMatch[0];
  if (tronMatch && !evmMatch) return tronMatch[0];
  if (solMatch && (trimmed.includes('sol') || solMatch[0].length >= 36)) return solMatch[0];
  if (tronMatch && (trimmed.includes('tron') || trimmed.includes(':'))) return tronMatch[0];
  if (evmMatch && (trimmed.includes('scan') || trimmed.includes('http') || trimmed.includes(':'))) return evmMatch[0];
  if (solMatch) return solMatch[0];
  return trimmed;
}

function isValidAddressForNetwork(address: string, network: UsdtNetworkConfig): boolean {
  if (!address || typeof address !== 'string') return false;
  const trimmed = address.trim();
  if (network.family === 'tron') return TRON_ADDR_REGEX.test(trimmed);
  if (network.family === 'btc') return BTC_ADDR_REGEX.test(trimmed);
  if (network.family === 'sol') return SOL_ADDR_REGEX.test(trimmed);
  return EVM_ADDR_REGEX.test(trimmed);
}

// SSRF protection for merchant-supplied webhook callback URLs
export function validateSafePublicWebhookUrl(rawUrl: string): { valid: boolean; reason?: string; parsed?: URL } {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return { valid: false, reason: 'Empty URL' };
  }
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { valid: false, reason: 'Invalid URL format' };
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { valid: false, reason: 'Only http/https webhook URLs are allowed' };
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '[::1]' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.startsWith('169.254.') ||
    host.startsWith('10.') ||
    host.startsWith('192.168.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
  ) {
    return { valid: false, reason: 'Private, loopback, or metadata IP hosts are blocked' };
  }
  return { valid: true, parsed };
}

const TRON_BASE58_ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const TRON_PUBLIC_RPC_URLS = ['https://tron-rpc.publicnode.com/jsonrpc'];

function tronBase58ToEvmHex(addr: string): string {
  let num = 0n;
  for (const ch of addr.trim()) {
    const idx = TRON_BASE58_ALPHABET.indexOf(ch);
    if (idx < 0) throw new Error(`Invalid TRON Base58 character: ${ch}`);
    num = num * 58n + BigInt(idx);
  }
  const hex = num.toString(16).padStart(50, '0');
  return `0x${hex.slice(2, 42)}`;
}

function evmHexToTronBase58(evmHex: string): string {
  const clean = evmHex.toLowerCase().replace(/^0x/, '').slice(-40).padStart(40, '0');
  const payload = Buffer.from(`41${clean}`, 'hex');
  const h1 = crypto.createHash('sha256').update(payload).digest();
  const h2 = crypto.createHash('sha256').update(h1).digest();
  const full = Buffer.concat([payload, h2.subarray(0, 4)]);
  let num = BigInt(`0x${full.toString('hex')}`);
  let out = '';
  while (num > 0n) {
    out = TRON_BASE58_ALPHABET[Number(num % 58n)] + out;
    num /= 58n;
  }
  for (const b of full) {
    if (b === 0) out = `1${out}`;
    else break;
  }
  return out;
}

async function safeParseExternalJson(res: globalThis.Response, sourceLabel: string): Promise<any> {
  const text = await res.text();
  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error(`${sourceLabel} returned empty response (HTTP ${res.status})`);
  }
  if (trimmed.startsWith('<') || /^<!doctype/i.test(trimmed) || /^<html/i.test(trimmed)) {
    throw new Error(`${sourceLabel} returned HTML instead of JSON (HTTP ${res.status})`);
  }
  try {
    return JSON.parse(trimmed);
  } catch {
    throw new Error(`${sourceLabel} returned invalid JSON (HTTP ${res.status})`);
  }
}

async function evmRpcCall(rpcUrls: string[], method: string, params: any[]): Promise<any> {
  let lastError: any = null;
  for (const rpcUrl of rpcUrls) {
    try {
      const response = await fetch(rpcUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: Date.now(),
          method,
          params,
        }),
        signal: AbortSignal.timeout(7000),
      });
      if (!response.ok) {
        lastError = new Error(`RPC HTTP ${response.status}`);
        continue;
      }
      const json = await safeParseExternalJson(response, rpcUrl);
      if (json.error) {
        lastError = new Error(json.error.message || 'RPC returned error');
        continue;
      }
      return json.result;
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error('All blockchain RPC nodes timed out');
}

async function fetchRealUsdtBalance(network: UsdtNetworkConfig, address: string): Promise<{
  usdtBalance: number;
  nativeBalance: number;
  nativeSymbol: string;
  source: string;
}> {
  const trimmed = address.trim();
  if (network.family === 'sol') {
    const [balRes, tokRes] = await Promise.all([
      evmRpcCall(network.rpcUrls, 'getBalance', [trimmed]),
      evmRpcCall(network.rpcUrls, 'getTokenAccountsByOwner', [
        trimmed,
        { mint: network.contractAddress },
        { encoding: 'jsonParsed' },
      ]).catch(() => ({ value: [] })),
    ]);

    let tokenRaw = 0n;
    const accounts = Array.isArray(tokRes?.value) ? tokRes.value : [];
    for (const acc of accounts) {
      const amtStr = acc?.account?.data?.parsed?.info?.tokenAmount?.amount;
      if (amtStr) {
        tokenRaw += BigInt(String(amtStr));
      }
    }

    // Fallback in case the user supplied an Associated Token Account (ATA) directly
    if (accounts.length === 0) {
      try {
        const acctInfo = await evmRpcCall(network.rpcUrls, 'getAccountInfo', [
          trimmed,
          { encoding: 'jsonParsed' },
        ]);
        const parsedInfo = acctInfo?.value?.data?.parsed?.info;
        if (parsedInfo?.mint === network.contractAddress && parsedInfo?.tokenAmount?.amount) {
          tokenRaw += BigInt(String(parsedInfo.tokenAmount.amount));
        }
      } catch {
        // ignore fallback lookup error
      }
    }

    const lamports = BigInt(String(balRes?.value ?? 0));
    return {
      usdtBalance: formatTokenUnits(tokenRaw, network.decimals),
      nativeBalance: formatTokenUnits(lamports, 9),
      nativeSymbol: network.nativeSymbol,
      source: 'solana_mainnet_rpc',
    };
  }

  if (network.family === 'btc') {
    for (const apiBase of network.rpcUrls) {
      try {
        const res = await fetch(`${apiBase}/address/${encodeURIComponent(trimmed)}`, {
          signal: AbortSignal.timeout(7000),
        });
        if (!res.ok) continue;
        const data = await safeParseExternalJson(res, apiBase);
        const confirmedSats =
          BigInt(String(data?.chain_stats?.funded_txo_sum || 0)) -
          BigInt(String(data?.chain_stats?.spent_txo_sum || 0));
        const mempoolSats =
          BigInt(String(data?.mempool_stats?.funded_txo_sum || 0)) -
          BigInt(String(data?.mempool_stats?.spent_txo_sum || 0));
        const confirmedBtc = formatTokenUnits(confirmedSats > 0n ? confirmedSats : 0n, 8);
        const pendingBtc = formatTokenUnits(mempoolSats > 0n ? mempoolSats : 0n, 8);
        return {
          usdtBalance: confirmedBtc,
          nativeBalance: pendingBtc > 0 ? pendingBtc : confirmedBtc,
          nativeSymbol: pendingBtc > 0 ? 'BTC (Pending)' : 'BTC',
          source: apiBase.includes('mempool') ? 'mempool_space_api' : 'blockstream_api',
        };
      } catch {
        // try next BTC explorer
      }
    }
    throw new Error('Failed to fetch Bitcoin (BTC) balance from mempool.space / blockstream.info.');
  }

  if (network.family === 'tron') {
    // 1. Try TronGrid Account API first
    try {
      const tgRes = await fetch(`https://api.trongrid.io/v1/accounts/${encodeURIComponent(trimmed)}`, {
        signal: AbortSignal.timeout(6000),
      });
      if (tgRes.ok) {
        const tgJson = await safeParseExternalJson(tgRes, 'TronGrid');
        const acct = Array.isArray(tgJson.data) && tgJson.data[0] ? tgJson.data[0] : {};
        const trxSun = BigInt(String(acct.balance || 0));
        let usdtRaw = 0n;
        if (Array.isArray(acct.trc20)) {
          for (const entry of acct.trc20) {
            if (entry && entry[network.contractAddress] !== undefined) {
              usdtRaw = BigInt(String(entry[network.contractAddress]));
              break;
            }
          }
        }
        return {
          usdtBalance: formatTokenUnits(usdtRaw, network.decimals),
          nativeBalance: formatTokenUnits(trxSun, 6),
          nativeSymbol: network.nativeSymbol,
          source: 'trongrid_api',
        };
      }
    } catch {
      // Fallback to Tron JSON-RPC / TronScan below
    }

    // 2. Try TRON PublicNode JSON-RPC (no API key, no 429)
    try {
      const walletHex = tronBase58ToEvmHex(trimmed);
      const contractHex = tronBase58ToEvmHex(network.contractAddress);
      const paddedAddr = walletHex.slice(2).padStart(64, '0');
      const [tokenHex, nativeHex] = await Promise.all([
        evmRpcCall(TRON_PUBLIC_RPC_URLS, 'eth_call', [{ to: contractHex, data: `0x70a08231${paddedAddr}` }, 'latest']),
        evmRpcCall(TRON_PUBLIC_RPC_URLS, 'eth_getBalance', [walletHex, 'latest']),
      ]);
      const tokenRaw = tokenHex && tokenHex !== '0x' ? BigInt(tokenHex) : 0n;
      const trxSun = nativeHex && nativeHex !== '0x' ? BigInt(nativeHex) : 0n;
      return {
        usdtBalance: formatTokenUnits(tokenRaw, network.decimals),
        nativeBalance: formatTokenUnits(trxSun, 6),
        nativeSymbol: network.nativeSymbol,
        source: 'tron_json_rpc',
      };
    } catch {
      // Fallback to TronScan Account V2 below
    }

    // 3. TronScan Account V2 fallback
    const res = await fetch(`https://apilist.tronscanapi.com/api/accountv2?address=${encodeURIComponent(trimmed)}`, {
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) {
      throw new Error(`TRON nodes unavailable (HTTP ${res.status})`);
    }
    const data = await safeParseExternalJson(res, 'TronScan');
    const trxSun = BigInt(String(data.balance || 0));
    const nativeBalance = formatTokenUnits(trxSun, 6);
    let usdtBalance = 0;
    const trc20List = Array.isArray(data.trc20token_balances) ? data.trc20token_balances : [];
    const usdtToken = trc20List.find((t: any) => t.tokenId === network.contractAddress);
    if (usdtToken && usdtToken.balance) {
      usdtBalance = formatTokenUnits(BigInt(String(usdtToken.balance)), network.decimals);
    }
    return {
      usdtBalance,
      nativeBalance,
      nativeSymbol: network.nativeSymbol,
      source: 'tronscan_api',
    };
  }

  // EVM balanceOf(address) + eth_getBalance (JSON-RPC primary, Etherscan V2 API fallback)
  try {
    const paddedAddr = trimmed.toLowerCase().replace(/^0x/, '').padStart(64, '0');
    const callData = `0x70a08231${paddedAddr}`;
    const [tokenHex, nativeHex] = await Promise.all([
      evmRpcCall(network.rpcUrls, 'eth_call', [{ to: network.contractAddress, data: callData }, 'latest']),
      evmRpcCall(network.rpcUrls, 'eth_getBalance', [trimmed, 'latest']),
    ]);

    const tokenRaw = tokenHex && tokenHex !== '0x' ? BigInt(tokenHex) : 0n;
    const nativeRaw = nativeHex && nativeHex !== '0x' ? BigInt(nativeHex) : 0n;

    return {
      usdtBalance: formatTokenUnits(tokenRaw, network.decimals),
      nativeBalance: formatTokenUnits(nativeRaw, 18),
      nativeSymbol: network.nativeSymbol,
      source: 'evm_json_rpc',
    };
  } catch (rpcErr) {
    const etherscanKey = process.env.ETHERSCAN_API_KEY?.trim();
    if (!etherscanKey || !network.chainId) {
      throw rpcErr;
    }

    const [tokenRes, nativeRes] = await Promise.all([
      fetch(
        `https://api.etherscan.io/v2/api?chainid=${network.chainId}&module=account&action=tokenbalance&contractaddress=${encodeURIComponent(network.contractAddress)}&address=${encodeURIComponent(trimmed)}&tag=latest&apikey=${encodeURIComponent(etherscanKey)}`,
        { signal: AbortSignal.timeout(8000) }
      ),
      fetch(
        `https://api.etherscan.io/v2/api?chainid=${network.chainId}&module=account&action=balance&address=${encodeURIComponent(trimmed)}&tag=latest&apikey=${encodeURIComponent(etherscanKey)}`,
        { signal: AbortSignal.timeout(8000) }
      ),
    ]);

    if (!tokenRes.ok || !nativeRes.ok) {
      throw rpcErr;
    }
    const [tokenJson, nativeJson] = await Promise.all([
      safeParseExternalJson(tokenRes, 'Etherscan Token Balance'),
      safeParseExternalJson(nativeRes, 'Etherscan Native Balance'),
    ]);
    if (String(nativeJson?.status) !== '1' || String(tokenJson?.status) !== '1') {
      throw rpcErr;
    }

    const tokenRaw = BigInt(String(tokenJson.result || '0'));
    const nativeRaw = BigInt(String(nativeJson.result || '0'));

    return {
      usdtBalance: formatTokenUnits(tokenRaw, network.decimals),
      nativeBalance: formatTokenUnits(nativeRaw, 18),
      nativeSymbol: network.nativeSymbol,
      source: 'etherscan_v2_api',
    };
  }
}

export interface UsdtTransferItem {
  txHash: string;
  fromAddress: string;
  toAddress: string;
  amountUsdt: number;
  direction: 'in' | 'out';
  blockNumber?: number;
  timestampIso?: string;
  explorerUrl: string;
}

const BLOCKSCOUT_API_BY_NETWORK: Record<string, string> = {
  'eth-erc20': 'https://eth.blockscout.com/api/v2',
  'polygon-pos': 'https://polygon.blockscout.com/api/v2',
  'arbitrum-one': 'https://arbitrum.blockscout.com/api/v2',
  'eth-sepolia': 'https://eth-sepolia.blockscout.com/api/v2',
};

async function fetchRecentUsdtTransfers(
  network: UsdtNetworkConfig,
  address: string
): Promise<{ transfers: UsdtTransferItem[]; source: string }> {
  const trimmed = address.trim();

  if (network.family === 'sol') {
    try {
      const tokRes = await evmRpcCall(network.rpcUrls, 'getTokenAccountsByOwner', [
        trimmed,
        { mint: network.contractAddress },
        { encoding: 'jsonParsed' },
      ]).catch(() => ({ value: [] }));
      const tokenPubkeys = (Array.isArray(tokRes?.value) ? tokRes.value : [])
        .map((a: any) => String(a?.pubkey || ''))
        .filter(Boolean);
      const queryAddr = tokenPubkeys[0] || trimmed;

      const sigs = await evmRpcCall(network.rpcUrls, 'getSignaturesForAddress', [
        queryAddr,
        { limit: 8 },
      ]);
      const validSigs = (Array.isArray(sigs) ? sigs : []).filter((s: any) => !s?.err && s?.signature).slice(0, 6);
      const txs = await Promise.all(
        validSigs.map((s: any) =>
          evmRpcCall(network.rpcUrls, 'getTransaction', [
            s.signature,
            { encoding: 'jsonParsed', maxSupportedTransactionVersion: 0, commitment: 'confirmed' },
          ]).catch(() => null)
        )
      );

      const transfers: UsdtTransferItem[] = [];
      for (let i = 0; i < validSigs.length; i++) {
        const tx = txs[i];
        const sig = String(validSigs[i].signature);
        if (!tx || tx.meta?.err) continue;
        const accountKeys: string[] = (tx.transaction?.message?.accountKeys || []).map((k: any) =>
          typeof k === 'string' ? k : String(k?.pubkey || '')
        );
        const preList = (tx.meta?.preTokenBalances || []).filter((b: any) => b?.mint === network.contractAddress);
        const postList = (tx.meta?.postTokenBalances || []).filter((b: any) => b?.mint === network.contractAddress);

        const deltaByOwner = new Map<string, { delta: bigint; accountKey: string }>();
        for (const p of preList) {
          const owner = String(p?.owner || '');
          const ak = accountKeys[p.accountIndex] || '';
          const key = owner || ak;
          if (!key) continue;
          const prev = deltaByOwner.get(key) || { delta: 0n, accountKey: ak };
          prev.delta -= BigInt(String(p?.uiTokenAmount?.amount || 0));
          deltaByOwner.set(key, prev);
        }
        for (const p of postList) {
          const owner = String(p?.owner || '');
          const ak = accountKeys[p.accountIndex] || '';
          const key = owner || ak;
          if (!key) continue;
          const prev = deltaByOwner.get(key) || { delta: 0n, accountKey: ak };
          prev.delta += BigInt(String(p?.uiTokenAmount?.amount || 0));
          deltaByOwner.set(key, prev);
        }

        let targetDelta = 0n;
        let sender = '';
        let receiver = '';
        for (const [owner, info] of deltaByOwner.entries()) {
          if (info.delta < 0n && !sender) sender = owner;
          if (info.delta > 0n && !receiver) receiver = owner;
          // Strictly case-sensitive match for SOL addresses
          if (owner === trimmed || info.accountKey === trimmed) {
            targetDelta += info.delta;
          }
        }

        if (targetDelta === 0n && deltaByOwner.size === 0) continue;
        const rawAmt = targetDelta !== 0n ? (targetDelta > 0n ? targetDelta : -targetDelta) : 0n;
        if (rawAmt === 0n) continue;
        transfers.push({
          txHash: sig,
          fromAddress: sender,
          toAddress: targetDelta > 0n ? trimmed : receiver,
          amountUsdt: formatTokenUnits(rawAmt, network.decimals),
          direction: targetDelta >= 0n ? 'in' : 'out',
          blockNumber: tx.slot ? Number(tx.slot) : undefined,
          timestampIso: tx.blockTime ? new Date(Number(tx.blockTime) * 1000).toISOString() : undefined,
          explorerUrl: `${network.explorerTxBase}${sig}`,
        });
      }

      return { transfers, source: 'solana_mainnet_rpc' };
    } catch {
      return { transfers: [], source: 'solana_rpc_unavailable' };
    }
  }

  if (network.family === 'btc') {
    for (const apiBase of network.rpcUrls) {
      try {
        const res = await fetch(`${apiBase}/address/${encodeURIComponent(trimmed)}/txs`, {
          signal: AbortSignal.timeout(8000),
        });
        if (!res.ok) continue;
        const rows = await safeParseExternalJson(res, apiBase);
        if (!Array.isArray(rows)) continue;
        const targetLower = trimmed.toLowerCase();
        const transfers: UsdtTransferItem[] = rows.slice(0, 10).map((tx: any) => {
          const vouts = Array.isArray(tx.vout) ? tx.vout : [];
          const vins = Array.isArray(tx.vin) ? tx.vin : [];
          let receivedSats = 0n;
          let sentSats = 0n;
          for (const out of vouts) {
            if (String(out?.scriptpubkey_address || '').toLowerCase() === targetLower) {
              receivedSats += BigInt(String(out?.value || 0));
            }
          }
          for (const inp of vins) {
            if (String(inp?.prevout?.scriptpubkey_address || '').toLowerCase() === targetLower) {
              sentSats += BigInt(String(inp?.prevout?.value || 0));
            }
          }
          const isIncoming = receivedSats >= sentSats;
          const netSats = isIncoming ? receivedSats : sentSats - receivedSats;
          const fromAddress = String(vins[0]?.prevout?.scriptpubkey_address || '');
          const firstNonSelfOut = vouts.find(
            (o: any) => String(o?.scriptpubkey_address || '').toLowerCase() !== targetLower
          );
          const toAddress = isIncoming
            ? trimmed
            : String(firstNonSelfOut?.scriptpubkey_address || vouts[0]?.scriptpubkey_address || '');
          const txHash = String(tx.txid || '');
          return {
            txHash,
            fromAddress,
            toAddress,
            amountUsdt: formatTokenUnits(netSats > 0n ? netSats : 0n, 8),
            direction: isIncoming ? 'in' : 'out',
            blockNumber: tx.status?.block_height ? Number(tx.status.block_height) : undefined,
            timestampIso: tx.status?.block_time ? new Date(Number(tx.status.block_time) * 1000).toISOString() : undefined,
            explorerUrl: `${network.explorerTxBase}${txHash}`,
          };
        });
        return {
          transfers,
          source: apiBase.includes('mempool') ? 'mempool_space_api' : 'blockstream_api',
        };
      } catch {
        // try next BTC explorer
      }
    }
    return { transfers: [], source: 'btc_unavailable' };
  }

  if (network.family === 'tron') {
    try {
      const res = await fetch(
        `https://api.trongrid.io/v1/accounts/${encodeURIComponent(trimmed)}/transactions/trc20?limit=10&contract_address=${encodeURIComponent(network.contractAddress)}`,
        { signal: AbortSignal.timeout(7000) }
      );
      if (res.ok) {
        const json = await safeParseExternalJson(res, 'TronGrid TRC20');
        const rows = Array.isArray(json.data) ? json.data : [];
        const transfers: UsdtTransferItem[] = rows.map((row: any) => {
          const decimals = Number(row.token_info?.decimals ?? network.decimals);
          const amountUsdt = formatTokenUnits(BigInt(String(row.value || '0')), decimals);
          const fromAddress = String(row.from || '');
          const toAddress = String(row.to || '');
          const txHash = String(row.transaction_id || '');
          return {
            txHash,
            fromAddress,
            toAddress,
            amountUsdt,
            direction: toAddress === trimmed ? 'in' : 'out',
            timestampIso: row.block_timestamp ? new Date(Number(row.block_timestamp)).toISOString() : undefined,
            explorerUrl: `${network.explorerTxBase}${txHash}`,
          };
        });
        return { transfers, source: 'trongrid_trc20' };
      }
    } catch {
      // fallback below
    }

    try {
      const tsRes = await fetch(
        `https://apilist.tronscanapi.com/api/token_trc20/transfers?limit=10&relatedAddress=${encodeURIComponent(trimmed)}&contract_address=${encodeURIComponent(network.contractAddress)}`,
        { signal: AbortSignal.timeout(7000) }
      );
      if (tsRes.ok) {
        const tsJson = await safeParseExternalJson(tsRes, 'TronScan TRC20');
        const rows = Array.isArray(tsJson.token_transfers) ? tsJson.token_transfers : [];
        const transfers: UsdtTransferItem[] = rows.map((row: any) => {
          const decimals = Number(row.tokenInfo?.tokenDecimal ?? network.decimals);
          const amountUsdt = formatTokenUnits(BigInt(String(row.quant || '0')), decimals);
          const fromAddress = String(row.from_address || '');
          const toAddress = String(row.to_address || '');
          const txHash = String(row.transaction_id || '');
          return {
            txHash,
            fromAddress,
            toAddress,
            amountUsdt,
            direction: toAddress === trimmed ? 'in' : 'out',
            blockNumber: row.block ? Number(row.block) : undefined,
            timestampIso: row.block_ts ? new Date(Number(row.block_ts)).toISOString() : undefined,
            explorerUrl: `${network.explorerTxBase}${txHash}`,
          };
        });
        return { transfers, source: 'tronscan_trc20' };
      }
    } catch {
      // Fallback to TRON JSON-RPC logs below
    }

    try {
      const latestHex = await evmRpcCall(TRON_PUBLIC_RPC_URLS, 'eth_blockNumber', []);
      const latestBlock = parseInt(String(latestHex || '0x0'), 16);
      const fromBlock = Math.max(0, latestBlock - 1500);
      const walletHex = tronBase58ToEvmHex(trimmed);
      const contractHex = tronBase58ToEvmHex(network.contractAddress);
      const paddedAddr = `0x${walletHex.slice(2).padStart(64, '0')}`;
      const [inLogs, outLogs] = await Promise.all([
        evmRpcCall(TRON_PUBLIC_RPC_URLS, 'eth_getLogs', [{
          address: contractHex,
          fromBlock: `0x${fromBlock.toString(16)}`,
          toBlock: 'latest',
          topics: [ERC20_TRANSFER_TOPIC, null, paddedAddr],
        }]).catch(() => []),
        evmRpcCall(TRON_PUBLIC_RPC_URLS, 'eth_getLogs', [{
          address: contractHex,
          fromBlock: `0x${fromBlock.toString(16)}`,
          toBlock: 'latest',
          topics: [ERC20_TRANSFER_TOPIC, paddedAddr],
        }]).catch(() => []),
      ]);
      const merged = [...(Array.isArray(inLogs) ? inLogs : []), ...(Array.isArray(outLogs) ? outLogs : [])];
      const transfers: UsdtTransferItem[] = merged.slice(0, 10).map((log: any) => {
        const fromAddress = evmHexToTronBase58(`0x${String(log.topics?.[1] || '').slice(-40)}`);
        const toAddress = evmHexToTronBase58(`0x${String(log.topics?.[2] || '').slice(-40)}`);
        const rawValue = log.data && log.data !== '0x' ? BigInt(log.data) : 0n;
        const txHash = String(log.transactionHash || '').replace(/^0x/i, '');
        return {
          txHash,
          fromAddress,
          toAddress,
          amountUsdt: formatTokenUnits(rawValue, network.decimals),
          direction: toAddress === trimmed ? 'in' : 'out',
          blockNumber: log.blockNumber ? parseInt(log.blockNumber, 16) : undefined,
          explorerUrl: `${network.explorerTxBase}${txHash}`,
        };
      });
      return { transfers, source: 'tron_json_rpc_logs' };
    } catch {
      return { transfers: [], source: 'tron_unavailable' };
    }
  }

  // 1. EVM: Etherscan V2 Unified API when ETHERSCAN_API_KEY is configured in environment
  const etherscanKey = process.env.ETHERSCAN_API_KEY?.trim();
  if (etherscanKey && network.chainId) {
    try {
      const url = `https://api.etherscan.io/v2/api?chainid=${network.chainId}&module=account&action=tokentx&contractaddress=${encodeURIComponent(network.contractAddress)}&address=${encodeURIComponent(trimmed)}&page=1&offset=10&sort=desc&apikey=${encodeURIComponent(etherscanKey)}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (res.ok) {
        const json = await safeParseExternalJson(res, 'Etherscan V2 tokentx');
        if (Array.isArray(json.result)) {
          const lowerTarget = trimmed.toLowerCase();
          const transfers: UsdtTransferItem[] = json.result.map((row: any) => {
            const decimals = Number(row.tokenDecimal ?? network.decimals);
            const amountUsdt = formatTokenUnits(BigInt(String(row.value || '0')), decimals);
            const fromAddress = String(row.from || '');
            const toAddress = String(row.to || '');
            const txHash = String(row.hash || '');
            return {
              txHash,
              fromAddress,
              toAddress,
              amountUsdt,
              direction: toAddress.toLowerCase() === lowerTarget ? 'in' : 'out',
              blockNumber: row.blockNumber ? Number(row.blockNumber) : undefined,
              timestampIso: row.timeStamp ? new Date(Number(row.timeStamp) * 1000).toISOString() : undefined,
              explorerUrl: `${network.explorerTxBase}${txHash}`,
            };
          });
          return { transfers, source: 'etherscan_v2_api' };
        }
      }
    } catch {
      // Fallback to Blockscout / RPC logs below
    }
  }

  // 2. Blockscout v2 API fallback (no API key required)
  const blockscoutBase = BLOCKSCOUT_API_BY_NETWORK[network.id];
  if (blockscoutBase) {
    try {
      const res = await fetch(
        `${blockscoutBase}/addresses/${encodeURIComponent(trimmed)}/token-transfers?type=ERC-20&token=${encodeURIComponent(network.contractAddress)}`,
        { signal: AbortSignal.timeout(8000) }
      );
      if (res.ok) {
        const json = await safeParseExternalJson(res, 'Blockscout');
        const items = Array.isArray(json.items) ? json.items : [];
        const lowerTarget = trimmed.toLowerCase();
        const lowerContract = network.contractAddress.toLowerCase();
        const transfers: UsdtTransferItem[] = items
          .filter((item: any) => !item.token?.address || String(item.token.address).toLowerCase() === lowerContract)
          .slice(0, 10)
          .map((item: any) => {
            const decimals = Number(item.token?.decimals ?? item.total?.decimals ?? network.decimals);
            const rawVal = BigInt(String(item.total?.value || '0'));
            const fromAddress = String(item.from?.hash || '');
            const toAddress = String(item.to?.hash || '');
            const txHash = String(item.tx_hash || item.transaction_hash || '');
            return {
              txHash,
              fromAddress,
              toAddress,
              amountUsdt: formatTokenUnits(rawVal, decimals),
              direction: toAddress.toLowerCase() === lowerTarget ? 'in' : 'out',
              blockNumber: item.block_number ? Number(item.block_number) : undefined,
              timestampIso: item.timestamp || undefined,
              explorerUrl: `${network.explorerTxBase}${txHash}`,
            };
          });
        return { transfers, source: 'blockscout_api' };
      }
    } catch {
      // Fallback to recent RPC logs below
    }
  }

  // 3. Public JSON-RPC recent block eth_getLogs fallback
  try {
    const latestHex = await evmRpcCall(network.rpcUrls, 'eth_blockNumber', []);
    const latestBlock = parseInt(String(latestHex || '0x0'), 16);
    const fromBlock = Math.max(0, latestBlock - 1500);
    const paddedAddr = `0x${trimmed.toLowerCase().replace(/^0x/, '').padStart(64, '0')}`;
    const [incomingLogs, outgoingLogs] = await Promise.all([
      evmRpcCall(network.rpcUrls, 'eth_getLogs', [{
        address: network.contractAddress,
        fromBlock: `0x${fromBlock.toString(16)}`,
        toBlock: 'latest',
        topics: [ERC20_TRANSFER_TOPIC, null, paddedAddr],
      }]).catch(() => []),
      evmRpcCall(network.rpcUrls, 'eth_getLogs', [{
        address: network.contractAddress,
        fromBlock: `0x${fromBlock.toString(16)}`,
        toBlock: 'latest',
        topics: [ERC20_TRANSFER_TOPIC, paddedAddr],
      }]).catch(() => []),
    ]);

    const merged = [...(Array.isArray(incomingLogs) ? incomingLogs : []), ...(Array.isArray(outgoingLogs) ? outgoingLogs : [])];
    const lowerTarget = trimmed.toLowerCase();
    const transfers: UsdtTransferItem[] = merged.slice(0, 10).map((log: any) => {
      const fromAddress = `0x${String(log.topics?.[1] || '').slice(-40)}`;
      const toAddress = `0x${String(log.topics?.[2] || '').slice(-40)}`;
      const rawValue = log.data && log.data !== '0x' ? BigInt(log.data) : 0n;
      const txHash = String(log.transactionHash || '');
      return {
        txHash,
        fromAddress,
        toAddress,
        amountUsdt: formatTokenUnits(rawValue, network.decimals),
        direction: toAddress.toLowerCase() === lowerTarget ? 'in' : 'out',
        blockNumber: log.blockNumber ? parseInt(log.blockNumber, 16) : undefined,
        explorerUrl: `${network.explorerTxBase}${txHash}`,
      };
    });
    return { transfers, source: 'evm_rpc_logs_recent' };
  } catch {
    return { transfers: [], source: 'evm_rpc_unavailable' };
  }
}

export async function verifyOnChainUsdtTransaction(params: {
  network: UsdtNetworkConfig;
  txHash: string;
  expectedRecipient?: string;
  minAmountUsdt?: number;
}): Promise<UsdtTxVerificationResult> {
  const { network, expectedRecipient, minAmountUsdt } = params;
  const cleanHash = params.txHash.trim();
  const explorerUrl = `${network.explorerTxBase}${cleanHash}`;

  if (network.family === 'sol') {
    const minDeposit = network.minDepositAmount ?? 100;
    const minConfirmations = network.minConfirmations ?? 1;
    try {
      const [tx, currentSlot] = await Promise.all([
        evmRpcCall(network.rpcUrls, 'getTransaction', [
          cleanHash,
          { encoding: 'jsonParsed', maxSupportedTransactionVersion: 0, commitment: 'confirmed' },
        ]),
        evmRpcCall(network.rpcUrls, 'getSlot', [{ commitment: 'confirmed' }]).catch(() => 0),
      ]);

      if (!tx) {
        return {
          verified: false,
          status: 'not_found',
          network: network.id,
          networkName: network.name,
          tokenSymbol: 'BC',
          txHash: cleanHash,
          minConfirmations,
          explorerUrl,
          message: 'Solana transaction signature not found or not confirmed yet.',
        };
      }

      if (tx.meta?.err) {
        return {
          verified: false,
          status: 'failed_on_chain',
          network: network.id,
          networkName: network.name,
          tokenSymbol: 'BC',
          txHash: cleanHash,
          blockNumber: tx.slot ? Number(tx.slot) : undefined,
          explorerUrl,
          message: 'Solana transaction failed on-chain.',
        };
      }

      const accountKeys: string[] = (tx.transaction?.message?.accountKeys || []).map((k: any) =>
        typeof k === 'string' ? k : String(k?.pubkey || '')
      );
      const preList = (tx.meta?.preTokenBalances || []).filter((b: any) => b?.mint === network.contractAddress);
      const postList = (tx.meta?.postTokenBalances || []).filter((b: any) => b?.mint === network.contractAddress);

      const deltaByIndex = new Map<number, { owner: string; accountKey: string; delta: bigint }>();
      for (const p of preList) {
        const idx = Number(p.accountIndex);
        const owner = String(p?.owner || '');
        const ak = accountKeys[idx] || '';
        const prev = deltaByIndex.get(idx) || { owner, accountKey: ak, delta: 0n };
        prev.delta -= BigInt(String(p?.uiTokenAmount?.amount || 0));
        deltaByIndex.set(idx, prev);
      }
      for (const p of postList) {
        const idx = Number(p.accountIndex);
        const owner = String(p?.owner || '');
        const ak = accountKeys[idx] || '';
        const prev = deltaByIndex.get(idx) || { owner, accountKey: ak, delta: 0n };
        prev.delta += BigInt(String(p?.uiTokenAmount?.amount || 0));
        deltaByIndex.set(idx, prev);
      }

      const positiveTransfers = Array.from(deltaByIndex.values()).filter((d) => d.delta > 0n);
      const negativeTransfers = Array.from(deltaByIndex.values()).filter((d) => d.delta < 0n);

      if (positiveTransfers.length === 0) {
        return {
          verified: false,
          status: 'not_usdt_transfer',
          network: network.id,
          networkName: network.name,
          tokenSymbol: 'BC',
          txHash: cleanHash,
          blockNumber: tx.slot ? Number(tx.slot) : undefined,
          explorerUrl,
          message: `Transaction confirmed on Solana, but contains no BC (${network.contractAddress}) SPL token transfer.`,
        };
      }

      const slot = tx.slot ? Number(tx.slot) : undefined;
      const confirmations = slot && Number(currentSlot) > 0 ? Math.max(1, Number(currentSlot) - slot + 1) : 1;
      const timestampIso = tx.blockTime ? new Date(Number(tx.blockTime) * 1000).toISOString() : undefined;
      const fromAddr = negativeTransfers[0]?.owner || negativeTransfers[0]?.accountKey || '';

      let chosen = positiveTransfers[0];
      if (expectedRecipient) {
        const trimmedTarget = expectedRecipient.trim();
        // SOL addresses are strictly case-sensitive!
        const exact = positiveTransfers.find(
          (t) => t.owner === trimmedTarget || t.accountKey === trimmedTarget
        );
        if (!exact) {
          return {
            verified: false,
            status: 'recipient_mismatch',
            network: network.id,
            networkName: network.name,
            tokenSymbol: 'BC',
            txHash: cleanHash,
            fromAddress: fromAddr,
            toAddress: chosen.owner || chosen.accountKey,
            amountUsdt: formatTokenUnits(chosen.delta, network.decimals),
            contractAddress: network.contractAddress,
            blockNumber: slot,
            confirmations,
            minConfirmations,
            timestampIso,
            explorerUrl,
            message: `Recipient mismatch (SOL addresses are case-sensitive): sent to ${chosen.owner || chosen.accountKey}, expected ${trimmedTarget}.`,
          };
        }
        chosen = exact;
      }

      const toAddr = chosen.owner || chosen.accountKey;
      const amountBc = formatTokenUnits(chosen.delta, network.decimals);
      const requiredMinimum = typeof minAmountUsdt === 'number' && minAmountUsdt > 0
        ? Math.max(minDeposit, minAmountUsdt)
        : minDeposit;

      if (amountBc + 1e-9 < requiredMinimum) {
        return {
          verified: false,
          status: 'underpaid',
          network: network.id,
          networkName: network.name,
          tokenSymbol: 'BC',
          txHash: cleanHash,
          fromAddress: fromAddr,
          toAddress: toAddr,
          amountUsdt: amountBc,
          contractAddress: network.contractAddress,
          blockNumber: slot,
          confirmations,
          minConfirmations,
          timestampIso,
          explorerUrl,
          message:
            amountBc < minDeposit
              ? `Deposit below minimum: ${amountBc} BC. Transfers below ${minDeposit} BC will not be credited.`
              : `Underpaid: received ${amountBc} BC, expected at least ${requiredMinimum} BC.`,
        };
      }

      return {
        verified: true,
        status: 'confirmed',
        network: network.id,
        networkName: network.name,
        tokenSymbol: 'BC',
        txHash: cleanHash,
        fromAddress: fromAddr,
        toAddress: toAddr,
        amountUsdt: amountBc,
        contractAddress: network.contractAddress,
        blockNumber: slot,
        confirmations,
        minConfirmations,
        timestampIso,
        explorerUrl,
        message: `Verified ${amountBc} BC deposit on Solana (${confirmations} slot confirmations).`,
      };
    } catch (err: any) {
      return {
        verified: false,
        status: 'rpc_error',
        network: network.id,
        networkName: network.name,
        tokenSymbol: 'BC',
        txHash: cleanHash,
        explorerUrl,
        message: err?.message || 'Unable to query Solana Mainnet RPC node.',
      };
    }
  }

  if (network.family === 'btc') {
    const bareHash = cleanHash.replace(/^0x/i, '').toLowerCase();
    const btcExplorerUrl = `${network.explorerTxBase}${bareHash}`;
    const minConfirmations = network.minConfirmations ?? 2;
    const minDeposit = network.minDepositAmount ?? 0.00001;

    for (const apiBase of network.rpcUrls) {
      try {
        const [txRes, tipRes] = await Promise.all([
          fetch(`${apiBase}/tx/${encodeURIComponent(bareHash)}`, { signal: AbortSignal.timeout(8000) }),
          fetch(`${apiBase}/blocks/tip/height`, { signal: AbortSignal.timeout(5000) }).catch(() => null),
        ]);

        if (txRes.status === 404) {
          return {
            verified: false,
            status: 'not_found',
            network: network.id,
            networkName: network.name,
            tokenSymbol: 'BTC',
            txHash: bareHash,
            minConfirmations,
            explorerUrl: btcExplorerUrl,
            message: 'Bitcoin transaction ID not found on network yet.',
          };
        }
        if (!txRes.ok) continue;

        const tx = await safeParseExternalJson(txRes, apiBase);
        const tipHeight = tipRes && tipRes.ok ? Number(await tipRes.text()) : 0;
        const blockHeight = tx?.status?.block_height ? Number(tx.status.block_height) : undefined;
        const confirmations =
          tx?.status?.confirmed && blockHeight && tipHeight > 0
            ? Math.max(1, tipHeight - blockHeight + 1)
            : tx?.status?.confirmed
            ? 1
            : 0;
        const timestampIso = tx?.status?.block_time
          ? new Date(Number(tx.status.block_time) * 1000).toISOString()
          : undefined;

        const vins = Array.isArray(tx?.vin) ? tx.vin : [];
        const vouts = Array.isArray(tx?.vout) ? tx.vout : [];
        const fromAddr = String(vins[0]?.prevout?.scriptpubkey_address || '').trim();

        let toAddr = '';
        let amountSats = 0n;

        if (expectedRecipient) {
          const targetLower = expectedRecipient.trim().toLowerCase();
          for (const out of vouts) {
            if (String(out?.scriptpubkey_address || '').trim().toLowerCase() === targetLower) {
              toAddr = String(out.scriptpubkey_address).trim();
              amountSats += BigInt(String(out?.value || 0));
            }
          }
          if (amountSats === 0n) {
            const fallbackOut = vouts.find((o: any) => Boolean(o?.scriptpubkey_address));
            return {
              verified: false,
              status: 'recipient_mismatch',
              network: network.id,
              networkName: network.name,
              tokenSymbol: 'BTC',
              txHash: bareHash,
              fromAddress: fromAddr,
              toAddress: String(fallbackOut?.scriptpubkey_address || ''),
              amountUsdt: formatTokenUnits(BigInt(String(fallbackOut?.value || 0)), 8),
              contractAddress: network.contractAddress,
              blockNumber: blockHeight,
              confirmations,
              minConfirmations,
              timestampIso,
              explorerUrl: btcExplorerUrl,
              message: `Recipient mismatch: no BTC output found for ${expectedRecipient.trim()}.`,
            };
          }
        } else {
          const firstValidOut = vouts.find((o: any) => Boolean(o?.scriptpubkey_address));
          toAddr = String(firstValidOut?.scriptpubkey_address || '').trim();
          amountSats = BigInt(String(firstValidOut?.value || 0));
        }

        const amountBtc = formatTokenUnits(amountSats, 8);
        const requiredMinimum = typeof minAmountUsdt === 'number' && minAmountUsdt > 0
          ? Math.max(minDeposit, minAmountUsdt)
          : minDeposit;

        if (amountBtc + 1e-9 < requiredMinimum) {
          return {
            verified: false,
            status: 'underpaid',
            network: network.id,
            networkName: network.name,
            tokenSymbol: 'BTC',
            txHash: bareHash,
            fromAddress: fromAddr,
            toAddress: toAddr,
            amountUsdt: amountBtc,
            contractAddress: network.contractAddress,
            blockNumber: blockHeight,
            confirmations,
            minConfirmations,
            timestampIso,
            explorerUrl: btcExplorerUrl,
            message:
              amountBtc < minDeposit
                ? `Deposit below minimum: ${amountBtc} BTC. Transfers below ${minDeposit} BTC will not be credited.`
                : `Underpaid: received ${amountBtc} BTC, expected at least ${requiredMinimum} BTC.`,
          };
        }

        if (confirmations < minConfirmations) {
          return {
            verified: false,
            status: 'pending_confirmations',
            network: network.id,
            networkName: network.name,
            tokenSymbol: 'BTC',
            txHash: bareHash,
            fromAddress: fromAddr,
            toAddress: toAddr,
            amountUsdt: amountBtc,
            contractAddress: network.contractAddress,
            blockNumber: blockHeight,
            confirmations,
            minConfirmations,
            timestampIso,
            explorerUrl: btcExplorerUrl,
            message: `Found ${amountBtc} BTC transfer, waiting for confirmations (${confirmations}/${minConfirmations} confirmations).`,
          };
        }

        return {
          verified: true,
          status: 'confirmed',
          network: network.id,
          networkName: network.name,
          tokenSymbol: 'BTC',
          txHash: bareHash,
          fromAddress: fromAddr,
          toAddress: toAddr,
          amountUsdt: amountBtc,
          contractAddress: network.contractAddress,
          blockNumber: blockHeight,
          confirmations,
          minConfirmations,
          timestampIso,
          explorerUrl: btcExplorerUrl,
          message: `Verified ${amountBtc} BTC deposit on Bitcoin (${confirmations} network confirmations).`,
        };
      } catch {
        // try next BTC explorer
      }
    }

    return {
      verified: false,
      status: 'rpc_error',
      network: network.id,
      networkName: network.name,
      tokenSymbol: 'BTC',
      txHash: bareHash,
      minConfirmations,
      explorerUrl: btcExplorerUrl,
      message: 'Unable to reach Bitcoin mempool.space / blockstream explorer.',
    };
  }

  if (network.family === 'tron') {
    const bareHash = cleanHash.replace(/^0x/i, '');
    try {
      // Query TronScan transaction-info (returns decoded trc20TransferInfo + confirmation state)
      const tsRes = await fetch(`https://apilist.tronscanapi.com/api/transaction-info?hash=${encodeURIComponent(bareHash)}`, {
        signal: AbortSignal.timeout(8000),
      });

      if (tsRes.ok) {
        const tx = await safeParseExternalJson(tsRes, 'TronScan tx-info');
        if (!tx || (!tx.hash && !tx.contractRet)) {
          return {
            verified: false,
            status: 'not_found',
            network: network.id,
            networkName: network.name,
            txHash: bareHash,
            explorerUrl,
            message: 'Transaction hash not found on TRON network yet.',
          };
        }

        if (tx.contractRet && tx.contractRet !== 'SUCCESS') {
          return {
            verified: false,
            status: 'failed_on_chain',
            network: network.id,
            networkName: network.name,
            txHash: bareHash,
            blockNumber: tx.block,
            explorerUrl,
            message: `TRON transaction reverted or failed (${tx.contractRet}).`,
          };
        }

        const transfers = Array.isArray(tx.trc20TransferInfo) ? tx.trc20TransferInfo : [];
        const usdtTransfers = transfers.filter(
          (t: any) => String(t.contract_address || '').trim() === network.contractAddress
        );

        if (usdtTransfers.length === 0) {
          return {
            verified: false,
            status: 'not_usdt_transfer',
            network: network.id,
            networkName: network.name,
            txHash: bareHash,
            blockNumber: tx.block,
            explorerUrl,
            message: 'Transaction exists on TRON, but contains no USDT TRC-20 transfer event.',
          };
        }

        // Prefer matching expectedRecipient if multiple transfers exist in one tx
        let matched = usdtTransfers[0];
        if (expectedRecipient) {
          const exact = usdtTransfers.find(
            (t: any) => String(t.to_address || '').trim() === expectedRecipient.trim()
          );
          if (exact) matched = exact;
        }

        const decimals = Number(matched.decimals ?? network.decimals);
        const amountUsdt = formatTokenUnits(BigInt(String(matched.amount_str || '0')), decimals);
        const toAddr = String(matched.to_address || '').trim();
        const fromAddr = String(matched.from_address || '').trim();
        const confirmations = tx.confirmations ?? (tx.confirmed ? 20 : 1);
        const timestampIso = tx.timestamp ? new Date(Number(tx.timestamp)).toISOString() : undefined;

        if (expectedRecipient && toAddr !== expectedRecipient.trim()) {
          return {
            verified: false,
            status: 'recipient_mismatch',
            network: network.id,
            networkName: network.name,
            txHash: bareHash,
            fromAddress: fromAddr,
            toAddress: toAddr,
            amountUsdt,
            contractAddress: network.contractAddress,
            blockNumber: tx.block,
            confirmations,
            timestampIso,
            explorerUrl,
            message: `Recipient mismatch: sent to ${toAddr}, expected ${expectedRecipient.trim()}.`,
          };
        }

        if (typeof minAmountUsdt === 'number' && minAmountUsdt > 0 && amountUsdt + 0.000001 < minAmountUsdt) {
          return {
            verified: false,
            status: 'underpaid',
            network: network.id,
            networkName: network.name,
            txHash: bareHash,
            fromAddress: fromAddr,
            toAddress: toAddr,
            amountUsdt,
            contractAddress: network.contractAddress,
            blockNumber: tx.block,
            confirmations,
            timestampIso,
            explorerUrl,
            message: `Underpaid: received ${amountUsdt} USDT, expected at least ${minAmountUsdt} USDT.`,
          };
        }

        return {
          verified: true,
          status: 'confirmed',
          network: network.id,
          networkName: network.name,
          txHash: bareHash,
          fromAddress: fromAddr,
          toAddress: toAddr,
          amountUsdt,
          contractAddress: network.contractAddress,
          blockNumber: tx.block,
          confirmations,
          timestampIso,
          explorerUrl,
          message: `Verified ${amountUsdt} USDT TRC-20 transfer on TRON (${confirmations} confirmations).`,
        };
      }
    } catch (_err) {
      // Fallback to TronGrid Events API below
    }

    try {
      const tgEventsRes = await fetch(`https://api.trongrid.io/v1/transactions/${encodeURIComponent(bareHash)}/events`, {
        signal: AbortSignal.timeout(6000),
      });
      if (tgEventsRes.ok) {
        const tgData = await safeParseExternalJson(tgEventsRes, 'TronGrid events');
        const events = Array.isArray(tgData.data) ? tgData.data : [];
        const transferEvent = events.find(
          (ev: any) =>
            ev.event_name === 'Transfer' &&
            String(ev.contract_address || '').trim() === network.contractAddress
        );

        if (!transferEvent) {
          return {
            verified: false,
            status: events.length === 0 ? 'not_found' : 'not_usdt_transfer',
            network: network.id,
            networkName: network.name,
            txHash: bareHash,
            explorerUrl,
            message: events.length === 0
              ? 'Transaction not found on TronGrid yet.'
              : 'No USDT TRC-20 Transfer event found in this transaction.',
          };
        }

        const amountUsdt = formatTokenUnits(BigInt(String(transferEvent.result?.value || '0')), network.decimals);
        const rawFrom = String(transferEvent.result?.from || '').trim();
        const rawTo = String(transferEvent.result?.to || '').trim();
        const fromAddr = /^0x[0-9a-fA-F]{40}$/.test(rawFrom) ? evmHexToTronBase58(rawFrom) : rawFrom;
        const toAddr = /^0x[0-9a-fA-F]{40}$/.test(rawTo) ? evmHexToTronBase58(rawTo) : rawTo;

        if (expectedRecipient && toAddr !== expectedRecipient.trim()) {
          return {
            verified: false,
            status: 'recipient_mismatch',
            network: network.id,
            networkName: network.name,
            txHash: bareHash,
            fromAddress: fromAddr,
            toAddress: toAddr,
            amountUsdt,
            contractAddress: network.contractAddress,
            blockNumber: transferEvent.block_number,
            explorerUrl,
            message: `Recipient mismatch: sent to ${toAddr}, expected ${expectedRecipient.trim()}.`,
          };
        }

        if (typeof minAmountUsdt === 'number' && minAmountUsdt > 0 && amountUsdt + 0.000001 < minAmountUsdt) {
          return {
            verified: false,
            status: 'underpaid',
            network: network.id,
            networkName: network.name,
            txHash: bareHash,
            fromAddress: fromAddr,
            toAddress: toAddr,
            amountUsdt,
            contractAddress: network.contractAddress,
            blockNumber: transferEvent.block_number,
            explorerUrl,
            message: `Underpaid: received ${amountUsdt} USDT, expected ${minAmountUsdt} USDT.`,
          };
        }

        return {
          verified: true,
          status: 'confirmed',
          network: network.id,
          networkName: network.name,
          txHash: bareHash,
          fromAddress: fromAddr,
          toAddress: toAddr,
          amountUsdt,
          contractAddress: network.contractAddress,
          blockNumber: transferEvent.block_number,
          confirmations: 1,
          timestampIso: transferEvent.block_timestamp ? new Date(transferEvent.block_timestamp).toISOString() : undefined,
          explorerUrl,
          message: `Verified ${amountUsdt} USDT TRC-20 transfer via TronGrid.`,
        };
      }
    } catch {
      // Fallback to TRON PublicNode JSON-RPC below
    }

    // 3. Final fallback: TRON PublicNode JSON-RPC receipt lookup (no 401/429 limits)
    try {
      const rpcTxHash = bareHash.startsWith('0x') ? bareHash : `0x${bareHash}`;
      const contractHex = tronBase58ToEvmHex(network.contractAddress).toLowerCase();
      const [receipt, latestBlockHex] = await Promise.all([
        evmRpcCall(TRON_PUBLIC_RPC_URLS, 'eth_getTransactionReceipt', [rpcTxHash]),
        evmRpcCall(TRON_PUBLIC_RPC_URLS, 'eth_blockNumber', []),
      ]);

      if (!receipt) {
        return {
          verified: false,
          status: 'not_found',
          network: network.id,
          networkName: network.name,
          txHash: bareHash,
          explorerUrl,
          message: 'Transaction not found or still pending on TRON network.',
        };
      }

      if (receipt.status !== '0x1') {
        return {
          verified: false,
          status: 'failed_on_chain',
          network: network.id,
          networkName: network.name,
          txHash: bareHash,
          blockNumber: receipt.blockNumber ? parseInt(receipt.blockNumber, 16) : undefined,
          explorerUrl,
          message: `TRON transaction reverted or failed (status: ${receipt.status}).`,
        };
      }

      const logs = Array.isArray(receipt.logs) ? receipt.logs : [];
      const transferLogs = logs.filter((log: any) => {
        const isTransferTopic =
          Array.isArray(log.topics) &&
          log.topics.length >= 3 &&
          String(log.topics[0]).toLowerCase() === ERC20_TRANSFER_TOPIC;
        if (!isTransferTopic) return false;
        return String(log.address || '').toLowerCase() === contractHex;
      });

      if (transferLogs.length === 0) {
        return {
          verified: false,
          status: 'not_usdt_transfer',
          network: network.id,
          networkName: network.name,
          txHash: bareHash,
          blockNumber: receipt.blockNumber ? parseInt(receipt.blockNumber, 16) : undefined,
          explorerUrl,
          message: 'Transaction exists on TRON, but contains no USDT TRC-20 transfer event.',
        };
      }

      let chosenLog = transferLogs[0];
      if (expectedRecipient) {
        const matched = transferLogs.find((log: any) => {
          const logTo = evmHexToTronBase58(`0x${String(log.topics[2]).slice(-40)}`);
          return logTo === expectedRecipient.trim();
        });
        if (matched) chosenLog = matched;
      }

      const fromAddr = evmHexToTronBase58(`0x${String(chosenLog.topics[1]).slice(-40)}`);
      const toAddr = evmHexToTronBase58(`0x${String(chosenLog.topics[2]).slice(-40)}`);
      const rawValue = chosenLog.data && chosenLog.data !== '0x' ? BigInt(chosenLog.data) : 0n;
      const amountUsdt = formatTokenUnits(rawValue, network.decimals);
      const txBlock = receipt.blockNumber ? parseInt(receipt.blockNumber, 16) : 0;
      const latestBlock = latestBlockHex ? parseInt(latestBlockHex, 16) : txBlock;
      const confirmations = txBlock > 0 ? Math.max(1, latestBlock - txBlock + 1) : 1;

      if (expectedRecipient && toAddr !== expectedRecipient.trim()) {
        return {
          verified: false,
          status: 'recipient_mismatch',
          network: network.id,
          networkName: network.name,
          txHash: bareHash,
          fromAddress: fromAddr,
          toAddress: toAddr,
          amountUsdt,
          contractAddress: network.contractAddress,
          blockNumber: txBlock,
          confirmations,
          explorerUrl,
          message: `Recipient mismatch: sent to ${toAddr}, expected ${expectedRecipient.trim()}.`,
        };
      }

      if (typeof minAmountUsdt === 'number' && minAmountUsdt > 0 && amountUsdt + 0.000001 < minAmountUsdt) {
        return {
          verified: false,
          status: 'underpaid',
          network: network.id,
          networkName: network.name,
          txHash: bareHash,
          fromAddress: fromAddr,
          toAddress: toAddr,
          amountUsdt,
          contractAddress: network.contractAddress,
          blockNumber: txBlock,
          confirmations,
          explorerUrl,
          message: `Underpaid: received ${amountUsdt} USDT, expected at least ${minAmountUsdt} USDT.`,
        };
      }

      return {
        verified: true,
        status: 'confirmed',
        network: network.id,
        networkName: network.name,
        txHash: bareHash,
        fromAddress: fromAddr,
        toAddress: toAddr,
        amountUsdt,
        contractAddress: network.contractAddress,
        blockNumber: txBlock,
        confirmations,
        explorerUrl,
        message: `Verified ${amountUsdt} USDT TRC-20 transfer on TRON (${confirmations} block confirmations).`,
      };
    } catch (err: any) {
      return {
        verified: false,
        status: 'rpc_error',
        network: network.id,
        networkName: network.name,
        txHash: bareHash,
        explorerUrl,
        message: err?.message || 'TRON blockchain lookup failed.',
      };
    }
  }

  // EVM Networks (ETH, BSC, Polygon, Arbitrum, BSC Testnet, Sepolia)
  const evmHash = cleanHash.startsWith('0x') ? cleanHash : `0x${cleanHash}`;
  const evmExplorerUrl = `${network.explorerTxBase}${evmHash}`;
  try {
    const [receipt, latestBlockHex] = await Promise.all([
      evmRpcCall(network.rpcUrls, 'eth_getTransactionReceipt', [evmHash]),
      evmRpcCall(network.rpcUrls, 'eth_blockNumber', []),
    ]);

    if (!receipt) {
      let pendingTx: any = null;
      try {
        pendingTx = await evmRpcCall(network.rpcUrls, 'eth_getTransactionByHash', [evmHash]);
      } catch {
        pendingTx = null;
      }

      if (pendingTx && pendingTx.hash && !pendingTx.blockNumber) {
        const nonce = pendingTx.nonce ? parseInt(pendingTx.nonce, 16) : undefined;
        const rawGasHex = pendingTx.maxFeePerGas || pendingTx.gasPrice;
        let gasPriceGwei: number | undefined;
        if (rawGasHex && typeof rawGasHex === 'string') {
          try {
            gasPriceGwei = Math.round((Number(BigInt(rawGasHex)) / 1e9) * 100) / 100;
          } catch {
            gasPriceGwei = undefined;
          }
        }
        return {
          verified: false,
          status: 'pending_confirmations',
          pendingMempool: true,
          network: network.id,
          networkName: network.name,
          txHash: evmHash,
          fromAddress: pendingTx.from || undefined,
          toAddress: pendingTx.to || undefined,
          nonce,
          gasPriceGwei,
          confirmations: 0,
          explorerUrl: evmExplorerUrl,
          message: `Transaction is pending in the ${network.name} mempool${nonce !== undefined ? ` (Nonce #${nonce}${gasPriceGwei !== undefined ? ` · ${gasPriceGwei} Gwei` : ''})` : ''}.`,
          explorerServiceNote:
            'Block explorers are read-only and do not process, expedite, cancel, or replace transactions. Use Speed Up / Cancel (same nonce with higher gas) in your wallet or contact your exchange.',
        };
      }

      return {
        verified: false,
        status: 'not_found',
        network: network.id,
        networkName: network.name,
        txHash: evmHash,
        explorerUrl: evmExplorerUrl,
        message: `Transaction not found or still queued off-chain before broadcast on ${network.name}.`,
        explorerServiceNote:
          'Block explorers are independent read-only services. If your withdrawal is pending inside an exchange or wallet platform, reach out to that provider directly (never share private keys or passwords).',
      };
    }

    if (receipt.status !== '0x1') {
      return {
        verified: false,
        status: 'failed_on_chain',
        network: network.id,
        networkName: network.name,
        txHash: evmHash,
        blockNumber: receipt.blockNumber ? parseInt(receipt.blockNumber, 16) : undefined,
        explorerUrl: evmExplorerUrl,
        message: `Transaction failed/reverted on ${network.name} (status: ${receipt.status}).`,
      };
    }

    const logs = Array.isArray(receipt.logs) ? receipt.logs : [];
    const transferLogs = logs.filter((log: any) => {
      const isTransferTopic =
        Array.isArray(log.topics) &&
        log.topics.length >= 3 &&
        String(log.topics[0]).toLowerCase() === ERC20_TRANSFER_TOPIC;
      if (!isTransferTopic) return false;
      // Match official USDT contract on mainnets; on testnets allow official or standard ERC-20 USDT
      return String(log.address || '').toLowerCase() === network.contractAddress.toLowerCase();
    });

    if (transferLogs.length === 0) {
      return {
        verified: false,
        status: 'not_usdt_transfer',
        network: network.id,
        networkName: network.name,
        txHash: evmHash,
        blockNumber: receipt.blockNumber ? parseInt(receipt.blockNumber, 16) : undefined,
        explorerUrl: evmExplorerUrl,
        message: `Transaction succeeded on ${network.name}, but no USDT (${network.contractAddress}) Transfer event was found.`,
      };
    }

    let chosenLog = transferLogs[0];
    if (expectedRecipient) {
      const matched = transferLogs.find((log: any) => {
        const logTo = `0x${String(log.topics[2]).slice(-40)}`.toLowerCase();
        return logTo === expectedRecipient.trim().toLowerCase();
      });
      if (matched) chosenLog = matched;
    }

    const fromAddr = `0x${String(chosenLog.topics[1]).slice(-40)}`;
    const toAddr = `0x${String(chosenLog.topics[2]).slice(-40)}`;
    const rawValue = chosenLog.data && chosenLog.data !== '0x' ? BigInt(chosenLog.data) : 0n;
    const amountUsdt = formatTokenUnits(rawValue, network.decimals);
    const txBlock = receipt.blockNumber ? parseInt(receipt.blockNumber, 16) : 0;
    const latestBlock = latestBlockHex ? parseInt(latestBlockHex, 16) : txBlock;
    const confirmations = txBlock > 0 ? Math.max(1, latestBlock - txBlock + 1) : 1;

    if (expectedRecipient && toAddr.toLowerCase() !== expectedRecipient.trim().toLowerCase()) {
      return {
        verified: false,
        status: 'recipient_mismatch',
        network: network.id,
        networkName: network.name,
        txHash: evmHash,
        fromAddress: fromAddr,
        toAddress: toAddr,
        amountUsdt,
        contractAddress: network.contractAddress,
        blockNumber: txBlock,
        confirmations,
        explorerUrl: evmExplorerUrl,
        message: `Recipient mismatch: transfer sent to ${toAddr}, expected ${expectedRecipient.trim()}.`,
      };
    }

    if (typeof minAmountUsdt === 'number' && minAmountUsdt > 0 && amountUsdt + 0.000001 < minAmountUsdt) {
      return {
        verified: false,
        status: 'underpaid',
        network: network.id,
        networkName: network.name,
        txHash: evmHash,
        fromAddress: fromAddr,
        toAddress: toAddr,
        amountUsdt,
        contractAddress: network.contractAddress,
        blockNumber: txBlock,
        confirmations,
        explorerUrl: evmExplorerUrl,
        message: `Underpaid: received ${amountUsdt} USDT, expected at least ${minAmountUsdt} USDT.`,
      };
    }

    return {
      verified: true,
      status: 'confirmed',
      network: network.id,
      networkName: network.name,
      txHash: evmHash,
      fromAddress: fromAddr,
      toAddress: toAddr,
      amountUsdt,
      contractAddress: network.contractAddress,
      blockNumber: txBlock,
      confirmations,
      explorerUrl: evmExplorerUrl,
      message: `Verified ${amountUsdt} USDT on ${network.name} (${confirmations} block confirmations).`,
    };
  } catch (err: any) {
    return {
      verified: false,
      status: 'rpc_error',
      network: network.id,
      networkName: network.name,
      txHash: evmHash,
      explorerUrl: evmExplorerUrl,
      message: err?.message || `Unable to reach ${network.name} RPC node.`,
    };
  }
}

export async function dispatchSignedWebhook(
  callbackUrl: string,
  payload: Record<string, any>
): Promise<'delivered' | 'failed' | 'blocked_ssrf'> {
  const check = validateSafePublicWebhookUrl(callbackUrl);
  if (!check.valid || !check.parsed) {
    return 'blocked_ssrf';
  }

  const secret = process.env.CUSTOM_GATEWAY_WEBHOOK_SECRET || webhookSecretFallback;
  const bodyStr = JSON.stringify(payload);
  const timestamp = Math.floor(Date.now() / 1000);
  const sig = crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}.${bodyStr}`)
    .digest('hex');

  try {
    const res = await fetch(check.parsed.toString(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-gateway-signature': `t=${timestamp},v1=${sig}`,
      },
      body: bodyStr,
      signal: AbortSignal.timeout(5000),
    });
    return res.ok ? 'delivered' : 'failed';
  } catch {
    return 'failed';
  }
}

export function authenticateGatewayRequest(req: Request): {
  authorized: boolean;
  keyRecord?: StoredGatewayApiKey;
  mode?: 'live' | 'test';
  name?: string;
} {
  const gatewayHeaderKey = String(req.headers['x-gateway-api-key'] || '').trim();
  const standardApiKey = String(req.headers['x-api-key'] || '').trim();
  const authHeader = String(req.headers['authorization'] || '').trim();
  const bearer = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : '';

  const candidates = Array.from(
    new Set([gatewayHeaderKey, standardApiKey, bearer].filter((val) => val.length > 0))
  );

  if (candidates.length === 0) {
    return { authorized: false };
  }

  const envKey = process.env.CUSTOM_GATEWAY_API_KEY?.trim();
  const envHash = envKey ? sha256Hex(envKey) : null;

  for (const candidate of candidates) {
    const candidateHash = sha256Hex(candidate);

    // Check optional server env CUSTOM_GATEWAY_API_KEY
    if (envKey && envHash && timingSafeHexEqual(candidateHash, envHash)) {
      return {
        authorized: true,
        mode: envKey.startsWith('gw_test_') ? 'test' : 'live',
        name: 'Environment Gateway Key',
      };
    }

    // Check generated API keys in server registry
    for (const record of gatewayKeys) {
      if (timingSafeHexEqual(candidateHash, record.keyHash)) {
        record.lastUsedAt = new Date().toISOString();
        record.requestCount += 1;
        persistRegistry(false);
        return {
          authorized: true,
          keyRecord: record,
          mode: record.mode,
          name: record.name,
        };
      }
    }
  }

  return { authorized: false };
}

export function createUsdtGatewayRouter(options: {
  onVerifiedUsdtPayment: (payment: VerifiedUsdtPaymentCallback) => void;
}) {
  const router = express.Router();

  // ---------------------------------------------------------------------------
  // Gateway Management Endpoints (Same-Origin Admin Console)
  // ---------------------------------------------------------------------------
  router.get('/custom-gateway/networks', (_req: Request, res: Response) => {
    return res.json({
      success: true,
      networks: USDT_NETWORKS.map(({ rpcUrls: _rpc, ...rest }) => rest),
    });
  });

  router.get('/custom-gateway/keys', (_req: Request, res: Response) => {
    return res.json({
      success: true,
      hasEnvKey: Boolean(process.env.CUSTOM_GATEWAY_API_KEY?.trim()),
      keys: gatewayKeys.map(({ keyHash: _hash, ...pub }) => pub),
    });
  });

  router.post('/custom-gateway/keys', (req: Request, res: Response) => {
    const name = String(req.body?.name || 'Primary Store API Key').trim().slice(0, 64);
    const mode: 'live' | 'test' = req.body?.mode === 'test' ? 'test' : 'live';
    const rawSecret = `gw_${mode}_${crypto.randomBytes(20).toString('hex')}`;
    const record: StoredGatewayApiKey = {
      id: `gwk_${crypto.randomBytes(6).toString('hex')}`,
      name: name || 'Custom Gateway Key',
      mode,
      maskedKey: maskApiKey(rawSecret),
      keyHash: sha256Hex(rawSecret),
      createdAt: new Date().toISOString(),
      lastUsedAt: null,
      requestCount: 0,
    };
    gatewayKeys.unshift(record);
    if (gatewayKeys.length > 100) gatewayKeys.length = 100;
    persistRegistry(true);

    const { keyHash: _hash, ...safeMeta } = record;
    return res.status(201).json({
      success: true,
      apiKey: rawSecret, // Shown once upon creation
      keyMeta: safeMeta,
      message: 'Custom Gateway API key created. Store it securely.',
    });
  });

  router.delete('/custom-gateway/keys/:id', (req: Request, res: Response) => {
    const idx = gatewayKeys.findIndex((k) => k.id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ success: false, error: 'API key not found.' });
    }
    gatewayKeys.splice(idx, 1);
    persistRegistry(true);
    return res.json({ success: true, message: 'API key revoked.' });
  });

  router.get('/custom-gateway/wallets', (_req: Request, res: Response) => {
    return res.json({
      success: true,
      wallets: merchantWalletConfig,
      etherscanApiConfigured: Boolean(process.env.ETHERSCAN_API_KEY?.trim()),
    });
  });

  router.post('/custom-gateway/wallets', (req: Request, res: Response) => {
    const tronAddress = normalizeWalletInput(String(req.body?.tronAddress || ''));
    const evmAddress = normalizeWalletInput(String(req.body?.evmAddress || ''));
    const btcAddress = normalizeWalletInput(String(req.body?.btcAddress || ''));
    const solAddress = normalizeWalletInput(String(req.body?.solAddress || ''));
    const defaultWebhookUrl = String(req.body?.defaultWebhookUrl || '').trim();

    if (tronAddress && !TRON_ADDR_REGEX.test(tronAddress)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid TRON (TRC-20) wallet address. Must start with "T" and be 34 Base58 characters.',
      });
    }
    if (evmAddress && !EVM_ADDR_REGEX.test(evmAddress)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid EVM wallet address. Must start with "0x" and be 42 hex characters.',
      });
    }
    if (btcAddress && !BTC_ADDR_REGEX.test(btcAddress)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid Bitcoin (BTC) wallet address. Must be a valid bc1..., 1..., or 3... address.',
      });
    }
    if (solAddress && !SOL_ADDR_REGEX.test(solAddress)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid Solana (SOL) deposit address. Must be 32–44 Base58 characters (case-sensitive).',
      });
    }
    if (defaultWebhookUrl) {
      const check = validateSafePublicWebhookUrl(defaultWebhookUrl);
      if (!check.valid) {
        return res.status(400).json({
          success: false,
          error: `Webhook URL rejected: ${check.reason}`,
        });
      }
    }

    merchantWalletConfig.tronAddress = tronAddress;
    merchantWalletConfig.evmAddress = evmAddress;
    merchantWalletConfig.btcAddress = btcAddress;
    merchantWalletConfig.solAddress = solAddress;
    merchantWalletConfig.defaultWebhookUrl = defaultWebhookUrl;
    persistRegistry(true);

    return res.json({
      success: true,
      wallets: merchantWalletConfig,
      message: 'Merchant crypto wallet configuration saved.',
    });
  });

  // ---------------------------------------------------------------------------
  // Own Authenticated Gateway REST API (/api/v1/usdt/*)
  // ---------------------------------------------------------------------------
  const requireGatewayAuth = (req: Request, res: Response, next: NextFunction) => {
    const auth = authenticateGatewayRequest(req);
    if (!auth.authorized) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized: Provide a valid Custom API Key via "Authorization: Bearer gw_...", "x-gateway-api-key", or "x-api-key" header.',
        code: 'GATEWAY_UNAUTHORIZED',
      });
    }
    (req as any).gatewayAuth = auth;
    next();
  };

  router.get('/v1/usdt/health', requireGatewayAuth, (req: Request, res: Response) => {
    const auth = (req as any).gatewayAuth;
    return res.json({
      success: true,
      status: 'connected',
      keyName: auth.name,
      mode: auth.mode,
      supportedNetworks: USDT_NETWORKS.map((n) => n.id),
      walletsConfigured: {
        tronTrc20: Boolean(merchantWalletConfig.tronAddress),
        evmNetworks: Boolean(merchantWalletConfig.evmAddress),
        bitcoinBtc: Boolean(merchantWalletConfig.btcAddress),
        solanaBc: Boolean(merchantWalletConfig.solAddress),
      },
      timestamp: new Date().toISOString(),
    });
  });

  router.get('/v1/usdt/balance', requireGatewayAuth, async (req: Request, res: Response) => {
    const networkId = String(req.query.network || 'tron-trc20');
    const network = getNetworkConfig(networkId);
    if (!network) {
      return res.status(400).json({ success: false, error: `Unsupported network: ${networkId}` });
    }

    const fallbackAddr =
      network.family === 'tron'
        ? merchantWalletConfig.tronAddress
        : network.family === 'btc'
        ? merchantWalletConfig.btcAddress
        : network.family === 'sol'
        ? merchantWalletConfig.solAddress
        : merchantWalletConfig.evmAddress;
    const rawAddr = String(req.query.address || fallbackAddr || '').trim();
    const address = normalizeWalletInput(rawAddr);
    if (!isValidAddressForNetwork(address, network)) {
      const formatHint =
        network.family === 'tron'
          ? 'Must start with "T" and be 34 Base58 characters (e.g. TNXoiAJ3dct8Fjg4M9fkLFh9S2v9TXc32G), or save a TRON address in Merchant Wallets first.'
          : network.family === 'btc'
          ? 'Must be a valid Bitcoin address starting with "bc1", "1", or "3", or save a BTC address in Merchant Wallets first.'
          : network.family === 'sol'
          ? 'Must be a valid Solana Base58 address (32–44 characters, case-sensitive), or save a SOL address in Merchant Wallets first.'
          : 'Must start with "0x" and be 42 hex characters, or save an EVM address in Merchant Wallets first.';
      return res.status(400).json({
        success: false,
        error: `Please provide a valid ${network.name} wallet address. ${formatHint}`,
      });
    }

    try {
      const bal = await fetchRealUsdtBalance(network, address);
      return res.json({
        success: true,
        network: network.id,
        networkName: network.name,
        tokenSymbol: network.tokenSymbol,
        address,
        contractAddress: network.contractAddress,
        usdtBalance: bal.usdtBalance,
        nativeBalance: bal.nativeBalance,
        nativeSymbol: bal.nativeSymbol,
        source: bal.source,
        explorerUrl: `${network.explorerAddressBase}${address}`,
        checkedAt: new Date().toISOString(),
      });
    } catch (err: any) {
      return res.status(502).json({
        success: false,
        error: err?.message || `Failed to query live ${network.name} balance.`,
      });
    }
  });

  router.get('/v1/usdt/transfers', requireGatewayAuth, async (req: Request, res: Response) => {
    const networkId = String(req.query.network || 'eth-erc20');
    const network = getNetworkConfig(networkId);
    if (!network) {
      return res.status(400).json({ success: false, error: `Unsupported network: ${networkId}` });
    }

    const fallbackAddr =
      network.family === 'tron'
        ? merchantWalletConfig.tronAddress
        : network.family === 'btc'
        ? merchantWalletConfig.btcAddress
        : network.family === 'sol'
        ? merchantWalletConfig.solAddress
        : merchantWalletConfig.evmAddress;
    const rawAddr = String(req.query.address || fallbackAddr || '').trim();
    const address = normalizeWalletInput(rawAddr);
    if (!isValidAddressForNetwork(address, network)) {
      const formatHint =
        network.family === 'tron'
          ? 'Must start with "T" and be 34 Base58 characters.'
          : network.family === 'btc'
          ? 'Must be a valid Bitcoin address starting with "bc1", "1", or "3".'
          : network.family === 'sol'
          ? 'Must be a valid Solana Base58 address (32–44 chars, case-sensitive).'
          : 'Must start with "0x" and be 42 hex characters.';
      return res.status(400).json({
        success: false,
        error: `Please provide a valid ${network.name} wallet address. ${formatHint}`,
      });
    }

    try {
      const data = await fetchRecentUsdtTransfers(network, address);
      return res.json({
        success: true,
        network: network.id,
        networkName: network.name,
        tokenSymbol: network.tokenSymbol,
        address,
        source: data.source,
        etherscanApiConfigured: Boolean(process.env.ETHERSCAN_API_KEY?.trim()),
        explorerUrl: `${network.explorerAddressBase}${address}`,
        transfers: data.transfers,
        checkedAt: new Date().toISOString(),
      });
    } catch (err: any) {
      return res.status(502).json({
        success: false,
        error: err?.message || `Failed to load recent ${network.tokenSymbol} transfers on ${network.name}.`,
      });
    }
  });

  router.get('/v1/usdt/scan', requireGatewayAuth, async (req: Request, res: Response) => {
    const rawAddr = String(req.query.address || merchantWalletConfig.evmAddress || '').trim();
    const address = normalizeWalletInput(rawAddr);
    if (!EVM_ADDR_REGEX.test(address)) {
      return res.status(400).json({
        success: false,
        error: 'Please provide a valid EVM wallet address (0x... 42 hex chars) for multi-chain scan.',
      });
    }

    const evmMainnets = USDT_NETWORKS.filter((n) => n.family === 'evm' && !n.isTestnet);
    const results = await Promise.all(
      evmMainnets.map(async (network) => {
        try {
          const bal = await fetchRealUsdtBalance(network, address);
          return {
            network: network.id,
            networkName: network.name,
            shortName: network.shortName,
            usdtBalance: bal.usdtBalance,
            nativeBalance: bal.nativeBalance,
            nativeSymbol: bal.nativeSymbol,
            explorerUrl: `${network.explorerAddressBase}${address}`,
            ok: true,
          };
        } catch {
          return {
            network: network.id,
            networkName: network.name,
            shortName: network.shortName,
            usdtBalance: 0,
            nativeBalance: 0,
            nativeSymbol: network.nativeSymbol,
            explorerUrl: `${network.explorerAddressBase}${address}`,
            ok: false,
          };
        }
      })
    );

    const sorted = [...results].sort((a, b) => {
      if (b.usdtBalance !== a.usdtBalance) return b.usdtBalance - a.usdtBalance;
      return b.nativeBalance - a.nativeBalance;
    });
    const best = sorted.find((c) => c.usdtBalance > 0) || sorted.find((c) => c.nativeBalance > 0) || sorted[0];

    return res.json({
      success: true,
      address,
      etherscanApiConfigured: Boolean(process.env.ETHERSCAN_API_KEY?.trim()),
      recommendedNetwork: best?.network || 'eth-erc20',
      chains: sorted,
      checkedAt: new Date().toISOString(),
    });
  });

  router.get('/v1/usdt/invoices', requireGatewayAuth, (_req: Request, res: Response) => {
    return res.json({
      success: true,
      count: usdtInvoices.length,
      invoices: usdtInvoices,
    });
  });

  router.get('/v1/usdt/invoices/:id', requireGatewayAuth, (req: Request, res: Response) => {
    const inv = usdtInvoices.find((i) => i.id === req.params.id);
    if (!inv) {
      return res.status(404).json({ success: false, error: 'USDT invoice not found.' });
    }
    return res.json({ success: true, invoice: inv });
  });

  router.post('/v1/usdt/invoices', requireGatewayAuth, (req: Request, res: Response) => {
    const networkId = String(req.body?.network || 'tron-trc20');
    const network = getNetworkConfig(networkId);
    if (!network) {
      return res.status(400).json({ success: false, error: `Unsupported network: ${networkId}` });
    }

    const roundFactor = network.family === 'btc' ? 100000000 : 1000000;
    const amountUsdt = Math.round((Number(req.body?.amountUsdt) || 0) * roundFactor) / roundFactor;
    if (!Number.isFinite(amountUsdt) || amountUsdt <= 0) {
      return res.status(400).json({ success: false, error: `Amount must be greater than 0 ${network.tokenSymbol}.` });
    }
    if (network.minDepositAmount && amountUsdt + 1e-9 < network.minDepositAmount) {
      return res.status(400).json({
        success: false,
        error: `Transfers below ${network.minDepositAmount} ${network.tokenSymbol} will not be credited.`,
      });
    }

    const defaultAddr =
      network.family === 'tron'
        ? merchantWalletConfig.tronAddress
        : network.family === 'btc'
        ? merchantWalletConfig.btcAddress
        : network.family === 'sol'
        ? merchantWalletConfig.solAddress
        : merchantWalletConfig.evmAddress;
    const recipientAddress = normalizeWalletInput(String(req.body?.recipientAddress || defaultAddr || ''));
    if (!isValidAddressForNetwork(recipientAddress, network)) {
      return res.status(400).json({
        success: false,
        error: `Invalid or missing ${network.name} receiving wallet address.`,
      });
    }

    const callbackUrl = req.body?.callbackUrl
      ? String(req.body.callbackUrl).trim()
      : merchantWalletConfig.defaultWebhookUrl;

    if (callbackUrl) {
      const check = validateSafePublicWebhookUrl(callbackUrl);
      if (!check.valid) {
        return res.status(400).json({ success: false, error: `Invalid callbackUrl: ${check.reason}` });
      }
    }

    const id = `inv_${network.family === 'btc' ? 'btc' : network.family === 'sol' ? 'bc' : 'usdt'}_${crypto.randomBytes(6).toString('hex')}`;
    const orderId = String(req.body?.orderId || `ORD-${Date.now().toString().slice(-6)}`).trim();
    const customerEmail = String(req.body?.customerEmail || 'customer@example.com').trim();
    const description = String(
      req.body?.description || `${amountUsdt} ${network.tokenSymbol} Payment (${network.shortName})`
    ).trim();
    const now = Date.now();
    const expiresAt = new Date(now + 30 * 60 * 1000).toISOString();

    const paymentUri =
      network.family === 'btc'
        ? `bitcoin:${recipientAddress}?amount=${amountUsdt}`
        : network.family === 'sol'
        ? `solana:${recipientAddress}?amount=${amountUsdt}&spl-token=${network.contractAddress}`
        : network.family === 'tron'
        ? `tron:${recipientAddress}?amount=${amountUsdt}&token=${network.contractAddress}`
        : `ethereum:${network.contractAddress}@${network.chainId}/transfer?address=${recipientAddress}&uint256=${Math.round(amountUsdt * 10 ** Math.min(6, network.decimals))}`;

    const invoice: UsdtInvoiceRecord = {
      id,
      orderId,
      amountUsdt,
      tokenSymbol: network.tokenSymbol,
      network: network.id,
      networkName: network.name,
      contractAddress: network.contractAddress,
      recipientAddress,
      customerEmail,
      description,
      callbackUrl: callbackUrl || undefined,
      status: 'pending',
      paymentUri,
      explorerAddressUrl: `${network.explorerAddressBase}${recipientAddress}`,
      createdAt: new Date(now).toISOString(),
      expiresAt,
    };

    usdtInvoices.unshift(invoice);
    if (usdtInvoices.length > 100) usdtInvoices.length = 100;
    persistRegistry(true);

    return res.status(201).json({
      success: true,
      invoice,
    });
  });

  router.post('/v1/usdt/verify-tx', requireGatewayAuth, async (req: Request, res: Response) => {
    const rawTxInput = String(req.body?.txHash || '').trim();
    const hexMatch = rawTxInput.match(/\b(?:0x)?[0-9a-fA-F]{64}\b/);
    const solSigMatch = rawTxInput.match(/\b[1-9A-HJ-NP-Za-km-z]{64,96}\b/);

    const invoiceId = req.body?.invoiceId ? String(req.body.invoiceId).trim() : '';
    const linkedInvoice = invoiceId ? usdtInvoices.find((i) => i.id === invoiceId) : undefined;

    const networkId = String(req.body?.network || linkedInvoice?.network || 'tron-trc20');
    const network = getNetworkConfig(networkId);
    if (!network) {
      return res.status(400).json({ success: false, error: `Unsupported network: ${networkId}` });
    }

    const txHash =
      network.family === 'sol'
        ? (SOL_TX_REGEX.test(rawTxInput)
            ? rawTxInput
            : solSigMatch && (rawTxInput.includes('http') || rawTxInput.includes('/') || rawTxInput.includes(' '))
            ? solSigMatch[0]
            : rawTxInput)
        : (TX_HASH_REGEX.test(rawTxInput)
            ? rawTxInput
            : hexMatch && (rawTxInput.includes('http') || rawTxInput.includes('/') || rawTxInput.includes(' '))
            ? hexMatch[0]
            : rawTxInput);

    const isValidSig = network.family === 'sol' ? SOL_TX_REGEX.test(txHash) : TX_HASH_REGEX.test(txHash);
    if (!isValidSig) {
      if (
        EVM_ADDR_REGEX.test(rawTxInput) ||
        TRON_ADDR_REGEX.test(rawTxInput) ||
        BTC_ADDR_REGEX.test(rawTxInput) ||
        (SOL_ADDR_REGEX.test(rawTxInput) && rawTxInput.length <= 44)
      ) {
        return res.status(400).json({
          success: false,
          error:
            network.family === 'sol'
              ? 'You entered a Solana wallet address, not a transaction signature. Paste the Base58 Tx Signature generated after sending BC.'
              : `You entered a wallet address, not a transaction hash. Paste the 64-hex-char TxHash/TxID generated after sending ${network.tokenSymbol}.`,
        });
      }
      if (rawTxInput.startsWith('inv_usdt_') || rawTxInput.startsWith('inv_btc_') || rawTxInput.startsWith('inv_bc_')) {
        return res.status(400).json({
          success: false,
          error: 'You entered an Invoice ID in the TxHash field. Paste the blockchain TxHash/Signature instead.',
        });
      }
      return res.status(400).json({
        success: false,
        error:
          network.family === 'sol'
            ? 'Invalid Solana transaction signature format. Expected a Base58 signature (typically 87–88 characters).'
            : 'Invalid transaction hash format. Expected 64 hex characters (with optional 0x prefix).',
      });
    }

    const expectedRecipient = req.body?.expectedRecipient
      ? String(req.body.expectedRecipient).trim()
      : linkedInvoice?.recipientAddress;
    const minAmountUsdt =
      typeof req.body?.minAmountUsdt === 'number'
        ? req.body.minAmountUsdt
        : linkedInvoice?.amountUsdt;

    const verification = await verifyOnChainUsdtTransaction({
      network,
      txHash,
      expectedRecipient,
      minAmountUsdt,
    });

    if (linkedInvoice) {
      linkedInvoice.txHash = verification.txHash;
      linkedInvoice.fromAddress = verification.fromAddress;
      linkedInvoice.verifiedAmountUsdt = verification.amountUsdt;
      linkedInvoice.confirmations = verification.confirmations;
      linkedInvoice.blockNumber = verification.blockNumber;

      if (verification.verified) {
        linkedInvoice.status = 'paid';
        linkedInvoice.paidAt = new Date().toISOString();

        options.onVerifiedUsdtPayment({
          invoiceId: linkedInvoice.id,
          txHash: verification.txHash,
          network: network.id,
          amountUsdt: verification.amountUsdt || linkedInvoice.amountUsdt,
          tokenSymbol: network.tokenSymbol,
          customerEmail: linkedInvoice.customerEmail,
          description: linkedInvoice.description,
          fromAddress: verification.fromAddress,
          toAddress: verification.toAddress,
          explorerUrl: verification.explorerUrl,
        });

        if (linkedInvoice.callbackUrl) {
          linkedInvoice.webhookStatus = await dispatchSignedWebhook(linkedInvoice.callbackUrl, {
            event: `${network.tokenSymbol.toLowerCase()}.payment.confirmed`,
            invoiceId: linkedInvoice.id,
            orderId: linkedInvoice.orderId,
            network: network.id,
            tokenSymbol: network.tokenSymbol,
            txHash: verification.txHash,
            amountUsdt: verification.amountUsdt,
            fromAddress: verification.fromAddress,
            toAddress: verification.toAddress,
            confirmations: verification.confirmations,
            verifiedAt: linkedInvoice.paidAt,
          });
        } else {
          linkedInvoice.webhookStatus = 'not_configured';
        }
      } else if (verification.status === 'underpaid') {
        linkedInvoice.status = 'underpaid';
      }
      persistRegistry(true);
    } else if (verification.verified) {
      // Standalone real tx verification also records into transaction ledger
      options.onVerifiedUsdtPayment({
        invoiceId: `${network.tokenSymbol.toLowerCase()}_${verification.txHash.slice(0, 10)}`,
        txHash: verification.txHash,
        network: network.id,
        amountUsdt: verification.amountUsdt || 0,
        tokenSymbol: network.tokenSymbol,
        customerEmail: String(req.body?.customerEmail || `crypto-payer@onchain.${network.tokenSymbol.toLowerCase()}`),
        description: `Verified On-Chain ${network.tokenSymbol} (${network.shortName})`,
        fromAddress: verification.fromAddress,
        toAddress: verification.toAddress,
        explorerUrl: verification.explorerUrl,
      });
    }

    return res.json({
      success: verification.verified,
      verification,
      invoice: linkedInvoice || null,
    });
  });

  return router;
}
