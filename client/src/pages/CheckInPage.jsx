import { useEffect, useState } from 'react';
import { ScanLine, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';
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
  const [resultState, setResultState] = useState(null); // { status: 'success'|'duplicate'|'invalid', message, checkIn? }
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
      setResultState({
        status: status === 409 ? 'duplicate' : 'invalid',
        message: msg,
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PublicLayout>
      <div className="container" style={{ paddingTop: 32, paddingBottom: 48 }}>
        <div style={{ marginBottom: 22 }}>
          <h1 style={{ margin: 0, fontSize: '1.7rem' }}>Event Gate Check-in</h1>
          <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)' }}>
            Authorised staff and organisers can verify ticket codes, prevent duplicate entry, and track attendance.
          </p>
        </div>

        <div className="grid grid-2" style={{ alignItems: 'start' }}>
          <div className="card" style={{ padding: 24 }}>
            <h2 style={{ margin: '0 0 16px', fontSize: '1.2rem' }}>Verify Attendee Ticket</h2>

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
                <label className="form-label" htmlFor="ci-code">Ticket Code</label>
                <input
                  id="ci-code"
                  className="form-control"
                  value={ticketCode}
                  onChange={(e) => setTicketCode(e.target.value.toUpperCase())}
                  placeholder="e.g., TKT-1-9F3A7B1C"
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

              <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
                <ScanLine size={17} /> {submitting ? 'Verifying...' : 'Verify & Check In'}
              </button>
            </form>

            {resultState && (
              <div
                style={{
                  marginTop: 20,
                  padding: 16,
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
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, marginBottom: 6 }}>
                  {resultState.status === 'success' && <CheckCircle2 size={18} />}
                  {resultState.status === 'duplicate' && <AlertTriangle size={18} />}
                  {resultState.status === 'invalid' && <XCircle size={18} />}
                  <span>
                    {resultState.status === 'success'
                      ? 'Valid Ticket — Checked In'
                      : resultState.status === 'duplicate'
                      ? 'Already Checked In'
                      : 'Invalid Ticket'}
                  </span>
                </div>
                <div style={{ fontSize: '0.92rem' }}>{resultState.message}</div>
                {resultState.checkIn && (
                  <div style={{ marginTop: 10, fontSize: '0.88rem', borderTop: '1px solid var(--success-border)', paddingTop: 8 }}>
                    <div><strong>Attendee:</strong> {resultState.checkIn.attendeeName} ({resultState.checkIn.attendeeEmail})</div>
                    <div><strong>Student ID:</strong> {resultState.checkIn.studentId || 'N/A'}</div>
                    <div><strong>Ticket Type:</strong> {resultState.checkIn.ticketTypeName}</div>
                    <div><strong>Time:</strong> {new Date(resultState.checkIn.checkedInAt).toLocaleString()}</div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {stats && (
              <div className="grid grid-3" style={{ gap: 12 }}>
                <div className="card">
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Confirmed</div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 700 }}>{stats.totalConfirmed}</div>
                </div>
                <div className="card">
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Checked In</div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 700, color: 'var(--success-text)' }}>
                    {stats.totalCheckedIn}
                  </div>
                </div>
                <div className="card">
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Rate</div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 700, color: 'var(--primary)' }}>
                    {stats.checkInRate}%
                  </div>
                </div>
              </div>
            )}

            <div className="card">
              <h3 style={{ margin: '0 0 14px', fontSize: '1.1rem' }}>Recent Event Check-ins</h3>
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
