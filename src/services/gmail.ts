import { getAccessToken, clearAccessToken } from '../firebase';
import {
  getSavedReceiptTemplate,
  interpolateVariables,
  renderTemplateToHtml,
  ReceiptTemplate,
} from './receiptTemplate';

export class GmailAuthError extends Error {
  code: 'GMAIL_TOKEN_MISSING' | 'GMAIL_TOKEN_EXPIRED';
  constructor(message: string, code: 'GMAIL_TOKEN_MISSING' | 'GMAIL_TOKEN_EXPIRED' = 'GMAIL_TOKEN_MISSING') {
    super(message);
    this.name = 'GmailAuthError';
    this.code = code;
  }
}

async function requireGmailToken(): Promise<string> {
  const token = await getAccessToken();
  if (!token) {
    throw new GmailAuthError(
      'Gmail সেশন টোকেন নেই বা মেয়াদ শেষ হয়েছে। নিচের "Gmail পুনঃসংযোগ" বাটনে ক্লিক করে অনুমতি দিন।',
      'GMAIL_TOKEN_MISSING'
    );
  }
  return token;
}

function handleGmailUnauthorized(status: number) {
  if (status === 401) {
    clearAccessToken();
    throw new GmailAuthError(
      'Gmail এক্সেস টোকেনের মেয়াদ শেষ হয়েছে (401)। পুনরায় Google দিয়ে সাইন ইন করে সংযুক্ত করুন।',
      'GMAIL_TOKEN_EXPIRED'
    );
  }
}

export interface GmailMessageSummary {
  id: string;
  threadId: string;
  snippet?: string;
  subject?: string;
  from?: string;
  to?: string;
  date?: string;
  labelIds?: string[];
  isStripeReceipt?: boolean;
  stripeHeaders?: {
    stripeAccount?: string;
    stripeEvent?: string;
    messageId?: string;
    feedbackId?: string;
  };
}

export interface GmailLabel {
  id: string;
  name: string;
  type?: string;
  messagesTotal?: number;
  messagesUnread?: number;
  color?: {
    textColor?: string;
    backgroundColor?: string;
  };
}

export interface PaymentReceiptEmailData {
  recipientEmail: string;
  customerName?: string;
  amount: number;
  currency: string;
  paymentIntentId: string;
  description?: string;
  paymentMethod?: string;
  date?: string;
  planName?: string;
  status: string;
  customSubject?: string;
  templateOverride?: ReceiptTemplate;
}

/**
 * Encodes a string to RFC 4648 Base64URL
 */
function base64UrlEncode(str: string): string {
  // UTF-8 safe base64 encoding
  const utf8Bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < utf8Bytes.length; i++) {
    binary += String.fromCharCode(utf8Bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/**
 * Creates professional HTML email template for Stripe Payment Receipt using active or custom template
 */
export function generateReceiptHtml(data: PaymentReceiptEmailData): string {
  const template = data.templateOverride || getSavedReceiptTemplate();
  return renderTemplateToHtml(template, data);
}

/**
 * Sends a real payment receipt email using the Gmail REST API (users.messages.send)
 */
export async function sendGmailReceipt(data: PaymentReceiptEmailData): Promise<{ id: string; threadId: string }> {
  const token = await requireGmailToken();

  const template = data.templateOverride || getSavedReceiptTemplate();
  const subject = data.customSubject
    ? interpolateVariables(data.customSubject, data, template.platformName)
    : interpolateVariables(template.subject, data, template.platformName);
  const htmlBody = generateReceiptHtml(data);

  // Construct RFC 2822 email format
  const rawEmail = [
    `To: ${data.recipientEmail}`,
    `Subject: =?UTF-8?B?${btoa(unescape(encodeURIComponent(subject)))}?=`,
    'MIME-Version: 1.0',
    'Content-Type: text/html; charset=UTF-8',
    'Content-Transfer-Encoding: 7bit',
    '',
    htmlBody,
  ].join('\r\n');

  const encodedMessage = base64UrlEncode(rawEmail);

  const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      raw: encodedMessage,
    }),
  });

  if (!response.ok) {
    handleGmailUnauthorized(response.status);
    const errorJson = await response.json().catch(() => ({}));
    throw new Error(errorJson?.error?.message || `Gmail API ত্রুটি (${response.status})`);
  }

  return await response.json();
}

