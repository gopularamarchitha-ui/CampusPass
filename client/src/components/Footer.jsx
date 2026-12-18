import { Link } from 'react-router-dom';
import { Ticket } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="footer">
      <div
        className="container"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 16,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="brand-icon" style={{ width: 32, height: 32, borderRadius: 9 }}>
            <Ticket size={16} />
          </span>
          <div>
            <strong style={{ color: 'var(--text-primary)' }}>CampusPass</strong>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              College Event Ticketing &amp; Instant Check-in
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, fontSize: '0.88rem' }}>
          <Link to="/" style={{ color: 'var(--text-secondary)' }}>Home</Link>
          <Link to="/events" style={{ color: 'var(--text-secondary)' }}>Browse Events</Link>
          <Link to="/login" style={{ color: 'var(--text-secondary)' }}>Sign In</Link>
          <Link to="/register" style={{ color: 'var(--text-secondary)' }}>Register</Link>
        </div>

        <div style={{ color: 'var(--text-muted)', fontSize: '0.84rem' }}>
          © {new Date().getFullYear()} CampusPass. Seamless campus event experiences.
        </div>
      </div>
    </footer>
  );
}
