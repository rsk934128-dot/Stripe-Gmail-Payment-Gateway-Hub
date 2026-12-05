import express, { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {
  authenticateGatewayRequest,
  dispatchSignedWebhook,
  validateSafePublicWebhookUrl,
} from './server-usdt';

export type BdtDepositMethodId = 'NAGAD' | 'BKASH' | 'BKASH1';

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

export interface VerifiedBdtDepositCallback {
  depositId: string;
  orderId: string;
  method: BdtDepositMethodId;
  amountBdt: number;
  extraBonusBdt: number;
  totalCreditBdt: number;
  trxId: string;
  senderNumber: string;
  recipientNumber: string;
  customerEmail: string;
}

const MIN_BDT_DEPOSIT = 100;
const MAX_BDT_DEPOSIT = 50000;
const DEFAULT_BONUS_MULTIPLIER = 2.2; // 150 BDT -> Extra +BDT 330.00
const BD_MOBILE_REGEX = /^01[3-9]\d{8}$/;
const BDT_TRX_ID_REGEX = /^[A-Za-z0-9]{6,20}$/;

const BDT_REGISTRY_PATH = path.resolve(process.cwd(), '.bdt-gateway-registry.json');

interface PersistedBdtShape {
  config: MerchantBdtConfig;
  deposits: BdtDepositOrder[];
}

const bdtConfig: MerchantBdtConfig = {
  nagadNumber: process.env.MERCHANT_NAGAD_NUMBER || '',
  bkashNumber: process.env.MERCHANT_BKASH_NUMBER || '',
  bkash1Number: process.env.MERCHANT_BKASH1_NUMBER || '',
  bonusMultiplier: DEFAULT_BONUS_MULTIPLIER,
  defaultWebhookUrl: process.env.CUSTOM_GATEWAY_WEBHOOK_URL || '',
};

const bdtDeposits: BdtDepositOrder[] = [];

function normalizeBdPhone(raw: string): string {
  const digits = String(raw || '').replace(/[\s-]/g, '').trim();
  if (digits.startsWith('+8801') && digits.length === 14) {
    return `0${digits.slice(4)}`;
  }
  if (digits.startsWith('8801') && digits.length === 13) {
    return `0${digits.slice(3)}`;
  }
  return digits;
}

function roundBdt(value: number): number {
  return Math.round(value * 100) / 100;
}

function loadBdtRegistry() {
  try {
    if (!fs.existsSync(BDT_REGISTRY_PATH)) return;
    const raw = fs.readFileSync(BDT_REGISTRY_PATH, 'utf8');
    if (!raw.trim()) return;
    const parsed = JSON.parse(raw) as Partial<PersistedBdtShape>;
    if (parsed.config) {
      if (typeof parsed.config.nagadNumber === 'string') {
        bdtConfig.nagadNumber = parsed.config.nagadNumber;
      }
      if (typeof parsed.config.bkashNumber === 'string') {
        bdtConfig.bkashNumber = parsed.config.bkashNumber;
      }
      if (typeof parsed.config.bkash1Number === 'string') {
        bdtConfig.bkash1Number = parsed.config.bkash1Number;
      }
      if (
        typeof parsed.config.bonusMultiplier === 'number' &&
        Number.isFinite(parsed.config.bonusMultiplier) &&
        parsed.config.bonusMultiplier >= 0 &&
        parsed.config.bonusMultiplier <= 10
      ) {
        bdtConfig.bonusMultiplier = parsed.config.bonusMultiplier;
      }
      if (typeof parsed.config.defaultWebhookUrl === 'string') {
        bdtConfig.defaultWebhookUrl = parsed.config.defaultWebhookUrl;
      }
    }
    if (Array.isArray(parsed.deposits)) {
      bdtDeposits.splice(0, bdtDeposits.length, ...parsed.deposits.slice(0, 200));
    }
  } catch (err) {
    console.warn('Unable to load BDT gateway registry:', (err as any)?.message || err);
  }
}

function persistBdtRegistry() {
  try {
    const payload: PersistedBdtShape = {
      config: bdtConfig,
      deposits: bdtDeposits.slice(0, 200),
    };
    fs.writeFileSync(BDT_REGISTRY_PATH, JSON.stringify(payload, null, 2), { mode: 0o600 });
  } catch (err) {
    console.warn('Unable to persist BDT gateway registry:', (err as any)?.message || err);
  }
}

loadBdtRegistry();

function getMethodCatalog() {
  return [
    {
      id: 'NAGAD' as BdtDepositMethodId,
      name: 'NAGAD',
      nameBn: 'নগদ (NAGAD)',
      channelLabel: 'Send Money / Cash Out',
      minAmountBdt: MIN_BDT_DEPOSIT,
      maxAmountBdt: MAX_BDT_DEPOSIT,
      bonusMultiplier: bdtConfig.bonusMultiplier,
      accentColor: '#F97316',
      configuredNumber: bdtConfig.nagadNumber,
      guidelines: [
        'Copy the Nagad receiving number and exact Order ID before initiating payment.',
        'Transfer the exact submission amount in BDT via Nagad Send Money or Cash Out.',
        'Submit your Nagad TrxID and sender number once; each Order ID can only be used once.',
      ],
      guidelinesBn: [
        'পেমেন্ট পাঠানোর আগে নগদ রিসিভিং নম্বর ও সঠিক Order ID কপি করুন।',
        'নগদ অ্যাপ থেকে ঠিক নির্ধারিত BDT পরিমাণ Send Money বা Cash Out করুন।',
        'নগদ TrxID ও সেন্ডার নম্বর একবারই সাবমিট করুন; প্রতিটি Order ID শুধুমাত্র একবার ব্যবহারযোগ্য।',
      ],
    },
    {
      id: 'BKASH' as BdtDepositMethodId,
      name: 'BKASH',
      nameBn: 'বিকাশ (BKASH)',
      channelLabel: 'Send Money / Payment',
      minAmountBdt: MIN_BDT_DEPOSIT,
      maxAmountBdt: MAX_BDT_DEPOSIT,
      bonusMultiplier: bdtConfig.bonusMultiplier,
      accentColor: '#E2136E',
      configuredNumber: bdtConfig.bkashNumber,
      guidelines: [
        'Copy the bKash receiving number and exact Order ID shown on the deposit slip.',
        'Send the exact BDT submission amount from your bKash wallet without rounding.',
        'Enter the 8–12 character bKash TrxID to confirm; never reuse an Order ID.',
      ],
      guidelinesBn: [
        'ডিপোজিট স্লিপের বিকাশ রিসিভিং নম্বর ও Order ID কপি করে নিন।',
        'বিকাশ থেকে সাবমিশন অ্যামাউন্টের সাথে হুবহু মিল রেখে BDT পাঠান।',
        'ভেরিফাই করতে বিকাশ TrxID দিন; একই Order ID কখনোই দ্বিতীয়বার ব্যবহার করবেন না।',
      ],
    },
    {
      id: 'BKASH1' as BdtDepositMethodId,
      name: 'BKASH1',
      nameBn: 'বিকাশ ১ (BKASH1)',
      channelLabel: 'Merchant Express Channel 1',
      minAmountBdt: MIN_BDT_DEPOSIT,
      maxAmountBdt: MAX_BDT_DEPOSIT,
      bonusMultiplier: bdtConfig.bonusMultiplier,
      accentColor: '#BE185D',
      configuredNumber: bdtConfig.bkash1Number,
      guidelines: [
        'Use bKash Channel 1 (BKASH1) receiving number and include your unique Order ID reference.',
        'Transfer amount must strictly match the submitted BDT deposit amount.',
        'Confirm immediately with your bKash TrxID following the channel guideline.',
      ],
      guidelinesBn: [
        'bKash Channel 1 (BKASH1) নম্বরে পেমেন্ট পাঠিয়ে ইউনিক Order ID রেফারেন্স দিন।',
        'ট্রান্সফারকৃত টাকা অবশ্যই আপনার সাবমিট করা BDT পরিমাণের সাথে মিলতে হবে।',
        'গাইডলাইন অনুসরণ করে সঠিক TrxID দিয়ে ডিপোজিট কনফার্ম করুন।',
      ],
    },
  ];
}

function getConfiguredNumberForMethod(method: BdtDepositMethodId): string {
  if (method === 'NAGAD') return bdtConfig.nagadNumber;
  if (method === 'BKASH') return bdtConfig.bkashNumber;
  return bdtConfig.bkash1Number;
}

export function createBdtDepositRouter(options: {
  onVerifiedBdtDeposit: (deposit: VerifiedBdtDepositCallback) => void;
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

  router.get('/custom-gateway/bdt-methods', (_req: Request, res: Response) => {
    return res.json({
      success: true,
      currency: 'BDT',
      minAmountBdt: MIN_BDT_DEPOSIT,
      maxAmountBdt: MAX_BDT_DEPOSIT,
      bonusMultiplier: bdtConfig.bonusMultiplier,
      rules: [
        'Your transfer amount has to MATCH the submission amount.',
        'Each Order ID can ONLY be used once to avoid duplicates.',
        'Please follow the deposit guideline to make deposit, otherwise your deposit will be missing.',
      ],
      methods: getMethodCatalog(),
    });
  });

  router.get('/custom-gateway/bdt-config', (_req: Request, res: Response) => {
    return res.json({
      success: true,
      config: bdtConfig,
    });
  });

  router.post('/custom-gateway/bdt-config', (req: Request, res: Response) => {
    const nagadNumber = normalizeBdPhone(String(req.body?.nagadNumber || ''));
    const bkashNumber = normalizeBdPhone(String(req.body?.bkashNumber || ''));
    const bkash1Number = normalizeBdPhone(String(req.body?.bkash1Number || ''));
    const defaultWebhookUrl = String(req.body?.defaultWebhookUrl || '').trim();
    const rawMultiplier = req.body?.bonusMultiplier;
    const parsedMultiplier =
      rawMultiplier !== undefined && rawMultiplier !== ''
        ? Number(rawMultiplier)
        : bdtConfig.bonusMultiplier;

    if (nagadNumber && !BD_MOBILE_REGEX.test(nagadNumber)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid NAGAD receiving number. Must be an 11-digit BD mobile number (013–019).',
      });
    }
    if (bkashNumber && !BD_MOBILE_REGEX.test(bkashNumber)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid BKASH receiving number. Must be an 11-digit BD mobile number (013–019).',
      });
    }
    if (bkash1Number && !BD_MOBILE_REGEX.test(bkash1Number)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid BKASH1 receiving number. Must be an 11-digit BD mobile number (013–019).',
      });
    }
    if (!Number.isFinite(parsedMultiplier) || parsedMultiplier < 0 || parsedMultiplier > 10) {
      return res.status(400).json({
        success: false,
        error: 'Bonus multiplier must be between 0 and 10 (default 2.2 gives Extra +BDT 330.00 on 150 BDT).',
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
      message: 'BDT receiving accounts & bonus settings saved.',
    });
  });

  router.get('/v1/bdt/deposits', requireGatewayAuth, (_req: Request, res: Response) => {
    const creditedTotalBdt = roundBdt(
      bdtDeposits.filter((d) => d.status === 'credited').reduce((sum, d) => sum + d.totalCreditBdt, 0)
    );
    return res.json({
      success: true,
      currency: 'BDT',
      count: bdtDeposits.length,
      creditedTotalBdt,
      deposits: bdtDeposits,
    });
  });

  router.post('/v1/bdt/deposits', requireGatewayAuth, (req: Request, res: Response) => {
    const methodRaw = String(req.body?.method || 'NAGAD').trim().toUpperCase();
    if (methodRaw !== 'NAGAD' && methodRaw !== 'BKASH' && methodRaw !== 'BKASH1') {
      return res.status(400).json({
        success: false,
        error: `Unsupported BDT deposit method "${methodRaw}". Choose NAGAD, BKASH, or BKASH1.`,
      });
    }
    const method = methodRaw as BdtDepositMethodId;

    const amountBdt = roundBdt(Number(req.body?.amountBdt) || 0);
    if (!Number.isFinite(amountBdt) || amountBdt < MIN_BDT_DEPOSIT || amountBdt > MAX_BDT_DEPOSIT) {
      return res.status(400).json({
        success: false,
        code: 'AMOUNT_OUT_OF_RANGE',
        error: `Deposit Amount must be between ${MIN_BDT_DEPOSIT.toLocaleString()} and ${MAX_BDT_DEPOSIT.toLocaleString()} BDT.`,
      });
    }

    const orderId = String(req.body?.orderId || '').trim();
    if (!orderId || orderId.length < 3) {
      return res.status(400).json({
        success: false,
        code: 'ORDER_ID_REQUIRED',
        error: 'A unique Order ID is required. Each Order ID can ONLY be used once to avoid duplicates.',
      });
    }

    // Rule 2: Each Order ID can ONLY be used once to avoid duplicates.
    const duplicateOrder = bdtDeposits.find(
      (d) => d.orderId.trim().toLowerCase() === orderId.toLowerCase()
    );
    if (duplicateOrder) {
      return res.status(409).json({
        success: false,
        code: 'DUPLICATE_ORDER_ID',
        error: `Duplicate Order ID "${orderId}" (already created at ${duplicateOrder.createdAt}). Rule 2: Each Order ID can ONLY be used once to avoid duplicates.`,
      });
    }

    const recipientNumber = normalizeBdPhone(
      String(req.body?.recipientNumber || getConfiguredNumberForMethod(method) || '')
    );
    if (!BD_MOBILE_REGEX.test(recipientNumber)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_RECIPIENT_NUMBER',
        error: `Please configure or enter a valid 11-digit ${method} receiving number (013–019XXXXXXXX).`,
      });
    }

    const guidelineAcknowledged = req.body?.guidelineAcknowledged !== false;
    if (!guidelineAcknowledged) {
      return res.status(400).json({
        success: false,
        code: 'GUIDELINE_NOT_FOLLOWED',
        error:
          'Rule 3: Please follow the deposit guideline to make deposit, otherwise your deposit will be missing.',
      });
    }

    const extraBonusBdt = roundBdt(amountBdt * bdtConfig.bonusMultiplier);
    const totalCreditBdt = roundBdt(amountBdt + extraBonusBdt);
    const customerEmail = String(req.body?.customerEmail || 'customer@example.com').trim();
    const customerName = String(req.body?.customerName || '').trim().slice(0, 80);
    const id = `bdt_${method.toLowerCase()}_${crypto.randomBytes(6).toString('hex')}`;

    const deposit: BdtDepositOrder = {
      id,
      orderId,
      currency: 'BDT',
      method,
      methodName: method === 'NAGAD' ? 'Nagad (BDT)' : method === 'BKASH' ? 'bKash (BDT)' : 'bKash 1 (BDT)',
      recipientNumber,
      amountBdt,
      extraBonusBdt,
      totalCreditBdt,
      ...(customerName ? { customerName } : {}),
      customerEmail,
      guidelineAcknowledged: true,
      status: 'awaiting_transfer',
      createdAt: new Date().toISOString(),
    };

    bdtDeposits.unshift(deposit);
    if (bdtDeposits.length > 200) bdtDeposits.length = 200;
    persistBdtRegistry();

    return res.status(201).json({
      success: true,
      deposit,
    });
  });

  router.post('/v1/bdt/deposits/confirm', requireGatewayAuth, async (req: Request, res: Response) => {
    const depositId = String(req.body?.depositId || '').trim();
    const orderId = String(req.body?.orderId || '').trim();
    const order = bdtDeposits.find(
      (d) =>
        (depositId && d.id === depositId) ||
        (orderId && d.orderId.trim().toLowerCase() === orderId.toLowerCase())
    );

    if (!order) {
      return res.status(404).json({
        success: false,
        code: 'DEPOSIT_NOT_FOUND',
        error: 'BDT deposit order not found. Create a deposit submission first.',
      });
    }

    // Rule 2: Prevent reusing an already credited Order ID
    if (order.status === 'credited') {
      return res.status(409).json({
        success: false,
        code: 'ORDER_ALREADY_USED',
        error: `Order ID "${order.orderId}" has already been credited (TrxID: ${order.trxId}). Rule 2: Each Order ID can ONLY be used once to avoid duplicates.`,
      });
    }

    // Rule 3: Guideline confirmation required
    if (req.body?.guidelineFollowed === false) {
      return res.status(400).json({
        success: false,
        code: 'GUIDELINE_NOT_FOLLOWED',
        error:
          'Rule 3: Please follow the deposit guideline to make deposit, otherwise your deposit will be missing.',
      });
    }

    const senderNumber = normalizeBdPhone(String(req.body?.senderNumber || ''));
    if (!BD_MOBILE_REGEX.test(senderNumber)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_SENDER_NUMBER',
        error: 'Enter a valid 11-digit BD sender mobile number (013–019XXXXXXXX).',
      });
    }

    const trxId = String(req.body?.trxId || '').trim().toUpperCase();
    if (!BDT_TRX_ID_REGEX.test(trxId)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_TRX_ID',
        error: `Enter a valid ${order.method} Transaction ID (TrxID, 6–20 alphanumeric characters).`,
      });
    }

    const duplicateTrx = bdtDeposits.find(
      (d) => d.id !== order.id && d.trxId && d.trxId.toUpperCase() === trxId
    );
    if (duplicateTrx) {
      return res.status(409).json({
        success: false,
        code: 'DUPLICATE_TRX_ID',
        error: `Transaction ID "${trxId}" was already claimed on Order ID "${duplicateTrx.orderId}". Duplicate submissions are blocked.`,
      });
    }

    const transferredAmountBdt = roundBdt(Number(req.body?.transferredAmountBdt) || 0);
    if (!Number.isFinite(transferredAmountBdt) || transferredAmountBdt <= 0) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_TRANSFER_AMOUNT',
        error: 'Enter the actual transferred amount in BDT.',
      });
    }

    // Rule 1: Transfer amount HAS TO MATCH submission amount
    if (Math.abs(transferredAmountBdt - order.amountBdt) >= 0.01) {
      order.status = 'amount_mismatch';
      order.transferredAmountBdt = transferredAmountBdt;
      order.senderNumber = senderNumber;
      order.trxId = trxId;
      order.failureReason = `Transfer amount (BDT ${transferredAmountBdt.toFixed(2)}) does not match submission amount (BDT ${order.amountBdt.toFixed(2)}). Rule 1: Your transfer amount has to MATCH the submission amount.`;
      persistBdtRegistry();

      return res.status(422).json({
        success: false,
        verified: false,
        code: 'AMOUNT_MISMATCH',
        error: order.failureReason,
        deposit: order,
      });
    }

    order.status = 'credited';
    order.transferredAmountBdt = transferredAmountBdt;
    order.senderNumber = senderNumber;
    order.trxId = trxId;
    order.failureReason = undefined;
    order.confirmedAt = new Date().toISOString();

    if (bdtConfig.defaultWebhookUrl) {
      order.webhookStatus = await dispatchSignedWebhook(bdtConfig.defaultWebhookUrl, {
        event: 'bdt.deposit.credited',
        depositId: order.id,
        orderId: order.orderId,
        method: order.method,
        currency: 'BDT',
        amountBdt: order.amountBdt,
        extraBonusBdt: order.extraBonusBdt,
        totalCreditBdt: order.totalCreditBdt,
        senderNumber: order.senderNumber,
        recipientNumber: order.recipientNumber,
        trxId: order.trxId,
        confirmedAt: order.confirmedAt,
      });
    } else {
      order.webhookStatus = 'not_configured';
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
      customerEmail: order.customerEmail,
    });

    return res.json({
      success: true,
      verified: true,
      deposit: order,
      message: `${order.method} deposit verified & credited: BDT ${order.amountBdt.toFixed(2)} + Extra BDT ${order.extraBonusBdt.toFixed(2)} = BDT ${order.totalCreditBdt.toFixed(2)}.`,
    });
  });

  return router;
}