/**
 * List recent billing and receipt emails from user's Gmail.
 * Scans incoming transaction receipts for Stripe-specific headers (e.g. X-Stripe-Account,
 * X-Stripe-Event, stripe.com sender/ID) and automatically applies the 'Payments' label
 * to those messages upon fetching, simplifying inbox organization.
 */
export async function listBillingEmails(autoApplyPaymentLabel: boolean = true): Promise<GmailMessageSummary[]> {
  const token = await getAccessToken();
  if (!token) return [];

  const query = encodeURIComponent('receipt OR invoice OR stripe OR payment');
  const res = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages?q=${query}&maxResults=10`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    handleGmailUnauthorized(res.status);
    console.error('Failed to list Gmail messages:', res.statusText);
    return [];
  }

  const data = await res.json();
  if (!data.messages || !Array.isArray(data.messages)) {
    return [];
  }

  // Fetch headers for each message (including Stripe-specific headers)
  const details: GmailMessageSummary[] = await Promise.all(
    data.messages.slice(0, 10).map(async (msg: { id: string; threadId: string }) => {
      try {
        const itemRes = await fetch(
          `https://gmail.googleapis.com/gmail/v1/users/me/messages/${msg.id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Date&metadataHeaders=X-Stripe-Account&metadataHeaders=X-Stripe-Event&metadataHeaders=Message-ID&metadataHeaders=Feedback-ID`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        if (!itemRes.ok) return { id: msg.id, threadId: msg.threadId };

        const item = await itemRes.json();
        const headers: Record<string, string> = {};
        item.payload?.headers?.forEach((h: any) => {
          headers[h.name.toLowerCase()] = h.value;
        });

        const subject = headers['subject'] || '(No Subject)';
        const from = headers['from'] || 'Unknown Sender';
        const snippet = item.snippet || '';
        const stripeAccount = headers['x-stripe-account'];
        const stripeEvent = headers['x-stripe-event'];
        const messageId = headers['message-id'];
        const feedbackId = headers['feedback-id'];

        const hasStripeHeader =
          Boolean(stripeAccount) ||
          Boolean(stripeEvent) ||
          from.toLowerCase().includes('stripe.com') ||
          Boolean(messageId && messageId.toLowerCase().includes('stripe.com')) ||
          Boolean(feedbackId && feedbackId.toLowerCase().includes('stripe'));

        const isStripe =
          hasStripeHeader ||
          subject.toLowerCase().includes('stripe') ||
          snippet.toLowerCase().includes('stripe');

        return {
          id: msg.id,
          threadId: msg.threadId,
          snippet,
          subject,
          from,
          to: headers['to'] || '',
          date: headers['date'] || '',
          labelIds: item.labelIds || [],
          isStripeReceipt: isStripe,
          stripeHeaders: {
            stripeAccount,
            stripeEvent,
            messageId,
            feedbackId,
          },
        };
      } catch (err) {
        return { id: msg.id, threadId: msg.threadId };
      }
    })
  );

  // Automatically apply 'Payments' label to Stripe receipt messages upon fetching
  if (autoApplyPaymentLabel) {
    try {
      const stripeMessages = details.filter((d) => d.isStripeReceipt);
      if (stripeMessages.length > 0) {
        const paymentsLabel = await ensurePaymentLabelExists();
        if (paymentsLabel?.id) {
          const unlabelledStripeIds = stripeMessages
            .filter((d) => !(d.labelIds || []).includes(paymentsLabel.id))
            .map((d) => d.id);

          if (unlabelledStripeIds.length > 0) {
            await applyLabelToMessages(unlabelledStripeIds, paymentsLabel.id);
            // Update in-memory labelIds so returned messages immediately reflect the 'Payments' label
            details.forEach((d) => {
              if (unlabelledStripeIds.includes(d.id)) {
                d.labelIds = [...(d.labelIds || []), paymentsLabel.id];
              }
            });
          }
        }
      }
    } catch (err) {
      console.warn('Could not auto-apply Payments label upon fetching:', err);
    }
  }

  return details;
}

