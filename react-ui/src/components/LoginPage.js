import { useState } from 'react';
import { apiRequest } from '../api';
import Brand from './Brand';

function LoginPage({ onAuthenticated, notice }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);

    try {
      const path = mode === 'login' ? '/auth/login' : '/auth/register';
      const body = mode === 'login' ? { email, password } : { name, email, password };
      const result = await apiRequest(path, {
        method: 'POST',
        body: JSON.stringify(body),
      });

      window.sessionStorage.setItem('bankToken', result.token);
      onAuthenticated(result.token);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  function changeMode(nextMode) {
    setMode(nextMode);
    setError('');
  }

  return (
    <main className="auth-page">
      <section className="auth-story">
        <Brand />
        <div className="story-content">
          <div className="story-kicker"><span /> Your money, in focus</div>
          <h1>Banking that keeps life moving.</h1>
          <p>
            A clearer view of your accounts and every transfer, all in one
            secure place.
          </p>
          <div className="story-note">
            <span className="note-check" aria-hidden="true">✓</span>
            <span>Private access to your banking dashboard</span>
          </div>
        </div>
        <div className="story-footer">Northstar Bank · Simple banking, thoughtfully done</div>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <div className="mobile-brand"><Brand compact /></div>
          <p className="eyebrow">{mode === 'login' ? 'WELCOME BACK' : 'GET STARTED'}</p>
          <h2>{mode === 'login' ? 'Sign in to your account' : 'Create your account'}</h2>
          <p className="auth-subtitle">
            {mode === 'login'
              ? 'Enter your details to access your accounts.'
              : 'Create a customer account to get started.'}
          </p>
          {notice && <div className="alert alert-error" role="status">{notice}</div>}

          <form onSubmit={handleSubmit} className="auth-form">
            {mode === 'register' && (
              <label className="field">
                <span>Full name</span>
                <input
                  autoComplete="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Your name"
                  required
                />
              </label>
            )}
            <label className="field">
              <span>Email address</span>
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
              />
            </label>
            <label className="field">
              <span>Password</span>
              <input
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={mode === 'login' ? 'Enter your password' : 'At least 10 characters'}
                minLength={mode === 'register' ? 10 : undefined}
                required
              />
            </label>
            {error && <div className="alert alert-error" role="alert">{error}</div>}
            <button className="button button-primary auth-submit" type="submit" disabled={busy}>
              {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
              {!busy && <span aria-hidden="true">→</span>}
            </button>
          </form>

          <div className="auth-switch">
            {mode === 'login' ? (
              <>
                New to Northstar?
                <button type="button" onClick={() => changeMode('register')}>Create an account</button>
              </>
            ) : (
              <>
                Already have an account?
                <button type="button" onClick={() => changeMode('login')}>Sign in</button>
              </>
            )}
          </div>
          <p className="auth-security">
            <span aria-hidden="true">▣</span> Your connection is protected
          </p>
        </div>
      </section>
    </main>
  );
}

export default LoginPage;
