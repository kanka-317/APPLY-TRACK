import { useHealthCheck } from '../hooks/useHealthCheck';

/**
 * Phase 1 landing view confirming the React client renders and can reach /api/health.
 */
export default function HomePage() {
  const { health, loading, error } = useHealthCheck();

  return (
    <section className="hero-card">
      <h1>ApplyTrack</h1>
      <p className="subtitle">
        Track job and internship applications, deadlines, and interview stages in one place.
      </p>

      <div className="status-box">
        <h2>Backend Health Check</h2>
        {loading && <p className="muted">Checking API status...</p>}
        {error && <p className="error-text">API unreachable: {error}</p>}
        {health && (
          <ul className="health-list">
            <li>
              <strong>Status:</strong> {health.status}
            </li>
            <li>
              <strong>Database:</strong> {health.database}
            </li>
            <li>
              <strong>Service:</strong> {health.service}
            </li>
          </ul>
        )}
      </div>
    </section>
  );
}
