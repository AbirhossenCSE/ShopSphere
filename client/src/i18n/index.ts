import { en, Translations } from './en';
import { bn } from './bn';

export type Language = 'en' | 'bn';

export const translations: Record<Language, Translations> = {
  en,
  bn,
};

// Convert standard ASCII numbers to Bengali numerals
export function toBengaliNumber(val: number | string): string {
  const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(val).replace(/[0-9]/g, (digit) => bnDigits[parseInt(digit, 10)]);
}

// Format numbers according to active language
export function formatLangNumber(val: number | string, lang: Language): string {
  if (lang === 'bn') {
    return toBengaliNumber(val);
  }
  return String(val);
}

// Convert monetary amount with currency symbol
export function formatLangCurrency(
  amount: number,
  currencySymbol: string = '৳',
  lang: Language = 'en'
): string {
  const formattedNumber = Number(amount || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  if (lang === 'bn') {
    return `${currencySymbol}${toBengaliNumber(formattedNumber)}`;
  }
  return `${currencySymbol}${formattedNumber}`;
}

export * from './en';
export * from './bn';

