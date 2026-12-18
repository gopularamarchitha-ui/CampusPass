import { X } from 'lucide-react';

export default function AlertBanner({ type = 'info', message, onClose }) {
  if (!message) return null;
  const cls =
    type === 'error' ? 'alert-error' : type === 'success' ? 'alert-success' : 'alert-info';
  return (
    <div className={`alert ${cls}`} role="alert">
      <span>{message}</span>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss message"
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: 'inherit',
            padding: 0,
          }}
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}
