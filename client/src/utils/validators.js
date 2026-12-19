// Client-side mirrors of the server rules, for instant feedback. The server remains the authority.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const validateName = (value) => {
  const v = value.trim();
  if (!v) return 'Name is required.';
  if (v.length < 2) return 'Name must be at least 2 characters.';
  if (v.length > 60) return 'Name is too long.';
  return '';
};

export const validateEmail = (value) => {
  const v = value.trim();
  if (!v) return 'Email is required.';
  return EMAIL_RE.test(v) ? '' : 'Enter a valid email address.';
};

export const validatePassword = (value) => {
  if (!value) return 'Password is required.';
  if (value.length < 8) return 'Password must be at least 8 characters.';
  if (value.length > 72) return 'Password must be at most 72 characters.';
  if (!/[A-Za-z]/.test(value)) return 'Password must include a letter.';
  if (!/\d/.test(value)) return 'Password must include a number.';
  return '';
};

export const collectErrors = (checks) =>
  Object.fromEntries(Object.entries(checks).filter(([, message]) => message));
