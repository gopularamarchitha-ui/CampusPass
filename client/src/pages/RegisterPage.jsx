import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { User, Mail, Lock, Eye, EyeOff, UserPlus, IdCard, Building } from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import AlertBanner from '../components/AlertBanner';
import GoogleSignInButton from '../components/GoogleSignInButton';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage } from '../services/api';

export default function RegisterPage() {
  const { register, getDashboardPath } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'attendee',
    studentId: '',
    department: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!form.name.trim() || !form.email.trim() || form.password.length < 6) {
      setError('Name, valid email, and a password of at least 6 characters are required.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await register(form);
      navigate(getDashboardPath(user.role), { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Registration failed.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PublicLayout>
      <div className="container" style={{ maxWidth: 530, padding: '48px 20px' }}>
        <motion.div
          className="card-elevated"
          style={{ padding: 30 }}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32 }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
            <span className="brand-icon-soft">
              <UserPlus size={20} />
            </span>
            <div>
              <h1 style={{ margin: 0, fontSize: '1.45rem' }}>Create Account</h1>
              <p style={{ margin: '2px 0 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                Join CampusPass as a student attendee or club organiser.
              </p>
            </div>
          </div>

          <AlertBanner type="error" message={error} onClose={() => setError('')} />

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="reg-name">Full Name</label>
              <div className="input-with-icon">
                <span className="input-icon-left"><User size={16} /></span>
                <input
                  id="reg-name"
                  className="form-control"
                  value={form.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  placeholder="Enter your full name"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-email">Email Address (Personal or College)</label>
              <div className="input-with-icon">
                <span className="input-icon-left"><Mail size={16} /></span>
                <input
                  id="reg-email"
                  type="email"
                  className="form-control"
                  value={form.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  placeholder="you@gmail.com"
                  required
                />
              </div>
            </div>

            <div className="grid grid-2" style={{ gap: 12 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-student-id">Student / Roll ID</label>
                <div className="input-with-icon">
                  <span className="input-icon-left"><IdCard size={16} /></span>
                  <input
                    id="reg-student-id"
                    className="form-control"
                    value={form.studentId}
                    onChange={(e) => updateField('studentId', e.target.value)}
                    placeholder="e.g., CS202601"
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-dept">Department</label>
                <div className="input-with-icon">
                  <span className="input-icon-left"><Building size={16} /></span>
                  <input
                    id="reg-dept"
                    className="form-control"
                    value={form.department}
                    onChange={(e) => updateField('department', e.target.value)}
                    placeholder="e.g., Computer Science"
                  />
                </div>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-role">Account Role</label>
              <select
                id="reg-role"
                className="form-control"
                value={form.role}
                onChange={(e) => updateField('role', e.target.value)}
              >
                <option value="attendee">Attendee (Student)</option>
                <option value="organiser">Organiser (Club Coordinator)</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-password">Password (min 6 characters)</label>
              <div className="input-with-icon">
                <span className="input-icon-left"><Lock size={16} /></span>
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-control"
                  style={{ paddingRight: 40 }}
                  value={form.password}
                  onChange={(e) => updateField('password', e.target.value)}
                  placeholder="Create a secure password"
                  minLength={6}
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
              <UserPlus size={17} /> {submitting ? 'Creating Account...' : 'Create Account'}
            </motion.button>
          </form>

          <GoogleSignInButton
            role={form.role}
            onSuccess={(googleUser) => navigate(getDashboardPath(googleUser.role), { replace: true })}
            onError={(msg) => setError(msg)}
          />

          <p style={{ margin: '20px 0 0', textAlign: 'center', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
            Already have an account? <Link to="/login" style={{ fontWeight: 600 }}>Sign in</Link>
          </p>
        </motion.div>
      </div>
    </PublicLayout>
  );
}
