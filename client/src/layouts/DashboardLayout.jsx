import { motion } from 'framer-motion';
import Navbar from '../components/Navbar';
import { PageTransition } from '../components/MotionPrimitives';

export default function DashboardLayout({ title, subtitle, navItems, activeTab, onSelectTab, children }) {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />
      <div className="dashboard-shell" style={{ flex: 1 }}>
        <aside className="sidebar" aria-label="Dashboard navigation">
          <div className="sidebar-heading">{title}</div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <motion.button
                key={item.id}
                type="button"
                whileTap={{ scale: 0.98 }}
                className={`sidebar-btn ${isActive ? 'active' : ''}`}
                onClick={() => onSelectTab(item.id)}
              >
                {Icon && <Icon size={17} />}
                <span>{item.label}</span>
              </motion.button>
            );
          })}
        </aside>
        <section className="dashboard-content">
          <PageTransition>
            {subtitle && (
              <div style={{ marginBottom: 24 }}>
                <h1 style={{ margin: 0, fontSize: '1.65rem' }}>{title}</h1>
                <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
                  {subtitle}
                </p>
              </div>
            )}
            {children}
          </PageTransition>
        </section>
      </div>
    </div>
  );
}
