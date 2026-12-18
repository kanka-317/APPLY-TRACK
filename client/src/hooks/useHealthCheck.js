import { useEffect, useState } from 'react';
import api from '../services/api';

/**
 * Fetches /api/health on mount so Phase 1 can verify end-to-end API connectivity.
 */
export function useHealthCheck() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function checkHealth() {
      try {
        const { data } = await api.get('/health');
        if (!cancelled) {
          setHealth(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || err.message || 'Unable to reach API');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    checkHealth();

    // Prevent state updates if the component unmounts before the request finishes
    return () => {
      cancelled = true;
    };
  }, []);

  return { health, loading, error };
}
