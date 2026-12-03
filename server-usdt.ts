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
  family: 'tron' | 'evm';
  tokenSymbol: string;
  contractAddress: string;
  decimals: number;
  chainId?: number;
  isTestnet: boolean;
  nativeSymbol: string;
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
  status: 'confirmed' | 'underpaid' | 'recipient_mismatch' | 'not_usdt_transfer' | 'failed_on_chain' | 'not_found' | 'rpc_error';
  network: string;
  networkName: string;
  txHash: string;
  fromAddress?: string;
  toAddress?: string;
  amountUsdt?: number;
  contractAddress?: string;
  blockNumber?: number;
  confirmations?: number;
  timestampIso?: string;
  explorerUrl: string;
  message: string;
}

export interface VerifiedUsdtPaymentCallback {
  invoiceId: string;
  txHash: string;
  network: string;
  amountUsdt: number;
  customerEmail: string;
  description: string;
  fromAddress?: string;
  toAddress?: string;
  explorerUrl: string;
}

const REGISTRY_FILE_PATH = path.join(os.tmpdir(), 'usdt-gateway-registry.json');

const gatewayKeys: StoredGatewayApiKey[] = [];
const usdtInvoices: UsdtInvoiceRecord[] = [];
const webhookSecretFallback = crypto.randomBytes(32).toString('hex');

const merchantWalletConfig: {
  tronAddress: string;
  evmAddress: string;
  defaultWebhookUrl: string;
} = {
  tronAddress: '',
  evmAddress: '',
  defaultWebhookUrl: '',
};

interface PersistedRegistryShape {
  keys?: StoredGatewayApiKey[];
  wallets?: {
    tronAddress?: string;
    evmAddress?: string;
    defaultWebhookUrl?: string;
  };
  invoices?: UsdtInvoiceRecord[];
}

