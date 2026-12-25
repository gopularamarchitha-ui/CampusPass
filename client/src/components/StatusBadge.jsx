const VARIANT_MAP = {
  published: 'badge-success',
  confirmed: 'badge-success',
  checked_in: 'badge-success',
  admin: 'badge-info',
  organiser: 'badge-info',
  draft: 'badge-warning',
  pending: 'badge-warning',
  attendee: 'badge-neutral',
  cancelled: 'badge-danger',
  sold_out: 'badge-danger',
};

export default function StatusBadge({ value, label = null }) {
  const normalized = String(value || '').toLowerCase();
  const variant = VARIANT_MAP[normalized] || 'badge-neutral';
  return <span className={`badge ${variant}`}>{label || value}</span>;
}
