import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { LayoutDashboard, Building2, Users, Calendar, Ticket, CheckSquare, Plus, Trash2, Edit3 } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import AlertBanner from '../components/AlertBanner';
import StatusBadge from '../components/StatusBadge';
import { DashboardSkeleton } from '../components/LoadingSkeleton';
import api, { extractErrorMessage } from '../services/api';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'clubs', label: 'Clubs', icon: Building2 },
  { id: 'users', label: 'Users & Roles', icon: Users },
  { id: 'events', label: 'All Events', icon: Calendar },
  { id: 'registrations', label: 'Registrations', icon: Ticket },
  { id: 'checkins', label: 'Check-ins', icon: CheckSquare },
];

export default function AdminDashboard() {
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [clubs, setClubs] = useState([]);
  const [users, setUsers] = useState([]);
  const [events, setEvents] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [checkIns, setCheckIns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState({ type: '', text: '' });

  const [clubForm, setClubForm] = useState({ id: null, name: '', description: '', category: 'Technology', organiserId: '' });

  async function loadAll() {
    setLoading(true);
    try {
      const [statsRes, clubsRes, usersRes, eventsRes, regsRes, ciRes] = await Promise.all([
        api.get('/users/stats/overview'),
        api.get('/clubs'),
        api.get('/users'),
        api.get('/events?limit=50'),
        api.get('/registrations'),
        api.get('/check-ins'),
      ]);
      setStats(statsRes.data.data.stats);
      setClubs(clubsRes.data.data.clubs || []);
      const userList = usersRes.data.data.users || [];
      setUsers(userList);
      setEvents(eventsRes.data.data.events || []);
      setRegistrations(regsRes.data.data.registrations || []);
      setCheckIns(ciRes.data.data.checkIns || []);

      const defaultOrg = userList.find((u) => u.role === 'organiser' || u.role === 'admin');
      if (defaultOrg && !clubForm.organiserId) {
        setClubForm((p) => ({ ...p, organiserId: defaultOrg.id }));
      }
    } catch (err) {
      setNotice({ type: 'error', text: extractErrorMessage(err, 'Failed to load admin data.') });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleClubSubmit(e) {
    e.preventDefault();
    setNotice({ type: '', text: '' });
    try {
      if (clubForm.id) {
        await api.put(`/clubs/${clubForm.id}`, {
          name: clubForm.name,
          description: clubForm.description,
          category: clubForm.category,
          organiserId: clubForm.organiserId || undefined,
        });
        setNotice({ type: 'success', text: 'Club updated successfully.' });
      } else {
        await api.post('/clubs', {
          name: clubForm.name,
          description: clubForm.description,
          category: clubForm.category,
          organiserId: clubForm.organiserId || undefined,
        });
        setNotice({ type: 'success', text: 'Club created successfully.' });
      }
      setClubForm({ id: null, name: '', description: '', category: 'Technology', organiserId: clubForm.organiserId });
      await loadAll();
    } catch (err) {
      setNotice({ type: 'error', text: extractErrorMessage(err, 'Could not save club.') });
    }
  }

  async function handleDeleteClub(id) {
    if (!window.confirm('Delete this club and all its events?')) return;
    try {
      await api.delete(`/clubs/${id}`);
      setNotice({ type: 'success', text: 'Club deleted.' });
      await loadAll();
    } catch (err) {
      setNotice({ type: 'error', text: extractErrorMessage(err, 'Failed to delete club.') });
    }
  }

  async function handleRoleChange(userId, role) {
    try {
      await api.put(`/users/${userId}/role`, { role });
      setNotice({ type: 'success', text: 'User role updated.' });
      await loadAll();
    } catch (err) {
      setNotice({ type: 'error', text: extractErrorMessage(err, 'Failed to update role.') });
    }
  }

  const organisers = users.filter((u) => u.role === 'organiser' || u.role === 'admin');
  const totalSeatsLeft = events.reduce((acc, ev) => acc + Number(ev.seatsLeft || 0), 0);

  return (
    <DashboardLayout
      title="Admin Console"
      subtitle="Platform-wide oversight of clubs, user roles, events, ticket availability, and check-ins."
      navItems={NAV_ITEMS}
      activeTab={tab}
      onSelectTab={setTab}
    >
      <AlertBanner type={notice.type} message={notice.text} onClose={() => setNotice({ type: '', text: '' })} />

      {loading ? (
        <DashboardSkeleton />
      ) : (
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
        >
          {tab === 'overview' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
              <div className="grid grid-4">
                <div className="stat-card">
                  <div>
                    <div className="stat-label">Total Events</div>
                    <div className="stat-value">{stats?.totalEvents ?? 0}</div>
                  </div>
                  <span className="brand-icon-soft"><Calendar size={20} /></span>
                </div>
                <div className="stat-card">
                  <div>
                    <div className="stat-label">Total Registrations</div>
                    <div className="stat-value" style={{ color: 'var(--primary)' }}>{stats?.totalRegistrations ?? 0}</div>
                  </div>
                  <span className="brand-icon-soft"><Ticket size={20} /></span>
                </div>
                <div className="stat-card">
                  <div>
                    <div className="stat-label">Available Seats</div>
                    <div className="stat-value">{totalSeatsLeft}</div>
                  </div>
                  <span className="brand-icon-soft"><Users size={20} /></span>
                </div>
                <div className="stat-card">
                  <div>
                    <div className="stat-label">Total Check-ins</div>
                    <div className="stat-value" style={{ color: 'var(--success-text)' }}>{stats?.totalCheckIns ?? 0}</div>
                  </div>
                  <span className="brand-icon-soft"><CheckSquare size={20} /></span>
                </div>
              </div>

              <div className="card">
                <h2 style={{ margin: '0 0 14px', fontSize: '1.15rem' }}>Ticket Availability Monitor</h2>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Event</th>
                        <th>Club</th>
                        <th>Status</th>
                        <th>Capacity</th>
                        <th>Booked</th>
                        <th>Seats Left</th>
                      </tr>
                    </thead>
                    <tbody>
                      {events.map((ev) => (
                        <tr key={ev.id}>
                          <td style={{ fontWeight: 600 }}>{ev.title}</td>
                          <td>{ev.clubName}</td>
                          <td><StatusBadge value={ev.status} /></td>
                          <td>{ev.totalCapacity}</td>
                          <td>{ev.registeredCount}</td>
                          <td><strong>{ev.seatsLeft}</strong></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === 'clubs' && (
            <div className="grid grid-2" style={{ alignItems: 'start' }}>
              <form className="card" onSubmit={handleClubSubmit}>
                <h2 style={{ margin: '0 0 14px', fontSize: '1.15rem' }}>
                  {clubForm.id ? 'Edit Club' : 'Create New Club'}
                </h2>
                <div className="form-group">
                  <label className="form-label" htmlFor="adm-club-name">Club Name</label>
                  <input
                    id="adm-club-name"
                    className="form-control"
                    value={clubForm.name}
                    onChange={(e) => setClubForm((p) => ({ ...p, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="adm-club-cat">Category</label>
                  <input
                    id="adm-club-cat"
                    className="form-control"
                    value={clubForm.category}
                    onChange={(e) => setClubForm((p) => ({ ...p, category: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="adm-club-org">Assigned Organiser</label>
                  <select
                    id="adm-club-org"
                    className="form-control"
                    value={clubForm.organiserId}
                    onChange={(e) => setClubForm((p) => ({ ...p, organiserId: e.target.value }))}
                  >
                    {organisers.map((org) => (
                      <option key={org.id} value={org.id}>{org.name} ({org.role})</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="adm-club-desc">Description</label>
                  <textarea
                    id="adm-club-desc"
                    rows={3}
                    className="form-control"
                    value={clubForm.description}
                    onChange={(e) => setClubForm((p) => ({ ...p, description: e.target.value }))}
                    required
                  />
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button type="submit" className="btn btn-primary btn-sm">
                    <Plus size={15} /> {clubForm.id ? 'Update Club' : 'Create Club'}
                  </button>
                  {clubForm.id && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setClubForm({ id: null, name: '', description: '', category: 'Technology', organiserId: organisers[0]?.id || '' })}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              <div className="card">
                <h2 style={{ margin: '0 0 14px', fontSize: '1.15rem' }}>Registered Clubs ({clubs.length})</h2>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Category</th>
                        <th>Organiser</th>
                        <th>Events</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {clubs.map((c) => (
                        <tr key={c.id}>
                          <td style={{ fontWeight: 600 }}>{c.name}</td>
                          <td>{c.category}</td>
                          <td>{c.organiserName}</td>
                          <td>{c.eventCount}</td>
                          <td>
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() =>
                                  setClubForm({
                                    id: c.id,
                                    name: c.name,
                                    description: c.description,
                                    category: c.category,
                                    organiserId: c.organiserId,
                                  })
                                }
                              >
                                <Edit3 size={14} />
                              </button>
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() => handleDeleteClub(c.id)}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === 'users' && (
            <div className="card">
              <h2 style={{ margin: '0 0 14px', fontSize: '1.15rem' }}>User Management ({users.length})</h2>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Student ID</th>
                      <th>Department</th>
                      <th>Current Role</th>
                      <th>Change Role</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td style={{ fontWeight: 600 }}>{u.name}</td>
                        <td>{u.email}</td>
                        <td>{u.studentId || '-'}</td>
                        <td>{u.department || '-'}</td>
                        <td><StatusBadge value={u.role} /></td>
                        <td>
                          <select
                            aria-label={`Role for ${u.name}`}
                            className="form-control"
                            style={{ padding: '6px 10px', width: 'auto' }}
                            value={u.role}
                            onChange={(e) => handleRoleChange(u.id, e.target.value)}
                          >
                            <option value="attendee">attendee</option>
                            <option value="organiser">organiser</option>
                            <option value="admin">admin</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'events' && (
            <div className="card">
              <h2 style={{ margin: '0 0 14px', fontSize: '1.15rem' }}>All Platform Events ({events.length})</h2>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Club</th>
                      <th>Date</th>
                      <th>Venue</th>
                      <th>Status</th>
                      <th>Seats Left</th>
                    </tr>
                  </thead>
                  <tbody>
                    {events.map((ev) => (
                      <tr key={ev.id}>
                        <td style={{ fontWeight: 600 }}>{ev.title}</td>
                        <td>{ev.clubName}</td>
                        <td>{new Date(ev.eventDate).toLocaleDateString()}</td>
                        <td>{ev.venue}</td>
                        <td><StatusBadge value={ev.status} /></td>
                        <td>{ev.seatsLeft} / {ev.totalCapacity}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'registrations' && (
            <div className="card">
              <h2 style={{ margin: '0 0 14px', fontSize: '1.15rem' }}>All Registrations ({registrations.length})</h2>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Attendee</th>
                      <th>Event</th>
                      <th>Ticket Type</th>
                      <th>Ticket Code</th>
                      <th>Status</th>
                      <th>Check-in</th>
                    </tr>
                  </thead>
                  <tbody>
                    {registrations.map((r) => (
                      <tr key={r.id}>
                        <td>{r.attendeeName}</td>
                        <td>{r.eventTitle}</td>
                        <td>{r.ticketTypeName}</td>
                        <td><code>{r.ticketCode}</code></td>
                        <td><StatusBadge value={r.status} /></td>
                        <td><StatusBadge value={r.checkedIn ? 'checked_in' : 'pending'} label={r.checkedIn ? 'Checked In' : 'Pending'} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'checkins' && (
            <div className="card">
              <h2 style={{ margin: '0 0 14px', fontSize: '1.15rem' }}>Check-in Audit Log ({checkIns.length})</h2>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Attendee</th>
                      <th>Event</th>
                      <th>Ticket Code</th>
                      <th>Verified By</th>
                      <th>Timestamp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {checkIns.map((ci) => (
                      <tr key={ci.id}>
                        <td>{ci.attendeeName}</td>
                        <td>{ci.eventTitle}</td>
                        <td><code>{ci.ticketCode}</code></td>
                        <td>{ci.checkedInByName}</td>
                        <td>{new Date(ci.checkedInAt).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </DashboardLayout>
  );
}
