export default function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div style={{ padding: '48px 20px', textAlign: 'center', color: 'var(--text-secondary)' }}>
      <div
        style={{
          width: 34,
          height: 34,
          margin: '0 auto 12px',
          border: '3px solid var(--border)',
          borderTopColor: 'var(--primary)',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite',
        }}
      />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <p style={{ margin: 0, fontSize: '0.94rem' }}>{label}</p>
    </div>
  );
}
