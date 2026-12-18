import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Ticket, Calendar, MapPin, Compass } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import AlertBanner from '../components/AlertBanner';
import StatusBadge from '../components/StatusBadge';
import EventCard from '../components/EventCard';
import LoadingSpinner from '../components/LoadingSpinner';
import api, { extractErrorMessage } from '../services/api';

const NAV_ITEMS = [
  { id: 'tickets', label: 'My Tickets', icon: Ticket },
  { id: 'events', label: 'Available Events', icon: Compass },
];

export default function AttendeeDashboard() {
  const [tab, setTab] = useState('tickets');
  const [registrations, setRegistrations] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState({ type: '', text: '' });

  async function loadAttendeeData() {
    setLoading(true);
    try {
      const [regRes, evRes] = await Promise.all([
        api.get('/registrations'),
        api.get('/events?limit=12'),
      ]);
      setRegistrations(regRes.data.data.registrations || []);
      setEvents(evRes.data.data.events || []);
    } catch (err) {
      setNotice({ type: 'error', text: extractErrorMessage(err, 'Failed to load your tickets.') });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAttendeeData();
  }, []);

  async function handleCancelRegistration(regId) {
    if (!window.confirm('Cancel this event registration?')) return;
    try {
      await api.put(`/registrations/${regId}`, { status: 'cancelled' });
      setNotice({ type: 'success', text: 'Registration cancelled.' });
      await loadAttendeeData();
    } catch (err) {
      setNotice({ type: 'error', text: extractErrorMessage(err, 'Could not cancel registration.') });
    }
  }

  return (
    <DashboardLayout
      title="Attendee Portal"
      subtitle="View your event passes, unique check-in ticket codes, and discover upcoming campus events."
      navItems={NAV_ITEMS}
      activeTab={tab}
      onSelectTab={setTab}
    >
      <AlertBanner type={notice.type} message={notice.text} onClose={() => setNotice({ type: '', text: '' })} />

      {loading ? (
        <LoadingSpinner label="Loading your passes..." />
      ) : tab === 'tickets' ? (
        registrations.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 36 }}>
            <h2 style={{ margin: '0 0 8px' }}>No Registrations Yet</h2>
            <p style={{ color: 'var(--text-secondary)', margin: '0 0 18px' }}>
              Browse upcoming college events and claim your ticket pass.
            </p>
            <Link to="/events" className="btn btn-primary">Browse Events</Link>
          </div>
        ) : (
          <div className="grid grid-2">
            {registrations.map((reg) => (
              <div key={reg.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                  <div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--primary)', fontWeight: 600 }}>
                      {reg.clubName}
                    </div>
                    <h3 style={{ margin: '2px 0 0', fontSize: '1.12rem' }}>{reg.eventTitle}</h3>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <StatusBadge value={reg.status} />
                    {reg.status === 'confirmed' && (
                      <StatusBadge
                        value={reg.checkedIn ? 'checked_in' : 'pending'}
                        label={reg.checkedIn ? 'Checked In' : 'Not Checked In'}
                      />
                    )}
                  </div>
                </div>

                <div
                  style={{
                    background: 'var(--bg-blue-soft)',
                    border: '1px dashed #93c5fd',
                    borderRadius: 'var(--radius-sm)',
                    padding: '12px 14px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Check-in Ticket Code</div>
                    <code style={{ fontSize: '1.12rem', fontWeight: 700, color: 'var(--primary)' }}>
                      {reg.ticketCode}
                    </code>
                  </div>
                  <div style={{ textAlign: 'right', fontSize: '0.86rem' }}>
                    <div style={{ fontWeight: 600 }}>{reg.ticketTypeName}</div>
                    <div style={{ color: 'var(--text-muted)' }}>
                      {reg.ticketPrice === 0 ? 'Free' : `Rs. ${reg.ticketPrice}`}
                    </div>
                  </div>
                </div>

                <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Calendar size={14} /> {new Date(reg.eventDate).toLocaleString()}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <MapPin size={14} /> {reg.eventVenue}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 6 }}>
                  <Link to={`/events/${reg.eventId}`} className="btn btn-secondary btn-sm">
                    Event Details
                  </Link>
                  {reg.status === 'confirmed' && !reg.checkedIn && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => handleCancelRegistration(reg.id)}
                    >
                      Cancel Registration
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <div className="grid grid-3">
          {events.map((ev) => (
            <EventCard key={ev.id} event={ev} />
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
