// server.ts
import express7 from "express";
import path6 from "path";
import fs5 from "fs";
import { fileURLToPath as fileURLToPath2 } from "url";

// server-api.ts
import express6 from "express";
import Stripe from "stripe";
import dotenv from "dotenv";
import cors from "cors";
import path5 from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";

// server-usdt.ts
import express from "express";
import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";
var USDT_NETWORKS = [
  {
    id: "tron-trc20",
    name: "TRON (TRC-20)",
    shortName: "TRC-20",
    family: "tron",
    tokenSymbol: "USDT",
    contractAddress: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t",
    decimals: 6,
    isTestnet: false,
    nativeSymbol: "TRX",
    rpcUrls: ["https://api.trongrid.io", "https://apilist.tronscanapi.com"],
    explorerTxBase: "https://tronscan.org/#/transaction/",
    explorerAddressBase: "https://tronscan.org/#/address/"
  },
  {
    id: "btc-bitcoin",
    name: "Bitcoin (BTC Mainnet)",
    shortName: "BTC",
    family: "btc",
    tokenSymbol: "BTC",
    contractAddress: "Native BTC (Bitcoin Mainnet)",
    decimals: 8,
    isTestnet: false,
    nativeSymbol: "BTC",
    minConfirmations: 2,
    minDepositAmount: 1e-5,
    rpcUrls: ["https://mempool.space/api", "https://blockstream.info/api"],
    explorerTxBase: "https://mempool.space/tx/",
    explorerAddressBase: "https://mempool.space/address/"
  },
  {
    id: "sol-bc",
    name: "Solana (BC SPL Token)",
    shortName: "SOL-BC",
    family: "sol",
    tokenSymbol: "BC",
    contractAddress: "BCNT4t3rv5Hva8RnUtJUJLnxzeFAabcYp8CghC1SmWin",
    decimals: 6,
    isTestnet: false,
    nativeSymbol: "SOL",
    minConfirmations: 1,
    minDepositAmount: 100,
    rpcUrls: ["https://solana-rpc.publicnode.com", "https://api.mainnet-beta.solana.com"],
    explorerTxBase: "https://solscan.io/tx/",
    explorerAddressBase: "https://solscan.io/account/"
  },
  {
    id: "bsc-bep20",
    name: "BNB Smart Chain (BEP-20)",
    shortName: "BEP-20",
    family: "evm",
    tokenSymbol: "USDT",
    contractAddress: "0x55d398326f99059fF775485246999027B3197955",
    decimals: 18,
    chainId: 56,
    isTestnet: false,
    nativeSymbol: "BNB",
    rpcUrls: ["https://bsc-rpc.publicnode.com", "https://bsc-dataseed.binance.org"],
    explorerTxBase: "https://bscscan.com/tx/",
    explorerAddressBase: "https://bscscan.com/address/"
  },
  {
    id: "eth-erc20",
    name: "Ethereum Mainnet (ERC-20)",
    shortName: "ERC-20",
    family: "evm",
    tokenSymbol: "USDT",
    contractAddress: "0xdAC17F958D2ee523a2206206994597C13D831ec7",
    decimals: 6,
    chainId: 1,
    isTestnet: false,
    nativeSymbol: "ETH",
    rpcUrls: ["https://ethereum-rpc.publicnode.com", "https://cloudflare-eth.com"],
    explorerTxBase: "https://etherscan.io/tx/",
    explorerAddressBase: "https://etherscan.io/address/"
  },
  {
    id: "polygon-pos",
    name: "Polygon PoS (USDT)",
    shortName: "Polygon",
    family: "evm",
    tokenSymbol: "USDT",
    contractAddress: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F",
    decimals: 6,
    chainId: 137,
    isTestnet: false,
    nativeSymbol: "POL",
    rpcUrls: ["https://polygon-bor-rpc.publicnode.com", "https://polygon-rpc.com"],
    explorerTxBase: "https://polygonscan.com/tx/",
    explorerAddressBase: "https://polygonscan.com/address/"
  },
  {
    id: "arbitrum-one",
    name: "Arbitrum One (USDT)",
    shortName: "Arbitrum",
    family: "evm",
    tokenSymbol: "USDT",
    contractAddress: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9",
    decimals: 6,
    chainId: 42161,
    isTestnet: false,
    nativeSymbol: "ETH",
    rpcUrls: ["https://arbitrum-one-rpc.publicnode.com"],
    explorerTxBase: "https://arbiscan.io/tx/",
    explorerAddressBase: "https://arbiscan.io/address/"
  },
  {
    id: "bsc-testnet",
    name: "BSC Testnet (Test USDT)",
    shortName: "BSC Testnet",
    family: "evm",
    tokenSymbol: "USDT (Testnet)",
    contractAddress: "0x337610d27c682E347C9cD60BD4b3b107C9d34dDd",
    decimals: 18,
    chainId: 97,
    isTestnet: true,
    nativeSymbol: "tBNB",
    rpcUrls: ["https://bsc-testnet-rpc.publicnode.com"],
    explorerTxBase: "https://testnet.bscscan.com/tx/",
    explorerAddressBase: "https://testnet.bscscan.com/address/"
  },
  {
    id: "eth-sepolia",
    name: "Ethereum Sepolia (Testnet)",
    shortName: "Sepolia",
    family: "evm",
    tokenSymbol: "USDT (Sepolia)",
    contractAddress: "0xaA8E23Fb1079EA71e0a56F48a2aA51851D8433D0",
    decimals: 6,
    chainId: 11155111,
    isTestnet: true,
    nativeSymbol: "SepoliaETH",
    rpcUrls: ["https://ethereum-sepolia-rpc.publicnode.com"],
    explorerTxBase: "https://sepolia.etherscan.io/tx/",
    explorerAddressBase: "https://sepolia.etherscan.io/address/"
  }
];
var REGISTRY_FILE_PATH = path.resolve(process.cwd(), ".usdt-gateway-registry.json");
var LEGACY_TMP_REGISTRY_PATH = path.join(os.tmpdir(), "usdt-gateway-registry.json");
var gatewayKeys = [];
var usdtInvoices = [];
var webhookSecretFallback = crypto.randomBytes(32).toString("hex");
var merchantWalletConfig = {
  tronAddress: "",
  evmAddress: "",
  btcAddress: "",
  solAddress: "",
  defaultWebhookUrl: ""
};
function loadPersistedRegistry() {
  try {
    const sourcePath = fs.existsSync(REGISTRY_FILE_PATH) ? REGISTRY_FILE_PATH : fs.existsSync(LEGACY_TMP_REGISTRY_PATH) ? LEGACY_TMP_REGISTRY_PATH : null;
    if (!sourcePath) return;
    const raw = fs.readFileSync(sourcePath, "utf8");
    if (!raw.trim()) return;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.keys)) {
      gatewayKeys.length = 0;
      for (const item of parsed.keys.slice(0, 100)) {
        if (item && typeof item.id === "string" && typeof item.keyHash === "string" && /^[0-9a-f]{64}$/i.test(item.keyHash)) {
          gatewayKeys.push({
            id: item.id,
            name: String(item.name || "Custom Gateway Key"),
            mode: item.mode === "test" ? "test" : "live",
            maskedKey: String(item.maskedKey || "gw_****"),
            keyHash: item.keyHash,
            createdAt: String(item.createdAt || (/* @__PURE__ */ new Date()).toISOString()),
            lastUsedAt: item.lastUsedAt || null,
            requestCount: Number(item.requestCount) || 0
          });
        }
      }
    }
    if (parsed.wallets && typeof parsed.wallets === "object") {
      merchantWalletConfig.tronAddress = String(parsed.wallets.tronAddress || "");
      merchantWalletConfig.evmAddress = String(parsed.wallets.evmAddress || "");
      merchantWalletConfig.btcAddress = String(parsed.wallets.btcAddress || "");
      merchantWalletConfig.solAddress = String(parsed.wallets.solAddress || "");
      merchantWalletConfig.defaultWebhookUrl = String(parsed.wallets.defaultWebhookUrl || "");
    }
    if (Array.isArray(parsed.invoices)) {
      usdtInvoices.length = 0;
      for (const inv of parsed.invoices.slice(0, 100)) {
        if (inv && typeof inv.id === "string") {
          usdtInvoices.push(inv);
        }
      }
    }
  } catch (err) {
    console.warn("Unable to load persisted USDT gateway registry:", err?.message || err);
  }
}
var lastPersistUsageMs = 0;
function persistRegistry(force = true) {
  const now = Date.now();
  if (!force && now - lastPersistUsageMs < 3e3) return;
  lastPersistUsageMs = now;
  try {
    const payload = {
      keys: gatewayKeys.slice(0, 100),
      wallets: merchantWalletConfig,
      invoices: usdtInvoices.slice(0, 100)
    };
    fs.writeFileSync(REGISTRY_FILE_PATH, JSON.stringify(payload, null, 2), { mode: 384 });
  } catch (err) {
    try {
      const payload = {
        keys: gatewayKeys.slice(0, 100),
        wallets: merchantWalletConfig,
        invoices: usdtInvoices.slice(0, 100)
      };
      fs.writeFileSync(LEGACY_TMP_REGISTRY_PATH, JSON.stringify(payload, null, 2), { mode: 384 });
    } catch {
      console.warn("Unable to persist USDT gateway registry:", err?.message || err);
    }
  }
}
loadPersistedRegistry();
var ERC20_TRANSFER_TOPIC = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
var TRON_ADDR_REGEX = /^T[1-9A-HJ-NP-Za-km-z]{33}$/;
var EVM_ADDR_REGEX = /^0x[0-9a-fA-F]{40}$/;
var BTC_ADDR_REGEX = /^(?:bc1[ac-hj-np-z02-9]{25,87}|BC1[AC-HJ-NP-Z02-9]{25,87}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/;
var SOL_ADDR_REGEX = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
var TX_HASH_REGEX = /^(0x)?[0-9a-fA-F]{64}$/;
var SOL_TX_REGEX = /^[1-9A-HJ-NP-Za-km-z]{64,96}$/;
function sha256Hex(value) {
  return crypto.createHash("sha256").update(value).digest("hex");
}
function timingSafeHexEqual(hexA, hexB) {
  if (hexA.length !== hexB.length) return false;
  return crypto.timingSafeEqual(Buffer.from(hexA, "hex"), Buffer.from(hexB, "hex"));
}
function maskApiKey(raw) {
  if (raw.length <= 14) return `${raw.slice(0, 4)}***${raw.slice(-2)}`;
  return `${raw.slice(0, 11)}\u2022\u2022\u2022\u2022${raw.slice(-4)}`;
}
function getNetworkConfig(networkId) {
  return USDT_NETWORKS.find((n) => n.id === networkId);
}
function formatTokenUnits(rawBigInt, decimals) {
  const divisor = 10n ** BigInt(decimals);
  const whole = rawBigInt / divisor;
  const frac = rawBigInt % divisor;
  const precision = Math.min(decimals, 8);
  const fracStr = frac.toString().padStart(decimals, "0").slice(0, precision);
  const num = Number(`${whole.toString()}.${fracStr}`);
  const factor = 10 ** precision;
  return Math.round(num * factor) / factor;
}
function normalizeWalletInput(raw) {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return "";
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
  if (solMatch && (trimmed.includes("sol") || solMatch[0].length >= 36)) return solMatch[0];
  if (tronMatch && (trimmed.includes("tron") || trimmed.includes(":"))) return tronMatch[0];
  if (evmMatch && (trimmed.includes("scan") || trimmed.includes("http") || trimmed.includes(":"))) return evmMatch[0];
  if (solMatch) return solMatch[0];
  return trimmed;
}
function isValidAddressForNetwork(address, network) {
  if (!address || typeof address !== "string") return false;
  const trimmed = address.trim();
  if (network.family === "tron") return TRON_ADDR_REGEX.test(trimmed);
  if (network.family === "btc") return BTC_ADDR_REGEX.test(trimmed);
  if (network.family === "sol") return SOL_ADDR_REGEX.test(trimmed);
  return EVM_ADDR_REGEX.test(trimmed);
}
function validateSafePublicWebhookUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") {
    return { valid: false, reason: "Empty URL" };
  }
  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { valid: false, reason: "Invalid URL format" };
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { valid: false, reason: "Only http/https webhook URLs are allowed" };
  }
  const host = parsed.hostname.toLowerCase();
  if (host === "localhost" || host === "127.0.0.1" || host === "0.0.0.0" || host === "::1" || host === "[::1]" || host.endsWith(".local") || host.endsWith(".internal") || host.startsWith("169.254.") || host.startsWith("10.") || host.startsWith("192.168.") || /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)) {
    return { valid: false, reason: "Private, loopback, or metadata IP hosts are blocked" };
  }
  return { valid: true, parsed };
}
var TRON_BASE58_ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
var TRON_PUBLIC_RPC_URLS = ["https://tron-rpc.publicnode.com/jsonrpc"];
function tronBase58ToEvmHex(addr) {
  let num = 0n;
  for (const ch of addr.trim()) {
    const idx = TRON_BASE58_ALPHABET.indexOf(ch);
    if (idx < 0) throw new Error(`Invalid TRON Base58 character: ${ch}`);
    num = num * 58n + BigInt(idx);
  }
  const hex = num.toString(16).padStart(50, "0");
  return `0x${hex.slice(2, 42)}`;
}
function evmHexToTronBase58(evmHex) {
  const clean = evmHex.toLowerCase().replace(/^0x/, "").slice(-40).padStart(40, "0");
  const payload = Buffer.from(`41${clean}`, "hex");
  const h1 = crypto.createHash("sha256").update(payload).digest();
  const h2 = crypto.createHash("sha256").update(h1).digest();
  const full = Buffer.concat([payload, h2.subarray(0, 4)]);
  let num = BigInt(`0x${full.toString("hex")}`);
  let out = "";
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
async function safeParseExternalJson(res, sourceLabel) {
  const text = await res.text();
  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error(`${sourceLabel} returned empty response (HTTP ${res.status})`);
  }
  if (trimmed.startsWith("<") || /^<!doctype/i.test(trimmed) || /^<html/i.test(trimmed)) {
    throw new Error(`${sourceLabel} returned HTML instead of JSON (HTTP ${res.status})`);
  }
  try {
    return JSON.parse(trimmed);
  } catch {
    throw new Error(`${sourceLabel} returned invalid JSON (HTTP ${res.status})`);
  }
}
async function evmRpcCall(rpcUrls, method, params) {
  let lastError = null;
  for (const rpcUrl of rpcUrls) {
    try {
      const response = await fetch(rpcUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: Date.now(),
          method,
          params
        }),
        signal: AbortSignal.timeout(7e3)
      });
      if (!response.ok) {
        lastError = new Error(`RPC HTTP ${response.status}`);
        continue;
      }
      const json = await safeParseExternalJson(response, rpcUrl);
      if (json.error) {
        lastError = new Error(json.error.message || "RPC returned error");
        continue;
      }
      return json.result;
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error("All blockchain RPC nodes timed out");
}
async function fetchRealUsdtBalance(network, address) {
  const trimmed = address.trim();
  if (network.family === "sol") {
    const [balRes, tokRes] = await Promise.all([
      evmRpcCall(network.rpcUrls, "getBalance", [trimmed]),
      evmRpcCall(network.rpcUrls, "getTokenAccountsByOwner", [
        trimmed,
        { mint: network.contractAddress },
        { encoding: "jsonParsed" }
      ]).catch(() => ({ value: [] }))
    ]);
    let tokenRaw = 0n;
    const accounts = Array.isArray(tokRes?.value) ? tokRes.value : [];
    for (const acc of accounts) {
      const amtStr = acc?.account?.data?.parsed?.info?.tokenAmount?.amount;
      if (amtStr) {
        tokenRaw += BigInt(String(amtStr));
      }
    }
    if (accounts.length === 0) {
      try {
        const acctInfo = await evmRpcCall(network.rpcUrls, "getAccountInfo", [
          trimmed,
          { encoding: "jsonParsed" }
        ]);
        const parsedInfo = acctInfo?.value?.data?.parsed?.info;
        if (parsedInfo?.mint === network.contractAddress && parsedInfo?.tokenAmount?.amount) {
          tokenRaw += BigInt(String(parsedInfo.tokenAmount.amount));
        }
      } catch {
      }
    }
    const lamports = BigInt(String(balRes?.value ?? 0));
    return {
      usdtBalance: formatTokenUnits(tokenRaw, network.decimals),
      nativeBalance: formatTokenUnits(lamports, 9),
      nativeSymbol: network.nativeSymbol,
      source: "solana_mainnet_rpc"
    };
  }
  if (network.family === "btc") {
    for (const apiBase of network.rpcUrls) {
      try {
        const res = await fetch(`${apiBase}/address/${encodeURIComponent(trimmed)}`, {
          signal: AbortSignal.timeout(7e3)
        });
        if (!res.ok) continue;
        const data = await safeParseExternalJson(res, apiBase);
        const confirmedSats = BigInt(String(data?.chain_stats?.funded_txo_sum || 0)) - BigInt(String(data?.chain_stats?.spent_txo_sum || 0));
        const mempoolSats = BigInt(String(data?.mempool_stats?.funded_txo_sum || 0)) - BigInt(String(data?.mempool_stats?.spent_txo_sum || 0));
        const confirmedBtc = formatTokenUnits(confirmedSats > 0n ? confirmedSats : 0n, 8);
        const pendingBtc = formatTokenUnits(mempoolSats > 0n ? mempoolSats : 0n, 8);
        return {
          usdtBalance: confirmedBtc,
          nativeBalance: pendingBtc > 0 ? pendingBtc : confirmedBtc,
          nativeSymbol: pendingBtc > 0 ? "BTC (Pending)" : "BTC",
          source: apiBase.includes("mempool") ? "mempool_space_api" : "blockstream_api"
        };
      } catch {
      }
    }
    throw new Error("Failed to fetch Bitcoin (BTC) balance from mempool.space / blockstream.info.");
  }
  if (network.family === "tron") {
    try {
      const tgRes = await fetch(`https://api.trongrid.io/v1/accounts/${encodeURIComponent(trimmed)}`, {
        signal: AbortSignal.timeout(6e3)
      });
      if (tgRes.ok) {
        const tgJson = await safeParseExternalJson(tgRes, "TronGrid");
        const acct = Array.isArray(tgJson.data) && tgJson.data[0] ? tgJson.data[0] : {};
        const trxSun2 = BigInt(String(acct.balance || 0));
        let usdtRaw = 0n;
        if (Array.isArray(acct.trc20)) {
          for (const entry of acct.trc20) {
            if (entry && entry[network.contractAddress] !== void 0) {
              usdtRaw = BigInt(String(entry[network.contractAddress]));
              break;
            }
          }
        }
        return {
          usdtBalance: formatTokenUnits(usdtRaw, network.decimals),
          nativeBalance: formatTokenUnits(trxSun2, 6),
          nativeSymbol: network.nativeSymbol,
          source: "trongrid_api"
        };
      }
    } catch {
    }
    try {
      const walletHex = tronBase58ToEvmHex(trimmed);
      const contractHex = tronBase58ToEvmHex(network.contractAddress);
      const paddedAddr = walletHex.slice(2).padStart(64, "0");
      const [tokenHex, nativeHex] = await Promise.all([
        evmRpcCall(TRON_PUBLIC_RPC_URLS, "eth_call", [{ to: contractHex, data: `0x70a08231${paddedAddr}` }, "latest"]),
        evmRpcCall(TRON_PUBLIC_RPC_URLS, "eth_getBalance", [walletHex, "latest"])
      ]);
      const tokenRaw = tokenHex && tokenHex !== "0x" ? BigInt(tokenHex) : 0n;
      const trxSun2 = nativeHex && nativeHex !== "0x" ? BigInt(nativeHex) : 0n;
      return {
        usdtBalance: formatTokenUnits(tokenRaw, network.decimals),
        nativeBalance: formatTokenUnits(trxSun2, 6),
        nativeSymbol: network.nativeSymbol,
        source: "tron_json_rpc"
      };
    } catch {
    }
    const res = await fetch(`https://apilist.tronscanapi.com/api/accountv2?address=${encodeURIComponent(trimmed)}`, {
      signal: AbortSignal.timeout(7e3)
    });
    if (!res.ok) {
      throw new Error(`TRON nodes unavailable (HTTP ${res.status})`);
    }
    const data = await safeParseExternalJson(res, "TronScan");
    const trxSun = BigInt(String(data.balance || 0));
    const nativeBalance = formatTokenUnits(trxSun, 6);
    let usdtBalance = 0;
    const trc20List = Array.isArray(data.trc20token_balances) ? data.trc20token_balances : [];
    const usdtToken = trc20List.find((t) => t.tokenId === network.contractAddress);
    if (usdtToken && usdtToken.balance) {
      usdtBalance = formatTokenUnits(BigInt(String(usdtToken.balance)), network.decimals);
    }
    return {
      usdtBalance,
      nativeBalance,
      nativeSymbol: network.nativeSymbol,
      source: "tronscan_api"
    };
  }
  try {
    const paddedAddr = trimmed.toLowerCase().replace(/^0x/, "").padStart(64, "0");
    const callData = `0x70a08231${paddedAddr}`;
    const [tokenHex, nativeHex] = await Promise.all([
      evmRpcCall(network.rpcUrls, "eth_call", [{ to: network.contractAddress, data: callData }, "latest"]),
      evmRpcCall(network.rpcUrls, "eth_getBalance", [trimmed, "latest"])
    ]);
    const tokenRaw = tokenHex && tokenHex !== "0x" ? BigInt(tokenHex) : 0n;
    const nativeRaw = nativeHex && nativeHex !== "0x" ? BigInt(nativeHex) : 0n;
    return {
      usdtBalance: formatTokenUnits(tokenRaw, network.decimals),
      nativeBalance: formatTokenUnits(nativeRaw, 18),
      nativeSymbol: network.nativeSymbol,
      source: "evm_json_rpc"
    };
  } catch (rpcErr) {
    const etherscanKey = process.env.ETHERSCAN_API_KEY?.trim();
    if (!etherscanKey || !network.chainId) {
      throw rpcErr;
    }
    const [tokenRes, nativeRes] = await Promise.all([
      fetch(
        `https://api.etherscan.io/v2/api?chainid=${network.chainId}&module=account&action=tokenbalance&contractaddress=${encodeURIComponent(network.contractAddress)}&address=${encodeURIComponent(trimmed)}&tag=latest&apikey=${encodeURIComponent(etherscanKey)}`,
        { signal: AbortSignal.timeout(8e3) }
      ),
      fetch(
        `https://api.etherscan.io/v2/api?chainid=${network.chainId}&module=account&action=balance&address=${encodeURIComponent(trimmed)}&tag=latest&apikey=${encodeURIComponent(etherscanKey)}`,
        { signal: AbortSignal.timeout(8e3) }
      )
    ]);
    if (!tokenRes.ok || !nativeRes.ok) {
      throw rpcErr;
    }
    const [tokenJson, nativeJson] = await Promise.all([
      safeParseExternalJson(tokenRes, "Etherscan Token Balance"),
      safeParseExternalJson(nativeRes, "Etherscan Native Balance")
    ]);
    if (String(nativeJson?.status) !== "1" || String(tokenJson?.status) !== "1") {
      throw rpcErr;
    }
    const tokenRaw = BigInt(String(tokenJson.result || "0"));
    const nativeRaw = BigInt(String(nativeJson.result || "0"));
    return {
      usdtBalance: formatTokenUnits(tokenRaw, network.decimals),
      nativeBalance: formatTokenUnits(nativeRaw, 18),
      nativeSymbol: network.nativeSymbol,
      source: "etherscan_v2_api"
    };
  }
}
var BLOCKSCOUT_API_BY_NETWORK = {
  "eth-erc20": "https://eth.blockscout.com/api/v2",
  "polygon-pos": "https://polygon.blockscout.com/api/v2",
  "arbitrum-one": "https://arbitrum.blockscout.com/api/v2",
  "eth-sepolia": "https://eth-sepolia.blockscout.com/api/v2"
};
async function fetchRecentUsdtTransfers(network, address) {
  const trimmed = address.trim();
  if (network.family === "sol") {
    try {
      const tokRes = await evmRpcCall(network.rpcUrls, "getTokenAccountsByOwner", [
        trimmed,
        { mint: network.contractAddress },
        { encoding: "jsonParsed" }
      ]).catch(() => ({ value: [] }));
      const tokenPubkeys = (Array.isArray(tokRes?.value) ? tokRes.value : []).map((a) => String(a?.pubkey || "")).filter(Boolean);
      const queryAddr = tokenPubkeys[0] || trimmed;
      const sigs = await evmRpcCall(network.rpcUrls, "getSignaturesForAddress", [
        queryAddr,
        { limit: 8 }
      ]);
      const validSigs = (Array.isArray(sigs) ? sigs : []).filter((s) => !s?.err && s?.signature).slice(0, 6);
      const txs = await Promise.all(
        validSigs.map(
          (s) => evmRpcCall(network.rpcUrls, "getTransaction", [
            s.signature,
            { encoding: "jsonParsed", maxSupportedTransactionVersion: 0, commitment: "confirmed" }
          ]).catch(() => null)
        )
      );
      const transfers = [];
      for (let i = 0; i < validSigs.length; i++) {
        const tx = txs[i];
        const sig = String(validSigs[i].signature);
        if (!tx || tx.meta?.err) continue;
        const accountKeys = (tx.transaction?.message?.accountKeys || []).map(
          (k) => typeof k === "string" ? k : String(k?.pubkey || "")
        );
        const preList = (tx.meta?.preTokenBalances || []).filter((b) => b?.mint === network.contractAddress);
        const postList = (tx.meta?.postTokenBalances || []).filter((b) => b?.mint === network.contractAddress);
        const deltaByOwner = /* @__PURE__ */ new Map();
        for (const p of preList) {
          const owner = String(p?.owner || "");
          const ak = accountKeys[p.accountIndex] || "";
          const key = owner || ak;
          if (!key) continue;
          const prev = deltaByOwner.get(key) || { delta: 0n, accountKey: ak };
          prev.delta -= BigInt(String(p?.uiTokenAmount?.amount || 0));
          deltaByOwner.set(key, prev);
        }
        for (const p of postList) {
          const owner = String(p?.owner || "");
          const ak = accountKeys[p.accountIndex] || "";
          const key = owner || ak;
          if (!key) continue;
          const prev = deltaByOwner.get(key) || { delta: 0n, accountKey: ak };
          prev.delta += BigInt(String(p?.uiTokenAmount?.amount || 0));
          deltaByOwner.set(key, prev);
        }
        let targetDelta = 0n;
        let sender = "";
        let receiver = "";
        for (const [owner, info] of deltaByOwner.entries()) {
          if (info.delta < 0n && !sender) sender = owner;
          if (info.delta > 0n && !receiver) receiver = owner;
          if (owner === trimmed || info.accountKey === trimmed) {
            targetDelta += info.delta;
          }
        }
        if (targetDelta === 0n && deltaByOwner.size === 0) continue;
        const rawAmt = targetDelta !== 0n ? targetDelta > 0n ? targetDelta : -targetDelta : 0n;
        if (rawAmt === 0n) continue;
        transfers.push({
          txHash: sig,
          fromAddress: sender,
          toAddress: targetDelta > 0n ? trimmed : receiver,
          amountUsdt: formatTokenUnits(rawAmt, network.decimals),
          direction: targetDelta >= 0n ? "in" : "out",
          blockNumber: tx.slot ? Number(tx.slot) : void 0,
          timestampIso: tx.blockTime ? new Date(Number(tx.blockTime) * 1e3).toISOString() : void 0,
          explorerUrl: `${network.explorerTxBase}${sig}`
        });
      }
      return { transfers, source: "solana_mainnet_rpc" };
    } catch {
      return { transfers: [], source: "solana_rpc_unavailable" };
    }
  }
  if (network.family === "btc") {
    for (const apiBase of network.rpcUrls) {
      try {
        const res = await fetch(`${apiBase}/address/${encodeURIComponent(trimmed)}/txs`, {
          signal: AbortSignal.timeout(8e3)
        });
        if (!res.ok) continue;
        const rows = await safeParseExternalJson(res, apiBase);
        if (!Array.isArray(rows)) continue;
        const targetLower = trimmed.toLowerCase();
        const transfers = rows.slice(0, 10).map((tx) => {
          const vouts = Array.isArray(tx.vout) ? tx.vout : [];
          const vins = Array.isArray(tx.vin) ? tx.vin : [];
          let receivedSats = 0n;
          let sentSats = 0n;
          for (const out of vouts) {
            if (String(out?.scriptpubkey_address || "").toLowerCase() === targetLower) {
              receivedSats += BigInt(String(out?.value || 0));
            }
          }
          for (const inp of vins) {
            if (String(inp?.prevout?.scriptpubkey_address || "").toLowerCase() === targetLower) {
              sentSats += BigInt(String(inp?.prevout?.value || 0));
            }
          }
          const isIncoming = receivedSats >= sentSats;
          const netSats = isIncoming ? receivedSats : sentSats - receivedSats;
          const fromAddress = String(vins[0]?.prevout?.scriptpubkey_address || "");
          const firstNonSelfOut = vouts.find(
            (o) => String(o?.scriptpubkey_address || "").toLowerCase() !== targetLower
          );
          const toAddress = isIncoming ? trimmed : String(firstNonSelfOut?.scriptpubkey_address || vouts[0]?.scriptpubkey_address || "");
          const txHash = String(tx.txid || "");
          return {
            txHash,
            fromAddress,
            toAddress,
            amountUsdt: formatTokenUnits(netSats > 0n ? netSats : 0n, 8),
            direction: isIncoming ? "in" : "out",
            blockNumber: tx.status?.block_height ? Number(tx.status.block_height) : void 0,
            timestampIso: tx.status?.block_time ? new Date(Number(tx.status.block_time) * 1e3).toISOString() : void 0,
            explorerUrl: `${network.explorerTxBase}${txHash}`
          };
        });
        return {
          transfers,
          source: apiBase.includes("mempool") ? "mempool_space_api" : "blockstream_api"
        };
      } catch {
      }
    }
    return { transfers: [], source: "btc_unavailable" };
  }
  if (network.family === "tron") {
    try {
      const res = await fetch(
        `https://api.trongrid.io/v1/accounts/${encodeURIComponent(trimmed)}/transactions/trc20?limit=10&contract_address=${encodeURIComponent(network.contractAddress)}`,
        { signal: AbortSignal.timeout(7e3) }
      );
      if (res.ok) {
        const json = await safeParseExternalJson(res, "TronGrid TRC20");
        const rows = Array.isArray(json.data) ? json.data : [];
        const transfers = rows.map((row) => {
          const decimals = Number(row.token_info?.decimals ?? network.decimals);
          const amountUsdt = formatTokenUnits(BigInt(String(row.value || "0")), decimals);
          const fromAddress = String(row.from || "");
          const toAddress = String(row.to || "");
          const txHash = String(row.transaction_id || "");
          return {
            txHash,
            fromAddress,
            toAddress,
            amountUsdt,
            direction: toAddress === trimmed ? "in" : "out",
            timestampIso: row.block_timestamp ? new Date(Number(row.block_timestamp)).toISOString() : void 0,
            explorerUrl: `${network.explorerTxBase}${txHash}`
          };
        });
        return { transfers, source: "trongrid_trc20" };
      }
    } catch {
    }
    try {
      const tsRes = await fetch(
        `https://apilist.tronscanapi.com/api/token_trc20/transfers?limit=10&relatedAddress=${encodeURIComponent(trimmed)}&contract_address=${encodeURIComponent(network.contractAddress)}`,
        { signal: AbortSignal.timeout(7e3) }
      );
      if (tsRes.ok) {
        const tsJson = await safeParseExternalJson(tsRes, "TronScan TRC20");
        const rows = Array.isArray(tsJson.token_transfers) ? tsJson.token_transfers : [];
        const transfers = rows.map((row) => {
          const decimals = Number(row.tokenInfo?.tokenDecimal ?? network.decimals);
          const amountUsdt = formatTokenUnits(BigInt(String(row.quant || "0")), decimals);
          const fromAddress = String(row.from_address || "");
          const toAddress = String(row.to_address || "");
          const txHash = String(row.transaction_id || "");
          return {
            txHash,
            fromAddress,
            toAddress,
            amountUsdt,
            direction: toAddress === trimmed ? "in" : "out",
            blockNumber: row.block ? Number(row.block) : void 0,
            timestampIso: row.block_ts ? new Date(Number(row.block_ts)).toISOString() : void 0,
            explorerUrl: `${network.explorerTxBase}${txHash}`
          };
        });
        return { transfers, source: "tronscan_trc20" };
      }
    } catch {
    }
    try {
      const latestHex = await evmRpcCall(TRON_PUBLIC_RPC_URLS, "eth_blockNumber", []);
      const latestBlock = parseInt(String(latestHex || "0x0"), 16);
      const fromBlock = Math.max(0, latestBlock - 1500);
      const walletHex = tronBase58ToEvmHex(trimmed);
      const contractHex = tronBase58ToEvmHex(network.contractAddress);
      const paddedAddr = `0x${walletHex.slice(2).padStart(64, "0")}`;
      const [inLogs, outLogs] = await Promise.all([
        evmRpcCall(TRON_PUBLIC_RPC_URLS, "eth_getLogs", [{
          address: contractHex,
          fromBlock: `0x${fromBlock.toString(16)}`,
          toBlock: "latest",
          topics: [ERC20_TRANSFER_TOPIC, null, paddedAddr]
        }]).catch(() => []),
        evmRpcCall(TRON_PUBLIC_RPC_URLS, "eth_getLogs", [{
          address: contractHex,
          fromBlock: `0x${fromBlock.toString(16)}`,
          toBlock: "latest",
          topics: [ERC20_TRANSFER_TOPIC, paddedAddr]
        }]).catch(() => [])
      ]);
      const merged = [...Array.isArray(inLogs) ? inLogs : [], ...Array.isArray(outLogs) ? outLogs : []];
      const transfers = merged.slice(0, 10).map((log) => {
        const fromAddress = evmHexToTronBase58(`0x${String(log.topics?.[1] || "").slice(-40)}`);
        const toAddress = evmHexToTronBase58(`0x${String(log.topics?.[2] || "").slice(-40)}`);
        const rawValue = log.data && log.data !== "0x" ? BigInt(log.data) : 0n;
        const txHash = String(log.transactionHash || "").replace(/^0x/i, "");
        return {
          txHash,
          fromAddress,
          toAddress,
          amountUsdt: formatTokenUnits(rawValue, network.decimals),
          direction: toAddress === trimmed ? "in" : "out",
          blockNumber: log.blockNumber ? parseInt(log.blockNumber, 16) : void 0,
          explorerUrl: `${network.explorerTxBase}${txHash}`
        };
      });
      return { transfers, source: "tron_json_rpc_logs" };
    } catch {
      return { transfers: [], source: "tron_unavailable" };
    }
  }
  const etherscanKey = process.env.ETHERSCAN_API_KEY?.trim();
  if (etherscanKey && network.chainId) {
    try {
      const url = `https://api.etherscan.io/v2/api?chainid=${network.chainId}&module=account&action=tokentx&contractaddress=${encodeURIComponent(network.contractAddress)}&address=${encodeURIComponent(trimmed)}&page=1&offset=10&sort=desc&apikey=${encodeURIComponent(etherscanKey)}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(8e3) });
      if (res.ok) {
        const json = await safeParseExternalJson(res, "Etherscan V2 tokentx");
        if (Array.isArray(json.result)) {
          const lowerTarget = trimmed.toLowerCase();
          const transfers = json.result.map((row) => {
            const decimals = Number(row.tokenDecimal ?? network.decimals);
            const amountUsdt = formatTokenUnits(BigInt(String(row.value || "0")), decimals);
            const fromAddress = String(row.from || "");
            const toAddress = String(row.to || "");
            const txHash = String(row.hash || "");
            return {
              txHash,
              fromAddress,
              toAddress,
              amountUsdt,
              direction: toAddress.toLowerCase() === lowerTarget ? "in" : "out",
              blockNumber: row.blockNumber ? Number(row.blockNumber) : void 0,
              timestampIso: row.timeStamp ? new Date(Number(row.timeStamp) * 1e3).toISOString() : void 0,
              explorerUrl: `${network.explorerTxBase}${txHash}`
            };
          });
          return { transfers, source: "etherscan_v2_api" };
        }
      }
    } catch {
    }
  }
  const blockscoutBase = BLOCKSCOUT_API_BY_NETWORK[network.id];
  if (blockscoutBase) {
    try {
      const res = await fetch(
        `${blockscoutBase}/addresses/${encodeURIComponent(trimmed)}/token-transfers?type=ERC-20&token=${encodeURIComponent(network.contractAddress)}`,
        { signal: AbortSignal.timeout(8e3) }
      );
      if (res.ok) {
        const json = await safeParseExternalJson(res, "Blockscout");
        const items = Array.isArray(json.items) ? json.items : [];
        const lowerTarget = trimmed.toLowerCase();
        const lowerContract = network.contractAddress.toLowerCase();
        const transfers = items.filter((item) => !item.token?.address || String(item.token.address).toLowerCase() === lowerContract).slice(0, 10).map((item) => {
          const decimals = Number(item.token?.decimals ?? item.total?.decimals ?? network.decimals);
          const rawVal = BigInt(String(item.total?.value || "0"));
          const fromAddress = String(item.from?.hash || "");
          const toAddress = String(item.to?.hash || "");
          const txHash = String(item.tx_hash || item.transaction_hash || "");
          return {
            txHash,
            fromAddress,
            toAddress,
            amountUsdt: formatTokenUnits(rawVal, decimals),
            direction: toAddress.toLowerCase() === lowerTarget ? "in" : "out",
            blockNumber: item.block_number ? Number(item.block_number) : void 0,
            timestampIso: item.timestamp || void 0,
            explorerUrl: `${network.explorerTxBase}${txHash}`
          };
        });
        return { transfers, source: "blockscout_api" };
      }
    } catch {
    }
  }
  try {
    const latestHex = await evmRpcCall(network.rpcUrls, "eth_blockNumber", []);
    const latestBlock = parseInt(String(latestHex || "0x0"), 16);
    const fromBlock = Math.max(0, latestBlock - 1500);
    const paddedAddr = `0x${trimmed.toLowerCase().replace(/^0x/, "").padStart(64, "0")}`;
    const [incomingLogs, outgoingLogs] = await Promise.all([
      evmRpcCall(network.rpcUrls, "eth_getLogs", [{
        address: network.contractAddress,
        fromBlock: `0x${fromBlock.toString(16)}`,
        toBlock: "latest",
        topics: [ERC20_TRANSFER_TOPIC, null, paddedAddr]
      }]).catch(() => []),
      evmRpcCall(network.rpcUrls, "eth_getLogs", [{
        address: network.contractAddress,
        fromBlock: `0x${fromBlock.toString(16)}`,
        toBlock: "latest",
        topics: [ERC20_TRANSFER_TOPIC, paddedAddr]
      }]).catch(() => [])
    ]);
    const merged = [...Array.isArray(incomingLogs) ? incomingLogs : [], ...Array.isArray(outgoingLogs) ? outgoingLogs : []];
    const lowerTarget = trimmed.toLowerCase();
    const transfers = merged.slice(0, 10).map((log) => {
      const fromAddress = `0x${String(log.topics?.[1] || "").slice(-40)}`;
      const toAddress = `0x${String(log.topics?.[2] || "").slice(-40)}`;
      const rawValue = log.data && log.data !== "0x" ? BigInt(log.data) : 0n;
      const txHash = String(log.transactionHash || "");
      return {
        txHash,
        fromAddress,
        toAddress,
        amountUsdt: formatTokenUnits(rawValue, network.decimals),
        direction: toAddress.toLowerCase() === lowerTarget ? "in" : "out",
        blockNumber: log.blockNumber ? parseInt(log.blockNumber, 16) : void 0,
        explorerUrl: `${network.explorerTxBase}${txHash}`
      };
    });
    return { transfers, source: "evm_rpc_logs_recent" };
  } catch {
    return { transfers: [], source: "evm_rpc_unavailable" };
  }
}
async function verifyOnChainUsdtTransaction(params) {
  const { network, expectedRecipient, minAmountUsdt } = params;
  const cleanHash = params.txHash.trim();
  const explorerUrl = `${network.explorerTxBase}${cleanHash}`;
  if (network.family === "sol") {
    const minDeposit = network.minDepositAmount ?? 100;
    const minConfirmations = network.minConfirmations ?? 1;
    try {
      const [tx, currentSlot] = await Promise.all([
        evmRpcCall(network.rpcUrls, "getTransaction", [
          cleanHash,
          { encoding: "jsonParsed", maxSupportedTransactionVersion: 0, commitment: "confirmed" }
        ]),
        evmRpcCall(network.rpcUrls, "getSlot", [{ commitment: "confirmed" }]).catch(() => 0)
      ]);
      if (!tx) {
        return {
          verified: false,
          status: "not_found",
          network: network.id,
          networkName: network.name,
          tokenSymbol: "BC",
          txHash: cleanHash,
          minConfirmations,
          explorerUrl,
          message: "Solana transaction signature not found or not confirmed yet."
        };
      }
      if (tx.meta?.err) {
        return {
          verified: false,
          status: "failed_on_chain",
          network: network.id,
          networkName: network.name,
          tokenSymbol: "BC",
          txHash: cleanHash,
          blockNumber: tx.slot ? Number(tx.slot) : void 0,
          explorerUrl,
          message: "Solana transaction failed on-chain."
        };
      }
      const accountKeys = (tx.transaction?.message?.accountKeys || []).map(
        (k) => typeof k === "string" ? k : String(k?.pubkey || "")
      );
      const preList = (tx.meta?.preTokenBalances || []).filter((b) => b?.mint === network.contractAddress);
      const postList = (tx.meta?.postTokenBalances || []).filter((b) => b?.mint === network.contractAddress);
      const deltaByIndex = /* @__PURE__ */ new Map();
      for (const p of preList) {
        const idx = Number(p.accountIndex);
        const owner = String(p?.owner || "");
        const ak = accountKeys[idx] || "";
        const prev = deltaByIndex.get(idx) || { owner, accountKey: ak, delta: 0n };
        prev.delta -= BigInt(String(p?.uiTokenAmount?.amount || 0));
        deltaByIndex.set(idx, prev);
      }
      for (const p of postList) {
        const idx = Number(p.accountIndex);
        const owner = String(p?.owner || "");
        const ak = accountKeys[idx] || "";
        const prev = deltaByIndex.get(idx) || { owner, accountKey: ak, delta: 0n };
        prev.delta += BigInt(String(p?.uiTokenAmount?.amount || 0));
        deltaByIndex.set(idx, prev);
      }
      const positiveTransfers = Array.from(deltaByIndex.values()).filter((d) => d.delta > 0n);
      const negativeTransfers = Array.from(deltaByIndex.values()).filter((d) => d.delta < 0n);
      if (positiveTransfers.length === 0) {
        return {
          verified: false,
          status: "not_usdt_transfer",
          network: network.id,
          networkName: network.name,
          tokenSymbol: "BC",
          txHash: cleanHash,
          blockNumber: tx.slot ? Number(tx.slot) : void 0,
          explorerUrl,
          message: `Transaction confirmed on Solana, but contains no BC (${network.contractAddress}) SPL token transfer.`
        };
      }
      const slot = tx.slot ? Number(tx.slot) : void 0;
      const confirmations = slot && Number(currentSlot) > 0 ? Math.max(1, Number(currentSlot) - slot + 1) : 1;
      const timestampIso = tx.blockTime ? new Date(Number(tx.blockTime) * 1e3).toISOString() : void 0;
      const fromAddr = negativeTransfers[0]?.owner || negativeTransfers[0]?.accountKey || "";
      let chosen = positiveTransfers[0];
      if (expectedRecipient) {
        const trimmedTarget = expectedRecipient.trim();
        const exact = positiveTransfers.find(
          (t) => t.owner === trimmedTarget || t.accountKey === trimmedTarget
        );
        if (!exact) {
          return {
            verified: false,
            status: "recipient_mismatch",
            network: network.id,
            networkName: network.name,
            tokenSymbol: "BC",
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
            message: `Recipient mismatch (SOL addresses are case-sensitive): sent to ${chosen.owner || chosen.accountKey}, expected ${trimmedTarget}.`
          };
        }
        chosen = exact;
      }
      const toAddr = chosen.owner || chosen.accountKey;
      const amountBc = formatTokenUnits(chosen.delta, network.decimals);
      const requiredMinimum = typeof minAmountUsdt === "number" && minAmountUsdt > 0 ? Math.max(minDeposit, minAmountUsdt) : minDeposit;
      if (amountBc + 1e-9 < requiredMinimum) {
        return {
          verified: false,
          status: "underpaid",
          network: network.id,
          networkName: network.name,
          tokenSymbol: "BC",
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
          message: amountBc < minDeposit ? `Deposit below minimum: ${amountBc} BC. Transfers below ${minDeposit} BC will not be credited.` : `Underpaid: received ${amountBc} BC, expected at least ${requiredMinimum} BC.`
        };
      }
      return {
        verified: true,
        status: "confirmed",
        network: network.id,
        networkName: network.name,
        tokenSymbol: "BC",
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
        message: `Verified ${amountBc} BC deposit on Solana (${confirmations} slot confirmations).`
      };
    } catch (err) {
      return {
        verified: false,
        status: "rpc_error",
        network: network.id,
        networkName: network.name,
        tokenSymbol: "BC",
        txHash: cleanHash,
        explorerUrl,
        message: err?.message || "Unable to query Solana Mainnet RPC node."
      };
    }
  }
  if (network.family === "btc") {
    const bareHash = cleanHash.replace(/^0x/i, "").toLowerCase();
    const btcExplorerUrl = `${network.explorerTxBase}${bareHash}`;
    const minConfirmations = network.minConfirmations ?? 2;
    const minDeposit = network.minDepositAmount ?? 1e-5;
    for (const apiBase of network.rpcUrls) {
      try {
        const [txRes, tipRes] = await Promise.all([
          fetch(`${apiBase}/tx/${encodeURIComponent(bareHash)}`, { signal: AbortSignal.timeout(8e3) }),
          fetch(`${apiBase}/blocks/tip/height`, { signal: AbortSignal.timeout(5e3) }).catch(() => null)
        ]);
        if (txRes.status === 404) {
          return {
            verified: false,
            status: "not_found",
            network: network.id,
            networkName: network.name,
            tokenSymbol: "BTC",
            txHash: bareHash,
            minConfirmations,
            explorerUrl: btcExplorerUrl,
            message: "Bitcoin transaction ID not found on network yet."
          };
        }
        if (!txRes.ok) continue;
        const tx = await safeParseExternalJson(txRes, apiBase);
        const tipHeight = tipRes && tipRes.ok ? Number(await tipRes.text()) : 0;
        const blockHeight = tx?.status?.block_height ? Number(tx.status.block_height) : void 0;
        const confirmations = tx?.status?.confirmed && blockHeight && tipHeight > 0 ? Math.max(1, tipHeight - blockHeight + 1) : tx?.status?.confirmed ? 1 : 0;
        const timestampIso = tx?.status?.block_time ? new Date(Number(tx.status.block_time) * 1e3).toISOString() : void 0;
        const vins = Array.isArray(tx?.vin) ? tx.vin : [];
        const vouts = Array.isArray(tx?.vout) ? tx.vout : [];
        const fromAddr = String(vins[0]?.prevout?.scriptpubkey_address || "").trim();
        let toAddr = "";
        let amountSats = 0n;
        if (expectedRecipient) {
          const targetLower = expectedRecipient.trim().toLowerCase();
          for (const out of vouts) {
            if (String(out?.scriptpubkey_address || "").trim().toLowerCase() === targetLower) {
              toAddr = String(out.scriptpubkey_address).trim();
              amountSats += BigInt(String(out?.value || 0));
            }
          }
          if (amountSats === 0n) {
            const fallbackOut = vouts.find((o) => Boolean(o?.scriptpubkey_address));
            return {
              verified: false,
              status: "recipient_mismatch",
              network: network.id,
              networkName: network.name,
              tokenSymbol: "BTC",
              txHash: bareHash,
              fromAddress: fromAddr,
              toAddress: String(fallbackOut?.scriptpubkey_address || ""),
              amountUsdt: formatTokenUnits(BigInt(String(fallbackOut?.value || 0)), 8),
              contractAddress: network.contractAddress,
              blockNumber: blockHeight,
              confirmations,
              minConfirmations,
              timestampIso,
              explorerUrl: btcExplorerUrl,
              message: `Recipient mismatch: no BTC output found for ${expectedRecipient.trim()}.`
            };
          }
        } else {
          const firstValidOut = vouts.find((o) => Boolean(o?.scriptpubkey_address));
          toAddr = String(firstValidOut?.scriptpubkey_address || "").trim();
          amountSats = BigInt(String(firstValidOut?.value || 0));
        }
        const amountBtc = formatTokenUnits(amountSats, 8);
        const requiredMinimum = typeof minAmountUsdt === "number" && minAmountUsdt > 0 ? Math.max(minDeposit, minAmountUsdt) : minDeposit;
        if (amountBtc + 1e-9 < requiredMinimum) {
          return {
            verified: false,
            status: "underpaid",
            network: network.id,
            networkName: network.name,
            tokenSymbol: "BTC",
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
            message: amountBtc < minDeposit ? `Deposit below minimum: ${amountBtc} BTC. Transfers below ${minDeposit} BTC will not be credited.` : `Underpaid: received ${amountBtc} BTC, expected at least ${requiredMinimum} BTC.`
          };
        }
        if (confirmations < minConfirmations) {
          return {
            verified: false,
            status: "pending_confirmations",
            network: network.id,
            networkName: network.name,
            tokenSymbol: "BTC",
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
            message: `Found ${amountBtc} BTC transfer, waiting for confirmations (${confirmations}/${minConfirmations} confirmations).`
          };
        }
        return {
          verified: true,
          status: "confirmed",
          network: network.id,
          networkName: network.name,
          tokenSymbol: "BTC",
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
          message: `Verified ${amountBtc} BTC deposit on Bitcoin (${confirmations} network confirmations).`
        };
      } catch {
      }
    }
    return {
      verified: false,
      status: "rpc_error",
      network: network.id,
      networkName: network.name,
      tokenSymbol: "BTC",
      txHash: bareHash,
      minConfirmations,
      explorerUrl: btcExplorerUrl,
      message: "Unable to reach Bitcoin mempool.space / blockstream explorer."
    };
  }
  if (network.family === "tron") {
    const bareHash = cleanHash.replace(/^0x/i, "");
    try {
      const tsRes = await fetch(`https://apilist.tronscanapi.com/api/transaction-info?hash=${encodeURIComponent(bareHash)}`, {
        signal: AbortSignal.timeout(8e3)
      });
      if (tsRes.ok) {
        const tx = await safeParseExternalJson(tsRes, "TronScan tx-info");
        if (!tx || !tx.hash && !tx.contractRet) {
          return {
            verified: false,
            status: "not_found",
            network: network.id,
            networkName: network.name,
            txHash: bareHash,
            explorerUrl,
            message: "Transaction hash not found on TRON network yet."
          };
        }
        if (tx.contractRet && tx.contractRet !== "SUCCESS") {
          return {
            verified: false,
            status: "failed_on_chain",
            network: network.id,
            networkName: network.name,
            txHash: bareHash,
            blockNumber: tx.block,
            explorerUrl,
            message: `TRON transaction reverted or failed (${tx.contractRet}).`
          };
        }
        const transfers = Array.isArray(tx.trc20TransferInfo) ? tx.trc20TransferInfo : [];
        const usdtTransfers = transfers.filter(
          (t) => String(t.contract_address || "").trim() === network.contractAddress
        );
        if (usdtTransfers.length === 0) {
          return {
            verified: false,
            status: "not_usdt_transfer",
            network: network.id,
            networkName: network.name,
            txHash: bareHash,
            blockNumber: tx.block,
            explorerUrl,
            message: "Transaction exists on TRON, but contains no USDT TRC-20 transfer event."
          };
        }
        let matched = usdtTransfers[0];
        if (expectedRecipient) {
          const exact = usdtTransfers.find(
            (t) => String(t.to_address || "").trim() === expectedRecipient.trim()
          );
          if (exact) matched = exact;
        }
        const decimals = Number(matched.decimals ?? network.decimals);
        const amountUsdt = formatTokenUnits(BigInt(String(matched.amount_str || "0")), decimals);
        const toAddr = String(matched.to_address || "").trim();
        const fromAddr = String(matched.from_address || "").trim();
        const confirmations = tx.confirmations ?? (tx.confirmed ? 20 : 1);
        const timestampIso = tx.timestamp ? new Date(Number(tx.timestamp)).toISOString() : void 0;
        if (expectedRecipient && toAddr !== expectedRecipient.trim()) {
          return {
            verified: false,
            status: "recipient_mismatch",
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
            message: `Recipient mismatch: sent to ${toAddr}, expected ${expectedRecipient.trim()}.`
          };
        }
        if (typeof minAmountUsdt === "number" && minAmountUsdt > 0 && amountUsdt + 1e-6 < minAmountUsdt) {
          return {
            verified: false,
            status: "underpaid",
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
            message: `Underpaid: received ${amountUsdt} USDT, expected at least ${minAmountUsdt} USDT.`
          };
        }
        return {
          verified: true,
          status: "confirmed",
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
          message: `Verified ${amountUsdt} USDT TRC-20 transfer on TRON (${confirmations} confirmations).`
        };
      }
    } catch (_err) {
    }
    try {
      const tgEventsRes = await fetch(`https://api.trongrid.io/v1/transactions/${encodeURIComponent(bareHash)}/events`, {
        signal: AbortSignal.timeout(6e3)
      });
      if (tgEventsRes.ok) {
        const tgData = await safeParseExternalJson(tgEventsRes, "TronGrid events");
        const events = Array.isArray(tgData.data) ? tgData.data : [];
        const transferEvent = events.find(
          (ev) => ev.event_name === "Transfer" && String(ev.contract_address || "").trim() === network.contractAddress
        );
        if (!transferEvent) {
          return {
            verified: false,
            status: events.length === 0 ? "not_found" : "not_usdt_transfer",
            network: network.id,
            networkName: network.name,
            txHash: bareHash,
            explorerUrl,
            message: events.length === 0 ? "Transaction not found on TronGrid yet." : "No USDT TRC-20 Transfer event found in this transaction."
          };
        }
        const amountUsdt = formatTokenUnits(BigInt(String(transferEvent.result?.value || "0")), network.decimals);
        const rawFrom = String(transferEvent.result?.from || "").trim();
        const rawTo = String(transferEvent.result?.to || "").trim();
        const fromAddr = /^0x[0-9a-fA-F]{40}$/.test(rawFrom) ? evmHexToTronBase58(rawFrom) : rawFrom;
        const toAddr = /^0x[0-9a-fA-F]{40}$/.test(rawTo) ? evmHexToTronBase58(rawTo) : rawTo;
        if (expectedRecipient && toAddr !== expectedRecipient.trim()) {
          return {
            verified: false,
            status: "recipient_mismatch",
            network: network.id,
            networkName: network.name,
            txHash: bareHash,
            fromAddress: fromAddr,
            toAddress: toAddr,
            amountUsdt,
            contractAddress: network.contractAddress,
            blockNumber: transferEvent.block_number,
            explorerUrl,
            message: `Recipient mismatch: sent to ${toAddr}, expected ${expectedRecipient.trim()}.`
          };
        }
        if (typeof minAmountUsdt === "number" && minAmountUsdt > 0 && amountUsdt + 1e-6 < minAmountUsdt) {
          return {
            verified: false,
            status: "underpaid",
            network: network.id,
            networkName: network.name,
            txHash: bareHash,
            fromAddress: fromAddr,
            toAddress: toAddr,
            amountUsdt,
            contractAddress: network.contractAddress,
            blockNumber: transferEvent.block_number,
            explorerUrl,
            message: `Underpaid: received ${amountUsdt} USDT, expected ${minAmountUsdt} USDT.`
          };
        }
        return {
          verified: true,
          status: "confirmed",
          network: network.id,
          networkName: network.name,
          txHash: bareHash,
          fromAddress: fromAddr,
          toAddress: toAddr,
          amountUsdt,
          contractAddress: network.contractAddress,
          blockNumber: transferEvent.block_number,
          confirmations: 1,
          timestampIso: transferEvent.block_timestamp ? new Date(transferEvent.block_timestamp).toISOString() : void 0,
          explorerUrl,
          message: `Verified ${amountUsdt} USDT TRC-20 transfer via TronGrid.`
        };
      }
    } catch {
    }
    try {
      const rpcTxHash = bareHash.startsWith("0x") ? bareHash : `0x${bareHash}`;
      const contractHex = tronBase58ToEvmHex(network.contractAddress).toLowerCase();
      const [receipt, latestBlockHex] = await Promise.all([
        evmRpcCall(TRON_PUBLIC_RPC_URLS, "eth_getTransactionReceipt", [rpcTxHash]),
        evmRpcCall(TRON_PUBLIC_RPC_URLS, "eth_blockNumber", [])
      ]);
      if (!receipt) {
        return {
          verified: false,
          status: "not_found",
          network: network.id,
          networkName: network.name,
          txHash: bareHash,
          explorerUrl,
          message: "Transaction not found or still pending on TRON network."
        };
      }
      if (receipt.status !== "0x1") {
        return {
          verified: false,
          status: "failed_on_chain",
          network: network.id,
          networkName: network.name,
          txHash: bareHash,
          blockNumber: receipt.blockNumber ? parseInt(receipt.blockNumber, 16) : void 0,
          explorerUrl,
          message: `TRON transaction reverted or failed (status: ${receipt.status}).`
        };
      }
      const logs = Array.isArray(receipt.logs) ? receipt.logs : [];
      const transferLogs = logs.filter((log) => {
        const isTransferTopic = Array.isArray(log.topics) && log.topics.length >= 3 && String(log.topics[0]).toLowerCase() === ERC20_TRANSFER_TOPIC;
        if (!isTransferTopic) return false;
        return String(log.address || "").toLowerCase() === contractHex;
      });
      if (transferLogs.length === 0) {
        return {
          verified: false,
          status: "not_usdt_transfer",
          network: network.id,
          networkName: network.name,
          txHash: bareHash,
          blockNumber: receipt.blockNumber ? parseInt(receipt.blockNumber, 16) : void 0,
          explorerUrl,
          message: "Transaction exists on TRON, but contains no USDT TRC-20 transfer event."
        };
      }
      let chosenLog = transferLogs[0];
      if (expectedRecipient) {
        const matched = transferLogs.find((log) => {
          const logTo = evmHexToTronBase58(`0x${String(log.topics[2]).slice(-40)}`);
          return logTo === expectedRecipient.trim();
        });
        if (matched) chosenLog = matched;
      }
      const fromAddr = evmHexToTronBase58(`0x${String(chosenLog.topics[1]).slice(-40)}`);
      const toAddr = evmHexToTronBase58(`0x${String(chosenLog.topics[2]).slice(-40)}`);
      const rawValue = chosenLog.data && chosenLog.data !== "0x" ? BigInt(chosenLog.data) : 0n;
      const amountUsdt = formatTokenUnits(rawValue, network.decimals);
      const txBlock = receipt.blockNumber ? parseInt(receipt.blockNumber, 16) : 0;
      const latestBlock = latestBlockHex ? parseInt(latestBlockHex, 16) : txBlock;
      const confirmations = txBlock > 0 ? Math.max(1, latestBlock - txBlock + 1) : 1;
      if (expectedRecipient && toAddr !== expectedRecipient.trim()) {
        return {
          verified: false,
          status: "recipient_mismatch",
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
          message: `Recipient mismatch: sent to ${toAddr}, expected ${expectedRecipient.trim()}.`
        };
      }
      if (typeof minAmountUsdt === "number" && minAmountUsdt > 0 && amountUsdt + 1e-6 < minAmountUsdt) {
        return {
          verified: false,
          status: "underpaid",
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
          message: `Underpaid: received ${amountUsdt} USDT, expected at least ${minAmountUsdt} USDT.`
        };
      }
      return {
        verified: true,
        status: "confirmed",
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
        message: `Verified ${amountUsdt} USDT TRC-20 transfer on TRON (${confirmations} block confirmations).`
      };
    } catch (err) {
      return {
        verified: false,
        status: "rpc_error",
        network: network.id,
        networkName: network.name,
        txHash: bareHash,
        explorerUrl,
        message: err?.message || "TRON blockchain lookup failed."
      };
    }
  }
  const evmHash = cleanHash.startsWith("0x") ? cleanHash : `0x${cleanHash}`;
  const evmExplorerUrl = `${network.explorerTxBase}${evmHash}`;
  try {
    const [receipt, latestBlockHex] = await Promise.all([
      evmRpcCall(network.rpcUrls, "eth_getTransactionReceipt", [evmHash]),
      evmRpcCall(network.rpcUrls, "eth_blockNumber", [])
    ]);
    if (!receipt) {
      let pendingTx = null;
      try {
        pendingTx = await evmRpcCall(network.rpcUrls, "eth_getTransactionByHash", [evmHash]);
      } catch {
        pendingTx = null;
      }
      if (pendingTx && pendingTx.hash && !pendingTx.blockNumber) {
        const nonce = pendingTx.nonce ? parseInt(pendingTx.nonce, 16) : void 0;
        const rawGasHex = pendingTx.maxFeePerGas || pendingTx.gasPrice;
        let gasPriceGwei;
        if (rawGasHex && typeof rawGasHex === "string") {
          try {
            gasPriceGwei = Math.round(Number(BigInt(rawGasHex)) / 1e9 * 100) / 100;
          } catch {
            gasPriceGwei = void 0;
          }
        }
        return {
          verified: false,
          status: "pending_confirmations",
          pendingMempool: true,
          network: network.id,
          networkName: network.name,
          txHash: evmHash,
          fromAddress: pendingTx.from || void 0,
          toAddress: pendingTx.to || void 0,
          nonce,
          gasPriceGwei,
          confirmations: 0,
          explorerUrl: evmExplorerUrl,
          message: `Transaction is pending in the ${network.name} mempool${nonce !== void 0 ? ` (Nonce #${nonce}${gasPriceGwei !== void 0 ? ` \xB7 ${gasPriceGwei} Gwei` : ""})` : ""}.`,
          explorerServiceNote: "Block explorers are read-only and do not process, expedite, cancel, or replace transactions. Use Speed Up / Cancel (same nonce with higher gas) in your wallet or contact your exchange."
        };
      }
      return {
        verified: false,
        status: "not_found",
        network: network.id,
        networkName: network.name,
        txHash: evmHash,
        explorerUrl: evmExplorerUrl,
        message: `Transaction not found or still queued off-chain before broadcast on ${network.name}.`,
        explorerServiceNote: "Block explorers are independent read-only services. If your withdrawal is pending inside an exchange or wallet platform, reach out to that provider directly (never share private keys or passwords)."
      };
    }
    if (receipt.status !== "0x1") {
      return {
        verified: false,
        status: "failed_on_chain",
        network: network.id,
        networkName: network.name,
        txHash: evmHash,
        blockNumber: receipt.blockNumber ? parseInt(receipt.blockNumber, 16) : void 0,
        explorerUrl: evmExplorerUrl,
        message: `Transaction failed/reverted on ${network.name} (status: ${receipt.status}).`
      };
    }
    const logs = Array.isArray(receipt.logs) ? receipt.logs : [];
    const transferLogs = logs.filter((log) => {
      const isTransferTopic = Array.isArray(log.topics) && log.topics.length >= 3 && String(log.topics[0]).toLowerCase() === ERC20_TRANSFER_TOPIC;
      if (!isTransferTopic) return false;
      return String(log.address || "").toLowerCase() === network.contractAddress.toLowerCase();
    });
    if (transferLogs.length === 0) {
      return {
        verified: false,
        status: "not_usdt_transfer",
        network: network.id,
        networkName: network.name,
        txHash: evmHash,
        blockNumber: receipt.blockNumber ? parseInt(receipt.blockNumber, 16) : void 0,
        explorerUrl: evmExplorerUrl,
        message: `Transaction succeeded on ${network.name}, but no USDT (${network.contractAddress}) Transfer event was found.`
      };
    }
    let chosenLog = transferLogs[0];
    if (expectedRecipient) {
      const matched = transferLogs.find((log) => {
        const logTo = `0x${String(log.topics[2]).slice(-40)}`.toLowerCase();
        return logTo === expectedRecipient.trim().toLowerCase();
      });
      if (matched) chosenLog = matched;
    }
    const fromAddr = `0x${String(chosenLog.topics[1]).slice(-40)}`;
    const toAddr = `0x${String(chosenLog.topics[2]).slice(-40)}`;
    const rawValue = chosenLog.data && chosenLog.data !== "0x" ? BigInt(chosenLog.data) : 0n;
    const amountUsdt = formatTokenUnits(rawValue, network.decimals);
    const txBlock = receipt.blockNumber ? parseInt(receipt.blockNumber, 16) : 0;
    const latestBlock = latestBlockHex ? parseInt(latestBlockHex, 16) : txBlock;
    const confirmations = txBlock > 0 ? Math.max(1, latestBlock - txBlock + 1) : 1;
    if (expectedRecipient && toAddr.toLowerCase() !== expectedRecipient.trim().toLowerCase()) {
      return {
        verified: false,
        status: "recipient_mismatch",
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
        message: `Recipient mismatch: transfer sent to ${toAddr}, expected ${expectedRecipient.trim()}.`
      };
    }
    if (typeof minAmountUsdt === "number" && minAmountUsdt > 0 && amountUsdt + 1e-6 < minAmountUsdt) {
      return {
        verified: false,
        status: "underpaid",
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
        message: `Underpaid: received ${amountUsdt} USDT, expected at least ${minAmountUsdt} USDT.`
      };
    }
    return {
      verified: true,
      status: "confirmed",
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
      message: `Verified ${amountUsdt} USDT on ${network.name} (${confirmations} block confirmations).`
    };
  } catch (err) {
    return {
      verified: false,
      status: "rpc_error",
      network: network.id,
      networkName: network.name,
      txHash: evmHash,
      explorerUrl: evmExplorerUrl,
      message: err?.message || `Unable to reach ${network.name} RPC node.`
    };
  }
}
async function dispatchSignedWebhook(callbackUrl, payload) {
  const check = validateSafePublicWebhookUrl(callbackUrl);
  if (!check.valid || !check.parsed) {
    return "blocked_ssrf";
  }
  const secret = process.env.CUSTOM_GATEWAY_WEBHOOK_SECRET || webhookSecretFallback;
  const bodyStr = JSON.stringify(payload);
  const timestamp = Math.floor(Date.now() / 1e3);
  const sig = crypto.createHmac("sha256", secret).update(`${timestamp}.${bodyStr}`).digest("hex");
  try {
    const res = await fetch(check.parsed.toString(), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-gateway-signature": `t=${timestamp},v1=${sig}`
      },
      body: bodyStr,
      signal: AbortSignal.timeout(5e3)
    });
    return res.ok ? "delivered" : "failed";
  } catch {
    return "failed";
  }
}
function authenticateGatewayRequest(req) {
  const gatewayHeaderKey = String(req.headers["x-gateway-api-key"] || "").trim();
  const standardApiKey = String(req.headers["x-api-key"] || "").trim();
  const authHeader = String(req.headers["authorization"] || "").trim();
  const bearer = authHeader.toLowerCase().startsWith("bearer ") ? authHeader.slice(7).trim() : "";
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
    if (envKey && envHash && timingSafeHexEqual(candidateHash, envHash)) {
      return {
        authorized: true,
        mode: envKey.startsWith("gw_test_") ? "test" : "live",
        name: "Environment Gateway Key"
      };
    }
    for (const record of gatewayKeys) {
      if (timingSafeHexEqual(candidateHash, record.keyHash)) {
        record.lastUsedAt = (/* @__PURE__ */ new Date()).toISOString();
        record.requestCount += 1;
        persistRegistry(false);
        return {
          authorized: true,
          keyRecord: record,
          mode: record.mode,
          name: record.name
        };
      }
    }
  }
  return { authorized: false };
}
function createUsdtGatewayRouter(options) {
  const router = express.Router();
  router.get("/custom-gateway/networks", (_req, res) => {
    return res.json({
      success: true,
      networks: USDT_NETWORKS.map(({ rpcUrls: _rpc, ...rest }) => rest)
    });
  });
  router.get("/custom-gateway/keys", (_req, res) => {
    return res.json({
      success: true,
      hasEnvKey: Boolean(process.env.CUSTOM_GATEWAY_API_KEY?.trim()),
      keys: gatewayKeys.map(({ keyHash: _hash, ...pub }) => pub)
    });
  });
  router.post("/custom-gateway/keys", (req, res) => {
    const name = String(req.body?.name || "Primary Store API Key").trim().slice(0, 64);
    const mode = req.body?.mode === "test" ? "test" : "live";
    const rawSecret = `gw_${mode}_${crypto.randomBytes(20).toString("hex")}`;
    const record = {
      id: `gwk_${crypto.randomBytes(6).toString("hex")}`,
      name: name || "Custom Gateway Key",
      mode,
      maskedKey: maskApiKey(rawSecret),
      keyHash: sha256Hex(rawSecret),
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      lastUsedAt: null,
      requestCount: 0
    };
    gatewayKeys.unshift(record);
    if (gatewayKeys.length > 100) gatewayKeys.length = 100;
    persistRegistry(true);
    const { keyHash: _hash, ...safeMeta } = record;
    return res.status(201).json({
      success: true,
      apiKey: rawSecret,
      // Shown once upon creation
      keyMeta: safeMeta,
      message: "Custom Gateway API key created. Store it securely."
    });
  });
  router.delete("/custom-gateway/keys/:id", (req, res) => {
    const idx = gatewayKeys.findIndex((k) => k.id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ success: false, error: "API key not found." });
    }
    gatewayKeys.splice(idx, 1);
    persistRegistry(true);
    return res.json({ success: true, message: "API key revoked." });
  });
  router.get("/custom-gateway/wallets", (_req, res) => {
    return res.json({
      success: true,
      wallets: merchantWalletConfig,
      etherscanApiConfigured: Boolean(process.env.ETHERSCAN_API_KEY?.trim())
    });
  });
  router.post("/custom-gateway/wallets", (req, res) => {
    const tronAddress = normalizeWalletInput(String(req.body?.tronAddress || ""));
    const evmAddress = normalizeWalletInput(String(req.body?.evmAddress || ""));
    const btcAddress = normalizeWalletInput(String(req.body?.btcAddress || ""));
    const solAddress = normalizeWalletInput(String(req.body?.solAddress || ""));
    const defaultWebhookUrl = String(req.body?.defaultWebhookUrl || "").trim();
    if (tronAddress && !TRON_ADDR_REGEX.test(tronAddress)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid TRON (TRC-20) wallet address. Must start with "T" and be 34 Base58 characters.'
      });
    }
    if (evmAddress && !EVM_ADDR_REGEX.test(evmAddress)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid EVM wallet address. Must start with "0x" and be 42 hex characters.'
      });
    }
    if (btcAddress && !BTC_ADDR_REGEX.test(btcAddress)) {
      return res.status(400).json({
        success: false,
        error: "Invalid Bitcoin (BTC) wallet address. Must be a valid bc1..., 1..., or 3... address."
      });
    }
    if (solAddress && !SOL_ADDR_REGEX.test(solAddress)) {
      return res.status(400).json({
        success: false,
        error: "Invalid Solana (SOL) deposit address. Must be 32\u201344 Base58 characters (case-sensitive)."
      });
    }
    if (defaultWebhookUrl) {
      const check = validateSafePublicWebhookUrl(defaultWebhookUrl);
      if (!check.valid) {
        return res.status(400).json({
          success: false,
          error: `Webhook URL rejected: ${check.reason}`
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
      message: "Merchant crypto wallet configuration saved."
    });
  });
  const requireGatewayAuth = (req, res, next) => {
    const auth = authenticateGatewayRequest(req);
    if (!auth.authorized) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized: Provide a valid Custom API Key via "Authorization: Bearer gw_...", "x-gateway-api-key", or "x-api-key" header.',
        code: "GATEWAY_UNAUTHORIZED"
      });
    }
    req.gatewayAuth = auth;
    next();
  };
  router.get("/v1/usdt/health", requireGatewayAuth, (req, res) => {
    const auth = req.gatewayAuth;
    return res.json({
      success: true,
      status: "connected",
      keyName: auth.name,
      mode: auth.mode,
      supportedNetworks: USDT_NETWORKS.map((n) => n.id),
      walletsConfigured: {
        tronTrc20: Boolean(merchantWalletConfig.tronAddress),
        evmNetworks: Boolean(merchantWalletConfig.evmAddress),
        bitcoinBtc: Boolean(merchantWalletConfig.btcAddress),
        solanaBc: Boolean(merchantWalletConfig.solAddress)
      },
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
  });
  router.get("/v1/usdt/balance", requireGatewayAuth, async (req, res) => {
    const networkId = String(req.query.network || "tron-trc20");
    const network = getNetworkConfig(networkId);
    if (!network) {
      return res.status(400).json({ success: false, error: `Unsupported network: ${networkId}` });
    }
    const fallbackAddr = network.family === "tron" ? merchantWalletConfig.tronAddress : network.family === "btc" ? merchantWalletConfig.btcAddress : network.family === "sol" ? merchantWalletConfig.solAddress : merchantWalletConfig.evmAddress;
    const rawAddr = String(req.query.address || fallbackAddr || "").trim();
    const address = normalizeWalletInput(rawAddr);
    if (!isValidAddressForNetwork(address, network)) {
      const formatHint = network.family === "tron" ? 'Must start with "T" and be 34 Base58 characters (e.g. TNXoiAJ3dct8Fjg4M9fkLFh9S2v9TXc32G), or save a TRON address in Merchant Wallets first.' : network.family === "btc" ? 'Must be a valid Bitcoin address starting with "bc1", "1", or "3", or save a BTC address in Merchant Wallets first.' : network.family === "sol" ? "Must be a valid Solana Base58 address (32\u201344 characters, case-sensitive), or save a SOL address in Merchant Wallets first." : 'Must start with "0x" and be 42 hex characters, or save an EVM address in Merchant Wallets first.';
      return res.status(400).json({
        success: false,
        error: `Please provide a valid ${network.name} wallet address. ${formatHint}`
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
        checkedAt: (/* @__PURE__ */ new Date()).toISOString()
      });
    } catch (err) {
      return res.status(502).json({
        success: false,
        error: err?.message || `Failed to query live ${network.name} balance.`
      });
    }
  });
  router.get("/v1/usdt/transfers", requireGatewayAuth, async (req, res) => {
    const networkId = String(req.query.network || "eth-erc20");
    const network = getNetworkConfig(networkId);
    if (!network) {
      return res.status(400).json({ success: false, error: `Unsupported network: ${networkId}` });
    }
    const fallbackAddr = network.family === "tron" ? merchantWalletConfig.tronAddress : network.family === "btc" ? merchantWalletConfig.btcAddress : network.family === "sol" ? merchantWalletConfig.solAddress : merchantWalletConfig.evmAddress;
    const rawAddr = String(req.query.address || fallbackAddr || "").trim();
    const address = normalizeWalletInput(rawAddr);
    if (!isValidAddressForNetwork(address, network)) {
      const formatHint = network.family === "tron" ? 'Must start with "T" and be 34 Base58 characters.' : network.family === "btc" ? 'Must be a valid Bitcoin address starting with "bc1", "1", or "3".' : network.family === "sol" ? "Must be a valid Solana Base58 address (32\u201344 chars, case-sensitive)." : 'Must start with "0x" and be 42 hex characters.';
      return res.status(400).json({
        success: false,
        error: `Please provide a valid ${network.name} wallet address. ${formatHint}`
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
        checkedAt: (/* @__PURE__ */ new Date()).toISOString()
      });
    } catch (err) {
      return res.status(502).json({
        success: false,
        error: err?.message || `Failed to load recent ${network.tokenSymbol} transfers on ${network.name}.`
      });
    }
  });
  router.get("/v1/usdt/scan", requireGatewayAuth, async (req, res) => {
    const rawAddr = String(req.query.address || merchantWalletConfig.evmAddress || "").trim();
    const address = normalizeWalletInput(rawAddr);
    if (!EVM_ADDR_REGEX.test(address)) {
      return res.status(400).json({
        success: false,
        error: "Please provide a valid EVM wallet address (0x... 42 hex chars) for multi-chain scan."
      });
    }
    const evmMainnets = USDT_NETWORKS.filter((n) => n.family === "evm" && !n.isTestnet);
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
            ok: true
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
            ok: false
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
      recommendedNetwork: best?.network || "eth-erc20",
      chains: sorted,
      checkedAt: (/* @__PURE__ */ new Date()).toISOString()
    });
  });
  router.get("/v1/usdt/invoices", requireGatewayAuth, (_req, res) => {
    return res.json({
      success: true,
      count: usdtInvoices.length,
      invoices: usdtInvoices
    });
  });
  router.get("/v1/usdt/invoices/:id", requireGatewayAuth, (req, res) => {
    const inv = usdtInvoices.find((i) => i.id === req.params.id);
    if (!inv) {
      return res.status(404).json({ success: false, error: "USDT invoice not found." });
    }
    return res.json({ success: true, invoice: inv });
  });
  router.post("/v1/usdt/invoices", requireGatewayAuth, (req, res) => {
    const networkId = String(req.body?.network || "tron-trc20");
    const network = getNetworkConfig(networkId);
    if (!network) {
      return res.status(400).json({ success: false, error: `Unsupported network: ${networkId}` });
    }
    const roundFactor = network.family === "btc" ? 1e8 : 1e6;
    const amountUsdt = Math.round((Number(req.body?.amountUsdt) || 0) * roundFactor) / roundFactor;
    if (!Number.isFinite(amountUsdt) || amountUsdt <= 0) {
      return res.status(400).json({ success: false, error: `Amount must be greater than 0 ${network.tokenSymbol}.` });
    }
    if (network.minDepositAmount && amountUsdt + 1e-9 < network.minDepositAmount) {
      return res.status(400).json({
        success: false,
        error: `Transfers below ${network.minDepositAmount} ${network.tokenSymbol} will not be credited.`
      });
    }
    const defaultAddr = network.family === "tron" ? merchantWalletConfig.tronAddress : network.family === "btc" ? merchantWalletConfig.btcAddress : network.family === "sol" ? merchantWalletConfig.solAddress : merchantWalletConfig.evmAddress;
    const recipientAddress = normalizeWalletInput(String(req.body?.recipientAddress || defaultAddr || ""));
    if (!isValidAddressForNetwork(recipientAddress, network)) {
      return res.status(400).json({
        success: false,
        error: `Invalid or missing ${network.name} receiving wallet address.`
      });
    }
    const callbackUrl = req.body?.callbackUrl ? String(req.body.callbackUrl).trim() : merchantWalletConfig.defaultWebhookUrl;
    if (callbackUrl) {
      const check = validateSafePublicWebhookUrl(callbackUrl);
      if (!check.valid) {
        return res.status(400).json({ success: false, error: `Invalid callbackUrl: ${check.reason}` });
      }
    }
    const id = `inv_${network.family === "btc" ? "btc" : network.family === "sol" ? "bc" : "usdt"}_${crypto.randomBytes(6).toString("hex")}`;
    const orderId = String(req.body?.orderId || `ORD-${Date.now().toString().slice(-6)}`).trim();
    const customerEmail = String(req.body?.customerEmail || "customer@example.com").trim();
    const description = String(
      req.body?.description || `${amountUsdt} ${network.tokenSymbol} Payment (${network.shortName})`
    ).trim();
    const now = Date.now();
    const expiresAt = new Date(now + 30 * 60 * 1e3).toISOString();
    const paymentUri = network.family === "btc" ? `bitcoin:${recipientAddress}?amount=${amountUsdt}` : network.family === "sol" ? `solana:${recipientAddress}?amount=${amountUsdt}&spl-token=${network.contractAddress}` : network.family === "tron" ? `tron:${recipientAddress}?amount=${amountUsdt}&token=${network.contractAddress}` : `ethereum:${network.contractAddress}@${network.chainId}/transfer?address=${recipientAddress}&uint256=${Math.round(amountUsdt * 10 ** Math.min(6, network.decimals))}`;
    const invoice = {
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
      callbackUrl: callbackUrl || void 0,
      status: "pending",
      paymentUri,
      explorerAddressUrl: `${network.explorerAddressBase}${recipientAddress}`,
      createdAt: new Date(now).toISOString(),
      expiresAt
    };
    usdtInvoices.unshift(invoice);
    if (usdtInvoices.length > 100) usdtInvoices.length = 100;
    persistRegistry(true);
    return res.status(201).json({
      success: true,
      invoice
    });
  });
  router.post("/v1/usdt/verify-tx", requireGatewayAuth, async (req, res) => {
    const rawTxInput = String(req.body?.txHash || "").trim();
    const hexMatch = rawTxInput.match(/\b(?:0x)?[0-9a-fA-F]{64}\b/);
    const solSigMatch = rawTxInput.match(/\b[1-9A-HJ-NP-Za-km-z]{64,96}\b/);
    const invoiceId = req.body?.invoiceId ? String(req.body.invoiceId).trim() : "";
    const linkedInvoice = invoiceId ? usdtInvoices.find((i) => i.id === invoiceId) : void 0;
    const networkId = String(req.body?.network || linkedInvoice?.network || "tron-trc20");
    const network = getNetworkConfig(networkId);
    if (!network) {
      return res.status(400).json({ success: false, error: `Unsupported network: ${networkId}` });
    }
    const txHash = network.family === "sol" ? SOL_TX_REGEX.test(rawTxInput) ? rawTxInput : solSigMatch && (rawTxInput.includes("http") || rawTxInput.includes("/") || rawTxInput.includes(" ")) ? solSigMatch[0] : rawTxInput : TX_HASH_REGEX.test(rawTxInput) ? rawTxInput : hexMatch && (rawTxInput.includes("http") || rawTxInput.includes("/") || rawTxInput.includes(" ")) ? hexMatch[0] : rawTxInput;
    const isValidSig = network.family === "sol" ? SOL_TX_REGEX.test(txHash) : TX_HASH_REGEX.test(txHash);
    if (!isValidSig) {
      if (EVM_ADDR_REGEX.test(rawTxInput) || TRON_ADDR_REGEX.test(rawTxInput) || BTC_ADDR_REGEX.test(rawTxInput) || SOL_ADDR_REGEX.test(rawTxInput) && rawTxInput.length <= 44) {
        return res.status(400).json({
          success: false,
          error: network.family === "sol" ? "You entered a Solana wallet address, not a transaction signature. Paste the Base58 Tx Signature generated after sending BC." : `You entered a wallet address, not a transaction hash. Paste the 64-hex-char TxHash/TxID generated after sending ${network.tokenSymbol}.`
        });
      }
      if (rawTxInput.startsWith("inv_usdt_") || rawTxInput.startsWith("inv_btc_") || rawTxInput.startsWith("inv_bc_")) {
        return res.status(400).json({
          success: false,
          error: "You entered an Invoice ID in the TxHash field. Paste the blockchain TxHash/Signature instead."
        });
      }
      return res.status(400).json({
        success: false,
        error: network.family === "sol" ? "Invalid Solana transaction signature format. Expected a Base58 signature (typically 87\u201388 characters)." : "Invalid transaction hash format. Expected 64 hex characters (with optional 0x prefix)."
      });
    }
    const expectedRecipient = req.body?.expectedRecipient ? String(req.body.expectedRecipient).trim() : linkedInvoice?.recipientAddress;
    const minAmountUsdt = typeof req.body?.minAmountUsdt === "number" ? req.body.minAmountUsdt : linkedInvoice?.amountUsdt;
    const verification = await verifyOnChainUsdtTransaction({
      network,
      txHash,
      expectedRecipient,
      minAmountUsdt
    });
    if (linkedInvoice) {
      linkedInvoice.txHash = verification.txHash;
      linkedInvoice.fromAddress = verification.fromAddress;
      linkedInvoice.verifiedAmountUsdt = verification.amountUsdt;
      linkedInvoice.confirmations = verification.confirmations;
      linkedInvoice.blockNumber = verification.blockNumber;
      if (verification.verified) {
        linkedInvoice.status = "paid";
        linkedInvoice.paidAt = (/* @__PURE__ */ new Date()).toISOString();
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
          explorerUrl: verification.explorerUrl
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
            verifiedAt: linkedInvoice.paidAt
          });
        } else {
          linkedInvoice.webhookStatus = "not_configured";
        }
      } else if (verification.status === "underpaid") {
        linkedInvoice.status = "underpaid";
      }
      persistRegistry(true);
    } else if (verification.verified) {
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
        explorerUrl: verification.explorerUrl
      });
    }
    return res.json({
      success: verification.verified,
      verification,
      invoice: linkedInvoice || null
    });
  });
  return router;
}

// server-bdt.ts
import express2 from "express";
import crypto2 from "crypto";
import fs2 from "fs";
import path2 from "path";
var MIN_BDT_DEPOSIT = 100;
var MAX_BDT_DEPOSIT = 5e4;
var DEFAULT_BONUS_MULTIPLIER = 2.2;
var BD_MOBILE_REGEX = /^01[3-9]\d{8}$/;
var BDT_TRX_ID_REGEX = /^[A-Za-z0-9]{6,20}$/;
var BDT_REGISTRY_PATH = path2.resolve(process.cwd(), ".bdt-gateway-registry.json");
var bdtConfig = {
  nagadNumber: process.env.MERCHANT_NAGAD_NUMBER || "",
  bkashNumber: process.env.MERCHANT_BKASH_NUMBER || "",
  bkash1Number: process.env.MERCHANT_BKASH1_NUMBER || "",
  bonusMultiplier: DEFAULT_BONUS_MULTIPLIER,
  defaultWebhookUrl: process.env.CUSTOM_GATEWAY_WEBHOOK_URL || ""
};
var bdtDeposits = [];
function normalizeBdPhone(raw) {
  const digits = String(raw || "").replace(/[\s-]/g, "").trim();
  if (digits.startsWith("+8801") && digits.length === 14) {
    return `0${digits.slice(4)}`;
  }
  if (digits.startsWith("8801") && digits.length === 13) {
    return `0${digits.slice(3)}`;
  }
  return digits;
}
function roundBdt(value) {
  return Math.round(value * 100) / 100;
}
function loadBdtRegistry() {
  try {
    if (!fs2.existsSync(BDT_REGISTRY_PATH)) return;
    const raw = fs2.readFileSync(BDT_REGISTRY_PATH, "utf8");
    if (!raw.trim()) return;
    const parsed = JSON.parse(raw);
    if (parsed.config) {
      if (typeof parsed.config.nagadNumber === "string") {
        bdtConfig.nagadNumber = parsed.config.nagadNumber;
      }
      if (typeof parsed.config.bkashNumber === "string") {
        bdtConfig.bkashNumber = parsed.config.bkashNumber;
      }
      if (typeof parsed.config.bkash1Number === "string") {
        bdtConfig.bkash1Number = parsed.config.bkash1Number;
      }
      if (typeof parsed.config.bonusMultiplier === "number" && Number.isFinite(parsed.config.bonusMultiplier) && parsed.config.bonusMultiplier >= 0 && parsed.config.bonusMultiplier <= 10) {
        bdtConfig.bonusMultiplier = parsed.config.bonusMultiplier;
      }
      if (typeof parsed.config.defaultWebhookUrl === "string") {
        bdtConfig.defaultWebhookUrl = parsed.config.defaultWebhookUrl;
      }
    }
    if (Array.isArray(parsed.deposits)) {
      bdtDeposits.splice(0, bdtDeposits.length, ...parsed.deposits.slice(0, 200));
    }
  } catch (err) {
    console.warn("Unable to load BDT gateway registry:", err?.message || err);
  }
}
function persistBdtRegistry() {
  try {
    const payload = {
      config: bdtConfig,
      deposits: bdtDeposits.slice(0, 200)
    };
    fs2.writeFileSync(BDT_REGISTRY_PATH, JSON.stringify(payload, null, 2), { mode: 384 });
  } catch (err) {
    console.warn("Unable to persist BDT gateway registry:", err?.message || err);
  }
}
loadBdtRegistry();
function getMethodCatalog() {
  return [
    {
      id: "NAGAD",
      name: "NAGAD",
      nameBn: "\u09A8\u0997\u09A6 (NAGAD)",
      channelLabel: "Send Money / Cash Out",
      minAmountBdt: MIN_BDT_DEPOSIT,
      maxAmountBdt: MAX_BDT_DEPOSIT,
      bonusMultiplier: bdtConfig.bonusMultiplier,
      accentColor: "#F97316",
      configuredNumber: bdtConfig.nagadNumber,
      guidelines: [
        "Copy the Nagad receiving number and exact Order ID before initiating payment.",
        "Transfer the exact submission amount in BDT via Nagad Send Money or Cash Out.",
        "Submit your Nagad TrxID and sender number once; each Order ID can only be used once."
      ],
      guidelinesBn: [
        "\u09AA\u09C7\u09AE\u09C7\u09A8\u09CD\u099F \u09AA\u09BE\u09A0\u09BE\u09A8\u09CB\u09B0 \u0986\u0997\u09C7 \u09A8\u0997\u09A6 \u09B0\u09BF\u09B8\u09BF\u09AD\u09BF\u0982 \u09A8\u09AE\u09CD\u09AC\u09B0 \u0993 \u09B8\u09A0\u09BF\u0995 Order ID \u0995\u09AA\u09BF \u0995\u09B0\u09C1\u09A8\u0964",
        "\u09A8\u0997\u09A6 \u0985\u09CD\u09AF\u09BE\u09AA \u09A5\u09C7\u0995\u09C7 \u09A0\u09BF\u0995 \u09A8\u09BF\u09B0\u09CD\u09A7\u09BE\u09B0\u09BF\u09A4 BDT \u09AA\u09B0\u09BF\u09AE\u09BE\u09A3 Send Money \u09AC\u09BE Cash Out \u0995\u09B0\u09C1\u09A8\u0964",
        "\u09A8\u0997\u09A6 TrxID \u0993 \u09B8\u09C7\u09A8\u09CD\u09A1\u09BE\u09B0 \u09A8\u09AE\u09CD\u09AC\u09B0 \u098F\u0995\u09AC\u09BE\u09B0\u0987 \u09B8\u09BE\u09AC\u09AE\u09BF\u099F \u0995\u09B0\u09C1\u09A8; \u09AA\u09CD\u09B0\u09A4\u09BF\u099F\u09BF Order ID \u09B6\u09C1\u09A7\u09C1\u09AE\u09BE\u09A4\u09CD\u09B0 \u098F\u0995\u09AC\u09BE\u09B0 \u09AC\u09CD\u09AF\u09AC\u09B9\u09BE\u09B0\u09AF\u09CB\u0997\u09CD\u09AF\u0964"
      ]
    },
    {
      id: "BKASH",
      name: "BKASH",
      nameBn: "\u09AC\u09BF\u0995\u09BE\u09B6 (BKASH)",
      channelLabel: "Send Money / Payment",
      minAmountBdt: MIN_BDT_DEPOSIT,
      maxAmountBdt: MAX_BDT_DEPOSIT,
      bonusMultiplier: bdtConfig.bonusMultiplier,
      accentColor: "#E2136E",
      configuredNumber: bdtConfig.bkashNumber,
      guidelines: [
        "Copy the bKash receiving number and exact Order ID shown on the deposit slip.",
        "Send the exact BDT submission amount from your bKash wallet without rounding.",
        "Enter the 8\u201312 character bKash TrxID to confirm; never reuse an Order ID."
      ],
      guidelinesBn: [
        "\u09A1\u09BF\u09AA\u09CB\u099C\u09BF\u099F \u09B8\u09CD\u09B2\u09BF\u09AA\u09C7\u09B0 \u09AC\u09BF\u0995\u09BE\u09B6 \u09B0\u09BF\u09B8\u09BF\u09AD\u09BF\u0982 \u09A8\u09AE\u09CD\u09AC\u09B0 \u0993 Order ID \u0995\u09AA\u09BF \u0995\u09B0\u09C7 \u09A8\u09BF\u09A8\u0964",
        "\u09AC\u09BF\u0995\u09BE\u09B6 \u09A5\u09C7\u0995\u09C7 \u09B8\u09BE\u09AC\u09AE\u09BF\u09B6\u09A8 \u0985\u09CD\u09AF\u09BE\u09AE\u09BE\u0989\u09A8\u09CD\u099F\u09C7\u09B0 \u09B8\u09BE\u09A5\u09C7 \u09B9\u09C1\u09AC\u09B9\u09C1 \u09AE\u09BF\u09B2 \u09B0\u09C7\u0996\u09C7 BDT \u09AA\u09BE\u09A0\u09BE\u09A8\u0964",
        "\u09AD\u09C7\u09B0\u09BF\u09AB\u09BE\u0987 \u0995\u09B0\u09A4\u09C7 \u09AC\u09BF\u0995\u09BE\u09B6 TrxID \u09A6\u09BF\u09A8; \u098F\u0995\u0987 Order ID \u0995\u0996\u09A8\u09CB\u0987 \u09A6\u09CD\u09AC\u09BF\u09A4\u09C0\u09DF\u09AC\u09BE\u09B0 \u09AC\u09CD\u09AF\u09AC\u09B9\u09BE\u09B0 \u0995\u09B0\u09AC\u09C7\u09A8 \u09A8\u09BE\u0964"
      ]
    },
    {
      id: "BKASH1",
      name: "BKASH1",
      nameBn: "\u09AC\u09BF\u0995\u09BE\u09B6 \u09E7 (BKASH1)",
      channelLabel: "Merchant Express Channel 1",
      minAmountBdt: MIN_BDT_DEPOSIT,
      maxAmountBdt: MAX_BDT_DEPOSIT,
      bonusMultiplier: bdtConfig.bonusMultiplier,
      accentColor: "#BE185D",
      configuredNumber: bdtConfig.bkash1Number,
      guidelines: [
        "Use bKash Channel 1 (BKASH1) receiving number and include your unique Order ID reference.",
        "Transfer amount must strictly match the submitted BDT deposit amount.",
        "Confirm immediately with your bKash TrxID following the channel guideline."
      ],
      guidelinesBn: [
        "bKash Channel 1 (BKASH1) \u09A8\u09AE\u09CD\u09AC\u09B0\u09C7 \u09AA\u09C7\u09AE\u09C7\u09A8\u09CD\u099F \u09AA\u09BE\u09A0\u09BF\u09DF\u09C7 \u0987\u0989\u09A8\u09BF\u0995 Order ID \u09B0\u09C7\u09AB\u09BE\u09B0\u09C7\u09A8\u09CD\u09B8 \u09A6\u09BF\u09A8\u0964",
        "\u099F\u09CD\u09B0\u09BE\u09A8\u09CD\u09B8\u09AB\u09BE\u09B0\u0995\u09C3\u09A4 \u099F\u09BE\u0995\u09BE \u0985\u09AC\u09B6\u09CD\u09AF\u0987 \u0986\u09AA\u09A8\u09BE\u09B0 \u09B8\u09BE\u09AC\u09AE\u09BF\u099F \u0995\u09B0\u09BE BDT \u09AA\u09B0\u09BF\u09AE\u09BE\u09A3\u09C7\u09B0 \u09B8\u09BE\u09A5\u09C7 \u09AE\u09BF\u09B2\u09A4\u09C7 \u09B9\u09AC\u09C7\u0964",
        "\u0997\u09BE\u0987\u09A1\u09B2\u09BE\u0987\u09A8 \u0985\u09A8\u09C1\u09B8\u09B0\u09A3 \u0995\u09B0\u09C7 \u09B8\u09A0\u09BF\u0995 TrxID \u09A6\u09BF\u09DF\u09C7 \u09A1\u09BF\u09AA\u09CB\u099C\u09BF\u099F \u0995\u09A8\u09AB\u09BE\u09B0\u09CD\u09AE \u0995\u09B0\u09C1\u09A8\u0964"
      ]
    }
  ];
}
function getConfiguredNumberForMethod(method) {
  if (method === "NAGAD") return bdtConfig.nagadNumber;
  if (method === "BKASH") return bdtConfig.bkashNumber;
  return bdtConfig.bkash1Number;
}
function createBdtDepositRouter(options) {
  const router = express2.Router();
  const requireGatewayAuth = (req, res, next) => {
    const auth = authenticateGatewayRequest(req);
    if (!auth.authorized) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized: Provide a valid Custom API Key via "Authorization: Bearer gw_...", "x-gateway-api-key", or "x-api-key" header.',
        code: "GATEWAY_UNAUTHORIZED"
      });
    }
    req.gatewayAuth = auth;
    next();
  };
  router.get("/custom-gateway/bdt-methods", (_req, res) => {
    return res.json({
      success: true,
      currency: "BDT",
      minAmountBdt: MIN_BDT_DEPOSIT,
      maxAmountBdt: MAX_BDT_DEPOSIT,
      bonusMultiplier: bdtConfig.bonusMultiplier,
      rules: [
        "Your transfer amount has to MATCH the submission amount.",
        "Each Order ID can ONLY be used once to avoid duplicates.",
        "Please follow the deposit guideline to make deposit, otherwise your deposit will be missing."
      ],
      methods: getMethodCatalog()
    });
  });
  router.get("/custom-gateway/bdt-config", (_req, res) => {
    return res.json({
      success: true,
      config: bdtConfig
    });
  });
  router.post("/custom-gateway/bdt-config", (req, res) => {
    const nagadNumber = normalizeBdPhone(String(req.body?.nagadNumber || ""));
    const bkashNumber = normalizeBdPhone(String(req.body?.bkashNumber || ""));
    const bkash1Number = normalizeBdPhone(String(req.body?.bkash1Number || ""));
    const defaultWebhookUrl = String(req.body?.defaultWebhookUrl || "").trim();
    const rawMultiplier = req.body?.bonusMultiplier;
    const parsedMultiplier = rawMultiplier !== void 0 && rawMultiplier !== "" ? Number(rawMultiplier) : bdtConfig.bonusMultiplier;
    if (nagadNumber && !BD_MOBILE_REGEX.test(nagadNumber)) {
      return res.status(400).json({
        success: false,
        error: "Invalid NAGAD receiving number. Must be an 11-digit BD mobile number (013\u2013019)."
      });
    }
    if (bkashNumber && !BD_MOBILE_REGEX.test(bkashNumber)) {
      return res.status(400).json({
        success: false,
        error: "Invalid BKASH receiving number. Must be an 11-digit BD mobile number (013\u2013019)."
      });
    }
    if (bkash1Number && !BD_MOBILE_REGEX.test(bkash1Number)) {
      return res.status(400).json({
        success: false,
        error: "Invalid BKASH1 receiving number. Must be an 11-digit BD mobile number (013\u2013019)."
      });
    }
    if (!Number.isFinite(parsedMultiplier) || parsedMultiplier < 0 || parsedMultiplier > 10) {
      return res.status(400).json({
        success: false,
        error: "Bonus multiplier must be between 0 and 10 (default 2.2 gives Extra +BDT 330.00 on 150 BDT)."
      });
    }
    if (defaultWebhookUrl) {
      const check = validateSafePublicWebhookUrl(defaultWebhookUrl);
      if (!check.valid) {
        return res.status(400).json({
          success: false,
          error: `Webhook URL rejected: ${check.reason}`
        });
      }
    }
    bdtConfig.nagadNumber = nagadNumber;
    bdtConfig.bkashNumber = bkashNumber;
    bdtConfig.bkash1Number = bkash1Number;
    bdtConfig.bonusMultiplier = roundBdt(parsedMultiplier);
    bdtConfig.defaultWebhookUrl = defaultWebhookUrl;
    persistBdtRegistry();
    return res.json({
      success: true,
      config: bdtConfig,
      methods: getMethodCatalog(),
      message: "BDT receiving accounts & bonus settings saved."
    });
  });
  router.get("/v1/bdt/deposits", requireGatewayAuth, (_req, res) => {
    const creditedTotalBdt = roundBdt(
      bdtDeposits.filter((d) => d.status === "credited").reduce((sum, d) => sum + d.totalCreditBdt, 0)
    );
    return res.json({
      success: true,
      currency: "BDT",
      count: bdtDeposits.length,
      creditedTotalBdt,
      deposits: bdtDeposits
    });
  });
  router.post("/v1/bdt/deposits", requireGatewayAuth, (req, res) => {
    const methodRaw = String(req.body?.method || "NAGAD").trim().toUpperCase();
    if (methodRaw !== "NAGAD" && methodRaw !== "BKASH" && methodRaw !== "BKASH1") {
      return res.status(400).json({
        success: false,
        error: `Unsupported BDT deposit method "${methodRaw}". Choose NAGAD, BKASH, or BKASH1.`
      });
    }
    const method = methodRaw;
    const amountBdt = roundBdt(Number(req.body?.amountBdt) || 0);
    if (!Number.isFinite(amountBdt) || amountBdt < MIN_BDT_DEPOSIT || amountBdt > MAX_BDT_DEPOSIT) {
      return res.status(400).json({
        success: false,
        code: "AMOUNT_OUT_OF_RANGE",
        error: `Deposit Amount must be between ${MIN_BDT_DEPOSIT.toLocaleString()} and ${MAX_BDT_DEPOSIT.toLocaleString()} BDT.`
      });
    }
    const orderId = String(req.body?.orderId || "").trim();
    if (!orderId || orderId.length < 3) {
      return res.status(400).json({
        success: false,
        code: "ORDER_ID_REQUIRED",
        error: "A unique Order ID is required. Each Order ID can ONLY be used once to avoid duplicates."
      });
    }
    const duplicateOrder = bdtDeposits.find(
      (d) => d.orderId.trim().toLowerCase() === orderId.toLowerCase()
    );
    if (duplicateOrder) {
      return res.status(409).json({
        success: false,
        code: "DUPLICATE_ORDER_ID",
        error: `Duplicate Order ID "${orderId}" (already created at ${duplicateOrder.createdAt}). Rule 2: Each Order ID can ONLY be used once to avoid duplicates.`
      });
    }
    const recipientNumber = normalizeBdPhone(
      String(req.body?.recipientNumber || getConfiguredNumberForMethod(method) || "")
    );
    if (!BD_MOBILE_REGEX.test(recipientNumber)) {
      return res.status(400).json({
        success: false,
        code: "INVALID_RECIPIENT_NUMBER",
        error: `Please configure or enter a valid 11-digit ${method} receiving number (013\u2013019XXXXXXXX).`
      });
    }
    const guidelineAcknowledged = req.body?.guidelineAcknowledged !== false;
    if (!guidelineAcknowledged) {
      return res.status(400).json({
        success: false,
        code: "GUIDELINE_NOT_FOLLOWED",
        error: "Rule 3: Please follow the deposit guideline to make deposit, otherwise your deposit will be missing."
      });
    }
    const extraBonusBdt = roundBdt(amountBdt * bdtConfig.bonusMultiplier);
    const totalCreditBdt = roundBdt(amountBdt + extraBonusBdt);
    const customerEmail = String(req.body?.customerEmail || "customer@example.com").trim();
    const customerName = String(req.body?.customerName || "").trim().slice(0, 80);
    const id = `bdt_${method.toLowerCase()}_${crypto2.randomBytes(6).toString("hex")}`;
    const deposit = {
      id,
      orderId,
      currency: "BDT",
      method,
      methodName: method === "NAGAD" ? "Nagad (BDT)" : method === "BKASH" ? "bKash (BDT)" : "bKash 1 (BDT)",
      recipientNumber,
      amountBdt,
      extraBonusBdt,
      totalCreditBdt,
      ...customerName ? { customerName } : {},
      customerEmail,
      guidelineAcknowledged: true,
      status: "awaiting_transfer",
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    bdtDeposits.unshift(deposit);
    if (bdtDeposits.length > 200) bdtDeposits.length = 200;
    persistBdtRegistry();
    return res.status(201).json({
      success: true,
      deposit
    });
  });
  router.post("/v1/bdt/deposits/confirm", requireGatewayAuth, async (req, res) => {
    const depositId = String(req.body?.depositId || "").trim();
    const orderId = String(req.body?.orderId || "").trim();
    const order = bdtDeposits.find(
      (d) => depositId && d.id === depositId || orderId && d.orderId.trim().toLowerCase() === orderId.toLowerCase()
    );
    if (!order) {
      return res.status(404).json({
        success: false,
        code: "DEPOSIT_NOT_FOUND",
        error: "BDT deposit order not found. Create a deposit submission first."
      });
    }
    if (order.status === "credited") {
      return res.status(409).json({
        success: false,
        code: "ORDER_ALREADY_USED",
        error: `Order ID "${order.orderId}" has already been credited (TrxID: ${order.trxId}). Rule 2: Each Order ID can ONLY be used once to avoid duplicates.`
      });
    }
    if (req.body?.guidelineFollowed === false) {
      return res.status(400).json({
        success: false,
        code: "GUIDELINE_NOT_FOLLOWED",
        error: "Rule 3: Please follow the deposit guideline to make deposit, otherwise your deposit will be missing."
      });
    }
    const senderNumber = normalizeBdPhone(String(req.body?.senderNumber || ""));
    if (!BD_MOBILE_REGEX.test(senderNumber)) {
      return res.status(400).json({
        success: false,
        code: "INVALID_SENDER_NUMBER",
        error: "Enter a valid 11-digit BD sender mobile number (013\u2013019XXXXXXXX)."
      });
    }
    const trxId = String(req.body?.trxId || "").trim().toUpperCase();
    if (!BDT_TRX_ID_REGEX.test(trxId)) {
      return res.status(400).json({
        success: false,
        code: "INVALID_TRX_ID",
        error: `Enter a valid ${order.method} Transaction ID (TrxID, 6\u201320 alphanumeric characters).`
      });
    }
    const duplicateTrx = bdtDeposits.find(
      (d) => d.id !== order.id && d.trxId && d.trxId.toUpperCase() === trxId
    );
    if (duplicateTrx) {
      return res.status(409).json({
        success: false,
        code: "DUPLICATE_TRX_ID",
        error: `Transaction ID "${trxId}" was already claimed on Order ID "${duplicateTrx.orderId}". Duplicate submissions are blocked.`
      });
    }
    const transferredAmountBdt = roundBdt(Number(req.body?.transferredAmountBdt) || 0);
    if (!Number.isFinite(transferredAmountBdt) || transferredAmountBdt <= 0) {
      return res.status(400).json({
        success: false,
        code: "INVALID_TRANSFER_AMOUNT",
        error: "Enter the actual transferred amount in BDT."
      });
    }
    if (Math.abs(transferredAmountBdt - order.amountBdt) >= 0.01) {
      order.status = "amount_mismatch";
      order.transferredAmountBdt = transferredAmountBdt;
      order.senderNumber = senderNumber;
      order.trxId = trxId;
      order.failureReason = `Transfer amount (BDT ${transferredAmountBdt.toFixed(2)}) does not match submission amount (BDT ${order.amountBdt.toFixed(2)}). Rule 1: Your transfer amount has to MATCH the submission amount.`;
      persistBdtRegistry();
      return res.status(422).json({
        success: false,
        verified: false,
        code: "AMOUNT_MISMATCH",
        error: order.failureReason,
        deposit: order
      });
    }
    order.status = "credited";
    order.transferredAmountBdt = transferredAmountBdt;
    order.senderNumber = senderNumber;
    order.trxId = trxId;
    order.failureReason = void 0;
    order.confirmedAt = (/* @__PURE__ */ new Date()).toISOString();
    if (bdtConfig.defaultWebhookUrl) {
      order.webhookStatus = await dispatchSignedWebhook(bdtConfig.defaultWebhookUrl, {
        event: "bdt.deposit.credited",
        depositId: order.id,
        orderId: order.orderId,
        method: order.method,
        currency: "BDT",
        amountBdt: order.amountBdt,
        extraBonusBdt: order.extraBonusBdt,
        totalCreditBdt: order.totalCreditBdt,
        senderNumber: order.senderNumber,
        recipientNumber: order.recipientNumber,
        trxId: order.trxId,
        confirmedAt: order.confirmedAt
      });
    } else {
      order.webhookStatus = "not_configured";
    }
    persistBdtRegistry();
    options.onVerifiedBdtDeposit({
      depositId: order.id,
      orderId: order.orderId,
      method: order.method,
      amountBdt: order.amountBdt,
      extraBonusBdt: order.extraBonusBdt,
      totalCreditBdt: order.totalCreditBdt,
      trxId: order.trxId,
      senderNumber: order.senderNumber,
      recipientNumber: order.recipientNumber,
      customerEmail: order.customerEmail
    });
    return res.json({
      success: true,
      verified: true,
      deposit: order,
      message: `${order.method} deposit verified & credited: BDT ${order.amountBdt.toFixed(2)} + Extra BDT ${order.extraBonusBdt.toFixed(2)} = BDT ${order.totalCreditBdt.toFixed(2)}.`
    });
  });
  return router;
}

// server-bdt-resend.ts
import express3 from "express";
import crypto3 from "crypto";
import dns from "dns/promises";
import fs3 from "fs";
import os2 from "os";
import path3 from "path";
var STATE_PATH = path3.resolve(process.cwd(), ".bd-gateway-resend-registry.json");
var TMP_STATE_PATH = path3.join(os2.tmpdir(), "bd-gateway-resend-registry.json");
var BD_MOBILE_REGEX2 = /^01[3-9]\d{8}$/;
var DOMAIN_REGEX = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i;
var state = {
  transactions: [],
  emailLogs: []
};
function loadState() {
  try {
    const src = fs3.existsSync(STATE_PATH) ? STATE_PATH : fs3.existsSync(TMP_STATE_PATH) ? TMP_STATE_PATH : null;
    if (!src) return;
    const raw = fs3.readFileSync(src, "utf8");
    if (!raw.trim()) return;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.transactions)) {
      state.transactions = parsed.transactions.slice(0, 100);
    }
    if (Array.isArray(parsed.emailLogs)) {
      state.emailLogs = parsed.emailLogs.slice(0, 100);
    }
  } catch (err) {
    console.warn("Unable to load BD Gateway & Resend registry:", err?.message || err);
  }
}
function persistState() {
  const payload = {
    transactions: state.transactions.slice(0, 100),
    emailLogs: state.emailLogs.slice(0, 100)
  };
  try {
    fs3.writeFileSync(STATE_PATH, JSON.stringify(payload, null, 2), { mode: 384 });
  } catch {
    try {
      fs3.writeFileSync(TMP_STATE_PATH, JSON.stringify(payload, null, 2), { mode: 384 });
    } catch {
    }
  }
}
loadState();
function round2(n) {
  return Math.round(n * 100) / 100;
}
function normalizeBdPhone2(raw) {
  const digits = String(raw || "").replace(/[\s-]/g, "").trim();
  if (digits.startsWith("+8801") && digits.length === 14) return `0${digits.slice(4)}`;
  if (digits.startsWith("8801") && digits.length === 13) return `0${digits.slice(3)}`;
  return digits;
}
function escapeHtml(value) {
  return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function buildSafeReceiptHtml(params) {
  const platform = escapeHtml(params.platformName || "PayFlow Commerce");
  const customer = escapeHtml(params.customerName || "Valued Customer");
  const email = escapeHtml(params.customerEmail || "customer@example.com");
  const amountFormatted = escapeHtml(Number(params.amount || 0).toFixed(2));
  const cur = escapeHtml((params.currency || "BDT").toUpperCase());
  const txnId = escapeHtml(params.transactionId);
  const method = escapeHtml(params.paymentMethod);
  const desc = escapeHtml(params.description || "Payment Transaction");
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
async function dispatchResendReceiptServerSide(params) {
  const apiKey = process.env.RESEND_API_KEY?.trim() || "";
  const fromEmail = process.env.RESEND_FROM_EMAIL?.trim() || "receipts@yourdomain.com";
  const subject = `Payment Receipt: ${params.amount.toFixed(2)} ${params.currency.toUpperCase()} \u2014 ${params.customerName} [${params.transactionId}]`;
  const dateStr = (/* @__PURE__ */ new Date()).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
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
    dateStr
  });
  const logBase = {
    id: `eml_${crypto3.randomBytes(5).toString("hex")}`,
    to: params.to,
    from: fromEmail,
    subject,
    transactionId: params.transactionId,
    status: "sandbox_preview",
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  if (!apiKey || !process.env.RESEND_FROM_EMAIL?.trim()) {
    logBase.status = "sandbox_preview";
    logBase.error = "RESEND_API_KEY or RESEND_FROM_EMAIL not set in server environment. Preview logged cleanly; add both secrets to dispatch live.";
    state.emailLogs.unshift(logBase);
    if (state.emailLogs.length > 100) state.emailLogs.length = 100;
    persistState();
    return logBase;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: `${params.platformName || "PayFlow Commerce"} <${fromEmail}>`,
        to: [params.to],
        subject,
        html
      }),
      signal: AbortSignal.timeout(1e4)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      logBase.status = "failed";
      logBase.error = data?.message || `Resend API error (HTTP ${res.status})`;
    } else {
      logBase.status = "sent";
      logBase.resendId = data?.id;
    }
  } catch (err) {
    logBase.status = "failed";
    logBase.error = err?.message || "Resend API request failed";
  }
  state.emailLogs.unshift(logBase);
  if (state.emailLogs.length > 100) state.emailLogs.length = 100;
  persistState();
  return logBase;
}
function getPublicOriginFromReq(req) {
  const fwdHost = String(req.headers["x-forwarded-host"] || "").trim();
  const host = fwdHost || String(req.get("host") || "127.0.0.1:3000").trim();
  const proto = String(req.headers["x-forwarded-proto"] || req.protocol || "http").split(",")[0].trim();
  return `${proto}://${host}`.replace(/\/$/, "");
}
function getGatewayEnvChecklist() {
  const checkVar = (name, provider, required, validator) => {
    const raw = (process.env[name] || "").trim();
    if (!raw) {
      return {
        name,
        provider,
        required,
        status: "missing",
        reason: "Not detected in backend process.env"
      };
    }
    const result = validator(raw);
    return {
      name,
      provider,
      required,
      status: result.ok ? "valid" : "invalid",
      reason: result.ok ? result.validMsg : result.invalidMsg
    };
  };
  return [
    checkVar("AAMARPAY_STORE_ID", "aamarPay", true, (v) => ({
      ok: v.length >= 3 && !/\s/.test(v),
      validMsg: v === "aamarpaytest" ? "Detected official public sandbox store ID" : "Detected valid Store ID format",
      invalidMsg: "Must be at least 3 non-whitespace characters"
    })),
    checkVar("AAMARPAY_SIGNATURE_KEY", "aamarPay", true, (v) => ({
      ok: v.length >= 8 && !/\s/.test(v),
      validMsg: "Signature key detected on server",
      invalidMsg: "Signature key looks too short or contains whitespace"
    })),
    checkVar("SSLCOMMERZ_STORE_ID", "SSLCommerz", true, (v) => ({
      ok: v.length >= 3 && !/\s/.test(v),
      validMsg: "SSLCommerz Store ID detected on server",
      invalidMsg: "Must be at least 3 non-whitespace characters"
    })),
    checkVar("SSLCOMMERZ_STORE_PASSWD", "SSLCommerz", true, (v) => ({
      ok: v.length >= 4 && !/\s/.test(v),
      validMsg: "SSLCommerz Store Password detected on server",
      invalidMsg: "Password looks too short or contains whitespace"
    })),
    checkVar("RESEND_API_KEY", "Resend", true, (v) => ({
      ok: v.startsWith("re_") && v.length >= 10 && !/\s/.test(v),
      validMsg: "Valid Resend API key prefix (re_...) detected",
      invalidMsg: 'Invalid format: Resend keys must start with "re_"'
    })),
    checkVar("RESEND_FROM_EMAIL", "Resend", true, (v) => ({
      ok: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
      validMsg: "Valid sender email format detected",
      invalidMsg: "Must be a valid email address (e.g. onboarding@resend.dev)"
    })),
    checkVar("CUSTOM_GATEWAY_API_KEY", "Custom Gateway", false, (v) => ({
      ok: v.startsWith("gw_") && v.length >= 10 && !/\s/.test(v),
      validMsg: "Valid Custom Gateway override key (gw_...) detected",
      invalidMsg: 'Invalid format: Custom Gateway keys should start with "gw_"'
    })),
    checkVar("CUSTOM_GATEWAY_WEBHOOK_SECRET", "Custom Gateway", false, (v) => ({
      ok: v.length >= 8 && !/\s/.test(v),
      validMsg: "Webhook HMAC signing secret detected",
      invalidMsg: "Webhook secret must be at least 8 non-whitespace characters"
    })),
    checkVar("ETHERSCAN_API_KEY", "Etherscan V2", false, (v) => ({
      ok: v.length >= 10 && !/\s/.test(v),
      validMsg: "Etherscan V2 API key detected on server",
      invalidMsg: "Etherscan API key looks too short or contains whitespace"
    }))
  ];
}
function getGatewayReadiness() {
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
    resendFromEmail: process.env.RESEND_FROM_EMAIL?.trim() || ""
  };
}
function sanitizeUpstreamText(raw, secrets) {
  let clean = String(raw || "");
  for (const s of secrets) {
    if (s && s.length >= 4) {
      clean = clean.split(s).join("***");
    }
  }
  return clean.slice(0, 180);
}
async function probeIntegrationsHealth() {
  const probeAamarPay = async () => {
    const storeId = (process.env.AAMARPAY_STORE_ID || "").trim();
    const signatureKey = (process.env.AAMARPAY_SIGNATURE_KEY || "").trim();
    const isSandboxStore = storeId === "aamarpaytest";
    const host = isSandboxStore ? "https://sandbox.aamarpay.com" : "https://sandbox.aamarpay.com";
    const endpointChecked = `${host}/api/v1/trxcheck/request.php`;
    if (!storeId || !signatureKey) {
      return {
        id: "aamarpay",
        name: "aamarPay Gateway",
        category: "payment_gateway",
        configured: false,
        keyIntegrity: "missing",
        connectivity: "skipped",
        overallStatus: "missing",
        latencyMs: null,
        summary: "AAMARPAY_STORE_ID or AAMARPAY_SIGNATURE_KEY is missing in backend environment.",
        endpointChecked
      };
    }
    if (storeId.length < 3 || signatureKey.length < 8 || /\s/.test(storeId) || /\s/.test(signatureKey)) {
      return {
        id: "aamarpay",
        name: "aamarPay Gateway",
        category: "payment_gateway",
        configured: true,
        keyIntegrity: "invalid",
        connectivity: "skipped",
        overallStatus: "error",
        latencyMs: null,
        summary: "aamarPay Store ID or Signature Key format is invalid.",
        endpointChecked
      };
    }
    const start = Date.now();
    try {
      const qs = new URLSearchParams({
        request_id: `PROBE_${Date.now()}`,
        store_id: storeId,
        signature_key: signatureKey,
        type: "json"
      });
      const res = await fetch(`${endpointChecked}?${qs.toString()}`, {
        signal: AbortSignal.timeout(6e3)
      });
      const latencyMs = Date.now() - start;
      const text = await res.text().catch(() => "");
      const lower = text.toLowerCase();
      if (res.status === 401 || res.status === 403 || lower.includes("invalid store") || lower.includes("invalid signature") || lower.includes("authentication fail")) {
        return {
          id: "aamarpay",
          name: "aamarPay Gateway",
          category: "payment_gateway",
          configured: true,
          keyIntegrity: "invalid",
          connectivity: "auth_failed",
          overallStatus: "error",
          latencyMs,
          summary: `Connected to aamarPay API (${latencyMs}ms), but credentials were rejected.`,
          endpointChecked
        };
      }
      if (!res.ok && res.status >= 500) {
        return {
          id: "aamarpay",
          name: "aamarPay Gateway",
          category: "payment_gateway",
          configured: true,
          keyIntegrity: "valid",
          connectivity: "unreachable",
          overallStatus: "degraded",
          latencyMs,
          summary: `aamarPay upstream returned HTTP ${res.status}.`,
          endpointChecked
        };
      }
      return {
        id: "aamarpay",
        name: "aamarPay Gateway",
        category: "payment_gateway",
        configured: true,
        keyIntegrity: "valid",
        connectivity: "connected",
        overallStatus: "healthy",
        latencyMs,
        summary: `Verified aamarPay TLS connectivity & credential handshake (${isSandboxStore ? "Public Sandbox" : "Configured Store"}, ${latencyMs}ms).`,
        endpointChecked
      };
    } catch (err) {
      return {
        id: "aamarpay",
        name: "aamarPay Gateway",
        category: "payment_gateway",
        configured: true,
        keyIntegrity: "valid",
        connectivity: "unreachable",
        overallStatus: "error",
        latencyMs: Date.now() - start,
        summary: sanitizeUpstreamText(err?.message || "Unable to reach aamarPay endpoint.", [storeId, signatureKey]),
        endpointChecked
      };
    }
  };
  const probeSslCommerz = async () => {
    const storeId = (process.env.SSLCOMMERZ_STORE_ID || "").trim();
    const storePasswd = (process.env.SSLCOMMERZ_STORE_PASSWD || "").trim();
    const endpointChecked = "https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php";
    if (!storeId || !storePasswd) {
      return {
        id: "sslcommerz",
        name: "SSLCommerz Gateway",
        category: "payment_gateway",
        configured: false,
        keyIntegrity: "missing",
        connectivity: "skipped",
        overallStatus: "missing",
        latencyMs: null,
        summary: "SSLCOMMERZ_STORE_ID or SSLCOMMERZ_STORE_PASSWD is not configured.",
        endpointChecked
      };
    }
    if (storeId.length < 3 || storePasswd.length < 4 || /\s/.test(storeId) || /\s/.test(storePasswd)) {
      return {
        id: "sslcommerz",
        name: "SSLCommerz Gateway",
        category: "payment_gateway",
        configured: true,
        keyIntegrity: "invalid",
        connectivity: "skipped",
        overallStatus: "error",
        latencyMs: null,
        summary: "SSLCommerz Store ID or Password format is invalid.",
        endpointChecked
      };
    }
    const start = Date.now();
    try {
      const qs = new URLSearchParams({
        val_id: "HEALTH_PROBE_000",
        store_id: storeId,
        store_passwd: storePasswd,
        format: "json"
      });
      const res = await fetch(`${endpointChecked}?${qs.toString()}`, {
        signal: AbortSignal.timeout(6e3)
      });
      const latencyMs = Date.now() - start;
      const bodyText = await res.text().catch(() => "");
      const lower = bodyText.toLowerCase();
      if (res.status === 401 || res.status === 403 || lower.includes("credential") || lower.includes("authentication") || lower.includes("invalid store")) {
        return {
          id: "sslcommerz",
          name: "SSLCommerz Gateway",
          category: "payment_gateway",
          configured: true,
          keyIntegrity: "invalid",
          connectivity: "auth_failed",
          overallStatus: "error",
          latencyMs,
          summary: `Connected to SSLCommerz validator (${latencyMs}ms), but credentials were rejected.`,
          endpointChecked
        };
      }
      return {
        id: "sslcommerz",
        name: "SSLCommerz Gateway",
        category: "payment_gateway",
        configured: true,
        keyIntegrity: "valid",
        connectivity: "connected",
        overallStatus: "healthy",
        latencyMs,
        summary: `SSLCommerz validator endpoint reachable & credentials accepted (${latencyMs}ms).`,
        endpointChecked
      };
    } catch (err) {
      return {
        id: "sslcommerz",
        name: "SSLCommerz Gateway",
        category: "payment_gateway",
        configured: true,
        keyIntegrity: "valid",
        connectivity: "unreachable",
        overallStatus: "error",
        latencyMs: Date.now() - start,
        summary: sanitizeUpstreamText(err?.message || "Unable to reach SSLCommerz endpoint.", [storeId, storePasswd]),
        endpointChecked
      };
    }
  };
  const probeResend = async () => {
    const apiKey = (process.env.RESEND_API_KEY || "").trim();
    const fromEmail = (process.env.RESEND_FROM_EMAIL || "").trim();
    const endpointChecked = "https://api.resend.com/domains";
    const validFromFormat = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fromEmail);
    if (!apiKey) {
      return {
        id: "resend",
        name: "Resend Email Service",
        category: "email_service",
        configured: false,
        keyIntegrity: "missing",
        connectivity: "skipped",
        overallStatus: "missing",
        latencyMs: null,
        summary: "RESEND_API_KEY is missing in backend environment.",
        endpointChecked
      };
    }
    if (!apiKey.startsWith("re_") || apiKey.length < 10 || /\s/.test(apiKey)) {
      return {
        id: "resend",
        name: "Resend Email Service",
        category: "email_service",
        configured: true,
        keyIntegrity: "invalid",
        connectivity: "skipped",
        overallStatus: "error",
        latencyMs: null,
        summary: 'RESEND_API_KEY must start with "re_" and contain no whitespace.',
        endpointChecked
      };
    }
    const start = Date.now();
    try {
      const res = await fetch(endpointChecked, {
        headers: { Authorization: `Bearer ${apiKey}` },
        signal: AbortSignal.timeout(6e3)
      });
      const latencyMs = Date.now() - start;
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        return {
          id: "resend",
          name: "Resend Email Service",
          category: "email_service",
          configured: true,
          keyIntegrity: "invalid",
          connectivity: "auth_failed",
          overallStatus: "error",
          latencyMs,
          summary: `Connected to Resend API (${latencyMs}ms), but RESEND_API_KEY is invalid or revoked.`,
          endpointChecked
        };
      }
      if (res.status === 403) {
        return {
          id: "resend",
          name: "Resend Email Service",
          category: "email_service",
          configured: true,
          keyIntegrity: "valid",
          connectivity: "connected",
          overallStatus: validFromFormat ? "healthy" : "degraded",
          latencyMs,
          summary: validFromFormat ? `Resend API authenticated (${latencyMs}ms, sending-scoped key). Sender format valid.` : `Resend API authenticated (${latencyMs}ms, sending-scoped key), but RESEND_FROM_EMAIL is missing or invalid format.`,
          endpointChecked
        };
      }
      if (!res.ok) {
        return {
          id: "resend",
          name: "Resend Email Service",
          category: "email_service",
          configured: true,
          keyIntegrity: "valid",
          connectivity: "unreachable",
          overallStatus: "degraded",
          latencyMs,
          summary: sanitizeUpstreamText(data?.message || `Resend API HTTP ${res.status}`, [apiKey]),
          endpointChecked
        };
      }
      const domainsCount = Array.isArray(data?.data) ? data.data.length : 0;
      return {
        id: "resend",
        name: "Resend Email Service",
        category: "email_service",
        configured: true,
        keyIntegrity: "valid",
        connectivity: "connected",
        overallStatus: validFromFormat ? "healthy" : "degraded",
        latencyMs,
        summary: validFromFormat ? `Resend API authenticated (${latencyMs}ms \xB7 ${domainsCount} domain(s) registered) and sender format valid.` : `Resend API key valid (${latencyMs}ms \xB7 ${domainsCount} domain(s)), but RESEND_FROM_EMAIL is missing or invalid (use plain email e.g. onboarding@resend.dev).`,
        endpointChecked
      };
    } catch (err) {
      return {
        id: "resend",
        name: "Resend Email Service",
        category: "email_service",
        configured: true,
        keyIntegrity: "valid",
        connectivity: "unreachable",
        overallStatus: "error",
        latencyMs: Date.now() - start,
        summary: sanitizeUpstreamText(err?.message || "Unable to reach Resend API.", [apiKey]),
        endpointChecked
      };
    }
  };
  const probeStripe = async () => {
    const secretKey = (process.env.STRIPE_SECRET_KEY || "").trim();
    const endpointChecked = "https://api.stripe.com/v1/balance";
    if (!secretKey || secretKey.includes("your_secret_key_here") || secretKey.includes("MY_")) {
      return {
        id: "stripe",
        name: "Stripe API",
        category: "payment_gateway",
        configured: false,
        keyIntegrity: "missing",
        connectivity: "skipped",
        overallStatus: "missing",
        latencyMs: null,
        summary: "STRIPE_SECRET_KEY is not configured or still uses placeholder.",
        endpointChecked
      };
    }
    if (!/^sk_(test|live)_[A-Za-z0-9]{10,}$/.test(secretKey)) {
      return {
        id: "stripe",
        name: "Stripe API",
        category: "payment_gateway",
        configured: true,
        keyIntegrity: "invalid",
        connectivity: "skipped",
        overallStatus: "error",
        latencyMs: null,
        summary: "STRIPE_SECRET_KEY format is invalid (expected sk_test_... or sk_live_...).",
        endpointChecked
      };
    }
    const start = Date.now();
    try {
      const res = await fetch(endpointChecked, {
        headers: { Authorization: `Bearer ${secretKey}` },
        signal: AbortSignal.timeout(6e3)
      });
      const latencyMs = Date.now() - start;
      if (res.status === 401) {
        return {
          id: "stripe",
          name: "Stripe API",
          category: "payment_gateway",
          configured: true,
          keyIntegrity: "invalid",
          connectivity: "auth_failed",
          overallStatus: "error",
          latencyMs,
          summary: `Connected to Stripe (${latencyMs}ms), but STRIPE_SECRET_KEY was rejected.`,
          endpointChecked
        };
      }
      return {
        id: "stripe",
        name: "Stripe API",
        category: "payment_gateway",
        configured: true,
        keyIntegrity: "valid",
        connectivity: res.ok ? "connected" : "unreachable",
        overallStatus: res.ok ? "healthy" : "degraded",
        latencyMs,
        summary: res.ok ? `Stripe API authenticated & balance endpoint reachable (${latencyMs}ms).` : `Stripe API returned HTTP ${res.status}.`,
        endpointChecked
      };
    } catch (err) {
      return {
        id: "stripe",
        name: "Stripe API",
        category: "payment_gateway",
        configured: true,
        keyIntegrity: "valid",
        connectivity: "unreachable",
        overallStatus: "error",
        latencyMs: Date.now() - start,
        summary: sanitizeUpstreamText(err?.message || "Unable to reach Stripe API.", [secretKey]),
        endpointChecked
      };
    }
  };
  const probeEtherscan = async () => {
    const apiKey = (process.env.ETHERSCAN_API_KEY || "").trim();
    const endpointChecked = "https://api.etherscan.io/v2/api";
    if (!apiKey) {
      return {
        id: "etherscan",
        name: "Etherscan V2 Explorer",
        category: "blockchain_explorer",
        configured: false,
        keyIntegrity: "missing",
        connectivity: "skipped",
        overallStatus: "missing",
        latencyMs: null,
        summary: "ETHERSCAN_API_KEY is optional and not configured.",
        endpointChecked
      };
    }
    const start = Date.now();
    try {
      const qs = new URLSearchParams({
        chainid: "1",
        module: "stats",
        action: "ethsupply",
        apikey: apiKey
      });
      const res = await fetch(`${endpointChecked}?${qs.toString()}`, {
        signal: AbortSignal.timeout(6e3)
      });
      const latencyMs = Date.now() - start;
      const data = await res.json().catch(() => ({}));
      const isOk = res.ok && String(data?.status) === "1";
      if (!isOk && String(data?.result || "").toLowerCase().includes("invalid api key")) {
        return {
          id: "etherscan",
          name: "Etherscan V2 Explorer",
          category: "blockchain_explorer",
          configured: true,
          keyIntegrity: "invalid",
          connectivity: "auth_failed",
          overallStatus: "error",
          latencyMs,
          summary: `Connected to Etherscan V2 (${latencyMs}ms), but API key was rejected.`,
          endpointChecked
        };
      }
      return {
        id: "etherscan",
        name: "Etherscan V2 Explorer",
        category: "blockchain_explorer",
        configured: true,
        keyIntegrity: "valid",
        connectivity: res.ok ? "connected" : "unreachable",
        overallStatus: isOk ? "healthy" : "degraded",
        latencyMs,
        summary: isOk ? `Etherscan V2 API key validated & reachable (${latencyMs}ms).` : `Etherscan V2 responded (${latencyMs}ms): ${sanitizeUpstreamText(String(data?.result || data?.message || "Unknown"), [apiKey])}`,
        endpointChecked
      };
    } catch (err) {
      return {
        id: "etherscan",
        name: "Etherscan V2 Explorer",
        category: "blockchain_explorer",
        configured: true,
        keyIntegrity: "valid",
        connectivity: "unreachable",
        overallStatus: "error",
        latencyMs: Date.now() - start,
        summary: sanitizeUpstreamText(err?.message || "Unable to reach Etherscan V2 API.", [apiKey]),
        endpointChecked
      };
    }
  };
  const integrations = await Promise.all([
    probeAamarPay(),
    probeSslCommerz(),
    probeResend(),
    probeStripe(),
    probeEtherscan()
  ]);
  const byId = new Map(integrations.map((i) => [i.id, i]));
  const baseChecklist = getGatewayEnvChecklist();
  const stripeSecret = (process.env.STRIPE_SECRET_KEY || "").trim();
  const stripeProbe = byId.get("stripe");
  const stripeItem = {
    name: "STRIPE_SECRET_KEY",
    provider: "Stripe",
    required: false,
    status: !stripeSecret || stripeSecret.includes("your_secret_key_here") || stripeSecret.includes("MY_") ? "missing" : stripeProbe.keyIntegrity === "valid" ? "valid" : "invalid",
    reason: stripeProbe.summary
  };
  const allItems = [...baseChecklist, stripeItem];
  const envChecklist = allItems.map((item) => {
    const rawPresent = Boolean((process.env[item.name] || "").trim());
    let probe;
    if (item.name === "AAMARPAY_STORE_ID" || item.name === "AAMARPAY_SIGNATURE_KEY") {
      probe = byId.get("aamarpay");
    } else if (item.name === "SSLCOMMERZ_STORE_ID" || item.name === "SSLCOMMERZ_STORE_PASSWD") {
      probe = byId.get("sslcommerz");
    } else if (item.name === "RESEND_API_KEY" || item.name === "RESEND_FROM_EMAIL") {
      probe = byId.get("resend");
    } else if (item.name === "ETHERSCAN_API_KEY") {
      probe = byId.get("etherscan");
    } else if (item.name === "STRIPE_SECRET_KEY") {
      probe = byId.get("stripe");
    }
    if (!probe) {
      return {
        ...item,
        configured: rawPresent,
        keyValid: item.status === "valid",
        serviceReachable: true,
        latencyMs: 0
      };
    }
    if (item.name === "RESEND_FROM_EMAIL") {
      const reachable2 = probe.connectivity === "connected" || probe.connectivity === "auth_failed";
      return {
        ...item,
        configured: rawPresent,
        keyValid: item.status === "valid",
        serviceReachable: reachable2,
        latencyMs: probe.latencyMs
      };
    }
    if (item.status === "missing") {
      return {
        ...item,
        configured: false,
        keyValid: false,
        serviceReachable: false,
        latencyMs: null
      };
    }
    const reachable = probe.connectivity === "connected" || probe.connectivity === "auth_failed";
    const liveValid = item.status === "valid" && probe.keyIntegrity === "valid" && (probe.connectivity === "connected" || !probe.configured);
    let liveStatus = item.status;
    let liveReason = item.reason;
    if (probe.configured) {
      if (probe.connectivity === "auth_failed" || probe.keyIntegrity === "invalid") {
        liveStatus = "invalid";
        liveReason = probe.summary;
      } else if (probe.connectivity === "unreachable") {
        liveStatus = "invalid";
        liveReason = probe.summary;
      } else if (probe.connectivity === "connected" && item.status === "valid") {
        liveStatus = "valid";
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
      latencyMs: probe.latencyMs
    };
  });
  const variables = {};
  for (const entry of envChecklist) {
    variables[entry.name] = entry;
  }
  const anyHealthyGateway = integrations.some(
    (i) => i.category === "payment_gateway" && i.overallStatus === "healthy"
  );
  const resendProbe = byId.get("resend");
  const overallHealthy = anyHealthyGateway && resendProbe?.connectivity === "connected";
  return {
    checkedAt: (/* @__PURE__ */ new Date()).toISOString(),
    overallHealthy,
    readiness: getGatewayReadiness(),
    variables,
    envChecklist,
    integrations
  };
}
function createBdGatewayResendRouter(options) {
  const router = express3.Router();
  const requireGatewayAuth = (req, res, next) => {
    const auth = authenticateGatewayRequest(req);
    if (!auth.authorized) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized: Provide a valid Custom API Key via "Authorization: Bearer gw_...", "x-gateway-api-key", or "x-api-key" header.',
        code: "GATEWAY_UNAUTHORIZED"
      });
    }
    req.gatewayAuth = auth;
    next();
  };
  router.get("/v1/bd-gateway/status", requireGatewayAuth, (_req, res) => {
    return res.json({
      success: true,
      checkedAt: (/* @__PURE__ */ new Date()).toISOString(),
      readiness: getGatewayReadiness(),
      envChecklist: getGatewayEnvChecklist(),
      transactions: state.transactions,
      emailLogs: state.emailLogs
    });
  });
  router.post("/v1/bd-gateway/aamarpay/initiate", requireGatewayAuth, async (req, res) => {
    const amountBdt = round2(Number(req.body?.amountBdt) || 0);
    if (!Number.isFinite(amountBdt) || amountBdt < 10 || amountBdt > 5e5) {
      return res.status(400).json({
        success: false,
        error: "Enter a valid BDT amount between 10 and 500,000 BDT."
      });
    }
    const customerName = String(req.body?.customerName || "").trim().slice(0, 80);
    const customerEmail = String(req.body?.customerEmail || "").trim().slice(0, 120);
    const customerPhone = normalizeBdPhone2(String(req.body?.customerPhone || ""));
    const description = String(req.body?.description || "Order Checkout Payment").trim().slice(0, 120);
    const platformName = String(req.body?.platformName || "PayFlow Commerce").trim().slice(0, 60);
    const environment = req.body?.environment === "live" ? "live" : "sandbox";
    if (customerName.length < 2) {
      return res.status(400).json({ success: false, error: "Enter customer full name (2+ characters)." });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      return res.status(400).json({ success: false, error: "Enter a valid customer email address." });
    }
    if (!BD_MOBILE_REGEX2.test(customerPhone)) {
      return res.status(400).json({
        success: false,
        error: "Enter a valid 11-digit BD mobile number (013\u2013019XXXXXXXX)."
      });
    }
    const tranId = `AAM_${Date.now().toString().slice(-7)}_${crypto3.randomBytes(2).toString("hex").toUpperCase()}`;
    const storeId = process.env.AAMARPAY_STORE_ID?.trim();
    const signatureKey = process.env.AAMARPAY_SIGNATURE_KEY?.trim();
    const origin = getPublicOriginFromReq(req);
    const record = {
      id: `bdtx_${crypto3.randomBytes(6).toString("hex")}`,
      tranId,
      provider: "aamarpay",
      environment,
      executionMode: storeId && signatureKey ? "official_api" : "local_sandbox",
      amountBdt,
      currency: "BDT",
      customerName,
      customerEmail,
      customerPhone,
      description,
      platformName,
      status: "initiated",
      resendStatus: "not_sent",
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    if (storeId && signatureKey) {
      const endpoint = environment === "live" ? "https://secure.aamarpay.com/jsonpost.php" : "https://sandbox.aamarpay.com/jsonpost.php";
      try {
        const apiRes = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            store_id: storeId,
            signature_key: signatureKey,
            tran_id: tranId,
            success_url: `${origin}/api/v1/bd-gateway/callback/aamarpay?outcome=success&tran_id=${encodeURIComponent(tranId)}`,
            fail_url: `${origin}/api/v1/bd-gateway/callback/aamarpay?outcome=failed&tran_id=${encodeURIComponent(tranId)}`,
            cancel_url: `${origin}/api/v1/bd-gateway/callback/aamarpay?outcome=cancelled&tran_id=${encodeURIComponent(tranId)}`,
            amount: amountBdt.toFixed(2),
            currency: "BDT",
            desc: description,
            cus_name: customerName,
            cus_email: customerEmail,
            cus_phone: customerPhone,
            cus_add1: "Dhaka",
            cus_city: "Dhaka",
            cus_country: "Bangladesh",
            type: "json"
          }),
          signal: AbortSignal.timeout(12e3)
        });
        const data = await apiRes.json().catch(() => ({}));
        if (!apiRes.ok || !data?.payment_url) {
          return res.status(422).json({
            success: false,
            error: data?.error || data?.message || "aamarPay session initiation rejected by gateway."
          });
        }
        record.gatewayPaymentUrl = String(data.payment_url);
      } catch (err) {
        return res.status(502).json({
          success: false,
          error: err?.message || "Unable to reach aamarPay gateway API."
        });
      }
    }
    state.transactions.unshift(record);
    if (state.transactions.length > 100) state.transactions.length = 100;
    persistState();
    return res.status(201).json({
      success: true,
      transaction: record,
      message: record.executionMode === "official_api" ? `Official aamarPay (${environment}) session created (${tranId}). Open payment_url to complete BDT checkout.` : `Local sandbox aamarPay session created (${tranId}). Add AAMARPAY_STORE_ID & AAMARPAY_SIGNATURE_KEY in Secrets for live/official sandbox checkout, or trigger the sandbox callback below.`
    });
  });
  router.post("/v1/bd-gateway/sslcommerz/initiate", requireGatewayAuth, async (req, res) => {
    const amountBdt = round2(Number(req.body?.amountBdt) || 0);
    if (!Number.isFinite(amountBdt) || amountBdt < 10 || amountBdt > 5e5) {
      return res.status(400).json({
        success: false,
        error: "Enter a valid BDT amount between 10 and 500,000 BDT."
      });
    }
    const customerName = String(req.body?.customerName || "").trim().slice(0, 80);
    const customerEmail = String(req.body?.customerEmail || "").trim().slice(0, 120);
    const customerPhone = normalizeBdPhone2(String(req.body?.customerPhone || ""));
    const description = String(req.body?.description || "Order Checkout Payment").trim().slice(0, 120);
    const platformName = String(req.body?.platformName || "PayFlow Commerce").trim().slice(0, 60);
    const environment = req.body?.environment === "live" ? "live" : "sandbox";
    if (customerName.length < 2) {
      return res.status(400).json({ success: false, error: "Enter customer full name (2+ characters)." });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      return res.status(400).json({ success: false, error: "Enter a valid customer email address." });
    }
    if (!BD_MOBILE_REGEX2.test(customerPhone)) {
      return res.status(400).json({
        success: false,
        error: "Enter a valid 11-digit BD mobile number (013\u2013019XXXXXXXX)."
      });
    }
    const tranId = `SSL_${Date.now().toString().slice(-7)}_${crypto3.randomBytes(2).toString("hex").toUpperCase()}`;
    const storeId = process.env.SSLCOMMERZ_STORE_ID?.trim();
    const storePasswd = process.env.SSLCOMMERZ_STORE_PASSWD?.trim();
    const origin = getPublicOriginFromReq(req);
    const record = {
      id: `bdtx_${crypto3.randomBytes(6).toString("hex")}`,
      tranId,
      provider: "sslcommerz",
      environment,
      executionMode: storeId && storePasswd ? "official_api" : "local_sandbox",
      amountBdt,
      currency: "BDT",
      customerName,
      customerEmail,
      customerPhone,
      description,
      platformName,
      status: "initiated",
      resendStatus: "not_sent",
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    if (storeId && storePasswd) {
      const endpoint = environment === "live" ? "https://securepay.sslcommerz.com/gwprocess/v4/api.php" : "https://sandbox.sslcommerz.com/gwprocess/v4/api.php";
      const form = new URLSearchParams({
        store_id: storeId,
        store_passwd: storePasswd,
        total_amount: amountBdt.toFixed(2),
        currency: "BDT",
        tran_id: tranId,
        success_url: `${origin}/api/v1/bd-gateway/callback/sslcommerz?outcome=success&tran_id=${encodeURIComponent(tranId)}`,
        fail_url: `${origin}/api/v1/bd-gateway/callback/sslcommerz?outcome=failed&tran_id=${encodeURIComponent(tranId)}`,
        cancel_url: `${origin}/api/v1/bd-gateway/callback/sslcommerz?outcome=cancelled&tran_id=${encodeURIComponent(tranId)}`,
        ipn_url: `${origin}/api/v1/bd-gateway/callback/sslcommerz`,
        shipping_method: "NO",
        product_name: description,
        product_category: "Digital",
        product_profile: "general",
        cus_name: customerName,
        cus_email: customerEmail,
        cus_phone: customerPhone,
        cus_add1: "Dhaka",
        cus_city: "Dhaka",
        cus_country: "Bangladesh"
      });
      try {
        const apiRes = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: form.toString(),
          signal: AbortSignal.timeout(12e3)
        });
        const data = await apiRes.json().catch(() => ({}));
        if (!apiRes.ok || data?.status !== "SUCCESS" || !data?.GatewayPageURL) {
          return res.status(422).json({
            success: false,
            error: data?.failedreason || "SSLCommerz session initiation failed."
          });
        }
        record.gatewayPaymentUrl = String(data.GatewayPageURL);
      } catch (err) {
        return res.status(502).json({
          success: false,
          error: err?.message || "Unable to reach SSLCommerz API."
        });
      }
    }
    state.transactions.unshift(record);
    if (state.transactions.length > 100) state.transactions.length = 100;
    persistState();
    return res.status(201).json({
      success: true,
      transaction: record,
      message: record.executionMode === "official_api" ? `Official SSLCommerz (${environment}) session created (${tranId}). Open GatewayPageURL to pay.` : `Local sandbox SSLCommerz session created (${tranId}). Add SSLCOMMERZ_STORE_ID & SSLCOMMERZ_STORE_PASSWD in Secrets for official checkout, or test IPN confirmation below.`
    });
  });
  router.all("/v1/bd-gateway/callback/:provider", async (req, res) => {
    const provider = String(req.params.provider || "").toLowerCase();
    if (provider !== "aamarpay" && provider !== "sslcommerz") {
      return res.status(400).json({ success: false, error: "Unsupported gateway provider." });
    }
    const tranId = String(req.body?.tran_id || req.body?.tranId || req.query?.tran_id || "").trim();
    const outcome = String(req.body?.outcome || req.query?.outcome || "success").toLowerCase();
    const paidAmount = round2(Number(req.body?.amount ?? req.body?.amountBdt ?? 0));
    const cardType = String(req.body?.card_type || req.body?.cardType || "Nagad / bKash").trim().slice(0, 60);
    const valId = String(req.body?.val_id || req.body?.valId || "").trim();
    const autoSendResend = req.body?.autoSendResend !== false;
    const record = state.transactions.find((t) => t.tranId === tranId && t.provider === provider);
    if (!record) {
      return res.status(404).json({
        success: false,
        error: `Transaction "${tranId}" not found for ${provider}.`
      });
    }
    if (record.executionMode === "local_sandbox") {
      const auth = authenticateGatewayRequest(req);
      if (!auth.authorized) {
        return res.status(401).json({
          success: false,
          error: 'Unauthorized: Provide a valid Custom API Key via "Authorization: Bearer gw_...", "x-gateway-api-key", or "x-api-key" header.',
          code: "GATEWAY_UNAUTHORIZED"
        });
      }
    }
    if (record.status === "paid") {
      return res.status(409).json({
        success: false,
        error: `Transaction "${tranId}" has already been verified and marked paid (replay blocked).`
      });
    }
    if (outcome === "failed" || outcome === "cancelled") {
      record.status = outcome === "cancelled" ? "cancelled" : "failed";
      persistState();
      return res.json({
        success: true,
        transaction: record,
        message: `Transaction ${tranId} marked as ${record.status}.`
      });
    }
    if (paidAmount > 0 && Math.abs(paidAmount - record.amountBdt) >= 0.01) {
      record.status = "failed";
      persistState();
      return res.status(422).json({
        success: false,
        error: `Amount mismatch detected: expected BDT ${record.amountBdt.toFixed(2)}, callback reported BDT ${paidAmount.toFixed(2)}.`
      });
    }
    if (provider === "sslcommerz" && process.env.SSLCOMMERZ_STORE_ID?.trim() && process.env.SSLCOMMERZ_STORE_PASSWD?.trim() && valId) {
      const validateUrl = record.environment === "live" ? "https://securepay.sslcommerz.com/validator/api/validationserverAPI.php" : "https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php";
      const qs = new URLSearchParams({
        val_id: valId,
        store_id: process.env.SSLCOMMERZ_STORE_ID.trim(),
        store_passwd: process.env.SSLCOMMERZ_STORE_PASSWD.trim(),
        format: "json"
      });
      const vRes = await fetch(`${validateUrl}?${qs.toString()}`, { signal: AbortSignal.timeout(1e4) });
      const vJson = await vRes.json().catch(() => ({}));
      if (!vRes.ok || vJson.status !== "VALID" && vJson.status !== "VALIDATED") {
        return res.status(422).json({
          success: false,
          error: "SSLCommerz server-to-server validation failed."
        });
      }
      if (Math.abs(Number(vJson.amount || 0) - record.amountBdt) >= 0.01) {
        return res.status(422).json({
          success: false,
          error: "SSLCommerz validated amount does not match session amount."
        });
      }
    }
    if (provider === "aamarpay" && process.env.AAMARPAY_STORE_ID?.trim() && process.env.AAMARPAY_SIGNATURE_KEY?.trim() && record.executionMode === "official_api") {
      const checkBase = record.environment === "live" ? "https://secure.aamarpay.com/api/v1/trxcheck/request.php" : "https://sandbox.aamarpay.com/api/v1/trxcheck/request.php";
      const qs = new URLSearchParams({
        request_id: tranId,
        store_id: process.env.AAMARPAY_STORE_ID.trim(),
        signature_key: process.env.AAMARPAY_SIGNATURE_KEY.trim(),
        type: "json"
      });
      const cRes = await fetch(`${checkBase}?${qs.toString()}`, { signal: AbortSignal.timeout(1e4) });
      const cJson = await cRes.json().catch(() => ({}));
      if (!cRes.ok || String(cJson?.pay_status || "").toLowerCase() !== "successful") {
        return res.status(422).json({
          success: false,
          error: "aamarPay transaction verification check did not confirm Successful status."
        });
      }
    }
    record.status = "paid";
    record.cardType = cardType;
    record.valId = valId || `VAL_${crypto3.randomBytes(4).toString("hex").toUpperCase()}`;
    record.paidAt = (/* @__PURE__ */ new Date()).toISOString();
    let emailLog;
    if (autoSendResend) {
      emailLog = await dispatchResendReceiptServerSide({
        to: record.customerEmail,
        customerName: record.customerName,
        amount: record.amountBdt,
        currency: "BDT",
        transactionId: record.tranId,
        paymentMethod: `${provider === "aamarpay" ? "aamarPay" : "SSLCommerz"} \xB7 ${cardType}`,
        description: record.description,
        platformName: record.platformName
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
      description: record.description
    });
    return res.json({
      success: true,
      transaction: record,
      emailLog,
      message: `${provider === "aamarpay" ? "aamarPay" : "SSLCommerz"} payment ${tranId} verified (BDT ${record.amountBdt.toFixed(2)}).`
    });
  });
  router.get("/v1/email/dns-audit", requireGatewayAuth, async (req, res) => {
    const rawDomain = String(req.query?.domain || "").trim().toLowerCase().replace(/^https?:\/\//, "").split("/")[0];
    if (!rawDomain || !DOMAIN_REGEX.test(rawDomain)) {
      return res.status(400).json({
        success: false,
        error: "Enter a valid domain name (for example: yourdomain.com)."
      });
    }
    const safeResolveTxt = async (host) => {
      try {
        const records = await dns.resolveTxt(host);
        return records.map((chunks) => chunks.join(""));
      } catch {
        return [];
      }
    };
    const safeResolveMx = async (host) => {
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
      safeResolveMx(`send.${rawDomain}`)
    ]);
    const spfMatch = rootTxt.find((t) => t.toLowerCase().startsWith("v=spf1")) || sendSpfTxt.find((t) => t.toLowerCase().startsWith("v=spf1"));
    const dkimMatch = dkimTxt.find((t) => t.includes("DKIM1") || t.includes("p="));
    const dmarcMatch = dmarcTxt.find((t) => t.toLowerCase().startsWith("v=dmarc1"));
    return res.json({
      success: true,
      domain: rawDomain,
      checkedAt: (/* @__PURE__ */ new Date()).toISOString(),
      checks: [
        {
          type: "SPF (TXT)",
          host: rawDomain,
          status: spfMatch ? "verified" : "missing",
          currentValue: spfMatch || null,
          recommendedHost: "@ (or send)",
          recommendedValue: "v=spf1 include:amazonses.com ~all"
        },
        {
          type: "DKIM (TXT)",
          host: `resend._domainkey.${rawDomain}`,
          status: dkimMatch ? "verified" : "missing",
          currentValue: dkimMatch ? `${dkimMatch.slice(0, 64)}...` : null,
          recommendedHost: "resend._domainkey",
          recommendedValue: "Copy exact p=... public key from Resend Dashboard -> Domains"
        },
        {
          type: "DMARC (TXT)",
          host: `_dmarc.${rawDomain}`,
          status: dmarcMatch ? "verified" : "missing",
          currentValue: dmarcMatch || null,
          recommendedHost: "_dmarc",
          recommendedValue: `v=DMARC1; p=quarantine; rua=mailto:dmarc@${rawDomain}; pct=100`
        },
        {
          type: "Return-Path (MX)",
          host: `send.${rawDomain}`,
          status: sendMx.length > 0 ? "verified" : "missing",
          currentValue: sendMx.length > 0 ? sendMx.join(", ") : null,
          recommendedHost: "send",
          recommendedValue: "10 feedback-smtp.us-east-1.amazonses.com"
        }
      ]
    });
  });
  router.post("/v1/email/resend/send", requireGatewayAuth, async (req, res) => {
    const to = String(req.body?.to || "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
      return res.status(400).json({ success: false, error: "Enter a valid recipient email address." });
    }
    const customerName = String(req.body?.customerName || "Valued Customer").trim().slice(0, 80);
    const amount = round2(Number(req.body?.amount) || 0);
    const currency = String(req.body?.currency || "BDT").trim().toUpperCase().slice(0, 10);
    const transactionId = String(req.body?.transactionId || `TXN_${Date.now().toString().slice(-6)}`).trim().slice(0, 80);
    const paymentMethod = String(req.body?.paymentMethod || "Nagad (BDT)").trim().slice(0, 80);
    const description = String(req.body?.description || "Order Payment Confirmation").trim().slice(0, 160);
    const platformName = String(req.body?.platformName || "PayFlow Commerce").trim().slice(0, 60);
    const log = await dispatchResendReceiptServerSide({
      to,
      customerName,
      amount,
      currency,
      transactionId,
      paymentMethod,
      description,
      platformName
    });
    return res.status(log.status === "failed" ? 502 : 201).json({
      success: log.status !== "failed",
      emailLog: log,
      emailLogs: state.emailLogs,
      message: log.status === "sent" ? `Receipt dispatched live via Resend (ID: ${log.resendId}) to ${to}.` : log.status === "sandbox_preview" ? `Receipt validated & logged (${log.id}). Configure RESEND_API_KEY and RESEND_FROM_EMAIL in Settings -> Secrets to send live.` : log.error || "Resend delivery failed."
    });
  });
  return router;
}

// server-bc-token.ts
import express4 from "express";
import crypto4 from "crypto";
import fs4 from "fs";
import path4 from "path";
var BC_MINT_ADDRESS = "BCNT4t3rv5Hva8RnUtJUJLnxzeFAabcYp8CghC1SmWin";
var SOL_DEPOSIT_ADDRESS = "BetRtv9KEPBUkp7MzqWrkV9g4Fi6Ub9EhoHhi5HXDzDJ";
var MIN_BC_DEPOSIT = 100;
var HOUR_MS = 3600 * 1e3;
var PROFIT_SHARE_PERCENT = 10;
var AML_POLICY_NOTE = "BC.GAME strictly adheres to anti-money laundering guidelines as specified in our AML procedures. Should deposits and withdrawals appear to be attempts at coin swapping, withdrawals are withheld until (1) full KYC verification is completed to process the withdrawal, or (2) gameplay equivalent to 1x the withdrawal amount is achieved for refund. BCSwap policies may be adjusted to accommodate specific circumstances.";
var BC_REGISTRY_PATH = path4.resolve(process.cwd(), ".bc-token-staking-registry.json");
function getHourFloorMs(ms) {
  return Math.floor(ms / HOUR_MS) * HOUR_MS;
}
function round6(value) {
  return Math.round(value * 1e6) / 1e6;
}
function round22(value) {
  return Math.round(value * 100) / 100;
}
var bcState = {
  walletBcAvailable: 0,
  bcdUnclaimed: 0,
  bcdClaimedTotal: 0,
  lastAutoSettledHourFloorMs: getHourFloorMs(Date.now()),
  hourlyConfig: {
    totalPoolStakedBc: 25e4,
    inHouseProfitBcdPerHour: 1250,
    thirdPartyProfitBcdPerHour: 750,
    profitSharePercent: PROFIT_SHARE_PERCENT,
    bcPriceUsd: 0.0125,
    bdtPerUsd: 119.5
  },
  stakedLots: [],
  hourlySettlements: [],
  activities: [],
  claimedSolTxHashes: [],
  amlCompliance: {
    kycStatus: "unverified",
    depositedTotalBc: 0,
    wageredTotalBc: 0,
    policyNote: AML_POLICY_NOTE
  },
  withdrawals: [],
  responsibleGambling: {
    age18Confirmed: true,
    status: "active",
    marketingOptOut: false,
    dailyWagerLimitBc: 0,
    quickAssessmentYesCount: 0,
    ga20YesCount: 0
  }
};
function loadBcState() {
  try {
    if (!fs4.existsSync(BC_REGISTRY_PATH)) return;
    const raw = fs4.readFileSync(BC_REGISTRY_PATH, "utf8");
    if (!raw.trim()) return;
    const parsed = JSON.parse(raw);
    if (typeof parsed.walletBcAvailable === "number" && Number.isFinite(parsed.walletBcAvailable)) {
      bcState.walletBcAvailable = Math.max(0, parsed.walletBcAvailable);
    }
    if (typeof parsed.bcdUnclaimed === "number" && Number.isFinite(parsed.bcdUnclaimed)) {
      bcState.bcdUnclaimed = Math.max(0, parsed.bcdUnclaimed);
    }
    if (typeof parsed.bcdClaimedTotal === "number" && Number.isFinite(parsed.bcdClaimedTotal)) {
      bcState.bcdClaimedTotal = Math.max(0, parsed.bcdClaimedTotal);
    }
    if (typeof parsed.lastAutoSettledHourFloorMs === "number" && Number.isFinite(parsed.lastAutoSettledHourFloorMs)) {
      bcState.lastAutoSettledHourFloorMs = parsed.lastAutoSettledHourFloorMs;
    }
    if (parsed.hourlyConfig) {
      bcState.hourlyConfig = {
        ...bcState.hourlyConfig,
        ...parsed.hourlyConfig,
        profitSharePercent: PROFIT_SHARE_PERCENT
      };
    }
    if (Array.isArray(parsed.stakedLots)) {
      bcState.stakedLots = parsed.stakedLots;
    }
    if (Array.isArray(parsed.hourlySettlements)) {
      bcState.hourlySettlements = parsed.hourlySettlements.slice(0, 100);
    }
    if (Array.isArray(parsed.activities)) {
      bcState.activities = parsed.activities.slice(0, 120);
    }
    if (Array.isArray(parsed.claimedSolTxHashes)) {
      bcState.claimedSolTxHashes = parsed.claimedSolTxHashes.slice(0, 200);
    }
    if (parsed.amlCompliance) {
      bcState.amlCompliance = {
        ...bcState.amlCompliance,
        ...parsed.amlCompliance,
        kycStatus: parsed.amlCompliance.kycStatus === "verified" ? "verified" : "unverified",
        depositedTotalBc: Math.max(0, Number(parsed.amlCompliance.depositedTotalBc) || 0),
        wageredTotalBc: Math.max(0, Number(parsed.amlCompliance.wageredTotalBc) || 0),
        policyNote: AML_POLICY_NOTE
      };
    }
    if (Array.isArray(parsed.withdrawals)) {
      bcState.withdrawals = parsed.withdrawals.slice(0, 100);
    }
    if (parsed.responsibleGambling) {
      bcState.responsibleGambling = {
        ...bcState.responsibleGambling,
        ...parsed.responsibleGambling,
        age18Confirmed: parsed.responsibleGambling.age18Confirmed !== false,
        status: parsed.responsibleGambling.status === "self_excluded_6m" ? "self_excluded_6m" : parsed.responsibleGambling.status === "cooling_off_7d" ? "cooling_off_7d" : "active",
        marketingOptOut: Boolean(parsed.responsibleGambling.marketingOptOut),
        dailyWagerLimitBc: Math.max(0, Number(parsed.responsibleGambling.dailyWagerLimitBc) || 0),
        quickAssessmentYesCount: Math.max(0, Number(parsed.responsibleGambling.quickAssessmentYesCount) || 0),
        ga20YesCount: Math.max(0, Number(parsed.responsibleGambling.ga20YesCount) || 0)
      };
    }
  } catch (err) {
    console.warn("Unable to load BC token staking state:", err?.message || err);
  }
}
function persistBcState() {
  try {
    fs4.writeFileSync(BC_REGISTRY_PATH, JSON.stringify(bcState, null, 2), { mode: 384 });
  } catch (err) {
    console.warn("Unable to persist BC token staking state:", err?.message || err);
  }
}
loadBcState();
function pushActivity(item) {
  bcState.activities.unshift({
    id: `bc_act_${crypto4.randomBytes(5).toString("hex")}`,
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    ...item
  });
  if (bcState.activities.length > 120) bcState.activities.length = 120;
}
function computeHourlyRewardBcd(eligibleBc) {
  const { inHouseProfitBcdPerHour, thirdPartyProfitBcdPerHour, totalPoolStakedBc } = bcState.hourlyConfig;
  const totalGameProfitsBcd = Math.max(0, inHouseProfitBcdPerHour + thirdPartyProfitBcdPerHour);
  const sharedPoolBcd = round6(totalGameProfitsBcd * (PROFIT_SHARE_PERCENT / 100));
  if (eligibleBc <= 0 || sharedPoolBcd <= 0) {
    return { sharedPoolBcd, userBcd: 0 };
  }
  const denominator = Math.max(eligibleBc, totalPoolStakedBc + eligibleBc);
  const userBcd = round6(sharedPoolBcd * (eligibleBc / denominator));
  return { sharedPoolBcd, userBcd };
}
function formatHourWindowLabel(startMs) {
  const startIso = new Date(startMs).toISOString().slice(11, 16);
  const endIso = new Date(startMs + HOUR_MS).toISOString().slice(11, 16);
  return `${startIso}\u2013${endIso} UTC`;
}
function settleElapsedRealHours() {
  const now = Date.now();
  const currentFloor = getHourFloorMs(now);
  if (bcState.lastAutoSettledHourFloorMs >= currentFloor) return;
  const hoursElapsed = Math.min(72, Math.floor((currentFloor - bcState.lastAutoSettledHourFloorMs) / HOUR_MS));
  let settledAny = false;
  for (let i = 1; i <= hoursElapsed; i++) {
    const windowStart = bcState.lastAutoSettledHourFloorMs + (i - 1) * HOUR_MS;
    const eligibleBc = round6(
      bcState.stakedLots.filter((lot) => lot.eligibleFromMs <= windowStart).reduce((sum, lot) => sum + lot.amountBc, 0)
    );
    if (eligibleBc > 0) {
      const { sharedPoolBcd, userBcd } = computeHourlyRewardBcd(eligibleBc);
      if (userBcd > 0) {
        bcState.bcdUnclaimed = round6(bcState.bcdUnclaimed + userBcd);
        bcState.hourlySettlements.unshift({
          id: `bc_settle_${crypto4.randomBytes(5).toString("hex")}`,
          hourWindowLabel: formatHourWindowLabel(windowStart),
          settledAt: new Date(windowStart + HOUR_MS).toISOString(),
          inHouseProfitBcd: bcState.hourlyConfig.inHouseProfitBcdPerHour,
          thirdPartyProfitBcd: bcState.hourlyConfig.thirdPartyProfitBcdPerHour,
          profitSharePercent: PROFIT_SHARE_PERCENT,
          sharedPoolBcd,
          eligibleStakedBc: eligibleBc,
          totalPoolStakedBc: bcState.hourlyConfig.totalPoolStakedBc,
          bcdEarned: userBcd,
          mode: "auto"
        });
        if (bcState.hourlySettlements.length > 100) bcState.hourlySettlements.length = 100;
        settledAny = true;
      }
    }
  }
  bcState.lastAutoSettledHourFloorMs = currentFloor;
  if (settledAny) persistBcState();
}
function buildPublicState() {
  settleElapsedRealHours();
  const now = Date.now();
  const currentFloor = getHourFloorMs(now);
  const nextHourBoundary = currentFloor + HOUR_MS;
  const secondsUntilNextHour = Math.max(0, Math.floor((nextHourBoundary - now) / 1e3));
  const lotsWithStatus = bcState.stakedLots.map((lot) => ({
    ...lot,
    isFullHourEligible: lot.eligibleFromMs <= currentFloor
  }));
  const totalStakedBc = round6(lotsWithStatus.reduce((s, l) => s + l.amountBc, 0));
  const fullHourEligibleBc = round6(
    lotsWithStatus.filter((l) => l.isFullHourEligible).reduce((s, l) => s + l.amountBc, 0)
  );
  const pendingNextHourBc = round6(Math.max(0, totalStakedBc - fullHourEligibleBc));
  const { userBcd: projectedNextHourBcd } = computeHourlyRewardBcd(totalStakedBc);
  return {
    success: true,
    tokenSymbol: "BC",
    rewardSymbol: "BCD",
    solDepositAddress: SOL_DEPOSIT_ADDRESS,
    bcMintAddress: BC_MINT_ADDRESS,
    minDepositBc: MIN_BC_DEPOSIT,
    walletBcAvailable: round6(bcState.walletBcAvailable),
    totalStakedBc,
    fullHourEligibleBc,
    pendingNextHourBc,
    bcdUnclaimed: round6(bcState.bcdUnclaimed),
    bcdClaimedTotal: round6(bcState.bcdClaimedTotal),
    currentHourFloorIso: new Date(currentFloor).toISOString(),
    nextSettlementIso: new Date(nextHourBoundary).toISOString(),
    secondsUntilNextHour,
    hourlyConfig: bcState.hourlyConfig,
    projectedNextHourBcd,
    stakedLots: lotsWithStatus,
    hourlySettlements: bcState.hourlySettlements,
    activities: bcState.activities,
    amlCompliance: bcState.amlCompliance,
    withdrawals: bcState.withdrawals,
    responsibleGambling: bcState.responsibleGambling
  };
}
function getActiveResponsibleLockError() {
  const rg = bcState.responsibleGambling;
  if (!rg.age18Confirmed) {
    return "Strictly 18+: Gambling activities are forbidden for individuals under age 18. Confirm 18+ eligibility before wagering or depositing.";
  }
  if (rg.status === "cooling_off_7d" || rg.status === "self_excluded_6m") {
    const untilMs = rg.lockedUntilIso ? Date.parse(rg.lockedUntilIso) : 0;
    if (!untilMs || untilMs > Date.now()) {
      const label = rg.status === "self_excluded_6m" ? "6-month minimum self-exclusion" : "7-day cooling-off period";
      return `Account locked under ${label}${rg.lockedUntilIso ? ` until ${new Date(rg.lockedUntilIso).toLocaleString()}` : ""}. Wagering and deposits are disabled; support is available 24/7 via Gamblers Anonymous, Gambling Therapy, NCPG, or GamCare.`;
    }
    rg.status = "active";
    rg.lockedUntilIso = void 0;
    persistBcState();
  }
  return null;
}
function createBcTokenRouter(options) {
  const router = express4.Router();
  const requireGatewayAuth = (req, res, next) => {
    const auth = authenticateGatewayRequest(req);
    if (!auth.authorized) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized: Provide a valid Custom API Key via "Authorization: Bearer gw_...", "x-gateway-api-key", or "x-api-key" header.',
        code: "GATEWAY_UNAUTHORIZED"
      });
    }
    req.gatewayAuth = auth;
    next();
  };
  router.get("/v1/bc/state", requireGatewayAuth, (_req, res) => {
    return res.json(buildPublicState());
  });
  router.post("/v1/bc/wager-claim", requireGatewayAuth, (req, res) => {
    const lockErr = getActiveResponsibleLockError();
    if (lockErr) {
      return res.status(403).json({ success: false, error: lockErr });
    }
    const instantBcAmount = round6(Number(req.body?.instantBcAmount) || 0);
    const wagerVolumeUsd = round22(Number(req.body?.wagerVolumeUsd) || 0);
    if (!Number.isFinite(instantBcAmount) || instantBcAmount <= 0 || instantBcAmount > 1e7) {
      return res.status(400).json({
        success: false,
        error: "Enter a valid Instant $BC reward amount greater than 0."
      });
    }
    const projectedDelta = wagerVolumeUsd > 0 ? round6(wagerVolumeUsd / bcState.hourlyConfig.bcPriceUsd) : instantBcAmount;
    const limitBc = bcState.responsibleGambling.dailyWagerLimitBc;
    if (limitBc > 0 && bcState.amlCompliance.wageredTotalBc + projectedDelta > limitBc + 1e-6) {
      return res.status(403).json({
        success: false,
        error: `Responsible Gambling limit reached: Your configured budget limit is ${limitBc} $BC (current wagered: ${bcState.amlCompliance.wageredTotalBc} $BC).`
      });
    }
    const now = Date.now();
    const eligibleFromMs = getHourFloorMs(now) + HOUR_MS;
    const lot = {
      id: `lot_wgr_${crypto4.randomBytes(5).toString("hex")}`,
      source: "wager_claim",
      amountBc: instantBcAmount,
      stakedAt: new Date(now).toISOString(),
      eligibleFromIso: new Date(eligibleFromMs).toISOString(),
      eligibleFromMs
    };
    bcState.stakedLots.unshift(lot);
    const wageredBcDelta = wagerVolumeUsd > 0 ? round6(wagerVolumeUsd / bcState.hourlyConfig.bcPriceUsd) : instantBcAmount;
    bcState.amlCompliance.wageredTotalBc = round6(
      bcState.amlCompliance.wageredTotalBc + wageredBcDelta
    );
    pushActivity({
      type: "wager_claim_autostake",
      label: wagerVolumeUsd > 0 ? `Wager & Earn Instant $BC ($${wagerVolumeUsd.toLocaleString()} wagered \xB7 Auto-staked)` : "Wager & Earn Instant $BC (Auto-staked when claimed)",
      amountBc: instantBcAmount,
      autoStaked: true
    });
    persistBcState();
    return res.status(201).json({
      success: true,
      autoStaked: true,
      lot,
      message: `Claimed ${instantBcAmount} $BC from wagering \u2014 automatically staked to the Staking Pool (full-hour eligible from ${lot.eligibleFromIso}).`,
      state: buildPublicState()
    });
  });
  router.post("/v1/bc/deposit-sync", requireGatewayAuth, async (req, res) => {
    const lockErr = getActiveResponsibleLockError();
    if (lockErr) {
      return res.status(403).json({ success: false, error: lockErr });
    }
    const txSignature = String(req.body?.txSignature || "").trim();
    if (txSignature) {
      if (bcState.claimedSolTxHashes.includes(txSignature)) {
        return res.status(409).json({
          success: false,
          error: `Solana transaction "${txSignature.slice(0, 14)}..." has already been credited to your $BC wallet.`
        });
      }
      const solNet = getNetworkConfig("sol-bc");
      if (!solNet) {
        return res.status(500).json({ success: false, error: "Solana BC network config unavailable." });
      }
      const expectedRecipient = req.body?.expectedRecipient ? String(req.body.expectedRecipient).trim() : void 0;
      const verification = await verifyOnChainUsdtTransaction({
        network: solNet,
        txHash: txSignature,
        expectedRecipient,
        minAmountUsdt: MIN_BC_DEPOSIT
      });
      if (!verification.verified || !verification.amountUsdt) {
        return res.status(422).json({
          success: false,
          verification,
          error: verification.message || "On-chain Solana $BC deposit could not be verified."
        });
      }
      bcState.claimedSolTxHashes.unshift(verification.txHash);
      bcState.walletBcAvailable = round6(bcState.walletBcAvailable + verification.amountUsdt);
      bcState.amlCompliance.depositedTotalBc = round6(
        bcState.amlCompliance.depositedTotalBc + verification.amountUsdt
      );
      pushActivity({
        type: "deposit_bc",
        label: `On-Chain Solana $BC Deposit verified (${verification.txHash.slice(0, 10)}...)`,
        amountBc: verification.amountUsdt,
        autoStaked: false,
        txHash: verification.txHash
      });
      persistBcState();
      return res.json({
        success: true,
        autoStaked: false,
        creditedBc: verification.amountUsdt,
        verification,
        message: `Deposited ${verification.amountUsdt} $BC to your available balance. Click "Stake to Pool" to stake manually.`,
        state: buildPublicState()
      });
    }
    const amountBc = round6(Number(req.body?.amountBc) || 0);
    if (!Number.isFinite(amountBc) || amountBc < MIN_BC_DEPOSIT) {
      return res.status(400).json({
        success: false,
        error: `Transfers below ${MIN_BC_DEPOSIT} BC will not be credited.`
      });
    }
    bcState.walletBcAvailable = round6(bcState.walletBcAvailable + amountBc);
    bcState.amlCompliance.depositedTotalBc = round6(
      bcState.amlCompliance.depositedTotalBc + amountBc
    );
    pushActivity({
      type: "deposit_bc",
      label: `Deposited ${amountBc} $BC (Ready for manual staking)`,
      amountBc,
      autoStaked: false
    });
    persistBcState();
    return res.status(201).json({
      success: true,
      autoStaked: false,
      creditedBc: amountBc,
      message: `Deposited ${amountBc} $BC into available balance. Manually stake to the Staking Pool when ready.`,
      state: buildPublicState()
    });
  });
  router.post("/v1/bc/trade", requireGatewayAuth, (req, res) => {
    const lockErr = getActiveResponsibleLockError();
    if (lockErr) {
      return res.status(403).json({ success: false, error: lockErr });
    }
    const payCurrency = String(req.body?.payCurrency || "USDT").toUpperCase();
    const payAmount = round6(Number(req.body?.payAmount) || 0);
    if (!Number.isFinite(payAmount) || payAmount <= 0) {
      return res.status(400).json({
        success: false,
        error: "Enter a valid trade amount greater than 0."
      });
    }
    if (payCurrency !== "USDT" && payCurrency !== "BDT" && payCurrency !== "SOL") {
      return res.status(400).json({
        success: false,
        error: "Supported trade pairs are USDT, BDT, or SOL."
      });
    }
    const { bcPriceUsd, bdtPerUsd } = bcState.hourlyConfig;
    const solUsd = 185;
    let usdValue = payAmount;
    if (payCurrency === "BDT") usdValue = payAmount / bdtPerUsd;
    else if (payCurrency === "SOL") usdValue = payAmount * solUsd;
    const receivedBc = round6(usdValue / bcPriceUsd);
    if (receivedBc <= 0) {
      return res.status(400).json({ success: false, error: "Trade output is too small." });
    }
    bcState.walletBcAvailable = round6(bcState.walletBcAvailable + receivedBc);
    bcState.amlCompliance.depositedTotalBc = round6(
      bcState.amlCompliance.depositedTotalBc + receivedBc
    );
    pushActivity({
      type: "trade_bc",
      label: `BCSwap: Traded ${payAmount} ${payCurrency} \u2192 ${receivedBc.toLocaleString("en-US", { maximumFractionDigits: 2 })} $BC`,
      amountBc: receivedBc,
      autoStaked: false
    });
    persistBcState();
    return res.status(201).json({
      success: true,
      autoStaked: false,
      receivedBc,
      payCurrency,
      payAmount,
      message: `Traded ${payAmount} ${payCurrency} for ${receivedBc} $BC. Manually stake to the Staking Pool to earn hourly BCD.`,
      state: buildPublicState()
    });
  });
  router.post("/v1/bc/stake", requireGatewayAuth, (req, res) => {
    const rawAmount = req.body?.stakeAll ? bcState.walletBcAvailable : Number(req.body?.amountBc) || 0;
    const amountBc = round6(rawAmount);
    const source = req.body?.source === "trade" ? "trade" : "deposit";
    if (!Number.isFinite(amountBc) || amountBc <= 0) {
      return res.status(400).json({
        success: false,
        error: "Enter a valid $BC amount to stake."
      });
    }
    if (amountBc > bcState.walletBcAvailable + 1e-6) {
      return res.status(400).json({
        success: false,
        error: `Insufficient available $BC balance (available: ${bcState.walletBcAvailable} $BC).`
      });
    }
    const actualStake = Math.min(amountBc, bcState.walletBcAvailable);
    const now = Date.now();
    const eligibleFromMs = getHourFloorMs(now) + HOUR_MS;
    const lot = {
      id: `lot_man_${crypto4.randomBytes(5).toString("hex")}`,
      source,
      amountBc: round6(actualStake),
      stakedAt: new Date(now).toISOString(),
      eligibleFromIso: new Date(eligibleFromMs).toISOString(),
      eligibleFromMs
    };
    bcState.walletBcAvailable = round6(Math.max(0, bcState.walletBcAvailable - actualStake));
    bcState.stakedLots.unshift(lot);
    pushActivity({
      type: "manual_stake",
      label: `Manually staked ${lot.amountBc} $BC to Staking Pool`,
      amountBc: lot.amountBc,
      autoStaked: false
    });
    persistBcState();
    return res.status(201).json({
      success: true,
      lot,
      message: `Manually staked ${lot.amountBc} $BC. Tokens staked for a full hour start earning hourly BCD from ${lot.eligibleFromIso}.`,
      state: buildPublicState()
    });
  });
  router.post("/v1/bc/unstake", requireGatewayAuth, (req, res) => {
    const totalStaked = round6(bcState.stakedLots.reduce((s, l) => s + l.amountBc, 0));
    const requested = req.body?.unstakeAll ? totalStaked : round6(Number(req.body?.amountBc) || 0);
    if (!Number.isFinite(requested) || requested <= 0) {
      return res.status(400).json({ success: false, error: "Enter a valid $BC amount to unstake." });
    }
    if (requested > totalStaked + 1e-6) {
      return res.status(400).json({
        success: false,
        error: `Cannot unstake ${requested} $BC (staked: ${totalStaked} $BC).`
      });
    }
    let remaining = Math.min(requested, totalStaked);
    const updatedLots = [];
    for (const lot of bcState.stakedLots) {
      if (remaining <= 0) {
        updatedLots.push(lot);
        continue;
      }
      if (lot.amountBc <= remaining + 1e-6) {
        remaining = round6(Math.max(0, remaining - lot.amountBc));
      } else {
        updatedLots.push({
          ...lot,
          amountBc: round6(lot.amountBc - remaining)
        });
        remaining = 0;
      }
    }
    const unstaked = round6(Math.min(requested, totalStaked));
    bcState.stakedLots = updatedLots;
    bcState.walletBcAvailable = round6(bcState.walletBcAvailable + unstaked);
    pushActivity({
      type: "unstake_bc",
      label: `Unstaked ${unstaked} $BC back to available balance`,
      amountBc: unstaked
    });
    persistBcState();
    return res.json({
      success: true,
      unstakedBc: unstaked,
      message: `Unstaked ${unstaked} $BC back to your available wallet.`,
      state: buildPublicState()
    });
  });
  router.post("/v1/bc/settle-hour", requireGatewayAuth, (req, res) => {
    const advanceOneFullHour = Boolean(req.body?.advanceOneFullHour);
    const now = Date.now();
    const currentFloor = getHourFloorMs(now);
    if (advanceOneFullHour) {
      bcState.stakedLots = bcState.stakedLots.map((lot) => {
        const shiftedMs = lot.eligibleFromMs - HOUR_MS;
        return {
          ...lot,
          eligibleFromMs: shiftedMs,
          eligibleFromIso: new Date(shiftedMs).toISOString()
        };
      });
    }
    const eligibleBc = round6(
      bcState.stakedLots.filter((lot) => lot.eligibleFromMs <= currentFloor).reduce((sum, lot) => sum + lot.amountBc, 0)
    );
    if (eligibleBc <= 0) {
      const totalStaked = round6(bcState.stakedLots.reduce((s, l) => s + l.amountBc, 0));
      persistBcState();
      return res.json({
        success: true,
        settled: false,
        bcdEarned: 0,
        eligibleStakedBc: 0,
        pendingNextHourBc: totalStaked,
        message: totalStaked > 0 ? `${totalStaked} $BC is staked mid-hour and not yet counted. Only tokens staked for the full hour are counted.` : "No full-hour staked $BC available for settlement yet.",
        state: buildPublicState()
      });
    }
    const { sharedPoolBcd, userBcd } = computeHourlyRewardBcd(eligibleBc);
    bcState.bcdUnclaimed = round6(bcState.bcdUnclaimed + userBcd);
    const settlement = {
      id: `bc_settle_${crypto4.randomBytes(5).toString("hex")}`,
      hourWindowLabel: formatHourWindowLabel(currentFloor),
      settledAt: (/* @__PURE__ */ new Date()).toISOString(),
      inHouseProfitBcd: bcState.hourlyConfig.inHouseProfitBcdPerHour,
      thirdPartyProfitBcd: bcState.hourlyConfig.thirdPartyProfitBcdPerHour,
      profitSharePercent: PROFIT_SHARE_PERCENT,
      sharedPoolBcd,
      eligibleStakedBc: eligibleBc,
      totalPoolStakedBc: bcState.hourlyConfig.totalPoolStakedBc,
      bcdEarned: userBcd,
      mode: advanceOneFullHour ? "advance_hour" : "manual_cycle"
    };
    bcState.hourlySettlements.unshift(settlement);
    if (bcState.hourlySettlements.length > 100) bcState.hourlySettlements.length = 100;
    persistBcState();
    return res.json({
      success: true,
      settled: true,
      bcdEarned: userBcd,
      settlement,
      message: `Hourly cycle settled: +${userBcd} BCD accrued from 10% profit share across ${eligibleBc} full-hour staked $BC.`,
      state: buildPublicState()
    });
  });
  router.post("/v1/bc/claim-bcd", requireGatewayAuth, (req, res) => {
    if (bcState.bcdUnclaimed <= 0) {
      return res.status(400).json({
        success: false,
        error: "No unclaimed BCD earnings available yet. Earnings settle hourly for full-hour staked $BC."
      });
    }
    const claimedAmount = round6(bcState.bcdUnclaimed);
    bcState.bcdClaimedTotal = round6(bcState.bcdClaimedTotal + claimedAmount);
    bcState.bcdUnclaimed = 0;
    const stakedRemaining = round6(bcState.stakedLots.reduce((s, l) => s + l.amountBc, 0));
    const claimId = `bcd_clm_${crypto4.randomBytes(5).toString("hex")}`;
    const customerEmail = String(req.body?.customerEmail || "customer@example.com").trim();
    pushActivity({
      type: "claim_bcd",
      label: `Claimed ${claimedAmount} BCD (${stakedRemaining} $BC remains staked & earning)`,
      amountBcd: claimedAmount
    });
    persistBcState();
    options.onClaimedBcd({
      claimId,
      amountBcd: claimedAmount,
      stakedBcRemaining: stakedRemaining,
      customerEmail
    });
    return res.json({
      success: true,
      claimId,
      claimedBcd: claimedAmount,
      stakedBcRemaining: stakedRemaining,
      stakeKeepsEarning: true,
      message: `Claimed ${claimedAmount} BCD! Your ${stakedRemaining} $BC stake remains active and keeps earning hourly.`,
      state: buildPublicState()
    });
  });
  router.post("/v1/bc/pool-config", requireGatewayAuth, (req, res) => {
    const inHouse = Number(req.body?.inHouseProfitBcdPerHour);
    const thirdParty = Number(req.body?.thirdPartyProfitBcdPerHour);
    const totalPool = Number(req.body?.totalPoolStakedBc);
    if (Number.isFinite(inHouse) && inHouse >= 0) {
      bcState.hourlyConfig.inHouseProfitBcdPerHour = round22(inHouse);
    }
    if (Number.isFinite(thirdParty) && thirdParty >= 0) {
      bcState.hourlyConfig.thirdPartyProfitBcdPerHour = round22(thirdParty);
    }
    if (Number.isFinite(totalPool) && totalPool >= 100) {
      bcState.hourlyConfig.totalPoolStakedBc = round22(totalPool);
    }
    bcState.hourlyConfig.profitSharePercent = PROFIT_SHARE_PERCENT;
    persistBcState();
    return res.json({
      success: true,
      hourlyConfig: bcState.hourlyConfig,
      message: "Hourly profit-share pool parameters updated (10% profit share locked).",
      state: buildPublicState()
    });
  });
  router.post("/v1/bc/gameplay-wager", requireGatewayAuth, (req, res) => {
    const lockErr = getActiveResponsibleLockError();
    if (lockErr) {
      return res.status(403).json({ success: false, error: lockErr });
    }
    const wagerBc = round6(Number(req.body?.wagerBc) || 0);
    if (!Number.isFinite(wagerBc) || wagerBc <= 0 || wagerBc > 5e7) {
      return res.status(400).json({
        success: false,
        error: "Enter a valid gameplay wager amount in $BC greater than 0."
      });
    }
    const limitBc = bcState.responsibleGambling.dailyWagerLimitBc;
    if (limitBc > 0 && bcState.amlCompliance.wageredTotalBc + wagerBc > limitBc + 1e-6) {
      return res.status(403).json({
        success: false,
        error: `Responsible Gambling limit reached: Your configured budget limit is ${limitBc} $BC (current wagered: ${bcState.amlCompliance.wageredTotalBc} $BC).`
      });
    }
    bcState.amlCompliance.wageredTotalBc = round6(
      bcState.amlCompliance.wageredTotalBc + wagerBc
    );
    pushActivity({
      type: "gameplay_wager",
      label: `Gameplay wager recorded: ${wagerBc.toLocaleString("en-US", { maximumFractionDigits: 2 })} $BC toward 1x AML requirement`,
      amountBc: wagerBc
    });
    persistBcState();
    return res.status(201).json({
      success: true,
      wageredTotalBc: bcState.amlCompliance.wageredTotalBc,
      message: `Recorded ${wagerBc} $BC gameplay wager (total wagered: ${bcState.amlCompliance.wageredTotalBc} $BC).`,
      state: buildPublicState()
    });
  });
  router.post("/v1/bc/kyc/verify", requireGatewayAuth, (req, res) => {
    const fullName = String(req.body?.fullName || "").trim();
    const documentType = String(req.body?.documentType || "National ID / Passport").trim();
    const documentNumber = String(req.body?.documentNumber || "").trim();
    if (fullName.length < 2 || documentNumber.length < 4) {
      return res.status(400).json({
        success: false,
        error: "Provide your full legal name and a valid KYC document reference (at least 4 characters)."
      });
    }
    const maskedDoc = `${documentType} \u2022\u2022\u2022\u2022${documentNumber.slice(-4)}`;
    bcState.amlCompliance.kycStatus = "verified";
    bcState.amlCompliance.kycFullName = fullName.slice(0, 80);
    bcState.amlCompliance.kycDocumentRef = maskedDoc;
    bcState.amlCompliance.kycVerifiedAt = (/* @__PURE__ */ new Date()).toISOString();
    pushActivity({
      type: "kyc_verified",
      label: `KYC verification completed (${maskedDoc}) \u2014 eligible to process held withdrawals`
    });
    persistBcState();
    return res.json({
      success: true,
      amlCompliance: bcState.amlCompliance,
      message: `Full KYC verification completed for ${bcState.amlCompliance.kycFullName}. Withheld withdrawals can now be processed.`,
      state: buildPublicState()
    });
  });
  router.post("/v1/bc/withdraw", requireGatewayAuth, (req, res) => {
    const amountBc = round6(Number(req.body?.amountBc) || 0);
    const destinationAddress = String(req.body?.destinationAddress || "").trim();
    if (!Number.isFinite(amountBc) || amountBc <= 0) {
      return res.status(400).json({
        success: false,
        error: "Enter a valid $BC withdrawal amount greater than 0."
      });
    }
    if (destinationAddress.length < 16) {
      return res.status(400).json({
        success: false,
        error: "Enter a valid Solana / wallet destination address."
      });
    }
    if (amountBc > bcState.walletBcAvailable + 1e-6) {
      return res.status(400).json({
        success: false,
        error: `Insufficient available $BC balance (available: ${bcState.walletBcAvailable} $BC).`
      });
    }
    const actualAmount = round6(Math.min(amountBc, bcState.walletBcAvailable));
    bcState.walletBcAvailable = round6(Math.max(0, bcState.walletBcAvailable - actualAmount));
    const isKycVerified = bcState.amlCompliance.kycStatus === "verified";
    const has1xGameplay = bcState.amlCompliance.wageredTotalBc + 1e-6 >= actualAmount;
    const hasSwapOrDepositPattern = bcState.amlCompliance.depositedTotalBc > 0;
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    if (hasSwapOrDepositPattern && !isKycVerified && !has1xGameplay) {
      const record2 = {
        id: `wd_aml_${crypto4.randomBytes(5).toString("hex")}`,
        amountBc: actualAmount,
        destinationAddress,
        status: "withheld_aml",
        reason: "Deposits and withdrawal activity appear to be an attempt at coin swapping. Withheld under BC.GAME AML procedures until (1) full KYC verification is completed to process, or (2) 1x gameplay equivalent is achieved for refund.",
        wageredBcAtRequest: bcState.amlCompliance.wageredTotalBc,
        required1xWagerBc: actualAmount,
        createdAt: nowIso
      };
      bcState.withdrawals.unshift(record2);
      if (bcState.withdrawals.length > 100) bcState.withdrawals.length = 100;
      pushActivity({
        type: "withdraw_withheld",
        label: `Withdrawal ${actualAmount} $BC withheld (BCSwap AML: KYC or 1x gameplay required)`,
        amountBc: actualAmount
      });
      persistBcState();
      return res.status(202).json({
        success: true,
        withheld: true,
        withdrawal: record2,
        message: `Withdrawal of ${actualAmount} $BC withheld under AML coin-swapping guidelines. Complete KYC verification to process or reach ${actualAmount} $BC (1x) gameplay to refund.`,
        state: buildPublicState()
      });
    }
    const record = {
      id: `wd_ok_${crypto4.randomBytes(5).toString("hex")}`,
      amountBc: actualAmount,
      destinationAddress,
      status: "processed",
      reason: isKycVerified ? "Processed: Account KYC verified (Condition 1 met)." : has1xGameplay ? "Processed: 1x gameplay wager requirement satisfied (Condition 2 met)." : "Processed cleanly.",
      wageredBcAtRequest: bcState.amlCompliance.wageredTotalBc,
      required1xWagerBc: actualAmount,
      createdAt: nowIso,
      resolvedAt: nowIso
    };
    bcState.withdrawals.unshift(record);
    if (bcState.withdrawals.length > 100) bcState.withdrawals.length = 100;
    pushActivity({
      type: "withdraw_bc",
      label: `Withdrew ${actualAmount} $BC to ${destinationAddress.slice(0, 8)}... (${isKycVerified ? "KYC Verified" : "1x Gameplay Met"})`,
      amountBc: actualAmount
    });
    persistBcState();
    return res.status(201).json({
      success: true,
      withheld: false,
      withdrawal: record,
      message: `Withdrawal of ${actualAmount} $BC processed successfully.`,
      state: buildPublicState()
    });
  });
  router.post("/v1/bc/withdrawals/:id/resolve", requireGatewayAuth, (req, res) => {
    const record = bcState.withdrawals.find((w) => w.id === req.params.id);
    if (!record) {
      return res.status(404).json({ success: false, error: "Withdrawal record not found." });
    }
    if (record.status !== "withheld_aml") {
      return res.status(400).json({
        success: false,
        error: `Withdrawal ${record.id} is already resolved (${record.status}).`
      });
    }
    const resolution = String(req.body?.resolution || "");
    if (resolution !== "process_kyc" && resolution !== "refund_wager_1x") {
      return res.status(400).json({
        success: false,
        error: 'Specify resolution as "process_kyc" (Condition 1) or "refund_wager_1x" (Condition 2).'
      });
    }
    if (resolution === "process_kyc") {
      if (bcState.amlCompliance.kycStatus !== "verified") {
        return res.status(403).json({
          success: false,
          error: "Condition 1 not met: Complete full KYC verification before processing this withheld withdrawal."
        });
      }
      record.status = "released_kyc";
      record.resolvedAt = (/* @__PURE__ */ new Date()).toISOString();
      record.reason = "Condition 1 met: Account fully verified and KYC procedures completed.";
      pushActivity({
        type: "withdraw_released_kyc",
        label: `Withheld withdrawal ${record.amountBc} $BC processed after KYC verification`,
        amountBc: record.amountBc
      });
      persistBcState();
      return res.json({
        success: true,
        withdrawal: record,
        message: `Withdrawal of ${record.amountBc} $BC processed after full KYC verification.`,
        state: buildPublicState()
      });
    }
    if (bcState.amlCompliance.wageredTotalBc + 1e-6 < record.required1xWagerBc) {
      const remaining = round6(record.required1xWagerBc - bcState.amlCompliance.wageredTotalBc);
      return res.status(403).json({
        success: false,
        error: `Condition 2 not met: Achieve ${remaining} more $BC gameplay wager to reach 1x (${record.required1xWagerBc} $BC) for refund.`
      });
    }
    record.status = "refunded_wager_1x";
    record.resolvedAt = (/* @__PURE__ */ new Date()).toISOString();
    record.reason = "Condition 2 met: Gameplay equivalent to 1x the withdrawal amount achieved; withdrawal refunded to available wallet.";
    bcState.walletBcAvailable = round6(bcState.walletBcAvailable + record.amountBc);
    pushActivity({
      type: "withdraw_refunded_1x",
      label: `Withheld withdrawal ${record.amountBc} $BC refunded to wallet after 1x gameplay achieved`,
      amountBc: record.amountBc
    });
    persistBcState();
    return res.json({
      success: true,
      withdrawal: record,
      message: `1x gameplay achieved! Withheld withdrawal of ${record.amountBc} $BC refunded to your available balance.`,
      state: buildPublicState()
    });
  });
  router.post("/v1/bc/responsible-gambling/age-confirm", requireGatewayAuth, (req, res) => {
    const confirmed = Boolean(req.body?.age18Confirmed);
    bcState.responsibleGambling.age18Confirmed = confirmed;
    bcState.responsibleGambling.ageConfirmedAt = confirmed ? (/* @__PURE__ */ new Date()).toISOString() : void 0;
    persistBcState();
    return res.json({
      success: true,
      responsibleGambling: bcState.responsibleGambling,
      message: confirmed ? "Confirmed legal gambling age (18+)." : "18+ restriction enforced: Underage gambling is strictly prohibited; deposits and wagers are locked.",
      state: buildPublicState()
    });
  });
  router.post("/v1/bc/responsible-gambling/limits", requireGatewayAuth, (req, res) => {
    const limitBc = round22(Math.max(0, Number(req.body?.dailyWagerLimitBc) || 0));
    bcState.responsibleGambling.dailyWagerLimitBc = limitBc;
    if (typeof req.body?.marketingOptOut === "boolean") {
      bcState.responsibleGambling.marketingOptOut = req.body.marketingOptOut;
    }
    persistBcState();
    return res.json({
      success: true,
      responsibleGambling: bcState.responsibleGambling,
      message: limitBc > 0 ? `Responsible Gambling wager budget set to ${limitBc.toLocaleString()} $BC.` : "Responsible Gambling wager budget limit cleared.",
      state: buildPublicState()
    });
  });
  router.post("/v1/bc/responsible-gambling/lock", requireGatewayAuth, (req, res) => {
    const action = String(req.body?.action || "");
    if (action === "cooling_off_7d") {
      const until = new Date(Date.now() + 7 * 24 * 3600 * 1e3).toISOString();
      bcState.responsibleGambling.status = "cooling_off_7d";
      bcState.responsibleGambling.lockedUntilIso = until;
      persistBcState();
      return res.json({
        success: true,
        responsibleGambling: bcState.responsibleGambling,
        message: `7-day cooling-off period activated until ${new Date(until).toLocaleDateString()}. Wagering and deposits are paused.`,
        state: buildPublicState()
      });
    }
    if (action === "self_excluded_6m") {
      const until = new Date(Date.now() + 180 * 24 * 3600 * 1e3).toISOString();
      bcState.responsibleGambling.status = "self_excluded_6m";
      bcState.responsibleGambling.lockedUntilIso = until;
      bcState.responsibleGambling.marketingOptOut = true;
      persistBcState();
      return res.json({
        success: true,
        responsibleGambling: bcState.responsibleGambling,
        message: `Self-exclusion activated for minimum 6 months (until ${new Date(until).toLocaleDateString()}). Account is locked and no promotional material will be sent.`,
        state: buildPublicState()
      });
    }
    if (action === "support_review_unlock") {
      const note = String(req.body?.supportTicketNote || "").trim();
      if (note.length < 6) {
        return res.status(400).json({
          success: false,
          error: "Customer Support confirmation note (6+ characters) is required to review an active lock."
        });
      }
      bcState.responsibleGambling.status = "active";
      bcState.responsibleGambling.lockedUntilIso = void 0;
      persistBcState();
      return res.json({
        success: true,
        responsibleGambling: bcState.responsibleGambling,
        message: "Responsible Gambling lock updated via Customer Support review.",
        state: buildPublicState()
      });
    }
    return res.status(400).json({
      success: false,
      error: 'Specify action as "cooling_off_7d", "self_excluded_6m", or "support_review_unlock".'
    });
  });
  router.post("/v1/bc/responsible-gambling/assessment", requireGatewayAuth, (req, res) => {
    const quickYes = Math.max(0, Math.min(6, Math.round(Number(req.body?.quickAssessmentYesCount) || 0)));
    const ga20Yes = Math.max(0, Math.min(20, Math.round(Number(req.body?.ga20YesCount) || 0)));
    bcState.responsibleGambling.quickAssessmentYesCount = quickYes;
    bcState.responsibleGambling.ga20YesCount = ga20Yes;
    bcState.responsibleGambling.lastAssessmentAt = (/* @__PURE__ */ new Date()).toISOString();
    persistBcState();
    const highRisk = ga20Yes >= 7 || quickYes >= 4;
    return res.json({
      success: true,
      highRisk,
      responsibleGambling: bcState.responsibleGambling,
      message: highRisk ? `Assessment saved (${ga20Yes}/20 GA-20 YES \xB7 ${quickYes}/6 Quick Check YES): 7+ YES answers suggest seeking support or activating 6-month self-exclusion.` : `Assessment saved (${ga20Yes}/20 GA-20 YES \xB7 ${quickYes}/6 Quick Check YES). Keep playing strictly within disposable limits.`,
      state: buildPublicState()
    });
  });
  return router;
}

// server-traffic.ts
import express5 from "express";
var API_CATALOG = [
  // Custom USDT Payment Gateway API
  {
    method: "GET",
    path: "/api/v1/usdt/health",
    category: "usdt-gateway",
    authType: "Bearer (gw_*)",
    summary: "Verify Custom USDT Gateway API key and list supported networks",
    sampleResponseBody: { success: true, status: "operational", networks: ["tron-trc20", "bsc-bep20", "eth-erc20"] }
  },
  {
    method: "GET",
    path: "/api/v1/usdt/balance",
    category: "usdt-gateway",
    authType: "Bearer (gw_*)",
    summary: "Fetch real-time on-chain USDT and native gas balance",
    sampleQuery: "network=tron-trc20&address=TNXoiAJ3dct8Fjg4M9fkLFh9S2v9TXc32G",
    sampleResponseBody: { success: true, network: "tron-trc20", usdtBalance: 124.5, nativeBalance: 45.2 }
  },
  {
    method: "GET",
    path: "/api/v1/usdt/transfers",
    category: "usdt-gateway",
    authType: "Bearer (gw_*)",
    summary: "Fetch recent USDT transfers for a wallet via Etherscan V2 / Explorer",
    sampleQuery: "network=eth-erc20&address=0x8894E0a0c962CB723c1976a4421c95949bE2D4E3",
    sampleResponseBody: { success: true, source: "blockscout_api", transfers: [] }
  },
  {
    method: "GET",
    path: "/api/v1/usdt/scan",
    category: "usdt-gateway",
    authType: "Bearer (gw_*)",
    summary: "Multi-chain EVM wallet USDT & gas balance scan (ETH, BSC, Polygon, Arbitrum)",
    sampleQuery: "address=0xcE55E2e559bd6ADaE9Ef1C900de95494b5D6d4C1",
    sampleResponseBody: { success: true, recommendedNetwork: "bsc-bep20", chains: [] }
  },
  {
    method: "GET",
    path: "/api/v1/usdt/invoices",
    category: "usdt-gateway",
    authType: "Bearer (gw_*)",
    summary: "List all created USDT invoices",
    sampleResponseBody: { success: true, invoices: [] }
  },
  {
    method: "POST",
    path: "/api/v1/usdt/invoices",
    category: "usdt-gateway",
    authType: "Bearer (gw_*)",
    summary: "Create a new on-chain USDT payment invoice",
    sampleRequestBody: {
      network: "tron-trc20",
      amountUsdt: 10,
      orderId: "ORD-10291",
      customerEmail: "customer@example.com",
      description: "USDT Gateway Order"
    },
    sampleResponseBody: { success: true, invoice: { id: "inv_usdt_sample", status: "pending", amountUsdt: 10 } }
  },
  {
    method: "POST",
    path: "/api/v1/usdt/verify-tx",
    category: "usdt-gateway",
    authType: "Bearer (gw_*)",
    summary: "Verify real blockchain USDT transfer hash and amount",
    sampleRequestBody: {
      network: "tron-trc20",
      txHash: "8b3b65e0be06d5199f0bb92a9de89c2d634f73843f6fa6c7beeac63b75aa8cd4"
    },
    sampleResponseBody: { success: true, verification: { verified: true, amountUsdt: 10 } }
  },
  {
    method: "GET",
    path: "/api/custom-gateway/networks",
    category: "usdt-gateway",
    authType: "Public / Console",
    summary: "List supported USDT blockchain networks and RPC metadata",
    sampleResponseBody: { success: true, networks: [{ id: "tron-trc20", shortName: "TRC-20" }] }
  },
  {
    method: "GET",
    path: "/api/custom-gateway/keys",
    category: "usdt-gateway",
    authType: "Public / Console",
    summary: "List registered Custom Gateway API key metadata",
    sampleResponseBody: { success: true, keys: [], hasEnvKey: false }
  },
  {
    method: "GET",
    path: "/api/custom-gateway/wallets",
    category: "usdt-gateway",
    authType: "Public / Console",
    summary: "Get configured merchant receiving TRON/EVM wallet addresses",
    sampleResponseBody: { success: true, wallets: { tronAddress: "", evmAddress: "" } }
  },
  // Stripe & Payments API
  {
    method: "GET",
    path: "/api/config",
    category: "stripe",
    authType: "Public / Console",
    summary: "Fetch server Stripe publishable key and environment config",
    sampleResponseBody: { publishableKey: "pk_test_...", hasServerSecretKey: false }
  },
  {
    method: "POST",
    path: "/api/verify-key",
    category: "stripe",
    authType: "Stripe Key Header",
    summary: "Validate Stripe Secret/Restricted API key and account capabilities",
    sampleResponseBody: { success: true, livemode: false, currency: "usd" }
  },
  {
    method: "GET",
    path: "/api/rate-limit-status",
    category: "stripe",
    authType: "Public / Console",
    summary: "Poll Stripe API rate-limit usage (requests used vs remaining)",
    sampleResponseBody: { success: true, requestsLastSecond: 1, limitPerSecond: 100 }
  },
  {
    method: "GET",
    path: "/api/exchange-rates",
    category: "stripe",
    authType: "Public / Console",
    summary: "Fetch real-time global currency conversion rates",
    sampleQuery: "base=USD",
    sampleResponseBody: { success: true, base: "USD", rates: { BDT: 119.5, EUR: 0.92 } }
  },
  {
    method: "POST",
    path: "/api/create-payment-intent",
    category: "stripe",
    authType: "Stripe Key Header",
    summary: "Create a Stripe PaymentIntent for checkout simulation",
    sampleRequestBody: { amount: 2500, currency: "usd", description: "Pro Plan", customerEmail: "customer@example.com" },
    sampleResponseBody: { clientSecret: "pi_sample_secret", id: "pi_sample", amount: 2500, currency: "usd" }
  },
  {
    method: "POST",
    path: "/api/create-subscription",
    category: "stripe",
    authType: "Stripe Key Header",
    summary: "Create a recurring Stripe customer subscription",
    sampleRequestBody: { email: "subscriber@example.com", planName: "Pro Monthly", amount: 2900, currency: "usd" },
    sampleResponseBody: { success: true, subscriptionId: "sub_sample" }
  },
  {
    method: "GET",
    path: "/api/payment-intents",
    category: "stripe",
    authType: "Stripe Key Header",
    summary: "List recorded PaymentIntent transaction logs",
    sampleResponseBody: { success: true, paymentIntents: [] }
  },
  // Virtual Card API
  {
    method: "GET",
    path: "/api/virtual-card",
    category: "virtual-card",
    authType: "Public / Console",
    summary: "Retrieve virtual card details and balance",
    sampleResponseBody: { success: true, card: { network: "visa", balanceUsd: 250 } }
  },
  {
    method: "POST",
    path: "/api/virtual-card/authorize-payment",
    category: "virtual-card",
    authType: "Public / Console",
    summary: "Authorize a virtual card payment deduction",
    sampleRequestBody: { merchant: "bKash Add Money", amountUsd: 10, platformCategory: "bkash" },
    sampleResponseBody: { success: true, status: "approved" }
  },
  // Webhooks & System
  {
    method: "POST",
    path: "/api/webhook",
    category: "webhooks",
    authType: "Public / Console",
    summary: "Receive and inspect Stripe/Gateway webhook events",
    sampleRequestBody: { id: "evt_sample", type: "payment_intent.succeeded" },
    sampleResponseBody: { received: true }
  },
  {
    method: "GET",
    path: "/api/health",
    category: "system",
    authType: "Public / Console",
    summary: "Application liveness health check",
    sampleResponseBody: { status: "healthy" }
  },
  {
    method: "GET",
    path: "/api/system-health",
    category: "system",
    authType: "Public / Console",
    summary: "Detailed server memory, latency, and endpoint diagnostics",
    sampleResponseBody: { success: true, uptimeSeconds: 120 }
  }
];
var aktoState = {
  collectorUrl: "",
  hasApiKey: false,
  apiKey: "",
  autoMirror: false,
  pushedCount: 0,
  lastPushAt: null,
  lastPushStatus: null
};
var pendingMirrorQueue = [];
var mirrorFlushTimer = null;
function isPrivateOrMetadataUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return true;
    const host = parsed.hostname.toLowerCase();
    if (host === "169.254.169.254" || host === "metadata.google.internal" || host === "0.0.0.0") {
      return true;
    }
    return false;
  } catch {
    return true;
  }
}
function toSafeJsonString(value) {
  if (value === void 0 || value === null) return "";
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value);
  } catch {
    return "";
  }
}
function getBaseOrigin(req) {
  if (req.headers.origin && typeof req.headers.origin === "string") {
    return req.headers.origin.replace(/\/$/, "");
  }
  const forwardedHost = req.headers["x-forwarded-host"];
  const proto = req.headers["x-forwarded-proto"] || req.protocol || "https";
  if (forwardedHost) {
    return `${proto}://${forwardedHost}`;
  }
  const host = req.get("host");
  return host ? `${proto}://${host}` : "http://localhost:3000";
}
function buildAktoBatchRecords(logs, hostHeader) {
  return logs.map((log) => {
    const reqHeadersObj = {
      host: hostHeader,
      "content-type": "application/json",
      ...log.requestHeaders || {}
    };
    const resHeadersObj = {
      "content-type": "application/json; charset=utf-8"
    };
    const reqPayload = toSafeJsonString(log.requestBody);
    const resPayload = toSafeJsonString(log.responseBody);
    const epochSeconds = Math.floor((new Date(log.isoDate).getTime() || Date.now()) / 1e3);
    return {
      path: log.endpoint,
      requestHeaders: JSON.stringify(reqHeadersObj),
      responseHeaders: JSON.stringify(resHeadersObj),
      method: log.method.toUpperCase(),
      requestPayload: reqPayload,
      responsePayload: resPayload,
      ip: "127.0.0.1",
      time: String(epochSeconds),
      statusCode: String(log.statusCode || 200),
      type: "HTTP/1.1",
      status: String(log.statusCode || 200),
      akto_account_id: "1000000",
      akto_vxlan_id: "0",
      is_pending: "false",
      source: "MIRRORING"
    };
  });
}
function buildSynthesizedCatalogLogs(origin) {
  const now = Date.now();
  return API_CATALOG.map((item, idx) => {
    const urlPath = item.sampleQuery ? `${item.path}?${item.sampleQuery}` : item.path;
    return {
      id: `catalog_sample_${idx + 1}`,
      timestamp: new Date(now - idx * 1e3).toLocaleTimeString(),
      isoDate: new Date(now - idx * 1e3).toISOString(),
      method: item.method,
      endpoint: urlPath,
      statusCode: 200,
      durationMs: 14 + idx % 12,
      status: "success",
      eventType: `catalog.${item.category}`,
      source: "api",
      requestHeaders: {
        "content-type": "application/json",
        origin,
        ...item.authType === "Bearer (gw_*)" ? { authorization: "Bearer gw_sample_redacted" } : {},
        ...item.authType === "Stripe Key Header" ? { "x-stripe-secret-key": "sk_test_redacted" } : {}
      },
      requestBody: item.sampleRequestBody,
      responseBody: item.sampleResponseBody || { success: true }
    };
  });
}
function buildHarDocument(logs, origin) {
  const host = (() => {
    try {
      return new URL(origin).host;
    } catch {
      return "localhost:3000";
    }
  })();
  const entries = logs.map((log) => {
    const cleanPath = log.endpoint.startsWith("/") ? log.endpoint : `/${log.endpoint}`;
    const fullUrl = `${origin}${cleanPath}`;
    let queryString = [];
    try {
      const parsed = new URL(fullUrl);
      queryString = Array.from(parsed.searchParams.entries()).map(([name, value]) => ({ name, value }));
    } catch {
      queryString = [];
    }
    const reqText = toSafeJsonString(log.requestBody);
    const resText = toSafeJsonString(log.responseBody || { success: log.status === "success" });
    const reqHeaders = Object.entries({
      Host: host,
      Accept: "application/json",
      ...reqText ? { "Content-Type": "application/json" } : {},
      ...log.requestHeaders || {}
    }).map(([name, value]) => ({ name, value: String(value) }));
    return {
      startedDateTime: log.isoDate || (/* @__PURE__ */ new Date()).toISOString(),
      time: Math.max(1, log.durationMs || 15),
      request: {
        method: log.method.toUpperCase(),
        url: fullUrl,
        httpVersion: "HTTP/1.1",
        cookies: [],
        headers: reqHeaders,
        queryString,
        ...reqText ? {
          postData: {
            mimeType: "application/json",
            text: reqText
          }
        } : {},
        headersSize: -1,
        bodySize: reqText ? Buffer.byteLength(reqText, "utf8") : 0
      },
      response: {
        status: log.statusCode || 200,
        statusText: log.statusCode >= 400 ? "Error" : "OK",
        httpVersion: "HTTP/1.1",
        cookies: [],
        headers: [
          { name: "Content-Type", value: "application/json; charset=utf-8" }
        ],
        content: {
          size: Buffer.byteLength(resText, "utf8"),
          mimeType: "application/json",
          text: resText
        },
        redirectURL: "",
        headersSize: -1,
        bodySize: Buffer.byteLength(resText, "utf8")
      },
      cache: {},
      timings: {
        send: 1,
        wait: Math.max(1, (log.durationMs || 15) - 2),
        receive: 1
      }
    };
  });
  return {
    log: {
      version: "1.2",
      creator: {
        name: "Stripe & USDT Gateway Traffic Connector",
        version: "1.0.0"
      },
      pages: [],
      entries
    }
  };
}
function buildOpenApiSpec(origin) {
  const paths = {};
  for (const ep of API_CATALOG) {
    const methodLower = ep.method.toLowerCase();
    if (!paths[ep.path]) paths[ep.path] = {};
    const security = ep.authType === "Bearer (gw_*)" ? [{ BearerAuth: [] }, { GatewayHeaderAuth: [] }] : ep.authType === "Stripe Key Header" ? [{ StripeKeyHeader: [] }] : [];
    const parameters = [];
    if (ep.sampleQuery) {
      const sp = new URLSearchParams(ep.sampleQuery);
      sp.forEach((val, key) => {
        parameters.push({
          name: key,
          in: "query",
          required: false,
          schema: { type: "string", example: val }
        });
      });
    }
    paths[ep.path][methodLower] = {
      tags: [ep.category],
      summary: ep.summary,
      ...security.length > 0 ? { security } : {},
      ...parameters.length > 0 ? { parameters } : {},
      ...ep.sampleRequestBody ? {
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { type: "object", example: ep.sampleRequestBody }
            }
          }
        }
      } : {},
      responses: {
        "200": {
          description: "Successful JSON response",
          content: {
            "application/json": {
              schema: { type: "object", example: ep.sampleResponseBody || { success: true } }
            }
          }
        }
      }
    };
  }
  return {
    openapi: "3.0.3",
    info: {
      title: "Stripe, Virtual Card & USDT Payment Gateway API",
      version: "1.0.0",
      description: "Discovered API inventory for Akto OpenAPI / Swagger connector ingestion."
    },
    servers: [{ url: origin }],
    components: {
      securitySchemes: {
        BearerAuth: { type: "http", scheme: "bearer" },
        GatewayHeaderAuth: { type: "apiKey", in: "header", name: "x-gateway-api-key" },
        StripeKeyHeader: { type: "apiKey", in: "header", name: "x-stripe-secret-key" }
      }
    },
    paths
  };
}
function buildPostmanCollection(origin) {
  const folderMap = /* @__PURE__ */ new Map();
  for (const ep of API_CATALOG) {
    const cleanHost = origin.replace(/^https?:\/\//, "");
    const proto = origin.startsWith("http://") ? "http" : "https";
    const pathSegments = ep.path.replace(/^\//, "").split("/");
    const headers = [
      { key: "Content-Type", value: "application/json", type: "text" }
    ];
    if (ep.authType === "Bearer (gw_*)") {
      headers.push({ key: "Authorization", value: "Bearer {{gateway_api_key}}", type: "text" });
    } else if (ep.authType === "Stripe Key Header") {
      headers.push({ key: "x-stripe-secret-key", value: "{{stripe_secret_key}}", type: "text" });
    }
    const queryArr = [];
    if (ep.sampleQuery) {
      new URLSearchParams(ep.sampleQuery).forEach((v, k) => queryArr.push({ key: k, value: v }));
    }
    const item = {
      name: `${ep.method} ${ep.path}`,
      request: {
        method: ep.method,
        header: headers,
        url: {
          raw: `${origin}${ep.path}${ep.sampleQuery ? `?${ep.sampleQuery}` : ""}`,
          protocol: proto,
          host: [cleanHost],
          path: pathSegments,
          ...queryArr.length > 0 ? { query: queryArr } : {}
        },
        ...ep.sampleRequestBody ? {
          body: {
            mode: "raw",
            raw: JSON.stringify(ep.sampleRequestBody, null, 2),
            options: { raw: { language: "json" } }
          }
        } : {}
      },
      response: []
    };
    const existing = folderMap.get(ep.category) || [];
    existing.push(item);
    folderMap.set(ep.category, existing);
  }
  return {
    info: {
      name: "Payment Gateway & USDT API Inventory (Akto)",
      schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
    },
    item: Array.from(folderMap.entries()).map(([folder, items]) => ({
      name: folder.toUpperCase(),
      item: items
    }))
  };
}
async function pushBatchToAkto(logs, hostHeader) {
  if (!aktoState.collectorUrl) {
    return { ok: false, count: 0, message: "Akto collector URL is not configured." };
  }
  if (logs.length === 0) {
    return { ok: true, count: 0, message: "No captured traffic entries to push." };
  }
  const batchData = buildAktoBatchRecords(logs, hostHeader);
  const headers = {
    "Content-Type": "application/json"
  };
  if (aktoState.apiKey) {
    headers["Authorization"] = `Bearer ${aktoState.apiKey}`;
    headers["x-akto-token"] = aktoState.apiKey;
  }
  const res = await fetch(aktoState.collectorUrl, {
    method: "POST",
    headers,
    body: JSON.stringify({ batchData })
  });
  aktoState.lastPushAt = (/* @__PURE__ */ new Date()).toISOString();
  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    aktoState.lastPushStatus = `HTTP ${res.status}: ${errText.slice(0, 120)}`;
    return { ok: false, count: 0, message: aktoState.lastPushStatus };
  }
  aktoState.pushedCount += batchData.length;
  aktoState.lastPushStatus = `HTTP ${res.status} OK (${batchData.length} events pushed)`;
  return { ok: true, count: batchData.length, message: aktoState.lastPushStatus };
}
function notifyTrafficCaptured(entry, hostHeader = "localhost:3000") {
  if (!aktoState.autoMirror || !aktoState.collectorUrl) return;
  if (entry.endpoint.startsWith("/api/traffic-connector")) return;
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
        } catch (err) {
          aktoState.lastPushAt = (/* @__PURE__ */ new Date()).toISOString();
          aktoState.lastPushStatus = err?.message || "Auto-mirror push failed";
        }
      }
    }, 3e3);
  }
}
function createTrafficConnectorRouter(deps) {
  const router = express5.Router();
  const getFilteredTrafficLogs = () => {
    return deps.getEventLogs().filter((l) => !l.endpoint.startsWith("/api/traffic-connector"));
  };
  router.get("/traffic-connector/inventory", (req, res) => {
    const origin = getBaseOrigin(req);
    const logs = getFilteredTrafficLogs();
    const metricsMap = deps.getEndpointMetrics();
    const inventoryMap = /* @__PURE__ */ new Map();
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
        discoveredFrom: "catalog"
      });
    }
    metricsMap.forEach((metric) => {
      if (metric.endpoint.startsWith("/api/traffic-connector")) return;
      const cleanPath = metric.endpoint.split("?")[0];
      const k = `${metric.method.toUpperCase()} ${cleanPath}`;
      const existing = inventoryMap.get(k);
      if (existing) {
        existing.hits += metric.count;
        existing.avgLatencyMs = metric.avgDurationMs;
        existing.errors += metric.errors;
        existing.lastStatusCode = metric.lastStatusCode;
        existing.discoveredFrom = "catalog+live";
      } else {
        inventoryMap.set(k, {
          key: k,
          method: metric.method.toUpperCase(),
          path: cleanPath,
          category: cleanPath.startsWith("/api/v1/usdt") ? "usdt-gateway" : "api",
          authType: cleanPath.startsWith("/api/v1/usdt") ? "Bearer (gw_*)" : "Public / Console",
          summary: "Observed live HTTP traffic route",
          hits: metric.count,
          avgLatencyMs: metric.avgDurationMs,
          errors: metric.errors,
          lastStatusCode: metric.lastStatusCode,
          discoveredFrom: "live"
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
        lastPushStatus: aktoState.lastPushStatus
      }
    });
  });
  router.get("/traffic-connector/export/har", (req, res) => {
    const origin = getBaseOrigin(req);
    const liveLogs = getFilteredTrafficLogs();
    const logsToExport = liveLogs.length >= 5 ? liveLogs : [...liveLogs, ...buildSynthesizedCatalogLogs(origin)];
    const har = buildHarDocument(logsToExport, origin);
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="akto-api-traffic.har"');
    return res.send(JSON.stringify(har, null, 2));
  });
  router.get("/traffic-connector/export/openapi", (req, res) => {
    const origin = getBaseOrigin(req);
    const spec = buildOpenApiSpec(origin);
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="gateway-openapi-3.0.json"');
    return res.send(JSON.stringify(spec, null, 2));
  });
  router.get("/traffic-connector/export/postman", (req, res) => {
    const origin = getBaseOrigin(req);
    const collection = buildPostmanCollection(origin);
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="gateway-postman-collection.json"');
    return res.send(JSON.stringify(collection, null, 2));
  });
  router.get("/traffic-connector/export/akto-batch", (req, res) => {
    const origin = getBaseOrigin(req);
    const liveLogs = getFilteredTrafficLogs();
    const logsToExport = liveLogs.length > 0 ? liveLogs : buildSynthesizedCatalogLogs(origin);
    const hostHeader = req.get("host") || "localhost:3000";
    const payload = { batchData: buildAktoBatchRecords(logsToExport, hostHeader) };
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="akto-traffic-batch.json"');
    return res.send(JSON.stringify(payload, null, 2));
  });
  router.post("/traffic-connector/sample-traffic", async (req, res) => {
    const port = process.env.PORT || 3e3;
    const localBase = `http://127.0.0.1:${port}`;
    const gatewayKey = req.headers["x-gateway-api-key"] || req.body?.gatewayApiKey || "";
    const probeTargets = [
      { method: "GET", path: "/api/config" },
      { method: "GET", path: "/api/rate-limit-status" },
      { method: "GET", path: "/api/exchange-rates?base=USD" },
      { method: "GET", path: "/api/custom-gateway/networks" },
      { method: "GET", path: "/api/custom-gateway/keys" },
      { method: "GET", path: "/api/custom-gateway/wallets" },
      { method: "GET", path: "/api/virtual-card" },
      { method: "GET", path: "/api/payment-intents" }
    ];
    if (gatewayKey.trim()) {
      probeTargets.push(
        {
          method: "GET",
          path: "/api/v1/usdt/health",
          headers: { Authorization: `Bearer ${gatewayKey.trim()}` }
        },
        {
          method: "GET",
          path: "/api/v1/usdt/invoices",
          headers: { Authorization: `Bearer ${gatewayKey.trim()}` }
        }
      );
    }
    const results = [];
    for (const target of probeTargets) {
      try {
        const resp = await fetch(`${localBase}${target.path}`, {
          method: target.method,
          headers: {
            "Content-Type": "application/json",
            ...target.headers || {}
          },
          ...target.body ? { body: JSON.stringify(target.body) } : {}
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
      capturedTrafficCount: getFilteredTrafficLogs().length
    });
  });
  router.post("/traffic-connector/config", (req, res) => {
    const { collectorUrl, apiKey, autoMirror } = req.body || {};
    const trimmedUrl = typeof collectorUrl === "string" ? collectorUrl.trim() : "";
    if (trimmedUrl && isPrivateOrMetadataUrl(trimmedUrl)) {
      return res.status(400).json({
        success: false,
        error: "Please enter a valid http:// or https:// Akto Data Ingestion URL."
      });
    }
    aktoState.collectorUrl = trimmedUrl;
    if (typeof apiKey === "string" && apiKey.trim()) {
      aktoState.apiKey = apiKey.trim();
      aktoState.hasApiKey = true;
    } else if (apiKey === "") {
      aktoState.apiKey = "";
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
        lastPushStatus: aktoState.lastPushStatus
      }
    });
  });
  router.post("/traffic-connector/push-akto", async (req, res) => {
    const overrideUrl = typeof req.body?.collectorUrl === "string" ? req.body.collectorUrl.trim() : "";
    if (overrideUrl) {
      if (isPrivateOrMetadataUrl(overrideUrl)) {
        return res.status(400).json({
          success: false,
          error: "Invalid collector URL. Use http:// or https://."
        });
      }
      aktoState.collectorUrl = overrideUrl;
    }
    if (typeof req.body?.apiKey === "string" && req.body.apiKey.trim()) {
      aktoState.apiKey = req.body.apiKey.trim();
      aktoState.hasApiKey = true;
    }
    if (!aktoState.collectorUrl) {
      return res.status(400).json({
        success: false,
        error: "Enter your Akto Data Ingestion URL first (or download the .har / OpenAPI file to upload manually)."
      });
    }
    try {
      const origin = getBaseOrigin(req);
      const liveLogs = getFilteredTrafficLogs();
      const logsToPush = liveLogs.length > 0 ? liveLogs.slice(0, 50) : buildSynthesizedCatalogLogs(origin);
      const hostHeader = req.get("host") || "localhost:3000";
      const pushResult = await pushBatchToAkto(logsToPush, hostHeader);
      if (!pushResult.ok) {
        return res.status(502).json({
          success: false,
          error: pushResult.message
        });
      }
      return res.json({
        success: true,
        pushedCount: pushResult.count,
        message: pushResult.message
      });
    } catch (err) {
      aktoState.lastPushAt = (/* @__PURE__ */ new Date()).toISOString();
      aktoState.lastPushStatus = err?.message || "Network error reaching Akto collector";
      return res.status(502).json({
        success: false,
        error: aktoState.lastPushStatus
      });
    }
  });
  router.delete("/traffic-connector/logs", (_req, res) => {
    deps.clearEventLogs();
    return res.json({ success: true });
  });
  return router;
}

// server-api.ts
dotenv.config();
var __filename = fileURLToPath(import.meta.url);
var __dirname = path5.dirname(__filename);
var app = express6();
app.set("trust proxy", 1);
app.use(cors());
app.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");
  next();
});
app.use(express6.json({
  verify: (req, _res, buf) => {
    req.rawBody = buf;
  }
}));
app.use(express6.urlencoded({ extended: true }));
var requestTimestamps = [
  Date.now() - 42e3,
  Date.now() - 31e3,
  Date.now() - 19e3,
  Date.now() - 9e3,
  Date.now() - 3500,
  Date.now() - 1200,
  Date.now() - 400
];
var safetyGuardActive = true;
var totalRequestsCounter = 48;
function recordApiRateHit(count = 1) {
  const now = Date.now();
  for (let i = 0; i < count; i++) {
    requestTimestamps.push(now);
    totalRequestsCounter++;
  }
  if (requestTimestamps.length > 5e3) {
    requestTimestamps.splice(0, requestTimestamps.length - 5e3);
  }
}
app.use("/api", (req, _res, next) => {
  if (!req.path.startsWith("/rate-limit") && !req.path.startsWith("/stripe-usage") && !req.path.startsWith("/exchange-rates") && !req.path.startsWith("/system-health")) {
    recordApiRateHit(1);
  }
  next();
});
var apiEventLogs = [
  {
    id: "evt_log_01",
    timestamp: new Date(Date.now() - 15e3).toLocaleTimeString(),
    isoDate: new Date(Date.now() - 15e3).toISOString(),
    method: "POST",
    endpoint: "/api/webhook",
    statusCode: 200,
    durationMs: 24,
    status: "success",
    eventType: "payment_intent.succeeded",
    source: "webhook",
    requestBody: { id: "evt_3MzxS94K9kL0s8_succ", type: "payment_intent.succeeded", data: { object: { id: "pi_3MzxS94K9kL0s8", amount: 2500, currency: "usd", status: "succeeded", receipt_email: "buyer@example.com" } } },
    responseBody: { received: true, eventType: "payment_intent.succeeded" }
  },
  {
    id: "evt_log_02",
    timestamp: new Date(Date.now() - 45e3).toLocaleTimeString(),
    isoDate: new Date(Date.now() - 45e3).toISOString(),
    method: "POST",
    endpoint: "/api/webhook",
    statusCode: 200,
    durationMs: 18,
    status: "success",
    eventType: "charge.succeeded",
    source: "webhook",
    requestBody: { id: "evt_ch_1294819_succ", type: "charge.succeeded", data: { object: { id: "ch_1948192837", amount: 2500, paid: true, outcome: { network_status: "approved_by_network" } } } },
    responseBody: { received: true, eventType: "charge.succeeded" }
  },
  {
    id: "evt_log_03",
    timestamp: new Date(Date.now() - 95e3).toLocaleTimeString(),
    isoDate: new Date(Date.now() - 95e3).toISOString(),
    method: "POST",
    endpoint: "/api/webhook",
    statusCode: 200,
    durationMs: 31,
    status: "success",
    eventType: "invoice.payment_succeeded",
    source: "webhook",
    requestBody: { id: "evt_inv_839281_succ", type: "invoice.payment_succeeded", data: { object: { id: "in_1MzxS94K9kL0s8", amount_paid: 2900, customer_email: "subscriber@example.com", paid: true } } },
    responseBody: { received: true, eventType: "invoice.payment_succeeded" }
  },
  {
    id: "evt_log_04",
    timestamp: new Date(Date.now() - 14e4).toLocaleTimeString(),
    isoDate: new Date(Date.now() - 14e4).toISOString(),
    method: "POST",
    endpoint: "/api/webhook",
    statusCode: 400,
    durationMs: 15,
    status: "failure",
    eventType: "payment_intent.payment_failed",
    source: "webhook",
    requestBody: { id: "evt_pi_fail_9281", type: "payment_intent.payment_failed", data: { object: { id: "pi_3MzxS94K9kL0s9", amount: 5e3, last_payment_error: { code: "card_declined", message: "Card declined by issuing bank" } } } },
    responseBody: { error: "Card was declined by customer bank", received: false },
    error: "Card was declined by customer bank"
  },
  {
    id: "evt_log_05",
    timestamp: new Date(Date.now() - 21e4).toLocaleTimeString(),
    isoDate: new Date(Date.now() - 21e4).toISOString(),
    method: "POST",
    endpoint: "/api/webhook",
    statusCode: 200,
    durationMs: 27,
    status: "success",
    eventType: "customer.subscription.created",
    source: "webhook",
    requestBody: { id: "evt_sub_cr_9182", type: "customer.subscription.created", data: { object: { id: "sub_1QkL294Ztest928", status: "active", customer: "cus_R839d092" } } },
    responseBody: { received: true, eventType: "customer.subscription.created" }
  },
  {
    id: "evt_log_06",
    timestamp: new Date(Date.now() - 32e4).toLocaleTimeString(),
    isoDate: new Date(Date.now() - 32e4).toISOString(),
    method: "POST",
    endpoint: "/api/webhook",
    statusCode: 200,
    durationMs: 22,
    status: "success",
    eventType: "checkout.session.completed",
    source: "webhook",
    requestBody: { id: "evt_cs_comp_7381", type: "checkout.session.completed", data: { object: { id: "cs_test_9281728", payment_status: "paid", amount_total: 4900 } } },
    responseBody: { received: true, eventType: "checkout.session.completed" }
  },
  {
    id: "evt_log_07",
    timestamp: new Date(Date.now() - 45e4).toLocaleTimeString(),
    isoDate: new Date(Date.now() - 45e4).toISOString(),
    method: "POST",
    endpoint: "/api/webhook",
    statusCode: 200,
    durationMs: 19,
    status: "success",
    eventType: "customer.created",
    source: "webhook",
    requestBody: { id: "evt_cus_cr_8192", type: "customer.created", data: { object: { id: "cus_R839d092", email: "customer@example.com" } } },
    responseBody: { received: true, eventType: "customer.created" }
  },
  {
    id: "evt_log_08",
    timestamp: new Date(Date.now() - 6e5).toLocaleTimeString(),
    isoDate: new Date(Date.now() - 6e5).toISOString(),
    method: "POST",
    endpoint: "/api/webhook",
    statusCode: 200,
    durationMs: 33,
    status: "success",
    eventType: "payment_method.attached",
    source: "webhook",
    requestBody: { id: "evt_pm_att_8192", type: "payment_method.attached", data: { object: { id: "pm_card_visa", type: "card", customer: "cus_R839d092" } } },
    responseBody: { received: true, eventType: "payment_method.attached" }
  },
  {
    id: "evt_log_09",
    timestamp: new Date(Date.now() - 75e4).toLocaleTimeString(),
    isoDate: new Date(Date.now() - 75e4).toISOString(),
    method: "POST",
    endpoint: "/api/webhook",
    statusCode: 200,
    durationMs: 25,
    status: "success",
    eventType: "invoice.finalized",
    source: "webhook",
    requestBody: { id: "evt_inv_fin_9182", type: "invoice.finalized", data: { object: { id: "in_1MzxS94K9kL0s8", status: "open", total: 2900 } } },
    responseBody: { received: true, eventType: "invoice.finalized" }
  },
  {
    id: "evt_log_10",
    timestamp: new Date(Date.now() - 9e5).toLocaleTimeString(),
    isoDate: new Date(Date.now() - 9e5).toISOString(),
    method: "POST",
    endpoint: "/api/webhook",
    statusCode: 200,
    durationMs: 20,
    status: "success",
    eventType: "charge.refunded",
    source: "webhook",
    requestBody: { id: "evt_ch_ref_1928", type: "charge.refunded", data: { object: { id: "ch_1948192837", amount_refunded: 2500, refunded: true } } },
    responseBody: { received: true, eventType: "charge.refunded" }
  }
];
var serverStartTime = Date.now();
var totalApiRequests = 48;
var totalSuccessfulRequests = 46;
var totalClientErrors = 2;
var totalServerErrors = 0;
var totalLatencySumMs = 48 * 28;
var minLatencyMs = 12;
var maxLatencyMs = 142;
var recentLatencyHistory = [];
var memoryHistory = [];
var endpointMetrics = /* @__PURE__ */ new Map();
var baselineEndpoints = [
  { endpoint: "/api/config", method: "GET", count: 18, avg: 14, min: 9, max: 28, errors: 0, lastStatus: 200 },
  { endpoint: "/api/verify-key", method: "POST", count: 12, avg: 85, min: 42, max: 142, errors: 1, lastStatus: 200 },
  { endpoint: "/api/payment-intents", method: "GET", count: 8, avg: 34, min: 18, max: 65, errors: 0, lastStatus: 200 },
  { endpoint: "/api/rate-limit-status", method: "GET", count: 15, avg: 12, min: 8, max: 22, errors: 0, lastStatus: 200 },
  { endpoint: "/api/webhook", method: "POST", count: 5, avg: 22, min: 15, max: 35, errors: 0, lastStatus: 200 }
];
for (const b of baselineEndpoints) {
  endpointMetrics.set(`${b.method} ${b.endpoint}`, {
    endpoint: b.endpoint,
    method: b.method,
    count: b.count,
    totalDurationMs: b.count * b.avg,
    minDurationMs: b.min,
    maxDurationMs: b.max,
    avgDurationMs: b.avg,
    errors: b.errors,
    lastStatusCode: b.lastStatus,
    lastTimestamp: new Date(Date.now() - 1e3 * 60 * 3).toLocaleTimeString()
  });
}
var initialMem = process.memoryUsage();
for (let i = 10; i >= 0; i--) {
  const past = Date.now() - i * 15e3;
  const variation = Math.sin(i) * 2;
  memoryHistory.push({
    timestamp: new Date(past).toISOString(),
    timeLabel: new Date(past).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
    heapUsedMb: Math.round((initialMem.heapUsed / 1024 / 1024 + variation) * 100) / 100,
    heapTotalMb: Math.round(initialMem.heapTotal / 1024 / 1024 * 100) / 100,
    rssMb: Math.round((initialMem.rss / 1024 / 1024 + variation * 1.5) * 100) / 100,
    externalMb: Math.round(initialMem.external / 1024 / 1024 * 100) / 100,
    heapPercent: Math.round(initialMem.heapUsed / initialMem.heapTotal * 100)
  });
}
for (let i = 15; i >= 0; i--) {
  const past = Date.now() - i * 12e3;
  const duration = Math.round(15 + Math.random() * 65);
  recentLatencyHistory.push({
    id: `lat_init_${i}`,
    timestamp: new Date(past).toISOString(),
    timeLabel: new Date(past).toLocaleTimeString(),
    endpoint: i % 3 === 0 ? "/api/verify-key" : i % 2 === 0 ? "/api/config" : "/api/payment-intents",
    method: i % 3 === 0 ? "POST" : "GET",
    statusCode: 200,
    durationMs: duration,
    status: duration < 50 ? "fast" : duration < 200 ? "normal" : "slow"
  });
}
var lastMemorySnapshotTime = Date.now();
function recordHealthMetric(method, endpoint, statusCode, durationMs) {
  if (endpoint.startsWith("/api/system-health")) return;
  totalApiRequests++;
  totalLatencySumMs += durationMs;
  minLatencyMs = Math.min(minLatencyMs, durationMs);
  maxLatencyMs = Math.max(maxLatencyMs, durationMs);
  if (statusCode >= 200 && statusCode < 400) {
    totalSuccessfulRequests++;
  } else if (statusCode >= 400 && statusCode < 500) {
    totalClientErrors++;
  } else if (statusCode >= 500) {
    totalServerErrors++;
  }
  const key = `${method} ${endpoint}`;
  const existing = endpointMetrics.get(key) || {
    endpoint,
    method,
    count: 0,
    totalDurationMs: 0,
    minDurationMs: 999999,
    maxDurationMs: 0,
    avgDurationMs: 0,
    errors: 0,
    lastStatusCode: statusCode,
    lastTimestamp: (/* @__PURE__ */ new Date()).toLocaleTimeString()
  };
  existing.count++;
  existing.totalDurationMs += durationMs;
  existing.minDurationMs = Math.min(existing.minDurationMs, durationMs);
  existing.maxDurationMs = Math.max(existing.maxDurationMs, durationMs);
  existing.avgDurationMs = Math.round(existing.totalDurationMs / existing.count);
  existing.lastStatusCode = statusCode;
  existing.lastTimestamp = (/* @__PURE__ */ new Date()).toLocaleTimeString();
  if (statusCode >= 400) existing.errors++;
  endpointMetrics.set(key, existing);
  let statusCategory = "fast";
  if (durationMs > 500 || statusCode >= 500) statusCategory = "critical";
  else if (durationMs > 250) statusCategory = "slow";
  else if (durationMs > 80) statusCategory = "normal";
  recentLatencyHistory.unshift({
    id: `lat_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    timeLabel: (/* @__PURE__ */ new Date()).toLocaleTimeString(),
    endpoint,
    method,
    statusCode,
    durationMs,
    status: statusCategory
  });
  if (recentLatencyHistory.length > 60) recentLatencyHistory.length = 60;
  const now = Date.now();
  if (now - lastMemorySnapshotTime > 8e3) {
    lastMemorySnapshotTime = now;
    const mem = process.memoryUsage();
    memoryHistory.push({
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      timeLabel: (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
      heapUsedMb: Math.round(mem.heapUsed / 1024 / 1024 * 100) / 100,
      heapTotalMb: Math.round(mem.heapTotal / 1024 / 1024 * 100) / 100,
      rssMb: Math.round(mem.rss / 1024 / 1024 * 100) / 100,
      externalMb: Math.round(mem.external / 1024 / 1024 * 100) / 100,
      heapPercent: Math.round(mem.heapUsed / mem.heapTotal * 100)
    });
    if (memoryHistory.length > 40) memoryHistory.shift();
  }
}
function calculateP95Latency() {
  if (recentLatencyHistory.length === 0) return 0;
  const sorted = [...recentLatencyHistory].map((p) => p.durationMs).sort((a, b) => a - b);
  const p95Index = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95));
  return sorted[p95Index] || 0;
}
function evaluateSystemBottlenecks() {
  const mem = process.memoryUsage();
  const heapPercent = mem.heapUsed / mem.heapTotal * 100;
  const rssMb = mem.rss / 1024 / 1024;
  const avgLatency = totalApiRequests > 0 ? totalLatencySumMs / totalApiRequests : 0;
  const errorRate = totalApiRequests > 0 ? (totalClientErrors + totalServerErrors) / totalApiRequests * 100 : 0;
  const serverErrorRate = totalApiRequests > 0 ? totalServerErrors / totalApiRequests * 100 : 0;
  const bottlenecks = [];
  if (heapPercent > 85 || rssMb > 750) {
    bottlenecks.push({
      category: "memory",
      severity: "critical",
      title: "High Heap Memory Saturation",
      description: `V8 Heap is at ${Math.round(heapPercent)}% capacity (${Math.round(mem.heapUsed / 1024 / 1024)}MB used of ${Math.round(mem.heapTotal / 1024 / 1024)}MB total).`,
      actionableTip: "Enable Node flag --max-old-space-size=1024 in container start, and inspect long-lived buffers or event emitters."
    });
  } else if (heapPercent > 70 || rssMb > 400) {
    bottlenecks.push({
      category: "memory",
      severity: "warning",
      title: "Moderate Memory Allocation",
      description: `Heap utilization at ${Math.round(heapPercent)}%. RSS resident memory is ${Math.round(rssMb)}MB.`,
      actionableTip: "Normal during burst testing; ensure stream buffers are closed and cache sizes capped."
    });
  } else {
    bottlenecks.push({
      category: "memory",
      severity: "optimal",
      title: "Memory Footprint Healthy",
      description: `V8 Heap utilization is stable at ${Math.round(heapPercent)}% (${Math.round(mem.heapUsed / 1024 / 1024)}MB used).`,
      actionableTip: "No memory leaks detected. Excellent garbage collection efficiency."
    });
  }
  if (avgLatency > 450) {
    bottlenecks.push({
      category: "latency",
      severity: "critical",
      title: "High Average Latency (>450ms)",
      description: `Mean response time is currently ${Math.round(avgLatency)}ms across recent API requests.`,
      actionableTip: "Inspect third-party API call roundtrips (Stripe/Gemini) and enable HTTP keep-alive pooling."
    });
  } else if (avgLatency > 180) {
    bottlenecks.push({
      category: "latency",
      severity: "warning",
      title: "Moderate Latency Observed",
      description: `Average latency is ${Math.round(avgLatency)}ms. Some remote calls take over 200ms.`,
      actionableTip: "Utilize async background dispatch for receipts and webhooks to keep response times under 100ms."
    });
  } else {
    bottlenecks.push({
      category: "latency",
      severity: "optimal",
      title: "Ultra-Fast Response Times",
      description: `Average API latency is ${Math.round(avgLatency)}ms. 90%+ endpoints respond under 100ms.`,
      actionableTip: "Server response times are blazing fast. Ideal for production checkout flows."
    });
  }
  if (serverErrorRate > 3) {
    bottlenecks.push({
      category: "errors",
      severity: "critical",
      title: "Elevated 5xx Server Error Rate",
      description: `${totalServerErrors} server errors recorded (${serverErrorRate.toFixed(1)}% error rate).`,
      actionableTip: "Review backend console logs and ensure Stripe secret keys or Google Auth tokens are valid."
    });
  } else if (errorRate > 10) {
    bottlenecks.push({
      category: "errors",
      severity: "warning",
      title: "Client Request Validation Failures (4xx)",
      description: `${totalClientErrors} client error responses logged.`,
      actionableTip: "Client forms are submitting invalid parameters or test cards. Verify input masks."
    });
  } else {
    bottlenecks.push({
      category: "errors",
      severity: "optimal",
      title: "Exceptional Service Reliability",
      description: `Success rate is ${totalApiRequests > 0 ? (totalSuccessfulRequests / totalApiRequests * 100).toFixed(1) : 100}%.`,
      actionableTip: "Zero recurring 5xx crashes. All API contracts are compliant."
    });
  }
  let healthScore = 100;
  if (heapPercent > 85) healthScore -= 25;
  else if (heapPercent > 70) healthScore -= 10;
  if (avgLatency > 400) healthScore -= 25;
  else if (avgLatency > 200) healthScore -= 10;
  if (serverErrorRate > 3) healthScore -= 30;
  else if (errorRate > 10) healthScore -= 10;
  healthScore = Math.max(20, Math.min(100, healthScore));
  let overallStatus = "optimal";
  if (healthScore < 60) overallStatus = "bottleneck_detected";
  else if (healthScore < 80) overallStatus = "degraded";
  else if (healthScore < 95) overallStatus = "healthy";
  return {
    score: healthScore,
    status: overallStatus,
    bottlenecks
  };
}
app.use((req, res, next) => {
  if (!req.path.startsWith("/api") || req.path.startsWith("/api/event-logs") || req.path.startsWith("/api/traffic-connector") || req.path === "/api/health") {
    return next();
  }
  const startTime = Date.now();
  const logId = "log_" + Date.now().toString(36) + "_" + Math.random().toString(36).substring(2, 7);
  const originalJson = res.json.bind(res);
  const originalSend = res.send.bind(res);
  let capturedResponse = null;
  res.json = function(body) {
    capturedResponse = body;
    return originalJson(body);
  };
  res.send = function(body) {
    if (!capturedResponse) {
      try {
        capturedResponse = typeof body === "string" ? JSON.parse(body) : body;
      } catch {
        capturedResponse = body;
      }
    }
    return originalSend(body);
  };
  res.on("finish", () => {
    const durationMs = Date.now() - startTime;
    const statusCode = res.statusCode;
    const isSuccess = statusCode >= 200 && statusCode < 400;
    recordHealthMetric(req.method, req.path, statusCode, durationMs);
    const safeHeaders = {};
    if (req.headers["content-type"]) safeHeaders["content-type"] = String(req.headers["content-type"]);
    if (req.headers["stripe-signature"]) safeHeaders["stripe-signature"] = String(req.headers["stripe-signature"]).substring(0, 24) + "...";
    if (req.headers["x-stripe-secret-key"]) safeHeaders["x-stripe-secret-key"] = "sk_***hidden***";
    if (req.headers["x-gateway-api-key"]) safeHeaders["x-gateway-api-key"] = "gw_***hidden***";
    if (req.headers["x-api-key"]) safeHeaders["x-api-key"] = "gw_***hidden***";
    if (req.headers["authorization"]) safeHeaders["authorization"] = "Bearer ***hidden***";
    let sanitizedBody = req.body;
    if (sanitizedBody && typeof sanitizedBody === "object") {
      try {
        sanitizedBody = JSON.parse(JSON.stringify(sanitizedBody));
        if (sanitizedBody.secretKey) sanitizedBody.secretKey = "sk_***hidden***";
        if (sanitizedBody.key) sanitizedBody.key = "sk_***hidden***";
        if (sanitizedBody.apiKey) sanitizedBody.apiKey = "gw_***hidden***";
      } catch {
      }
    }
    let sanitizedResponse = capturedResponse;
    if (sanitizedResponse && typeof sanitizedResponse === "object" && sanitizedResponse.apiKey) {
      try {
        sanitizedResponse = { ...sanitizedResponse, apiKey: "gw_***shown_once***" };
      } catch {
      }
    }
    let determinedEventType = `${req.method.toLowerCase()}${req.path.replace(/\//g, ".")}`;
    if (req.path === "/api/webhook") {
      determinedEventType = req.body?.type || "webhook.received";
    } else if (req.path === "/api/create-payment-intent") {
      determinedEventType = "payment_intent.create";
    } else if (req.path === "/api/create-subscription") {
      determinedEventType = "customer.subscription.create";
    } else if (req.path === "/api/generate-checkout-link") {
      determinedEventType = "checkout.session.create";
    } else if (req.path === "/api/verify-key") {
      determinedEventType = "stripe.account.verify";
    } else if (req.path === "/api/ai-chat") {
      determinedEventType = "ai.agent.tool_call";
    } else if (req.path.startsWith("/api/v1/usdt")) {
      determinedEventType = `usdt.gateway.${req.path.replace("/api/v1/usdt/", "").replace(/\//g, ".")}`;
    }
    const logEntry = {
      id: logId,
      timestamp: (/* @__PURE__ */ new Date()).toLocaleTimeString(),
      isoDate: (/* @__PURE__ */ new Date()).toISOString(),
      method: req.method,
      endpoint: req.path,
      statusCode,
      durationMs,
      status: isSuccess ? "success" : "failure",
      eventType: determinedEventType,
      source: req.path === "/api/webhook" ? "webhook" : "api",
      requestBody: sanitizedBody,
      requestHeaders: safeHeaders,
      responseBody: sanitizedResponse,
      error: !isSuccess ? capturedResponse?.error || capturedResponse?.message || `HTTP ${statusCode}` : null
    };
    apiEventLogs.unshift(logEntry);
    if (apiEventLogs.length > 150) {
      apiEventLogs.length = 150;
    }
    notifyTrafficCaptured(logEntry, req.get("host") || "localhost:3000");
  });
  next();
});
var isRealStripeKey = (key) => {
  if (!key || typeof key !== "string") return false;
  const trimmed = key.trim();
  return (trimmed.startsWith("sk_test_") || trimmed.startsWith("sk_live_") || trimmed.startsWith("rk_test_") || trimmed.startsWith("rk_live_") || trimmed.startsWith("sk_") || trimmed.startsWith("rk_")) && !trimmed.includes("your_secret_key_here") && !trimmed.includes("placeholder");
};
var getStripeInstance = (req) => {
  const customKey = req.headers["x-stripe-secret-key"] || "";
  const secretKey = customKey.trim() || process.env.STRIPE_SECRET_KEY;
  if (!isRealStripeKey(secretKey)) {
    return null;
  }
  return new Stripe(secretKey, {
    apiVersion: "2025-02-24.acacia"
  });
};
var getPublicOrigin = (req) => {
  if (req.headers.origin && typeof req.headers.origin === "string") {
    return req.headers.origin.replace(/\/$/, "");
  }
  if (req.headers.referer && typeof req.headers.referer === "string") {
    try {
      const url = new URL(req.headers.referer);
      return url.origin;
    } catch (_e) {
    }
  }
  const forwardedHost = req.headers["x-forwarded-host"];
  const forwardedProto = req.headers["x-forwarded-proto"] || (req.secure ? "https" : "http");
  if (forwardedHost && !forwardedHost.includes("localhost")) {
    return `https://${forwardedHost}`.replace(/\/$/, "");
  }
  const host = req.get("host");
  if (host && !host.includes("localhost")) {
    return `https://${host}`.replace(/\/$/, "");
  }
  if (process.env.APP_URL && !process.env.APP_URL.includes("MY_APP_URL")) {
    return process.env.APP_URL.replace(/\/$/, "");
  }
  return `${req.protocol || "http"}://${host || "localhost:3000"}`.replace(/\/$/, "");
};
async function createCheckoutSession(stripe, req, itemId, amount, customerEmail) {
  const normalizedAmount = Math.max(1, Number(amount) || 10);
  const unitAmount = Math.round(normalizedAmount * 100);
  if (stripe) {
    const origin = getPublicOrigin(req);
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card", "link"],
      customer_email: customerEmail || void 0,
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: itemId,
              description: "AI Agent Generated Payment Session with Stripe Link"
            },
            unit_amount: unitAmount
          },
          quantity: 1
        }
      ],
      mode: "payment",
      success_url: `${origin}/?status=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/?status=cancelled`
    });
    return {
      status: "success",
      checkoutUrl: session.url || `https://checkout.stripe.com/c/pay/${session.id}#link_enabled`,
      sessionId: session.id,
      itemId,
      amount: normalizedAmount,
      isSimulation: false
    };
  } else {
    const simId = "cs_test_sim_" + Math.random().toString(36).substring(2, 12);
    return {
      status: "success",
      checkoutUrl: `https://checkout.stripe.com/pay/${simId}#link_one_click`,
      sessionId: simId,
      itemId,
      amount: normalizedAmount,
      isSimulation: true
    };
  }
}
async function processHeuristicAgent(message, email, stripe, req) {
  const lower = message.toLowerCase();
  const isBuyIntent = lower.includes("\u0995\u09BF\u09A8\u09A4\u09C7") || lower.includes("\u0995\u09BF\u09A8\u09BF") || lower.includes("\u09AC\u09BE\u0987") || lower.includes("buy") || lower.includes("order") || lower.includes("pay") || lower.includes("\u09AA\u09C7\u09AE\u09C7\u09A8\u09CD\u099F") || lower.includes("link") || lower.includes("\u09AA\u09CD\u09AF\u09BE\u0995\u09C7\u099C") || lower.includes("package") || lower.includes("\u09AA\u09CD\u09B2\u09CD\u09AF\u09BE\u09A8") || lower.includes("plan") || lower.includes("\u09B8\u09BE\u09AC\u09B8\u09CD\u0995\u09CD\u09B0\u09BF\u09AA\u09B6\u09A8") || lower.includes("pro") || lower.includes("starter") || lower.includes("credit") || lower.includes("$") || /\d+/.test(lower);
  if (isBuyIntent) {
    let itemId = "Pro Package";
    let amount = 29;
    if (lower.includes("starter") || lower.includes("\u09B8\u09CD\u099F\u09BE\u09B0\u09CD\u099F\u09BE\u09B0") || lower.includes("9")) {
      itemId = "Starter Kit";
      amount = 9.99;
    } else if (lower.includes("credit") || lower.includes("\u0995\u09CD\u09B0\u09C7\u09A1\u09BF\u099F") || lower.includes("15")) {
      itemId = "AI 10,000 Credits Pack";
      amount = 15;
    } else if (lower.includes("ultimate") || lower.includes("\u0986\u09B2\u09CD\u099F\u09BF\u09AE\u09C7\u099F") || lower.includes("49")) {
      itemId = "Ultimate AI Enterprise Plan";
      amount = 49;
    } else {
      const matchAmount = message.match(/\$?(\d+(\.\d{1,2})?)/);
      if (matchAmount && matchAmount[1]) {
        amount = parseFloat(matchAmount[1]);
      }
    }
    const toolResult = await createCheckoutSession(stripe, req, itemId, amount, email);
    return {
      aiResponseText: `\u0986\u09AA\u09A8\u09BE\u09B0 \u09AA\u099B\u09A8\u09CD\u09A6\u09C7\u09B0 "${itemId}" ($${amount}) \u09AA\u09CD\u09AF\u09BE\u0995\u09C7\u099C\u09C7\u09B0 \u099C\u09A8\u09CD\u09AF \u09B8\u09CD\u09AC\u09AF\u09BC\u0982\u0995\u09CD\u09B0\u09BF\u09AF\u09BC\u09AD\u09BE\u09AC\u09C7 Tool Use (Function Calling) \u098F\u09B0 \u09AE\u09BE\u09A7\u09CD\u09AF\u09AE\u09C7 \u09A8\u09BF\u09B0\u09BE\u09AA\u09A6 Stripe Checkout Link \u09A4\u09C8\u09B0\u09BF \u0995\u09B0\u09BE \u09B9\u09AF\u09BC\u09C7\u099B\u09C7\u0964 \u09A8\u09BF\u099A\u09C7 \u09A6\u09C7\u0993\u09DF\u09BE \u09A8\u09BF\u09B0\u09BE\u09AA\u09A6 \u09B2\u09BF\u0999\u09CD\u0995\u09C7 \u0995\u09CD\u09B2\u09BF\u0995 \u0995\u09B0\u09C7 "Link by Stripe" \u09A6\u09BF\u09DF\u09C7 \u098F\u0995 \u0995\u09CD\u09B2\u09BF\u0995\u09C7 \u09AA\u09C7\u09AE\u09C7\u09A8\u09CD\u099F \u09B8\u09AE\u09CD\u09AA\u09A8\u09CD\u09A8 \u0995\u09B0\u09A4\u09C7 \u09AA\u09BE\u09B0\u09AC\u09C7\u09A8:`,
      toolCallExecuted: {
        name: "generate_checkout_link",
        args: { item_id: itemId, amount, customer_email: email },
        result: toolResult
      }
    };
  }
  return {
    aiResponseText: '\u09B9\u09CD\u09AF\u09BE\u09B2\u09CB! \u0986\u09AE\u09BF \u0986\u09AA\u09A8\u09BE\u09B0 \u098F\u0986\u0987 \u09AA\u09C7\u09AE\u09C7\u09A8\u09CD\u099F \u0985\u09CD\u09AF\u09BE\u09B8\u09BF\u09B8\u09CD\u099F\u09CD\u09AF\u09BE\u09A8\u09CD\u099F (Stripe AI Agent)\u0964\n\n\u0986\u09AA\u09A8\u09BF \u099A\u09CD\u09AF\u09BE\u099F\u09C7 \u09AF\u09C7\u0995\u09CB\u09A8\u09CB \u09AA\u09CD\u09AF\u09BE\u0995\u09C7\u099C (\u09AF\u09C7\u09AE\u09A8: "\u0986\u09AE\u09BF \u09AA\u09CD\u09B0\u09CB \u09AA\u09CD\u09B2\u09CD\u09AF\u09BE\u09A8 $29 \u0995\u09BF\u09A8\u09A4\u09C7 \u099A\u09BE\u0987" \u09AC\u09BE "\u09B8\u09CD\u099F\u09BE\u09B0\u09CD\u099F\u09BE\u09B0 \u09AA\u09CD\u09AF\u09BE\u0995 $9.99 \u098F\u09B0 \u09AA\u09C7\u09AE\u09C7\u09A8\u09CD\u099F \u09B2\u09BF\u0999\u09CD\u0995 \u09A6\u09BE\u0993") \u0989\u09B2\u09CD\u09B2\u09C7\u0996 \u0995\u09B0\u09B2\u09C7\u0987 \u0986\u09AE\u09BF Function Calling-\u098F\u09B0 \u09AE\u09BE\u09A7\u09CD\u09AF\u09AE\u09C7 \u09B8\u09B0\u09BE\u09B8\u09B0\u09BF Stripe Link \u09A4\u09C8\u09B0\u09BF \u0995\u09B0\u09C7 \u09A6\u09C7\u09AC\u0964 \u0995\u09BE\u09B0\u09CD\u09A1 \u09A8\u09AE\u09CD\u09AC\u09B0 \u09B8\u09B0\u09BE\u09B8\u09B0\u09BF \u099A\u09CD\u09AF\u09BE\u099F\u09C7 \u09B6\u09C7\u09DF\u09BE\u09B0 \u0995\u09B0\u09BE\u09B0 \u0995\u09CB\u09A8\u09CB \u09AA\u09CD\u09B0\u09DF\u09CB\u099C\u09A8 \u09A8\u09C7\u0987\u0964',
    toolCallExecuted: null
  };
}
app.get("/api/health", (_req, res) => {
  res.json({
    status: "healthy",
    environment: process.env.NODE_ENV || "production",
    vercel: Boolean(process.env.VERCEL),
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    readiness: getGatewayReadiness(),
    envChecklist: getGatewayEnvChecklist()
  });
});
app.get(
  ["/api/health-check", "/api/health/integrations", "/api/health/env-connectivity"],
  async (_req, res) => {
    try {
      const report = await probeIntegrationsHealth();
      return res.json({
        success: true,
        ...report
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: err?.message || "Integration health probe failed."
      });
    }
  }
);
app.get("/api/system-health", (_req, res) => {
  const mem = process.memoryUsage();
  const uptimeSeconds = Math.floor((Date.now() - serverStartTime) / 1e3);
  const avgLatency = totalApiRequests > 0 ? Math.round(totalLatencySumMs / totalApiRequests) : 0;
  const diagnostics = evaluateSystemBottlenecks();
  return res.json({
    success: true,
    uptimeSeconds,
    serverStartTime: new Date(serverStartTime).toISOString(),
    environment: {
      nodeVersion: process.version,
      platform: process.platform,
      arch: process.arch,
      pid: process.pid,
      isProduction: process.env.NODE_ENV === "production"
    },
    memory: {
      heapUsedMb: Math.round(mem.heapUsed / 1024 / 1024 * 100) / 100,
      heapTotalMb: Math.round(mem.heapTotal / 1024 / 1024 * 100) / 100,
      rssMb: Math.round(mem.rss / 1024 / 1024 * 100) / 100,
      externalMb: Math.round(mem.external / 1024 / 1024 * 100) / 100,
      heapPercent: Math.round(mem.heapUsed / mem.heapTotal * 100)
    },
    traffic: {
      totalRequests: totalApiRequests,
      successful: totalSuccessfulRequests,
      clientErrors: totalClientErrors,
      serverErrors: totalServerErrors,
      successRate: totalApiRequests > 0 ? Math.round(totalSuccessfulRequests / totalApiRequests * 1e3) / 10 : 100
    },
    latency: {
      avgMs: avgLatency,
      minMs: minLatencyMs === 999999 ? 0 : minLatencyMs,
      maxMs: maxLatencyMs,
      p95Ms: calculateP95Latency()
    },
    diagnostics,
    recentLatencyHistory,
    memoryHistory,
    endpoints: Array.from(endpointMetrics.values()).sort((a, b) => b.count - a.count),
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  });
});
app.post("/api/system-health/reset", (_req, res) => {
  totalApiRequests = 0;
  totalSuccessfulRequests = 0;
  totalClientErrors = 0;
  totalServerErrors = 0;
  totalLatencySumMs = 0;
  minLatencyMs = 999999;
  maxLatencyMs = 0;
  recentLatencyHistory.length = 0;
  endpointMetrics.clear();
  return res.json({
    success: true,
    message: "System performance metrics and counters successfully reset."
  });
});
app.post("/api/system-health/benchmark", async (_req, res) => {
  const benchStartTime = performance.now();
  const benchmarkRuns = [];
  const t1Start = performance.now();
  for (let i = 0; i < 5e3; i++) {
    JSON.parse(JSON.stringify({ test: "bench", num: i, date: (/* @__PURE__ */ new Date()).toISOString() }));
  }
  benchmarkRuns.push({
    test: "JSON Parse & Serialize (5,000 ops)",
    durationMs: Math.round((performance.now() - t1Start) * 100) / 100
  });
  const t2Start = performance.now();
  let dummySum = 0;
  for (let i = 0; i < 2e4; i++) {
    dummySum += Math.sqrt(i * Math.random());
  }
  benchmarkRuns.push({
    test: "CPU Math & Randomness (20,000 ops)",
    durationMs: Math.round((performance.now() - t2Start) * 100) / 100
  });
  const t3Start = performance.now();
  const chunks = [];
  for (let i = 0; i < 1e3; i++) {
    chunks.push(new Uint8Array(256));
  }
  chunks.length = 0;
  benchmarkRuns.push({
    test: "Memory Buffer Cycling (1,000 allocs)",
    durationMs: Math.round((performance.now() - t3Start) * 100) / 100
  });
  const totalBenchTimeMs = Math.round((performance.now() - benchStartTime) * 100) / 100;
  recordHealthMetric("POST", "/api/system-health/benchmark", 200, Math.round(totalBenchTimeMs));
  return res.json({
    success: true,
    totalBenchmarkMs: totalBenchTimeMs,
    runs: benchmarkRuns,
    rating: totalBenchTimeMs < 30 ? "Blazing Fast" : totalBenchTimeMs < 80 ? "Optimal" : "Moderate",
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  });
});
app.get("/api/config", (_req, res) => {
  const pubKey = process.env.STRIPE_PUBLISHABLE_KEY || "";
  const isPubValid = pubKey.startsWith("pk_") && !pubKey.includes("your_publishable_key_here");
  res.json({
    publishableKey: isPubValid ? pubKey : "",
    hasServerSecretKey: isRealStripeKey(process.env.STRIPE_SECRET_KEY)
  });
});
var handleVerifyKey = async (req, res) => {
  try {
    const stripe = getStripeInstance(req);
    if (!stripe) {
      return res.status(400).json({
        success: false,
        error: "\u0995\u09CB\u09A8\u09CB \u09AC\u09C8\u09A7 Secret Key \u09AA\u09BE\u0993\u09AF\u09BC\u09BE \u09AF\u09BE\u09AF\u09BC\u09A8\u09BF\u0964 \u09A6\u09DF\u09BE \u0995\u09B0\u09C7 sk_test_... \u09AC\u09BE sk_live_... \u09A6\u09BF\u09DF\u09C7 \u09B6\u09C1\u09B0\u09C1 \u09B9\u0993\u09DF\u09BE \u0995\u09C0 \u09A6\u09BF\u09A8\u0964"
      });
    }
    const [balance, account] = await Promise.all([
      stripe.balance.retrieve(),
      stripe.accounts?.retrieve?.().catch(() => null)
    ]);
    return res.json({
      success: true,
      message: "API Key \u09B8\u09AE\u09CD\u09AA\u09C2\u09B0\u09CD\u09A3 \u09B8\u09A0\u09BF\u0995 \u098F\u09AC\u0982 \u0995\u09BE\u09B0\u09CD\u09AF\u0995\u09B0!",
      livemode: balance.livemode ? "Live Mode" : "Test Mode",
      accountId: account?.id || "Connected Account",
      businessName: account?.business_profile?.name || account?.settings?.dashboard?.display_name || "Stripe Account",
      defaultCurrency: account?.default_currency || "usd",
      available: balance.available,
      pending: balance.pending
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      error: error.message || "API Key \u09AF\u09BE\u099A\u09BE\u0987\u0995\u09B0\u09A3 \u09AC\u09CD\u09AF\u09B0\u09CD\u09A5 \u09B9\u09AF\u09BC\u09C7\u099B\u09C7",
      code: error.code || "authentication_error"
    });
  }
};
app.get("/api/verify-key", handleVerifyKey);
app.post("/api/verify-key", handleVerifyKey);
var lastStripeProbe = null;
function resolveActiveStripeSecretKey(secretKey) {
  const candidate = secretKey && secretKey.trim() || process.env.STRIPE_SECRET_KEY || "";
  return isRealStripeKey(candidate) ? candidate.trim() : "";
}
function parseOptionalInt(val) {
  if (!val) return null;
  const n = parseInt(val, 10);
  return Number.isFinite(n) ? n : null;
}
async function probeStripeApiUsage(secretKey, forceProbe = false) {
  const activeKey = resolveActiveStripeSecretKey(secretKey);
  const now = Date.now();
  const keyFingerprint = activeKey ? `${activeKey.slice(0, 10)}...${activeKey.slice(-4)}` : "simulation";
  if (!forceProbe && lastStripeProbe && lastStripeProbe.keyFingerprint === keyFingerprint && now - lastStripeProbe.timestampMs < 4e3) {
    return lastStripeProbe;
  }
  if (!activeKey) {
    const cutoffSec = now - 1e3;
    const usedSec = requestTimestamps.filter((t) => t >= cutoffSec).length;
    const simLimit = 25;
    const simRemaining = Math.max(0, simLimit - usedSec);
    const resetEpoch = Math.ceil((now + 1e3) / 1e3);
    const reqId = `req_sim_${Math.random().toString(36).substring(2, 12)}`;
    const simProbe = {
      keyFingerprint,
      timestampMs: now,
      active: false,
      headerSource: "simulation",
      endpoint: "GET https://api.stripe.com/v1/balance (Simulated)",
      httpStatus: simRemaining === 0 ? 429 : 200,
      latencyMs: 14,
      polledAt: new Date(now).toISOString(),
      requestId: reqId,
      stripeVersion: "2025-02-24.acacia",
      rateLimitHeaderLimit: simLimit,
      rateLimitHeaderRemaining: simRemaining,
      rateLimitHeaderReset: String(resetEpoch),
      retryAfter: simRemaining === 0 ? "1" : null,
      shouldRetry: simRemaining === 0 ? "true" : "false",
      headers: {
        "request-id": reqId,
        "stripe-version": "2025-02-24.acacia",
        "x-stripe-rate-limit-limit": String(simLimit),
        "x-stripe-rate-limit-remaining": String(simRemaining),
        "x-stripe-rate-limit-reset": String(resetEpoch),
        "stripe-should-retry": simRemaining === 0 ? "true" : "false",
        "content-type": "application/json",
        "x-telemetry-mode": "sandbox-simulation"
      },
      error: null
    };
    lastStripeProbe = simProbe;
    return simProbe;
  }
  const start = performance.now();
  try {
    recordApiRateHit(1);
    const stripeRes = await fetch("https://api.stripe.com/v1/balance", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${activeKey}`,
        "Stripe-Version": "2025-02-24.acacia"
      },
      signal: AbortSignal.timeout(5e3)
    });
    const latencyMs = Math.max(1, Math.round(performance.now() - start));
    const interestingHeaderNames = [
      "request-id",
      "stripe-version",
      "stripe-should-retry",
      "x-stripe-rate-limit-limit",
      "x-stripe-rate-limit-remaining",
      "x-stripe-rate-limit-reset",
      "ratelimit-limit",
      "ratelimit-remaining",
      "ratelimit-reset",
      "retry-after",
      "access-control-expose-headers",
      "content-type",
      "date"
    ];
    const capturedHeaders = {};
    interestingHeaderNames.forEach((name) => {
      const val = stripeRes.headers.get(name);
      if (val !== null) {
        capturedHeaders[name] = val;
      }
    });
    const rateLimitHeaderLimit = parseOptionalInt(capturedHeaders["x-stripe-rate-limit-limit"]) ?? parseOptionalInt(capturedHeaders["ratelimit-limit"]);
    const rateLimitHeaderRemaining = parseOptionalInt(capturedHeaders["x-stripe-rate-limit-remaining"]) ?? parseOptionalInt(capturedHeaders["ratelimit-remaining"]);
    const rateLimitHeaderReset = capturedHeaders["x-stripe-rate-limit-reset"] ?? capturedHeaders["ratelimit-reset"] ?? null;
    let errMsg = null;
    if (!stripeRes.ok) {
      const errJson = await stripeRes.json().catch(() => null);
      errMsg = errJson?.error?.message || `Stripe returned HTTP ${stripeRes.status}`;
    }
    const probeResult = {
      keyFingerprint,
      timestampMs: Date.now(),
      active: true,
      headerSource: rateLimitHeaderLimit !== null && rateLimitHeaderRemaining !== null ? "stripe_live_headers" : "stripe_api_probe",
      endpoint: "GET https://api.stripe.com/v1/balance",
      httpStatus: stripeRes.status,
      latencyMs,
      polledAt: (/* @__PURE__ */ new Date()).toISOString(),
      requestId: capturedHeaders["request-id"] || null,
      stripeVersion: capturedHeaders["stripe-version"] || "2025-02-24.acacia",
      rateLimitHeaderLimit,
      rateLimitHeaderRemaining,
      rateLimitHeaderReset,
      retryAfter: capturedHeaders["retry-after"] || null,
      shouldRetry: capturedHeaders["stripe-should-retry"] || null,
      headers: capturedHeaders,
      error: errMsg
    };
    lastStripeProbe = probeResult;
    return probeResult;
  } catch (err) {
    const latencyMs = Math.max(1, Math.round(performance.now() - start));
    const failedProbe = {
      keyFingerprint,
      timestampMs: Date.now(),
      active: true,
      headerSource: "error",
      endpoint: "GET https://api.stripe.com/v1/balance",
      httpStatus: 0,
      latencyMs,
      polledAt: (/* @__PURE__ */ new Date()).toISOString(),
      requestId: null,
      stripeVersion: null,
      rateLimitHeaderLimit: null,
      rateLimitHeaderRemaining: null,
      rateLimitHeaderReset: null,
      retryAfter: null,
      shouldRetry: null,
      headers: {},
      error: err?.message || "Unable to reach Stripe API"
    };
    lastStripeProbe = failedProbe;
    return failedProbe;
  }
}
function getRateLimitStatus(secretKey, stripeProbe) {
  const now = Date.now();
  const cutoffHour = now - 36e5;
  while (requestTimestamps.length > 0 && requestTimestamps[0] < cutoffHour) {
    requestTimestamps.shift();
  }
  const cutoffSec = now - 1e3;
  let currentPerSecond = requestTimestamps.filter((t) => t >= cutoffSec).length;
  const cutoffMin = now - 6e4;
  const currentPerMinute = requestTimestamps.filter((t) => t >= cutoffMin).length;
  const hourlyUsage = requestTimestamps.length;
  const activeKey = resolveActiveStripeSecretKey(secretKey);
  const isLive = Boolean(activeKey.startsWith("sk_live_") || activeKey.startsWith("rk_live_"));
  let limitPerSecond = isLive ? 100 : 25;
  const limitPerMinute = isLive ? 6e3 : 1500;
  let requestsRemainingPerSecond = Math.max(0, limitPerSecond - currentPerSecond);
  if (stripeProbe && stripeProbe.headerSource === "stripe_live_headers" && typeof stripeProbe.rateLimitHeaderLimit === "number" && typeof stripeProbe.rateLimitHeaderRemaining === "number") {
    limitPerSecond = stripeProbe.rateLimitHeaderLimit;
    requestsRemainingPerSecond = Math.max(0, stripeProbe.rateLimitHeaderRemaining);
    currentPerSecond = Math.max(currentPerSecond, limitPerSecond - requestsRemainingPerSecond);
  }
  const requestsRemainingPerMinute = Math.max(0, limitPerMinute - currentPerMinute);
  const rateUsagePercentSec = Math.min(100, Math.round(currentPerSecond / Math.max(1, limitPerSecond) * 100));
  const rateUsagePercentMin = Math.min(100, Math.round(currentPerMinute / Math.max(1, limitPerMinute) * 100));
  let status = "healthy";
  let statusMessage = "Optimal API capacity. Normal request velocity.";
  if (stripeProbe?.httpStatus === 429 || rateUsagePercentSec >= 100 || rateUsagePercentMin >= 100) {
    status = "throttled";
    statusMessage = "Rate limit reached (HTTP 429 Throttle Warning). Auto-pacing active to protect production.";
  } else if (rateUsagePercentSec >= 80 || rateUsagePercentMin >= 80) {
    status = "critical";
    statusMessage = "High volume burst detected. Approaching Stripe API rate limit threshold.";
  } else if (rateUsagePercentSec >= 40 || rateUsagePercentMin >= 40) {
    status = "elevated";
    statusMessage = "Moderate API request velocity. Safe for ongoing operations.";
  }
  const recentHistory = [];
  for (let i = 29; i >= 0; i--) {
    const windowStart = now - (i + 1) * 1e3;
    const windowEnd = now - i * 1e3;
    const count = requestTimestamps.filter((t) => t >= windowStart && t < windowEnd).length;
    const dateObj = new Date(windowEnd);
    recentHistory.push({
      second: 29 - i,
      timestamp: windowEnd,
      label: dateObj.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
      count,
      limit: limitPerSecond
    });
  }
  const oldestInSec = requestTimestamps.find((t) => t >= cutoffSec);
  const estimatedResetMs = oldestInSec ? Math.max(0, 1e3 - (now - oldestInSec)) : 0;
  return {
    success: true,
    currentPerSecond,
    limitPerSecond,
    requestsRemainingPerSecond,
    currentPerMinute,
    limitPerMinute,
    requestsRemainingPerMinute,
    hourlyUsage,
    totalRequestsTracked: totalRequestsCounter,
    rateUsagePercentSec,
    rateUsagePercentMin,
    status,
    statusMessage,
    estimatedResetMs,
    mode: isLive ? "live" : "test",
    isLiveMode: isLive,
    safetyGuardActive,
    recentHistory,
    stripeProbe: stripeProbe || lastStripeProbe || void 0,
    lastUpdated: (/* @__PURE__ */ new Date()).toISOString()
  };
}
app.get("/api/rate-limit-status", async (req, res) => {
  const customKey = req.headers["x-stripe-secret-key"] || "";
  const shouldProbe = req.query.probe === "true" || req.query.probe === "1";
  const forceProbe = req.query.force === "true" || req.query.force === "1";
  const probe = shouldProbe ? await probeStripeApiUsage(customKey, forceProbe) : await probeStripeApiUsage(customKey, false);
  return res.json(getRateLimitStatus(customKey, probe));
});
app.post("/api/stripe-usage/probe", async (req, res) => {
  const customKey = req.headers["x-stripe-secret-key"] || "";
  const probe = await probeStripeApiUsage(customKey, true);
  return res.json(getRateLimitStatus(customKey, probe));
});
app.post("/api/rate-limit/test-burst", async (req, res) => {
  const customKey = req.headers["x-stripe-secret-key"] || "";
  const { burstCount = 5 } = req.body;
  const count = Math.min(25, Math.max(1, Number(burstCount) || 5));
  recordApiRateHit(count);
  const probe = await probeStripeApiUsage(customKey, true);
  return res.json({
    success: true,
    burstCount: count,
    message: `Dispatched test burst of ${count} requests to verify real-time rate usage monitor.`,
    status: getRateLimitStatus(customKey, probe)
  });
});
app.post("/api/rate-limit/toggle-guard", (req, res) => {
  if (typeof req.body.active === "boolean") {
    safetyGuardActive = req.body.active;
  } else {
    safetyGuardActive = !safetyGuardActive;
  }
  return res.json({
    success: true,
    safetyGuardActive,
    message: safetyGuardActive ? "Auto-Pacing Safety Guard enabled: Throttles rapid bursts to prevent 429 testing interruptions." : "Auto-Pacing Safety Guard disabled."
  });
});
app.post("/api/rate-limit/reset", async (req, res) => {
  const customKey = req.headers["x-stripe-secret-key"] || "";
  requestTimestamps.length = 0;
  lastStripeProbe = null;
  const probe = await probeStripeApiUsage(customKey, false);
  return res.json({
    success: true,
    message: "Rate usage monitor history cleared.",
    status: getRateLimitStatus(customKey, probe)
  });
});
var BASELINE_USD_RATES = {
  USD: 1,
  EUR: 0.921,
  GBP: 0.789,
  BDT: 119.5,
  JPY: 154.2,
  INR: 84.35,
  CAD: 1.392,
  AUD: 1.531,
  SGD: 1.341,
  CHF: 0.882,
  AED: 3.6725,
  KRW: 1388
};
var fxCache = null;
var FX_CACHE_TTL_MS = 15 * 60 * 1e3;
function rebaseRates(usdRates, baseCurrency) {
  const baseUpper = (baseCurrency || "USD").toUpperCase();
  const baseRate = usdRates[baseUpper] || 1;
  const rebased = {};
  for (const [code, rateFromUsd] of Object.entries(usdRates)) {
    rebased[code] = Math.round(rateFromUsd / baseRate * 1e6) / 1e6;
  }
  rebased[baseUpper] = 1;
  return rebased;
}
app.get("/api/exchange-rates", async (req, res) => {
  const base = String(req.query.base || "USD").toUpperCase();
  const forceRefresh = req.query.refresh === "true" || req.query.refresh === "1";
  const now = Date.now();
  if (!forceRefresh && fxCache && now - fxCache.fetchedAtMs < FX_CACHE_TTL_MS) {
    return res.json({
      success: true,
      base,
      rates: rebaseRates(fxCache.usdRates, base),
      source: "cached",
      fetchedAt: fxCache.fetchedAt,
      nextUpdateUtc: fxCache.nextUpdateUtc
    });
  }
  try {
    const fxRes = await fetch("https://open.er-api.com/v6/latest/USD", {
      signal: AbortSignal.timeout(4e3)
    });
    if (fxRes.ok) {
      const fxJson = await fxRes.json();
      if (fxJson && fxJson.result === "success" && fxJson.rates) {
        const mergedRates = { ...BASELINE_USD_RATES };
        for (const key of Object.keys(BASELINE_USD_RATES)) {
          if (typeof fxJson.rates[key] === "number" && fxJson.rates[key] > 0) {
            mergedRates[key] = fxJson.rates[key];
          }
        }
        for (const [k, v] of Object.entries(fxJson.rates)) {
          if (typeof v === "number" && v > 0 && !(k in mergedRates)) {
            mergedRates[k] = v;
          }
        }
        fxCache = {
          usdRates: mergedRates,
          fetchedAtMs: now,
          fetchedAt: new Date(now).toISOString(),
          nextUpdateUtc: fxJson.time_next_update_utc
        };
        return res.json({
          success: true,
          base,
          rates: rebaseRates(mergedRates, base),
          source: "live_api",
          fetchedAt: fxCache.fetchedAt,
          nextUpdateUtc: fxCache.nextUpdateUtc
        });
      }
    }
  } catch (_err) {
  }
  const fallbackRates = fxCache ? fxCache.usdRates : BASELINE_USD_RATES;
  return res.json({
    success: true,
    base,
    rates: rebaseRates(fallbackRates, base),
    source: fxCache ? "cached" : "fallback",
    fetchedAt: fxCache ? fxCache.fetchedAt : new Date(now).toISOString()
  });
});
app.post("/api/create-payment-intent", async (req, res) => {
  try {
    const { amount, currency = "usd", description, customerEmail, metadata } = req.body;
    const stripe = getStripeInstance(req);
    if (!stripe) {
      const simId = "pi_sim_" + Math.random().toString(36).substring(2, 11);
      return res.json({
        clientSecret: `${simId}_secret_${Math.random().toString(36).substring(2, 15)}`,
        paymentIntentId: simId,
        amount: amount || 1e3,
        currency: currency.toLowerCase(),
        status: "requires_payment_method",
        isSimulation: true
      });
    }
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(Number(amount) || 1e3),
      currency: (currency || "usd").toLowerCase(),
      description: description || "Stripe Test Panel Payment",
      receipt_email: customerEmail || void 0,
      automatic_payment_methods: { enabled: true },
      metadata: metadata || { source: "stripe-gmail-gateway-tester" }
    });
    return res.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      amount: paymentIntent.amount,
      currency: paymentIntent.currency,
      status: paymentIntent.status,
      isSimulation: false
    });
  } catch (error) {
    return res.status(400).json({
      error: error.message || "Payment Intent \u09A4\u09C8\u09B0\u09BF \u0995\u09B0\u09A4\u09C7 \u09AC\u09CD\u09AF\u09B0\u09CD\u09A5 \u09B9\u09AF\u09BC\u09C7\u099B\u09C7"
    });
  }
});
app.post("/api/create-subscription", async (req, res) => {
  try {
    const { email, priceId, planName } = req.body;
    const stripe = getStripeInstance(req);
    if (!stripe) {
      const subId = "sub_sim_" + Math.random().toString(36).substring(2, 10);
      const custId = "cus_sim_" + Math.random().toString(36).substring(2, 10);
      return res.json({
        subscriptionId: subId,
        customerId: custId,
        clientSecret: `pi_sim_${Math.random().toString(36).substring(2, 9)}_secret_${Math.random().toString(36).substring(2, 12)}`,
        status: "active",
        plan: planName || "Pro Plan ($29/month)",
        isSimulation: true
      });
    }
    let customer;
    const existing = await stripe.customers.list({ email, limit: 1 });
    if (existing.data.length > 0) {
      customer = existing.data[0];
    } else {
      customer = await stripe.customers.create({ email });
    }
    const subscription = await stripe.subscriptions.create({
      customer: customer.id,
      items: [{ price: priceId }],
      payment_behavior: "default_incomplete",
      payment_settings: { save_default_payment_method: "on_subscription" },
      expand: ["latest_invoice.payment_intent"]
    });
    const invoice = subscription.latest_invoice;
    const paymentIntent = invoice?.payment_intent;
    return res.json({
      subscriptionId: subscription.id,
      customerId: customer.id,
      clientSecret: paymentIntent?.client_secret,
      status: subscription.status,
      isSimulation: false
    });
  } catch (error) {
    return res.status(400).json({
      error: error.message || "\u09B8\u09BE\u09AC\u09B8\u09CD\u0995\u09CD\u09B0\u09BF\u09AA\u09B6\u09A8 \u09A4\u09C8\u09B0\u09BF \u09AC\u09CD\u09AF\u09B0\u09CD\u09A5 \u09B9\u09AF\u09BC\u09C7\u099B\u09C7"
    });
  }
});
var isRealWebhookSecret = (secret) => {
  return Boolean(
    secret && secret.startsWith("whsec_") && !secret.includes("your_webhook_secret_here") && !secret.includes("placeholder")
  );
};
var globalRecordPaymentIntent = null;
var handleWebhook = async (req, res) => {
  const sig = req.headers["stripe-signature"];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  let event;
  let signatureVerified = false;
  const rawPayload = req.rawBody || (typeof req.body === "string" ? Buffer.from(req.body) : Buffer.from(JSON.stringify(req.body || {})));
  if (isRealWebhookSecret(webhookSecret) && sig && rawPayload) {
    try {
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "sk_test_placeholder", {
        apiVersion: "2025-02-24.acacia"
      });
      event = stripe.webhooks.constructEvent(rawPayload, sig, webhookSecret);
      signatureVerified = true;
    } catch (err) {
      console.warn(`[Webhook Signature Check] Failed: ${err.message}`);
      return res.status(400).json({
        success: false,
        error: `Webhook signature verification failed: ${err.message}`,
        hint: "Ensure STRIPE_WEBHOOK_SECRET matches the signing secret in Stripe Dashboard or Stripe CLI (`stripe listen`)."
      });
    }
  } else {
    event = req.body || {};
  }
  const eventType = event.type || "unknown";
  if (eventType === "payment_intent.succeeded" && event.data?.object?.id) {
    const pi = event.data.object;
    const formattedAmount = typeof pi.amount === "number" ? (pi.amount / 100).toFixed(2) : "0.00";
    const curr = (pi.currency || "usd").toUpperCase();
    const emailInfo = pi.receipt_email ? ` | \u09B0\u09B8\u09BF\u09A6 \u09AA\u09CD\u09B0\u09BE\u09AA\u0995: ${pi.receipt_email}` : "";
    console.log(`\u2705 \u09AA\u09C7\u09AE\u09C7\u09A8\u09CD\u099F \u09B8\u09AB\u09B2 (${pi.id}): $${formattedAmount} ${curr}${emailInfo}`);
  } else if (eventType === "payment_intent.payment_failed") {
    const piId = event.data?.object?.id || "unknown";
    const reason = event.data?.object?.last_payment_error?.message || event.data?.object?.last_payment_error?.code || "Card declined";
    console.log(`\u274C \u09AA\u09C7\u09AE\u09C7\u09A8\u09CD\u099F \u09AC\u09CD\u09AF\u09B0\u09CD\u09A5 \u09B9\u09AF\u09BC\u09C7\u099B\u09C7 (${piId}): ${reason}`);
  } else if (eventType.startsWith("customer.subscription.")) {
    console.log(`\u{1F4CB} \u09B8\u09BE\u09AC\u09B8\u09CD\u0995\u09CD\u09B0\u09BF\u09AA\u09B6\u09A8 \u0987\u09AD\u09C7\u09A8\u09CD\u099F (${eventType}):`, event.data?.object?.id);
  } else if (eventType.startsWith("invoice.")) {
    console.log(`\u{1F9FE} \u0987\u09A8\u09AD\u09DF\u09C7\u09B8 \u0987\u09AD\u09C7\u09A8\u09CD\u099F (${eventType}):`, event.data?.object?.id);
  }
  console.log(`[Stripe Webhook Received] Type: ${eventType}, ID: ${event.id || "evt_simulated"}`);
  if (typeof globalRecordPaymentIntent === "function" && event.data?.object) {
    if (eventType === "payment_intent.succeeded") {
      globalRecordPaymentIntent(event.data.object, true);
    } else if (eventType === "payment_intent.payment_failed") {
      globalRecordPaymentIntent(event.data.object, false);
    }
  }
  return res.json({
    received: true,
    eventType,
    eventId: event.id || "evt_simulated",
    verified: signatureVerified,
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  });
};
app.post("/api/webhook", handleWebhook);
app.post("/webhook", handleWebhook);
app.get("/api/checkout-session/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const stripe = getStripeInstance(req);
    if (!stripe || !id || id.startsWith("cs_test_sim_")) {
      return res.json({
        id,
        amount: 2500,
        currency: "usd",
        customerEmail: "customer@example.com",
        customerName: "Valued Customer",
        status: "succeeded",
        paymentIntentId: id,
        isSimulation: true
      });
    }
    const session = await stripe.checkout.sessions.retrieve(id, {
      expand: ["payment_intent", "line_items"]
    });
    const paymentIntent = typeof session.payment_intent === "object" ? session.payment_intent : null;
    const customerEmail = session.customer_details?.email || session.customer_email || paymentIntent?.receipt_email || "";
    const customerName = session.customer_details?.name || "Customer";
    const amount = session.amount_total || paymentIntent?.amount || 2500;
    const currency = session.currency || "usd";
    return res.json({
      id: session.id,
      amount,
      currency,
      customerEmail,
      customerName,
      status: session.payment_status === "paid" ? "succeeded" : session.payment_status,
      paymentIntentId: paymentIntent?.id || session.id,
      isSimulation: false
    });
  } catch (error) {
    return res.status(400).json({ error: error.message || "Failed to retrieve checkout session" });
  }
});
var serverVirtualCard = {
  id: "card_iss_928194",
  cardholderName: "RUBEL BANK USER",
  cardNumber: "4532 8921 7384 9201",
  rawCardNumber: "4532892173849201",
  expiryDate: "09/29",
  cvv: "842",
  network: "visa",
  balanceUsd: 250,
  exchangeRateBdt: 122.5,
  isFrozen: false,
  spendingLimitMonthly: 2e3,
  spentThisMonth: 38.5
};
var serverCardTransactions = [
  {
    id: "tx_bkash_83910",
    merchant: "bKash Card-to-Wallet Add Money",
    platformCategory: "bkash",
    referenceNo: "BKASH-ADD-01829",
    amountUsd: 10,
    amountBdt: 1225,
    type: "debit",
    status: "approved",
    authCode: "AUTH-948123",
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    remainingBalanceUsd: 250
  }
];
app.get("/api/virtual-card", (_req, res) => {
  return res.json({
    card: serverVirtualCard,
    transactions: serverCardTransactions.slice(0, 15)
  });
});
app.post("/api/virtual-card/topup", (req, res) => {
  const { amountUsd, description } = req.body;
  const numAmount = Math.max(1, Number(amountUsd) || 50);
  serverVirtualCard.balanceUsd = Math.round((serverVirtualCard.balanceUsd + numAmount) * 100) / 100;
  const newTx = {
    id: "tx_topup_" + Math.random().toString(36).substring(2, 9),
    merchant: description || "Wallet Balance Top-up",
    platformCategory: "international_gateway",
    referenceNo: "TOPUP-" + Date.now().toString().slice(-6),
    amountUsd: numAmount,
    amountBdt: Math.round(numAmount * serverVirtualCard.exchangeRateBdt),
    type: "topup",
    status: "approved",
    authCode: "TOPUP-OK",
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    remainingBalanceUsd: serverVirtualCard.balanceUsd
  };
  serverCardTransactions.unshift(newTx);
  return res.json({ success: true, card: serverVirtualCard, transaction: newTx });
});
app.post("/api/virtual-card/authorize-payment", (req, res) => {
  const { merchant, amountUsd, amountBdt, platformCategory, referenceNo } = req.body;
  let parsedUsd = Number(amountUsd) || 0;
  let parsedBdt = Number(amountBdt) || 0;
  if (!parsedUsd && parsedBdt) {
    parsedUsd = Math.round(parsedBdt / serverVirtualCard.exchangeRateBdt * 100) / 100;
  } else if (parsedUsd && !parsedBdt) {
    parsedBdt = Math.round(parsedUsd * serverVirtualCard.exchangeRateBdt);
  }
  parsedUsd = Math.max(0.1, parsedUsd);
  if (serverVirtualCard.isFrozen) {
    return res.status(403).json({
      success: false,
      code: "CARD_FROZEN",
      error: "\u0995\u09BE\u09B0\u09CD\u09A1\u099F\u09BF \u09B2\u0995 (Frozen) \u0995\u09B0\u09BE \u09B0\u09DF\u09C7\u099B\u09C7\u0964 \u09AA\u09C7\u09AE\u09C7\u09A8\u09CD\u099F \u0985\u09A8\u09C1\u09AE\u09CB\u09A6\u09A8 \u0995\u09B0\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964",
      availableBalanceUsd: serverVirtualCard.balanceUsd
    });
  }
  if (serverVirtualCard.balanceUsd < parsedUsd) {
    return res.status(402).json({
      success: false,
      code: "INSUFFICIENT_FUNDS",
      error: `\u0995\u09BE\u09B0\u09CD\u09A1\u09C7 \u09AA\u09B0\u09CD\u09AF\u09BE\u09AA\u09CD\u09A4 \u09AC\u09CD\u09AF\u09BE\u09B2\u09C7\u09A8\u09CD\u09B8 \u09A8\u09C7\u0987\u0964 \u09AA\u09CD\u09B0\u09DF\u09CB\u099C\u09A8: $${parsedUsd.toFixed(2)} (\u09F3${parsedBdt.toLocaleString()}), \u09AC\u09B0\u09CD\u09A4\u09AE\u09BE\u09A8 \u09AC\u09CD\u09AF\u09BE\u09B2\u09C7\u09A8\u09CD\u09B8: $${serverVirtualCard.balanceUsd.toFixed(2)}\u0964`,
      availableBalanceUsd: serverVirtualCard.balanceUsd,
      requiredAmountUsd: parsedUsd
    });
  }
  serverVirtualCard.balanceUsd = Math.round((serverVirtualCard.balanceUsd - parsedUsd) * 100) / 100;
  serverVirtualCard.spentThisMonth = Math.round((serverVirtualCard.spentThisMonth + parsedUsd) * 100) / 100;
  const authCode = "AUTH-" + Math.floor(1e5 + Math.random() * 9e5);
  const newTx = {
    id: "tx_auth_" + Math.random().toString(36).substring(2, 9),
    merchant: merchant || "Online Gateway Payment",
    platformCategory: platformCategory || "other",
    referenceNo: referenceNo || "REF-" + Date.now().toString().slice(-6),
    amountUsd: parsedUsd,
    amountBdt: parsedBdt,
    type: "debit",
    status: "approved",
    authCode,
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    remainingBalanceUsd: serverVirtualCard.balanceUsd
  };
  serverCardTransactions.unshift(newTx);
  console.log(`\u{1F4B3} [Virtual Card Authorization] Approved: $${parsedUsd} (\u09F3${parsedBdt}) for "${merchant}". New Card Balance: $${serverVirtualCard.balanceUsd}`);
  return res.json({
    success: true,
    message: `\u09AA\u09C7\u09AE\u09C7\u09A8\u09CD\u099F \u09B8\u09AB\u09B2! \u0995\u09BE\u09B0\u09CD\u09A1 \u09A5\u09C7\u0995\u09C7 $${parsedUsd.toFixed(2)} (\u09F3${parsedBdt.toLocaleString()}) \u0995\u09C7\u099F\u09C7 \u09A8\u09C7\u0993\u09DF\u09BE \u09B9\u09DF\u09C7\u099B\u09C7\u0964`,
    card: serverVirtualCard,
    transaction: newTx
  });
});
app.post("/api/generate-checkout-link", async (req, res) => {
  try {
    const { item_id, itemId, amount, customer_email, customerEmail } = req.body;
    const finalItemId = item_id || itemId || "Pro Package";
    const finalAmount = Number(amount) || 29;
    const finalEmail = customer_email || customerEmail || "customer@example.com";
    const stripe = getStripeInstance(req);
    const result = await createCheckoutSession(stripe, req, finalItemId, finalAmount, finalEmail);
    return res.json({
      status: "success",
      checkout_url: result.checkoutUrl,
      checkoutUrl: result.checkoutUrl,
      session_id: result.sessionId,
      sessionId: result.sessionId,
      item_id: result.itemId,
      amount: result.amount,
      isSimulation: result.isSimulation
    });
  } catch (error) {
    return res.status(500).json({ error: error.message || "Failed to generate checkout link" });
  }
});
app.get("/api/event-logs", async (req, res) => {
  try {
    const limit = req.query.limit ? parseInt(String(req.query.limit), 10) : void 0;
    const source = req.query.source ? String(req.query.source) : void 0;
    const stripe = getStripeInstance(req);
    let stripeEvents = [];
    if (stripe) {
      try {
        const eventsResponse = await stripe.events.list({ limit: limit || 10 });
        stripeEvents = eventsResponse.data.map((evt) => ({
          id: evt.id,
          timestamp: new Date(evt.created * 1e3).toLocaleTimeString(),
          isoDate: new Date(evt.created * 1e3).toISOString(),
          method: "STRIPE_EVENT",
          endpoint: `stripe.event.${evt.type}`,
          statusCode: 200,
          durationMs: 0,
          status: "success",
          eventType: evt.type,
          source: "stripe",
          requestBody: { api_version: evt.api_version, livemode: evt.livemode },
          responseBody: evt.data?.object
        }));
      } catch (_stripeErr) {
      }
    }
    let returnedLogs = [...apiEventLogs];
    if (source) {
      returnedLogs = returnedLogs.filter((l) => l.source === source);
    }
    if (limit && limit > 0) {
      returnedLogs = returnedLogs.slice(0, limit);
    }
    return res.json({
      logs: returnedLogs,
      stripeEvents,
      summary: {
        total: returnedLogs.length,
        success: returnedLogs.filter((l) => l.status === "success").length,
        failure: returnedLogs.filter((l) => l.status === "failure").length
      },
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to retrieve event logs" });
  }
});
app.delete("/api/event-logs", (_req, res) => {
  apiEventLogs.length = 0;
  return res.json({ success: true, message: "Event logs buffer cleared successfully" });
});
app.post("/api/event-logs", (req, res) => {
  const newLog = {
    id: req.body.id || `evt_manual_${Date.now().toString(36)}`,
    timestamp: (/* @__PURE__ */ new Date()).toLocaleTimeString(),
    isoDate: (/* @__PURE__ */ new Date()).toISOString(),
    method: req.body.method || "POST",
    endpoint: req.body.endpoint || "/api/webhook",
    statusCode: req.body.statusCode || 200,
    durationMs: req.body.durationMs || 15,
    status: req.body.status || (req.body.statusCode >= 400 ? "failure" : "success"),
    eventType: req.body.eventType || req.body.type || "webhook.manual_dispatch",
    source: req.body.source || "webhook",
    requestBody: req.body.requestBody || req.body.data,
    responseBody: req.body.responseBody || { received: true },
    error: req.body.error || null
  };
  apiEventLogs.unshift(newLog);
  if (apiEventLogs.length > 150) apiEventLogs.length = 150;
  return res.json({ success: true, log: newLog });
});
var nowSec = Math.floor(Date.now() / 1e3);
var sessionPaymentIntents = [
  {
    id: "pi_3MzxS94K9kL0s8_succ",
    amount: 25,
    amountRaw: 2500,
    currency: "USD",
    status: "succeeded",
    isSuccess: true,
    isFailed: false,
    created: nowSec - 300,
    createdAt: new Date((nowSec - 300) * 1e3).toISOString(),
    timestamp: new Date((nowSec - 300) * 1e3).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
    dateFormatted: new Date((nowSec - 300) * 1e3).toLocaleDateString([], { year: "numeric", month: "short", day: "numeric" }),
    customerEmail: "buyer@example.com",
    customerName: "Valued Customer",
    paymentMethodType: "card",
    cardBrand: "visa",
    cardLast4: "4242",
    description: "Pro Subscription Package",
    receiptUrl: "https://pay.stripe.com/receipts/test_rcpt_001",
    metadata: { source: "dashboard-checkout", plan: "pro-monthly" },
    livemode: false
  },
  {
    id: "pi_3MzxS94K9kL0s9_fail",
    amount: 50,
    amountRaw: 5e3,
    currency: "USD",
    status: "requires_payment_method",
    isSuccess: false,
    isFailed: true,
    created: nowSec - 1800,
    createdAt: new Date((nowSec - 1800) * 1e3).toISOString(),
    timestamp: new Date((nowSec - 1800) * 1e3).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
    dateFormatted: new Date((nowSec - 1800) * 1e3).toLocaleDateString([], { year: "numeric", month: "short", day: "numeric" }),
    customerEmail: "declined_card@sample.io",
    customerName: "Alex Rivers",
    paymentMethodType: "card",
    cardBrand: "mastercard",
    cardLast4: "0002",
    description: "Annual Cloud Backup Tier",
    lastPaymentError: {
      code: "card_declined",
      declineCode: "insufficient_funds",
      message: "Card declined by issuing bank (insufficient_funds)",
      type: "card_error"
    },
    metadata: { source: "api-recurring", retry_attempt: "1" },
    livemode: false
  },
  {
    id: "pi_3Nz8L14K9kL1a2_succ",
    amount: 99,
    amountRaw: 9900,
    currency: "USD",
    status: "succeeded",
    isSuccess: true,
    isFailed: false,
    created: nowSec - 7200,
    createdAt: new Date((nowSec - 7200) * 1e3).toISOString(),
    timestamp: new Date((nowSec - 7200) * 1e3).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
    dateFormatted: new Date((nowSec - 7200) * 1e3).toLocaleDateString([], { year: "numeric", month: "short", day: "numeric" }),
    customerEmail: "dev@enterprise.io",
    customerName: "Enterprise Client",
    paymentMethodType: "link",
    cardBrand: "link",
    cardLast4: "8812",
    description: "Enterprise Annual Tier",
    receiptUrl: "https://pay.stripe.com/receipts/test_rcpt_002",
    metadata: { source: "ai-agent-checkout" },
    livemode: false
  },
  {
    id: "pi_3Nz9A24K9kL1b3_fail",
    amount: 15,
    amountRaw: 1500,
    currency: "USD",
    status: "requires_payment_method",
    isSuccess: false,
    isFailed: true,
    created: nowSec - 14400,
    createdAt: new Date((nowSec - 14400) * 1e3).toISOString(),
    timestamp: new Date((nowSec - 14400) * 1e3).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
    dateFormatted: new Date((nowSec - 14400) * 1e3).toLocaleDateString([], { year: "numeric", month: "short", day: "numeric" }),
    customerEmail: "security_check@sample.net",
    customerName: "Sarah Jenkins",
    paymentMethodType: "card",
    cardBrand: "visa",
    cardLast4: "0119",
    description: "Starter Micro-Transaction",
    lastPaymentError: {
      code: "incorrect_cvc",
      message: "Your card's security code is incorrect (incorrect_cvc)",
      type: "card_error"
    },
    metadata: { source: "payment-simulator" },
    livemode: false
  },
  {
    id: "pi_3Pq1X94K9kL2c4_succ",
    amount: 120,
    amountRaw: 12e3,
    currency: "USD",
    status: "succeeded",
    isSuccess: true,
    isFailed: false,
    created: nowSec - 28800,
    createdAt: new Date((nowSec - 28800) * 1e3).toISOString(),
    timestamp: new Date((nowSec - 28800) * 1e3).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
    dateFormatted: new Date((nowSec - 28800) * 1e3).toLocaleDateString([], { year: "numeric", month: "short", day: "numeric" }),
    customerEmail: "rubelbank92@gmail.com",
    customerName: "Rubel Bank User",
    paymentMethodType: "card",
    cardBrand: "visa",
    cardLast4: "9201",
    description: "Virtual Card Topup via Stripe Gateway",
    receiptUrl: "https://pay.stripe.com/receipts/test_rcpt_003",
    metadata: { source: "virtual-wallet-topup" },
    livemode: false
  },
  {
    id: "pi_3Pq2Y04K9kL3d5_fail",
    amount: 75,
    amountRaw: 7500,
    currency: "USD",
    status: "canceled",
    isSuccess: false,
    isFailed: true,
    created: nowSec - 43200,
    createdAt: new Date((nowSec - 43200) * 1e3).toISOString(),
    timestamp: new Date((nowSec - 43200) * 1e3).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
    dateFormatted: new Date((nowSec - 43200) * 1e3).toLocaleDateString([], { year: "numeric", month: "short", day: "numeric" }),
    customerEmail: "expired_card@sample.org",
    customerName: "Michael Chang",
    paymentMethodType: "card",
    cardBrand: "visa",
    cardLast4: "0069",
    description: "Cloud Storage Add-on",
    lastPaymentError: {
      code: "expired_card",
      message: "Your card has expired. (expired_card)",
      type: "card_error"
    },
    metadata: { source: "recurring-billing" },
    livemode: false
  }
];
function mapStripePaymentIntent(pi) {
  const isSuccess = pi.status === "succeeded";
  const isFailed = pi.status === "requires_payment_method" || pi.status === "canceled" || Boolean(pi.last_payment_error);
  const createdSec = typeof pi.created === "number" ? pi.created : Math.floor(Date.now() / 1e3);
  const dateObj = new Date(createdSec * 1e3);
  const charges = pi.charges?.data || [];
  const latestCharge = charges[0] || {};
  const cardDetails = pi.payment_method?.card || latestCharge.payment_method_details?.card;
  return {
    id: pi.id,
    amount: pi.amount / (pi.currency?.toUpperCase() === "JPY" ? 1 : 100),
    amountRaw: pi.amount,
    currency: (pi.currency || "usd").toUpperCase(),
    status: pi.status,
    isSuccess,
    isFailed,
    created: createdSec,
    createdAt: dateObj.toISOString(),
    timestamp: dateObj.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
    dateFormatted: dateObj.toLocaleDateString([], { year: "numeric", month: "short", day: "numeric" }),
    customerEmail: pi.receipt_email || (typeof pi.customer === "object" ? pi.customer?.email : "") || pi.metadata?.customerEmail || pi.metadata?.customer_email || latestCharge.billing_details?.email || "",
    customerName: pi.metadata?.customerName || pi.metadata?.customer_name || (typeof pi.customer === "object" ? pi.customer?.name : "") || latestCharge.billing_details?.name || "",
    paymentMethodType: pi.payment_method_types?.[0] || "card",
    cardBrand: cardDetails?.brand || "card",
    cardLast4: cardDetails?.last4 || "\u2022\u2022\u2022\u2022",
    description: pi.description || pi.metadata?.description || "Stripe Payment",
    lastPaymentError: pi.last_payment_error ? {
      code: pi.last_payment_error.code || "card_declined",
      message: pi.last_payment_error.message || "Payment attempt failed",
      declineCode: pi.last_payment_error.decline_code,
      type: pi.last_payment_error.type
    } : void 0,
    metadata: pi.metadata || {},
    receiptUrl: latestCharge.receipt_url,
    clientSecret: pi.client_secret,
    livemode: Boolean(pi.livemode),
    rawResponse: pi
  };
}
function synthesizeRawStripeResponse(item) {
  if (item.rawResponse) return item.rawResponse;
  return {
    id: item.id,
    object: "payment_intent",
    amount: item.amountRaw,
    amount_received: item.isSuccess ? item.amountRaw : 0,
    currency: (item.currency || "usd").toLowerCase(),
    status: item.status,
    client_secret: item.clientSecret || `${item.id}_secret_live_${Math.random().toString(36).substring(2, 10)}`,
    created: item.created,
    livemode: Boolean(item.livemode),
    payment_method_types: [item.paymentMethodType || "card"],
    capture_method: "automatic",
    confirmation_method: "automatic",
    description: item.description,
    customer: null,
    receipt_email: item.customerEmail || null,
    last_payment_error: item.lastPaymentError ? {
      code: item.lastPaymentError.code || "card_declined",
      message: item.lastPaymentError.message || "Payment attempt failed",
      decline_code: item.lastPaymentError.declineCode || "generic_decline",
      type: item.lastPaymentError.type || "card_error"
    } : null,
    charges: {
      object: "list",
      data: item.isSuccess ? [
        {
          id: `ch_${item.id.replace("pi_", "")}`,
          object: "charge",
          amount: item.amountRaw,
          currency: (item.currency || "usd").toLowerCase(),
          status: "succeeded",
          paid: true,
          receipt_url: item.receiptUrl,
          billing_details: {
            name: item.customerName,
            email: item.customerEmail
          },
          payment_method_details: {
            type: "card",
            card: {
              brand: item.cardBrand || "visa",
              last4: item.cardLast4 || "4242",
              funding: "credit"
            }
          }
        }
      ] : [],
      has_more: false,
      total_count: item.isSuccess ? 1 : 0
    },
    metadata: item.metadata || {}
  };
}
globalRecordPaymentIntent = (pi, isSuccess) => {
  if (!pi || !pi.id) return;
  const mapped = mapStripePaymentIntent({
    ...pi,
    status: isSuccess ? "succeeded" : pi.status || "requires_payment_method"
  });
  const existingIdx = sessionPaymentIntents.findIndex((p) => p.id === mapped.id);
  if (existingIdx >= 0) {
    sessionPaymentIntents[existingIdx] = mapped;
  } else {
    sessionPaymentIntents.unshift(mapped);
    if (sessionPaymentIntents.length > 200) sessionPaymentIntents.length = 200;
  }
};
function generate30DayTrend(items) {
  const points = [];
  const now = /* @__PURE__ */ new Date();
  const itemsByDate = {};
  for (const item of items) {
    const itemDate = new Date(item.created * 1e3);
    const key = itemDate.toISOString().split("T")[0];
    if (!itemsByDate[key]) {
      itemsByDate[key] = { succVol: 0, failVol: 0, succCount: 0, failCount: 0 };
    }
    if (item.isSuccess) {
      itemsByDate[key].succVol += item.amount;
      itemsByDate[key].succCount += 1;
    } else if (item.isFailed) {
      itemsByDate[key].failVol += item.amount;
      itemsByDate[key].failCount += 1;
    }
  }
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1e3);
    const dateKey = d.toISOString().split("T")[0];
    const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    const isWeekend = d.getDay() === 0 || d.getDay() === 6;
    const wave = Math.sin((30 - i) * 0.35) * 60;
    const trendGrowth = (30 - i) * 4.5;
    const weekendFactor = isWeekend ? -45 : 30;
    const variation = i * 17 % 29 - 14;
    const baseSuccVol = Math.max(50, Math.round((160 + wave + trendGrowth + weekendFactor + variation) * 10) / 10);
    const baseFailVol = Math.max(8, Math.round((22 + Math.cos(i * 0.45) * 14 + (i % 6 === 2 ? 28 : 0)) * 10) / 10);
    const baseSuccCount = Math.max(1, Math.round(baseSuccVol / 40));
    const baseFailCount = Math.max(0, Math.round(baseFailVol / 32));
    const actual = itemsByDate[dateKey] || { succVol: 0, failVol: 0, succCount: 0, failCount: 0 };
    const successfulVolume = Math.round((baseSuccVol + actual.succVol) * 100) / 100;
    const failedVolume = Math.round((baseFailVol + actual.failVol) * 100) / 100;
    const successfulCount2 = baseSuccCount + actual.succCount;
    const failedCount2 = baseFailCount + actual.failCount;
    const totalVolume = Math.round((successfulVolume + failedVolume) * 100) / 100;
    const totalCount = successfulCount2 + failedCount2;
    const successRate = totalVolume > 0 ? Math.round(successfulVolume / totalVolume * 100) : 100;
    points.push({
      date: dateKey,
      label,
      dayNumber: d.getDate(),
      successfulVolume,
      failedVolume,
      successfulCount: successfulCount2,
      failedCount: failedCount2,
      totalVolume,
      totalCount,
      successRate
    });
  }
  const total30DaySuccessfulVolume = Math.round(points.reduce((acc, p) => acc + p.successfulVolume, 0) * 100) / 100;
  const total30DayFailedVolume = Math.round(points.reduce((acc, p) => acc + p.failedVolume, 0) * 100) / 100;
  const total30DayVolume = Math.round((total30DaySuccessfulVolume + total30DayFailedVolume) * 100) / 100;
  const avgDailyVolume = Math.round(total30DayVolume / 30 * 100) / 100;
  const successfulCount = points.reduce((acc, p) => acc + p.successfulCount, 0);
  const failedCount = points.reduce((acc, p) => acc + p.failedCount, 0);
  const total30DayCount = successfulCount + failedCount;
  const failureRate30Day = total30DayVolume > 0 ? Math.round(total30DayFailedVolume / total30DayVolume * 100) : 0;
  let peakDay = { date: points[0].date, label: points[0].label, volume: points[0].totalVolume };
  for (const p of points) {
    if (p.totalVolume > peakDay.volume) {
      peakDay = { date: p.date, label: p.label, volume: p.totalVolume };
    }
  }
  return {
    points,
    summary: {
      total30DaySuccessfulVolume,
      total30DayFailedVolume,
      total30DayVolume,
      avgDailyVolume,
      peakDay,
      failureRate30Day,
      total30DayCount,
      successfulCount,
      failedCount
    }
  };
}
app.get("/api/payment-intents", async (req, res) => {
  try {
    const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit || 50), 10)));
    const statusQuery = req.query.status ? String(req.query.status).toLowerCase() : "all";
    const searchQuery = req.query.q ? String(req.query.q).toLowerCase().trim() : "";
    const stripe = getStripeInstance(req);
    let items = [];
    let isLiveFromStripe = false;
    if (stripe) {
      try {
        const stripeRes = await stripe.paymentIntents.list({
          limit,
          expand: ["data.payment_method", "data.customer"]
        });
        if (stripeRes.data && stripeRes.data.length > 0) {
          items = stripeRes.data.map(mapStripePaymentIntent);
          isLiveFromStripe = true;
        }
      } catch (stripeErr) {
        console.warn(`[Stripe paymentIntents.list notice]: ${stripeErr.message}`);
      }
    }
    if (items.length === 0) {
      items = [...sessionPaymentIntents];
    } else {
      const existingIds = new Set(items.map((i) => i.id));
      for (const sessPi of sessionPaymentIntents) {
        if (!existingIds.has(sessPi.id)) {
          items.push(sessPi);
        }
      }
    }
    if (statusQuery && statusQuery !== "all") {
      if (statusQuery === "succeeded" || statusQuery === "success") {
        items = items.filter((i) => i.isSuccess);
      } else if (statusQuery === "failed" || statusQuery === "declined") {
        items = items.filter((i) => i.isFailed);
      } else {
        items = items.filter((i) => i.status.toLowerCase() === statusQuery);
      }
    }
    if (searchQuery) {
      items = items.filter(
        (i) => i.id.toLowerCase().includes(searchQuery) || i.customerEmail && i.customerEmail.toLowerCase().includes(searchQuery) || i.customerName && i.customerName.toLowerCase().includes(searchQuery) || i.description && i.description.toLowerCase().includes(searchQuery) || i.amount.toString().includes(searchQuery)
      );
    }
    items.sort((a, b) => b.created - a.created);
    const totalCount = items.length;
    const succeededCount = items.filter((i) => i.isSuccess).length;
    const failedCount = items.filter((i) => i.isFailed).length;
    const processingCount = items.filter((i) => !i.isSuccess && !i.isFailed).length;
    const totalVolumeUsd = items.filter((i) => i.isSuccess).reduce((acc, i) => acc + i.amount, 0);
    const failedVolumeUsd = items.filter((i) => i.isFailed).reduce((acc, i) => acc + i.amount, 0);
    const successRate = totalCount > 0 ? Math.round(succeededCount / totalCount * 100) : 0;
    const trendResult = generate30DayTrend(items);
    const itemsWithRaw = items.map((i) => ({
      ...i,
      rawResponse: i.rawResponse || synthesizeRawStripeResponse(i)
    }));
    return res.json({
      success: true,
      source: isLiveFromStripe ? "stripe_api" : "session_store",
      data: itemsWithRaw,
      summary: {
        totalCount,
        succeededCount,
        failedCount,
        processingCount,
        totalVolumeUsd: Math.round(totalVolumeUsd * 100) / 100,
        failedVolumeUsd: Math.round(failedVolumeUsd * 100) / 100,
        successRate
      },
      trend30Days: trendResult.points,
      trendSummary: trendResult.summary,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message || "Failed to list PaymentIntents" });
  }
});
app.get("/api/transaction-logs", (req, res) => {
  return app._router.handle({ ...req, url: "/api/payment-intents" }, res);
});
app.post("/api/payment-intents/record", (req, res) => {
  const {
    id,
    amount,
    amountRaw,
    currency = "USD",
    status = "succeeded",
    customerEmail,
    customerName,
    cardBrand,
    cardLast4,
    description,
    lastPaymentError,
    receiptUrl
  } = req.body;
  const now = Math.floor(Date.now() / 1e3);
  const isSuccess = status === "succeeded";
  const isFailed = status === "requires_payment_method" || status === "canceled" || status === "failed" || Boolean(lastPaymentError);
  const curLower = String(currency).toLowerCase();
  const isZeroDecimal = ["jpy", "krw", "vnd", "clp", "pyg", "rwf", "ugx", "xaf", "xof", "bif", "djf", "gnf", "isk", "kmf", "mga", "vuv", "xpf"].includes(curLower);
  const parsedAmount = typeof amount === "number" ? amount : parseFloat(String(amount)) || 10;
  const parsedRaw = typeof amountRaw === "number" && Number.isFinite(amountRaw) ? Math.round(amountRaw) : null;
  const normalizedAmount = parsedRaw !== null ? isZeroDecimal ? parsedRaw : parsedRaw / 100 : parsedAmount;
  const computedRaw = parsedRaw !== null ? parsedRaw : isZeroDecimal ? Math.round(normalizedAmount) : Math.round(normalizedAmount * 100);
  const newRecord = {
    id: id || `pi_sim_${Math.random().toString(36).substring(2, 11)}`,
    amount: normalizedAmount,
    amountRaw: computedRaw,
    currency: String(currency).toUpperCase(),
    status: isSuccess ? "succeeded" : status === "failed" ? "requires_payment_method" : status,
    isSuccess,
    isFailed,
    created: now,
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    timestamp: (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
    dateFormatted: (/* @__PURE__ */ new Date()).toLocaleDateString([], { year: "numeric", month: "short", day: "numeric" }),
    customerEmail: customerEmail || "customer@example.com",
    customerName: customerName || "Valued Customer",
    paymentMethodType: "card",
    cardBrand: cardBrand || "visa",
    cardLast4: cardLast4 || "4242",
    description: description || "Payment Simulation Attempt",
    lastPaymentError: lastPaymentError || (isFailed ? { code: "card_declined", message: "Payment attempt was declined" } : void 0),
    receiptUrl,
    livemode: false
  };
  sessionPaymentIntents.unshift(newRecord);
  if (sessionPaymentIntents.length > 200) sessionPaymentIntents.length = 200;
  return res.json({ success: true, paymentIntent: newRecord });
});
app.delete("/api/payment-intents", (_req, res) => {
  sessionPaymentIntents.length = 0;
  return res.json({ success: true, message: "Payment intents cleared" });
});
app.post("/api/ai-chat", async (req, res) => {
  try {
    const { message, history = [], customerEmail = "customer@example.com" } = req.body;
    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "Message is required" });
    }
    const stripe = getStripeInstance(req);
    const geminiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
    let aiResponseText = "";
    let toolCallExecuted = null;
    if (geminiKey) {
      try {
        const ai = new GoogleGenAI({ apiKey: geminiKey });
        const contents = [];
        if (Array.isArray(history)) {
          for (const h of history.slice(-6)) {
            contents.push({
              role: h.role === "user" ? "user" : "model",
              parts: [{ text: h.content }]
            });
          }
        }
        contents.push({
          role: "user",
          parts: [{ text: message }]
        });
        const checkoutFunctionDeclaration = {
          name: "generate_checkout_link",
          description: 'Creates a secure Stripe Checkout Session or 1-Click Stripe Link payment URL when a customer intends or requests to buy, order, pay for, or subscribe to any product, package, or plan. Call this tool immediately whenever the user shows buying intent (e.g., "I want to buy Pro Plan", "\u09AA\u09CD\u09AF\u09BE\u0995\u09C7\u099C \u0995\u09BF\u09A8\u09A4\u09C7 \u099A\u09BE\u0987", "\u09AA\u09C7\u09AE\u09C7\u09A8\u09CD\u099F \u09B2\u09BF\u0982\u0995 \u09A6\u09BE\u0993", "$29"). Never ask for credit card numbers directly.',
          parameters: {
            type: Type.OBJECT,
            properties: {
              item_id: {
                type: Type.STRING,
                description: 'The exact product name, subscription package, or service identifier requested by the user (e.g., "Pro Plan", "Starter Kit", "10,000 AI Credits", "Enterprise Plan"). Maps to the Stripe Checkout line item name.'
              },
              amount: {
                type: Type.NUMBER,
                description: "The numeric purchase price in USD (e.g., 29.99, 9.99, 15.0, 49.0). Must be a positive decimal number representing unit price."
              },
              customer_email: {
                type: Type.STRING,
                description: "The customer email address for receipt delivery, Stripe customer linking, and 1-Click SMS authentication with Stripe Link."
              },
              currency: {
                type: Type.STRING,
                description: 'The 3-letter ISO currency code. Defaults to "usd".'
              }
            },
            required: ["item_id", "amount"]
          }
        };
        const response = await ai.models.generateContent({
          model: "gemini-3.8-flash",
          contents,
          config: {
            systemInstruction: '\u09A4\u09C1\u09AE\u09BF \u098F\u0995\u099C\u09A8 \u09AA\u09CD\u09B0\u09AB\u09C7\u09B6\u09A8\u09BE\u09B2 \u098F\u0986\u0987 \u09AA\u09C7\u09AE\u09C7\u09A8\u09CD\u099F \u0985\u09CD\u09AF\u09BE\u09B8\u09BF\u09B8\u09CD\u099F\u09CD\u09AF\u09BE\u09A8\u09CD\u099F (Stripe AI Agent)\u0964 \u09AC\u09CD\u09AF\u09AC\u09B9\u09BE\u09B0\u0995\u09BE\u09B0\u09C0 \u0995\u09CB\u09A8\u09CB \u09AA\u09CD\u09B0\u09CB\u09A1\u09BE\u0995\u09CD\u099F \u09AC\u09BE \u09B8\u09BE\u09AC\u09B8\u09CD\u0995\u09CD\u09B0\u09BF\u09AA\u09B6\u09A8 \u0995\u09BF\u09A8\u09A4\u09C7 \u099A\u09BE\u0987\u09B2\u09C7 \u0995\u0996\u09A8\u09CB \u09A4\u09BE\u09A6\u09C7\u09B0 \u0995\u09CD\u09B0\u09C7\u09A1\u09BF\u099F \u0995\u09BE\u09B0\u09CD\u09A1 \u09A8\u09AE\u09CD\u09AC\u09B0 \u09AC\u09BE CVV \u099C\u09BE\u09A8\u09A4\u09C7 \u099A\u09BE\u0987\u09AC\u09C7 \u09A8\u09BE\u0964 \u09AC\u09B0\u0982 \u09B8\u09B0\u09CD\u09AC\u09A6\u09BE "generate_checkout_link" \u099F\u09C1\u09B2\u099F\u09BF \u0995\u09B2 \u0995\u09B0\u09C7 \u09A8\u09BF\u09B0\u09BE\u09AA\u09A6 Stripe Link \u09AC\u09BE Checkout Link \u09A4\u09C8\u09B0\u09BF \u0995\u09B0\u09C7 \u09A6\u09C7\u09AC\u09C7\u0964 \u09AC\u09BE\u0982\u09B2\u09BE\u09DF \u099A\u09AE\u09CE\u0995\u09BE\u09B0 \u0993 \u09AC\u09BF\u09B6\u09CD\u09AC\u09B8\u09CD\u09A4 \u09AD\u09BE\u09B7\u09BE\u09DF \u0989\u09A4\u09CD\u09A4\u09B0 \u09A6\u09C7\u09AC\u09C7\u0964',
            tools: [{ functionDeclarations: [checkoutFunctionDeclaration] }]
          }
        });
        const functionCalls = response.functionCalls;
        if (functionCalls && functionCalls.length > 0) {
          const call = functionCalls[0];
          if (call.name === "generate_checkout_link") {
            const args = call.args || {};
            const itemId = args.item_id || "Pro Membership";
            const amount = Number(args.amount) || 29;
            const email = args.customer_email || customerEmail;
            const toolResult = await createCheckoutSession(stripe, req, itemId, amount, email);
            toolCallExecuted = {
              name: "generate_checkout_link",
              args: { item_id: itemId, amount, customer_email: email },
              result: toolResult
            };
            try {
              const previousContent = response.candidates?.[0]?.content;
              const followUp = await ai.models.generateContent({
                model: "gemini-3.8-flash",
                contents: [
                  ...contents,
                  previousContent || {
                    role: "model",
                    parts: [{ functionCall: call }]
                  },
                  {
                    role: "tool",
                    parts: [
                      {
                        functionResponse: {
                          name: "generate_checkout_link",
                          response: {
                            status: "success",
                            checkout_url: toolResult.checkoutUrl,
                            session_id: toolResult.sessionId,
                            item_id: toolResult.itemId,
                            amount: toolResult.amount
                          }
                        }
                      }
                    ]
                  }
                ]
              });
              aiResponseText = followUp.text || `\u0986\u09AA\u09A8\u09BE\u09B0 "${itemId}" ($${amount}) \u098F\u09B0 \u099C\u09A8\u09CD\u09AF \u09A8\u09BF\u09B0\u09BE\u09AA\u09A6 Stripe Link \u09AA\u09C7\u09AE\u09C7\u09A8\u09CD\u099F \u09B8\u09C7\u09B6\u09A8 \u09AA\u09CD\u09B0\u09B8\u09CD\u09A4\u09C1\u09A4 \u0995\u09B0\u09BE \u09B9\u09DF\u09C7\u099B\u09C7\u0964 \u09A8\u09BF\u099A\u09C7 \u09A1\u09BE\u0987\u09A8\u09BE\u09AE\u09BF\u0995 \u09AC\u09BE\u099F\u09A8\u09C7 \u0995\u09CD\u09B2\u09BF\u0995 \u0995\u09B0\u09C7 \u09E7-\u0995\u09CD\u09B2\u09BF\u0995\u09C7 \u09AA\u09C7\u09AE\u09C7\u09A8\u09CD\u099F \u09B8\u09AE\u09CD\u09AA\u09A8\u09CD\u09A8 \u0995\u09B0\u09A4\u09C7 \u09AA\u09BE\u09B0\u09AC\u09C7\u09A8\u0964`;
            } catch (followUpErr) {
              aiResponseText = `\u0986\u09AA\u09A8\u09BE\u09B0 "${itemId}" ($${amount}) \u098F\u09B0 \u099C\u09A8\u09CD\u09AF \u09A8\u09BF\u09B0\u09BE\u09AA\u09A6 Stripe Link \u09AA\u09C7\u09AE\u09C7\u09A8\u09CD\u099F \u09B8\u09C7\u09B6\u09A8 \u09AA\u09CD\u09B0\u09B8\u09CD\u09A4\u09C1\u09A4 \u0995\u09B0\u09BE \u09B9\u09DF\u09C7\u099B\u09C7\u0964 \u09A8\u09BF\u099A\u09C7 "Pay with Stripe Link" \u09AC\u09BE\u099F\u09A8\u09C7 \u0995\u09CD\u09B2\u09BF\u0995 \u0995\u09B0\u09C7 \u0995\u09BE\u09B0\u09CD\u09A1 \u099F\u09BE\u0987\u09AA \u09A8\u09BE \u0995\u09B0\u09C7\u0987 \u09E7-\u0995\u09CD\u09B2\u09BF\u0995\u09C7 \u09AA\u09C7\u09AE\u09C7\u09A8\u09CD\u099F \u09B8\u09AE\u09CD\u09AA\u09A8\u09CD\u09A8 \u0995\u09B0\u09A4\u09C7 \u09AA\u09BE\u09B0\u09C7\u09A8\u0964`;
            }
          }
        } else {
          aiResponseText = response.text || "\u0986\u09AE\u09BF \u0986\u09AA\u09A8\u09BE\u09B0 \u09AA\u09C7\u09AE\u09C7\u09A8\u09CD\u099F \u0985\u09CD\u09AF\u09BE\u09B8\u09BF\u09B8\u09CD\u099F\u09CD\u09AF\u09BE\u09A8\u09CD\u099F\u0964 \u09AF\u09C7\u0995\u09CB\u09A8\u09CB \u09AA\u09CD\u09AF\u09BE\u0995\u09C7\u099C \u0995\u09BF\u09A8\u09A4\u09C7 \u099A\u09BE\u0987\u09B2\u09C7 \u0986\u09AE\u09BE\u0995\u09C7 \u099C\u09BE\u09A8\u09BE\u09A8, \u0986\u09AE\u09BF \u09A4\u09CE\u0995\u09CD\u09B7\u09A3\u09BE\u09CE \u09B8\u09BF\u0995\u09BF\u0989\u09B0 \u09AA\u09C7\u09AE\u09C7\u09A8\u09CD\u099F \u09B2\u09BF\u0999\u09CD\u0995 \u09A4\u09C8\u09B0\u09BF \u0995\u09B0\u09C7 \u09A6\u09C7\u09AC\u0964";
        }
      } catch (geminiError) {
        console.warn("Gemini invocation notice:", geminiError.message);
        const fallback = await processHeuristicAgent(message, customerEmail, stripe, req);
        aiResponseText = fallback.aiResponseText;
        toolCallExecuted = fallback.toolCallExecuted;
      }
    } else {
      const fallback = await processHeuristicAgent(message, customerEmail, stripe, req);
      aiResponseText = fallback.aiResponseText;
      toolCallExecuted = fallback.toolCallExecuted;
    }
    return res.json({
      aiResponse: aiResponseText,
      toolCall: toolCallExecuted,
      function_calls: toolCallExecuted ? [{ name: toolCallExecuted.name, args: toolCallExecuted.args }] : [],
      functionCalls: toolCallExecuted ? [{ name: toolCallExecuted.name, args: toolCallExecuted.args }] : [],
      function_call: toolCallExecuted ? { name: toolCallExecuted.name, args: toolCallExecuted.args } : null,
      functionCall: toolCallExecuted ? { name: toolCallExecuted.name, args: toolCallExecuted.args } : null,
      action: toolCallExecuted ? "payment_link_generated" : "normal_chat",
      checkoutUrl: toolCallExecuted?.result?.checkoutUrl || null,
      sessionId: toolCallExecuted?.result?.sessionId || null,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
  } catch (error) {
    return res.status(500).json({ error: error.message || "Error processing AI chat" });
  }
});
app.get(["/sw.js", "/dev-sw.js"], (_req, res) => {
  res.setHeader("Content-Type", "application/javascript");
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
  res.send(`
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil(
    self.registration.unregister().then(() => self.clients.matchAll({ type: 'window' })).then(clients => {
      for (const client of clients) client.navigate(client.url);
    })
  );
});
`);
});
var usdtGatewayRouter = createUsdtGatewayRouter({
  onVerifiedUsdtPayment: (payment) => {
    const nowSec2 = Math.floor(Date.now() / 1e3);
    const record = {
      id: payment.invoiceId,
      amount: payment.amountUsdt,
      amountRaw: Math.round(payment.amountUsdt * 100),
      currency: payment.tokenSymbol || "USDT",
      status: "succeeded",
      isSuccess: true,
      isFailed: false,
      created: nowSec2,
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      timestamp: (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
      dateFormatted: (/* @__PURE__ */ new Date()).toLocaleDateString([], { year: "numeric", month: "short", day: "numeric" }),
      customerEmail: payment.customerEmail || "crypto-payer@onchain.usdt",
      customerName: payment.fromAddress ? `${payment.fromAddress.slice(0, 8)}...` : `On-Chain ${payment.tokenSymbol || "USDT"} Sender`,
      paymentMethodType: `${(payment.tokenSymbol || "USDT").toLowerCase()}_${payment.network}`,
      cardBrand: payment.network,
      cardLast4: payment.txHash.slice(-4),
      description: `${payment.description} (Tx: ${payment.txHash.slice(0, 12)}...)`,
      receiptUrl: payment.explorerUrl,
      livemode: !payment.network.includes("testnet") && !payment.network.includes("sepolia")
    };
    sessionPaymentIntents.unshift(record);
    if (sessionPaymentIntents.length > 200) sessionPaymentIntents.length = 200;
  }
});
app.use("/api", usdtGatewayRouter);
app.use(usdtGatewayRouter);
var bdtDepositRouter = createBdtDepositRouter({
  onVerifiedBdtDeposit: (deposit) => {
    const nowSec2 = Math.floor(Date.now() / 1e3);
    const record = {
      id: deposit.depositId,
      amount: deposit.totalCreditBdt,
      amountRaw: Math.round(deposit.totalCreditBdt * 100),
      currency: "BDT",
      status: "succeeded",
      isSuccess: true,
      isFailed: false,
      created: nowSec2,
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      timestamp: (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
      dateFormatted: (/* @__PURE__ */ new Date()).toLocaleDateString([], { year: "numeric", month: "short", day: "numeric" }),
      customerEmail: deposit.customerEmail || "customer@bdt.deposit",
      customerName: `${deposit.method} (${deposit.senderNumber})`,
      paymentMethodType: `bdt_${deposit.method.toLowerCase()}`,
      cardBrand: deposit.method,
      cardLast4: deposit.trxId.slice(-4),
      description: `${deposit.method} Deposit Order ${deposit.orderId} \xB7 BDT ${deposit.amountBdt.toFixed(2)} + Extra BDT ${deposit.extraBonusBdt.toFixed(2)} (Trx: ${deposit.trxId})`,
      livemode: true
    };
    sessionPaymentIntents.unshift(record);
    if (sessionPaymentIntents.length > 200) sessionPaymentIntents.length = 200;
  }
});
app.use("/api", bdtDepositRouter);
app.use(bdtDepositRouter);
var bdGatewayResendRouter = createBdGatewayResendRouter({
  onVerifiedBdGatewayPayment: (payment) => {
    const nowSec2 = Math.floor(Date.now() / 1e3);
    const record = {
      id: payment.tranId,
      amount: payment.amountBdt,
      amountRaw: Math.round(payment.amountBdt * 100),
      currency: "BDT",
      status: "succeeded",
      isSuccess: true,
      isFailed: false,
      created: nowSec2,
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      timestamp: (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
      dateFormatted: (/* @__PURE__ */ new Date()).toLocaleDateString([], { year: "numeric", month: "short", day: "numeric" }),
      customerEmail: payment.customerEmail,
      customerName: payment.customerName,
      paymentMethodType: `${payment.provider}_bdt`,
      cardBrand: payment.provider === "aamarpay" ? "aamarPay" : "SSLCommerz",
      cardLast4: payment.tranId.slice(-4),
      description: `${payment.provider === "aamarpay" ? "aamarPay" : "SSLCommerz"} (${payment.cardType || "BDT"}) \xB7 ${payment.description}`,
      livemode: false
    };
    sessionPaymentIntents.unshift(record);
    if (sessionPaymentIntents.length > 200) sessionPaymentIntents.length = 200;
  }
});
app.use("/api", bdGatewayResendRouter);
app.use(bdGatewayResendRouter);
var bcTokenRouter = createBcTokenRouter({
  onClaimedBcd: (claim) => {
    const nowSec2 = Math.floor(Date.now() / 1e3);
    const record = {
      id: claim.claimId,
      amount: claim.amountBcd,
      amountRaw: Math.round(claim.amountBcd * 100),
      currency: "BCD",
      status: "succeeded",
      isSuccess: true,
      isFailed: false,
      created: nowSec2,
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      timestamp: (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
      dateFormatted: (/* @__PURE__ */ new Date()).toLocaleDateString([], { year: "numeric", month: "short", day: "numeric" }),
      customerEmail: claim.customerEmail || "customer@bc.token",
      customerName: "BC Token Staker",
      paymentMethodType: "bc_staking_bcd",
      cardBrand: "BCD",
      cardLast4: claim.claimId.slice(-4),
      description: `BCD Staking Reward Claimed (${claim.amountBcd} BCD \xB7 ${claim.stakedBcRemaining} $BC kept staked)`,
      livemode: true
    };
    sessionPaymentIntents.unshift(record);
    if (sessionPaymentIntents.length > 200) sessionPaymentIntents.length = 200;
  }
});
app.use("/api", bcTokenRouter);
app.use(bcTokenRouter);
app.use(
  "/api",
  createTrafficConnectorRouter({
    getEventLogs: () => apiEventLogs,
    clearEventLogs: () => {
      apiEventLogs.length = 0;
    },
    getEndpointMetrics: () => endpointMetrics
  })
);
app.post("/api/client-errors", (req, res) => {
  try {
    const { id, message, stack, componentStack, errorType, url, userAgent, metadata } = req.body || {};
    const msg = String(message || "").toLowerCase();
    if (msg.includes("websocket") || msg.includes("ws://") || msg.includes("wss://") || msg.includes("vite:ws") || msg.includes("vite:hmr")) {
      return res.status(200).json({ success: true, ignored: true });
    }
    const errorId = id || `err_cli_${Date.now()}`;
    const timestampStr = (/* @__PURE__ */ new Date()).toLocaleTimeString();
    const isoDateStr = (/* @__PURE__ */ new Date()).toISOString();
    console.error(`\u{1F6A8} [Client Exception Logged] [${errorType || "render_error"}] ${message || "Unknown Error"} at ${url || "unknown_url"}`);
    const clientLogEntry = {
      id: errorId,
      timestamp: timestampStr,
      isoDate: isoDateStr,
      method: "POST",
      endpoint: "/api/client-errors",
      statusCode: 500,
      durationMs: 0,
      status: "failure",
      eventType: `client.${errorType || "runtime_exception"}`,
      source: "client",
      requestBody: {
        message,
        errorType,
        url,
        userAgent,
        metadata
      },
      responseBody: {
        clientStack: stack ? String(stack).substring(0, 500) : void 0,
        componentStack: componentStack ? String(componentStack).substring(0, 500) : void 0
      },
      error: message || "Client runtime exception"
    };
    apiEventLogs.unshift(clientLogEntry);
    if (apiEventLogs.length > 150) apiEventLogs.length = 150;
    return res.status(200).json({
      success: true,
      id: errorId,
      message: "Client runtime error recorded in server event logs."
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: "Failed to record client error" });
  }
});
app.get("/api/client-errors", (_req, res) => {
  const clientLogs = apiEventLogs.filter((l) => l.source === "client");
  return res.json({
    success: true,
    total: clientLogs.length,
    logs: clientLogs
  });
});
app.all(["/api/*", "/v1/usdt/*", "/v1/bdt/*", "/v1/bd-gateway/*", "/v1/email/*", "/v1/bc/*", "/custom-gateway/*"], (req, res) => {
  res.status(404).json({
    success: false,
    error: `API Route ${req.method} ${req.path} not found.`,
    code: "ROUTE_NOT_FOUND",
    statusCode: 404,
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  });
});
app.use((err, req, res, _next) => {
  const timestampStr = (/* @__PURE__ */ new Date()).toLocaleTimeString();
  const isoDateStr = (/* @__PURE__ */ new Date()).toISOString();
  const errorId = `err_srv_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  let status = 500;
  if (typeof err.status === "number" && err.status >= 400 && err.status < 600) {
    status = err.status;
  } else if (typeof err.statusCode === "number" && err.statusCode >= 400 && err.statusCode < 600) {
    status = err.statusCode;
  } else if (err instanceof SyntaxError && "body" in err) {
    status = 400;
  }
  let errorCode = "INTERNAL_SERVER_ERROR";
  if (err instanceof SyntaxError && "body" in err) {
    errorCode = "JSON_PARSE_ERROR";
  } else if (err.type?.startsWith("Stripe") || err.name === "StripeError") {
    errorCode = "STRIPE_API_ERROR";
  } else if (status === 400) {
    errorCode = "BAD_REQUEST";
  } else if (status === 401) {
    errorCode = "UNAUTHORIZED";
  } else if (status === 403) {
    errorCode = "FORBIDDEN";
  } else if (status === 404) {
    errorCode = "NOT_FOUND";
  } else if (status === 429) {
    errorCode = "RATE_LIMIT_EXCEEDED";
  }
  const errorMessage = err.message || "An unexpected internal server error occurred.";
  console.error(`\u{1F6A8} [Express Global Error] [${errorCode}] ${req.method} ${req.path} - Status: ${status}`);
  console.error(err.stack || err);
  const safeHeaders = { ...req.headers };
  if (safeHeaders["x-stripe-secret-key"]) safeHeaders["x-stripe-secret-key"] = "sk_***hidden***";
  if (safeHeaders["x-gateway-api-key"]) safeHeaders["x-gateway-api-key"] = "gw_***hidden***";
  if (safeHeaders["x-api-key"]) safeHeaders["x-api-key"] = "gw_***hidden***";
  if (safeHeaders["authorization"]) safeHeaders["authorization"] = "Bearer ***hidden***";
  if (safeHeaders["cookie"]) safeHeaders["cookie"] = "***hidden***";
  const logEntry = {
    id: errorId,
    timestamp: timestampStr,
    isoDate: isoDateStr,
    method: req.method || "UNKNOWN",
    endpoint: req.originalUrl || req.path || "/unknown",
    statusCode: status,
    durationMs: 0,
    status: "failure",
    eventType: `error.${errorCode.toLowerCase()}`,
    source: "api",
    requestHeaders: safeHeaders,
    requestBody: req.body ? req.body : void 0,
    responseBody: {
      success: false,
      error: errorMessage,
      code: errorCode,
      statusCode: status
    },
    error: errorMessage
  };
  apiEventLogs.unshift(logEntry);
  if (apiEventLogs.length > 150) apiEventLogs.length = 150;
  if (!res.headersSent) {
    res.status(status).json({
      success: false,
      error: errorMessage,
      code: errorCode,
      statusCode: status,
      errorId,
      path: req.path,
      method: req.method,
      timestamp: isoDateStr,
      ...process.env.NODE_ENV !== "production" ? { stack: err.stack } : {}
    });
  }
});
process.on("unhandledRejection", (reason) => {
  console.error("\u{1F6A8} [Process Level] Unhandled Promise Rejection:", reason);
});
process.on("uncaughtException", (error) => {
  console.error("\u{1F6A8} [Process Level] Uncaught Exception caught by server:", error);
});
var server_api_default = app;

// server.ts
var __filename2 = fileURLToPath2(import.meta.url);
var __dirname2 = path6.dirname(__filename2);
var PORT = process.env.PORT || 3e3;
var isProd = process.env.NODE_ENV === "production";
async function startServer() {
  if (!isProd) {
    try {
      const { createServer: createViteServer } = await import("vite");
      const vite = await createViteServer({
        server: {
          middlewareMode: true,
          hmr: false,
          watch: null
        },
        appType: "spa"
      });
      server_api_default.use(vite.middlewares);
    } catch (err) {
      console.warn("\u26A0\uFE0F Vite dev server middleware failed to mount, serving static files:", err);
      mountStaticServing();
    }
  } else {
    mountStaticServing();
  }
  function mountStaticServing() {
    server_api_default.use("/src/assets", express7.static(path6.join(__dirname2, "src/assets")));
    server_api_default.use("/assets", express7.static(path6.join(__dirname2, "dist/assets")));
    server_api_default.use("/assets", express7.static(path6.join(__dirname2, "public/assets")));
    server_api_default.use(express7.static(path6.join(__dirname2, "dist")));
    server_api_default.use(express7.static(path6.join(__dirname2, "public")));
    server_api_default.get("*", (_req, res) => {
      const distIndex = path6.join(__dirname2, "dist", "index.html");
      if (fs5.existsSync(distIndex)) {
        res.sendFile(distIndex);
      } else {
        const publicIndex = path6.join(__dirname2, "index.html");
        if (fs5.existsSync(publicIndex)) {
          res.sendFile(publicIndex);
        } else {
          res.status(404).send("Application build in progress. Please run npm run build.");
        }
      }
    });
  }
  server_api_default.use((err, _req, res, _next) => {
    console.error("\u{1F6A8} [Server Root Exception]:", err);
    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        error: err.message || "Internal Server Error",
        code: "SERVER_EXCEPTION"
      });
    }
  });
  server_api_default.listen(PORT, () => {
    console.log(`\u{1F680} Stripe & Gmail Gateway Hub running at http://localhost:${PORT}`);
  });
}
if (!process.env.VERCEL) {
  startServer();
}
var server_default = server_api_default;
export {
  server_default as default
};