function loadPersistedRegistry() {
  try {
    if (!fs.existsSync(REGISTRY_FILE_PATH)) return;
    const raw = fs.readFileSync(REGISTRY_FILE_PATH, 'utf8');
    if (!raw.trim()) return;
    const parsed = JSON.parse(raw) as PersistedRegistryShape;

    if (Array.isArray(parsed.keys)) {
      gatewayKeys.length = 0;
      for (const item of parsed.keys.slice(0, 25)) {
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
      keys: gatewayKeys.slice(0, 25),
      wallets: merchantWalletConfig,
      invoices: usdtInvoices.slice(0, 100),
    };
    fs.writeFileSync(REGISTRY_FILE_PATH, JSON.stringify(payload, null, 2), { mode: 0o600 });
  } catch (err) {
    console.warn('Unable to persist USDT gateway registry:', (err as any)?.message || err);
  }
}

loadPersistedRegistry();

const ERC20_TRANSFER_TOPIC = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
const TRON_ADDR_REGEX = /^T[1-9A-HJ-NP-Za-km-z]{33}$/;
const EVM_ADDR_REGEX = /^0x[0-9a-fA-F]{40}$/;
const TX_HASH_REGEX = /^(0x)?[0-9a-fA-F]{64}$/;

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

function getNetworkConfig(networkId: string): UsdtNetworkConfig | undefined {
  return USDT_NETWORKS.find((n) => n.id === networkId);
}

function formatTokenUnits(rawBigInt: bigint, decimals: number): number {
  const divisor = 10n ** BigInt(decimals);
  const whole = rawBigInt / divisor;
  const frac = rawBigInt % divisor;
  const fracStr = frac.toString().padStart(decimals, '0').slice(0, 6);
  const num = Number(`${whole.toString()}.${fracStr}`);
  return Math.round(num * 1000000) / 1000000;
}

function normalizeWalletInput(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  if (TRON_ADDR_REGEX.test(trimmed)) return trimmed;
  if (EVM_ADDR_REGEX.test(trimmed)) return trimmed;

  const evmMatch = trimmed.match(/\b0x[0-9a-fA-F]{40}\b/);
  const tronMatch = trimmed.match(/\bT[1-9A-HJ-NP-Za-km-z]{33}\b/);

  if (evmMatch && !tronMatch) return evmMatch[0];
  if (tronMatch && !evmMatch) return tronMatch[0];
  if (tronMatch && (trimmed.includes('tron') || trimmed.includes(':'))) return tronMatch[0];
  if (evmMatch && (trimmed.includes('scan') || trimmed.includes('http') || trimmed.includes(':'))) return evmMatch[0];
  return trimmed;
}

function isValidAddressForNetwork(address: string, network: UsdtNetworkConfig): boolean {
  if (!address || typeof address !== 'string') return false;
  const trimmed = address.trim();
  if (network.family === 'tron') return TRON_ADDR_REGEX.test(trimmed);
  return EVM_ADDR_REGEX.test(trimmed);
}

// SSRF protection for merchant-supplied webhook callback URLs
function validateSafePublicWebhookUrl(rawUrl: string): { valid: boolean; reason?: string; parsed?: URL } {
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
      const json = await response.json();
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
  if (network.family === 'tron') {
    // 1. Try TronScan Account V2 API (returns clean TRC-20 token list + TRX)
    try {
      const res = await fetch(`https://apilist.tronscanapi.com/api/accountv2?address=${encodeURIComponent(trimmed)}`, {
        signal: AbortSignal.timeout(7000),
      });
      if (res.ok) {
        const data = await res.json();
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
    } catch (_e) {
      // Fallback to TronGrid
    }

    const tgRes = await fetch(`https://api.trongrid.io/v1/accounts/${encodeURIComponent(trimmed)}`, {
      signal: AbortSignal.timeout(7000),
    });
    if (!tgRes.ok) {
      throw new Error(`TronGrid API HTTP ${tgRes.status}`);
    }
    const tgJson = await tgRes.json();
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

  // EVM balanceOf(address) + eth_getBalance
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

  if (network.family === 'tron') {
    try {
      const res = await fetch(
        `https://api.trongrid.io/v1/accounts/${encodeURIComponent(trimmed)}/transactions/trc20?limit=10&contract_address=${encodeURIComponent(network.contractAddress)}`,
        { signal: AbortSignal.timeout(7000) }
      );
      if (res.ok) {
        const json = await res.json();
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

    const tsRes = await fetch(
      `https://apilist.tronscanapi.com/api/token_trc20/transfers?limit=10&relatedAddress=${encodeURIComponent(trimmed)}&contract_address=${encodeURIComponent(network.contractAddress)}`,
      { signal: AbortSignal.timeout(7000) }
    );
    if (tsRes.ok) {
      const tsJson = await tsRes.json();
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
    return { transfers: [], source: 'tron_unavailable' };
  }

  // 1. EVM: Etherscan V2 Unified API when ETHERSCAN_API_KEY is configured in environment
  const etherscanKey = process.env.ETHERSCAN_API_KEY?.trim();
  if (etherscanKey && network.chainId) {
    try {
      const url = `https://api.etherscan.io/v2/api?chainid=${network.chainId}&module=account&action=tokentx&contractaddress=${encodeURIComponent(network.contractAddress)}&address=${encodeURIComponent(trimmed)}&page=1&offset=10&sort=desc&apikey=${encodeURIComponent(etherscanKey)}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (res.ok) {
        const json = await res.json();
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
        const json = await res.json();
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

async function verifyOnChainUsdtTransaction(params: {
  network: UsdtNetworkConfig;
  txHash: string;
  expectedRecipient?: string;
  minAmountUsdt?: number;
}): Promise<UsdtTxVerificationResult> {
  const { network, expectedRecipient, minAmountUsdt } = params;
  const cleanHash = params.txHash.trim();
  const explorerUrl = `${network.explorerTxBase}${cleanHash}`;

  if (network.family === 'tron') {
    const bareHash = cleanHash.replace(/^0x/i, '');
    try {
      // Query TronScan transaction-info (returns decoded trc20TransferInfo + confirmation state)
      const tsRes = await fetch(`https://apilist.tronscanapi.com/api/transaction-info?hash=${encodeURIComponent(bareHash)}`, {
        signal: AbortSignal.timeout(8000),
      });

      if (tsRes.ok) {
        const tx = await tsRes.json();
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
        signal: AbortSignal.timeout(8000),
      });
      if (!tgEventsRes.ok) {
        return {
          verified: false,
          status: 'rpc_error',
          network: network.id,
          networkName: network.name,
          txHash: bareHash,
          explorerUrl,
          message: `TRON explorer returned HTTP ${tgEventsRes.status}.`,
        };
      }
      const tgData = await tgEventsRes.json();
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
      const fromAddr = String(transferEvent.result?.from || '');
      const toAddr = String(transferEvent.result?.to || '');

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
      return {
        verified: false,
        status: 'not_found',
        network: network.id,
        networkName: network.name,
        txHash: evmHash,
        explorerUrl: evmExplorerUrl,
        message: `Transaction not found or still pending on ${network.name}.`,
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

async function dispatchSignedWebhook(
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

function authenticateGatewayRequest(req: Request): {
  authorized: boolean;
  keyRecord?: StoredGatewayApiKey;
  mode?: 'live' | 'test';
  name?: string;
} {
  const authHeader = String(req.headers['authorization'] || '').trim();
  const bearer = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : '';
  const gatewayHeaderKey = String(req.headers['x-gateway-api-key'] || '').trim();
  const standardApiKey = String(req.headers['x-api-key'] || '').trim();
  const candidate = bearer || gatewayHeaderKey || standardApiKey;

  if (!candidate) {
    return { authorized: false };
  }

  const candidateHash = sha256Hex(candidate);

  // Check optional server env CUSTOM_GATEWAY_API_KEY
  const envKey = process.env.CUSTOM_GATEWAY_API_KEY?.trim();
  if (envKey) {
    const envHash = sha256Hex(envKey);
    if (timingSafeHexEqual(candidateHash, envHash)) {
      return {
        authorized: true,
        mode: envKey.startsWith('gw_test_') ? 'test' : 'live',
        name: 'Environment Gateway Key',
      };
    }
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
    if (gatewayKeys.length > 25) gatewayKeys.length = 25;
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
    merchantWalletConfig.defaultWebhookUrl = defaultWebhookUrl;
    persistRegistry(true);

    return res.json({
      success: true,
      wallets: merchantWalletConfig,
      message: 'Merchant USDT wallet configuration saved.',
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

    const fallbackAddr = network.family === 'tron' ? merchantWalletConfig.tronAddress : merchantWalletConfig.evmAddress;
    const rawAddr = String(req.query.address || fallbackAddr || '').trim();
    const address = normalizeWalletInput(rawAddr);
    if (!isValidAddressForNetwork(address, network)) {
      const formatHint =
        network.family === 'tron'
          ? 'Must start with "T" and be 34 Base58 characters (e.g. TNXoiAJ3dct8Fjg4M9fkLFh9S2v9TXc32G), or save a TRON address in Merchant Wallets first.'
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

    const fallbackAddr = network.family === 'tron' ? merchantWalletConfig.tronAddress : merchantWalletConfig.evmAddress;
    const rawAddr = String(req.query.address || fallbackAddr || '').trim();
    const address = normalizeWalletInput(rawAddr);
    if (!isValidAddressForNetwork(address, network)) {
      const formatHint =
        network.family === 'tron'
          ? 'Must start with "T" and be 34 Base58 characters.'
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
        error: err?.message || `Failed to load recent USDT transfers on ${network.name}.`,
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

    const amountUsdt = Math.round((Number(req.body?.amountUsdt) || 0) * 1000000) / 1000000;
    if (!Number.isFinite(amountUsdt) || amountUsdt <= 0) {
      return res.status(400).json({ success: false, error: 'amountUsdt must be greater than 0.' });
    }

    const defaultAddr = network.family === 'tron' ? merchantWalletConfig.tronAddress : merchantWalletConfig.evmAddress;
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

    const id = `inv_usdt_${crypto.randomBytes(6).toString('hex')}`;
    const orderId = String(req.body?.orderId || `ORD-${Date.now().toString().slice(-6)}`).trim();
    const customerEmail = String(req.body?.customerEmail || 'customer@example.com').trim();
    const description = String(req.body?.description || `${amountUsdt} USDT Payment (${network.shortName})`).trim();
    const now = Date.now();
    const expiresAt = new Date(now + 30 * 60 * 1000).toISOString();

    const paymentUri =
      network.family === 'tron'
        ? `tron:${recipientAddress}?amount=${amountUsdt}&token=${network.contractAddress}`
        : `ethereum:${network.contractAddress}@${network.chainId}/transfer?address=${recipientAddress}&uint256=${Math.round(amountUsdt * 10 ** Math.min(6, network.decimals))}`;

    const invoice: UsdtInvoiceRecord = {
      id,
      orderId,
      amountUsdt,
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
    const txMatch = rawTxInput.match(/\b(?:0x)?[0-9a-fA-F]{64}\b/);
    const txHash = TX_HASH_REGEX.test(rawTxInput)
      ? rawTxInput
      : txMatch && (rawTxInput.includes('http') || rawTxInput.includes('/') || rawTxInput.includes(' '))
      ? txMatch[0]
      : rawTxInput;

    const invoiceId = req.body?.invoiceId ? String(req.body.invoiceId).trim() : '';
    const linkedInvoice = invoiceId ? usdtInvoices.find((i) => i.id === invoiceId) : undefined;

    const networkId = String(req.body?.network || linkedInvoice?.network || 'tron-trc20');
    const network = getNetworkConfig(networkId);
    if (!network) {
      return res.status(400).json({ success: false, error: `Unsupported network: ${networkId}` });
    }

    if (!TX_HASH_REGEX.test(txHash)) {
      if (EVM_ADDR_REGEX.test(rawTxInput) || TRON_ADDR_REGEX.test(rawTxInput)) {
        return res.status(400).json({
          success: false,
          error: 'You entered a wallet address (42/34 chars), not a transaction hash. Paste the 64-hex-char TxHash/TxID generated after sending USDT.',
        });
      }
      if (rawTxInput.startsWith('inv_usdt_')) {
        return res.status(400).json({
          success: false,
          error: 'You entered an Invoice ID in the TxHash field. Paste the 64-hex-char blockchain TxHash instead.',
        });
      }
      return res.status(400).json({
        success: false,
        error: 'Invalid transaction hash format. Expected 64 hex characters (with optional 0x prefix).',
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
          customerEmail: linkedInvoice.customerEmail,
          description: linkedInvoice.description,
          fromAddress: verification.fromAddress,
          toAddress: verification.toAddress,
          explorerUrl: verification.explorerUrl,
        });

        if (linkedInvoice.callbackUrl) {
          linkedInvoice.webhookStatus = await dispatchSignedWebhook(linkedInvoice.callbackUrl, {
            event: 'usdt.payment.confirmed',
            invoiceId: linkedInvoice.id,
            orderId: linkedInvoice.orderId,
            network: network.id,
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
        invoiceId: `usdt_${verification.txHash.slice(0, 10)}`,
        txHash: verification.txHash,
        network: network.id,
        amountUsdt: verification.amountUsdt || 0,
        customerEmail: String(req.body?.customerEmail || 'crypto-payer@onchain.usdt'),
        description: `Verified On-Chain USDT (${network.shortName})`,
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
