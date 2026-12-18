import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout';
import AlertBanner from '../components/AlertBanner';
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
    department: 'AIML',
  });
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
      <div className="container" style={{ maxWidth: 520, padding: '44px 20px' }}>
        <div className="card" style={{ padding: 28 }}>
          <h1 style={{ margin: '0 0 6px', fontSize: '1.5rem' }}>Create Account</h1>
          <p style={{ margin: '0 0 20px', color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
            Register as a student attendee or club organiser on CampusPass.
          </p>

          <AlertBanner type="error" message={error} onClose={() => setError('')} />

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="reg-name">Full Name</label>
              <input
                id="reg-name"
                className="form-control"
                value={form.name}
                onChange={(e) => updateField('name', e.target.value)}
                placeholder="e.g., Gopularam Architha"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-email">College Email</label>
              <input
                id="reg-email"
                type="email"
                className="form-control"
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
                placeholder="student@college.edu"
                required
              />
            </div>

            <div className="grid grid-2" style={{ gap: 12 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-student-id">Student / Roll ID</label>
                <input
                  id="reg-student-id"
                  className="form-control"
                  value={form.studentId}
                  onChange={(e) => updateField('studentId', e.target.value)}
                  placeholder="24AIML03"
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-dept">Department</label>
                <input
                  id="reg-dept"
                  className="form-control"
                  value={form.department}
                  onChange={(e) => updateField('department', e.target.value)}
                  placeholder="AIML"
                />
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
              <input
                id="reg-password"
                type="password"
                className="form-control"
                value={form.password}
                onChange={(e) => updateField('password', e.target.value)}
                placeholder="Create a secure password"
                minLength={6}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
              {submitting ? 'Creating Account...' : 'Register'}
            </button>
          </form>

          <p style={{ margin: '18px 0 0', textAlign: 'center', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
            Already registered? <Link to="/login">Sign in</Link>
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}
