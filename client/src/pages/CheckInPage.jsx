import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ScanLine, CheckCircle2, XCircle, AlertTriangle, Users, Percent } from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import AlertBanner from '../components/AlertBanner';
import api, { extractErrorMessage } from '../services/api';

export default function CheckInPage() {
  const [events, setEvents] = useState([]);
  const [eventId, setEventId] = useState('');
  const [ticketCode, setTicketCode] = useState('');
  const [notes, setNotes] = useState('');
  const [stats, setStats] = useState(null);
  const [recentCheckIns, setRecentCheckIns] = useState([]);
  const [resultState, setResultState] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function loadEvents() {
    try {
      const res = await api.get('/events?limit=50');
      const list = res.data.data.events || [];
      setEvents(list);
      if (list.length > 0 && !eventId) {
        setEventId(list[0].id);
      }
    } catch {
      setEvents([]);
    }
  }

  async function loadEventCheckInData(targetEventId) {
    if (!targetEventId) return;
    try {
      const [statsRes, listRes] = await Promise.all([
        api.get(`/check-ins/stats/${targetEventId}`),
        api.get(`/check-ins?eventId=${targetEventId}`),
      ]);
      setStats(statsRes.data.data.stats);
      setRecentCheckIns(listRes.data.data.checkIns || []);
    } catch {
      setStats(null);
      setRecentCheckIns([]);
    }
  }

  useEffect(() => {
    loadEvents();
  }, []);

  useEffect(() => {
    if (eventId) {
      loadEventCheckInData(eventId);
    }
  }, [eventId]);

  async function handleVerify(e) {
    e.preventDefault();
    if (!eventId || !ticketCode.trim()) {
      setResultState({ status: 'invalid', message: 'Please select an event and enter a ticket code.' });
      return;
    }

    setSubmitting(true);
    setResultState(null);
    try {
      const res = await api.post('/check-ins', {
        eventId,
        ticketCode: ticketCode.trim().toUpperCase(),
        notes,
      });
      setResultState({
        status: 'success',
        message: 'Check-in verified and recorded!',
        checkIn: res.data.data.checkIn,
      });
      setTicketCode('');
      setNotes('');
      await loadEventCheckInData(eventId);
    } catch (err) {
      const status = err?.response?.status;
      const msg = extractErrorMessage(err, 'Ticket verification failed.');
      let nextStatus = 'error';
      if (status === 409) nextStatus = 'duplicate';
      else if (status === 403) nextStatus = 'forbidden';
      else if (status === 400 || status === 404) nextStatus = 'invalid';

      setResultState({
        status: nextStatus,
        message: msg,
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PublicLayout>
      <div className="container" style={{ paddingTop: 34, paddingBottom: 52 }}>
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ margin: 0, fontSize: '1.8rem' }}>Event Gate Check-in</h1>
          <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)' }}>
            Verify attendee ticket codes in real time, prevent duplicate entry, and monitor gate turnout.
          </p>
        </div>

        <div className="grid grid-2" style={{ alignItems: 'start', gap: 24 }}>
          <div className="card-elevated" style={{ padding: 26 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
              <span className="brand-icon-soft"><ScanLine size={20} /></span>
              <h2 style={{ margin: 0, fontSize: '1.22rem' }}>Verify Ticket Code</h2>
            </div>

            <form onSubmit={handleVerify}>
              <div className="form-group">
                <label className="form-label" htmlFor="ci-event">Select Event</label>
                <select
                  id="ci-event"
                  className="form-control"
                  value={eventId}
                  onChange={(e) => setEventId(e.target.value)}
                  required
                >
                  <option value="">-- Choose an event --</option>
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.title} ({ev.status})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="ci-code">Ticket ID or Scanned QR Code</label>
                <input
                  id="ci-code"
                  className="form-control"
                  style={{ fontFamily: 'monospace', fontSize: '1rem', fontWeight: 600 }}
                  value={ticketCode}
                  onChange={(e) => setTicketCode(e.target.value.toUpperCase())}
                  placeholder="e.g., TKT-1-9F3A7B1C or CP1:TKT-..."
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="ci-notes">Gate Notes (Optional)</label>
                <input
                  id="ci-notes"
                  className="form-control"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g., Verified college ID card"
                />
              </div>

              <motion.button
                type="submit"
                className="btn btn-primary btn-lg"
                style={{ width: '100%' }}
                disabled={submitting}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
              >
                <ScanLine size={18} /> {submitting ? 'Verifying Ticket...' : 'Verify & Check In'}
              </motion.button>
            </form>

            <AnimatePresence mode="wait">
              {resultState && (
                <motion.div
                  key={resultState.status + resultState.message}
                  initial={{ opacity: 0, y: 10, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.22 }}
                  style={{
                    marginTop: 20,
                    padding: 18,
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid',
                    background:
                      resultState.status === 'success'
                        ? 'var(--success-bg)'
                        : resultState.status === 'duplicate'
                        ? 'var(--warning-bg)'
                        : 'var(--danger-bg)',
                    color:
                      resultState.status === 'success'
                        ? 'var(--success-text)'
                        : resultState.status === 'duplicate'
                        ? 'var(--warning-text)'
                        : 'var(--danger-text)',
                    borderColor:
                      resultState.status === 'success'
                        ? 'var(--success-border)'
                        : resultState.status === 'duplicate'
                        ? 'var(--warning-border)'
                        : 'var(--danger-border)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 9, fontWeight: 700, marginBottom: 6 }}>
                    {resultState.status === 'success' && <CheckCircle2 size={20} />}
                    {resultState.status === 'duplicate' && <AlertTriangle size={20} />}
                    {(resultState.status === 'invalid' || resultState.status === 'forbidden' || resultState.status === 'error') && <XCircle size={20} />}
                    <span>
                      {resultState.status === 'success'
                        ? 'Valid Ticket — Checked In'
                        : resultState.status === 'duplicate'
                        ? 'Already Checked In'
                        : resultState.status === 'forbidden'
                        ? 'Not Authorised for This Event'
                        : resultState.status === 'error'
                        ? 'Connection Error — Please Try Again'
                        : 'Invalid Ticket'}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.92rem' }}>{resultState.message}</div>
                  {resultState.checkIn && (
                    <div style={{ marginTop: 12, fontSize: '0.88rem', borderTop: '1px solid var(--success-border)', paddingTop: 10 }}>
                      <div><strong>Attendee:</strong> {resultState.checkIn.attendeeName} ({resultState.checkIn.attendeeEmail})</div>
                      <div><strong>Student ID:</strong> {resultState.checkIn.studentId || 'N/A'}</div>
                      <div><strong>Ticket Type:</strong> {resultState.checkIn.ticketTypeName}</div>
                      <div><strong>Time:</strong> {new Date(resultState.checkIn.checkedInAt).toLocaleString()}</div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {stats && (
              <div className="grid grid-3" style={{ gap: 12 }}>
                <div className="stat-card">
                  <div>
                    <div className="stat-label">Confirmed</div>
                    <div className="stat-value">{stats.totalConfirmed}</div>
                  </div>
                  <span className="brand-icon-soft"><Users size={18} /></span>
                </div>
                <div className="stat-card">
                  <div>
                    <div className="stat-label">Checked In</div>
                    <div className="stat-value" style={{ color: 'var(--success-text)' }}>{stats.totalCheckedIn}</div>
                  </div>
                  <span className="brand-icon-soft"><CheckCircle2 size={18} /></span>
                </div>
                <div className="stat-card">
                  <div>
                    <div className="stat-label">Turnout</div>
                    <div className="stat-value" style={{ color: 'var(--primary)' }}>{stats.checkInRate}%</div>
                  </div>
                  <span className="brand-icon-soft"><Percent size={18} /></span>
                </div>
              </div>
            )}

            <div className="card">
              <h3 style={{ margin: '0 0 14px', fontSize: '1.12rem' }}>Recent Event Check-ins</h3>
              {recentCheckIns.length === 0 ? (
                <AlertBanner type="info" message="No attendees checked in for this event yet." />
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Attendee</th>
                        <th>Ticket Code</th>
                        <th>Type</th>
                        <th>Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentCheckIns.map((ci) => (
                        <tr key={ci.id}>
                          <td>
                            <div style={{ fontWeight: 600 }}>{ci.attendeeName}</div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                              {ci.studentId || ci.attendeeEmail}
                            </div>
                          </td>
                          <td><code>{ci.ticketCode}</code></td>
                          <td>{ci.ticketTypeName}</td>
                          <td style={{ fontSize: '0.84rem' }}>{new Date(ci.checkedInAt).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
