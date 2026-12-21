import { randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { findUserByEmail, saveUser } from './user-store.js';

const scrypt = promisify(scryptCallback);
const sessions = new Map();
const SESSION_TTL_MS = 1000 * 60 * 60 * 12;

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
