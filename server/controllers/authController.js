import asyncHandler from '../utils/asyncHandler.js';
import * as authService from '../services/authService.js';

export const register = asyncHandler(async (req, res) => {
  const { user, token } = await authService.register(req.body);
  res.status(201).json({ success: true, token, user });
});

export const login = asyncHandler(async (req, res) => {
  const { user, token } = await authService.login(req.body);
  res.json({ success: true, token, user });
});

export const me = (req, res) => {
  res.json({ success: true, user: req.user });
};

export const updateMe = asyncHandler(async (req, res) => {
  const user = await authService.updateProfile(req.user, req.body);
  res.json({ success: true, user });
});

export const updatePassword = asyncHandler(async (req, res) => {
  const { user, token } = await authService.changePassword(req.user._id, req.body);
  res.json({ success: true, token, user });
});
