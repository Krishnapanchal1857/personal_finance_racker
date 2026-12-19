import { z } from 'zod';
import { CURRENCIES } from '../models/User.js';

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
