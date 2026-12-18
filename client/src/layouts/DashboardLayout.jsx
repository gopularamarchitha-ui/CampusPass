import Navbar from '../components/Navbar';

export default function DashboardLayout({ title, subtitle, navItems, activeTab, onSelectTab, children }) {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />
      <div className="dashboard-shell" style={{ flex: 1 }}>
        <aside className="sidebar" aria-label="Dashboard navigation">
          <div className="sidebar-heading">{title}</div>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`sidebar-btn ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => onSelectTab(item.id)}
              >
                {Icon && <Icon size={17} />}
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>
        <section className="dashboard-content">
          {subtitle && (
            <div style={{ marginBottom: 22 }}>
              <h1 style={{ margin: 0, fontSize: '1.55rem' }}>{title}</h1>
              <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
                {subtitle}
              </p>
            </div>
          )}
          {children}
        </section>
      </div>
    </div>
  );
}
