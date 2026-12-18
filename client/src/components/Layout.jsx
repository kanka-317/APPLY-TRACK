import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

/**
 * Shared top navigation shell adapting to authenticated vs guest state.
 */
export default function Layout({ children }) {
  const { user, isAuthenticated, authLoading, logout } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);
  const navigate = useNavigate();

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="app-shell">
      <header className="top-nav">
        <div className="nav-inner">
          <Link to={isAuthenticated ? '/dashboard' : '/login'} className="brand">
            ApplyTrack
          </Link>

          <nav className="nav-actions" aria-label="Main navigation">
            {!authLoading && isAuthenticated && (
              <>
                <NavLink
                  to="/dashboard"
                  className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
                >
                  Dashboard
                </NavLink>
                <span className="user-pill">{user.name}</span>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={handleLogout}
                  disabled={loggingOut}
                >
                  {loggingOut ? 'Logging out...' : 'Log out'}
                </button>
              </>
            )}

            {!authLoading && !isAuthenticated && (
              <>
                <NavLink
                  to="/login"
                  className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
                >
                  Log in
                </NavLink>
                <NavLink
                  to="/register"
                  className={({ isActive }) =>
                    isActive ? 'nav-link-cta active' : 'nav-link-cta'
                  }
                >
                  Register
                </NavLink>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="main-content">{children}</main>
    </div>
  );
}
