import { useAuth } from '../hooks/useAuth';
import { useHealthCheck } from '../hooks/useHealthCheck';

/**
 * Protected dashboard shell confirming session persistence across page refreshes.
 * Phase 5 will expand this view with application stats, deadlines, and the Kanban board.
 */
export default function DashboardPage() {
  const { user } = useAuth();
  const { health, loading: healthLoading, error: healthError } = useHealthCheck();

  return (
    <section className="dashboard-shell">
      <div className="hero-card">
        <h1>Welcome, {user?.name}</h1>
        <p className="subtitle">
          Signed in as <strong>{user?.email}</strong>. Your session is backed by an{' '}
          <code>httpOnly</code> JWT cookie and stays active on refresh.
        </p>

        <div className="status-box">
          <h2>API &amp; Database Status</h2>
          {healthLoading && <p className="muted">Checking API status...</p>}
          {healthError && <p className="error-text">API unreachable: {healthError}</p>}
          {health && (
            <ul className="health-list">
              <li>
                <strong>API:</strong> {health.status}
              </li>
              <li>
                <strong>Database:</strong> {health.database}
              </li>
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
