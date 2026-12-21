import { describe, expect, it } from 'vitest';
import { collectErrors, validateEmail, validateName, validatePassword } from '../utils/validators';

describe('validators', () => {
  it('validates names', () => {
    expect(validateName('')).toMatch(/required/);
    expect(validateName(' A ')).toMatch(/at least 2/);
    expect(validateName('x'.repeat(61))).toMatch(/too long/);
    expect(validateName('Asha Rao')).toBe('');
  });
  it('validates emails', () => {
    expect(validateEmail('')).toMatch(/required/);
    expect(validateEmail('nope')).toMatch(/valid/);
    expect(validateEmail('a@b')).toMatch(/valid/);
    expect(validateEmail(' asha@example.com ')).toBe('');
  });
  it('validates passwords like the server', () => {
    expect(validatePassword('')).toMatch(/required/);
    expect(validatePassword('short1')).toMatch(/at least 8/);
    expect(validatePassword('onlyletters')).toMatch(/number/);
    expect(validatePassword('12345678')).toMatch(/letter/);
    expect(validatePassword('a1'.repeat(37))).toMatch(/at most 72/);
    expect(validatePassword('Passw0rdOK')).toBe('');
  });
  it('collects only failing fields', () => {
    expect(collectErrors({ a: '', b: 'bad', c: '' })).toEqual({ b: 'bad' });
  });
});
