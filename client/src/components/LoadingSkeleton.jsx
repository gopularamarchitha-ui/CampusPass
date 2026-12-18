export function EventCardSkeletonGrid({ count = 6 }) {
  return (
    <div className="grid grid-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="skeleton" style={{ height: 176, borderRadius: 0 }} />
          <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="skeleton" style={{ height: 16, width: '48%' }} />
            <div className="skeleton" style={{ height: 22, width: '82%' }} />
            <div className="skeleton" style={{ height: 34, width: '100%' }} />
            <div className="skeleton" style={{ height: 14, width: '65%' }} />
            <div className="skeleton" style={{ height: 14, width: '55%' }} />
            <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
              <div className="skeleton" style={{ height: 36, flex: 1 }} />
              <div className="skeleton" style={{ height: 36, flex: 1 }} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="grid grid-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="card" style={{ padding: 20 }}>
            <div className="skeleton" style={{ height: 14, width: '55%', marginBottom: 10 }} />
            <div className="skeleton" style={{ height: 30, width: '40%' }} />
          </div>
        ))}
      </div>
      <div className="card" style={{ padding: 24 }}>
        <div className="skeleton" style={{ height: 20, width: '30%', marginBottom: 16 }} />
        <div className="skeleton" style={{ height: 140, width: '100%' }} />
      </div>
    </div>
  );
}