export interface StripeReceiptScanResult {
  totalScanned: number;
  stripeMatched: number;
  newlyOrganized: number;
  alreadyOrganized: number;
  labelId: string;
  matchedMessages: GmailMessageSummary[];
}

/**
 * Scans incoming transaction receipts for Stripe-specific headers and automatically
 * applies the 'Payments' label to these messages.
 */
export async function autoOrganizeStripeReceipts(): Promise<StripeReceiptScanResult> {
  const token = await requireGmailToken();

  // 1. Ensure 'Payments' label exists
  const paymentsLabel = await ensurePaymentLabelExists();
  const labelId = paymentsLabel.id;

  // 2. Query recent receipt / transaction messages
  const query = encodeURIComponent('receipt OR invoice OR stripe OR payment');
  const res = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages?q=${query}&maxResults=20`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    handleGmailUnauthorized(res.status);
    throw new Error('রসিদ অনুসন্ধান করতে ব্যর্থ হয়েছে');
  }

  const data = await res.json();
  const messageItems = data.messages || [];
  if (messageItems.length === 0) {
    return {
      totalScanned: 0,
      stripeMatched: 0,
      newlyOrganized: 0,
      alreadyOrganized: 0,
      labelId,
      matchedMessages: [],
    };
  }

  const matchedMessages: GmailMessageSummary[] = [];
  const toLabelIds: string[] = [];
  let alreadyOrganizedCount = 0;

  // 3. Inspect headers for Stripe-specific markers
  await Promise.all(
    messageItems.slice(0, 15).map(async (msg: { id: string; threadId: string }) => {
      try {
        const itemRes = await fetch(
          `https://gmail.googleapis.com/gmail/v1/users/me/messages/${msg.id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Date&metadataHeaders=X-Stripe-Account&metadataHeaders=X-Stripe-Event&metadataHeaders=Message-ID&metadataHeaders=Feedback-ID`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (!itemRes.ok) return;

        const item = await itemRes.json();
        const headers: Record<string, string> = {};
        item.payload?.headers?.forEach((h: any) => {
          headers[h.name.toLowerCase()] = h.value;
        });

        const subject = headers['subject'] || '(No Subject)';
        const from = headers['from'] || 'Unknown Sender';
        const snippet = item.snippet || '';
        const stripeAccount = headers['x-stripe-account'];
        const stripeEvent = headers['x-stripe-event'];
        const messageId = headers['message-id'];
        const feedbackId = headers['feedback-id'];

        const hasStripeHeader =
          Boolean(stripeAccount) ||
          Boolean(stripeEvent) ||
          from.toLowerCase().includes('stripe.com') ||
          Boolean(messageId && messageId.toLowerCase().includes('stripe.com')) ||
          Boolean(feedbackId && feedbackId.toLowerCase().includes('stripe'));

        const isStripe =
          hasStripeHeader ||
          subject.toLowerCase().includes('stripe') ||
          snippet.toLowerCase().includes('stripe');

        if (isStripe) {
          const currentLabels: string[] = item.labelIds || [];
          const hasPaymentsLabel = currentLabels.includes(labelId);

          const summary: GmailMessageSummary = {
            id: msg.id,
            threadId: msg.threadId,
            snippet,
            subject,
            from,
            to: headers['to'] || '',
            date: headers['date'] || '',
            labelIds: currentLabels,
            isStripeReceipt: true,
            stripeHeaders: {
              stripeAccount,
              stripeEvent,
              messageId,
              feedbackId,
            },
          };

          matchedMessages.push(summary);

          if (!hasPaymentsLabel) {
            toLabelIds.push(msg.id);
          } else {
            alreadyOrganizedCount++;
          }
        }
      } catch (err) {
        console.error('Error scanning message headers:', err);
      }
    })
  );

  // 4. Automatically apply 'Payments' label to unlabelled Stripe receipts
  let newlyOrganized = 0;
  if (toLabelIds.length > 0) {
    const modifyRes = await applyLabelToMessages(toLabelIds, labelId);
    newlyOrganized = modifyRes.successCount;
    // update matchedMessages with new label
    matchedMessages.forEach((m) => {
      if (toLabelIds.includes(m.id)) {
        m.labelIds = [...(m.labelIds || []), labelId];
      }
    });
  }

  return {
    totalScanned: messageItems.length,
    stripeMatched: matchedMessages.length,
    newlyOrganized,
    alreadyOrganized: alreadyOrganizedCount,
    labelId,
    matchedMessages,
  };
}

