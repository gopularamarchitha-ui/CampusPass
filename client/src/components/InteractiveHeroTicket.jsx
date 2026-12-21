import { useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import { CheckCircle2, Ticket, Calendar, MapPin, User, RotateCw, ShieldCheck, Sparkles } from 'lucide-react';
import TicketQrSvg from './TicketQrSvg';

const DEMO_TICKET = {
  ticketNumber: 'TKT-2027-9F4A',
  eventName: 'Campus Tech & Cultural Summit',
  ticketType: 'All-Access Student Pass',
  studentName: 'Aarav Sharma',
  eventDate: 'Feb 24, 2027 • 10:00 AM',
  venue: 'Main Auditorium, Gate A',
  seatZone: 'Front Section • Row B',
};

export default function InteractiveHeroTicket() {
  const [isFlipped, setIsFlipped] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [8, -8]), { stiffness: 260, damping: 24 });
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-10, 10]), { stiffness: 260, damping: 24 });

  function handleMouseMove(e) {
    if (prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = (e.clientX - rect.left) / rect.width - 0.5;
    const yPct = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(xPct);
    mouseY.set(yPct);
  }

  function handleMouseLeave() {
    mouseX.set(0);
    mouseY.set(0);
  }

  function handleToggleFlip() {
    setIsFlipped((prev) => !prev);
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleToggleFlip();
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 18 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.55, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
      className="ticket-3d-scene"
    >
      <motion.div
        animate={prefersReducedMotion ? undefined : { y: [0, -8, 0] }}
        transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={prefersReducedMotion ? undefined : { rotateX, rotateY, transformStyle: 'preserve-3d' }}
      >
        <div className="ticket-glow-wrap">
          <motion.div
            role="button"
            tabIndex={0}
            aria-label={isFlipped ? 'Digital event ticket back side. Click to flip to front.' : 'Digital event ticket front side. Click to flip for verification details.'}
            className="ticket-3d-card"
            onClick={handleToggleFlip}
            onKeyDown={handleKeyDown}
            animate={{ rotateY: isFlipped ? 180 : 0 }}
            transition={{ duration: 0.6, type: 'spring', stiffness: 180, damping: 20 }}
          >
            {/* Front Side */}
            <div className="ticket-face">
              {/* Top Royal Blue / Purple Gradient Strip */}
              <div
                style={{
                  background: 'linear-gradient(135deg, #2563eb 0%, #4f46e5 65%, #7c3aed 100%)',
                  color: '#ffffff',
                  padding: '18px 22px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <Ticket size={18} />
                  <span style={{ fontWeight: 700, fontSize: '0.94rem', letterSpacing: '0.02em' }}>
                    CampusPass
                  </span>
                </div>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    background: '#ecfdf5',
                    color: '#065f46',
                    border: '1px solid #a7f3d0',
                    borderRadius: 999,
                    padding: '3px 10px',
                    fontSize: '0.76rem',
                    fontWeight: 700,
                  }}
                >
                  <CheckCircle2 size={13} /> Confirmed
                </span>
              </div>

              {/* Ticket Event Info */}
              <div style={{ padding: '20px 22px 16px', flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span style={{ fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--indigo)' }}>
                    {DEMO_TICKET.ticketType}
                  </span>
                  <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Sparkles size={12} color="var(--primary)" /> Demo Pass
                  </span>
                </div>

                <h3 style={{ margin: '0 0 12px', fontSize: '1.2rem', color: 'var(--text-primary)', lineHeight: 1.28 }}>
                  {DEMO_TICKET.eventName}
                </h3>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  <div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Student Name</div>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 5, marginTop: 2 }}>
                      <User size={13} color="var(--primary)" /> {DEMO_TICKET.studentName}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Event Date</div>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 5, marginTop: 2 }}>
                      <Calendar size={13} color="var(--primary)" /> Feb 24, 2027
                    </div>
                  </div>
                </div>

                <div style={{ marginTop: 10, fontSize: '0.83rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <MapPin size={13} color="var(--primary)" /> {DEMO_TICKET.venue}
                </div>
              </div>

              {/* Ticket Cut / Perforation Line */}
              <div className="ticket-cut-row">
                <span className="ticket-notch-left" aria-hidden="true" />
                <span className="ticket-notch-right" aria-hidden="true" />
              </div>

              {/* Bottom Stub with Ticket Number & QR */}
              <div
                style={{
                  padding: '16px 22px 18px',
                  background: 'linear-gradient(135deg, #f8faff 0%, #eef2ff 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 14,
                }}
              >
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Unique Ticket Number
                  </div>
                  <code
                    style={{
                      display: 'inline-block',
                      marginTop: 4,
                      padding: '5px 11px',
                      borderRadius: 8,
                      background: '#ffffff',
                      border: '1px solid #bfdbfe',
                      color: 'var(--primary)',
                      fontWeight: 700,
                      fontSize: '0.96rem',
                    }}
                  >
                    {DEMO_TICKET.ticketNumber}
                  </code>
                  <div style={{ marginTop: 8, fontSize: '0.76rem', color: 'var(--indigo)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <RotateCw size={12} /> Click ticket to verify back
                  </div>
                </div>
                <TicketQrSvg code={DEMO_TICKET.ticketNumber} size={78} />
              </div>
            </div>

            {/* Back Side (Verification Details) */}
            <div className="ticket-face ticket-face-back">
              <div
                style={{
                  background: 'linear-gradient(135deg, #1e3a8a 0%, #4338ca 100%)',
                  color: '#ffffff',
                  padding: '18px 22px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: '0.94rem' }}>
                  <ShieldCheck size={18} /> Ticket Verification Details
                </span>
                <span style={{ fontSize: '0.76rem', opacity: 0.9 }}>Sample Pass</span>
              </div>

              <div style={{ padding: '20px 22px', flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div
                  style={{
                    background: 'var(--success-bg)',
                    border: '1px solid var(--success-border)',
                    color: 'var(--success-text)',
                    borderRadius: 10,
                    padding: '10px 14px',
                    fontSize: '0.86rem',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <CheckCircle2 size={17} /> Ready for Gate Check-in Scan
                </div>

                <div style={{ display: 'grid', gap: 10, fontSize: '0.86rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: 7 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Ticket Code</span>
                    <strong style={{ fontFamily: 'monospace', color: 'var(--primary)' }}>{DEMO_TICKET.ticketNumber}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: 7 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Attendee</span>
                    <strong>{DEMO_TICKET.studentName}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: 7 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Schedule</span>
                    <strong>{DEMO_TICKET.eventDate}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: 7 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Entry Zone</span>
                    <strong>{DEMO_TICKET.seatZone}</strong>
                  </div>
                </div>

                <p style={{ margin: 'auto 0 0', fontSize: '0.77rem', color: 'var(--text-muted)', lineHeight: 1.45 }}>
                  Visual demonstration pass. Your real booked passes and QR codes appear in your Attendee Dashboard after registering.
                </p>

                <div style={{ fontSize: '0.78rem', color: 'var(--primary)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <RotateCw size={12} /> Click to flip back to front
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </motion.div>
    </motion.div>
  );
}
