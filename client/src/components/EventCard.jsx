import { Link } from 'react-router-dom';
import { Calendar, MapPin, Users, Building2 } from 'lucide-react';
import StatusBadge from './StatusBadge';

export default function EventCard({ event }) {
  const formattedDate = new Date(event.eventDate).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const isSoldOut = event.totalCapacity > 0 && event.seatsLeft === 0;

  return (
    <article
      className="card card-hover"
      style={{ display: 'flex', flexDirection: 'column', padding: 0, overflow: 'hidden' }}
    >
      <div
        style={{
          height: 170,
          background: 'linear-gradient(135deg, #eff6ff 0%, #eef2ff 100%)',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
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
          <div style={{ textAlign: 'center', color: 'var(--primary)', padding: 16 }}>
            <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{event.category}</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 4 }}>
              {event.clubName || 'Campus Club Event'}
            </div>
          </div>
        )}
        <div style={{ position: 'absolute', top: 12, right: 12 }}>
          <StatusBadge value={isSoldOut ? 'sold_out' : event.status} label={isSoldOut ? 'Sold Out' : event.status} />
        </div>
      </div>

      <div style={{ padding: 18, display: 'flex', flexDirection: 'column', flex: 1, gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--primary)', fontSize: '0.82rem', fontWeight: 600 }}>
          <Building2 size={14} />
          <span>{event.clubName}</span>
          <span>•</span>
          <span>{event.category}</span>
        </div>

        <h3 style={{ margin: 0, fontSize: '1.08rem', color: 'var(--text-primary)' }}>
          {event.title}
        </h3>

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

        <div
          style={{
            marginTop: 'auto',
            paddingTop: 10,
            borderTop: '1px solid var(--border)',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            fontSize: '0.84rem',
            color: 'var(--text-secondary)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Calendar size={14} />
            <span>{formattedDate}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <MapPin size={14} />
            <span>{event.venue}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Users size={14} />
            <span>
              {event.seatsLeft} / {event.totalCapacity} seats left
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
          <Link to={`/events/${event.id}`} className="btn btn-primary btn-sm" style={{ flex: 1 }}>
            View &amp; Register
          </Link>
        </div>
      </div>
    </article>
  );
}
