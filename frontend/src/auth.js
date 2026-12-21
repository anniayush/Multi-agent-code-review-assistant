async function request(path, options = {}) {
  const response = await fetch(`/auth${path}`, {
    credentials: 'same-origin',
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.detail || 'Authentication request failed.');
  return data;
}

export async function getCurrentUser() {
  try {
    return (await request('/me', { method: 'GET' })).user;
  } catch (error) {
    if (error.message === 'Sign in to continue.') return null;
    throw error;
  }
}

export async function signIn(email, password) {
  return (await request('/login', { method: 'POST', body: JSON.stringify({ email, password }) })).user;
}

export async function register(email, password) {
  return (await request('/register', { method: 'POST', body: JSON.stringify({ email, password }) })).user;
}

export async function requestPasswordReset(email) {
  return request('/forgot-password', { method: 'POST', body: JSON.stringify({ email }) });
}

export async function resetPassword(token, password) {
  return request('/reset-password', { method: 'POST', body: JSON.stringify({ token, password }) });
}

export async function signOut() {
  await request('/logout', { method: 'POST' });
}
