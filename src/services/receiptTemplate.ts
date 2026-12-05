import { PaymentReceiptEmailData } from './gmail';
import { formatStripeMinorAmount } from '../utils/currency';

export interface ReceiptTemplate {
  platformName: string;
  subject: string;
  headerTitle: string;
  messageBody: string;
  footerText: string;
}

export const TEMPLATE_STORAGE_KEY = 'payment_hub_receipt_template_v2';

export const DEFAULT_PLATFORM_NAME = 'PayFlow Commerce';

export const DEFAULT_RECEIPT_TEMPLATE: ReceiptTemplate = {
  platformName: DEFAULT_PLATFORM_NAME,
  subject: 'Payment Receipt: {amount} {currency} — {customerName} [{paymentIntentId}]',
  headerTitle: 'Official Payment Receipt',
  messageBody: `Dear {customerName},

Thank you for your payment of {amount} {currency}. Your transaction has been successfully confirmed and recorded in your account.

Keep this receipt for your accounting records. If you have any billing questions, simply reply directly to this email.`,
  footerText:
    'Processed securely via {platformName} Payment System. Keep this receipt for your records.',
};

export const TEMPLATE_PRESETS: {
  id: string;
  name: string;
  nameBn: string;
  template: ReceiptTemplate;
}[] = [
  {
    id: 'default',
    name: 'Standard Business',
    nameBn: 'স্ট্যান্ডার্ড বিজনেস',
    template: DEFAULT_RECEIPT_TEMPLATE,
  },
  {
    id: 'minimal',
    name: 'Minimal & Clean',
    nameBn: 'মিনিমাল ও ক্লিন',
    template: {
      platformName: DEFAULT_PLATFORM_NAME,
      subject: 'Payment Confirmation: {amount} {currency} ({paymentIntentId})',
      headerTitle: 'Payment Received',
      messageBody: `Hello {customerName},

We have received and confirmed your payment of {amount} {currency}. Full transaction details are itemized below for your reference.

Thank you for choosing {platformName}!`,
      footerText: 'Processed securely via {platformName} Payment System.',
    },
  },
  {
    id: 'bangla',
    name: 'Bangla / বাংলা রসিদ',
    nameBn: 'বাংলা অফিসিয়াল রসিদ',
    template: {
      platformName: DEFAULT_PLATFORM_NAME,
      subject: '{customerName}-এর পেমেন্ট রসিদ: {amount} {currency} [{paymentIntentId}]',
      headerTitle: 'পেমেন্ট গ্রহণের অফিসিয়াল রসিদ',
      messageBody: `সম্মানিত {customerName},

আপনার {amount} {currency} পেমেন্ট সফলভাবে সম্পন্ন ও যাচাই করা হয়েছে। লেনদেনের বিস্তারিত বিবরণ নিচের টেবিলে সংযুক্ত করা হলো।

আমাদের সাথে থাকার জন্য ধন্যবাদ! কোনো তথ্য জানার থাকলে এই ইমেইলে উত্তর দিন।`,
      footerText:
        '{platformName} পেমেন্ট সিস্টেমের মাধ্যমে নিরাপদে প্রসেসকৃত। হিসাব সংরক্ষণের জন্য এই রসিদটি রাখুন।',
    },
  },
  {
    id: 'saas',
    name: 'SaaS / Subscription Pro',
    nameBn: 'সাবস্ক্রিপশন ও সফটওয়্যার',
    template: {
      platformName: DEFAULT_PLATFORM_NAME,
      subject: 'Your {planName} receipt ({amount} {currency}) — {platformName}',
      headerTitle: 'Subscription Invoice & Receipt',
      messageBody: `Hi {customerName},

Your subscription payment of {amount} {currency} has been approved and your account access is active.

You can manage your billing preferences anytime from your customer portal.`,
      footerText:
        'Processed securely via {platformName} Billing System. Keep for your tax & accounting records.',
    },
  },
];

export const AVAILABLE_PLACEHOLDERS = [
  { tag: '{platformName}', desc: 'Your platform or business name', descBn: 'আপনার প্ল্যাটফর্ম বা প্রতিষ্ঠানের নাম' },
  { tag: '{customerName}', desc: 'Customer full name (e.g. Sheikh Farid)', descBn: 'গ্রাহকের আসল নাম' },
  { tag: '{amount}', desc: 'Formatted amount (e.g. 480.00)', descBn: 'পেমেন্ট অ্যামাউন্ট' },
  { tag: '{currency}', desc: 'Currency code (e.g. BDT, USD)', descBn: 'কারেন্সি কোড' },
  { tag: '{recipientEmail}', desc: 'Customer email address', descBn: 'গ্রাহকের ইমেইল' },
  { tag: '{paymentIntentId}', desc: 'Transaction ID / TrxID', descBn: 'ট্রানজ্যাকশন আইডি' },
  { tag: '{description}', desc: 'Product / service description', descBn: 'সার্ভিস বা প্রোডাক্ট বিবরণ' },
  { tag: '{date}', desc: 'Transaction date & time', descBn: 'লেনদেনের তারিখ ও সময়' },
  { tag: '{planName}', desc: 'Plan name or product item', descBn: 'প্ল্যান বা প্রোডাক্টের নাম' },
];