/**
 * Lists user's labels in Gmail
 */
export async function listGmailLabels(): Promise<GmailLabel[]> {
  const token = await getAccessToken();
  if (!token) return [];

  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/labels', {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    handleGmailUnauthorized(res.status);
    console.error('Failed to list labels:', res.statusText);
    return [];
  }

  const data = await res.json();
  return data.labels || [];
}

/**
 * Automates the creation of a dedicated 'Payments' label in the user's Gmail account using the Gmail API.
 * If the label already exists, it retrieves and returns it. Otherwise, it creates the label and returns the newly created label.
 */
export async function ensurePaymentLabelExists(): Promise<GmailLabel & { created: boolean; label: GmailLabel }> {
  const token = await requireGmailToken();

  // 1. Check existing labels in user's Gmail
  const existingLabels = await listGmailLabels();
  const existing = existingLabels.find(
    (l) => l.name.toLowerCase() === 'payments'
  );
  if (existing) {
    return Object.assign({}, existing, { created: false, label: existing });
  }

  // 2. Automate creation of 'Payments' label via Gmail API
  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/labels', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: 'Payments',
      labelListVisibility: 'labelShow',
      messageListVisibility: 'show',
    }),
  });

  if (!res.ok) {
    handleGmailUnauthorized(res.status);
    const errorJson = await res.json().catch(() => ({}));
    throw new Error(errorJson?.error?.message || `'Payments' লেবেল তৈরি করতে ব্যর্থ হয়েছে (${res.status})`);
  }

  const newLabel: GmailLabel = await res.json();
  return Object.assign({}, newLabel, { created: true, label: newLabel });
}

/**
 * Automates the creation of the 'Payments' label in the user's Gmail account (alias).
 */
export const createPaymentsLabel = ensurePaymentLabelExists;

/**
 * Creates a generic label in user's Gmail inbox
 */
export async function createGmailLabel(name: string = 'Payments'): Promise<GmailLabel> {
  const token = await requireGmailToken();

  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/labels', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name,
      labelListVisibility: 'labelShow',
      messageListVisibility: 'show',
    }),
  });

  if (!res.ok) {
    handleGmailUnauthorized(res.status);
    const errorJson = await res.json().catch(() => ({}));
    throw new Error(errorJson?.error?.message || `লেবেল তৈরি করতে ব্যর্থ হয়েছে (${res.status})`);
  }

  return await res.json();
}

/**
 * Applies a label to multiple messages (organizing transaction receipts)
 */
export async function applyLabelToMessages(
  messageIds: string[],
  labelId: string
): Promise<{ successCount: number; errors: string[] }> {
  const token = await requireGmailToken();

  let successCount = 0;
  const errors: string[] = [];

  for (const id of messageIds) {
    try {
      const res = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${id}/modify`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          addLabelIds: [labelId],
        }),
      });

      if (res.ok) {
        successCount++;
      } else {
        handleGmailUnauthorized(res.status);
        const errJson = await res.json().catch(() => ({}));
        errors.push(errJson?.error?.message || `Failed to modify message ${id}`);
      }
    } catch (err: any) {
      if (err instanceof GmailAuthError) {
        throw err;
      }
      errors.push(err.message || `Error modifying message ${id}`);
    }
  }

  return { successCount, errors };
}

/**
 * Removes a label from a message
 */
export async function removeLabelFromMessage(messageId: string, labelId: string): Promise<boolean> {
  const token = await requireGmailToken();

  const res = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${messageId}/modify`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      removeLabelIds: [labelId],
    }),
  });

  if (!res.ok) {
    handleGmailUnauthorized(res.status);
    return false;
  }

  return true;
}

