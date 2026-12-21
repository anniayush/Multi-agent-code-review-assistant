import { useState } from 'react';
import { ArrowUpRight, LogIn, Moon, Sparkles, Sun } from 'lucide-react';
import { requestPasswordReset, resetPassword } from './auth.js';

const SAVED_EMAILS_KEY = 'reviewpilot.saved-emails';

function readSavedEmails() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVED_EMAILS_KEY) || '[]');
    return Array.isArray(saved) ? saved.filter((item) => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

function Login({ theme, onToggleTheme, onSignIn }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [savedEmails, setSavedEmails] = useState(readSavedEmails);
  const initialToken = new URLSearchParams(window.location.search).get('resetToken') || '';
  const [flow, setFlow] = useState(initialToken ? 'reset' : 'login');
  const [resetToken, setResetToken] = useState(initialToken);
  const [notice, setNotice] = useState('');
  const [resetUrl, setResetUrl] = useState('');

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onSignIn(email, password, flow === 'register' ? 'register' : 'login');
      const normalizedEmail = email.trim().toLowerCase();
      const updatedEmails = [normalizedEmail, ...savedEmails.filter((item) => item !== normalizedEmail)].slice(0, 5);
      try {
        localStorage.setItem(SAVED_EMAILS_KEY, JSON.stringify(updatedEmails));
        setSavedEmails(updatedEmails);
      } catch {
        // Sign-in should still succeed if browser storage is unavailable.
      }
      setPassword('');
    } catch (err) {
      setError(err.message || 'Could not sign in.');
    } finally {
      setBusy(false);
    }
  }

  async function submitForgotPassword(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    setResetUrl('');
    try {
      const result = await requestPasswordReset(email);
      setNotice(result.message);
      setResetUrl(result.resetUrl || '');
    } catch (err) {
      setError(err.message || 'Could not request a password reset.');
    } finally {
      setBusy(false);
    }
  }

  async function submitNewPassword(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await resetPassword(resetToken, password);
      setNotice(result.message);
      setPassword('');
      setResetToken('');
      setFlow('login');
      window.history.replaceState({}, '', window.location.pathname);
    } catch (err) {
      setError(err.message || 'Could not reset the password.');
    } finally {
      setBusy(false);
    }
  }

  const isResetting = flow === 'reset';
  const isRequestingReset = flow === 'forgot';
  const isRegistering = flow === 'register';
  const isLogin = flow === 'login';

  return <div className={`app-shell auth-shell ${theme}`}>
    <button className="theme-toggle auth-theme-toggle" onClick={onToggleTheme} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}>
      {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
      <span>{theme === 'light' ? 'Dark mode' : 'Light mode'}</span>
    </button>
    <main className="login-page">
      <div className="login-card">
        <a className="brand login-brand" href="#login">
          <span className="brand-icon"><Sparkles size={18} /></span>
          <span>reviewpilot<small>AI CODE REVIEW</small></span>
        </a>
        <div className="login-heading">
          <span className="login-symbol"><LogIn size={19} /></span>
          <h1>{isResetting ? 'Choose a new password' : isRequestingReset ? 'Reset your password' : isRegistering ? 'Create your account' : 'Welcome back'}</h1>
          <p>{isResetting ? 'Choose a new password for your ReviewPilot account.' : isRequestingReset ? 'Enter your account email and we’ll send you a reset link.' : isRegistering ? 'Create an account for this ReviewPilot instance.' : 'Sign in to your ReviewPilot workspace.'}</p>
        </div>
        {isRequestingReset ? <form className="login-form" onSubmit={submitForgotPassword}>
          <label htmlFor="login-email">EMAIL</label>
          <input id="login-email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required />
          {notice && <p className="login-notice" role="status">{notice}</p>}
          {resetUrl && <a className="reset-link" href={resetUrl}>Open password reset page <ArrowUpRight size={13} /></a>}
          {error && <p className="login-error" role="alert">{error}</p>}
          <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Please wait…' : 'Send reset link'} <ArrowUpRight size={15} /></button>
        </form> : <form className="login-form" onSubmit={isResetting ? submitNewPassword : submit}>
          {!isResetting && <>
            <label htmlFor="login-email">EMAIL</label>
            <input id="login-email" type="email" autoComplete="username" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required />
            {isLogin && savedEmails.length > 0 && <div className="saved-emails" aria-label="Saved email addresses">
              <span>Continue with</span>
              {savedEmails.map((savedEmail) => <button key={savedEmail} type="button" onClick={() => setEmail(savedEmail)}>{savedEmail}</button>)}
            </div>}
          </>}
          <label htmlFor="login-password">{isResetting ? 'NEW PASSWORD' : 'PASSWORD'}</label>
          <input id="login-password" type="password" autoComplete={isResetting || isRegistering ? 'new-password' : 'current-password'} placeholder={isResetting || isRegistering ? 'At least 8 characters' : 'Password'} value={password} onChange={(event) => setPassword(event.target.value)} minLength={isResetting || isRegistering ? 8 : undefined} required />
          {notice && <p className="login-notice" role="status">{notice}</p>}
          {error && <p className="login-error" role="alert">{error}</p>}
          <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Please wait…' : isResetting ? 'Save new password' : isRegistering ? 'Create account' : 'Sign in'} <ArrowUpRight size={15} /></button>
        </form>}
        {isLogin && <button className="auth-switch" onClick={() => { setError(''); setNotice(''); setFlow('forgot'); }}>{'Forgot password?'}</button>}
        {isRegistering && <button className="auth-switch" onClick={() => { setError(''); setNotice(''); setFlow('login'); }}>Already have an account? Sign in</button>}
        {isLogin && <button className="auth-switch" onClick={() => { setError(''); setNotice(''); setFlow('register'); }}>New here? Create an account</button>}
        {(isRequestingReset || isResetting) && <button className="auth-switch" onClick={() => { setError(''); setNotice(''); setFlow('login'); }}>Back to sign in</button>}
        <p className="demo-note">Passwords are securely hashed and are never stored in plain text.</p>
      </div>
      <p className="login-footer">REVIEWPILOT · BUILT FOR BETTER CODE</p>
    </main>
  </div>;
}

export default Login;
