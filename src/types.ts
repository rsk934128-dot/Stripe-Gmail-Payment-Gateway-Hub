export interface StripeConfig {
  publishableKey: string;
  hasServerSecretKey: boolean;
}

export interface StripeKeyStatus {
  success: boolean;
  message?: string;
  error?: string;
  livemode?: boolean | string;
  mode?: string;
  accountId?: string;
  businessName?: string;
  defaultCurrency?: string;
  available?: Array<{ amount: number; currency: string }>;
  pending?: Array<{ amount: number; currency: string }>;
  verifiedAt?: string;
}

export interface PaymentSimulationResult {
  paymentIntentId: string;
  clientSecret: string;
  amount: number;
  currency: string;
  customerEmail: string;
  description: string;
  status: 'succeeded' | 'requires_action' | 'failed' | 'processing';
  failureReason?: string;
  createdAt: string;
  receiptSent?: boolean;
  receiptMessageId?: string;
  isSimulation?: boolean;
}

export interface SubscriptionItem {
  id: string;
  customerId: string;
  customerEmail: string;
  planName: string;
  priceId: string;
  amount: number;
  currency: string;
  interval: 'month' | 'year';
  status: 'active' | 'past_due' | 'canceled' | 'trialing';
  createdAt: string;
  latestInvoiceId?: string;
}

export interface WebhookEventRecord {
  id: string;
  type: string;
  timestamp: string;
  source: 'simulated' | 'incoming' | 'manual';
  data: any;
  status: 'delivered' | 'failed' | 'pending';
  httpStatus?: number;
}

export interface ApiEventLog {
  id: string;
  timestamp: string;
  isoDate: string;
  method: string;
  endpoint: string;
  statusCode: number;
  durationMs: number;
  status: 'success' | 'failure';
  eventType: string;
  source: 'api' | 'webhook' | 'stripe' | 'simulation' | 'client';
  requestBody?: any;
  requestHeaders?: Record<string, any>;
  responseBody?: any;
  error?: string | null;
}

export interface PaymentIntentLogItem {
  id: string; // pi_...
  amount: number; // e.g. 25.00
  amountRaw: number; // e.g. 2500
  currency: string; // e.g. 'USD'
  status: 'succeeded' | 'requires_payment_method' | 'canceled' | 'requires_action' | 'processing' | string;
  isSuccess: boolean;
  isFailed: boolean;
  created: number; // unix timestamp in seconds
  createdAt: string; // ISO date
  timestamp: string; // formatted time e.g. 10:24:12 AM
  dateFormatted: string; // formatted date e.g. Oct 12, 2026
  customerEmail?: string;
  customerName?: string;
  paymentMethodType?: string; // 'card', 'link', etc.
  cardBrand?: string; // 'visa', 'mastercard', etc.
  cardLast4?: string;
  description?: string;
  lastPaymentError?: {
    code?: string;
    message?: string;
    declineCode?: string;
    type?: string;
  };
  metadata?: Record<string, string>;
  receiptUrl?: string;
  clientSecret?: string;
  livemode?: boolean;
  rawResponse?: any;
}

export interface TransactionLogsSummary {
  totalCount: number;
  succeededCount: number;
  failedCount: number;
  processingCount: number;
  totalVolumeUsd: number;
  failedVolumeUsd: number;
  successRate: number;
}

export interface DailyTrendPoint {
  date: string; // '2026-10-12'
  label: string; // 'Oct 12'
  dayNumber: number; // 12
  successfulVolume: number; // e.g. 320.50
  failedVolume: number; // e.g. 45.00
  successfulCount: number; // e.g. 8
  failedCount: number; // e.g. 2
  totalVolume: number; // e.g. 365.50
  totalCount: number; // e.g. 10
  successRate: number; // percentage 0-100
}

export interface TrendSummary {
  total30DaySuccessfulVolume: number;
  total30DayFailedVolume: number;
  total30DayVolume: number;
  avgDailyVolume: number;
  peakDay: { date: string; label: string; volume: number };
  failureRate30Day: number;
  total30DayCount: number;
  successfulCount: number;
  failedCount: number;
}

