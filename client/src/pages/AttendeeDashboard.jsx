import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Ticket, Calendar, MapPin, Compass, Copy, Check, CheckCircle2, Download, Mail, User } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import AlertBanner from '../components/AlertBanner';
import StatusBadge from '../components/StatusBadge';
import EventCard from '../components/EventCard';
import TicketQrSvg from '../components/TicketQrSvg';
import { DashboardSkeleton } from '../components/LoadingSkeleton';
import { staggerContainerVariants, staggerItemVariants } from '../components/MotionPrimitives';
import api, { downloadTicketPdfFile, extractErrorMessage } from '../services/api';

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
  const [copiedId, setCopiedId] = useState(null);
  const [busyActionId, setBusyActionId] = useState(null);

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

  async function handleDownloadPdf(reg) {
    setBusyActionId(`pdf-${reg.id}`);
    try {
      await downloadTicketPdfFile(reg.id, reg.ticketCode);
      setNotice({ type: 'success', text: `Downloaded PDF ticket ${reg.ticketCode}.` });
    } catch (err) {
      setNotice({ type: 'error', text: extractErrorMessage(err, 'Could not download ticket PDF.') });
    } finally {
      setBusyActionId(null);
    }
  }

  async function handleResendEmail(reg) {
    setBusyActionId(`mail-${reg.id}`);
    setNotice({ type: '', text: '' });
    try {
      const res = await api.post(`/registrations/${reg.id}/resend-email`);
      const previewUrl = res.data.data?.emailStatus?.previewUrl;
      const msg = res.data.message || `Ticket email sent successfully to ${reg.attendeeEmail}.`;
      setNotice({
        type: 'success',
        text: previewUrl ? `${msg} (Dev preview: ${previewUrl})` : msg,
      });
    } catch (err) {
      setNotice({ type: 'error', text: extractErrorMessage(err, 'Email delivery failed. Could not resend ticket email.') });
    } finally {
      setBusyActionId(null);
    }
  }

  function handleCopyCode(regId, code) {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedId(regId);
    setTimeout(() => setCopiedId(null), 1800);
  }

  const confirmedCount = registrations.filter((r) => r.status === 'confirmed').length;
  const checkedInCount = registrations.filter((r) => r.checkedIn).length;
  const totalAvailableSeats = events.reduce((acc, ev) => acc + Number(ev.seatsLeft || 0), 0);
  const registeredEventIds = new Set(
    registrations.filter((r) => r.status === 'confirmed').map((r) => String(r.eventId))
  );

  return (
    <DashboardLayout
      title="Attendee Portal"
      subtitle="View your digital event passes, download PDF tickets, or resend them to your email."
      navItems={NAV_ITEMS}
      activeTab={tab}
      onSelectTab={setTab}
    >
      <AlertBanner type={notice.type} message={notice.text} onClose={() => setNotice({ type: '', text: '' })} />

      {loading ? (
        <DashboardSkeleton />
      ) : (
        <>
          <div className="grid grid-4" style={{ marginBottom: 24 }}>
            <div className="stat-card">
              <div>
                <div className="stat-label">Active Passes</div>
                <div className="stat-value">{confirmedCount}</div>
              </div>
              <span className="brand-icon-soft"><Ticket size={20} /></span>
            </div>
            <div className="stat-card">
              <div>
                <div className="stat-label">Checked In</div>
                <div className="stat-value" style={{ color: 'var(--success-text)' }}>{checkedInCount}</div>
              </div>
              <span className="brand-icon-soft"><CheckCircle2 size={20} /></span>
            </div>
            <div className="stat-card">
              <div>
                <div className="stat-label">Open Events</div>
                <div className="stat-value" style={{ color: 'var(--primary)' }}>{events.length}</div>
              </div>
              <span className="brand-icon-soft"><Compass size={20} /></span>
            </div>
            <div className="stat-card">
              <div>
                <div className="stat-label">Available Seats</div>
                <div className="stat-value">{totalAvailableSeats}</div>
              </div>
              <span className="brand-icon-soft"><Calendar size={20} /></span>
            </div>
          </div>

          {tab === 'tickets' ? (
            registrations.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: 42 }}>
                <h2 style={{ margin: '0 0 8px' }}>No Registrations Yet</h2>
                <p style={{ color: 'var(--text-secondary)', margin: '0 0 18px' }}>
                  Browse upcoming college events and claim your digital ticket pass.
                </p>
                <Link to="/events" className="btn btn-primary">Explore Events</Link>
              </div>
            ) : (
              <motion.div
                className="grid grid-2"
                variants={staggerContainerVariants}
                initial="hidden"
                animate="visible"
              >
                {registrations.map((reg) => (
                  <motion.div
                    key={reg.id}
                    variants={staggerItemVariants}
                    whileHover={{ y: -3 }}
                    className="ticket-card"
                    style={{ padding: 22, gap: 14 }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                      <div>
                        <div style={{ fontSize: '0.82rem', color: 'var(--primary)', fontWeight: 600 }}>
                          {reg.clubName}
                        </div>
                        <h3 style={{ margin: '3px 0 0', fontSize: '1.15rem' }}>{reg.eventTitle}</h3>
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

                    <div className="ticket-stub-divider" />

                    <div
                      style={{
                        background: 'linear-gradient(135deg, #eff6ff 0%, #eef2ff 100%)',
                        border: '1px solid #c7d2fe',
                        borderRadius: 'var(--radius-sm)',
                        padding: 14,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 14,
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                          UNIQUE TICKET ID
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                          <code style={{ fontSize: '0.98rem', fontWeight: 700, color: 'var(--primary)' }}>
                            {reg.ticketCode}
                          </code>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            style={{ padding: '4px 8px' }}
                            onClick={() => handleCopyCode(reg.id, reg.ticketCode)}
                            aria-label="Copy ticket code"
                          >
                            {copiedId === reg.id ? <Check size={14} color="var(--success-text)" /> : <Copy size={14} />}
                          </button>
                        </div>
                        <div style={{ fontSize: '0.84rem', marginTop: 6, color: 'var(--text-secondary)' }}>
                          <strong>{reg.ticketTypeName}</strong> •{' '}
                          {reg.ticketPrice === 0 ? 'Free Pass' : `Rs. ${reg.ticketPrice}`}
                        </div>
                      </div>

                      {reg.qrDataUrl ? (
                        <img
                          src={reg.qrDataUrl}
                          alt={`QR code for ${reg.ticketCode}`}
                          style={{
                            width: 78,
                            height: 78,
                            borderRadius: 8,
                            border: '1px solid #cbd5e1',
                            background: '#ffffff',
                            flexShrink: 0,
                          }}
                        />
                      ) : (
                        <TicketQrSvg code={reg.ticketCode} size={74} />
                      )}
                    </div>

                    <div style={{ fontSize: '0.87rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 5 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                        <User size={14} color="var(--primary)" /> {reg.attendeeName} ({reg.attendeeEmail})
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                        <Calendar size={14} color="var(--primary)" /> {new Date(reg.eventDate).toLocaleString()}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                        <MapPin size={14} color="var(--primary)" /> {reg.eventVenue}
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 'auto', paddingTop: 6 }}>
                      {reg.status === 'confirmed' && (
                        <>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={busyActionId === `pdf-${reg.id}`}
                            onClick={() => handleDownloadPdf(reg)}
                          >
                            <Download size={14} />{' '}
                            {busyActionId === `pdf-${reg.id}` ? 'Downloading...' : 'Download PDF'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-soft btn-sm"
                            disabled={busyActionId === `mail-${reg.id}`}
                            onClick={() => handleResendEmail(reg)}
                          >
                            <Mail size={14} />{' '}
                            {busyActionId === `mail-${reg.id}` ? 'Sending...' : 'Resend Email'}
                          </button>
                        </>
                      )}
                      <Link to={`/events/${reg.eventId}`} className="btn btn-secondary btn-sm">
                        View Event
                      </Link>
                      {reg.status === 'confirmed' && !reg.checkedIn && (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleCancelRegistration(reg.id)}
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            )
          ) : (
            <motion.div
              className="grid grid-3"
              variants={staggerContainerVariants}
              initial="hidden"
              animate="visible"
            >
              {events.map((ev) => (
                <EventCard
                  key={ev.id}
                  event={ev}
                  isRegistered={registeredEventIds.has(String(ev.id))}
                />
              ))}
            </motion.div>
          )}
        </>
      )}
    </DashboardLayout>
  );
}
