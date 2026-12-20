import mongoose from 'mongoose';
import { EXPENSE_CATEGORIES } from '../utils/categories.js';

// "Overall" is the monthly cap across every expense category.
export const OVERALL = 'Overall';
export const BUDGET_CATEGORIES = [OVERALL, ...EXPENSE_CATEGORIES];
export const MAX_BUDGET_PAISE = 100_000_000_000;

const budgetSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    category: { type: String, required: true, enum: BUDGET_CATEGORIES },
    // Integer paise.
    amount: {
      type: Number,
      required: true,
      min: [1, 'Budget must be greater than zero.'],
      max: [MAX_BUDGET_PAISE, 'Budget is too large.'],
      validate: { validator: Number.isInteger, message: 'Budget must be a whole number of paise.' },
    },
    month: { type: Number, required: true, min: 1, max: 12 },
    year: { type: Number, required: true, min: 2000, max: 2100 },
  },
  { timestamps: true },
);

// One budget per category per month per user.
budgetSchema.index({ userId: 1, category: 1, month: 1, year: 1 }, { unique: true });

budgetSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('Budget', budgetSchema);
