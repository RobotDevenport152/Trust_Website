import { useState, useEffect, useCallback } from 'react';

export function useApi(apiFn, deps = []) {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  const fetch = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const result = await apiFn();
      // BA API wraps in { data: [...], message: "..." }
      setData(result?.data ?? result);
    } catch (e) {
      setError(e.message || 'Failed to load');
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => { fetch(); }, [fetch]);

  return { data, loading, error, refetch: fetch };
}

export function useAction() {
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState(null);

  const run = useCallback(async (apiFn, onSuccess) => {
    setLoading(true); setError(null);
    try {
      const res = await apiFn();
      if (onSuccess) onSuccess(res?.data ?? res);
      return res;
    } catch (e) {
      setError(e.message || 'Action failed');
      throw e;
    } finally {
      setLoading(false);
    }
  }, []);

  return { run, loading, error, clearError: () => setError(null) };
}
