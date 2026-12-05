import express, { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {
  authenticateGatewayRequest,
  getNetworkConfig,
  verifyOnChainUsdtTransaction,
} from './server-usdt.ts';

export type BcAcquisitionSource = 'wager_claim' | 'deposit' | 'trade';

export interface BcStakeLot {
  id: string;
  source: BcAcquisitionSource;
  amountBc: number;
  stakedAt: string;
  eligibleFromIso: string;
  eligibleFromMs: number;
}

export interface BcHourlySettlement {
  id: string;
  hourWindowLabel: string;
  settledAt: string;
  inHouseProfitBcd: number;
  thirdPartyProfitBcd: number;
  profitSharePercent: number;
  sharedPoolBcd: number;
  eligibleStakedBc: number;
  totalPoolStakedBc: number;
  bcdEarned: number;
  mode: 'auto' | 'manual_cycle' | 'advance_hour';
}

export interface BcActivityItem {
  id: string;
  type:
    | 'wager_claim_autostake'
    | 'deposit_bc'
    | 'trade_bc'
    | 'manual_stake'
    | 'unstake_bc'
    | 'claim_bcd'
    | 'withdraw_bc'
    | 'withdraw_withheld'
    | 'withdraw_released_kyc'
    | 'withdraw_refunded_1x'
    | 'kyc_verified'
    | 'gameplay_wager';
  label: string;
  amountBc?: number;
  amountBcd?: number;
  autoStaked?: boolean;
  txHash?: string;
  createdAt: string;
}

export interface BcWithdrawalRecord {
  id: string;
  amountBc: number;
  destinationAddress: string;
  status: 'processed' | 'withheld_aml' | 'released_kyc' | 'refunded_wager_1x';
  reason: string;
  wageredBcAtRequest: number;
  required1xWagerBc: number;
  createdAt: string;
  resolvedAt?: string;
}

export interface ClaimedBcdCallback {
  claimId: string;
  amountBcd: number;
  stakedBcRemaining: number;
  customerEmail: string;
}

const BC_MINT_ADDRESS = 'BCNT4t3rv5Hva8RnUtJUJLnxzeFAabcYp8CghC1SmWin';
const SOL_DEPOSIT_ADDRESS = 'BetRtv9KEPBUkp7MzqWrkV9g4Fi6Ub9EhoHhi5HXDzDJ';
const MIN_BC_DEPOSIT = 100;
const HOUR_MS = 3600 * 1000;
const PROFIT_SHARE_PERCENT = 10;
const AML_POLICY_NOTE =
  'BC.GAME strictly adheres to anti-money laundering guidelines as specified in our AML procedures. Should deposits and withdrawals appear to be attempts at coin swapping, withdrawals are withheld until (1) full KYC verification is completed to process the withdrawal, or (2) gameplay equivalent to 1x the withdrawal amount is achieved for refund. BCSwap policies may be adjusted to accommodate specific circumstances.';

const BC_REGISTRY_PATH = path.resolve(process.cwd(), '.bc-token-staking-registry.json');

interface PersistedBcState {
  walletBcAvailable: number;
  bcdUnclaimed: number;
  bcdClaimedTotal: number;
  lastAutoSettledHourFloorMs: number;
  hourlyConfig: {
    totalPoolStakedBc: number;
    inHouseProfitBcdPerHour: number;
    thirdPartyProfitBcdPerHour: number;
    profitSharePercent: number;
    bcPriceUsd: number;
    bdtPerUsd: number;
  };
  stakedLots: BcStakeLot[];
  hourlySettlements: BcHourlySettlement[];
  activities: BcActivityItem[];
  claimedSolTxHashes: string[];
  amlCompliance: {
    kycStatus: 'unverified' | 'verified';
    kycFullName?: string;
    kycDocumentRef?: string;
    kycVerifiedAt?: string;
    depositedTotalBc: number;
    wageredTotalBc: number;
    policyNote: string;
  };
  withdrawals: BcWithdrawalRecord[];
  responsibleGambling: {
    age18Confirmed: boolean;
    ageConfirmedAt?: string;
    status: 'active' | 'cooling_off_7d' | 'self_excluded_6m';
    lockedUntilIso?: string;
    marketingOptOut: boolean;
    dailyWagerLimitBc: number;
    quickAssessmentYesCount: number;
    ga20YesCount: number;
    lastAssessmentAt?: string;
  };
}

function getHourFloorMs(ms: number): number {
  return Math.floor(ms / HOUR_MS) * HOUR_MS;
}

function round6(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

const bcState: PersistedBcState = {
  walletBcAvailable: 0,
  bcdUnclaimed: 0,
  bcdClaimedTotal: 0,
  lastAutoSettledHourFloorMs: getHourFloorMs(Date.now()),
  hourlyConfig: {
    totalPoolStakedBc: 250000,
    inHouseProfitBcdPerHour: 1250,
    thirdPartyProfitBcdPerHour: 750,
    profitSharePercent: PROFIT_SHARE_PERCENT,
    bcPriceUsd: 0.0125,
    bdtPerUsd: 119.5,
  },
  stakedLots: [],
  hourlySettlements: [],
  activities: [],
  claimedSolTxHashes: [],
  amlCompliance: {
    kycStatus: 'unverified',
    depositedTotalBc: 0,
    wageredTotalBc: 0,
    policyNote: AML_POLICY_NOTE,
  },
  withdrawals: [],
  responsibleGambling: {
    age18Confirmed: true,
    status: 'active',
    marketingOptOut: false,
    dailyWagerLimitBc: 0,
    quickAssessmentYesCount: 0,
    ga20YesCount: 0,
  },
};

function loadBcState() {
  try {
    if (!fs.existsSync(BC_REGISTRY_PATH)) return;
    const raw = fs.readFileSync(BC_REGISTRY_PATH, 'utf8');
    if (!raw.trim()) return;
    const parsed = JSON.parse(raw) as Partial<PersistedBcState>;
    if (typeof parsed.walletBcAvailable === 'number' && Number.isFinite(parsed.walletBcAvailable)) {
      bcState.walletBcAvailable = Math.max(0, parsed.walletBcAvailable);
    }
    if (typeof parsed.bcdUnclaimed === 'number' && Number.isFinite(parsed.bcdUnclaimed)) {
      bcState.bcdUnclaimed = Math.max(0, parsed.bcdUnclaimed);
    }
    if (typeof parsed.bcdClaimedTotal === 'number' && Number.isFinite(parsed.bcdClaimedTotal)) {
      bcState.bcdClaimedTotal = Math.max(0, parsed.bcdClaimedTotal);
    }
    if (typeof parsed.lastAutoSettledHourFloorMs === 'number' && Number.isFinite(parsed.lastAutoSettledHourFloorMs)) {
      bcState.lastAutoSettledHourFloorMs = parsed.lastAutoSettledHourFloorMs;
    }
    if (parsed.hourlyConfig) {
      bcState.hourlyConfig = {
        ...bcState.hourlyConfig,
        ...parsed.hourlyConfig,
        profitSharePercent: PROFIT_SHARE_PERCENT,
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
        kycStatus: parsed.amlCompliance.kycStatus === 'verified' ? 'verified' : 'unverified',
        depositedTotalBc: Math.max(0, Number(parsed.amlCompliance.depositedTotalBc) || 0),
        wageredTotalBc: Math.max(0, Number(parsed.amlCompliance.wageredTotalBc) || 0),
        policyNote: AML_POLICY_NOTE,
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
        status:
          parsed.responsibleGambling.status === 'self_excluded_6m'
            ? 'self_excluded_6m'
            : parsed.responsibleGambling.status === 'cooling_off_7d'
            ? 'cooling_off_7d'
            : 'active',
        marketingOptOut: Boolean(parsed.responsibleGambling.marketingOptOut),
        dailyWagerLimitBc: Math.max(0, Number(parsed.responsibleGambling.dailyWagerLimitBc) || 0),
        quickAssessmentYesCount: Math.max(0, Number(parsed.responsibleGambling.quickAssessmentYesCount) || 0),
        ga20YesCount: Math.max(0, Number(parsed.responsibleGambling.ga20YesCount) || 0),
      };
    }
  } catch (err) {
    console.warn('Unable to load BC token staking state:', (err as any)?.message || err);
  }
}

function persistBcState() {
  try {
    fs.writeFileSync(BC_REGISTRY_PATH, JSON.stringify(bcState, null, 2), { mode: 0o600 });
  } catch (err) {
    console.warn('Unable to persist BC token staking state:', (err as any)?.message || err);
  }
}

loadBcState();

function pushActivity(item: Omit<BcActivityItem, 'id' | 'createdAt'>) {
  bcState.activities.unshift({
    id: `bc_act_${crypto.randomBytes(5).toString('hex')}`,
    createdAt: new Date().toISOString(),
    ...item,
  });
  if (bcState.activities.length > 120) bcState.activities.length = 120;
}

function computeHourlyRewardBcd(eligibleBc: number): { sharedPoolBcd: number; userBcd: number } {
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

function formatHourWindowLabel(startMs: number): string {
  const startIso = new Date(startMs).toISOString().slice(11, 16);
  const endIso = new Date(startMs + HOUR_MS).toISOString().slice(11, 16);
  return `${startIso}–${endIso} UTC`;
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
      bcState.stakedLots
        .filter((lot) => lot.eligibleFromMs <= windowStart)
        .reduce((sum, lot) => sum + lot.amountBc, 0)
    );
    if (eligibleBc > 0) {
      const { sharedPoolBcd, userBcd } = computeHourlyRewardBcd(eligibleBc);
      if (userBcd > 0) {
        bcState.bcdUnclaimed = round6(bcState.bcdUnclaimed + userBcd);
        bcState.hourlySettlements.unshift({
          id: `bc_settle_${crypto.randomBytes(5).toString('hex')}`,
          hourWindowLabel: formatHourWindowLabel(windowStart),
          settledAt: new Date(windowStart + HOUR_MS).toISOString(),
          inHouseProfitBcd: bcState.hourlyConfig.inHouseProfitBcdPerHour,
          thirdPartyProfitBcd: bcState.hourlyConfig.thirdPartyProfitBcdPerHour,
          profitSharePercent: PROFIT_SHARE_PERCENT,
          sharedPoolBcd,
          eligibleStakedBc: eligibleBc,
          totalPoolStakedBc: bcState.hourlyConfig.totalPoolStakedBc,
          bcdEarned: userBcd,
          mode: 'auto',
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
  const secondsUntilNextHour = Math.max(0, Math.floor((nextHourBoundary - now) / 1000));

  const lotsWithStatus = bcState.stakedLots.map((lot) => ({
    ...lot,
    isFullHourEligible: lot.eligibleFromMs <= currentFloor,
  }));

  const totalStakedBc = round6(lotsWithStatus.reduce((s, l) => s + l.amountBc, 0));
  const fullHourEligibleBc = round6(
    lotsWithStatus.filter((l) => l.isFullHourEligible).reduce((s, l) => s + l.amountBc, 0)
  );
  const pendingNextHourBc = round6(Math.max(0, totalStakedBc - fullHourEligibleBc));
  const { userBcd: projectedNextHourBcd } = computeHourlyRewardBcd(totalStakedBc);

  return {
    success: true,
    tokenSymbol: 'BC' as const,
    rewardSymbol: 'BCD' as const,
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
    responsibleGambling: bcState.responsibleGambling,
  };
}

function getActiveResponsibleLockError(): string | null {
  const rg = bcState.responsibleGambling;
  if (!rg.age18Confirmed) {
    return 'Strictly 18+: Gambling activities are forbidden for individuals under age 18. Confirm 18+ eligibility before wagering or depositing.';
  }
  if (rg.status === 'cooling_off_7d' || rg.status === 'self_excluded_6m') {
    const untilMs = rg.lockedUntilIso ? Date.parse(rg.lockedUntilIso) : 0;
    if (!untilMs || untilMs > Date.now()) {
      const label =
        rg.status === 'self_excluded_6m'
          ? '6-month minimum self-exclusion'
          : '7-day cooling-off period';
      return `Account locked under ${label}${rg.lockedUntilIso ? ` until ${new Date(rg.lockedUntilIso).toLocaleString()}` : ''}. Wagering and deposits are disabled; support is available 24/7 via Gamblers Anonymous, Gambling Therapy, NCPG, or GamCare.`;
    }
    rg.status = 'active';
    rg.lockedUntilIso = undefined;
    persistBcState();
  }
  return null;
}

export function createBcTokenRouter(options: {
  onClaimedBcd: (claim: ClaimedBcdCallback) => void;
}) {
  const router = express.Router();

  const requireGatewayAuth = (req: Request, res: Response, next: NextFunction) => {
    const auth = authenticateGatewayRequest(req);
    if (!auth.authorized) {
      return res.status(401).json({
        success: false,
        error:
          'Unauthorized: Provide a valid Custom API Key via "Authorization: Bearer gw_...", "x-gateway-api-key", or "x-api-key" header.',
        code: 'GATEWAY_UNAUTHORIZED',
      });
    }
    (req as any).gatewayAuth = auth;
    next();
  };

  router.get('/v1/bc/state', requireGatewayAuth, (_req: Request, res: Response) => {
    return res.json(buildPublicState());
  });

  // 1. Wager & earn Instant $BC -> Auto-staked when you claim
  router.post('/v1/bc/wager-claim', requireGatewayAuth, (req: Request, res: Response) => {
    const lockErr = getActiveResponsibleLockError();
    if (lockErr) {
      return res.status(403).json({ success: false, error: lockErr });
    }
    const instantBcAmount = round6(Number(req.body?.instantBcAmount) || 0);
    const wagerVolumeUsd = round2(Number(req.body?.wagerVolumeUsd) || 0);
    if (!Number.isFinite(instantBcAmount) || instantBcAmount <= 0 || instantBcAmount > 10_000_000) {
      return res.status(400).json({
        success: false,
        error: 'Enter a valid Instant $BC reward amount greater than 0.',
      });
    }
    const projectedDelta =
      wagerVolumeUsd > 0 ? round6(wagerVolumeUsd / bcState.hourlyConfig.bcPriceUsd) : instantBcAmount;
    const limitBc = bcState.responsibleGambling.dailyWagerLimitBc;
    if (limitBc > 0 && bcState.amlCompliance.wageredTotalBc + projectedDelta > limitBc + 1e-6) {
      return res.status(403).json({
        success: false,
        error: `Responsible Gambling limit reached: Your configured budget limit is ${limitBc} $BC (current wagered: ${bcState.amlCompliance.wageredTotalBc} $BC).`,
      });
    }

    const now = Date.now();
    const eligibleFromMs = getHourFloorMs(now) + HOUR_MS;
    const lot: BcStakeLot = {
      id: `lot_wgr_${crypto.randomBytes(5).toString('hex')}`,
      source: 'wager_claim',
      amountBc: instantBcAmount,
      stakedAt: new Date(now).toISOString(),
      eligibleFromIso: new Date(eligibleFromMs).toISOString(),
      eligibleFromMs,
    };

    bcState.stakedLots.unshift(lot);
    const wageredBcDelta =
      wagerVolumeUsd > 0
        ? round6(wagerVolumeUsd / bcState.hourlyConfig.bcPriceUsd)
        : instantBcAmount;
    bcState.amlCompliance.wageredTotalBc = round6(
      bcState.amlCompliance.wageredTotalBc + wageredBcDelta
    );
    pushActivity({
      type: 'wager_claim_autostake',
      label:
        wagerVolumeUsd > 0
          ? `Wager & Earn Instant $BC ($${wagerVolumeUsd.toLocaleString()} wagered · Auto-staked)`
          : 'Wager & Earn Instant $BC (Auto-staked when claimed)',
      amountBc: instantBcAmount,
      autoStaked: true,
    });
    persistBcState();

    return res.status(201).json({
      success: true,
      autoStaked: true,
      lot,
      message: `Claimed ${instantBcAmount} $BC from wagering — automatically staked to the Staking Pool (full-hour eligible from ${lot.eligibleFromIso}).`,
      state: buildPublicState(),
    });
  });

  // 2. Deposit $BC -> Credited to available wallet (Manually stake to the Staking Pool)
  router.post('/v1/bc/deposit-sync', requireGatewayAuth, async (req: Request, res: Response) => {
    const lockErr = getActiveResponsibleLockError();
    if (lockErr) {
      return res.status(403).json({ success: false, error: lockErr });
    }
    const txSignature = String(req.body?.txSignature || '').trim();

    if (txSignature) {
      if (bcState.claimedSolTxHashes.includes(txSignature)) {
        return res.status(409).json({
          success: false,
          error: `Solana transaction "${txSignature.slice(0, 14)}..." has already been credited to your $BC wallet.`,
        });
      }

      const solNet = getNetworkConfig('sol-bc');
      if (!solNet) {
        return res.status(500).json({ success: false, error: 'Solana BC network config unavailable.' });
      }

      const expectedRecipient = req.body?.expectedRecipient
        ? String(req.body.expectedRecipient).trim()
        : undefined;

      const verification = await verifyOnChainUsdtTransaction({
        network: solNet,
        txHash: txSignature,
        expectedRecipient,
        minAmountUsdt: MIN_BC_DEPOSIT,
      });

      if (!verification.verified || !verification.amountUsdt) {
        return res.status(422).json({
          success: false,
          verification,
          error: verification.message || 'On-chain Solana $BC deposit could not be verified.',
        });
      }

      bcState.claimedSolTxHashes.unshift(verification.txHash);
      bcState.walletBcAvailable = round6(bcState.walletBcAvailable + verification.amountUsdt);
      bcState.amlCompliance.depositedTotalBc = round6(
        bcState.amlCompliance.depositedTotalBc + verification.amountUsdt
      );
      pushActivity({
        type: 'deposit_bc',
        label: `On-Chain Solana $BC Deposit verified (${verification.txHash.slice(0, 10)}...)`,
        amountBc: verification.amountUsdt,
        autoStaked: false,
        txHash: verification.txHash,
      });
      persistBcState();

      return res.json({
        success: true,
        autoStaked: false,
        creditedBc: verification.amountUsdt,
        verification,
        message: `Deposited ${verification.amountUsdt} $BC to your available balance. Click "Stake to Pool" to stake manually.`,
        state: buildPublicState(),
      });
    }

    const amountBc = round6(Number(req.body?.amountBc) || 0);
    if (!Number.isFinite(amountBc) || amountBc < MIN_BC_DEPOSIT) {
      return res.status(400).json({
        success: false,
        error: `Transfers below ${MIN_BC_DEPOSIT} BC will not be credited.`,
      });
    }

    bcState.walletBcAvailable = round6(bcState.walletBcAvailable + amountBc);
    bcState.amlCompliance.depositedTotalBc = round6(
      bcState.amlCompliance.depositedTotalBc + amountBc
    );
    pushActivity({
      type: 'deposit_bc',
      label: `Deposited ${amountBc} $BC (Ready for manual staking)`,
      amountBc,
      autoStaked: false,
    });
    persistBcState();

    return res.status(201).json({
      success: true,
      autoStaked: false,
      creditedBc: amountBc,
      message: `Deposited ${amountBc} $BC into available balance. Manually stake to the Staking Pool when ready.`,
      state: buildPublicState(),
    });
  });

  // 3. Trade for $BC -> Credited to available wallet (Manually stake to the Staking Pool)
  router.post('/v1/bc/trade', requireGatewayAuth, (req: Request, res: Response) => {
    const lockErr = getActiveResponsibleLockError();
    if (lockErr) {
      return res.status(403).json({ success: false, error: lockErr });
    }
    const payCurrency = String(req.body?.payCurrency || 'USDT').toUpperCase();
    const payAmount = round6(Number(req.body?.payAmount) || 0);

    if (!Number.isFinite(payAmount) || payAmount <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Enter a valid trade amount greater than 0.',
      });
    }
    if (payCurrency !== 'USDT' && payCurrency !== 'BDT' && payCurrency !== 'SOL') {
      return res.status(400).json({
        success: false,
        error: 'Supported trade pairs are USDT, BDT, or SOL.',
      });
    }

    const { bcPriceUsd, bdtPerUsd } = bcState.hourlyConfig;
    const solUsd = 185;
    let usdValue = payAmount;
    if (payCurrency === 'BDT') usdValue = payAmount / bdtPerUsd;
    else if (payCurrency === 'SOL') usdValue = payAmount * solUsd;

    const receivedBc = round6(usdValue / bcPriceUsd);
    if (receivedBc <= 0) {
      return res.status(400).json({ success: false, error: 'Trade output is too small.' });
    }

    bcState.walletBcAvailable = round6(bcState.walletBcAvailable + receivedBc);
    bcState.amlCompliance.depositedTotalBc = round6(
      bcState.amlCompliance.depositedTotalBc + receivedBc
    );
    pushActivity({
      type: 'trade_bc',
      label: `BCSwap: Traded ${payAmount} ${payCurrency} → ${receivedBc.toLocaleString('en-US', { maximumFractionDigits: 2 })} $BC`,
      amountBc: receivedBc,
      autoStaked: false,
    });
    persistBcState();

    return res.status(201).json({
      success: true,
      autoStaked: false,
      receivedBc,
      payCurrency,
      payAmount,
      message: `Traded ${payAmount} ${payCurrency} for ${receivedBc} $BC. Manually stake to the Staking Pool to earn hourly BCD.`,
      state: buildPublicState(),
    });
  });

  // 4. Manually stake $BC to the Staking Pool
  router.post('/v1/bc/stake', requireGatewayAuth, (req: Request, res: Response) => {
    const rawAmount = req.body?.stakeAll ? bcState.walletBcAvailable : Number(req.body?.amountBc) || 0;
    const amountBc = round6(rawAmount);
    const source: BcAcquisitionSource =
      req.body?.source === 'trade' ? 'trade' : 'deposit';

    if (!Number.isFinite(amountBc) || amountBc <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Enter a valid $BC amount to stake.',
      });
    }
    if (amountBc > bcState.walletBcAvailable + 1e-6) {
      return res.status(400).json({
        success: false,
        error: `Insufficient available $BC balance (available: ${bcState.walletBcAvailable} $BC).`,
      });
    }

    const actualStake = Math.min(amountBc, bcState.walletBcAvailable);
    const now = Date.now();
    const eligibleFromMs = getHourFloorMs(now) + HOUR_MS;
    const lot: BcStakeLot = {
      id: `lot_man_${crypto.randomBytes(5).toString('hex')}`,
      source,
      amountBc: round6(actualStake),
      stakedAt: new Date(now).toISOString(),
      eligibleFromIso: new Date(eligibleFromMs).toISOString(),
      eligibleFromMs,
    };

    bcState.walletBcAvailable = round6(Math.max(0, bcState.walletBcAvailable - actualStake));
    bcState.stakedLots.unshift(lot);
    pushActivity({
      type: 'manual_stake',
      label: `Manually staked ${lot.amountBc} $BC to Staking Pool`,
      amountBc: lot.amountBc,
      autoStaked: false,
    });
    persistBcState();

    return res.status(201).json({
      success: true,
      lot,
      message: `Manually staked ${lot.amountBc} $BC. Tokens staked for a full hour start earning hourly BCD from ${lot.eligibleFromIso}.`,
      state: buildPublicState(),
    });
  });

  // 5. Unstake $BC back to available balance
  router.post('/v1/bc/unstake', requireGatewayAuth, (req: Request, res: Response) => {
    const totalStaked = round6(bcState.stakedLots.reduce((s, l) => s + l.amountBc, 0));
    const requested = req.body?.unstakeAll ? totalStaked : round6(Number(req.body?.amountBc) || 0);
    if (!Number.isFinite(requested) || requested <= 0) {
      return res.status(400).json({ success: false, error: 'Enter a valid $BC amount to unstake.' });
    }
    if (requested > totalStaked + 1e-6) {
      return res.status(400).json({
        success: false,
        error: `Cannot unstake ${requested} $BC (staked: ${totalStaked} $BC).`,
      });
    }

    let remaining = Math.min(requested, totalStaked);
    const updatedLots: BcStakeLot[] = [];
    // Deduct from newest lots first so oldest full-hour lots stay intact when partially unstaking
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
          amountBc: round6(lot.amountBc - remaining),
        });
        remaining = 0;
      }
    }

    const unstaked = round6(Math.min(requested, totalStaked));
    bcState.stakedLots = updatedLots;
    bcState.walletBcAvailable = round6(bcState.walletBcAvailable + unstaked);
    pushActivity({
      type: 'unstake_bc',
      label: `Unstaked ${unstaked} $BC back to available balance`,
      amountBc: unstaked,
    });
    persistBcState();

    return res.json({
      success: true,
      unstakedBc: unstaked,
      message: `Unstaked ${unstaked} $BC back to your available wallet.`,
      state: buildPublicState(),
    });
  });

  // 6. Hourly Settlement Evaluation (enforces full-hour rule)
  router.post('/v1/bc/settle-hour', requireGatewayAuth, (req: Request, res: Response) => {
    const advanceOneFullHour = Boolean(req.body?.advanceOneFullHour);
    const now = Date.now();
    const currentFloor = getHourFloorMs(now);

    if (advanceOneFullHour) {
      // Simulate 1 full UTC hour passing so staked lots age by 60 minutes
      bcState.stakedLots = bcState.stakedLots.map((lot) => {
        const shiftedMs = lot.eligibleFromMs - HOUR_MS;
        return {
          ...lot,
          eligibleFromMs: shiftedMs,
          eligibleFromIso: new Date(shiftedMs).toISOString(),
        };
      });
    }

    const eligibleBc = round6(
      bcState.stakedLots
        .filter((lot) => lot.eligibleFromMs <= currentFloor)
        .reduce((sum, lot) => sum + lot.amountBc, 0)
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
        message:
          totalStaked > 0
            ? `${totalStaked} $BC is staked mid-hour and not yet counted. Only tokens staked for the full hour are counted.`
            : 'No full-hour staked $BC available for settlement yet.',
        state: buildPublicState(),
      });
    }

    const { sharedPoolBcd, userBcd } = computeHourlyRewardBcd(eligibleBc);
    bcState.bcdUnclaimed = round6(bcState.bcdUnclaimed + userBcd);
    const settlement: BcHourlySettlement = {
      id: `bc_settle_${crypto.randomBytes(5).toString('hex')}`,
      hourWindowLabel: formatHourWindowLabel(currentFloor),
      settledAt: new Date().toISOString(),
      inHouseProfitBcd: bcState.hourlyConfig.inHouseProfitBcdPerHour,
      thirdPartyProfitBcd: bcState.hourlyConfig.thirdPartyProfitBcdPerHour,
      profitSharePercent: PROFIT_SHARE_PERCENT,
      sharedPoolBcd,
      eligibleStakedBc: eligibleBc,
      totalPoolStakedBc: bcState.hourlyConfig.totalPoolStakedBc,
      bcdEarned: userBcd,
      mode: advanceOneFullHour ? 'advance_hour' : 'manual_cycle',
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
      state: buildPublicState(),
    });
  });

  // 7. Claim BCD Anytime (stake keeps earning!)
  router.post('/v1/bc/claim-bcd', requireGatewayAuth, (req: Request, res: Response) => {
    if (bcState.bcdUnclaimed <= 0) {
      return res.status(400).json({
        success: false,
        error: 'No unclaimed BCD earnings available yet. Earnings settle hourly for full-hour staked $BC.',
      });
    }

    const claimedAmount = round6(bcState.bcdUnclaimed);
    bcState.bcdClaimedTotal = round6(bcState.bcdClaimedTotal + claimedAmount);
    bcState.bcdUnclaimed = 0;

    const stakedRemaining = round6(bcState.stakedLots.reduce((s, l) => s + l.amountBc, 0));
    const claimId = `bcd_clm_${crypto.randomBytes(5).toString('hex')}`;
    const customerEmail = String(req.body?.customerEmail || 'customer@example.com').trim();

    pushActivity({
      type: 'claim_bcd',
      label: `Claimed ${claimedAmount} BCD (${stakedRemaining} $BC remains staked & earning)`,
      amountBcd: claimedAmount,
    });
    persistBcState();

    options.onClaimedBcd({
      claimId,
      amountBcd: claimedAmount,
      stakedBcRemaining: stakedRemaining,
      customerEmail,
    });

    return res.json({
      success: true,
      claimId,
      claimedBcd: claimedAmount,
      stakedBcRemaining: stakedRemaining,
      stakeKeepsEarning: true,
      message: `Claimed ${claimedAmount} BCD! Your ${stakedRemaining} $BC stake remains active and keeps earning hourly.`,
      state: buildPublicState(),
    });
  });

  // 8. Configure hourly game profit pool parameters (in-house & third-party)
  router.post('/v1/bc/pool-config', requireGatewayAuth, (req: Request, res: Response) => {
    const inHouse = Number(req.body?.inHouseProfitBcdPerHour);
    const thirdParty = Number(req.body?.thirdPartyProfitBcdPerHour);
    const totalPool = Number(req.body?.totalPoolStakedBc);

    if (Number.isFinite(inHouse) && inHouse >= 0) {
      bcState.hourlyConfig.inHouseProfitBcdPerHour = round2(inHouse);
    }
    if (Number.isFinite(thirdParty) && thirdParty >= 0) {
      bcState.hourlyConfig.thirdPartyProfitBcdPerHour = round2(thirdParty);
    }
    if (Number.isFinite(totalPool) && totalPool >= 100) {
      bcState.hourlyConfig.totalPoolStakedBc = round2(totalPool);
    }
    bcState.hourlyConfig.profitSharePercent = PROFIT_SHARE_PERCENT;
    persistBcState();

    return res.json({
      success: true,
      hourlyConfig: bcState.hourlyConfig,
      message: 'Hourly profit-share pool parameters updated (10% profit share locked).',
      state: buildPublicState(),
    });
  });

  // 9. Log gameplay wager toward 1x AML requirement
  router.post('/v1/bc/gameplay-wager', requireGatewayAuth, (req: Request, res: Response) => {
    const lockErr = getActiveResponsibleLockError();
    if (lockErr) {
      return res.status(403).json({ success: false, error: lockErr });
    }
    const wagerBc = round6(Number(req.body?.wagerBc) || 0);
    if (!Number.isFinite(wagerBc) || wagerBc <= 0 || wagerBc > 50_000_000) {
      return res.status(400).json({
        success: false,
        error: 'Enter a valid gameplay wager amount in $BC greater than 0.',
      });
    }
    const limitBc = bcState.responsibleGambling.dailyWagerLimitBc;
    if (limitBc > 0 && bcState.amlCompliance.wageredTotalBc + wagerBc > limitBc + 1e-6) {
      return res.status(403).json({
        success: false,
        error: `Responsible Gambling limit reached: Your configured budget limit is ${limitBc} $BC (current wagered: ${bcState.amlCompliance.wageredTotalBc} $BC).`,
      });
    }

    bcState.amlCompliance.wageredTotalBc = round6(
      bcState.amlCompliance.wageredTotalBc + wagerBc
    );
    pushActivity({
      type: 'gameplay_wager',
      label: `Gameplay wager recorded: ${wagerBc.toLocaleString('en-US', { maximumFractionDigits: 2 })} $BC toward 1x AML requirement`,
      amountBc: wagerBc,
    });
    persistBcState();

    return res.status(201).json({
      success: true,
      wageredTotalBc: bcState.amlCompliance.wageredTotalBc,
      message: `Recorded ${wagerBc} $BC gameplay wager (total wagered: ${bcState.amlCompliance.wageredTotalBc} $BC).`,
      state: buildPublicState(),
    });
  });

  // 10. Complete Account KYC Verification (Condition 1 for withheld withdrawals)
  router.post('/v1/bc/kyc/verify', requireGatewayAuth, (req: Request, res: Response) => {
    const fullName = String(req.body?.fullName || '').trim();
    const documentType = String(req.body?.documentType || 'National ID / Passport').trim();
    const documentNumber = String(req.body?.documentNumber || '').trim();

    if (fullName.length < 2 || documentNumber.length < 4) {
      return res.status(400).json({
        success: false,
        error: 'Provide your full legal name and a valid KYC document reference (at least 4 characters).',
      });
    }

    const maskedDoc = `${documentType} ••••${documentNumber.slice(-4)}`;
    bcState.amlCompliance.kycStatus = 'verified';
    bcState.amlCompliance.kycFullName = fullName.slice(0, 80);
    bcState.amlCompliance.kycDocumentRef = maskedDoc;
    bcState.amlCompliance.kycVerifiedAt = new Date().toISOString();

    pushActivity({
      type: 'kyc_verified',
      label: `KYC verification completed (${maskedDoc}) — eligible to process held withdrawals`,
    });
    persistBcState();

    return res.json({
      success: true,
      amlCompliance: bcState.amlCompliance,
      message: `Full KYC verification completed for ${bcState.amlCompliance.kycFullName}. Withheld withdrawals can now be processed.`,
      state: buildPublicState(),
    });
  });

  // 11. Withdraw $BC with BCSwap AML Coin-Swapping Safeguard
  router.post('/v1/bc/withdraw', requireGatewayAuth, (req: Request, res: Response) => {
    const amountBc = round6(Number(req.body?.amountBc) || 0);
    const destinationAddress = String(req.body?.destinationAddress || '').trim();

    if (!Number.isFinite(amountBc) || amountBc <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Enter a valid $BC withdrawal amount greater than 0.',
      });
    }
    if (destinationAddress.length < 16) {
      return res.status(400).json({
        success: false,
        error: 'Enter a valid Solana / wallet destination address.',
      });
    }
    if (amountBc > bcState.walletBcAvailable + 1e-6) {
      return res.status(400).json({
        success: false,
        error: `Insufficient available $BC balance (available: ${bcState.walletBcAvailable} $BC).`,
      });
    }

    const actualAmount = round6(Math.min(amountBc, bcState.walletBcAvailable));
    bcState.walletBcAvailable = round6(Math.max(0, bcState.walletBcAvailable - actualAmount));

    const isKycVerified = bcState.amlCompliance.kycStatus === 'verified';
    const has1xGameplay = bcState.amlCompliance.wageredTotalBc + 1e-6 >= actualAmount;
    const hasSwapOrDepositPattern = bcState.amlCompliance.depositedTotalBc > 0;
    const nowIso = new Date().toISOString();

    if (hasSwapOrDepositPattern && !isKycVerified && !has1xGameplay) {
      const record: BcWithdrawalRecord = {
        id: `wd_aml_${crypto.randomBytes(5).toString('hex')}`,
        amountBc: actualAmount,
        destinationAddress,
        status: 'withheld_aml',
        reason:
          'Deposits and withdrawal activity appear to be an attempt at coin swapping. Withheld under BC.GAME AML procedures until (1) full KYC verification is completed to process, or (2) 1x gameplay equivalent is achieved for refund.',
        wageredBcAtRequest: bcState.amlCompliance.wageredTotalBc,
        required1xWagerBc: actualAmount,
        createdAt: nowIso,
      };
      bcState.withdrawals.unshift(record);
      if (bcState.withdrawals.length > 100) bcState.withdrawals.length = 100;

      pushActivity({
        type: 'withdraw_withheld',
        label: `Withdrawal ${actualAmount} $BC withheld (BCSwap AML: KYC or 1x gameplay required)`,
        amountBc: actualAmount,
      });
      persistBcState();

      return res.status(202).json({
        success: true,
        withheld: true,
        withdrawal: record,
        message: `Withdrawal of ${actualAmount} $BC withheld under AML coin-swapping guidelines. Complete KYC verification to process or reach ${actualAmount} $BC (1x) gameplay to refund.`,
        state: buildPublicState(),
      });
    }

    const record: BcWithdrawalRecord = {
      id: `wd_ok_${crypto.randomBytes(5).toString('hex')}`,
      amountBc: actualAmount,
      destinationAddress,
      status: 'processed',
      reason: isKycVerified
        ? 'Processed: Account KYC verified (Condition 1 met).'
        : has1xGameplay
        ? 'Processed: 1x gameplay wager requirement satisfied (Condition 2 met).'
        : 'Processed cleanly.',
      wageredBcAtRequest: bcState.amlCompliance.wageredTotalBc,
      required1xWagerBc: actualAmount,
      createdAt: nowIso,
      resolvedAt: nowIso,
    };
    bcState.withdrawals.unshift(record);
    if (bcState.withdrawals.length > 100) bcState.withdrawals.length = 100;

    pushActivity({
      type: 'withdraw_bc',
      label: `Withdrew ${actualAmount} $BC to ${destinationAddress.slice(0, 8)}... (${isKycVerified ? 'KYC Verified' : '1x Gameplay Met'})`,
      amountBc: actualAmount,
    });
    persistBcState();

    return res.status(201).json({
      success: true,
      withheld: false,
      withdrawal: record,
      message: `Withdrawal of ${actualAmount} $BC processed successfully.`,
      state: buildPublicState(),
    });
  });

  // 12. Resolve a Withheld Withdrawal once Condition 1 (KYC) or Condition 2 (1x Gameplay Refund) is met
  router.post('/v1/bc/withdrawals/:id/resolve', requireGatewayAuth, (req: Request, res: Response) => {
    const record = bcState.withdrawals.find((w) => w.id === req.params.id);
    if (!record) {
      return res.status(404).json({ success: false, error: 'Withdrawal record not found.' });
    }
    if (record.status !== 'withheld_aml') {
      return res.status(400).json({
        success: false,
        error: `Withdrawal ${record.id} is already resolved (${record.status}).`,
      });
    }

    const resolution = String(req.body?.resolution || '');
    if (resolution !== 'process_kyc' && resolution !== 'refund_wager_1x') {
      return res.status(400).json({
        success: false,
        error: 'Specify resolution as "process_kyc" (Condition 1) or "refund_wager_1x" (Condition 2).',
      });
    }

    if (resolution === 'process_kyc') {
      if (bcState.amlCompliance.kycStatus !== 'verified') {
        return res.status(403).json({
          success: false,
          error:
            'Condition 1 not met: Complete full KYC verification before processing this withheld withdrawal.',
        });
      }
      record.status = 'released_kyc';
      record.resolvedAt = new Date().toISOString();
      record.reason = 'Condition 1 met: Account fully verified and KYC procedures completed.';
      pushActivity({
        type: 'withdraw_released_kyc',
        label: `Withheld withdrawal ${record.amountBc} $BC processed after KYC verification`,
        amountBc: record.amountBc,
      });
      persistBcState();
      return res.json({
        success: true,
        withdrawal: record,
        message: `Withdrawal of ${record.amountBc} $BC processed after full KYC verification.`,
        state: buildPublicState(),
      });
    }

    // Condition 2: Refund once gameplay equivalent to 1x the withdrawal amount is achieved
    if (bcState.amlCompliance.wageredTotalBc + 1e-6 < record.required1xWagerBc) {
      const remaining = round6(record.required1xWagerBc - bcState.amlCompliance.wageredTotalBc);
      return res.status(403).json({
        success: false,
        error: `Condition 2 not met: Achieve ${remaining} more $BC gameplay wager to reach 1x (${record.required1xWagerBc} $BC) for refund.`,
      });
    }

    record.status = 'refunded_wager_1x';
    record.resolvedAt = new Date().toISOString();
    record.reason =
      'Condition 2 met: Gameplay equivalent to 1x the withdrawal amount achieved; withdrawal refunded to available wallet.';
    bcState.walletBcAvailable = round6(bcState.walletBcAvailable + record.amountBc);
    pushActivity({
      type: 'withdraw_refunded_1x',
      label: `Withheld withdrawal ${record.amountBc} $BC refunded to wallet after 1x gameplay achieved`,
      amountBc: record.amountBc,
    });
    persistBcState();

    return res.json({
      success: true,
      withdrawal: record,
      message: `1x gameplay achieved! Withheld withdrawal of ${record.amountBc} $BC refunded to your available balance.`,
      state: buildPublicState(),
    });
  });

  // 13. Responsible Gambling: Confirm 18+ eligibility
  router.post('/v1/bc/responsible-gambling/age-confirm', requireGatewayAuth, (req: Request, res: Response) => {
    const confirmed = Boolean(req.body?.age18Confirmed);
    bcState.responsibleGambling.age18Confirmed = confirmed;
    bcState.responsibleGambling.ageConfirmedAt = confirmed ? new Date().toISOString() : undefined;
    persistBcState();

    return res.json({
      success: true,
      responsibleGambling: bcState.responsibleGambling,
      message: confirmed
        ? 'Confirmed legal gambling age (18+).'
        : '18+ restriction enforced: Underage gambling is strictly prohibited; deposits and wagers are locked.',
      state: buildPublicState(),
    });
  });

  // 14. Responsible Gambling: Set Wager Budget Limit & Marketing Preferences
  router.post('/v1/bc/responsible-gambling/limits', requireGatewayAuth, (req: Request, res: Response) => {
    const limitBc = round2(Math.max(0, Number(req.body?.dailyWagerLimitBc) || 0));
    bcState.responsibleGambling.dailyWagerLimitBc = limitBc;
    if (typeof req.body?.marketingOptOut === 'boolean') {
      bcState.responsibleGambling.marketingOptOut = req.body.marketingOptOut;
    }
    persistBcState();

    return res.json({
      success: true,
      responsibleGambling: bcState.responsibleGambling,
      message:
        limitBc > 0
          ? `Responsible Gambling wager budget set to ${limitBc.toLocaleString()} $BC.`
          : 'Responsible Gambling wager budget limit cleared.',
      state: buildPublicState(),
    });
  });

  // 15. Responsible Gambling: Activate 7-Day Cooling-Off, Minimum 6-Month Self-Exclusion, or Support Review
  router.post('/v1/bc/responsible-gambling/lock', requireGatewayAuth, (req: Request, res: Response) => {
    const action = String(req.body?.action || '');
    if (action === 'cooling_off_7d') {
      const until = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();
      bcState.responsibleGambling.status = 'cooling_off_7d';
      bcState.responsibleGambling.lockedUntilIso = until;
      persistBcState();
      return res.json({
        success: true,
        responsibleGambling: bcState.responsibleGambling,
        message: `7-day cooling-off period activated until ${new Date(until).toLocaleDateString()}. Wagering and deposits are paused.`,
        state: buildPublicState(),
      });
    }

    if (action === 'self_excluded_6m') {
      const until = new Date(Date.now() + 180 * 24 * 3600 * 1000).toISOString();
      bcState.responsibleGambling.status = 'self_excluded_6m';
      bcState.responsibleGambling.lockedUntilIso = until;
      bcState.responsibleGambling.marketingOptOut = true;
      persistBcState();
      return res.json({
        success: true,
        responsibleGambling: bcState.responsibleGambling,
        message: `Self-exclusion activated for minimum 6 months (until ${new Date(until).toLocaleDateString()}). Account is locked and no promotional material will be sent.`,
        state: buildPublicState(),
      });
    }

    if (action === 'support_review_unlock') {
      const note = String(req.body?.supportTicketNote || '').trim();
      if (note.length < 6) {
        return res.status(400).json({
          success: false,
          error: 'Customer Support confirmation note (6+ characters) is required to review an active lock.',
        });
      }
      bcState.responsibleGambling.status = 'active';
      bcState.responsibleGambling.lockedUntilIso = undefined;
      persistBcState();
      return res.json({
        success: true,
        responsibleGambling: bcState.responsibleGambling,
        message: 'Responsible Gambling lock updated via Customer Support review.',
        state: buildPublicState(),
      });
    }

    return res.status(400).json({
      success: false,
      error: 'Specify action as "cooling_off_7d", "self_excluded_6m", or "support_review_unlock".',
    });
  });

  // 16. Responsible Gambling: Save Quick Check & GA 20-Question Self-Assessment Score
  router.post('/v1/bc/responsible-gambling/assessment', requireGatewayAuth, (req: Request, res: Response) => {
    const quickYes = Math.max(0, Math.min(6, Math.round(Number(req.body?.quickAssessmentYesCount) || 0)));
    const ga20Yes = Math.max(0, Math.min(20, Math.round(Number(req.body?.ga20YesCount) || 0)));
    bcState.responsibleGambling.quickAssessmentYesCount = quickYes;
    bcState.responsibleGambling.ga20YesCount = ga20Yes;
    bcState.responsibleGambling.lastAssessmentAt = new Date().toISOString();
    persistBcState();

    const highRisk = ga20Yes >= 7 || quickYes >= 4;
    return res.json({
      success: true,
      highRisk,
      responsibleGambling: bcState.responsibleGambling,
      message: highRisk
        ? `Assessment saved (${ga20Yes}/20 GA-20 YES · ${quickYes}/6 Quick Check YES): 7+ YES answers suggest seeking support or activating 6-month self-exclusion.`
        : `Assessment saved (${ga20Yes}/20 GA-20 YES · ${quickYes}/6 Quick Check YES). Keep playing strictly within disposable limits.`,
      state: buildPublicState(),
    });
  });

  return router;
}
