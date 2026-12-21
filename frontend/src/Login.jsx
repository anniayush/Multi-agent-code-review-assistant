import { useState } from 'react';
import { ArrowUpRight, LogIn, Moon, Sparkles, Sun } from 'lucide-react';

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
  const [creatingAccount, setCreatingAccount] = useState(false);
  const [busy, setBusy] = useState(false);
  const [savedEmails, setSavedEmails] = useState(readSavedEmails);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onSignIn(email, password, creatingAccount ? 'register' : 'login');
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
          <h1>{creatingAccount ? 'Create your account' : 'Welcome back'}</h1>
          <p>{creatingAccount ? 'Create an account for this local ReviewPilot instance.' : 'Sign in to your ReviewPilot workspace.'}</p>
        </div>
        <form className="login-form" onSubmit={submit}>
          <label htmlFor="login-email">EMAIL</label>
          <input id="login-email" type="email" autoComplete="username" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required />
          {!creatingAccount && savedEmails.length > 0 && <div className="saved-emails" aria-label="Saved email addresses">
            <span>Continue with</span>
            {savedEmails.map((savedEmail) => <button key={savedEmail} type="button" onClick={() => setEmail(savedEmail)}>{savedEmail}</button>)}
          </div>}
          <label htmlFor="login-password">PASSWORD</label>
          <input id="login-password" type="password" autoComplete={creatingAccount ? 'new-password' : 'current-password'} placeholder={creatingAccount ? 'At least 8 characters' : 'Password'} value={password} onChange={(event) => setPassword(event.target.value)} minLength={creatingAccount ? 8 : undefined} required />
          {error && <p className="login-error" role="alert">{error}</p>}
          <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Please wait…' : creatingAccount ? 'Create account' : 'Sign in'} <ArrowUpRight size={15} /></button>
        </form>
        <button className="auth-switch" onClick={() => { setError(''); setCreatingAccount((value) => !value); }}>{creatingAccount ? 'Already have an account? Sign in' : 'New here? Create an account'}</button>
        <p className="demo-note">Local development authentication. Passwords are hashed by the Node auth service and are not stored in plain text.</p>
      </div>
      <p className="login-footer">REVIEWPILOT · BUILT FOR BETTER CODE</p>
    </main>
  </div>;
}

export default Login;
