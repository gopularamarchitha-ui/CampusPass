import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, QrCode, Sparkles, ArrowRight, Ticket, Users } from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import EventCard from '../components/EventCard';
import LoadingSpinner from '../components/LoadingSpinner';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const CATEGORIES = ['Workshop', 'Hackathon', 'Seminar', 'Cultural', 'Sports', 'Tech Talk'];

export default function LandingPage() {
  const { user, getDashboardPath } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/events/public?limit=6')
      .then((res) => setEvents(res.data.data.events || []))
      .catch(() => setEvents([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PublicLayout>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <span className="badge badge-info" style={{ marginBottom: 14 }}>
              AIML 2B • Learning Group LG-3
            </span>
            <h1 style={{ fontSize: '2.4rem', lineHeight: 1.18, margin: '0 0 16px' }}>
              College Event Ticketing &amp; Instant Check-in
            </h1>
            <p style={{ fontSize: '1.05rem', color: 'var(--text-secondary)', margin: '0 0 24px', maxWidth: 580 }}>
              Discover campus workshops, hackathons, and cultural nights. Clubs publish events,
              students claim limited seats with unique ticket codes, and volunteers verify entry
              in seconds.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              <Link to="/events" className="btn btn-primary">
                Browse Events <ArrowRight size={17} />
              </Link>
              {user ? (
                <Link to={getDashboardPath()} className="btn btn-soft">
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link to="/login" className="btn btn-secondary">
                    Login
                  </Link>
                  <Link to="/register" className="btn btn-soft">
                    Create Student Account
                  </Link>
                </>
              )}
            </div>
          </div>

          <div className="card" style={{ background: 'var(--bg-surface)', padding: 24 }}>
            <h2 style={{ margin: '0 0 14px', fontSize: '1.1rem' }}>How CampusPass Works</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <span className="brand-icon"><Sparkles size={18} /></span>
                <div>
                  <div style={{ fontWeight: 600 }}>1. Clubs Publish Events</div>
                  <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                    Organisers create events, upload posters, and define ticket capacities.
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <span className="brand-icon"><Ticket size={18} /></span>
                <div>
                  <div style={{ fontWeight: 600 }}>2. Students Reserve Seats</div>
                  <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                    Atomic booking prevents overbooking and issues a unique ticket code.
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <span className="brand-icon"><QrCode size={18} /></span>
                <div>
                  <div style={{ fontWeight: 600 }}>3. Fast Gate Check-in</div>
                  <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                    Authorised staff verify ticket codes and prevent duplicate entry.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container" style={{ paddingTop: 44 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.45rem' }}>Upcoming Campus Events</h2>
            <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
              Live events pulled directly from the database with real seat counts.
            </p>
          </div>
          <Link to="/events" className="btn btn-secondary btn-sm">
            View All &amp; Filter
          </Link>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading upcoming events..." />
        ) : events.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
            No published events available right now. Check back soon!
          </div>
        ) : (
          <div className="grid grid-3">
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </section>

      <section className="container" style={{ paddingTop: 48 }}>
        <h2 style={{ margin: '0 0 16px', fontSize: '1.35rem' }}>Explore by Category</h2>
        <div className="grid grid-3">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat}
              to={`/events?category=${encodeURIComponent(cat)}`}
              className="card card-hover"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                color: 'var(--text-primary)',
                textDecoration: 'none',
              }}
            >
              <span style={{ fontWeight: 600 }}>{cat}</span>
              <span className="badge badge-info">Explore</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="container" style={{ paddingTop: 48 }}>
        <div className="card" style={{ background: 'var(--bg-blue-soft)', borderColor: '#bfdbfe', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span className="brand-icon"><Users size={20} /></span>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Ready to manage your club or claim a seat?</h3>
              <p style={{ margin: '2px 0 0', color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                Sign in with your college credentials or register as an Attendee or Organiser.
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <Link to="/events" className="btn btn-secondary btn-sm">
              <CalendarCheck size={15} /> Browse Events
            </Link>
            {!user && (
              <Link to="/register" className="btn btn-primary btn-sm">
                Get Started
              </Link>
            )}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
