// Money is stored as integer paise; these helpers convert and format using Intl.
const DEFAULT_CURRENCY = 'INR';
const DEFAULT_LOCALE = 'en-IN';

export const paiseToRupees = (paise) => Number(paise) / 100;
export const rupeesToPaise = (rupees) => Math.round(Number(rupees) * 100);

export const formatCurrency = (paise, currency = DEFAULT_CURRENCY, locale = DEFAULT_LOCALE) =>
  new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(paiseToRupees(paise));

// Transaction dates are calendar days stored at UTC midnight, so format in UTC to avoid off-by-one days.
export const formatDate = (value, locale = DEFAULT_LOCALE, options = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  new Intl.DateTimeFormat(locale, { timeZone: 'UTC', ...options }).format(new Date(value));

export const formatPercent = (fraction, locale = DEFAULT_LOCALE) =>
  new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }).format(fraction);

export const currencySymbol = (currency = DEFAULT_CURRENCY, locale = DEFAULT_LOCALE) =>
  new Intl.NumberFormat(locale, { style: 'currency', currency }).formatToParts(0).find((p) => p.type === 'currency')?.value ?? currency;

// Parses user input such as "1,250.50" into integer paise without floating point maths. Returns null if invalid.
export const parseAmountToPaise = (input) => {
  const cleaned = String(input).trim().replace(/,/g, '');
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(cleaned);
  if (!match) return null;
  const [, whole, fraction = ''] = match;
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
};

export const paiseToInputValue = (paise) => (Number(paise) / 100).toFixed(2);

// Local calendar day as YYYY-MM-DD (for <input type="date">).
export const todayInputValue = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const formatCompactCurrency = (paise, currency = DEFAULT_CURRENCY, locale = DEFAULT_LOCALE) =>
  new Intl.NumberFormat(locale, { style: 'currency', currency, notation: 'compact', maximumFractionDigits: 1 }).format(paiseToRupees(paise));
