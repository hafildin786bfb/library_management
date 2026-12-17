import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, KeyRound, Library } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { DEMO_LIBRARIAN, DEMO_PASSWORD } from '../data/seedData.js';
import { isRemoteApiEnabled } from '../services/apiClient.js';

export function LoginPage() {
  const { isAuthenticated, isLoading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    try {
      await login({ identifier, password, remember });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Sign in failed.');
    }
  }

  function fillDemoCredentials() {
    setIdentifier(DEMO_LIBRARIAN.email);
    setPassword(DEMO_PASSWORD);
    setError('');
  }

  return (
    <div className="login-page">
      <section className="login-hero">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div className="brand-mark">
            <Library size={20} />
          </div>
          <div>
            <div className="brand-title">Athenaeum</div>
            <div className="brand-subtitle">Library Management System</div>
          </div>
        </div>

        <div className="hero-quote">
          <h2 className="hero-heading">
            Quiet precision for <em>every shelf</em> and loan.
          </h2>
          <p className="hero-copy">
            Single-console librarian workspace for cataloging volumes, registering members, and
            tracking circulation across the reading room.
          </p>
        </div>

        <div className="hero-stats">
          <div>
            <div className="hero-stat-num">1 Role</div>
            <div className="hero-stat-label">Unified librarian desk</div>
          </div>
          <div>
            <div className="hero-stat-num">Instant</div>
            <div className="hero-stat-label">Issue & return tracking</div>
          </div>
          <div>
            <div className="hero-stat-num">Auto</div>
            <div className="hero-stat-label">Overdue & stock sync</div>
          </div>
        </div>
      </section>

      <section className="login-panel">
        <div className="login-card">
          <div>
            <span className="badge badge-neutral" style={{ marginBottom: 10 }}>
              Librarian Sign In
            </span>
            <h1 className="page-title" style={{ fontSize: '2rem' }}>
              Welcome back
            </h1>
            <p className="page-subtitle" style={{ marginTop: 4 }}>
              Sign in with your librarian account to manage the collection.
            </p>
          </div>

          {error && (
            <div className="alert alert-error" role="alert">
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="form-field">
              <label className="form-label" htmlFor="login-identifier">
                Email or username
              </label>
              <input
                id="login-identifier"
                type="text"
                className="input"
                placeholder="librarian@library.local"
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="login-password">
                Password
              </label>
              <div className="password-wrap">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  className="input"
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: '0.85rem',
                color: 'var(--ink-secondary)',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              Keep me signed in on this workstation
            </label>

            <button type="submit" className="btn btn-primary" disabled={isLoading}>
              <KeyRound size={16} />
              <span>{isLoading ? 'Signing in...' : 'Sign in to Library Desk'}</span>
            </button>
          </form>

          {!isRemoteApiEnabled() && (
            <div className="demo-box">
              <div>
                <div style={{ fontWeight: 600, color: 'var(--ink-primary)' }}>Demo Librarian</div>
                <div className="mono" style={{ color: 'var(--ink-secondary)', marginTop: 2 }}>
                  {DEMO_LIBRARIAN.email} / {DEMO_PASSWORD}
                </div>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={fillDemoCredentials}
              >
                Use Demo
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
