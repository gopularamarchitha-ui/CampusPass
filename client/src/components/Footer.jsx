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
          gap: 12,
        }}
      >
        <div>
          <strong style={{ color: 'var(--text-primary)' }}>CampusPass</strong> — College Event
          Ticketing &amp; Check-in System
        </div>
        <div style={{ color: 'var(--text-muted)' }}>
          AIML 2B • Learning Group LG-3 • Backend Development Fundamentals
        </div>
      </div>
    </footer>
  );
}
