import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CalendarCheck,
  QrCode,
  Sparkles,
  ArrowRight,
  Ticket,
  Users,
  LayoutDashboard,
  Cpu,
  Code2,
  Mic2,
  Music,
  Trophy,
  Presentation,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import EventCard from '../components/EventCard';
import { EventCardSkeletonGrid } from '../components/LoadingSkeleton';
import { RevealSection, staggerContainerVariants } from '../components/MotionPrimitives';
import TicketQrSvg from '../components/TicketQrSvg';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const CATEGORIES = [
  { name: 'Workshop', subtitle: 'Hands-on labs & bootcamps', icon: Cpu },
  { name: 'Hackathon', subtitle: '24-hour build challenges', icon: Code2 },
  { name: 'Seminar', subtitle: 'Industry & faculty talks', icon: Presentation },
  { name: 'Cultural', subtitle: 'Music, arts & showcases', icon: Music },
  { name: 'Sports', subtitle: 'Tournaments & campus leagues', icon: Trophy },
  { name: 'Tech Talk', subtitle: 'Community lightning sessions', icon: Mic2 },
];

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
      {/* Hero Section */}
      <section className="hero">
        <div className="container hero-grid">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
          >
            <span className="badge badge-indigo" style={{ marginBottom: 16 }}>
              <Sparkles size={13} /> Smart Campus Event Platform
            </span>

            <h1 className="hero-title">
              Discover. <span className="hero-highlight">Book.</span> Experience.
            </h1>

            <p
              style={{
                fontSize: '1.08rem',
                color: 'var(--text-secondary)',
                margin: '0 0 28px',
                maxWidth: 560,
                lineHeight: 1.65,
              }}
            >
              Your campus, your events, your moments. Discover exciting college events,
              reserve your seats, and enjoy seamless entry with CampusPass.
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <Link to="/events" className="btn btn-primary btn-lg">
                  Explore Events <ArrowRight size={18} />
                </Link>
              </motion.div>

              <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <Link
                  to={user ? getDashboardPath() : '/login'}
                  className="btn btn-secondary btn-lg"
                >
                  <LayoutDashboard size={18} /> Go to Dashboard
                </Link>
              </motion.div>
            </div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 22,
                marginTop: 28,
                paddingTop: 20,
                borderTop: '1px solid rgba(203, 213, 225, 0.7)',
                fontSize: '0.88rem',
                color: 'var(--text-secondary)',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <ShieldCheck size={16} color="var(--primary)" /> Instant Ticket Codes
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <Users size={16} color="var(--primary)" /> Live Seat Availability
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <QrCode size={16} color="var(--primary)" /> Fast Gate Check-in
              </span>
            </div>
          </motion.div>

          {/* Animated Hero Visual Illustration */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            style={{ position: 'relative' }}
          >
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
              className="card-elevated"
              style={{
                background: '#ffffff',
                border: '1px solid #dbeafe',
                padding: 24,
                position: 'relative',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 16,
                }}
              >
                <span className="badge badge-info">
                  <Ticket size={13} /> Digital Event Pass
                </span>
                <span className="badge badge-success">
                  <CheckCircle2 size={13} /> Confirmed
                </span>
              </div>

              <div
                style={{
                  background: 'linear-gradient(135deg, #eff6ff 0%, #eef2ff 100%)',
                  border: '1px solid #dbeafe',
                  borderRadius: 14,
                  padding: 18,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 16,
                  marginBottom: 16,
                }}
              >
                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--indigo)' }}>
                    CAMPUS TECH &amp; CULTURE
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '1.08rem', color: 'var(--text-primary)', marginTop: 2 }}>
                    All-Access Student Pass
                  </div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 6 }}>
                    Main Auditorium • Gate A Ready
                  </div>
                  <code
                    style={{
                      display: 'inline-block',
                      marginTop: 10,
                      padding: '4px 10px',
                      borderRadius: 7,
                      background: '#ffffff',
                      border: '1px solid #bfdbfe',
                      color: 'var(--primary)',
                      fontWeight: 700,
                      fontSize: '0.9rem',
                    }}
                  >
                    TKT-2027-8F3A
                  </code>
                </div>
                <TicketQrSvg code="TKT-2027-8F3A" size={82} />
              </div>

              <div className="grid grid-2" style={{ gap: 12 }}>
                <div
                  style={{
                    background: 'var(--bg-page)',
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                    padding: 12,
                  }}
                >
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Booking Protection</div>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem', marginTop: 2 }}>Zero Overbooking</div>
                </div>
                <div
                  style={{
                    background: 'var(--bg-page)',
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                    padding: 12,
                  }}
                >
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Gate Verification</div>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--success-text)', marginTop: 2 }}>
                    1-Click Check-in
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* How It Works */}
      <RevealSection className="container" style={{ paddingTop: 52 }}>
        <div style={{ textAlign: 'center', maxWidth: 620, margin: '0 auto 28px' }}>
          <h2 style={{ margin: '0 0 8px', fontSize: '1.6rem' }}>Seamless From Discovery to Entry</h2>
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
            Built for student clubs, campus organisers, and attendees to manage events effortlessly.
          </p>
        </div>

        <div className="grid grid-3">
          {[
            {
              icon: Sparkles,
              title: '1. Clubs Publish Events',
              desc: 'Organisers launch events, upload posters, and define ticket tiers with live capacities.',
            },
            {
              icon: Ticket,
              title: '2. Students Reserve Seats',
              desc: 'Attendees pick a ticket tier and receive an instant unique check-in ticket code.',
            },
            {
              icon: QrCode,
              title: '3. Instant Gate Check-in',
              desc: 'Authorised event staff verify ticket codes in real time and prevent duplicate entry.',
            },
          ].map((step) => {
            const Icon = step.icon;
            return (
              <motion.div
                key={step.title}
                whileHover={{ y: -4 }}
                transition={{ duration: 0.18 }}
                className="card"
                style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
              >
                <span className="brand-icon-soft">
                  <Icon size={20} />
                </span>
                <h3 style={{ margin: 0, fontSize: '1.08rem' }}>{step.title}</h3>
                <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                  {step.desc}
                </p>
              </motion.div>
            );
          })}
        </div>
      </RevealSection>

      {/* Upcoming Events */}
      <RevealSection className="container" style={{ paddingTop: 56 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            marginBottom: 22,
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: '1.6rem' }}>Upcoming Campus Events</h2>
            <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
              Live events with real-time seat availability directly from our database.
            </p>
          </div>
          <Link to="/events" className="btn btn-secondary btn-sm">
            View All Events <ArrowRight size={15} />
          </Link>
        </div>

        {loading ? (
          <EventCardSkeletonGrid count={3} />
        ) : events.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>
            No published events available right now. Check back soon!
          </div>
        ) : (
          <motion.div
            className="grid grid-3"
            variants={staggerContainerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.08 }}
          >
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </motion.div>
        )}
      </RevealSection>

      {/* Explore Categories */}
      <RevealSection className="container" style={{ paddingTop: 56 }}>
        <h2 style={{ margin: '0 0 18px', fontSize: '1.5rem' }}>Explore by Category</h2>
        <div className="grid grid-3">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <motion.div key={cat.name} whileHover={{ y: -3, scale: 1.01 }} transition={{ duration: 0.16 }}>
                <Link
                  to={`/events?category=${encodeURIComponent(cat.name)}`}
                  className="card"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 14,
                    color: 'var(--text-primary)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span className="brand-icon-soft">
                      <Icon size={18} />
                    </span>
                    <div>
                      <div style={{ fontWeight: 600 }}>{cat.name}</div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        {cat.subtitle}
                      </div>
                    </div>
                  </div>
                  <ArrowRight size={16} color="var(--primary)" />
                </Link>
              </motion.div>
            );
          })}
        </div>
      </RevealSection>

      {/* Call to Action */}
      <RevealSection className="container" style={{ paddingTop: 56 }}>
        <div
          className="card-elevated"
          style={{
            background: 'linear-gradient(135deg, #eff6ff 0%, #eef2ff 100%)',
            borderColor: '#c7d2fe',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 18,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span className="brand-icon">
              <Users size={20} />
            </span>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.18rem' }}>
                Ready to host an event or claim your seat?
              </h3>
              <p style={{ margin: '3px 0 0', color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
                Sign in or create an account to manage clubs, reserve passes, and check in smoothly.
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <Link to="/events" className="btn btn-secondary">
              <CalendarCheck size={16} /> Explore Events
            </Link>
            {!user ? (
              <Link to="/register" className="btn btn-primary">
                Get Started <ArrowRight size={16} />
              </Link>
            ) : (
              <Link to={getDashboardPath()} className="btn btn-primary">
                Go to Dashboard <ArrowRight size={16} />
              </Link>
            )}
          </div>
        </div>
      </RevealSection>
    </PublicLayout>
  );
}
