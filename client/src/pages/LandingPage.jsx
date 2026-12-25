import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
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
  ShieldCheck,
} from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import EventCard from '../components/EventCard';
import PosterGallery3D from '../components/PosterGallery3D';
import { EventCardSkeletonGrid } from '../components/LoadingSkeleton';
import { RevealSection, staggerContainerVariants } from '../components/MotionPrimitives';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  {
    title: 'Instant Ticket Codes',
    desc: 'Unique digital ticket codes after successful booking.',
    icon: Ticket,
  },
  {
    title: 'Live Seat Availability',
    desc: 'Show available tickets and prevent overbooking.',
    icon: Users,
  },
  {
    title: 'Fast Gate Check-in',
    desc: 'Quick ticket verification at the event entrance.',
    icon: QrCode,
  },
];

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
  const [registeredEventIds, setRegisteredEventIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    api
      .get('/events/public?limit=6')
      .then((res) => setEvents(res.data.data.events || []))
      .catch(() => setEvents([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (user?.role !== 'attendee') {
      setRegisteredEventIds(new Set());
      return;
    }
    api
      .get('/registrations')
      .then((res) => {
        const ids = (res.data.data.registrations || [])
          .filter((r) => r.status === 'confirmed')
          .map((r) => String(r.eventId));
        setRegisteredEventIds(new Set(ids));
      })
      .catch(() => setRegisteredEventIds(new Set()));
  }, [user?.id, user?.role]);

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="hero">
        {/* Floating decorative shapes */}
        <motion.div
          className="hero-orb hero-orb-1"
          aria-hidden="true"
          animate={prefersReducedMotion ? undefined : { y: [0, -14, 0], x: [0, 8, 0] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="hero-orb hero-orb-2"
          aria-hidden="true"
          animate={prefersReducedMotion ? undefined : { y: [0, 12, 0], x: [0, -8, 0] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="hero-orb hero-orb-3"
          aria-hidden="true"
          animate={prefersReducedMotion ? undefined : { scale: [1, 1.12, 1], opacity: [0.65, 1, 0.65] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        />

        <div className="container hero-grid">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          >
            <motion.span
              className="badge badge-indigo"
              style={{ marginBottom: 16 }}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.05 }}
            >
              <Sparkles size={13} /> Smart Campus Event Platform
            </motion.span>

            <motion.h1
              className="hero-title"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.1 }}
            >
              Discover. <span className="hero-highlight">Book. Experience.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.16 }}
              style={{
                fontSize: '1.08rem',
                color: 'var(--text-secondary)',
                margin: '0 0 28px',
                maxWidth: 550,
                lineHeight: 1.65,
              }}
            >
              Your campus, your events, your moments. Discover exciting college events,
              reserve your seats, and enjoy seamless entry with CampusPass.
            </motion.p>

            <motion.div
              style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.22 }}
            >
              <motion.div whileHover={{ scale: 1.03, y: -1 }} whileTap={{ scale: 0.97 }}>
                <Link to="/events" className="btn btn-primary btn-lg">
                  Explore Events <ArrowRight size={18} />
                </Link>
              </motion.div>

              <motion.div whileHover={{ scale: 1.03, y: -1 }} whileTap={{ scale: 0.97 }}>
                <Link
                  to={user ? getDashboardPath() : '/login'}
                  className="btn btn-secondary btn-lg"
                >
                  <LayoutDashboard size={18} /> Go to Dashboard
                </Link>
              </motion.div>
            </motion.div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 20,
                marginTop: 28,
                paddingTop: 20,
                borderTop: '1px solid rgba(203, 213, 225, 0.75)',
                fontSize: '0.88rem',
                color: 'var(--text-secondary)',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <ShieldCheck size={16} color="var(--primary)" /> Zero Overbooking
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <Ticket size={16} color="var(--primary)" /> Interactive Digital Passes
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <QrCode size={16} color="var(--primary)" /> 1-Click Gate Check-in
              </span>
            </div>
          </motion.div>

          {/* Main Visual Attraction: 3D Event Poster Gallery */}
          <PosterGallery3D events={events} />
        </div>
      </section>

      {/* Feature Section */}
      <RevealSection className="container" style={{ paddingTop: 54 }}>
        <div style={{ textAlign: 'center', maxWidth: 620, margin: '0 auto 30px' }}>
          <h2 style={{ margin: '0 0 8px', fontSize: '1.65rem' }}>Why Students &amp; Clubs Love CampusPass</h2>
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
            Everything you need from event discovery to effortless gate verification.
          </p>
        </div>

        <div className="grid grid-3">
          {FEATURES.map((feat, index) => {
            const Icon = feat.icon;
            return (
              <motion.div
                key={feat.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.36, delay: index * 0.08 }}
                whileHover={{ y: -5, boxShadow: 'var(--shadow-md)' }}
                className="card"
                style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
              >
                <motion.span
                  className="brand-icon-soft"
                  whileHover={prefersReducedMotion ? undefined : { rotate: -6, scale: 1.08 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                >
                  <Icon size={21} />
                </motion.span>
                <h3 style={{ margin: 0, fontSize: '1.12rem' }}>{feat.title}</h3>
                <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
                  {feat.desc}
                </p>
              </motion.div>
            );
          })}
        </div>
      </RevealSection>

      {/* Upcoming Events */}
      <RevealSection className="container" style={{ paddingTop: 58 }}>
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
              <EventCard
                key={event.id}
                event={event}
                isRegistered={registeredEventIds.has(String(event.id))}
              />
            ))}
          </motion.div>
        )}
      </RevealSection>

      {/* Explore Categories */}
      <RevealSection className="container" style={{ paddingTop: 58 }}>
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
      <RevealSection className="container" style={{ paddingTop: 58 }}>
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
