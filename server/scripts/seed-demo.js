/**
 * Creates (or resets) a demo account with six months of realistic data, for demos and README screenshots.
 *
 *   npm run seed:demo
 *   DEMO_EMAIL=me@example.com DEMO_PASSWORD='Str0ng-pass' npm run seed:demo
 *
 * It deletes and recreates ONLY the demo user's own transactions/budgets. Refuses to run in production unless
 * ALLOW_DEMO_SEED=true, so a demo account with a well-known password never appears in a real deployment by accident.
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Transaction from '../models/Transaction.js';
import Budget from '../models/Budget.js';

if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_SEED !== 'true') {
  console.error('Refusing to seed demo data in production (set ALLOW_DEMO_SEED=true to override).');
  process.exit(1);
}
if (!process.env.MONGODB_URI) {
  console.error('MONGODB_URI is required.');
  process.exit(1);
}

const email = (process.env.DEMO_EMAIL || 'demo@ledgerly.app').toLowerCase();
const password = process.env.DEMO_PASSWORD || 'Demo12345';

// Small deterministic PRNG so every run produces the same data.
let seed = 20260101;
const rand = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};
const between = (min, max) => Math.round(min + rand() * (max - min));
const rupees = (r) => Math.round(r) * 100; // whole-rupee amounts, stored as paise

const today = new Date();
const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
const day = (monthOffset, d) => new Date(Date.UTC(today.getFullYear(), today.getMonth() + monthOffset, d));

const rows = [];
const add = (date, title, amount, type, category, description = '') => {
  if (date.getTime() <= todayUtc) rows.push({ title, amount, type, category, date, description });
};

for (let m = -5; m <= 0; m += 1) {
  add(day(m, 1), 'Salary', rupees(85000), 'income', 'Salary', 'Monthly salary');
  add(day(m, 2), 'Rent', rupees(22000), 'expense', 'Rent');
  add(day(m, 5), 'Electricity & internet', rupees(between(1800, 2600)), 'expense', 'Bills');
  add(day(m, 6), 'Metro pass', rupees(1500), 'expense', 'Transportation');
  if (m % 2 === 0) add(day(m, 14), 'Freelance project', rupees(between(9000, 18000)), 'income', 'Freelancing', 'Website for a local client');
  if (m % 3 === 0) add(day(m, 18), 'Mutual fund dividend', rupees(between(1500, 3000)), 'income', 'Investments');
  const food = ['Groceries', 'Dinner out', 'Coffee', 'Weekly vegetables', 'Lunch with team', 'Snacks'];
  for (let d = 3; d <= 28; d += 3) add(day(m, d), food[between(0, food.length - 1)], rupees(between(180, 1400)), 'expense', 'Food');
  for (let d = 8; d <= 26; d += 6) add(day(m, d), ['Movie night', 'Streaming subscription', 'Concert tickets', 'Games'][between(0, 3)], rupees(between(300, 1600)), 'expense', 'Entertainment');
  add(day(m, 11), ['Online order', 'New shoes', 'Headphones', 'Clothes'][between(0, 3)], rupees(between(900, 4500)), 'expense', 'Shopping');
  add(day(m, 20), 'Cab rides', rupees(between(300, 900)), 'expense', 'Transportation');
  if (m === -3) add(day(m, 9), 'Weekend trip to Goa', rupees(14500), 'expense', 'Travel', 'Train + stay');
  if (m === -1) add(day(m, 12), 'Pharmacy', rupees(850), 'expense', 'Healthcare');
  if (m === -2) add(day(m, 15), 'Online course', rupees(3999), 'expense', 'Education');
}

await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
let user = await User.findOne({ email });
if (user) {
  await Promise.all([Transaction.deleteMany({ userId: user._id }), Budget.deleteMany({ userId: user._id })]);
  user.name = 'Demo User';
  user.password = password;
  await user.save();
} else {
  user = await User.create({ name: 'Demo User', email, password });
}
await Transaction.insertMany(rows.map((r) => ({ ...r, userId: user._id })));

const month = today.getMonth() + 1;
const year = today.getFullYear();
const budgets = [['Overall', 60000], ['Food', 9000], ['Entertainment', 2500], ['Transportation', 4000], ['Shopping', 6000]];
await Budget.insertMany(budgets.map(([category, r]) => ({ userId: user._id, category, amount: rupees(r), month, year })));

console.log(`Seeded ${rows.length} transactions and ${budgets.length} budgets for ${email}`);
await mongoose.disconnect();
