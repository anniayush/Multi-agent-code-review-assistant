import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const directory = dirname(fileURLToPath(import.meta.url));
const usersPath = resolve(directory, 'data', 'users.json');

function ensureStore() {
  mkdirSync(dirname(usersPath), { recursive: true });
  if (!existsSync(usersPath)) writeFileSync(usersPath, '[]\n', { mode: 0o600 });
}

export function listUsers() {
  ensureStore();
  try {
    return JSON.parse(readFileSync(usersPath, 'utf8'));
  } catch {
    throw new Error('The local user store is unreadable.');
  }
}

export function findUserByEmail(email) {
  return listUsers().find((user) => user.email === email) || null;
}

export function saveUser(user) {
  const users = listUsers();
  users.push(user);
  ensureStore();
  writeFileSync(usersPath, `${JSON.stringify(users, null, 2)}\n`, { mode: 0o600 });
  return user;
}
