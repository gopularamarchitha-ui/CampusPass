import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  Building2,
  CalendarPlus,
  Ticket,
  Download,
  BarChart3,
  Upload,
  Trash2,
  Edit3,
  ScanLine,
  Users,
  CheckCircle2,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import AlertBanner from '../components/AlertBanner';
import StatusBadge from '../components/StatusBadge';
import { DashboardSkeleton } from '../components/LoadingSkeleton';
import api, { extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'clubs', label: 'My Clubs', icon: Building2 },
  { id: 'events', label: 'Manage Events', icon: CalendarPlus },
  { id: 'tickets', label: 'Ticket Types', icon: Ticket },
  { id: 'registrations', label: 'Attendees & CSV', icon: Download },
  { id: 'checkins', label: 'Check-in Stats', icon: BarChart3 },
];

export default function OrganiserDashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useState('overview');
  const [clubs, setClubs] = useState([]);
  const [events, setEvents] = useState([]);
  const [ticketTypes, setTicketTypes] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [checkInStats, setCheckInStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState({ type: '', text: '' });

  const [clubForm, setClubForm] = useState({ id: null, name: '', description: '', category: 'Technology' });
  const [eventForm, setEventForm] = useState({
    id: null,
    clubId: '',
    title: '',
    description: '',
    category: 'Workshop',
    venue: '',
    eventDate: '',
    registrationDeadline: '',
    status: 'published',
  });
  const [ticketForm, setTicketForm] = useState({ id: null, eventId: '', name: '', description: '', price: 0, quantity: 50 });
  const [posterFile, setPosterFile] = useState(null);
  const [posterTargetEventId, setPosterTargetEventId] = useState('');

  async function loadOrganiserData() {
    setLoading(true);
    try {
      const [clubsRes, eventsRes, regsRes] = await Promise.all([
        api.get('/clubs?mine=true'),
        api.get('/events?limit=50'),
        api.get('/registrations'),
      ]);
      const myClubs = clubsRes.data.data.clubs || [];
      setClubs(myClubs);

      const allEvents = eventsRes.data.data.events || [];
      const myEvents =
        user.role === 'admin'
          ? allEvents
          : allEvents.filter((e) => String(e.createdBy) === String(user.id) || String(e.clubOrganiserId) === String(user.id));
      setEvents(myEvents);
      setRegistrations(regsRes.data.data.registrations || []);

      if (myClubs.length > 0 && !eventForm.clubId) {
        setEventForm((p) => ({ ...p, clubId: myClubs[0].id }));
      }
      if (myEvents.length > 0) {
        const firstId = selectedEventId || myEvents[0].id;
        setSelectedEventId(firstId);
        if (!ticketForm.eventId) setTicketForm((p) => ({ ...p, eventId: firstId }));
        if (!posterTargetEventId) setPosterTargetEventId(firstId);
      }
    } catch (err) {
      setNotice({ type: 'error', text: extractErrorMessage(err, 'Failed to load organiser workspace.') });
    } finally {
      setLoading(false);
    }
  }

  async function loadEventExtras(evId) {
    if (!evId) return;
    try {
      const [ttRes, statsRes] = await Promise.all([
        api.get(`/ticket-types?eventId=${evId}`),
        api.get(`/check-ins/stats/${evId}`),
      ]);
      setTicketTypes(ttRes.data.data.ticketTypes || []);
      setCheckInStats(statsRes.data.data.stats || null);
    } catch {
      setTicketTypes([]);
      setCheckInStats(null);
    }
  }

  useEffect(() => {
    loadOrganiserData();
  }, []);

  useEffect(() => {
    if (selectedEventId) loadEventExtras(selectedEventId);
  }, [selectedEventId]);

  async function handleSaveClub(e) {
    e.preventDefault();
    try {
      if (clubForm.id) {
        await api.put(`/clubs/${clubForm.id}`, clubForm);
        setNotice({ type: 'success', text: 'Club updated.' });
      } else {
        await api.post('/clubs', clubForm);
        setNotice({ type: 'success', text: 'Club created.' });
      }
      setClubForm({ id: null, name: '', description: '', category: 'Technology' });
      await loadOrganiserData();
    } catch (err) {
      setNotice({ type: 'error', text: extractErrorMessage(err, 'Failed to save club.') });
    }
  }

  async function handleSaveEvent(e) {
    e.preventDefault();
    try {
      const payload = {
        ...eventForm,
        eventDate: new Date(eventForm.eventDate).toISOString(),
        registrationDeadline: new Date(eventForm.registrationDeadline).toISOString(),
      };
      if (eventForm.id) {
        await api.put(`/events/${eventForm.id}`, payload);
        setNotice({ type: 'success', text: 'Event updated successfully.' });
      } else {
        await api.post('/events', payload);
        setNotice({ type: 'success', text: 'Event created successfully.' });
      }
      setEventForm({
        id: null,
        clubId: clubs[0]?.id || '',
        title: '',
        description: '',
        category: 'Workshop',
        venue: '',
        eventDate: '',
        registrationDeadline: '',
        status: 'published',
      });
      await loadOrganiserData();
    } catch (err) {
      setNotice({ type: 'error', text: extractErrorMessage(err, 'Failed to save event.') });
    }
  }

  async function handleDeleteEvent(id) {
    if (!window.confirm('Delete this event?')) return;
    try {
      await api.delete(`/events/${id}`);
      setNotice({ type: 'success', text: 'Event deleted.' });
      await loadOrganiserData();
    } catch (err) {
      setNotice({ type: 'error', text: extractErrorMessage(err, 'Could not delete event.') });
    }
  }

  async function handleUploadPoster(e) {
    e.preventDefault();
    if (!posterTargetEventId || !posterFile) {
      setNotice({ type: 'error', text: 'Select an event and choose a JPEG, PNG, or WEBP poster image.' });
      return;
    }
    const formData = new FormData();
    formData.append('poster', posterFile);
    try {
      await api.post(`/events/${posterTargetEventId}/poster`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setNotice({ type: 'success', text: 'Event poster uploaded successfully.' });
      setPosterFile(null);
      await loadOrganiserData();
    } catch (err) {
      setNotice({ type: 'error', text: extractErrorMessage(err, 'Poster upload failed.') });
    }
  }

  async function handleSaveTicketType(e) {
    e.preventDefault();
    try {
      if (ticketForm.id) {
        await api.put(`/ticket-types/${ticketForm.id}`, {
          name: ticketForm.name,
          description: ticketForm.description,
          price: Number(ticketForm.price),
          quantity: Number(ticketForm.quantity),
        });
        setNotice({ type: 'success', text: 'Ticket type updated.' });
      } else {
        await api.post('/ticket-types', {
          ...ticketForm,
          eventId: selectedEventId || ticketForm.eventId,
          price: Number(ticketForm.price),
          quantity: Number(ticketForm.quantity),
        });
        setNotice({ type: 'success', text: 'Ticket type added.' });
      }
      setTicketForm({ id: null, eventId: selectedEventId, name: '', description: '', price: 0, quantity: 50 });
      await loadEventExtras(selectedEventId);
      await loadOrganiserData();
    } catch (err) {
      setNotice({ type: 'error', text: extractErrorMessage(err, 'Failed to save ticket type.') });
    }
  }

  async function handleDeleteTicketType(id) {
    if (!window.confirm('Remove this ticket type?')) return;
    try {
      await api.delete(`/ticket-types/${id}`);
      setNotice({ type: 'success', text: 'Ticket type deleted.' });
      await loadEventExtras(selectedEventId);
      await loadOrganiserData();
    } catch (err) {
      setNotice({ type: 'error', text: extractErrorMessage(err, 'Could not delete ticket type.') });
    }
  }

  async function handleDownloadCsv(evId) {
    try {
      const res = await api.get(`/events/${evId}/attendees/export`, { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `event-${evId}-attendees.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      setNotice({ type: 'success', text: 'Attendee CSV downloaded.' });
    } catch (err) {
      setNotice({ type: 'error', text: extractErrorMessage(err, 'Failed to export attendee CSV.') });
    }
  }

  const totalSeatsLeft = events.reduce((acc, ev) => acc + Number(ev.seatsLeft || 0), 0);
  const checkedInTotal = registrations.filter((r) => r.checkedIn).length;

  return (
    <DashboardLayout
      title="Organiser Workspace"
      subtitle="Manage your clubs, publish events, upload posters, configure tickets, and export attendee CSVs."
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
                    <div className="stat-value" style={{ color: 'var(--primary)' }}>{events.length}</div>
                  </div>
                  <span className="brand-icon-soft"><CalendarPlus size={20} /></span>
                </div>
                <div className="stat-card">
                  <div>
                    <div className="stat-label">Total Registrations</div>
                    <div className="stat-value">{registrations.length}</div>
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
                    <div className="stat-label">Checked In</div>
                    <div className="stat-value" style={{ color: 'var(--success-text)' }}>{checkedInTotal}</div>
                  </div>
                  <span className="brand-icon-soft"><CheckCircle2 size={20} /></span>
                </div>
              </div>

              <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.12rem' }}>Gate Check-in Station</h2>
                  <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                    Verify student ticket codes live at your event entrance.
                  </p>
                </div>
                <Link to="/check-in" className="btn btn-primary">
                  <ScanLine size={16} /> Open Check-in Page
                </Link>
              </div>
            </div>
          )}

          {tab === 'clubs' && (
            <div className="grid grid-2" style={{ alignItems: 'start' }}>
              <form className="card" onSubmit={handleSaveClub}>
                <h2 style={{ margin: '0 0 14px', fontSize: '1.15rem' }}>{clubForm.id ? 'Edit Club' : 'Create Club'}</h2>
                <div className="form-group">
                  <label className="form-label">Club Name</label>
                  <input className="form-control" value={clubForm.name} onChange={(e) => setClubForm((p) => ({ ...p, name: e.target.value }))} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <input className="form-control" value={clubForm.category} onChange={(e) => setClubForm((p) => ({ ...p, category: e.target.value }))} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea rows={3} className="form-control" value={clubForm.description} onChange={(e) => setClubForm((p) => ({ ...p, description: e.target.value }))} required />
                </div>
                <button type="submit" className="btn btn-primary btn-sm">{clubForm.id ? 'Save Club' : 'Create Club'}</button>
              </form>

              <div className="card">
                <h2 style={{ margin: '0 0 14px', fontSize: '1.15rem' }}>My Permitted Clubs</h2>
                {clubs.length === 0 ? (
                  <AlertBanner type="info" message="You do not manage any clubs yet. Create one to start publishing events." />
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr><th>Name</th><th>Category</th><th>Events</th><th>Edit</th></tr>
                      </thead>
                      <tbody>
                        {clubs.map((c) => (
                          <tr key={c.id}>
                            <td style={{ fontWeight: 600 }}>{c.name}</td>
                            <td>{c.category}</td>
                            <td>{c.eventCount}</td>
                            <td>
                              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setClubForm(c)}>
                                <Edit3 size={14} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'events' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
              <div className="grid grid-2" style={{ alignItems: 'start' }}>
                <form className="card" onSubmit={handleSaveEvent}>
                  <h2 style={{ margin: '0 0 14px', fontSize: '1.15rem' }}>{eventForm.id ? 'Edit Event' : 'Create New Event'}</h2>
                  <div className="form-group">
                    <label className="form-label">Club</label>
                    <select className="form-control" value={eventForm.clubId} onChange={(e) => setEventForm((p) => ({ ...p, clubId: e.target.value }))} required>
                      <option value="">Select Club</option>
                      {clubs.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Title</label>
                    <input className="form-control" value={eventForm.title} onChange={(e) => setEventForm((p) => ({ ...p, title: e.target.value }))} required />
                  </div>
                  <div className="grid grid-2" style={{ gap: 10 }}>
                    <div className="form-group">
                      <label className="form-label">Category</label>
                      <select className="form-control" value={eventForm.category} onChange={(e) => setEventForm((p) => ({ ...p, category: e.target.value }))}>
                        <option value="Workshop">Workshop</option>
                        <option value="Hackathon">Hackathon</option>
                        <option value="Seminar">Seminar</option>
                        <option value="Cultural">Cultural</option>
                        <option value="Sports">Sports</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Status</label>
                      <select className="form-control" value={eventForm.status} onChange={(e) => setEventForm((p) => ({ ...p, status: e.target.value }))}>
                        <option value="draft">draft</option>
                        <option value="published">published</option>
                        <option value="cancelled">cancelled</option>
                      </select>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Venue</label>
                    <input className="form-control" value={eventForm.venue} onChange={(e) => setEventForm((p) => ({ ...p, venue: e.target.value }))} required />
                  </div>
                  <div className="grid grid-2" style={{ gap: 10 }}>
                    <div className="form-group">
                      <label className="form-label">Event Date &amp; Time</label>
                      <input type="datetime-local" className="form-control" value={eventForm.eventDate} onChange={(e) => setEventForm((p) => ({ ...p, eventDate: e.target.value }))} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Registration Deadline</label>
                      <input type="datetime-local" className="form-control" value={eventForm.registrationDeadline} onChange={(e) => setEventForm((p) => ({ ...p, registrationDeadline: e.target.value }))} required />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description (Optional)</label>
                    <textarea rows={3} className="form-control" placeholder="Add extra details, agenda, or prerequisites if needed..." value={eventForm.description} onChange={(e) => setEventForm((p) => ({ ...p, description: e.target.value }))} />
                  </div>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <button type="submit" className="btn btn-primary btn-sm">{eventForm.id ? 'Update Event' : 'Create Event'}</button>
                    {eventForm.id && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setEventForm({ id: null, clubId: clubs[0]?.id || '', title: '', description: '', category: 'Workshop', venue: '', eventDate: '', registrationDeadline: '', status: 'published' })}
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>
                </form>

                <form className="card" onSubmit={handleUploadPoster}>
                  <h2 style={{ margin: '0 0 14px', fontSize: '1.15rem' }}>Upload Event Poster</h2>
                  <p style={{ margin: '0 0 14px', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                    Upload a JPEG, PNG, or WEBP event poster (maximum 2 MB).
                  </p>
                  <div className="form-group">
                    <label className="form-label">Target Event</label>
                    <select className="form-control" value={posterTargetEventId} onChange={(e) => setPosterTargetEventId(e.target.value)} required>
                      <option value="">Select event</option>
                      {events.map((ev) => <option key={ev.id} value={ev.id}>{ev.title}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Poster Image</label>
                    <input type="file" accept="image/png,image/jpeg,image/webp" className="form-control" onChange={(e) => setPosterFile(e.target.files?.[0] || null)} />
                  </div>
                  <button type="submit" className="btn btn-soft btn-sm">
                    <Upload size={15} /> Upload Poster
                  </button>
                </form>
              </div>

              <div className="card">
                <h2 style={{ margin: '0 0 14px', fontSize: '1.15rem' }}>My Events ({events.length})</h2>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr><th>Title</th><th>Date</th><th>Status</th><th>Seats Left</th><th>Poster</th><th>Actions</th></tr>
                    </thead>
                    <tbody>
                      {events.map((ev) => (
                        <tr key={ev.id}>
                          <td style={{ fontWeight: 600 }}>{ev.title}</td>
                          <td>{new Date(ev.eventDate).toLocaleDateString()}</td>
                          <td><StatusBadge value={ev.status} /></td>
                          <td>{ev.seatsLeft} / {ev.totalCapacity}</td>
                          <td>{ev.posterPath ? <a href={ev.posterPath} target="_blank" rel="noreferrer">View</a> : 'None'}</td>
                          <td>
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() =>
                                  setEventForm({
                                    id: ev.id,
                                    clubId: ev.clubId,
                                    title: ev.title,
                                    description: ev.description,
                                    category: ev.category,
                                    venue: ev.venue,
                                    eventDate: ev.eventDate.slice(0, 16),
                                    registrationDeadline: ev.registrationDeadline.slice(0, 16),
                                    status: ev.status,
                                  })
                                }
                              >
                                <Edit3 size={14} />
                              </button>
                              <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDeleteEvent(ev.id)}>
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

          {tab === 'tickets' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div className="card">
                <label className="form-label">Select Event for Ticket Management</label>
                <select className="form-control" value={selectedEventId} onChange={(e) => setSelectedEventId(e.target.value)}>
                  {events.map((ev) => <option key={ev.id} value={ev.id}>{ev.title}</option>)}
                </select>
              </div>

              <div className="grid grid-2" style={{ alignItems: 'start' }}>
                <form className="card" onSubmit={handleSaveTicketType}>
                  <h2 style={{ margin: '0 0 14px', fontSize: '1.15rem' }}>
                    {ticketForm.id ? 'Edit Ticket Type' : 'Add Ticket Type'}
                  </h2>
                  <div className="form-group">
                    <label className="form-label">Ticket Name</label>
                    <input className="form-control" value={ticketForm.name} onChange={(e) => setTicketForm((p) => ({ ...p, name: e.target.value }))} required />
                  </div>
                  <div className="grid grid-2" style={{ gap: 10 }}>
                    <div className="form-group">
                      <label className="form-label">Price (Rs.)</label>
                      <input type="number" min="0" step="1" className="form-control" value={ticketForm.price} onChange={(e) => setTicketForm((p) => ({ ...p, price: e.target.value }))} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Quantity</label>
                      <input type="number" min="1" className="form-control" value={ticketForm.quantity} onChange={(e) => setTicketForm((p) => ({ ...p, quantity: e.target.value }))} required />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <input className="form-control" value={ticketForm.description} onChange={(e) => setTicketForm((p) => ({ ...p, description: e.target.value }))} />
                  </div>
                  <button type="submit" className="btn btn-primary btn-sm">{ticketForm.id ? 'Save Ticket' : 'Create Ticket Type'}</button>
                </form>

                <div className="card">
                  <h2 style={{ margin: '0 0 14px', fontSize: '1.15rem' }}>Event Ticket Tiers</h2>
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr><th>Name</th><th>Price</th><th>Sold / Total</th><th>Actions</th></tr>
                      </thead>
                      <tbody>
                        {ticketTypes.map((tt) => (
                          <tr key={tt.id}>
                            <td style={{ fontWeight: 600 }}>{tt.name}</td>
                            <td>{tt.price === 0 ? 'Free' : `Rs. ${tt.price}`}</td>
                            <td>{tt.soldCount} / {tt.quantity}</td>
                            <td>
                              <div style={{ display: 'flex', gap: 6 }}>
                                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setTicketForm(tt)}>
                                  <Edit3 size={14} />
                                </button>
                                <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDeleteTicketType(tt.id)}>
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
            </div>
          )}

          {tab === 'registrations' && (
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Event Registrations &amp; CSV Export</h2>
                  <p style={{ margin: '4px 0 0', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                    Download printable attendee rosters directly as CSV.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                  <select className="form-control" style={{ width: 'auto' }} value={selectedEventId} onChange={(e) => setSelectedEventId(e.target.value)}>
                    {events.map((ev) => <option key={ev.id} value={ev.id}>{ev.title}</option>)}
                  </select>
                  {selectedEventId && (
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => handleDownloadCsv(selectedEventId)}>
                      <Download size={15} /> Export CSV
                    </button>
                  )}
                </div>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Attendee</th><th>Email</th><th>Event</th><th>Ticket Type</th><th>Code</th><th>Status</th><th>Check-in</th></tr>
                  </thead>
                  <tbody>
                    {registrations
                      .filter((r) => !selectedEventId || r.eventId === selectedEventId)
                      .map((r) => (
                        <tr key={r.id}>
                          <td style={{ fontWeight: 600 }}>{r.attendeeName}</td>
                          <td>{r.attendeeEmail}</td>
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
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div className="card">
                <label className="form-label">Select Event</label>
                <select className="form-control" value={selectedEventId} onChange={(e) => setSelectedEventId(e.target.value)}>
                  {events.map((ev) => <option key={ev.id} value={ev.id}>{ev.title}</option>)}
                </select>
              </div>
              {checkInStats && (
                <div className="grid grid-4">
                  <div className="stat-card"><div><div className="stat-label">Confirmed</div><div className="stat-value">{checkInStats.totalConfirmed}</div></div><span className="brand-icon-soft"><Ticket size={18} /></span></div>
                  <div className="stat-card"><div><div className="stat-label">Checked In</div><div className="stat-value" style={{ color: 'var(--success-text)' }}>{checkInStats.totalCheckedIn}</div></div><span className="brand-icon-soft"><CheckCircle2 size={18} /></span></div>
                  <div className="stat-card"><div><div className="stat-label">Pending</div><div className="stat-value">{checkInStats.pendingCheckIn}</div></div><span className="brand-icon-soft"><Users size={18} /></span></div>
                  <div className="stat-card"><div><div className="stat-label">Turnout Rate</div><div className="stat-value" style={{ color: 'var(--primary)' }}>{checkInStats.checkInRate}%</div></div><span className="brand-icon-soft"><BarChart3 size={18} /></span></div>
                </div>
              )}
            </div>
          )}
        </motion.div>
      )}
    </DashboardLayout>
  );
}
