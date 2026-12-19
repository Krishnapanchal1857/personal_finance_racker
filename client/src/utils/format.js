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

export const formatDate = (value, locale = DEFAULT_LOCALE, options = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  new Intl.DateTimeFormat(locale, options).format(new Date(value));

export const formatPercent = (fraction, locale = DEFAULT_LOCALE) =>
  new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }).format(fraction);