export function escapeHtml(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Retrieve saved template from localStorage with fallback to default
 */
export function getSavedReceiptTemplate(): ReceiptTemplate {
  if (typeof window === 'undefined') return DEFAULT_RECEIPT_TEMPLATE;
  try {
    const raw = localStorage.getItem(TEMPLATE_STORAGE_KEY);
    if (!raw) return DEFAULT_RECEIPT_TEMPLATE;
    const parsed = JSON.parse(raw);
    return {
      platformName: parsed.platformName || DEFAULT_RECEIPT_TEMPLATE.platformName,
      subject: parsed.subject || DEFAULT_RECEIPT_TEMPLATE.subject,
      headerTitle: parsed.headerTitle || DEFAULT_RECEIPT_TEMPLATE.headerTitle,
      messageBody: parsed.messageBody || DEFAULT_RECEIPT_TEMPLATE.messageBody,
      footerText: parsed.footerText || DEFAULT_RECEIPT_TEMPLATE.footerText,
    };
  } catch (_e) {
    return DEFAULT_RECEIPT_TEMPLATE;
  }
}

/**
 * Save customized template to localStorage
 */
export function saveReceiptTemplate(template: ReceiptTemplate): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(TEMPLATE_STORAGE_KEY, JSON.stringify(template));
  } catch (err) {
    console.warn('Failed to save receipt template:', err);
  }
}

/**
 * Reset template to default
 */
export function resetReceiptTemplate(): ReceiptTemplate {
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(TEMPLATE_STORAGE_KEY);
    } catch (_e) {}
  }
  return DEFAULT_RECEIPT_TEMPLATE;
}

/**
 * Replace all placeholders in a template string with actual payment data values
 */
export function interpolateVariables(
  templateStr: string,
  data: PaymentReceiptEmailData,
  platformName = DEFAULT_PLATFORM_NAME
): string {
  if (!templateStr) return '';

  const formattedAmount = formatStripeMinorAmount(data.amount, data.currency);
  const cur = data.currency.toUpperCase();
  const dateStr =
    data.date ||
    new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  const resolvedPlatform = (platformName || DEFAULT_PLATFORM_NAME).trim();
  const replacements: Record<string, string> = {
    '{platformName}': resolvedPlatform,
    '{customerName}': data.customerName?.trim() || 'Valued Customer',
    '{amount}': formattedAmount,
    '{currency}': cur,
    '{recipientEmail}': data.recipientEmail || 'customer@example.com',
    '{paymentIntentId}': data.paymentIntentId || 'TXN_REF',
    '{description}': data.description || 'Payment Transaction',
    '{date}': dateStr,
    '{planName}': data.planName || data.description || 'Standard Order',
  };

  let result = templateStr;
  for (const [key, value] of Object.entries(replacements)) {
    result = result.split(key).join(value);
  }

  return result;
}

/**
 * Renders complete, Gmail/Outlook-compatible HTML email document using semantic tables
 * (avoids CSS flexbox which email clients collapse and removes duplicated bullet items).
 */
