import { useState } from 'react';
import PublicLayout from '../layouts/PublicLayout';
import AlertBanner from '../components/AlertBanner';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import api, { extractErrorMessage } from '../services/api';

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [studentId, setStudentId] = useState(user?.studentId || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setStatusMsg({ type: '', text: '' });
    try {
      await api.put('/auth/profile', { name, studentId, department });
      await refreshUser();
      setStatusMsg({ type: 'success', text: 'Profile updated successfully.' });
    } catch (err) {
      setStatusMsg({ type: 'error', text: extractErrorMessage(err, 'Failed to update profile.') });
    } finally {
      setSaving(false);
    }
  }

  return (
    <PublicLayout>
      <div className="container" style={{ maxWidth: 620, padding: '36px 20px' }}>
        <div className="card" style={{ padding: 28 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
            <div>
              <h1 style={{ margin: 0, fontSize: '1.5rem' }}>My Profile</h1>
              <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                {user?.email}
              </p>
            </div>
            <StatusBadge value={user?.role} />
          </div>

          <AlertBanner
            type={statusMsg.type}
            message={statusMsg.text}
            onClose={() => setStatusMsg({ type: '', text: '' })}
          />

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="prof-name">Full Name</label>
              <input
                id="prof-name"
                className="form-control"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-2" style={{ gap: 12 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="prof-sid">Student / Faculty ID</label>
                <input
                  id="prof-sid"
                  className="form-control"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="prof-dept">Department</label>
                <input
                  id="prof-dept"
                  className="form-control"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>
      </div>
    </PublicLayout>
  );
}
