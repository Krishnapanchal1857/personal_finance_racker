import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { signToken } from '../utils/token.js';

// Compared against when the email is unknown so response time doesn't reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync('timing-safe-placeholder', 12);

export const register = async ({ name, email, password }) => {
  const user = await User.create({ name, email, password });
  return { user, token: signToken(user._id) };
};

export const login = async ({ email, password }) => {
  const user = await User.findOne({ email }).select('+password');
  const valid = user ? await user.comparePassword(password) : await bcrypt.compare(password, DUMMY_HASH).then(() => false);
  if (!valid) throw new ApiError(401, 'Invalid email or password.');
  return { user, token: signToken(user._id) };
};

export const updateProfile = async (user, updates) => {
  Object.assign(user, updates);
  await user.save();
  return user;
};

export const changePassword = async (userId, { currentPassword, newPassword }) => {
  const user = await User.findById(userId).select('+password');
  if (!(await user.comparePassword(currentPassword))) throw new ApiError(400, 'Current password is incorrect.');
  if (currentPassword === newPassword) throw new ApiError(400, 'New password must be different from the current one.');
  user.password = newPassword;
  await user.save();
  // A fresh token is issued; tokens created before this moment are rejected by `protect`.
  return { user, token: signToken(user._id) };
};
