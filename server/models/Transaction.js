import mongoose from 'mongoose';
import { CATEGORIES_BY_TYPE, TRANSACTION_TYPES } from '../utils/categories.js';

// Money is stored as integer paise (₹1 = 100 paise) to avoid floating point errors.
export const MAX_AMOUNT_PAISE = 100_000_000_000; // ₹100 crore

const transactionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, minlength: 1, maxlength: 100 },
    amount: {
      type: Number,
      required: true,
      min: [1, 'Amount must be greater than zero.'],
      max: [MAX_AMOUNT_PAISE, 'Amount is too large.'],
      validate: { validator: Number.isInteger, message: 'Amount must be a whole number of paise.' },
    },
    type: { type: String, required: true, enum: TRANSACTION_TYPES },
    category: {
      type: String,
      required: true,
      validate: {
        validator(value) {
          return Boolean(CATEGORIES_BY_TYPE[this.type]?.includes(value));
        },
        message: 'Category does not match the transaction type.',
      },
    },
    // A calendar day, stored as UTC midnight.
    date: { type: Date, required: true },
    description: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: true },
);

transactionSchema.index({ userId: 1, date: -1 });
transactionSchema.index({ userId: 1, type: 1, category: 1, date: -1 });

transactionSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('Transaction', transactionSchema);
