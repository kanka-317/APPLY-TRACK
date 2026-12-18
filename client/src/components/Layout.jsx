import { Link } from 'react-router-dom';

/**
 * Shared top navigation shell for ApplyTrack pages.
 */
export default function Layout({ children }) {
  return (
    <div className="app-shell">
      <header className="top-nav">
        <div className="nav-inner">
          <Link to="/" className="brand">
            ApplyTrack
          </Link>
          <span className="nav-tag">Student Application Tracker</span>
        </div>
      </header>
      <main className="main-content">{children}</main>
    </div>
  );
}