export interface TransactionLogsApiResponse {
  success: boolean;
  source: 'stripe_api' | 'session_store';
  data: PaymentIntentLogItem[];
  summary: TransactionLogsSummary;
  trend30Days?: DailyTrendPoint[];
  trendSummary?: TrendSummary;
  timestamp: string;
  error?: string;
}

export interface RateLimitHistoryPoint {
  second: number;
  timestamp: number;
  label: string;
  count: number;
  limit: number;
}

export interface StripeHeaderTelemetry {
  active: boolean;
  headerSource: 'stripe_live_headers' | 'stripe_api_probe' | 'simulation' | 'error';
  endpoint: string;
  httpStatus: number;
  latencyMs: number;
  polledAt: string;
  requestId?: string | null;
  stripeVersion?: string | null;
  rateLimitHeaderLimit?: number | null;
  rateLimitHeaderRemaining?: number | null;
  rateLimitHeaderReset?: string | null;
  retryAfter?: string | null;
  shouldRetry?: string | null;
  headers: Record<string, string>;
  error?: string | null;
}

export interface RateLimitStatus {
  success: boolean;
  currentPerSecond: number;
  limitPerSecond: number;
  requestsRemainingPerSecond: number;
  currentPerMinute: number;
  limitPerMinute: number;
  requestsRemainingPerMinute: number;
  hourlyUsage: number;
  totalRequestsTracked: number;
  rateUsagePercentSec: number;
  rateUsagePercentMin: number;
  status: 'healthy' | 'elevated' | 'critical' | 'throttled';
  statusMessage: string;
  estimatedResetMs: number;
  mode: 'test' | 'live';
  isLiveMode: boolean;
  safetyGuardActive: boolean;
  recentHistory: RateLimitHistoryPoint[];
  stripeProbe?: StripeHeaderTelemetry;
  lastUpdated: string;
}

export interface ExchangeRatesResponse {
  success: boolean;
  base: string;
  rates: Record<string, number>;
  source: 'live_api' | 'cached' | 'fallback';
  fetchedAt: string;
  nextUpdateUtc?: string;
}

export interface SystemHealthMemory {
  heapUsedMb: number;
  heapTotalMb: number;
  rssMb: number;
  externalMb: number;
  heapPercent: number;
}

export interface SystemHealthTraffic {
  totalRequests: number;
  successful: number;
  clientErrors: number;
  serverErrors: number;
  successRate: number;
}

export interface SystemHealthLatency {
  avgMs: number;
  minMs: number;
  maxMs: number;
  p95Ms: number;
}

export interface SystemHealthBottleneck {
  category: 'memory' | 'latency' | 'errors' | 'concurrency';
  severity: 'optimal' | 'warning' | 'critical';
  title: string;
  description: string;
  actionableTip: string;
}

export interface SystemHealthDiagnostics {
  score: number;
  status: 'optimal' | 'healthy' | 'degraded' | 'bottleneck_detected';
  bottlenecks: SystemHealthBottleneck[];
}