export interface DiscoveredGmailContact {
  email: string;
  name?: string;
  source: 'header' | 'body';
  isGmailDomain: boolean;
  isCurrentUser: boolean;
  occurrences: number;
}

export interface NumberReceiptMatch extends GmailMessageSummary {
  matchedEmails: string[];
  detectedAmount?: string;
  bodyPreview?: string;
}

export interface NumberReceiptSearchResult {
  query: string;
  searchVariants: string[];
  matchedMessages: NumberReceiptMatch[];
  discoveredEmails: DiscoveredGmailContact[];
  primaryEmail: string | null;
}

function decodeBase64UrlUtf8(encoded: string): string {
  try {
    const normalized = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (normalized.length % 4)) % 4;
    const padded = normalized + '='.repeat(padLen);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  } catch {
    return '';
  }
}

function extractTextFromGmailPayload(payload: any): string {
  if (!payload) return '';
  const chunks: string[] = [];

  const walk = (part: any, preferPlainOnly: boolean) => {
    if (!part) return;
    const mime = (part.mimeType || '').toLowerCase();
    if (part.body?.data) {
      if (mime === 'text/plain' || (!preferPlainOnly && mime === 'text/html') || (!mime && !part.parts)) {
        let decoded = decodeBase64UrlUtf8(part.body.data);
        if (mime === 'text/html') {
          decoded = decoded
            .replace(/<style[\s\S]*?<\/style>/gi, ' ')
            .replace(/<script[\s\S]*?<\/script>/gi, ' ')
            .replace(/<[^>]+>/g, ' ')
            .replace(/&nbsp;/gi, ' ')
            .replace(/&amp;/gi, '&');
        }
        if (decoded.trim()) {
          chunks.push(decoded);
        }
      }
    }
    if (Array.isArray(part.parts)) {
      for (const child of part.parts) {
        walk(child, preferPlainOnly);
      }
    }
  };

  walk(payload, true);
  if (chunks.length === 0) {
    walk(payload, false);
  }

  return chunks.join('\n').replace(/\s+/g, ' ').trim();
}

function buildNumberSearchVariants(rawInput: string): string[] {
  const trimmed = rawInput.trim();
  if (!trimmed) return [];

  const variants = new Set<string>([trimmed]);
  const digitsOnly = trimmed.replace(/[^\d]/g, '');

  // Handle Bangladesh/international phone numbers (e.g., 01712345678 / +8801712345678)
  if (digitsOnly.length >= 8 && digitsOnly.length <= 15) {
    variants.add(digitsOnly);
    if (digitsOnly.startsWith('01') && digitsOnly.length === 11) {
      variants.add(`88${digitsOnly}`);
      variants.add(`+88${digitsOnly}`);
      variants.add(digitsOnly.slice(1));
    } else if (digitsOnly.startsWith('8801') && digitsOnly.length === 13) {
      variants.add(digitsOnly.slice(2));
      variants.add(`+${digitsOnly}`);
      variants.add(digitsOnly.slice(3));
    }
  }

  return Array.from(variants).filter(Boolean).slice(0, 4);
}

const AUTOMATED_SENDER_REGEX = /^(no-?reply|noreply|mailer-daemon|postmaster|notifications?|alerts?|support-noreply|donotreply)@/i;

