import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Ticket, LogOut, User, ScanLine } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout, getDashboardPath } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand">
          <span className="brand-icon">
            <Ticket size={20} />
          </span>
          <span>CampusPass</span>
        </Link>

        <nav className="nav-links" aria-label="Main navigation">
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            Home
          </NavLink>
          <NavLink to="/events" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            Browse Events
          </NavLink>

          {user && (
            <>
              <NavLink
                to={getDashboardPath()}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                Dashboard
              </NavLink>
              {(user.role === 'admin' || user.role === 'organiser') && (
                <NavLink
                  to="/check-in"
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <ScanLine size={15} /> Check-in
                  </span>
                </NavLink>
              )}
              <NavLink
                to="/profile"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <User size={15} /> {user.name.split(' ')[0]}
                </span>
              </NavLink>
              <button type="button" onClick={handleLogout} className="btn btn-secondary btn-sm">
                <LogOut size={15} /> Logout
              </button>
            </>
          )}

          {!user && (
            <>
              <Link to="/login" className="btn btn-secondary btn-sm">
                Login
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Register
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
