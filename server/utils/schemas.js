import { z } from 'zod';
import { CURRENCIES } from '../models/User.js';
import { ALL_CATEGORIES, CATEGORIES_BY_TYPE, TRANSACTION_TYPES } from './categories.js';
import { MAX_AMOUNT_PAISE } from '../models/Transaction.js';
import { BUDGET_CATEGORIES, MAX_BUDGET_PAISE } from '../models/Budget.js';


const email = z.string({ error: 'Email is required.' }).trim().toLowerCase().pipe(z.email('Enter a valid email address.'));
const name = z.string({ error: 'Name is required.' }).trim().min(2, 'Name must be at least 2 characters.').max(60, 'Name is too long.');
// bcrypt only uses the first 72 bytes, so cap the length.
const password = z
  .string({ error: 'Password is required.' })
  .min(8, 'Password must be at least 8 characters.')
  .max(72, 'Password must be at most 72 characters.')
  .regex(/[A-Za-z]/, 'Password must include a letter.')
  .regex(/\d/, 'Password must include a number.');

export const registerSchema = z.object({ name, email, password }).strict();
export const loginSchema = z
  .object({ email, password: z.string({ error: 'Password is required.' }).min(1, 'Password is required.') })
  .strict();
export const updateProfileSchema = z
  .object({ name: name.optional(), email: email.optional(), currency: z.enum(CURRENCIES, { error: 'Unsupported currency.' }).optional() })
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: 'Nothing to update.' });
export const changePasswordSchema = z
  .object({ currentPassword: z.string({ error: 'Current password is required.' }).min(1, 'Current password is required.'), newPassword: password })
  .strict();

// ---- Transactions ----

const dayString = z
  .string({ error: 'Date is required.' })
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a valid date (YYYY-MM-DD).')
  // JS silently rolls 2026-02-31 over to March, so require a round-trip match.
  .refine((s) => {
    const d = new Date(`${s}T00:00:00.000Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(s);
  }, 'Enter a valid date.')
  .transform((s) => new Date(`${s}T00:00:00.000Z`));

const withinRange = (d) => {
  const max = new Date();
  max.setUTCFullYear(max.getUTCFullYear() + 1);
  return d >= new Date('2000-01-01T00:00:00.000Z') && d <= max;
};

const transactionFields = {
  title: z.string({ error: 'Title is required.' }).trim().min(1, 'Title is required.').max(100, 'Title must be at most 100 characters.'),
  // Integer paise. The client converts rupees to paise.
  amount: z
    .number({ error: 'Amount must be a number.' })
    .int('Amount must be a whole number of paise.')
    .positive('Amount must be greater than zero.')
    .max(MAX_AMOUNT_PAISE, 'Amount is too large.'),
  type: z.enum(TRANSACTION_TYPES, { error: 'Type must be income or expense.' }),
  category: z.string({ error: 'Category is required.' }),
  date: dayString.refine(withinRange, 'Date is out of the allowed range.'),
  description: z.string().trim().max(500, 'Notes must be at most 500 characters.').optional().default(''),
};

const categoryMatchesType = (v, ctx) => {
  if (!CATEGORIES_BY_TYPE[v.type]?.includes(v.category)) {
    ctx.addIssue({ code: 'custom', path: ['category'], message: 'Choose a category that matches the transaction type.' });
  }
};

// PUT replaces the whole transaction, so create and update share one schema.
export const transactionSchema = z.object(transactionFields).strict().superRefine(categoryMatchesType);

export const transactionQuerySchema = z
  .object({
    type: z.enum(TRANSACTION_TYPES).optional(),
    category: z.enum(ALL_CATEGORIES).optional(),
    from: dayString.optional(),
    to: dayString.optional(),
    search: z.string().trim().max(100).optional(),
    sort: z.enum(['newest', 'oldest']).default('newest'),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
  })
  .strict()
  .refine((q) => !q.from || !q.to || q.from <= q.to, { message: '"From" date must not be after "to" date.', path: ['from'] });

// ---- Analytics ----
export const summaryQuerySchema = z
  .object({ month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must be in YYYY-MM format.').optional() })
  .strict();

const MAX_RANGE_DAYS = 1100;
const dateRange = (q) => !q.from || !q.to || q.from <= q.to;
const rangeLimit = (q) => !q.from || !q.to || (q.to - q.from) / 86400000 <= MAX_RANGE_DAYS;

export const categoryExpensesQuerySchema = z
  .object({ from: dayString.optional(), to: dayString.optional() })
  .strict()
  .refine(dateRange, { message: '"From" date must not be after "to" date.', path: ['from'] });

export const monthlyTrendsQuerySchema = z
  .object({
    months: z.coerce.number().int().min(1).max(24).default(6),
    month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must be in YYYY-MM format.').optional(),
  })
  .strict();

export const balanceTrendsQuerySchema = z
  .object({ from: dayString.optional(), to: dayString.optional() })
  .strict()
  .refine(dateRange, { message: '"From" date must not be after "to" date.', path: ['from'] })
  .refine(rangeLimit, { message: `Date range cannot exceed ${MAX_RANGE_DAYS} days.`, path: ['to'] });

// ---- Budgets ----

const monthNumber = z.number({ error: 'Month is required.' }).int().min(1, 'Month must be 1–12.').max(12, 'Month must be 1–12.');
const yearNumber = z.number({ error: 'Year is required.' }).int().min(2000, 'Year is out of range.').max(2100, 'Year is out of range.');

// PUT replaces the whole budget, so create and update share one schema.
export const budgetSchema = z
  .object({
    category: z.enum(BUDGET_CATEGORIES, { error: 'Choose "Overall" or an expense category.' }),
    amount: z
      .number({ error: 'Budget amount must be a number.' })
      .int('Budget must be a whole number of paise.')
      .positive('Budget must be greater than zero.')
      .max(MAX_BUDGET_PAISE, 'Budget is too large.'),
    month: monthNumber,
    year: yearNumber,
  })
  .strict();

export const budgetQuerySchema = z
  .object({ month: z.coerce.number().int().min(1).max(12).optional(), year: z.coerce.number().int().min(2000).max(2100).optional() })
  .strict()
  .refine((q) => (q.month === undefined) === (q.year === undefined), { message: 'Provide both month and year, or neither.', path: ['month'] });
