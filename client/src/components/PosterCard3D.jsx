import { useEffect, useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import { Calendar, Building2, ArrowRight } from 'lucide-react';

export default function PosterCard3D({ poster, position, onSelect }) {
  const prefersReducedMotion = useReducedMotion();
  const isCenter = position === 'center';
  const [imgSrc, setImgSrc] = useState(poster.imageUrl);

  useEffect(() => {
    setImgSrc(poster.imageUrl);
  }, [poster.imageUrl]);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const tiltX = useSpring(useTransform(mouseY, [-0.5, 0.5], [7, -7]), { stiffness: 260, damping: 24 });
  const tiltY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-9, 9]), { stiffness: 260, damping: 24 });

  function handleMouseMove(e) {
    if (!isCenter || prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  }

  function handleMouseLeave() {
    mouseX.set(0);
    mouseY.set(0);
  }

  const slotStyles = {
    center: {
      x: 0,
      scale: 1,
      rotateY: 0,
      zIndex: 30,
      opacity: 1,
    },
    left: {
      x: '-42%',
      scale: 0.84,
      rotateY: 18,
      zIndex: 15,
      opacity: 0.9,
    },
    right: {
      x: '42%',
      scale: 0.84,
      rotateY: -18,
      zIndex: 15,
      opacity: 0.9,
    },
  }[position];

  return (
    <motion.div
      className="poster-card-slot"
      initial={false}
      animate={slotStyles}
      transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
      style={{
        rotateX: isCenter && !prefersReducedMotion ? tiltX : 0,
        rotateY: isCenter && !prefersReducedMotion ? tiltY : slotStyles.rotateY,
      }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <div className={isCenter ? 'poster-glow-border' : 'poster-side-border'}>
        <div
          role="button"
          tabIndex={0}
          aria-label={`Open ${poster.title} details`}
          className="poster-card-surface"
          onClick={() => onSelect(poster)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelect(poster);
            }
          }}
        >
          <img
            src={imgSrc}
            alt={poster.title}
            className="poster-card-img"
            loading="eager"
            onError={() => {
              if (poster.fallbackImageUrl && imgSrc !== poster.fallbackImageUrl) {
                setImgSrc(poster.fallbackImageUrl);
              }
            }}
          />
          <div className="poster-card-scrim" />

          {/* Top Glass Badges */}
          <div
            style={{
              position: 'relative',
              zIndex: 2,
              padding: '14px 14px 0',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
              flexWrap: 'wrap',
            }}
          >
            <span className="poster-glass-pill">{poster.categoryLabel}</span>
            <span className="poster-glass-pill">
              <Calendar size={12} /> {poster.dateLabel}
            </span>
          </div>

          {/* Bottom Event Details */}
          <div style={{ position: 'relative', zIndex: 2, padding: 18, color: '#ffffff' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: '0.78rem',
                fontWeight: 600,
                color: '#bfdbfe',
                marginBottom: 5,
              }}
            >
              <Building2 size={13} />
              <span>{poster.clubName}</span>
            </div>

            <h3
              style={{
                margin: 0,
                fontSize: isCenter ? '1.16rem' : '1rem',
                lineHeight: 1.28,
                color: '#ffffff',
              }}
            >
              {poster.title}
            </h3>

            {isCenter && (
              <div
                style={{
                  marginTop: 12,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  color: '#ffffff',
                  background: 'rgba(37, 99, 235, 0.86)',
                  padding: '6px 12px',
                  borderRadius: 999,
                  border: '1px solid rgba(191, 219, 254, 0.45)',
                }}
              >
                Explore Event <ArrowRight size={14} />
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
