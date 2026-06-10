import { createContext, useContext, useState, useCallback } from 'react';
import { baAuth, pmAuth, setToken, clearToken, getToken } from '../api';

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [baUser, setBaUser]   = useState(() => {
    const t = getToken('ba');
    if (!t) return null;
    try { return JSON.parse(atob(t.split('.')[1])); } catch { return null; }
  });
  const [pmUser, setPmUser]   = useState(() => {
    const t = getToken('pm');
    if (!t) return null;
    try { return JSON.parse(atob(t.split('.')[1])); } catch { return null; }
  });
  const [error,  setError]    = useState(null);
  const [loading, setLoading] = useState(false);

  const loginBA = useCallback(async (email, password) => {
    setLoading(true); setError(null);
    try {
      const res = await baAuth.login(email, password);
      setToken('ba', res.access_token);
      const payload = JSON.parse(atob(res.access_token.split('.')[1]));
      setBaUser(payload);
      return payload;
    } catch (e) {
      setError(e.message || 'BA login failed');
      throw e;
    } finally { setLoading(false); }
  }, []);

  const loginPM = useCallback(async (email, password) => {
    setLoading(true); setError(null);
    try {
      const res = await pmAuth.login(email, password);
      setToken('pm', res.access_token);
      const payload = JSON.parse(atob(res.access_token.split('.')[1]));
      setPmUser(payload);
      return payload;
    } catch (e) {
      setError(e.message || 'PM login failed');
      throw e;
    } finally { setLoading(false); }
  }, []);

  const logoutBA = () => { clearToken('ba'); setBaUser(null); };
  const logoutPM = () => { clearToken('pm'); setPmUser(null); };

  return (
    <AuthCtx.Provider value={{ baUser, pmUser, loginBA, loginPM, logoutBA, logoutPM, error, loading }}>
      {children}
    </AuthCtx.Provider>
  );
}

export const useAuth = () => useContext(AuthCtx);
