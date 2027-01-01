import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, Clock, MapPin, Users, Building2, ArrowRight, Sparkles, CheckCircle2 } from 'lucide-react';
import StatusBadge from './StatusBadge';
import { staggerItemVariants } from './MotionPrimitives';
import { useAuth } from '../context/AuthContext';

export default function EventCard({ event, isRegistered = false }) {
  const { user } = useAuth();
  const [posterFailed, setPosterFailed] = useState(false);
  useEffect(() => {
    setPosterFailed(false);
  }, [event.posterPath]);
  const canRegister = !user || user.role === 'attendee';
  const eventDt = new Date(event.eventDate);
  const formattedDate = eventDt.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const formattedTime = eventDt.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });

  const isSoldOut = event.totalCapacity > 0 && event.seatsLeft === 0;
  const fillPct =
    event.totalCapacity > 0
      ? Math.min(100, Math.round((event.registeredCount / event.totalCapacity) * 100))
      : 0;

  return (
    <motion.article
      variants={staggerItemVariants}
      whileHover={{ y: -5, scale: 1.01 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="card"
      style={{
        display: 'flex',
        flexDirection: 'column',
        padding: 0,
        overflow: 'hidden',
        height: '100%',
        boxShadow: 'var(--shadow-sm)',
      }}
    >
      {/* Poster Banner */}
      <div
        style={{
          height: 184,
          background:
            'radial-gradient(circle at 80% 20%, rgba(99, 102, 241, 0.16), transparent 55%), linear-gradient(135deg, #eff6ff 0%, #eef2ff 100%)',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        {event.posterPath && !posterFailed ? (
          <img
            src={event.posterPath}
            alt={`${event.title} poster`}
            loading="lazy"
            onError={() => setPosterFailed(true)}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <div style={{ textAlign: 'center', padding: 20 }}>
            <span
              className="brand-icon-soft"
              style={{ width: 48, height: 48, marginBottom: 10, borderRadius: 14 }}
            >
              <Sparkles size={22} />
            </span>
            <div style={{ fontWeight: 700, fontSize: '0.96rem', color: 'var(--text-primary)' }}>
              {event.category}
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 2 }}>
              {event.clubName || 'Campus Event'}
            </div>
          </div>
        )}

        <div style={{ position: 'absolute', top: 12, left: 12 }}>
          <span className="badge badge-indigo">{event.category}</span>
        </div>

        <div style={{ position: 'absolute', top: 12, right: 12 }}>
          <StatusBadge
            value={isSoldOut ? 'sold_out' : event.status}
            label={isSoldOut ? 'Sold Out' : event.status === 'published' ? 'Upcoming' : event.status}
          />
        </div>
      </div>

      {/* Body */}
      <div style={{ padding: 20, display: 'flex', flexDirection: 'column', flex: 1, gap: 10 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            color: 'var(--primary)',
            fontSize: '0.82rem',
            fontWeight: 600,
          }}
        >
          <Building2 size={14} />
          <span>{event.clubName}</span>
        </div>

        <h3 style={{ margin: 0, fontSize: '1.12rem', lineHeight: 1.32, color: 'var(--text-primary)' }}>
          {event.title}
        </h3>

        {event.description && (
          <p
            style={{
              margin: 0,
              fontSize: '0.88rem',
              color: 'var(--text-secondary)',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {event.description}
          </p>
        )}

        <div
          style={{
            marginTop: 'auto',
            paddingTop: 12,
            borderTop: '1px solid var(--border)',
            display: 'flex',
            flexDirection: 'column',
            gap: 7,
            fontSize: '0.84rem',
            color: 'var(--text-secondary)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Calendar size={14} color="var(--primary)" /> {formattedDate}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--text-muted)' }}>
              <Clock size={13} /> {formattedTime}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <MapPin size={14} color="var(--primary)" style={{ flexShrink: 0 }} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {event.venue}
            </span>
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Users size={14} color="var(--primary)" />
                <strong>{event.seatsLeft}</strong> of {event.totalCapacity} seats left
              </span>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{fillPct}% booked</span>
            </div>
            <div
              style={{
                height: 6,
                borderRadius: 999,
                background: 'var(--bg-subtle)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${fillPct}%`,
                  height: '100%',
                  background: isSoldOut ? '#ef4444' : 'var(--primary-gradient)',
                  borderRadius: 999,
                  transition: 'width 0.35s ease',
                }}
              />
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
          <Link to={`/events/${event.id}`} className="btn btn-secondary btn-sm" style={{ flex: 1 }}>
            View Details
          </Link>
          {canRegister &&
            (isRegistered ? (
              <span
                className="btn btn-sm"
                style={{
                  flex: 1,
                  background: '#ecfdf5',
                  color: '#047857',
                  border: '1px solid #a7f3d0',
                  cursor: 'default',
                }}
              >
                <CheckCircle2 size={14} /> Registered
              </span>
            ) : (
              <Link
                to={`/events/${event.id}#register`}
                className={`btn btn-sm ${isSoldOut ? 'btn-soft' : 'btn-primary'}`}
                style={{ flex: 1 }}
              >
                {isSoldOut ? 'Check Wait' : 'Register Now'} <ArrowRight size={14} />
              </Link>
            ))}
        </div>
      </div>
    </motion.article>
  );
}
