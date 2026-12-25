import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, MapPin, Building2, Clock, Ticket, ArrowLeft, CheckCircle2, Sparkles, Users, Download, Mail } from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import StatusBadge from '../components/StatusBadge';
import AlertBanner from '../components/AlertBanner';
import TicketQrSvg from '../components/TicketQrSvg';
import LoadingSpinner from '../components/LoadingSpinner';
import api, { downloadTicketPdfFile, extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function EventDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();

  const [event, setEvent] = useState(null);
  const [selectedTicketId, setSelectedTicketId] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);
  const [existingRegistration, setExistingRegistration] = useState(null);
  const [emailStatus, setEmailStatus] = useState(null);
  const [resending, setResending] = useState(false);

  async function fetchDetails() {
    setLoading(true);
    setError('');
    try {
      const eventPromise = api.get(`/events/${id}`);
      const regPromise =
        user?.role === 'attendee'
          ? api.get('/registrations', { params: { eventId: id } }).catch(() => null)
          : Promise.resolve(null);

      const [res, regRes] = await Promise.all([eventPromise, regPromise]);
      const ev = res.data.data.event;
      setEvent(ev);
      const firstAvailable = (ev.ticketTypes || []).find((t) => t.availableSeats > 0);
      if (firstAvailable) setSelectedTicketId(firstAvailable.id);

      if (regRes?.data?.data?.registrations) {
        const active = regRes.data.data.registrations.find(
          (r) => String(r.eventId) === String(ev.id) && r.status === 'confirmed'
        );
        setExistingRegistration(active || null);
      } else if (user?.role !== 'attendee') {
        setExistingRegistration(null);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load event details.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchDetails();
  }, [id, user?.id, user?.role]);

  async function handleRegister(e) {
    e.preventDefault();
    if (!selectedTicketId) {
      setError('Please select an available ticket type.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const res = await api.post('/registrations', {
        eventId: event.id,
        ticketTypeId: selectedTicketId,
      });
      setConfirmation(res.data.data.registration);
      setEmailStatus(res.data.data.emailStatus || null);
      await fetchDetails();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not complete registration.'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResendEmail(activeReg) {
    setResending(true);
    setError('');
    try {
      const res = await api.post(`/registrations/${activeReg.id}/resend-email`);
      setEmailStatus(
        res.data.data?.emailStatus || {
          sent: true,
          mode: 'smtp',
          message: res.data.message || `Ticket email sent successfully to ${activeReg.attendeeEmail}.`,
        }
      );
    } catch (err) {
      setEmailStatus({
        sent: false,
        mode: 'failed',
        message: extractErrorMessage(err, 'Email delivery failed. Please check SMTP configuration or try again.'),
      });
    } finally {
      setResending(false);
    }
  }

  return (
    <PublicLayout>
      <div className="container" style={{ paddingTop: 30, paddingBottom: 52 }}>
        <Link to="/events" className="btn btn-secondary btn-sm" style={{ marginBottom: 20 }}>
          <ArrowLeft size={15} /> Back to Browse Events
        </Link>

        {loading ? (
          <LoadingSpinner label="Loading event details..." />
        ) : !event ? (
          <AlertBanner type="error" message={error || 'Event not found.'} />
        ) : (
          <div className="grid grid-2" style={{ alignItems: 'start', gap: 26 }}>
            <motion.div
              className="card-elevated"
              style={{ padding: 0, overflow: 'hidden' }}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div
                style={{
                  height: 300,
                  background:
                    'radial-gradient(circle at 80% 20%, rgba(99, 102, 241, 0.16), transparent 55%), linear-gradient(135deg, #eff6ff 0%, #eef2ff 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderBottom: '1px solid var(--border)',
                  position: 'relative',
                }}
              >
                {event.posterPath ? (
                  <img
                    src={event.posterPath}
                    alt={`${event.title} poster`}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <div style={{ textAlign: 'center', padding: 24 }}>
                    <span className="brand-icon-soft" style={{ width: 56, height: 56, marginBottom: 12 }}>
                      <Sparkles size={26} />
                    </span>
                    <div style={{ fontWeight: 700, fontSize: '1.25rem', color: 'var(--text-primary)' }}>
                      {event.category}
                    </div>
                    <div style={{ color: 'var(--text-muted)', marginTop: 4 }}>{event.clubName}</div>
                  </div>
                )}
                <div style={{ position: 'absolute', top: 14, right: 14, display: 'flex', gap: 8 }}>
                  <StatusBadge value={event.status} />
                </div>
              </div>

              <div style={{ padding: 26 }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 12 }}>
                  <span className="badge badge-indigo">{event.category}</span>
                  <span className="badge badge-neutral">
                    <Users size={12} /> {event.seatsLeft} seats left
                  </span>
                </div>
                <h1 style={{ margin: '0 0 12px', fontSize: '1.7rem' }}>{event.title}</h1>
                {event.description && (
                  <p style={{ color: 'var(--text-secondary)', whiteSpace: 'pre-line', margin: '0 0 22px', lineHeight: 1.7 }}>
                    {event.description}
                  </p>
                )}

                <div
                  style={{
                    display: 'grid',
                    gap: 12,
                    padding: 16,
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-page)',
                    border: '1px solid var(--border)',
                    fontSize: '0.92rem',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Building2 size={16} color="var(--primary)" />
                    <span><strong>Organising Club:</strong> {event.clubName}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Calendar size={16} color="var(--primary)" />
                    <span><strong>Event Date:</strong> {new Date(event.eventDate).toLocaleString()}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Clock size={16} color="var(--primary)" />
                    <span><strong>Registration Closes:</strong> {new Date(event.registrationDeadline).toLocaleString()}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <MapPin size={16} color="var(--primary)" />
                    <span><strong>Venue:</strong> {event.venue}</span>
                  </div>
                </div>
              </div>
            </motion.div>

            <motion.div
              id="register"
              className="card-elevated"
              style={{ padding: 26 }}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08 }}
            >
              <h2 style={{ margin: '0 0 6px', fontSize: '1.3rem' }}>Tickets &amp; Registration</h2>
              <p style={{ margin: '0 0 20px', color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                Available Seats: <strong>{event.seatsLeft}</strong> of {event.totalCapacity}
              </p>

              <AlertBanner type="error" message={error} onClose={() => setError('')} />

              {(confirmation || existingRegistration) && (() => {
                const activeReg = confirmation || existingRegistration;
                return (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="alert alert-success"
                    style={{ flexDirection: 'column', alignItems: 'stretch', gap: 12 }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
                      <CheckCircle2 size={18} /> {confirmation ? 'Registration Confirmed!' : 'Already Registered'}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, background: '#ffffff', padding: 12, borderRadius: 10, border: '1px solid #a7f3d0' }}>
                      <div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Your Unique Ticket ID</div>
                        <code style={{ fontWeight: 700, fontSize: '0.98rem', color: 'var(--primary)' }}>
                          {activeReg.ticketCode}
                        </code>
                      </div>
                      {activeReg.qrDataUrl ? (
                        <img
                          src={activeReg.qrDataUrl}
                          alt={`QR code for ${activeReg.ticketCode}`}
                          style={{ width: 72, height: 72, borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff' }}
                        />
                      ) : (
                        <TicketQrSvg code={activeReg.ticketCode} size={66} />
                      )}
                    </div>

                    {emailStatus && (
                      <div
                        style={{
                          fontSize: '0.84rem',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 8,
                          flexWrap: 'wrap',
                          padding: '10px 12px',
                          borderRadius: 8,
                          background: emailStatus.sent ? '#ecfdf5' : '#fffbeb',
                          border: `1px solid ${emailStatus.sent ? '#a7f3d0' : '#fde68a'}`,
                          color: emailStatus.sent ? '#065f46' : '#92400e',
                        }}
                      >
                        <Mail size={15} style={{ marginTop: 2, flexShrink: 0 }} />
                        <div style={{ flex: 1 }}>
                          <div>{emailStatus.message}</div>
                          {!emailStatus.sent && emailStatus.error && emailStatus.error !== emailStatus.message && (
                            <div style={{ fontSize: '0.78rem', marginTop: 3, opacity: 0.9 }}>
                              Reason: {emailStatus.error}
                            </div>
                          )}
                          {emailStatus.previewUrl && (
                            <a href={emailStatus.previewUrl} target="_blank" rel="noreferrer" style={{ fontWeight: 600 }}>
                              Open Email Preview
                            </a>
                          )}
                        </div>
                      </div>
                    )}

                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => downloadTicketPdfFile(activeReg.id, activeReg.ticketCode)}
                      >
                        <Download size={14} /> Download PDF Ticket
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={resending}
                        onClick={() => handleResendEmail(activeReg)}
                      >
                        <Mail size={14} /> {resending ? 'Sending...' : 'Resend Email'}
                      </button>
                      <Link to="/attendee" className="btn btn-soft btn-sm">
                        View My Tickets
                      </Link>
                    </div>
                  </motion.div>
                );
              })()}

              {(event.ticketTypes || []).length === 0 ? (
                <div style={{ color: 'var(--text-secondary)', padding: '16px 0' }}>
                  No ticket types have been configured for this event yet.
                </div>
              ) : (
                <form onSubmit={handleRegister}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
                    {event.ticketTypes.map((tt) => {
                      const soldOut = tt.availableSeats <= 0;
                      const isAlreadyRegistered = Boolean(confirmation || existingRegistration);
                      const selected = selectedTicketId === tt.id;
                      return (
                        <label
                          key={tt.id}
                          style={{
                            border: `1.5px solid ${selected ? 'var(--primary)' : 'var(--border)'}`,
                            background: selected ? 'var(--bg-blue-soft)' : 'var(--bg-surface)',
                            borderRadius: 'var(--radius-sm)',
                            padding: 15,
                            cursor: soldOut || isAlreadyRegistered ? 'not-allowed' : 'pointer',
                            opacity: soldOut ? 0.65 : 1,
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 12,
                            transition: 'border-color 0.15s ease, background-color 0.15s ease',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                            <input
                              type="radio"
                              name="ticketType"
                              value={tt.id}
                              disabled={soldOut || isAlreadyRegistered}
                              checked={selected}
                              onChange={() => setSelectedTicketId(tt.id)}
                              style={{ marginTop: 4 }}
                            />
                            <div>
                              <div style={{ fontWeight: 600 }}>{tt.name}</div>
                              {tt.description && (
                                <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                                  {tt.description}
                                </div>
                              )}
                              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 3 }}>
                                {soldOut ? 'Sold Out' : `${tt.availableSeats} of ${tt.quantity} seats left`}
                              </div>
                            </div>
                          </div>
                          <div style={{ fontWeight: 700, color: 'var(--primary)', whiteSpace: 'nowrap' }}>
                            {tt.price === 0 ? 'Free' : `Rs. ${tt.price}`}
                          </div>
                        </label>
                      );
                    })}
                  </div>

                  {!user ? (
                    <Link to="/login" className="btn btn-primary btn-lg" style={{ width: '100%' }}>
                      Sign In as Attendee to Register
                    </Link>
                  ) : user.role !== 'attendee' ? (
                    <AlertBanner
                      type="info"
                      message={`Signed in as ${user.role}. Event ticket registration is only available to attendee accounts.`}
                    />
                  ) : confirmation || existingRegistration ? (
                    <button
                      type="button"
                      className="btn btn-lg"
                      disabled
                      style={{
                        width: '100%',
                        background: '#ecfdf5',
                        color: '#047857',
                        border: '1px solid #a7f3d0',
                        cursor: 'default',
                      }}
                    >
                      <CheckCircle2 size={17} /> Registered
                    </button>
                  ) : (
                    <motion.button
                      type="submit"
                      className="btn btn-primary btn-lg"
                      style={{ width: '100%' }}
                      whileHover={{ scale: 1.01 }}
                      whileTap={{ scale: 0.99 }}
                      disabled={submitting || event.status !== 'published' || event.seatsLeft === 0}
                    >
                      <Ticket size={17} />
                      {event.seatsLeft === 0
                        ? 'Event Sold Out'
                        : submitting
                        ? 'Confirming Seat...'
                        : 'Register Now'}
                    </motion.button>
                  )}
                </form>
              )}
            </motion.div>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
