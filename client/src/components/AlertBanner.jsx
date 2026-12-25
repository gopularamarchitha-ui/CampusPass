import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export default function AlertBanner({ type = 'info', message, onClose }) {
  const cls =
    type === 'error' ? 'alert-error' : type === 'success' ? 'alert-success' : 'alert-info';

  return (
    <AnimatePresence>
      {message && (
        <motion.div
          className={`alert ${cls}`}
          role="alert"
          initial={{ opacity: 0, y: -8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.98 }}
          transition={{ duration: 0.2 }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
            {type === 'error' && <AlertCircle size={17} style={{ flexShrink: 0 }} />}
            {type === 'success' && <CheckCircle2 size={17} style={{ flexShrink: 0 }} />}
            {type === 'info' && <Info size={17} style={{ flexShrink: 0 }} />}
            <span>{message}</span>
          </span>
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
                padding: 2,
                display: 'inline-flex',
              }}
            >
              <X size={16} />
            </button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