export function renderTemplateToHtml(template: ReceiptTemplate, data: PaymentReceiptEmailData): string {
  const platformName = (template.platformName || DEFAULT_PLATFORM_NAME).trim();
  const interpolatedHeader = escapeHtml(
    interpolateVariables(template.headerTitle || 'Official Payment Receipt', data, platformName)
  );
  const interpolatedBodyRaw = interpolateVariables(template.messageBody, data, platformName);
  const interpolatedFooter = escapeHtml(
    interpolateVariables(template.footerText, data, platformName)
  );

  const formattedAmount = escapeHtml(formatStripeMinorAmount(data.amount, data.currency));
  const cur = escapeHtml(data.currency.toUpperCase());
  const dateStr = escapeHtml(
    data.date ||
      new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
  );

  const safeCustomerName = escapeHtml(data.customerName?.trim() || 'Valued Customer');
  const safeRecipientEmail = escapeHtml(data.recipientEmail || 'customer@example.com');
  const safeTxnId = escapeHtml(data.paymentIntentId || 'TXN_REF');
  const safeDescription = data.description ? escapeHtml(data.description) : '';
  const safePlanName = data.planName ? escapeHtml(data.planName) : '';
  const safePaymentMethod = escapeHtml(
    data.paymentMethod?.trim() || 'Credit / Debit Card'
  );
  const safeStatus = escapeHtml(data.status ? data.status.toUpperCase() : 'SUCCEEDED');
  const safePlatformName = escapeHtml(platformName);

  // Convert plain text body newlines into safe escaped HTML paragraphs
  const formattedBodyHtml = interpolatedBodyRaw
    .split(/\n\n+/)
    .map((paragraph) => {
      const safeParagraph = escapeHtml(paragraph.trim()).replace(/\n/g, '<br/>');
      return `<p style="margin: 0 0 12px 0; line-height: 1.65; color: #e2e8f0; font-size: 14px;">${safeParagraph}</p>`;
    })
    .join('');

  const detailRows: Array<{ label: string; value: string; mono?: boolean }> = [
    { label: 'Transaction ID:', value: safeTxnId, mono: true },
    { label: 'Customer Name:', value: safeCustomerName },
    { label: 'Customer Email:', value: safeRecipientEmail },
    ...(safeDescription ? [{ label: 'Description:', value: safeDescription }] : []),
    ...(safePlanName ? [{ label: 'Plan / Item:', value: safePlanName }] : []),
    { label: 'Payment Method:', value: safePaymentMethod },
    { label: 'Date & Time:', value: safeStatus ? dateStr : dateStr },
  ];

  const detailRowsHtml = detailRows
    .map((row, idx) => {
      const isLast = idx === detailRows.length - 1;
      const borderStyle = isLast ? 'border-bottom: none;' : 'border-bottom: 1px solid #334155;';
      const valueStyle = row.mono
        ? 'font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; color: #a5b4fc; font-weight: 600;'
        : 'color: #f8fafc; font-weight: 600;';
      return `
        <tr>
          <td style="padding: 11px 14px; ${borderStyle} color: #94a3b8; font-size: 13px; white-space: nowrap; width: 38%; vertical-align: top;">
            ${escapeHtml(row.label)}
          </td>
          <td style="padding: 11px 14px; ${borderStyle} ${valueStyle} font-size: 13px; text-align: right; word-break: break-word; vertical-align: top;">
            ${row.value}
          </td>
        </tr>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${interpolatedHeader}</title>
</head>
<body style="margin: 0; padding: 24px 12px; background-color: #0f172a; color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width: 580px; margin: 0 auto; background-color: #1e293b; border-radius: 16px; border: 1px solid #334155; overflow: hidden;">
    <tr>
      <td style="background: linear-gradient(135deg, #4338ca 0%, #6d28d9 100%); background-color: #4338ca; padding: 28px 24px; text-align: center; color: #ffffff;">
        <div style="font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; opacity: 0.85; margin-bottom: 6px;">${safePlatformName}</div>
        <h1 style="margin: 0; font-size: 22px; font-weight: 800; letter-spacing: -0.02em; color: #ffffff;">${interpolatedHeader}</h1>
        <p style="margin: 6px 0 0; opacity: 0.9; font-size: 13px; color: #e0e7ff;">Payment Confirmation &amp; Transaction Receipt</p>
      </td>
    </tr>
    <tr>
      <td style="padding: 28px 24px;">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
          <tr>
            <td align="center" style="padding-bottom: 18px;">
              <span style="display: inline-block; padding: 5px 14px; border-radius: 9999px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; background-color: #065f46; color: #a7f3d0; border: 1px solid #10b981;">Payment ${safeStatus}</span>
            </td>
          </tr>
          <tr>
            <td style="padding: 20px; background-color: #0f172a; border-radius: 12px; border: 1px solid #334155; text-align: center;">
              <div style="font-size: 11px; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.06em;">Total Amount Confirmed</div>
              <div style="font-size: 32px; font-weight: 800; color: #38bdf8; margin: 6px 0; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;">${formattedAmount} ${cur}</div>
              <div style="font-size: 12px; color: #34d399;">&#10003; Confirmed via ${safePaymentMethod}</div>
            </td>
          </tr>
          <tr>
            <td style="padding: 20px 0;">
              <div style="background-color: #0f172a; border-left: 3px solid #6366f1; padding: 16px 18px; border-radius: 0 10px 10px 0;">
                ${formattedBodyHtml}
              </div>
            </td>
          </tr>
          <tr>
            <td>
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color: #0f172a; border: 1px solid #334155; border-radius: 12px; border-collapse: separate;">
                ${detailRowsHtml}
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding: 20px 24px; background-color: #0f172a; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #334155; line-height: 1.6;">
        ${interpolatedFooter}
      </td>
    </tr>
  </table>
</body>
</html>`;
}
