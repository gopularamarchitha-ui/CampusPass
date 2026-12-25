import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, Eye, EyeOff, LogIn, Ticket } from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import AlertBanner from '../components/AlertBanner';
import GoogleSignInButton from '../components/GoogleSignInButton';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage } from '../services/api';

export default function LoginPage() {
  const { login, getDashboardPath } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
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
      <div className="container" style={{ maxWidth: 470, padding: '52px 20px' }}>
        <motion.div
          className="card-elevated"
          style={{ padding: 30 }}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32 }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
            <span className="brand-icon-soft">
              <Ticket size={20} />
            </span>
            <div>
              <h1 style={{ margin: 0, fontSize: '1.45rem' }}>Welcome Back</h1>
              <p style={{ margin: '2px 0 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                Sign in to manage events and view your passes.
              </p>
            </div>
          </div>

          <AlertBanner type="error" message={error} onClose={() => setError('')} />

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="login-email">Email Address</label>
              <div className="input-with-icon">
                <span className="input-icon-left"><Mail size={16} /></span>
                <input
                  id="login-email"
                  type="email"
                  className="form-control"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@gmail.com"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="login-password">Password</label>
              <div className="input-with-icon">
                <span className="input-icon-left"><Lock size={16} /></span>
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-control"
                  style={{ paddingRight: 40 }}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  className="input-toggle-right"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <motion.button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%' }}
              disabled={submitting}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
            >
              <LogIn size={17} /> {submitting ? 'Signing in...' : 'Sign In'}
            </motion.button>
          </form>

          <GoogleSignInButton
            onSuccess={(loggedUser) => {
              const redirectTo = location.state?.from?.pathname || getDashboardPath(loggedUser.role);
              navigate(redirectTo, { replace: true });
            }}
            onError={(msg) => setError(msg)}
          />

          <div style={{ marginTop: 22, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
            <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>
              Quick Fill Demo Accounts (Password: Demo@1234)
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

          <p style={{ margin: '20px 0 0', textAlign: 'center', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
            New to CampusPass? <Link to="/register" style={{ fontWeight: 600 }}>Create an account</Link>
          </p>
        </motion.div>
      </div>
    </PublicLayout>
  );
}