function extractEmailsFromHeaderOrText(
  raw: string
): Array<{ email: string; name?: string }> {
  if (!raw) return [];
  const results: Array<{ email: string; name?: string }> = [];

  // Match "Display Name <email@domain.com>" first
  const namedRegex = /"?([^"<>\n,]{1,64})"?\s*<\s*([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})\s*>/g;
  let match: RegExpExecArray | null;
  const seen = new Set<string>();

  while ((match = namedRegex.exec(raw)) !== null) {
    const email = match[2].toLowerCase();
    const name = match[1].trim().replace(/^["']|["']$/g, '');
    if (!seen.has(email)) {
      seen.add(email);
      results.push({ email, name: name && !name.includes('@') ? name : undefined });
    }
  }

  // Match any remaining plain email addresses
  const plainRegex = /\b([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})\b/g;
  while ((match = plainRegex.exec(raw)) !== null) {
    const email = match[1].toLowerCase();
    if (!seen.has(email)) {
      seen.add(email);
      results.push({ email });
    }
  }

  return results;
}

function detectAmountFromText(text: string): string | undefined {
  const match = text.match(/(?:৳|BDT|USD|\$|EUR|€|GBP|£|USDT)\s?\d[\d,]*(?:\.\d{1,2})?|\d[\d,]*(?:\.\d{1,2})?\s?(?:BDT|USD|USDT|TK|টাকা)/i);
  return match ? match[0].trim() : undefined;
}

/**
 * Searches the user's Gmail for receipts or messages containing a recipient number/wallet/reference
 * and extracts candidate Gmail/email addresses associated with that number.
 */
export async function searchGmailReceiptsByNumber(
  rawNumber: string,
  currentUserEmail?: string | null
): Promise<NumberReceiptSearchResult> {
  const token = await requireGmailToken();
  const cleanInput = rawNumber.trim();
  if (!cleanInput) {
    throw new Error('অনুসন্ধান করার জন্য প্রাপকের নাম্বার বা রেফারেন্স দিন।');
  }

  const searchVariants = buildNumberSearchVariants(cleanInput);
  const orTerms = searchVariants
    .map((v) => `"${v.replace(/"/g, '')}"`)
    .join(' OR ');

  // First try receipt/payment-scoped search, then fallback to all messages mentioning the number
  const receiptScopedQuery = encodeURIComponent(`(${orTerms}) (receipt OR invoice OR payment OR transaction OR transfer OR bkash OR nagad OR usdt OR stripe OR রসিদ OR পেমেন্ট)`);
  const broadQuery = encodeURIComponent(`(${orTerms})`);

  const searchMessages = async (encodedQ: string): Promise<Array<{ id: string; threadId: string }>> => {
    const res = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages?q=${encodedQ}&maxResults=12`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!res.ok) {
      handleGmailUnauthorized(res.status);
      return [];
    }
    const json = await res.json();
    return Array.isArray(json.messages) ? json.messages : [];
  };

  let rawMessageList = await searchMessages(receiptScopedQuery);
  if (rawMessageList.length === 0) {
    rawMessageList = await searchMessages(broadQuery);
  } else if (rawMessageList.length < 5) {
    const broadList = await searchMessages(broadQuery);
    const existingIds = new Set(rawMessageList.map((m) => m.id));
    for (const item of broadList) {
      if (!existingIds.has(item.id)) {
        rawMessageList.push(item);
      }
    }
  }

  const normalizedSelf = (currentUserEmail || '').trim().toLowerCase();
  const contactMap = new Map<string, DiscoveredGmailContact>();

  const registerContact = (
    entry: { email: string; name?: string },
    source: 'header' | 'body'
  ) => {
    const email = entry.email.toLowerCase();
    // Skip invalid/placeholder image extensions mistakenly matching domain regex
    if (/\.(png|jpg|jpeg|gif|svg|webp|css|js)$/i.test(email)) return;

    const existing = contactMap.get(email);
    if (existing) {
      existing.occurrences += 1;
      if (!existing.name && entry.name) existing.name = entry.name;
      if (source === 'body') existing.source = 'body';
    } else {
      contactMap.set(email, {
        email,
        name: entry.name,
        source,
        isGmailDomain: email.endsWith('@gmail.com') || email.endsWith('@googlemail.com'),
        isCurrentUser: Boolean(normalizedSelf && email === normalizedSelf),
        occurrences: 1,
      });
    }
  };

  const matchedMessages: NumberReceiptMatch[] = (
    await Promise.all(
      rawMessageList.slice(0, 10).map(async (msg) => {
        try {
          const itemRes = await fetch(
            `https://gmail.googleapis.com/gmail/v1/users/me/messages/${msg.id}?format=full`,
            { headers: { Authorization: `Bearer ${token}` } }
          );
          if (!itemRes.ok) {
            handleGmailUnauthorized(itemRes.status);
            return null;
          }
          const item = await itemRes.json();
          const headers: Record<string, string> = {};
          item.payload?.headers?.forEach((h: any) => {
            headers[h.name.toLowerCase()] = h.value;
          });

          const subject = headers['subject'] || '(No Subject)';
          const from = headers['from'] || '';
          const to = headers['to'] || '';
          const replyTo = headers['reply-to'] || '';
          const cc = headers['cc'] || '';
          const date = headers['date'] || '';
          const snippet = item.snippet || '';
          const bodyText = extractTextFromGmailPayload(item.payload);
          const combinedText = `${subject} ${snippet} ${bodyText}`;

          const headerEmails = [
            ...extractEmailsFromHeaderOrText(to),
            ...extractEmailsFromHeaderOrText(replyTo),
            ...extractEmailsFromHeaderOrText(from),
            ...extractEmailsFromHeaderOrText(cc),
          ];
          const bodyEmails = extractEmailsFromHeaderOrText(`${snippet} ${bodyText}`);

          headerEmails.forEach((e) => registerContact(e, 'header'));
          bodyEmails.forEach((e) => registerContact(e, 'body'));

          const msgUniqueEmails = Array.from(
            new Set([
              ...headerEmails.map((e) => e.email),
              ...bodyEmails.map((e) => e.email),
            ])
          ).filter((email) => email !== normalizedSelf);

          const isStripe =
            from.toLowerCase().includes('stripe.com') ||
            subject.toLowerCase().includes('stripe') ||
            Boolean(headers['x-stripe-account']);

          const resultItem: NumberReceiptMatch = {
            id: msg.id,
            threadId: msg.threadId,
            subject,
            from: from || 'Unknown Sender',
            to,
            date,
            snippet,
            labelIds: item.labelIds || [],
            isStripeReceipt: isStripe,
            matchedEmails: msgUniqueEmails,
            detectedAmount: detectAmountFromText(combinedText),
            bodyPreview: bodyText ? bodyText.slice(0, 220) : snippet,
          };
          return resultItem;
        } catch (err) {
          if (err instanceof GmailAuthError) throw err;
          return null;
        }
      })
    )
  ).filter((m): m is NumberReceiptMatch => m !== null);

  // Rank discovered emails:
  // 1. Non-current-user & non-automated
  // 2. Gmail domain prioritized
  // 3. Body/recipient mentions & higher frequency
  const discoveredEmails = Array.from(contactMap.values()).sort((a, b) => {
    const score = (c: DiscoveredGmailContact) => {
      let s = 0;
      if (!c.isCurrentUser) s += 100;
      if (!AUTOMATED_SENDER_REGEX.test(c.email)) s += 50;
      if (c.isGmailDomain) s += 30;
      if (c.source === 'body') s += 10;
      s += Math.min(c.occurrences, 10);
      return s;
    };
    return score(b) - score(a);
  });

  const primaryCandidate =
    discoveredEmails.find((c) => !c.isCurrentUser && !AUTOMATED_SENDER_REGEX.test(c.email)) ||
    discoveredEmails.find((c) => !c.isCurrentUser) ||
    discoveredEmails[0] ||
    null;

  return {
    query: cleanInput,
    searchVariants,
    matchedMessages,
    discoveredEmails,
    primaryEmail: primaryCandidate ? primaryCandidate.email : null,
  };
}

