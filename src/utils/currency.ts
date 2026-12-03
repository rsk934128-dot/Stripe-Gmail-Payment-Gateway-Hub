export interface CurrencyDefinition {
  code: string; // lowercase e.g. 'usd'
  label: string; // uppercase e.g. 'USD'
  symbol: string;
  name: string;
  nameBn: string;
  decimals: 0 | 2;
  flag: string;
}

export const GLOBAL_CURRENCIES: CurrencyDefinition[] = [
  { code: 'usd', label: 'USD', symbol: '$', name: 'US Dollar', nameBn: 'মার্কিন ডলার', decimals: 2, flag: 'US' },
  { code: 'eur', label: 'EUR', symbol: '€', name: 'Euro', nameBn: 'ইউরো', decimals: 2, flag: 'EU' },
  { code: 'gbp', label: 'GBP', symbol: '£', name: 'British Pound', nameBn: 'ব্রিটিশ পাউন্ড', decimals: 2, flag: 'GB' },
  { code: 'bdt', label: 'BDT', symbol: '৳', name: 'Bangladeshi Taka', nameBn: 'বাংলাদেশি টাকা', decimals: 2, flag: 'BD' },
  { code: 'jpy', label: 'JPY', symbol: '¥', name: 'Japanese Yen', nameBn: 'জাপানি ইয়েন', decimals: 0, flag: 'JP' },
  { code: 'inr', label: 'INR', symbol: '₹', name: 'Indian Rupee', nameBn: 'ভারতীয় রুপি', decimals: 2, flag: 'IN' },
  { code: 'cad', label: 'CAD', symbol: 'C$', name: 'Canadian Dollar', nameBn: 'কানাডিয়ান ডলার', decimals: 2, flag: 'CA' },
  { code: 'aud', label: 'AUD', symbol: 'A$', name: 'Australian Dollar', nameBn: 'অস্ট্রেলিয়ান ডলার', decimals: 2, flag: 'AU' },
  { code: 'sgd', label: 'SGD', symbol: 'S$', name: 'Singapore Dollar', nameBn: 'সিঙ্গাপুর ডলার', decimals: 2, flag: 'SG' },
  { code: 'chf', label: 'CHF', symbol: 'CHF ', name: 'Swiss Franc', nameBn: 'সুইস ফ্রাঁ', decimals: 2, flag: 'CH' },
  { code: 'aed', label: 'AED', symbol: 'د.إ', name: 'UAE Dirham', nameBn: 'আমিরাতি দিরহাম', decimals: 2, flag: 'AE' },
  { code: 'krw', label: 'KRW', symbol: '₩', name: 'South Korean Won', nameBn: 'দক্ষিণ কোরিয়ান ওন', decimals: 0, flag: 'KR' },
];

export const ZERO_DECIMAL_CURRENCIES = new Set<string>([
  'bif',
  'clp',
  'djf',
  'gnf',
  'jpy',
  'kmf',
  'krw',
  'mga',
  'pyg',
  'rwf',
  'ugx',
  'vnd',
  'vuv',
  'xaf',
  'xof',
  'xpf',
]);

export function isZeroDecimalCurrency(currency: string): boolean {
  return ZERO_DECIMAL_CURRENCIES.has((currency || 'usd').toLowerCase());
}

export function getCurrencyDefinition(currency: string): CurrencyDefinition {
  const code = (currency || 'usd').toLowerCase();
  return (
    GLOBAL_CURRENCIES.find((c) => c.code === code) || {
      code,
      label: code.toUpperCase(),
      symbol: `${code.toUpperCase()} `,
      name: code.toUpperCase(),
      nameBn: code.toUpperCase(),
      decimals: isZeroDecimalCurrency(code) ? 0 : 2,
      flag: code.slice(0, 2).toUpperCase(),
    }
  );
}

export function toStripeMinorUnits(majorAmount: number, currency: string): number {
  const safeAmount = Number.isFinite(majorAmount) ? majorAmount : 0;
  return isZeroDecimalCurrency(currency)
    ? Math.round(safeAmount)
    : Math.round(safeAmount * 100);
}

export function fromStripeMinorUnits(minorAmount: number, currency: string): number {
  const safeAmount = Number.isFinite(minorAmount) ? minorAmount : 0;
  return isZeroDecimalCurrency(currency) ? safeAmount : safeAmount / 100;
}

export function formatMajorAmount(majorAmount: number, currency: string): string {
  const def = getCurrencyDefinition(currency);
  const safe = Number.isFinite(majorAmount) ? majorAmount : 0;
  return safe.toLocaleString('en-US', {
    minimumFractionDigits: def.decimals,
    maximumFractionDigits: def.decimals,
  });
}

export function formatStripeMinorAmount(minorAmount: number, currency: string): string {
  const major = fromStripeMinorUnits(minorAmount, currency);
  return formatMajorAmount(major, currency);
}
