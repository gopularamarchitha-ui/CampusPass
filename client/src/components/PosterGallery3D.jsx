import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import PosterCard3D from './PosterCard3D';

const FALLBACK_POSTERS = [
  {
    key: 'tech-fest',
    categoryLabel: 'Technical Fest',
    title: 'Robotics & AI Innovation Expo',
    clubName: 'Campus Tech Society',
    dateLabel: 'Upcoming',
    imageUrl: '/images/poster-tech-fest.jpg',
    fallbackPath: '/events?category=Hackathon',
  },
  {
    key: 'cultural-fest',
    categoryLabel: 'Cultural Fest',
    title: 'Annual Acoustic & Cultural Night',
    clubName: 'Spectrum Cultural Collective',
    dateLabel: 'Upcoming',
    imageUrl: '/images/poster-cultural-fest.jpg',
    fallbackPath: '/events?category=Cultural',
  },
  {
    key: 'workshop-hackathon',
    categoryLabel: 'Workshop / Hackathon',
    title: 'Hands-on Coding & Build Bootcamp',
    clubName: 'Innovation Guild',
    dateLabel: 'Upcoming',
    imageUrl: '/images/poster-workshop-hackathon.jpg',
    fallbackPath: '/events?category=Workshop',
  },
];

function formatShortDate(isoDate) {
  if (!isoDate) return 'Upcoming';
  return new Date(isoDate).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function buildPosterItems(events = []) {
  const usedIds = new Set();

  function pickEvent(matcher) {
    const match = events.find((ev) => !usedIds.has(ev.id) && matcher(ev));
    if (match) {
      usedIds.add(match.id);
      return match;
    }
    const anyUnused = events.find((ev) => !usedIds.has(ev.id));
    if (anyUnused) {
      usedIds.add(anyUnused.id);
      return anyUnused;
    }
    return null;
  }

  // Pick real database events for Technical Fest, Cultural Fest, and Workshop / Hackathon
  const techEvent = pickEvent((ev) =>
    /tech|robot|ai|hack|code/i.test(`${ev.category} ${ev.title}`)
  );
  const culturalEvent = pickEvent((ev) =>
    /cultural|music|acoustic|fest|art|sport/i.test(`${ev.category} ${ev.title}`)
  );
  const workshopEvent = pickEvent((ev) =>
    /workshop|hackathon|bootcamp|seminar/i.test(`${ev.category} ${ev.title}`)
  );

  const slots = [
    { fallback: FALLBACK_POSTERS[0], event: techEvent },
    { fallback: FALLBACK_POSTERS[1], event: culturalEvent },
    { fallback: FALLBACK_POSTERS[2], event: workshopEvent },
  ];

  return slots.map(({ fallback, event }) => {
    if (!event) {
      return {
        ...fallback,
        targetPath: fallback.fallbackPath,
      };
    }
    return {
      key: `${fallback.key}-${event.id}`,
      eventId: event.id,
      categoryLabel: fallback.categoryLabel,
      title: event.title,
      clubName: event.clubName || fallback.clubName,
      dateLabel: formatShortDate(event.eventDate),
      imageUrl: event.posterPath || fallback.imageUrl,
      fallbackImageUrl: fallback.imageUrl,
      targetPath: `/events/${event.id}`,
    };
  });
}

export default function PosterGallery3D({ events = [] }) {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const posters = useMemo(() => buildPosterItems(events), [events]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused || prefersReducedMotion) return undefined;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % posters.length);
    }, 4200);
    return () => clearInterval(timer);
  }, [isPaused, prefersReducedMotion, posters.length]);

  function handlePrev(e) {
    e.stopPropagation();
    setActiveIndex((prev) => (prev - 1 + posters.length) % posters.length);
  }

  function handleNext(e) {
    e.stopPropagation();
    setActiveIndex((prev) => (prev + 1) % posters.length);
  }

  function handleSelectPoster(poster) {
    navigate(poster.targetPath);
  }

  function getPosition(index) {
    if (index === activeIndex) return 'center';
    const leftIndex = (activeIndex - 1 + posters.length) % posters.length;
    return index === leftIndex ? 'left' : 'right';
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96, y: 16 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.55, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
      className="poster-gallery-wrapper"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
    >
      {/* Subtle animated decorative accents */}
      <motion.span
        className="poster-decor-dot"
        aria-hidden="true"
        animate={prefersReducedMotion ? undefined : { y: [0, -10, 0], opacity: [0.45, 0.9, 0.45] }}
        transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
        style={{
          width: 14,
          height: 14,
          top: 10,
          right: 26,
          background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
        }}
      />
      <motion.span
        className="poster-decor-dot"
        aria-hidden="true"
        animate={prefersReducedMotion ? undefined : { y: [0, 10, 0], opacity: [0.4, 0.85, 0.4] }}
        transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
        style={{
          width: 10,
          height: 10,
          bottom: 58,
          left: 22,
          background: 'linear-gradient(135deg, #6366f1, #2563eb)',
        }}
      />

      {/* 3D Floating Poster Carousel Stage */}
      <motion.div
        className="poster-gallery-stage"
        animate={prefersReducedMotion ? undefined : { y: [0, -6, 0] }}
        transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
      >
        {posters.map((poster, index) => (
          <PosterCard3D
            key={poster.key}
            poster={poster}
            position={getPosition(index)}
            onSelect={handleSelectPoster}
          />
        ))}
      </motion.div>

      {/* Interactive Controls: Arrows + Indicator Dots */}
      <div className="poster-controls-bar" aria-label="Event poster gallery controls">
        <button
          type="button"
          className="poster-arrow-btn"
          onClick={handlePrev}
          aria-label="Previous event poster"
        >
          <ChevronLeft size={18} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          {posters.map((poster, idx) => (
            <button
              key={poster.key}
              type="button"
              className={`poster-dot ${idx === activeIndex ? 'active' : ''}`}
              onClick={() => setActiveIndex(idx)}
              aria-label={`Focus ${poster.categoryLabel}: ${poster.title}`}
              aria-current={idx === activeIndex ? 'true' : 'false'}
            />
          ))}
        </div>

        <button
          type="button"
          className="poster-arrow-btn"
          onClick={handleNext}
          aria-label="Next event poster"
        >
          <ChevronRight size={18} />
        </button>

        <span
          style={{
            fontSize: '0.75rem',
            fontWeight: 600,
            color: 'var(--text-secondary)',
            paddingLeft: 4,
            paddingRight: 4,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
          }}
        >
          <Sparkles size={12} color="var(--primary)" />
          {isPaused ? 'Paused' : 'Click poster'}
        </span>
      </div>
    </motion.div>
  );
}
