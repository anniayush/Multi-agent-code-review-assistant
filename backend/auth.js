import { createHash, randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { findUserByEmail, findUserByResetTokenHash, saveUser, updateUser } from './user-store.js';

const scrypt = promisify(scryptCallback);
const sessions = new Map();
const SESSION_TTL_MS = 1000 * 60 * 60 * 12;
const RESET_TTL_MS = 1000 * 60 * 30;

function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase();
}

function publicUser(user) {
  return { id: user.id, email: user.email, name: user.name };
}

function validateCredentials(emailValue, passwordValue) {
  const email = normalizeEmail(emailValue);
  const password = String(passwordValue || '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw Object.assign(new Error('Enter a valid email address.'), { status: 400 });
  }
  if (password.length < 8 || password.length > 256) {
    throw Object.assign(new Error('Password must be between 8 and 256 characters.'), { status: 400 });
  }
  return { email, password };
}

function validateNewPassword(passwordValue) {
  const password = String(passwordValue || '');
  if (password.length < 8 || password.length > 256) {
    throw Object.assign(new Error('Password must be between 8 and 256 characters.'), { status: 400 });
  }
  return password;
}

function resetTokenHash(token) {
  return createHash('sha256').update(token).digest('hex');
}

async function sendResetEmail(email, resetUrl) {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM,
      to: [email],
      subject: 'Reset your ReviewPilot password',
      html: `<p>We received a request to reset your ReviewPilot password.</p><p><a href="${resetUrl}">Choose a new password</a></p><p>This link expires in 30 minutes. If you did not request this, you can ignore this email.</p>`,
    }),
  });
  if (!response.ok) throw Object.assign(new Error('Could not send the password reset email.'), { status: 502 });
}

export async function register(emailValue, passwordValue) {
  const { email, password } = validateCredentials(emailValue, passwordValue);
  if (findUserByEmail(email)) {
    throw Object.assign(new Error('An account with this email already exists.'), { status: 409 });
  }

  const salt = randomBytes(16);
  const passwordHash = await scrypt(password, salt, 64);
  const name = email.split('@')[0];
  return saveUser({
    id: randomUUID(),
    email,
    name,
    salt: salt.toString('hex'),
    passwordHash: passwordHash.toString('hex'),
    createdAt: new Date().toISOString(),
  });
}

export async function authenticate(emailValue, passwordValue) {
  const email = normalizeEmail(emailValue);
  const password = String(passwordValue || '');
  const user = findUserByEmail(email);
  if (!user || !password || password.length > 256) {
    throw Object.assign(new Error('Email or password is incorrect.'), { status: 401 });
  }
  const candidate = await scrypt(password, Buffer.from(user.salt, 'hex'), 64);
  const stored = Buffer.from(user.passwordHash, 'hex');
  if (candidate.length !== stored.length || !timingSafeEqual(candidate, stored)) {
    throw Object.assign(new Error('Email or password is incorrect.'), { status: 401 });
  }
  return user;
}

export async function requestPasswordReset(emailValue) {
  const email = normalizeEmail(emailValue);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw Object.assign(new Error('Enter a valid email address.'), { status: 400 });
  }

  const user = findUserByEmail(email);
  if (!user) return { message: 'If an account exists for this email, a reset link has been sent.' };

  const hasEmailConfig = Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
  if (!hasEmailConfig && process.env.NODE_ENV === 'production') {
    throw Object.assign(new Error('Password reset email is not configured on this server.'), { status: 503 });
  }

  const token = randomBytes(32).toString('base64url');
  const updatedUser = {
    ...user,
    resetTokenHash: resetTokenHash(token),
    resetTokenExpiresAt: new Date(Date.now() + RESET_TTL_MS).toISOString(),
  };
  updateUser(updatedUser);

  const appUrl = process.env.APP_URL || 'http://127.0.0.1:5187';
  const resetUrl = new URL('/', appUrl);
  resetUrl.searchParams.set('resetToken', token);
  if (hasEmailConfig) {
    await sendResetEmail(email, resetUrl.toString());
    return { message: 'If an account exists for this email, a reset link has been sent.' };
  }
  return {
    message: 'For local development, open the reset link below. In production, configure email delivery.',
    resetUrl: resetUrl.toString(),
  };
}

export async function resetPassword(tokenValue, passwordValue) {
  const token = String(tokenValue || '');
  if (!/^[A-Za-z0-9_-]{40,50}$/.test(token)) {
    throw Object.assign(new Error('This password reset link is invalid or expired.'), { status: 400 });
  }
  const user = findUserByResetTokenHash(resetTokenHash(token));
  if (!user) {
    throw Object.assign(new Error('This password reset link is invalid or expired.'), { status: 400 });
  }

  const password = validateNewPassword(passwordValue);
  const salt = randomBytes(16);
  const passwordHash = await scrypt(password, salt, 64);
  updateUser({
    ...user,
    salt: salt.toString('hex'),
    passwordHash: passwordHash.toString('hex'),
    passwordUpdatedAt: new Date().toISOString(),
    resetTokenHash: null,
    resetTokenExpiresAt: null,
  });
  return safeUser(user);
}

export function createSession(user) {
  const token = randomBytes(32).toString('hex');
  sessions.set(token, { user: publicUser(user), expiresAt: Date.now() + SESSION_TTL_MS });
  return token;
}

export function getSession(token) {
  if (!token) return null;
  const session = sessions.get(token);
  if (!session) return null;
  if (session.expiresAt <= Date.now()) {
    sessions.delete(token);
    return null;
  }
  return session.user;
}

export function deleteSession(token) {
  if (token) sessions.delete(token);
}

export function cookieName() {
  return 'reviewpilot_session';
}

export function cookieMaxAgeSeconds() {
  return Math.floor(SESSION_TTL_MS / 1000);
}

export function safeUser(user) {
  return publicUser(user);
}
