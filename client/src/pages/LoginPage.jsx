import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout';
import AlertBanner from '../components/AlertBanner';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage } from '../services/api';

export default function LoginPage() {
  const { login, getDashboardPath } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      const redirectTo = location.state?.from?.pathname || getDashboardPath(user.role);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid login credentials.'));
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemo(demoEmail) {
    setEmail(demoEmail);
    setPassword('Demo@1234');
  }

  return (
    <PublicLayout>
      <div className="container" style={{ maxWidth: 460, padding: '48px 20px' }}>
        <div className="card" style={{ padding: 28 }}>
          <h1 style={{ margin: '0 0 6px', fontSize: '1.5rem' }}>Welcome Back</h1>
          <p style={{ margin: '0 0 20px', color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
            Sign in to access events, tickets, and your role dashboard.
          </p>

          <AlertBanner type="error" message={error} onClose={() => setError('')} />

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="login-email">Email Address</label>
              <input
                id="login-email"
                type="email"
                className="form-control"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@college.edu"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                className="form-control"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
              {submitting ? 'Signing in...' : 'Login'}
            </button>
          </form>

          <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
            <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>
              Quick Fill Seeded Demo Accounts (Password: Demo@1234)
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => fillDemo('admin@college.edu')}>
                Admin
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => fillDemo('organiser@college.edu')}>
                Organiser
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => fillDemo('attendee@college.edu')}>
                Attendee
              </button>
            </div>
          </div>

          <p style={{ margin: '18px 0 0', textAlign: 'center', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
            New student or club coordinator? <Link to="/register">Create an account</Link>
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}
