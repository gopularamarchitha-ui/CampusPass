import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Calendar, MapPin, Building2, Clock, Ticket, ArrowLeft, CheckCircle2 } from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import StatusBadge from '../components/StatusBadge';
import AlertBanner from '../components/AlertBanner';
import LoadingSpinner from '../components/LoadingSpinner';
import api, { extractErrorMessage } from '../services/api';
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

  async function fetchDetails() {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/events/${id}`);
      const ev = res.data.data.event;
      setEvent(ev);
      const firstAvailable = (ev.ticketTypes || []).find((t) => t.availableSeats > 0);
      if (firstAvailable) setSelectedTicketId(firstAvailable.id);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load event details.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchDetails();
  }, [id]);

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
      await fetchDetails();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not complete registration.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PublicLayout>
      <div className="container" style={{ paddingTop: 28, paddingBottom: 48 }}>
        <Link to="/events" className="btn btn-secondary btn-sm" style={{ marginBottom: 20 }}>
          <ArrowLeft size={15} /> Back to Events
        </Link>

        {loading ? (
          <LoadingSpinner label="Loading event details..." />
        ) : !event ? (
          <AlertBanner type="error" message={error || 'Event not found.'} />
        ) : (
          <div className="grid grid-2" style={{ alignItems: 'start' }}>
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <div
                style={{
                  height: 280,
                  background: 'linear-gradient(135deg, #eff6ff 0%, #eef2ff 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderBottom: '1px solid var(--border)',
                }}
              >
                {event.posterPath ? (
                  <img
                    src={event.posterPath}
                    alt={`${event.title} poster`}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <div style={{ textAlign: 'center', color: 'var(--primary)' }}>
                    <div style={{ fontWeight: 700, fontSize: '1.25rem' }}>{event.category}</div>
                    <div style={{ color: 'var(--text-muted)', marginTop: 4 }}>{event.clubName}</div>
                  </div>
                )}
              </div>

              <div style={{ padding: 24 }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10 }}>
                  <StatusBadge value={event.status} />
                  <span className="badge badge-info">{event.category}</span>
                </div>
                <h1 style={{ margin: '0 0 12px', fontSize: '1.65rem' }}>{event.title}</h1>
                <p style={{ color: 'var(--text-secondary)', whiteSpace: 'pre-line', margin: '0 0 20px' }}>
                  {event.description}
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.93rem', color: 'var(--text-secondary)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Building2 size={16} color="var(--primary)" /> <strong>Club:</strong> {event.clubName}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Calendar size={16} color="var(--primary)" /> <strong>Event Date:</strong>{' '}
                    {new Date(event.eventDate).toLocaleString()}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Clock size={16} color="var(--primary)" /> <strong>Registration Deadline:</strong>{' '}
                    {new Date(event.registrationDeadline).toLocaleString()}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <MapPin size={16} color="var(--primary)" /> <strong>Venue:</strong> {event.venue}
                  </div>
                </div>
              </div>
            </div>

            <div className="card" style={{ padding: 24 }}>
              <h2 style={{ margin: '0 0 6px', fontSize: '1.25rem' }}>Tickets &amp; Registration</h2>
              <p style={{ margin: '0 0 18px', color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                Total Seats Remaining: <strong>{event.seatsLeft}</strong> / {event.totalCapacity}
              </p>

              <AlertBanner type="error" message={error} onClose={() => setError('')} />

              {confirmation && (
                <div className="alert alert-success" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
                    <CheckCircle2 size={18} /> Registration Confirmed!
                  </div>
                  <div>
                    Your Unique Ticket Code:{' '}
                    <code style={{ fontWeight: 700, fontSize: '1.05rem', background: '#fff', padding: '2px 8px', borderRadius: 6 }}>
                      {confirmation.ticketCode}
                    </code>
                  </div>
                  <Link to="/attendee" className="btn btn-soft btn-sm">
                    View My Tickets
                  </Link>
                </div>
              )}

              {(event.ticketTypes || []).length === 0 ? (
                <div style={{ color: 'var(--text-secondary)', padding: '16px 0' }}>
                  No ticket types have been configured for this event yet.
                </div>
              ) : (
                <form onSubmit={handleRegister}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 18 }}>
                    {event.ticketTypes.map((tt) => {
                      const soldOut = tt.availableSeats <= 0;
                      return (
                        <label
                          key={tt.id}
                          style={{
                            border: `1px solid ${selectedTicketId === tt.id ? 'var(--primary)' : 'var(--border)'}`,
                            background: selectedTicketId === tt.id ? 'var(--bg-blue-soft)' : 'var(--bg-surface)',
                            borderRadius: 'var(--radius-sm)',
                            padding: 14,
                            cursor: soldOut ? 'not-allowed' : 'pointer',
                            opacity: soldOut ? 0.65 : 1,
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 12,
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                            <input
                              type="radio"
                              name="ticketType"
                              value={tt.id}
                              disabled={soldOut}
                              checked={selectedTicketId === tt.id}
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
                              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 2 }}>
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
                    <Link to="/login" className="btn btn-primary" style={{ width: '100%' }}>
                      Login to Register for Event
                    </Link>
                  ) : (
                    <button
                      type="submit"
                      className="btn btn-primary"
                      style={{ width: '100%' }}
                      disabled={submitting || event.status !== 'published' || event.seatsLeft === 0}
                    >
                      <Ticket size={16} />
                      {event.seatsLeft === 0
                        ? 'Event Sold Out'
                        : submitting
                        ? 'Confirming Seat...'
                        : 'Confirm Registration'}
                    </button>
                  )}
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
