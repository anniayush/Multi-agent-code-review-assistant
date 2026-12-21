import { createServer } from 'node:http';
import {
  authenticate,
  cookieMaxAgeSeconds,
  cookieName,
  createSession,
  deleteSession,
  getSession,
  register,
  requestPasswordReset,
  resetPassword,
  safeUser,
} from './auth.js';

const host = process.env.AUTH_HOST || '127.0.0.1';
const port = Number(process.env.AUTH_PORT || 8001);
const sessionCookie = cookieName();

function sendJson(response, status, body, headers = {}) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
  response.end(JSON.stringify(body));
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    let body = '';
    request.on('data', (chunk) => {
      body += chunk;
      if (body.length > 16_384) {
        reject(Object.assign(new Error('Request body is too large.'), { status: 413 }));
        request.destroy();
      }
    });
    request.on('end', () => {
      try { resolve(JSON.parse(body || '{}')); }
      catch { reject(Object.assign(new Error('Request body must be valid JSON.'), { status: 400 })); }
    });
    request.on('error', reject);
  });
}

function getCookie(request, name) {
  const prefix = `${name}=`;
  return (request.headers.cookie || '').split(';').map((part) => part.trim()).find((part) => part.startsWith(prefix))?.slice(prefix.length) || '';
}

function sessionCookieHeader(token, maxAge = cookieMaxAgeSeconds()) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${sessionCookie}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secure}`;
}

async function handle(request, response) {
  const path = new URL(request.url, `http://${host}:${port}`).pathname;
  try {
    if (request.method === 'GET' && path === '/auth/me') {
      const user = getSession(getCookie(request, sessionCookie));
      return user ? sendJson(response, 200, { user }) : sendJson(response, 401, { detail: 'Sign in to continue.' });
    }

    if (request.method === 'POST' && (path === '/auth/login' || path === '/auth/register')) {
      const body = await readBody(request);
      const user = path.endsWith('/register')
        ? await register(body.email, body.password)
        : await authenticate(body.email, body.password);
      const token = createSession(user);
      return sendJson(response, 200, { user: safeUser(user) }, { 'Set-Cookie': sessionCookieHeader(token) });
    }

    if (request.method === 'POST' && path === '/auth/forgot-password') {
      const body = await readBody(request);
      return sendJson(response, 200, await requestPasswordReset(body.email));
    }

    if (request.method === 'POST' && path === '/auth/reset-password') {
      const body = await readBody(request);
      await resetPassword(body.token, body.password);
      return sendJson(response, 200, { message: 'Your password has been reset. You can sign in now.' });
    }

    if (request.method === 'POST' && path === '/auth/logout') {
      deleteSession(getCookie(request, sessionCookie));
      return sendJson(response, 200, { status: 'signed_out' }, { 'Set-Cookie': sessionCookieHeader('', 0) });
    }

    return sendJson(response, 404, { detail: 'Authentication route not found.' });
  } catch (error) {
    return sendJson(response, error.status || 500, { detail: error.status ? error.message : 'Authentication service error.' });
  }
}

createServer((request, response) => { void handle(request, response); }).listen(port, host, () => {
  console.log(`ReviewPilot auth service listening on http://${host}:${port}`);
});