export interface EndpointHealthMetric {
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

export interface LatencyHistoryPoint {
  id: string;
  timestamp: string;
  timeLabel: string;
  endpoint: string;
  method: string;
  statusCode: number;
  durationMs: number;
  status: 'fast' | 'normal' | 'slow' | 'critical';
}

export interface MemoryHistoryPoint {
  timestamp: string;
  timeLabel: string;
  heapUsedMb: number;
  heapTotalMb: number;
  rssMb: number;
  externalMb: number;
  heapPercent: number;
}

export interface SystemHealthResponse {
  success: boolean;
  uptimeSeconds: number;
  serverStartTime: string;
  environment: {
    nodeVersion: string;
    platform: string;
    arch: string;
    pid: number;
    isProduction: boolean;
  };
  memory: SystemHealthMemory;
  traffic: SystemHealthTraffic;
  latency: SystemHealthLatency;
  diagnostics: SystemHealthDiagnostics;
  recentLatencyHistory: LatencyHistoryPoint[];
  memoryHistory: MemoryHistoryPoint[];
  endpoints: EndpointHealthMetric[];
  timestamp: string;
}

export interface UsdtNetworkMeta {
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
  explorerTxBase: string;
  explorerAddressBase: string;
}

export interface CustomGatewayKeyMeta {
  id: string;
  name: string;
  mode: 'live' | 'test';
  maskedKey: string;
  createdAt: string;
  lastUsedAt: string | null;
  requestCount: number;
}

export interface MerchantUsdtWallets {
  tronAddress: string;
  evmAddress: string;
  btcAddress: string;
  solAddress: string;
  defaultWebhookUrl: string;
}

export interface UsdtInvoiceItem {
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

export interface UsdtVerificationResponse {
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

export type BdtDepositMethodId = 'NAGAD' | 'BKASH' | 'BKASH1';

export interface BdtDepositMethodMeta {
  id: BdtDepositMethodId;
  name: string;
  nameBn: string;
  channelLabel: string;
  minAmountBdt: number;
  maxAmountBdt: number;
  bonusMultiplier: number;
  accentColor: string;
  configuredNumber: string;
  guidelines: string[];
  guidelinesBn: string[];
}

export interface MerchantBdtConfig {
  nagadNumber: string;
  bkashNumber: string;
  bkash1Number: string;
  bonusMultiplier: number;
  defaultWebhookUrl: string;
}

export interface BdtDepositOrder {
  id: string;
  orderId: string;
  currency: 'BDT';
  method: BdtDepositMethodId;
  methodName: string;
  recipientNumber: string;
  amountBdt: number;
  extraBonusBdt: number;
  totalCreditBdt: number;
  transferredAmountBdt?: number;
  senderNumber?: string;
  trxId?: string;
  customerName?: string;
  customerEmail: string;
  guidelineAcknowledged: boolean;
  status: 'awaiting_transfer' | 'credited' | 'amount_mismatch' | 'rejected';
  failureReason?: string;
  webhookStatus?: 'not_configured' | 'delivered' | 'failed' | 'blocked_ssrf';
  createdAt: string;
  confirmedAt?: string;
}

export type BcAcquisitionSource = 'wager_claim' | 'deposit' | 'trade';

export interface BcStakeLot {
  id: string;
  source: BcAcquisitionSource;
  amountBc: number;
  stakedAt: string;
  eligibleFromIso: string;
  eligibleFromMs: number;
  isFullHourEligible: boolean;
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

export interface BcAmlComplianceState {
  kycStatus: 'unverified' | 'verified';
  kycFullName?: string;
  kycDocumentRef?: string;
  kycVerifiedAt?: string;
  depositedTotalBc: number;
  wageredTotalBc: number;
  policyNote: string;
}

export interface BcResponsibleGamblingState {
  age18Confirmed: boolean;
  ageConfirmedAt?: string;
  status: 'active' | 'cooling_off_7d' | 'self_excluded_6m';
  lockedUntilIso?: string;
  marketingOptOut: boolean;
  dailyWagerLimitBc: number;
  quickAssessmentYesCount: number;
  ga20YesCount: number;
  lastAssessmentAt?: string;
}

export interface BcTokenStateResponse {
  success: boolean;
  tokenSymbol: 'BC';
  rewardSymbol: 'BCD';
  solDepositAddress: string;
  bcMintAddress: string;
  minDepositBc: number;
  walletBcAvailable: number;
  totalStakedBc: number;
  fullHourEligibleBc: number;
  pendingNextHourBc: number;
  bcdUnclaimed: number;
  bcdClaimedTotal: number;
  currentHourFloorIso: string;
  nextSettlementIso: string;
  secondsUntilNextHour: number;
  hourlyConfig: {
    totalPoolStakedBc: number;
    inHouseProfitBcdPerHour: number;
    thirdPartyProfitBcdPerHour: number;
    profitSharePercent: number;
    bcPriceUsd: number;
    bdtPerUsd: number;
  };
  projectedNextHourBcd: number;
  stakedLots: BcStakeLot[];
  hourlySettlements: BcHourlySettlement[];
  activities: BcActivityItem[];
  amlCompliance: BcAmlComplianceState;
  withdrawals: BcWithdrawalRecord[];
  responsibleGambling: BcResponsibleGamblingState;
}


