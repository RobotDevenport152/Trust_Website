import { useState, useEffect, useCallback, createContext, useContext } from "react";

// ─── CONFIG ───────────────────────────────────────────────────────────────────
const BA_BASE = "http://localhost:8000";
const PM_BASE = "http://localhost:8001";

// ─── TOKENS ──────────────────────────────────────────────────────────────────
const tok  = (t)     => localStorage.getItem(`trust_${t}_token`);
const setT = (t, v)  => localStorage.setItem(`trust_${t}_token`, v);
const clrT = (t)     => localStorage.removeItem(`trust_${t}_token`);
const decodeJwt = (t) => { try { return JSON.parse(atob(t.split('.')[1])); } catch { return null; } };

// ─── FETCH CORE ───────────────────────────────────────────────────────────────
async function apiFetch(base, path, opts = {}, authType = null) {
  const headers = { ...opts.headers };
  if (authType && tok(authType)) headers['Authorization'] = `Bearer ${tok(authType)}`;
  let body = opts.body;
  if (opts.form) {
    headers['Content-Type'] = 'application/x-www-form-urlencoded';
    body = new URLSearchParams(opts.form).toString();
  } else if (opts.body && !(opts.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(`${base}${path}`, { ...opts, headers, body });
  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    throw new Error(e.detail || e.message || `HTTP ${res.status}`);
  }
  return res.json();
}

const ba = (path, opts, auth = 'ba') => apiFetch(BA_BASE, path, opts, auth);
const pm = (path, opts, auth = 'pm') => apiFetch(PM_BASE, path, opts, auth);

async function downloadFile(base, path, authType, filename) {
  const headers = {};
  if (tok(authType)) headers['Authorization'] = `Bearer ${tok(authType)}`;
  const res = await fetch(`${base}${path}`, { headers });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename || 'download';
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
}

// ─── API METHODS ──────────────────────────────────────────────────────────────
const API = {
  ba: {
    login:       (e, p)   => ba('/api/v1/ba/auth/login', { method:'POST', form:{username:e, password:p} }, null),
    register:    (pl)     => ba('/api/v1/ba/auth/register', { method:'POST', body:JSON.stringify(pl) }, null),
    requirements: {
      list:   ()      => ba('/api/v1/ba/requirements/', { method:'GET' }),
      create: (pl)    => ba('/api/v1/ba/requirements/', { method:'POST', body:JSON.stringify(pl) }),
      update: (id,pl) => ba(`/api/v1/ba/requirements/${id}`, { method:'PUT', body:JSON.stringify(pl) }),
      delete: (id)    => ba(`/api/v1/ba/requirements/${id}`, { method:'DELETE' }),
    },
    useCases: {
      list:   ()      => ba('/api/v1/ba/use-cases/', { method:'GET' }),
      create: (pl)    => ba('/api/v1/ba/use-cases/', { method:'POST', body:JSON.stringify(pl) }),
      delete: (id)    => ba(`/api/v1/ba/use-cases/${id}`, { method:'DELETE' }),
    },
    ac: {
      list:   ()      => ba('/api/v1/ba/acceptance-criteria/', { method:'GET' }),
      create: (pl)    => ba('/api/v1/ba/acceptance-criteria/', { method:'POST', body:JSON.stringify(pl) }),
      delete: (id)    => ba(`/api/v1/ba/acceptance-criteria/${id}`, { method:'DELETE' }),
    },
    dependencies: {
      list:   ()      => ba('/api/v1/ba/dependencies/', { method:'GET' }),
      create: (pl)    => ba('/api/v1/ba/dependencies/', { method:'POST', body:JSON.stringify(pl) }),
      update: (id,pl) => ba(`/api/v1/ba/dependencies/${id}`, { method:'PUT', body:JSON.stringify(pl) }),
    },
    traceability: {
      chain: (id)     => ba(`/api/v1/ba/traceability/${id}`, { method:'GET' }),
    },
    dashboard: {
      stats:    ()    => ba('/api/v1/ba/dashboard/stats', { method:'GET' }),
      activity: ()    => ba('/api/v1/ba/dashboard/activity', { method:'GET' }),
      alerts:   ()    => ba('/api/v1/ba/dashboard/alerts', { method:'GET' }),
    },
    notifications: {
      list:        (unreadOnly=false) => ba(`/api/v1/ba/notifications/${unreadOnly ? '?unread_only=true' : ''}`, { method:'GET' }),
      unreadCount: ()      => ba('/api/v1/ba/notifications/unread-count', { method:'GET' }),
      markRead:    (id)    => ba(`/api/v1/ba/notifications/${id}/read`, { method:'PUT' }),
      markAllRead: ()      => ba('/api/v1/ba/notifications/mark-all-read', { method:'PUT' }),
    },
    attachments: {
      list:     (reqId)    => ba(`/api/v1/ba/attachments/requirement/${reqId}`, { method:'GET' }),
      upload:   (reqId, file) => {
        const fd = new FormData(); fd.append('file', file);
        return ba(`/api/v1/ba/attachments/${reqId}`, { method:'POST', body: fd });
      },
      delete:   (id)       => ba(`/api/v1/ba/attachments/${id}`, { method:'DELETE' }),
      download: (id, filename) => downloadFile(BA_BASE, `/api/v1/ba/attachments/${id}/download`, 'ba', filename),
    },
  },
  pm: {
    login:    (e, p)  => pm('/auth/login', { method:'POST', form:{username:e, password:p} }, null),
    register: (pl)    => pm('/auth/register', { method:'POST', body:JSON.stringify(pl) }, null),
    me:       ()      => pm('/auth/me', { method:'GET' }),
    requirements: {
      list:   ()      => pm('/requirements/', { method:'GET' }),
      create: (pl)    => pm('/requirements/', { method:'POST', body:JSON.stringify(pl) }),
    },
    epics: {
      list:   ()      => pm('/epics/', { method:'GET' }),
      create: (pl)    => pm('/epics/', { method:'POST', body:JSON.stringify(pl) }),
      delete: (id)    => pm(`/epics/${id}`, { method:'DELETE' }),
    },
    tasks: {
      list:    ()     => pm('/tasks/', { method:'GET' }),
      create:  (pl)   => pm('/tasks/', { method:'POST', body:JSON.stringify(pl) }),
      update:  (id,p) => pm(`/tasks/${id}`, { method:'PUT', body:JSON.stringify(p) }),
      delete:  (id)   => pm(`/tasks/${id}`, { method:'DELETE' }),
      start:   (id)   => pm(`/tasks/${id}/start`, { method:'PUT' }),
      submit:  (id)   => pm(`/tasks/${id}/submit`, { method:'PUT' }),
      approve: (id)   => pm(`/tasks/${id}/approve`, { method:'PUT' }),
    },
    blockers: {
      list:    ()     => pm('/blockers/', { method:'GET' }),
      create:  (pl)   => pm('/blockers/', { method:'POST', body:JSON.stringify(pl) }),
      resolve: (id)   => pm(`/blockers/${id}/resolve`, { method:'PUT' }),
      delete:  (id)   => pm(`/blockers/${id}`, { method:'DELETE' }),
    },
    traceability: {
      chain: (id)     => pm(`/traceability/${id}`, { method:'GET' }),
    },
    dashboard: {
      stats:    ()    => pm('/dashboard/stats', { method:'GET' }),
      activity: ()    => pm('/dashboard/activity', { method:'GET' }),
      alerts:   ()    => pm('/dashboard/alerts', { method:'GET' }),
    },
    notifications: {
      list:        (unreadOnly=false) => pm(`/notifications/${unreadOnly ? '?unread_only=true' : ''}`, { method:'GET' }),
      unreadCount: ()      => pm('/notifications/unread-count', { method:'GET' }),
      markRead:    (id)    => pm(`/notifications/${id}/read`, { method:'PUT' }),
      markAllRead: ()      => pm('/notifications/mark-all-read', { method:'PUT' }),
    },
    attachments: {
      list:     (taskId)   => pm(`/attachments/task/${taskId}`, { method:'GET' }),
      upload:   (taskId, file) => {
        const fd = new FormData(); fd.append('file', file);
        return pm(`/attachments/${taskId}`, { method:'POST', body: fd });
      },
      delete:   (id)       => pm(`/attachments/${id}`, { method:'DELETE' }),
      download: (id, filename) => downloadFile(PM_BASE, `/attachments/${id}/download`, 'pm', filename),
    },
  },
};

// ─── HOOKS ────────────────────────────────────────────────────────────────────
function useData(fn, deps=[]) {
  const [state, setState] = useState({ data:null, loading:true, error:null });
  const load = useCallback(async () => {
    setState(s => ({ ...s, loading:true, error:null }));
    try {
      const r = await fn();
      setState({ data: r?.data ?? r, loading:false, error:null });
    } catch(e) {
      setState({ data:null, loading:false, error:e.message });
    }
  }, deps); // eslint-disable-line
  useEffect(() => { load(); }, [load]);
  return { ...state, refetch: load };
}

// ─── AUTH CONTEXT ─────────────────────────────────────────────────────────────
const AuthCtx = createContext(null);
function AuthProvider({ children }) {
  const [baUser, setBa] = useState(() => { const t=tok('ba'); return t ? decodeJwt(t) : null; });
  const [pmUser, setPm] = useState(() => { const t=tok('pm'); return t ? decodeJwt(t) : null; });

  const loginBA = async (e,p) => {
    const r = await API.ba.login(e,p);
    setT('ba', r.access_token);
    setBa(decodeJwt(r.access_token));
  };
  const loginPM = async (e,p) => {
    const r = await API.pm.login(e,p);
    setT('pm', r.access_token);
    setPm(decodeJwt(r.access_token));
  };
  const logoutBA = () => { clrT('ba'); setBa(null); };
  const logoutPM = () => { clrT('pm'); setPm(null); };

  return <AuthCtx.Provider value={{ baUser, pmUser, loginBA, loginPM, logoutBA, logoutPM }}>{children}</AuthCtx.Provider>;
}
const useAuth = () => useContext(AuthCtx);

// ─── DESIGN TOKENS ────────────────────────────────────────────────────────────
const css = `
  @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@300;400;500;600&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --bg0: #0c0e0f; --bg1: #111416; --bg2: #181c1e; --bg3: #1e2326;
    --border: #2a2f33; --border2: #333b40;
    --text0: #e8eaeb; --text1: #9ba3a8; --text2: #5c666b;
    --teal: #00c896; --teal-dim: #00c8961a; --teal-border: #00c89640;
    --amber: #f0a500; --amber-dim: #f0a5001a;
    --red: #e05050;  --red-dim: #e050501a;
    --blue: #4d9ef5; --blue-dim: #4d9ef51a;
    --purple: #a78bfa;
    --font-ui: 'IBM Plex Sans', sans-serif;
    --font-mono: 'IBM Plex Mono', monospace;
    --r: 6px;
    --transition: 140ms cubic-bezier(.4,0,.2,1);
  }

  body { background: var(--bg0); color: var(--text0); font-family: var(--font-ui); font-size: 14px; line-height: 1.5; }

  button {
    font-family: var(--font-ui); font-size: 13px; font-weight: 500;
    border: none; cursor: pointer; border-radius: var(--r);
    transition: all var(--transition); display: inline-flex; align-items: center; gap: 6px;
  }
  button:disabled { opacity: .4; cursor: not-allowed; }

  .btn-primary {
    background: var(--teal); color: #000; padding: 8px 16px;
  }
  .btn-primary:hover:not(:disabled) { background: #00e0a8; }

  .btn-ghost {
    background: transparent; color: var(--text1); padding: 6px 12px;
    border: 1px solid var(--border2);
  }
  .btn-ghost:hover:not(:disabled) { border-color: var(--teal); color: var(--teal); }

  .btn-danger {
    background: var(--red-dim); color: var(--red); padding: 6px 12px;
    border: 1px solid transparent;
  }
  .btn-danger:hover:not(:disabled) { border-color: var(--red); }

  .btn-sm { padding: 4px 10px; font-size: 12px; }

  input, textarea, select {
    font-family: var(--font-ui); font-size: 13px;
    background: var(--bg2); color: var(--text0);
    border: 1px solid var(--border2); border-radius: var(--r);
    padding: 8px 12px; width: 100%; outline: none;
    transition: border var(--transition);
  }
  input:focus, textarea:focus, select:focus { border-color: var(--teal); }
  textarea { resize: vertical; min-height: 72px; }
  select option { background: var(--bg2); }

  .form-row { display: grid; gap: 12px; }
  .form-row.cols2 { grid-template-columns: 1fr 1fr; }
  .form-row.cols3 { grid-template-columns: 1fr 1fr 1fr; }
  label { font-size: 11px; font-weight: 600; color: var(--text1); text-transform: uppercase; letter-spacing: .06em; display: block; margin-bottom: 4px; }

  /* Layout */
  .app { display: grid; grid-template-rows: 48px 1fr; height: 100vh; overflow: hidden; }
  .topbar {
    background: var(--bg1); border-bottom: 1px solid var(--border);
    display: flex; align-items: center; padding: 0 20px; gap: 16px;
    position: sticky; top: 0; z-index: 100;
  }
  .topbar-logo { font-family: var(--font-mono); font-size: 13px; font-weight: 500; color: var(--teal); letter-spacing: .04em; white-space: nowrap; }
  .topbar-sep  { width: 1px; height: 20px; background: var(--border); }
  .topbar-tabs { display: flex; gap: 2px; }
  .tab-btn {
    background: transparent; color: var(--text1); padding: 6px 14px;
    border-radius: 4px; font-size: 13px; font-weight: 500; border: none;
    transition: all var(--transition);
  }
  .tab-btn.active { background: var(--teal-dim); color: var(--teal); }
  .tab-btn:hover:not(.active) { color: var(--text0); }
  .topbar-right { margin-left: auto; display: flex; align-items: center; gap: 10px; }

  /* Notification bell */
  .notif-wrap { position: relative; }
  .notif-bell { position: relative; background: none; border: 1px solid var(--border2); border-radius: var(--r); padding: 6px 9px; cursor: pointer; font-size: 14px; color: var(--text0); }
  .notif-bell:hover { border-color: var(--teal); }
  .notif-count { position: absolute; top: -5px; right: -5px; background: var(--red); color: #fff; font-size: 10px; font-weight: 600; line-height: 1; padding: 2px 4px; border-radius: 8px; min-width: 14px; text-align: center; }
  .notif-dropdown { position: absolute; top: calc(100% + 6px); right: 0; width: 340px; max-height: 420px; overflow-y: auto; background: var(--bg1); border: 1px solid var(--border2); border-radius: var(--r); box-shadow: 0 8px 24px rgba(0,0,0,.3); z-index: 100; }
  .notif-header { display: flex; align-items: center; justify-content: space-between; padding: 10px 12px; border-bottom: 1px solid var(--border); font-size: 12px; font-weight: 600; color: var(--text0); }
  .notif-item { padding: 10px 12px; border-bottom: 1px solid var(--border); font-size: 12px; color: var(--text0); cursor: pointer; }
  .notif-item:last-child { border-bottom: none; }
  .notif-item.unread { background: var(--teal-dim); }
  .notif-item:hover { background: var(--bg2); }
  .notif-item-msg { line-height: 1.4; }
  .notif-item-meta { margin-top: 4px; font-size: 11px; color: var(--text2); }
  .notif-empty { padding: 20px 12px; text-align: center; font-size: 12px; color: var(--text2); }
  .user-pill {
    background: var(--bg3); border: 1px solid var(--border2);
    border-radius: 20px; padding: 4px 12px 4px 8px;
    font-size: 12px; color: var(--text1); display: flex; align-items: center; gap: 6px;
  }
  .user-pill .dot { width: 7px; height: 7px; border-radius: 50%; background: var(--teal); }

  .main-layout { display: grid; grid-template-columns: 200px 1fr; overflow: hidden; }
  .sidebar {
    background: var(--bg1); border-right: 1px solid var(--border);
    padding: 16px 0; overflow-y: auto;
  }
  .sidebar-section { padding: 0 12px; margin-bottom: 20px; }
  .sidebar-label { font-size: 10px; font-weight: 600; color: var(--text2); text-transform: uppercase; letter-spacing: .08em; padding: 0 8px; margin-bottom: 6px; }
  .sidebar-item {
    display: flex; align-items: center; gap: 8px;
    padding: 7px 8px; border-radius: 4px; cursor: pointer;
    color: var(--text1); font-size: 13px; font-weight: 400;
    transition: all var(--transition); border: none; background: none; width: 100%; text-align: left;
  }
  .sidebar-item.active { background: var(--teal-dim); color: var(--teal); font-weight: 500; }
  .sidebar-item:hover:not(.active) { background: var(--bg3); color: var(--text0); }
  .sidebar-icon { width: 16px; height: 16px; opacity: .7; flex-shrink: 0; }

  .content { overflow-y: auto; padding: 24px; }
  .page-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 20px; }
  .page-title { font-size: 18px; font-weight: 600; color: var(--text0); }
  .page-subtitle { font-size: 13px; color: var(--text1); margin-top: 2px; }

  /* Cards & Tables */
  .card {
    background: var(--bg1); border: 1px solid var(--border); border-radius: 8px;
    overflow: hidden; margin-bottom: 12px;
  }
  .card-header {
    padding: 12px 16px; border-bottom: 1px solid var(--border);
    display: flex; align-items: center; justify-content: space-between;
    background: var(--bg2);
  }
  .card-title { font-size: 13px; font-weight: 600; color: var(--text0); display: flex; align-items: center; gap: 8px; }
  .card-body { padding: 16px; }

  .table-wrap { overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th { padding: 8px 12px; text-align: left; font-size: 11px; font-weight: 600; color: var(--text2); text-transform: uppercase; letter-spacing: .06em; border-bottom: 1px solid var(--border); }
  td { padding: 10px 12px; border-bottom: 1px solid var(--border); color: var(--text0); vertical-align: top; }
  tr:last-child td { border-bottom: none; }
  tr:hover td { background: var(--bg2); }

  /* Badges */
  .badge {
    display: inline-flex; align-items: center; gap: 4px;
    font-size: 11px; font-weight: 500; padding: 2px 8px; border-radius: 3px; white-space: nowrap;
  }
  .badge-teal   { background: var(--teal-dim);  color: var(--teal);  }
  .badge-amber  { background: var(--amber-dim); color: var(--amber); }
  .badge-red    { background: var(--red-dim);   color: var(--red);   }
  .badge-blue   { background: var(--blue-dim);  color: var(--blue);  }
  .badge-gray   { background: var(--bg3);       color: var(--text1); }
  .badge-dot { width: 5px; height: 5px; border-radius: 50%; background: currentColor; }

  /* Mono IDs */
  .mono { font-family: var(--font-mono); font-size: 11px; color: var(--text1); }

  /* Modal */
  .overlay {
    position: fixed; inset: 0; background: rgba(0,0,0,.7); z-index: 200;
    display: flex; align-items: center; justify-content: center; padding: 24px;
  }
  .modal {
    background: var(--bg1); border: 1px solid var(--border2); border-radius: 10px;
    width: 100%; max-width: 560px; max-height: 90vh; overflow-y: auto;
  }
  .modal-header {
    padding: 16px 20px; border-bottom: 1px solid var(--border);
    display: flex; align-items: center; justify-content: space-between;
  }
  .modal-title { font-size: 15px; font-weight: 600; }
  .modal-body  { padding: 20px; display: flex; flex-direction: column; gap: 14px; }
  .modal-footer { padding: 14px 20px; border-top: 1px solid var(--border); display: flex; justify-content: flex-end; gap: 8px; }
  .modal-close { background: none; border: none; color: var(--text1); font-size: 20px; cursor: pointer; line-height: 1; padding: 0; }
  .modal-close:hover { color: var(--text0); }

  /* Login */
  .login-wrap { min-height: 100vh; display: flex; align-items: center; justify-content: center; background: var(--bg0); }
  .login-box {
    background: var(--bg1); border: 1px solid var(--border2); border-radius: 12px;
    padding: 40px; width: 380px;
  }
  .login-logo { font-family: var(--font-mono); font-size: 14px; color: var(--teal); margin-bottom: 4px; }
  .login-title { font-size: 22px; font-weight: 600; margin-bottom: 6px; }
  .login-sub   { font-size: 13px; color: var(--text1); margin-bottom: 28px; }
  .login-tabs  { display: flex; background: var(--bg2); border-radius: 6px; padding: 3px; margin-bottom: 24px; }
  .login-tab   { flex: 1; padding: 6px; text-align: center; border-radius: 4px; cursor: pointer; font-size: 13px; font-weight: 500; color: var(--text1); transition: all var(--transition); border: none; background: none; }
  .login-tab.active { background: var(--bg3); color: var(--text0); }
  .login-error { background: var(--red-dim); border: 1px solid var(--red); border-radius: var(--r); padding: 10px 14px; font-size: 13px; color: var(--red); margin-bottom: 14px; }

  /* Status indicator */
  .conn-dot { width: 7px; height: 7px; border-radius: 50%; display: inline-block; }
  .conn-dot.ok { background: var(--teal); }
  .conn-dot.off { background: var(--text2); }

  /* Stat row */
  .stat-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px,1fr)); gap: 12px; margin-bottom: 20px; }
  .stat-card { background: var(--bg2); border: 1px solid var(--border); border-radius: 8px; padding: 14px 16px; }
  .stat-val  { font-size: 24px; font-weight: 600; font-family: var(--font-mono); }
  .stat-lab  { font-size: 11px; color: var(--text1); margin-top: 2px; }

  /* Tracability tree */
  .tree-node { padding: 8px 12px; border-left: 2px solid var(--border2); margin-left: 16px; margin-bottom: 4px; }
  .tree-root { border-left: 2px solid var(--teal); margin-left: 0; }

  /* Alert */
  .alert { border-radius: 6px; padding: 10px 14px; font-size: 13px; margin-bottom: 12px; }
  .alert-info   { background: var(--blue-dim);  border: 1px solid var(--blue);  color: var(--blue); }
  .alert-warn   { background: var(--amber-dim); border: 1px solid var(--amber); color: var(--amber); }
  .alert-error  { background: var(--red-dim);   border: 1px solid var(--red);   color: var(--red); }

  /* Empty state */
  .empty { text-align: center; padding: 48px 24px; color: var(--text2); }
  .empty-icon { font-size: 32px; margin-bottom: 10px; }
  .empty-text { font-size: 14px; }

  /* Scrollbar */
  ::-webkit-scrollbar { width: 6px; height: 6px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: var(--border2); border-radius: 3px; }

  /* Spinner */
  @keyframes spin { to { transform: rotate(360deg); } }
  .spinner { width: 20px; height: 20px; border: 2px solid var(--border2); border-top-color: var(--teal); border-radius: 50%; animation: spin .7s linear infinite; margin: 40px auto; display: block; }

  /* Workflow pill track */
  .workflow-track { display: flex; align-items: center; gap: 4px; }
  .wf-step { font-size: 11px; padding: 3px 8px; border-radius: 3px; background: var(--bg3); color: var(--text1); }
  .wf-step.active { background: var(--teal-dim); color: var(--teal); font-weight: 600; }
  .wf-arrow { color: var(--text2); font-size: 10px; }

  /* Dashboard */
  .dash-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: start; }
  @media (max-width: 900px) { .dash-grid { grid-template-columns: 1fr; } }
  .breakdown-row { display: flex; flex-wrap: wrap; gap: 6px; padding: 12px 16px; }
  .activity-item { display: flex; flex-direction: column; gap: 2px; padding: 10px 16px; border-bottom: 1px solid var(--border); }
  .activity-item:last-child { border-bottom: none; }
  .activity-desc { font-size: 13px; color: var(--text0); }
  .activity-meta { font-size: 11px; color: var(--text2); display: flex; gap: 8px; }
  .alert-item { border-radius: 6px; padding: 10px 14px; font-size: 13px; margin: 8px 16px; }
`;

// ─── HELPERS ──────────────────────────────────────────────────────────────────
const statusBadge = (s) => {
  const map = {
    'Draft':             ['badge-gray',  'Draft'],
    'Clarification':     ['badge-amber', 'Clarification'],
    'BA Validated':      ['badge-blue',  'BA Validated'],
    'Mentor Validated':  ['badge-blue',  'Mentor Validated'],
    'Approved':          ['badge-teal',  'Approved'],
    'To Do':             ['badge-gray',  'To Do'],
    'In Progress':       ['badge-amber', 'In Progress'],
    'Review':            ['badge-blue',  'Review'],
    'Done':              ['badge-teal',  'Done'],
    'High':              ['badge-red',   'High'],
    'Medium':            ['badge-amber', 'Medium'],
    'Low':               ['badge-gray',  'Low'],
  };
  const [cls, label] = map[s] || ['badge-gray', s];
  return <span className={`badge ${cls}`}><span className="badge-dot"/>{label}</span>;
};

const uid8 = () => Math.random().toString(36).slice(2,10).toUpperCase();
const fmt  = (d) => d ? new Date(d).toLocaleDateString('en-NZ',{day:'2-digit',month:'short',year:'numeric'}) : '—';
const fmtDateTime = (d) => d ? new Date(d).toLocaleString('en-NZ',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}) : '—';
const alertCls = (sev) => sev==='High' ? 'alert-error' : sev==='Medium' ? 'alert-warn' : 'alert-info';

// ─── SMALL COMPONENTS ─────────────────────────────────────────────────────────
const Spinner = () => <div className="spinner"/>;

const Empty = ({ icon='📭', text='No data yet' }) => (
  <div className="empty"><div className="empty-icon">{icon}</div><div className="empty-text">{text}</div></div>
);

function Modal({ title, onClose, onSubmit, loading, children, wide }) {
  return (
    <div className="overlay" onClick={e => e.target===e.currentTarget && onClose()}>
      <div className="modal" style={wide ? { maxWidth:720 } : {}}>
        <div className="modal-header">
          <span className="modal-title">{title}</span>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">{children}</div>
        {onSubmit && (
          <div className="modal-footer">
            <button className="btn-ghost" onClick={onClose} disabled={loading}>Cancel</button>
            <button className="btn-primary" onClick={onSubmit} disabled={loading}>
              {loading ? 'Saving…' : 'Save'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

const WorkflowTrack = ({ status }) => {
  const steps = ['To Do','In Progress','Review','Done'];
  const idx = steps.indexOf(status);
  return (
    <div className="workflow-track">
      {steps.map((s,i) => <span key={s}>
        <span className={`wf-step ${i===idx?'active':''}`}>{s}</span>
        {i<steps.length-1 && <span className="wf-arrow">→</span>}
      </span>)}
    </div>
  );
};

// ─── LOGIN PAGE ───────────────────────────────────────────────────────────────
function LoginPage({ onSuccess }) {
  const { loginBA, loginPM } = useAuth();
  const [tab,  setTab]  = useState('ba');
  const [email,setEmail]= useState('');
  const [pass, setPass] = useState('');
  const [err,  setErr]  = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!email || !pass) { setErr('Email and password required'); return; }
    setBusy(true); setErr('');
    try {
      if (tab === 'ba') await loginBA(email, pass);
      else              await loginPM(email, pass);
      onSuccess(tab);
    } catch(e) { setErr(e.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="login-wrap">
      <div className="login-box">
        <div className="login-logo">TRUST PLATFORM</div>
        <div className="login-title">Sign in</div>
        <div className="login-sub">Portfolio 4 &amp; Portfolio 6 Frontend</div>

        <div className="login-tabs">
          <button className={`login-tab ${tab==='ba'?'active':''}`} onClick={()=>setTab('ba')}>Business Analysis (P4)</button>
          <button className={`login-tab ${tab==='pm'?'active':''}`} onClick={()=>setTab('pm')}>Project Mgmt (P6)</button>
        </div>

        {err && <div className="login-error">{err}</div>}
        <div className="form-row" style={{marginBottom:12}}>
          <div><label>Email</label><input type="email" value={email} onChange={e=>setEmail(e.target.value)} onKeyDown={e=>e.key==='Enter'&&submit()} placeholder="user@example.com"/></div>
          <div><label>Password</label><input type="password" value={pass} onChange={e=>setPass(e.target.value)} onKeyDown={e=>e.key==='Enter'&&submit()} placeholder="••••••••"/></div>
        </div>
        <button className="btn-primary" style={{width:'100%',justifyContent:'center',height:40}} onClick={submit} disabled={busy}>
          {busy ? 'Signing in…' : `Sign in to ${tab==='ba'?'BA System':'PM System'}`}
        </button>
      </div>
    </div>
  );
}

// ─── BA: REQUIREMENTS ─────────────────────────────────────────────────────────
// ─── ATTACHMENTS ─────────────────────────────────────────────────────────────
function AttachmentsModal({ module, entityId, onClose }) {
  const api = API[module].attachments;
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const r = await api.list(entityId);
      setItems(r?.data ?? r ?? []);
    } catch(e) { setError(e.message); }
    finally { setLoading(false); }
  }, [entityId]);

  useEffect(() => { load(); }, [load]);

  const onUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true); setError('');
    try { await api.upload(entityId, file); await load(); }
    catch(err) { setError(err.message); }
    finally { setBusy(false); e.target.value = ''; }
  };

  const onDelete = async (id) => {
    if (!confirm('Delete this attachment?')) return;
    try { await api.delete(id); await load(); } catch(e) { setError(e.message); }
  };

  const onDownload = async (a) => {
    try { await api.download(a.attachment_id, a.filename); } catch(e) { setError(e.message); }
  };

  return (
    <Modal title={`Attachments — ${entityId}`} onClose={onClose}>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="form-row">
        <div>
          <label>Upload a file</label>
          <input type="file" onChange={onUpload} disabled={busy}/>
        </div>
      </div>
      {loading ? <Spinner/> : items.length === 0 ? <Empty icon="📎" text="No attachments yet"/> :
        <div className="table-wrap"><table>
          <thead><tr><th>File</th><th>Uploaded By</th><th>Uploaded At</th><th>Actions</th></tr></thead>
          <tbody>{items.map(a => (
            <tr key={a.attachment_id}>
              <td>{a.filename}</td>
              <td>{a.uploaded_by}</td>
              <td>{fmtDateTime(a.uploaded_at)}</td>
              <td style={{whiteSpace:'nowrap'}}>
                <button className="btn-ghost btn-sm" onClick={()=>onDownload(a)}>Download</button>
                <button className="btn-danger btn-sm" style={{marginLeft:4}} onClick={()=>onDelete(a.attachment_id)}>Del</button>
              </td>
            </tr>
          ))}</tbody>
        </table></div>}
    </Modal>
  );
}

function BARequirements() {
  const { data, loading, error, refetch } = useData(() => API.ba.requirements.list());
  const [modal, setModal] = useState(null); // null | 'create' | {req}
  const [form,  setForm]  = useState({});
  const [busy,  setBusy]  = useState(false);
  const [err,   setErr]   = useState('');
  const [filesFor, setFilesFor] = useState(null); // requirement_id | null

  const openCreate = () => { setForm({ priority:'Medium', owner:'' }); setModal('create'); setErr(''); };
  const openEdit   = (r)  => { setForm({ title:r.title,description:r.description,business_objective:r.business_objective||'',actors:r.actors||'',preconditions:r.preconditions||'',postconditions:r.postconditions||'',priority:r.priority,owner:r.owner,status:r.status }); setModal(r); setErr(''); };

  const save = async () => {
    if (!form.title || !form.description || !form.priority || !form.owner) { setErr('Title, description, priority and owner are required'); return; }
    setBusy(true); setErr('');
    try {
      if (modal === 'create') await API.ba.requirements.create(form);
      else                    await API.ba.requirements.update(modal.requirement_id, form);
      setModal(null); refetch();
    } catch(e) { setErr(e.message); }
    finally { setBusy(false); }
  };

  const del = async (id) => {
    if (!confirm('Delete this requirement?')) return;
    try { await API.ba.requirements.delete(id); refetch(); } catch(e) { alert(e.message); }
  };

  const rows = data?.data ?? data ?? [];

  return (
    <div>
      <div className="page-header">
        <div><div className="page-title">Requirements</div><div className="page-subtitle">Portfolio 4 · BA Requirement Repository</div></div>
        <button className="btn-primary" onClick={openCreate}>+ New Requirement</button>
      </div>

      <div className="stat-grid">
        <div className="stat-card"><div className="stat-val">{rows.length}</div><div className="stat-lab">Total</div></div>
        <div className="stat-card"><div className="stat-val" style={{color:'var(--teal)'}}>{rows.filter(r=>r.status==='Approved').length}</div><div className="stat-lab">Approved</div></div>
        <div className="stat-card"><div className="stat-val" style={{color:'var(--amber)'}}>{rows.filter(r=>r.status==='Draft').length}</div><div className="stat-lab">Draft</div></div>
        <div className="stat-card"><div className="stat-val" style={{color:'var(--red)'}}>{rows.filter(r=>r.is_locked).length}</div><div className="stat-lab">Locked</div></div>
      </div>

      <div className="card">
        <div className="card-header"><span className="card-title">All Requirements</span></div>
        {loading ? <Spinner/> : error ? <div className="alert alert-error" style={{margin:16}}>{error}</div> :
          rows.length === 0 ? <Empty icon="📋" text="No requirements yet — create one to get started"/> :
          <div className="table-wrap"><table>
            <thead><tr><th>ID</th><th>Title</th><th>Priority</th><th>Status</th><th>Owner</th><th>Version</th><th>Actions</th></tr></thead>
            <tbody>{rows.map(r => (
              <tr key={r.requirement_id}>
                <td><span className="mono">{r.requirement_id}</span></td>
                <td style={{maxWidth:260,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{r.title}</td>
                <td>{statusBadge(r.priority)}</td>
                <td>{statusBadge(r.status)}{r.is_locked && <span className="badge badge-red" style={{marginLeft:4}}>🔒</span>}</td>
                <td>{r.owner}</td>
                <td><span className="mono">{r.version}</span></td>
                <td style={{whiteSpace:'nowrap'}}>
                  <button className="btn-ghost btn-sm" onClick={()=>openEdit(r)} disabled={r.is_locked}>Edit</button>
                  <button className="btn-ghost btn-sm" style={{marginLeft:4}} onClick={()=>setFilesFor(r.requirement_id)}>Files</button>
                  <button className="btn-danger btn-sm" style={{marginLeft:4}} onClick={()=>del(r.requirement_id)} disabled={r.is_locked}>Del</button>
                </td>
              </tr>
            ))}</tbody>
          </table></div>}
      </div>

      {modal && <Modal title={modal==='create'?'New Requirement':`Edit: ${modal.requirement_id}`} onClose={()=>setModal(null)} onSubmit={save} loading={busy}>
        {err && <div className="alert alert-error">{err}</div>}
        <div className="form-row"><div><label>Title *</label><input value={form.title||''} onChange={e=>setForm(f=>({...f,title:e.target.value}))} placeholder="Requirement title"/></div></div>
        <div className="form-row"><div><label>Description *</label><textarea value={form.description||''} onChange={e=>setForm(f=>({...f,description:e.target.value}))} placeholder="Business-perspective description only (no API/DB details)"/></div></div>
        <div className="form-row cols2">
          <div><label>Priority *</label>
            <select value={form.priority||'Medium'} onChange={e=>setForm(f=>({...f,priority:e.target.value}))}>
              <option>High</option><option>Medium</option><option>Low</option>
            </select>
          </div>
          <div><label>Owner *</label><input value={form.owner||''} onChange={e=>setForm(f=>({...f,owner:e.target.value}))} placeholder="Owner name"/></div>
        </div>
        {modal !== 'create' && <div className="form-row cols2">
          <div><label>Status</label>
            <select value={form.status||'Draft'} onChange={e=>setForm(f=>({...f,status:e.target.value}))}>
              {['Draft','Clarification','BA Validated','Mentor Validated','Approved'].map(s=><option key={s}>{s}</option>)}
            </select>
          </div>
        </div>}
        <div className="form-row cols2">
          <div><label>Actors</label><input value={form.actors||''} onChange={e=>setForm(f=>({...f,actors:e.target.value}))} placeholder="Actor names"/></div>
          <div><label>Business Objective</label><input value={form.business_objective||''} onChange={e=>setForm(f=>({...f,business_objective:e.target.value}))}/></div>
        </div>
        <div className="form-row cols2">
          <div><label>Preconditions</label><textarea value={form.preconditions||''} onChange={e=>setForm(f=>({...f,preconditions:e.target.value}))} style={{minHeight:56}}/></div>
          <div><label>Postconditions</label><textarea value={form.postconditions||''} onChange={e=>setForm(f=>({...f,postconditions:e.target.value}))} style={{minHeight:56}}/></div>
        </div>
      </Modal>}

      {filesFor && <AttachmentsModal module="ba" entityId={filesFor} onClose={()=>setFilesFor(null)}/>}
    </div>
  );
}

// ─── BA: USE CASES ────────────────────────────────────────────────────────────
function BAUseCases() {
  const { data:reqs } = useData(() => API.ba.requirements.list());
  const { data, loading, error, refetch } = useData(() => API.ba.useCases.list());
  const [modal, setModal] = useState(false);
  const [form,  setForm]  = useState({});
  const [busy,  setBusy]  = useState(false);
  const [err,   setErr]   = useState('');

  const reqList = (reqs?.data ?? reqs ?? []).filter(r => r.status === 'Approved' || r.status === 'BA Validated');
  const rows    = data?.data ?? data ?? [];

  const save = async () => {
    if (!form.requirement_id || !form.title || !form.actors || !form.main_flow) { setErr('Requirement, title, actors and main flow are required'); return; }
    setBusy(true); setErr('');
    try { await API.ba.useCases.create(form); setModal(false); refetch(); }
    catch(e) { setErr(e.message); } finally { setBusy(false); }
  };

  const del = async (id) => {
    if (!confirm('Delete this use case?')) return;
    try { await API.ba.useCases.delete(id); refetch(); } catch(e) { alert(e.message); }
  };

  return (
    <div>
      <div className="page-header">
        <div><div className="page-title">Use Cases</div><div className="page-subtitle">Portfolio 4 · UC Library</div></div>
        <button className="btn-primary" onClick={()=>{setForm({});setModal(true);setErr('');}}>+ New Use Case</button>
      </div>
      <div className="card">
        <div className="card-header"><span className="card-title">All Use Cases</span></div>
        {loading ? <Spinner/> : error ? <div className="alert alert-error" style={{margin:16}}>{error}</div> :
          rows.length===0 ? <Empty icon="🗂️" text="No use cases yet"/> :
          <div className="table-wrap"><table>
            <thead><tr><th>ID</th><th>Requirement</th><th>Title</th><th>Actors</th><th>Actions</th></tr></thead>
            <tbody>{rows.map(u=>(
              <tr key={u.use_case_id}>
                <td><span className="mono">{u.use_case_id}</span></td>
                <td><span className="mono">{u.requirement_id}</span></td>
                <td>{u.title}</td>
                <td style={{maxWidth:200,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{u.actors}</td>
                <td><button className="btn-danger btn-sm" onClick={()=>del(u.use_case_id)}>Del</button></td>
              </tr>
            ))}</tbody>
          </table></div>}
      </div>

      {modal && <Modal title="New Use Case" onClose={()=>setModal(false)} onSubmit={save} loading={busy}>
        {err && <div className="alert alert-error">{err}</div>}
        <div className="form-row">
          <div><label>Requirement * (Approved/BA Validated only)</label>
            <select value={form.requirement_id||''} onChange={e=>setForm(f=>({...f,requirement_id:e.target.value}))}>
              <option value="">Select requirement…</option>
              {reqList.map(r=><option key={r.requirement_id} value={r.requirement_id}>{r.requirement_id} — {r.title}</option>)}
            </select>
          </div>
        </div>
        <div className="form-row"><div><label>Title *</label><input value={form.title||''} onChange={e=>setForm(f=>({...f,title:e.target.value}))}/></div></div>
        <div className="form-row"><div><label>Actors *</label><input value={form.actors||''} onChange={e=>setForm(f=>({...f,actors:e.target.value}))} placeholder="e.g. BA Intern, Mentor"/></div></div>
        <div className="form-row"><div><label>Trigger</label><input value={form.trigger||''} onChange={e=>setForm(f=>({...f,trigger:e.target.value}))}/></div></div>
        <div className="form-row"><div><label>Main Flow *</label><textarea value={form.main_flow||''} onChange={e=>setForm(f=>({...f,main_flow:e.target.value}))} placeholder="Step-by-step main flow"/></div></div>
        <div className="form-row cols2">
          <div><label>Alternate Flows</label><textarea value={form.alternate_flows||''} onChange={e=>setForm(f=>({...f,alternate_flows:e.target.value}))} style={{minHeight:56}}/></div>
          <div><label>Postconditions</label><textarea value={form.postconditions||''} onChange={e=>setForm(f=>({...f,postconditions:e.target.value}))} style={{minHeight:56}}/></div>
        </div>
      </Modal>}
    </div>
  );
}

// ─── BA: ACCEPTANCE CRITERIA ──────────────────────────────────────────────────
function BAAC() {
  const { data:reqs } = useData(() => API.ba.requirements.list());
  const { data, loading, error, refetch } = useData(() => API.ba.ac.list());
  const [modal, setModal] = useState(false);
  const [form,  setForm]  = useState({});
  const [busy,  setBusy]  = useState(false);
  const [err,   setErr]   = useState('');

  const reqList = reqs?.data ?? reqs ?? [];
  const rows    = data?.data ?? data ?? [];

  const save = async () => {
    if (!form.requirement_id||!form.ac_reference||!form.given_condition||!form.when_action||!form.then_result) { setErr('All GWT fields required'); return; }
    setBusy(true); setErr('');
    try { await API.ba.ac.create(form); setModal(false); refetch(); }
    catch(e) { setErr(e.message); } finally { setBusy(false); }
  };

  return (
    <div>
      <div className="page-header">
        <div><div className="page-title">Acceptance Criteria</div><div className="page-subtitle">Portfolio 4 · Given / When / Then</div></div>
        <button className="btn-primary" onClick={()=>{setForm({});setModal(true);setErr('');}}>+ New AC</button>
      </div>
      <div className="card">
        <div className="card-header"><span className="card-title">All Acceptance Criteria</span></div>
        {loading ? <Spinner/> : error ? <div className="alert alert-error" style={{margin:16}}>{error}</div> :
          rows.length===0 ? <Empty icon="✅" text="No ACs yet — create one"/> :
          <div className="table-wrap"><table>
            <thead><tr><th>AC ID</th><th>Requirement</th><th>Reference</th><th>Given</th><th>When</th><th>Then</th><th></th></tr></thead>
            <tbody>{rows.map(a=>(
              <tr key={a.ac_id}>
                <td><span className="mono">{a.ac_id}</span></td>
                <td><span className="mono">{a.requirement_id}</span></td>
                <td><b>{a.ac_reference}</b></td>
                <td style={{maxWidth:160,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',color:'var(--text1)'}}>{a.given_condition}</td>
                <td style={{maxWidth:160,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',color:'var(--text1)'}}>{a.when_action}</td>
                <td style={{maxWidth:160,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',color:'var(--teal)'}}>{a.then_result}</td>
                <td><button className="btn-danger btn-sm" onClick={()=>{if(confirm('Delete?'))API.ba.ac.delete(a.ac_id).then(refetch).catch(e=>alert(e.message))}}>Del</button></td>
              </tr>
            ))}</tbody>
          </table></div>}
      </div>

      {modal && <Modal title="New Acceptance Criterion" onClose={()=>setModal(false)} onSubmit={save} loading={busy} wide>
        {err && <div className="alert alert-error">{err}</div>}
        <div className="form-row cols2">
          <div><label>Requirement *</label>
            <select value={form.requirement_id||''} onChange={e=>setForm(f=>({...f,requirement_id:e.target.value}))}>
              <option value="">Select…</option>
              {reqList.map(r=><option key={r.requirement_id} value={r.requirement_id}>{r.requirement_id} — {r.title}</option>)}
            </select>
          </div>
          <div><label>AC Reference * (e.g. AC-001)</label><input value={form.ac_reference||''} onChange={e=>setForm(f=>({...f,ac_reference:e.target.value}))}/></div>
        </div>
        <div className="form-row">
          <div><label>Given (context / precondition) *</label><textarea value={form.given_condition||''} onChange={e=>setForm(f=>({...f,given_condition:e.target.value}))} placeholder="Given [context]"/></div>
          <div><label>When (action / event) *</label><textarea value={form.when_action||''} onChange={e=>setForm(f=>({...f,when_action:e.target.value}))} placeholder="When [action]"/></div>
          <div><label>Then (expected result) *</label><textarea value={form.then_result||''} onChange={e=>setForm(f=>({...f,then_result:e.target.value}))} placeholder="Then [result]"/></div>
        </div>
      </Modal>}
    </div>
  );
}

// ─── BA: DEPENDENCIES (CPDR) ──────────────────────────────────────────────────
function BADependencies() {
  const { data:reqs } = useData(() => API.ba.requirements.list());
  const { data, loading, error, refetch } = useData(() => API.ba.dependencies.list());
  const [modal, setModal] = useState(null);
  const [form,  setForm]  = useState({});
  const [busy,  setBusy]  = useState(false);
  const [err,   setErr]   = useState('');

  const reqList = reqs?.data ?? reqs ?? [];
  const rows    = data?.data ?? data ?? [];

  const save = async () => {
    setBusy(true); setErr('');
    try {
      if (modal==='create') await API.ba.dependencies.create(form);
      else                  await API.ba.dependencies.update(modal.dependency_id, form);
      setModal(null); refetch();
    } catch(e) { setErr(e.message); } finally { setBusy(false); }
  };

  return (
    <div>
      <div className="page-header">
        <div><div className="page-title">Dependency Register</div><div className="page-subtitle">Portfolio 4 · CPDR v1.1</div></div>
        <button className="btn-primary" onClick={()=>{setForm({dep_type:'Blocking',status:'Active'});setModal('create');setErr('');}}>+ New Dependency</button>
      </div>
      <div className="card">
        <div className="card-header"><span className="card-title">{rows.length} dependencies</span></div>
        {loading ? <Spinner/> : error ? <div className="alert alert-error" style={{margin:16}}>{error}</div> :
          rows.length===0 ? <Empty icon="🔗" text="No dependencies yet"/> :
          <div className="table-wrap"><table>
            <thead><tr><th>Requirement</th><th>Source</th><th>Target</th><th>Type</th><th>Status</th><th>Risk</th><th></th></tr></thead>
            <tbody>{rows.map(d=>(
              <tr key={d.dependency_id}>
                <td><span className="mono">{d.requirement_id}</span></td>
                <td>{d.source_portfolio}</td>
                <td>{d.target_portfolio}</td>
                <td>{statusBadge(d.dep_type||'Blocking')}</td>
                <td>{statusBadge(d.status)}</td>
                <td style={{maxWidth:160,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',color:'var(--text1)'}}>{d.risk_notes||'—'}</td>
                <td><button className="btn-ghost btn-sm" onClick={()=>{setForm(d);setModal(d);setErr('');}}>Edit</button></td>
              </tr>
            ))}</tbody>
          </table></div>}
      </div>

      {modal && <Modal title={modal==='create'?'New Dependency':'Edit Dependency'} onClose={()=>setModal(null)} onSubmit={save} loading={busy}>
        {err && <div className="alert alert-error">{err}</div>}
        <div><label>Requirement</label>
          <select value={form.requirement_id||''} onChange={e=>setForm(f=>({...f,requirement_id:e.target.value}))}>
            <option value="">Select…</option>
            {reqList.map(r=><option key={r.requirement_id} value={r.requirement_id}>{r.requirement_id} — {r.title}</option>)}
          </select>
        </div>
        <div className="form-row cols2">
          <div><label>Source Portfolio</label><input value={form.source_portfolio||''} onChange={e=>setForm(f=>({...f,source_portfolio:e.target.value}))} placeholder="P3"/></div>
          <div><label>Target Portfolio</label><input value={form.target_portfolio||''} onChange={e=>setForm(f=>({...f,target_portfolio:e.target.value}))} placeholder="P5"/></div>
        </div>
        <div className="form-row cols2">
          <div><label>Type</label>
            <select value={form.dep_type||'Blocking'} onChange={e=>setForm(f=>({...f,dep_type:e.target.value}))}>
              <option>Blocking</option><option>Parallel</option><option>External</option>
            </select>
          </div>
          <div><label>Status</label>
            <select value={form.status||'Active'} onChange={e=>setForm(f=>({...f,status:e.target.value}))}>
              <option>Active</option><option>Resolved</option><option>Blocked</option>
            </select>
          </div>
        </div>
        <div><label>Risk Notes</label><textarea value={form.risk_notes||''} onChange={e=>setForm(f=>({...f,risk_notes:e.target.value}))} style={{minHeight:56}}/></div>
        <div><label>Mitigation</label><textarea value={form.mitigation||''} onChange={e=>setForm(f=>({...f,mitigation:e.target.value}))} style={{minHeight:56}}/></div>
      </Modal>}
    </div>
  );
}

// ─── BA: TRACEABILITY ─────────────────────────────────────────────────────────
function BATraceability() {
  const { data:reqs } = useData(() => API.ba.requirements.list());
  const [selId,  setSelId] = useState('');
  const [chain,  setChain] = useState(null);
  const [loading,setLoad]  = useState(false);
  const [error,  setError] = useState('');

  const reqList = reqs?.data ?? reqs ?? [];

  const load = async () => {
    if (!selId) return;
    setLoad(true); setError('');
    try {
      const r = await API.ba.traceability.chain(selId);
      setChain(r?.data ?? r);
    } catch(e) { setError(e.message); }
    finally { setLoad(false); }
  };

  return (
    <div>
      <div className="page-header">
        <div><div className="page-title">Traceability Chain</div><div className="page-subtitle">Portfolio 4 · Requirement → UC → AC → Dependencies</div></div>
      </div>
      <div className="card" style={{marginBottom:16}}>
        <div className="card-body" style={{display:'flex',gap:12,alignItems:'flex-end'}}>
          <div style={{flex:1}}><label>Select Requirement</label>
            <select value={selId} onChange={e=>setSelId(e.target.value)}>
              <option value="">Choose a requirement…</option>
              {reqList.map(r=><option key={r.requirement_id} value={r.requirement_id}>{r.requirement_id} — {r.title}</option>)}
            </select>
          </div>
          <button className="btn-primary" onClick={load} disabled={!selId||loading}>
            {loading?'Loading…':'Load Chain'}
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {chain && <div className="card">
        <div className="card-header"><span className="card-title">Traceability: {chain.requirement_id}</span></div>
        <div className="card-body">
          <div className="tree-node tree-root" style={{borderLeftColor:'var(--teal)',marginLeft:0}}>
            <b style={{color:'var(--teal)'}}>📋 {chain.requirement_id}</b>
            <div style={{color:'var(--text1)',fontSize:12,marginTop:2}}>{chain.use_cases?.length||0} use cases · {chain.acceptance_criteria?.length||0} ACs · {chain.dependencies?.length||0} deps · {chain.risks?.length||0} risks · {chain.jira_tasks?.length||0} Jira tasks</div>
          </div>

          {chain.use_cases?.length>0 && <>
            <div style={{fontSize:11,color:'var(--text2)',margin:'10px 0 4px',textTransform:'uppercase',letterSpacing:'.06em'}}>Use Cases</div>
            {chain.use_cases.map(u=><div key={u.use_case_id} className="tree-node">
              <span className="badge badge-blue" style={{marginRight:8}}>UC</span>
              <span className="mono">{u.use_case_id}</span> · {u.title}
            </div>)}
          </>}

          {chain.acceptance_criteria?.length>0 && <>
            <div style={{fontSize:11,color:'var(--text2)',margin:'10px 0 4px',textTransform:'uppercase',letterSpacing:'.06em'}}>Acceptance Criteria</div>
            {chain.acceptance_criteria.map(a=><div key={a.ac_id} className="tree-node">
              <span className="badge badge-teal" style={{marginRight:8}}>AC</span>
              <b>{a.ac_reference}</b> — Given: {a.given_condition?.slice(0,60)}…
            </div>)}
          </>}

          {chain.dependencies?.length>0 && <>
            <div style={{fontSize:11,color:'var(--text2)',margin:'10px 0 4px',textTransform:'uppercase',letterSpacing:'.06em'}}>Dependencies</div>
            {chain.dependencies.map(d=><div key={d.dependency_id} className="tree-node">
              {statusBadge(d.dep_type||'Blocking')} <span style={{marginLeft:8}}>{d.source_portfolio} → {d.target_portfolio}</span>
            </div>)}
          </>}

          {chain.jira_tasks?.length>0 && <>
            <div style={{fontSize:11,color:'var(--text2)',margin:'10px 0 4px',textTransform:'uppercase',letterSpacing:'.06em'}}>Jira Tasks</div>
            {chain.jira_tasks.map(j=><div key={j.jira_task_id} className="tree-node">
              <span className="mono">{j.jira_task_id}</span> · {j.title}
            </div>)}
          </>}
        </div>
      </div>}
    </div>
  );
}

// ─── PM: EPICS ────────────────────────────────────────────────────────────────
function PMEpics() {
  const { data, loading, error, refetch } = useData(() => API.pm.epics.list());
  const [modal, setModal] = useState(false);
  const [form,  setForm]  = useState({});
  const [busy,  setBusy]  = useState(false);
  const [err,   setErr]   = useState('');

  const rows = Array.isArray(data) ? data : [];

  const save = async () => {
    if (!form.title||!form.portfolio) { setErr('Title and portfolio required'); return; }
    setBusy(true); setErr('');
    try {
      await API.pm.epics.create({ epic_id:`EPIC-${uid8()}`, ...form });
      setModal(false); refetch();
    } catch(e) { setErr(e.message); } finally { setBusy(false); }
  };

  const del = async (id) => {
    if (!confirm('Delete epic?')) return;
    try { await API.pm.epics.delete(id); refetch(); } catch(e) { alert(e.message); }
  };

  return (
    <div>
      <div className="page-header">
        <div><div className="page-title">Epics</div><div className="page-subtitle">Portfolio 6 · Project Management</div></div>
        <button className="btn-primary" onClick={()=>{setForm({portfolio:'P4'});setModal(true);setErr('');}}>+ New Epic</button>
      </div>
      <div className="card">
        {loading ? <Spinner/> : error ? <div className="alert alert-error" style={{margin:16}}>{error}</div> :
          rows.length===0 ? <Empty icon="⚡" text="No epics yet"/> :
          <div className="table-wrap"><table>
            <thead><tr><th>Epic ID</th><th>Requirement</th><th>Title</th><th>Portfolio</th><th>Created</th><th></th></tr></thead>
            <tbody>{rows.map(e=>(
              <tr key={e.epic_id}>
                <td><span className="mono">{e.epic_id}</span></td>
                <td><span className="mono">{e.requirement_id||'—'}</span></td>
                <td>{e.title}</td>
                <td><span className="badge badge-blue">{e.portfolio}</span></td>
                <td style={{color:'var(--text1)'}}>{fmt(e.created_at)}</td>
                <td><button className="btn-danger btn-sm" onClick={()=>del(e.epic_id)}>Del</button></td>
              </tr>
            ))}</tbody>
          </table></div>}
      </div>

      {modal && <Modal title="New Epic" onClose={()=>setModal(false)} onSubmit={save} loading={busy}>
        {err && <div className="alert alert-error">{err}</div>}
        <div><label>Title *</label><input value={form.title||''} onChange={e=>setForm(f=>({...f,title:e.target.value}))}/></div>
        <div><label>Requirement ID (from P4)</label><input value={form.requirement_id||''} onChange={e=>setForm(f=>({...f,requirement_id:e.target.value}))} placeholder="REQ-P4-XXXX"/></div>
        <div><label>Description</label><textarea value={form.description||''} onChange={e=>setForm(f=>({...f,description:e.target.value}))}/></div>
        <div><label>Portfolio *</label>
          <select value={form.portfolio||'P4'} onChange={e=>setForm(f=>({...f,portfolio:e.target.value}))}>
            {['P1','P2','P3','P4','P5','P6'].map(p=><option key={p}>{p}</option>)}
          </select>
        </div>
      </Modal>}
    </div>
  );
}

// ─── PM: TASKS ────────────────────────────────────────────────────────────────
function PMTasks() {
  const { data:epics } = useData(() => API.pm.epics.list());
  const { data, loading, error, refetch } = useData(() => API.pm.tasks.list());
  const [modal, setModal] = useState(null);
  const [form,  setForm]  = useState({});
  const [busy,  setBusy]  = useState(false);
  const [err,   setErr]   = useState('');
  const [filesFor, setFilesFor] = useState(null); // task_id | null

  const epicList = Array.isArray(epics) ? epics : [];
  const rows     = Array.isArray(data)  ? data  : [];

  const save = async () => {
    if (!form.title||!form.epic_id||!form.requirement_id||!form.priority||!form.due_date||!form.portfolio) { setErr('Required fields missing'); return; }
    setBusy(true); setErr('');
    try {
      await API.pm.tasks.create({ task_id:`TASK-${uid8()}`, status:'To Do', ...form });
      setModal(null); refetch();
    } catch(e) { setErr(e.message); } finally { setBusy(false); }
  };

  const wfAction = async (id, action) => {
    try { await API.pm.tasks[action](id); refetch(); }
    catch(e) { alert(e.message); }
  };

  const nextAction = (status) => {
    if (status==='To Do')       return ['start',   'Start'];
    if (status==='In Progress') return ['submit',  'Submit for Review'];
    if (status==='Review')      return ['approve', 'Approve'];
    return null;
  };

  const stats = {
    total: rows.length,
    todo: rows.filter(r=>r.status==='To Do').length,
    inProgress: rows.filter(r=>r.status==='In Progress').length,
    review: rows.filter(r=>r.status==='Review').length,
    done: rows.filter(r=>r.status==='Done').length,
  };

  return (
    <div>
      <div className="page-header">
        <div><div className="page-title">Tasks</div><div className="page-subtitle">Portfolio 6 · Workflow: To Do → In Progress → Review → Done</div></div>
        <button className="btn-primary" onClick={()=>{setForm({portfolio:'P4',priority:'Medium',due_date:new Date().toISOString().slice(0,10)});setModal('create');setErr('');}}>+ New Task</button>
      </div>

      <div className="stat-grid">
        <div className="stat-card"><div className="stat-val">{stats.total}</div><div className="stat-lab">Total</div></div>
        <div className="stat-card"><div className="stat-val" style={{color:'var(--text1)'}}>{stats.todo}</div><div className="stat-lab">To Do</div></div>
        <div className="stat-card"><div className="stat-val" style={{color:'var(--amber)'}}>{stats.inProgress}</div><div className="stat-lab">In Progress</div></div>
        <div className="stat-card"><div className="stat-val" style={{color:'var(--blue)'}}>{stats.review}</div><div className="stat-lab">Review</div></div>
        <div className="stat-card"><div className="stat-val" style={{color:'var(--teal)'}}>{stats.done}</div><div className="stat-lab">Done</div></div>
      </div>

      <div className="card">
        {loading ? <Spinner/> : error ? <div className="alert alert-error" style={{margin:16}}>{error}</div> :
          rows.length===0 ? <Empty icon="📌" text="No tasks yet"/> :
          <div className="table-wrap"><table>
            <thead><tr><th>ID</th><th>Epic</th><th>Title</th><th>Priority</th><th>Status</th><th>Assignee</th><th>Due</th><th>Actions</th></tr></thead>
            <tbody>{rows.map(t=>{
              const next = nextAction(t.status);
              return <tr key={t.task_id}>
                <td><span className="mono">{t.task_id}</span></td>
                <td><span className="mono">{t.epic_id}</span></td>
                <td style={{maxWidth:200,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{t.title}</td>
                <td>{statusBadge(t.priority)}</td>
                <td>{statusBadge(t.status)}</td>
                <td style={{color:'var(--text1)'}}>{t.assignee_id||'—'}</td>
                <td style={{color:'var(--text1)',whiteSpace:'nowrap'}}>{fmt(t.due_date)}</td>
                <td style={{whiteSpace:'nowrap'}}>
                  {next && t.status!=='Done' && <button className="btn-ghost btn-sm" onClick={()=>wfAction(t.task_id,next[0])}>{next[1]}</button>}
                  <button className="btn-ghost btn-sm" style={{marginLeft:4}} onClick={()=>setFilesFor(t.task_id)}>Files</button>
                </td>
              </tr>;
            })}</tbody>
          </table></div>}
      </div>

      {modal && <Modal title="New Task" onClose={()=>setModal(null)} onSubmit={save} loading={busy} wide>
        {err && <div className="alert alert-error">{err}</div>}
        <div className="form-row cols2">
          <div><label>Title *</label><input value={form.title||''} onChange={e=>setForm(f=>({...f,title:e.target.value}))}/></div>
          <div><label>Epic *</label>
            <select value={form.epic_id||''} onChange={e=>setForm(f=>({...f,epic_id:e.target.value}))}>
              <option value="">Select epic…</option>
              {epicList.map(e=><option key={e.epic_id} value={e.epic_id}>{e.epic_id} — {e.title}</option>)}
            </select>
          </div>
        </div>
        <div className="form-row cols3">
          <div><label>Requirement ID *</label><input value={form.requirement_id||''} onChange={e=>setForm(f=>({...f,requirement_id:e.target.value}))} placeholder="REQ-P4-XXXX"/></div>
          <div><label>Priority *</label>
            <select value={form.priority||'Medium'} onChange={e=>setForm(f=>({...f,priority:e.target.value}))}>
              <option>High</option><option>Medium</option><option>Low</option>
            </select>
          </div>
          <div><label>Portfolio *</label>
            <select value={form.portfolio||'P4'} onChange={e=>setForm(f=>({...f,portfolio:e.target.value}))}>
              {['P1','P2','P3','P4','P5','P6'].map(p=><option key={p}>{p}</option>)}
            </select>
          </div>
        </div>
        <div className="form-row cols2">
          <div><label>Due Date *</label><input type="date" value={form.due_date||''} onChange={e=>setForm(f=>({...f,due_date:e.target.value}))}/></div>
          <div><label>Assignee (email)</label><input type="email" value={form.assignee_id||''} onChange={e=>setForm(f=>({...f,assignee_id:e.target.value}))}/></div>
        </div>
        <div><label>Description</label><textarea value={form.description||''} onChange={e=>setForm(f=>({...f,description:e.target.value}))}/></div>
      </Modal>}

      {filesFor && <AttachmentsModal module="pm" entityId={filesFor} onClose={()=>setFilesFor(null)}/>}
    </div>
  );
}

// ─── PM: BLOCKERS ─────────────────────────────────────────────────────────────
function PMBlockers() {
  const { data, loading, error, refetch } = useData(() => API.pm.blockers.list());
  const [modal, setModal] = useState(false);
  const [form,  setForm]  = useState({});
  const [busy,  setBusy]  = useState(false);
  const [err,   setErr]   = useState('');

  const rows = Array.isArray(data) ? data : [];
  const unresolved = rows.filter(b=>!b.resolved).length;

  const save = async () => {
    if (!form.task_id||!form.severity||!form.description) { setErr('Task ID, severity and description required'); return; }
    setBusy(true); setErr('');
    try {
      await API.pm.blockers.create({ blocker_id:`BLK-${uid8()}`, ...form });
      setModal(false); refetch();
    } catch(e) { setErr(e.message); } finally { setBusy(false); }
  };

  const resolve = async (id) => {
    try { await API.pm.blockers.resolve(id); refetch(); } catch(e) { alert(e.message); }
  };

  return (
    <div>
      <div className="page-header">
        <div><div className="page-title">Blockers</div><div className="page-subtitle">Portfolio 6 · {unresolved} unresolved</div></div>
        <button className="btn-primary" onClick={()=>{setForm({severity:'Medium'});setModal(true);setErr('');}}>+ New Blocker</button>
      </div>

      {unresolved>0 && <div className="alert alert-warn">{unresolved} unresolved blocker{unresolved>1?'s':''} — tasks with unresolved High-severity blockers cannot be started.</div>}

      <div className="card">
        {loading ? <Spinner/> : error ? <div className="alert alert-error" style={{margin:16}}>{error}</div> :
          rows.length===0 ? <Empty icon="🚧" text="No blockers — clear pipeline!"/> :
          <div className="table-wrap"><table>
            <thead><tr><th>ID</th><th>Task</th><th>Severity</th><th>Description</th><th>Mitigation</th><th>Resolved</th><th></th></tr></thead>
            <tbody>{rows.map(b=>(
              <tr key={b.blocker_id} style={b.resolved?{opacity:.5}:{}}>
                <td><span className="mono">{b.blocker_id}</span></td>
                <td><span className="mono">{b.task_id}</span></td>
                <td>{statusBadge(b.severity)}</td>
                <td style={{maxWidth:200,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{b.description}</td>
                <td style={{maxWidth:160,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',color:'var(--text1)'}}>{b.mitigation||'—'}</td>
                <td>{b.resolved ? <span className="badge badge-teal">✓ Resolved</span> : <span className="badge badge-red">Open</span>}</td>
                <td>{!b.resolved && <button className="btn-ghost btn-sm" onClick={()=>resolve(b.blocker_id)}>Resolve</button>}</td>
              </tr>
            ))}</tbody>
          </table></div>}
      </div>

      {modal && <Modal title="New Blocker" onClose={()=>setModal(false)} onSubmit={save} loading={busy}>
        {err && <div className="alert alert-error">{err}</div>}
        <div className="form-row cols2">
          <div><label>Task ID *</label><input value={form.task_id||''} onChange={e=>setForm(f=>({...f,task_id:e.target.value}))} placeholder="TASK-XXXX"/></div>
          <div><label>Severity *</label>
            <select value={form.severity||'Medium'} onChange={e=>setForm(f=>({...f,severity:e.target.value}))}>
              <option>High</option><option>Medium</option><option>Low</option>
            </select>
          </div>
        </div>
        <div><label>Description *</label><textarea value={form.description||''} onChange={e=>setForm(f=>({...f,description:e.target.value}))}/></div>
        <div><label>Mitigation Plan</label><textarea value={form.mitigation||''} onChange={e=>setForm(f=>({...f,mitigation:e.target.value}))} style={{minHeight:56}}/></div>
        <div><label>Owner</label><input value={form.owner_id||''} onChange={e=>setForm(f=>({...f,owner_id:e.target.value}))}/></div>
      </Modal>}
    </div>
  );
}

// ─── PM: TRACEABILITY ─────────────────────────────────────────────────────────
function PMTraceability() {
  const { data:reqs } = useData(() => API.pm.requirements.list());
  const [selId,  setSelId] = useState('');
  const [chain,  setChain] = useState(null);
  const [loading,setLoad]  = useState(false);
  const [error,  setError] = useState('');

  const reqList = Array.isArray(reqs) ? reqs : [];

  const load = async () => {
    if (!selId) return;
    setLoad(true); setError('');
    try { const r = await API.pm.traceability.chain(selId); setChain(r); }
    catch(e) { setError(e.message); } finally { setLoad(false); }
  };

  return (
    <div>
      <div className="page-header">
        <div><div className="page-title">PM Traceability</div><div className="page-subtitle">Portfolio 6 · Requirement → Epic → Task → Subtask</div></div>
      </div>
      <div className="card" style={{marginBottom:16}}>
        <div className="card-body" style={{display:'flex',gap:12,alignItems:'flex-end'}}>
          <div style={{flex:1}}><label>Select PM Requirement</label>
            <select value={selId} onChange={e=>setSelId(e.target.value)}>
              <option value="">Choose…</option>
              {reqList.map(r=><option key={r.requirement_id} value={r.requirement_id}>{r.requirement_id} — {r.title}</option>)}
            </select>
          </div>
          <button className="btn-primary" onClick={load} disabled={!selId||loading}>{loading?'Loading…':'Load Chain'}</button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {chain && <div className="card">
        <div className="card-header"><span className="card-title">{chain.requirement_id} — {chain.title}</span></div>
        <div className="card-body">
          <div style={{display:'flex',gap:8,marginBottom:12,flexWrap:'wrap'}}>
            {statusBadge(chain.priority)} {statusBadge(chain.status)}
            <span style={{color:'var(--text1)',fontSize:12}}>Owner: {chain.owner}</span>
          </div>
          {chain.epics?.map(e=>(
            <div key={e.epic_id} style={{marginBottom:12}}>
              <div style={{background:'var(--bg2)',border:'1px solid var(--border)',borderRadius:6,padding:'8px 12px',marginBottom:6}}>
                <span className="badge badge-blue" style={{marginRight:8}}>EPIC</span>
                <span className="mono">{e.epic_id}</span> · <b>{e.title}</b>
              </div>
              {e.tasks?.map(t=>(
                <div key={t.task_id} style={{marginLeft:20,marginBottom:6}}>
                  <div style={{background:'var(--bg3)',border:'1px solid var(--border)',borderRadius:6,padding:'8px 12px',marginBottom:4}}>
                    <span className="badge badge-amber" style={{marginRight:8}}>TASK</span>
                    <span className="mono">{t.task_id}</span> · {t.title}
                    <span style={{float:'right'}}>{statusBadge(t.status)}</span>
                  </div>
                  {t.subtasks?.map(s=>(
                    <div key={s.subtask_id} style={{marginLeft:20,padding:'6px 12px',borderLeft:'2px solid var(--border2)',color:'var(--text1)',fontSize:12}}>
                      <span className="badge badge-gray" style={{marginRight:6}}>SUBTASK</span>
                      <span className="mono">{s.subtask_id}</span> · {s.title} · {statusBadge(s.status)}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>}
    </div>
  );
}

// ─── SHARED DASHBOARD WIDGETS ─────────────────────────────────────────────────
function AlertsCard({ alerts, loading, error }) {
  return (
    <div className="card">
      <div className="card-header"><span className="card-title">⚠️ Alerts</span></div>
      {loading ? <Spinner/> : error ? <div className="alert alert-error" style={{margin:16}}>{error}</div> :
        !alerts?.length ? <Empty icon="✅" text="No alerts — all clear"/> :
        <div style={{padding:'8px 0'}}>
          {alerts.map((a,i) => (
            <div key={i} className={`alert-item ${alertCls(a.severity)}`}>
              <strong>{a.category.replace(/_/g,' ')}</strong> — {a.message}
            </div>
          ))}
        </div>}
    </div>
  );
}

function ActivityCard({ items, loading, error }) {
  return (
    <div className="card">
      <div className="card-header"><span className="card-title">🕒 Recent Activity</span></div>
      {loading ? <Spinner/> : error ? <div className="alert alert-error" style={{margin:16}}>{error}</div> :
        !items?.length ? <Empty icon="📭" text="No activity yet"/> :
        <div>
          {items.map((it,i) => (
            <div key={i} className="activity-item">
              <div className="activity-desc">{it.description}</div>
              <div className="activity-meta">
                <span className="mono">{it.type}</span>
                {it.actor && <span>by {it.actor}</span>}
                <span>{fmtDateTime(it.timestamp)}</span>
              </div>
            </div>
          ))}
        </div>}
    </div>
  );
}

function BreakdownRow({ title, counts }) {
  const entries = Object.entries(counts || {});
  if (!entries.length) return null;
  return (
    <div className="card" style={{marginBottom:12}}>
      <div className="card-header"><span className="card-title">{title}</span></div>
      <div className="breakdown-row">
        {entries.map(([k,v]) => <span key={k} className="badge badge-gray">{k}: {v}</span>)}
      </div>
    </div>
  );
}

// ─── BA: DASHBOARD ────────────────────────────────────────────────────────────
function BADashboard() {
  const { data: stats,    loading: lStats, error: eStats } = useData(() => API.ba.dashboard.stats());
  const { data: activity, loading: lAct,   error: eAct }   = useData(() => API.ba.dashboard.activity());
  const { data: alerts,   loading: lAl,    error: eAl }    = useData(() => API.ba.dashboard.alerts());

  return (
    <div>
      <div className="page-header">
        <div><div className="page-title">Dashboard</div><div className="page-subtitle">Portfolio 4 · Business Analysis Overview</div></div>
      </div>

      {lStats ? <Spinner/> : eStats ? <div className="alert alert-error">{eStats}</div> : stats && <>
        <div className="stat-grid">
          <div className="stat-card"><div className="stat-val">{stats.requirements_total}</div><div className="stat-lab">Requirements</div></div>
          <div className="stat-card"><div className="stat-val" style={{color:'var(--amber)'}}>{stats.requirements_pending_handover}</div><div className="stat-lab">Pending Handover</div></div>
          <div className="stat-card"><div className="stat-val" style={{color:'var(--red)'}}>{stats.requirements_locked}</div><div className="stat-lab">Locked</div></div>
          <div className="stat-card"><div className="stat-val">{stats.use_cases_total}</div><div className="stat-lab">Use Cases</div></div>
          <div className="stat-card"><div className="stat-val">{stats.acceptance_criteria_total}</div><div className="stat-lab">Acceptance Criteria</div></div>
          <div className="stat-card"><div className="stat-val">{stats.dependencies_total}</div><div className="stat-lab">Dependencies</div></div>
          <div className="stat-card"><div className="stat-val">{stats.risks_total}</div><div className="stat-lab">Risks</div></div>
          <div className="stat-card"><div className="stat-val" style={{color:'var(--red)'}}>{stats.risks_high_impact}</div><div className="stat-lab">High Impact Risks</div></div>
          <div className="stat-card"><div className="stat-val" style={{color:'var(--amber)'}}>{stats.validation_pending}</div><div className="stat-lab">Validation Pending</div></div>
        </div>

        <BreakdownRow title="Requirements by Status" counts={stats.requirements_by_status}/>
        <BreakdownRow title="Requirements by Priority" counts={stats.requirements_by_priority}/>
        <BreakdownRow title="Dependencies by Status" counts={stats.dependencies_by_status}/>
      </>}

      <div className="dash-grid">
        <AlertsCard alerts={alerts} loading={lAl} error={eAl}/>
        <ActivityCard items={activity} loading={lAct} error={eAct}/>
      </div>
    </div>
  );
}

// ─── PM: DASHBOARD ────────────────────────────────────────────────────────────
function PMDashboard() {
  const { baUser } = useAuth();
  const { data: stats,    loading: lStats, error: eStats } = useData(() => API.pm.dashboard.stats());
  const { data: activity, loading: lAct,   error: eAct }   = useData(() => API.pm.dashboard.activity());
  const { data: alerts,   loading: lAl,    error: eAl }    = useData(() => API.pm.dashboard.alerts());
  const { data: baReqs,   loading: lBa,    error: eBa }    = useData(() => baUser ? API.ba.requirements.list() : Promise.resolve([]), [baUser]);

  const baList = Array.isArray(baReqs) ? baReqs : (baReqs?.data ?? []);
  const baByStatus = baList.reduce((acc,r) => { acc[r.status]=(acc[r.status]||0)+1; return acc; }, {});

  return (
    <div>
      <div className="page-header">
        <div><div className="page-title">Dashboard</div><div className="page-subtitle">Portfolio 6 · Project Management Overview</div></div>
      </div>

      {lStats ? <Spinner/> : eStats ? <div className="alert alert-error">{eStats}</div> : stats && <>
        <div className="stat-grid">
          <div className="stat-card"><div className="stat-val">{stats.requirements_total}</div><div className="stat-lab">Requirements</div></div>
          <div className="stat-card"><div className="stat-val">{stats.epics_total}</div><div className="stat-lab">Epics</div></div>
          <div className="stat-card"><div className="stat-val">{stats.tasks_total}</div><div className="stat-lab">Tasks</div></div>
          <div className="stat-card"><div className="stat-val" style={{color:'var(--red)'}}>{stats.tasks_overdue}</div><div className="stat-lab">Tasks Overdue</div></div>
          <div className="stat-card"><div className="stat-val">{stats.subtasks_total}</div><div className="stat-lab">Subtasks</div></div>
          <div className="stat-card"><div className="stat-val" style={{color:'var(--amber)'}}>{stats.subtasks_open}</div><div className="stat-lab">Subtasks Open</div></div>
          <div className="stat-card"><div className="stat-val">{stats.blockers_total}</div><div className="stat-lab">Blockers</div></div>
          <div className="stat-card"><div className="stat-val" style={{color:'var(--red)'}}>{stats.blockers_unresolved}</div><div className="stat-lab">Unresolved Blockers</div></div>
          <div className="stat-card"><div className="stat-val">{stats.risks_total}</div><div className="stat-lab">Risks</div></div>
          <div className="stat-card"><div className="stat-val" style={{color:'var(--red)'}}>{stats.risks_high_severity}</div><div className="stat-lab">High Severity Risks</div></div>
        </div>

        <BreakdownRow title="Tasks by Status" counts={{
          'To Do': stats.tasks_by_status?.to_do ?? 0,
          'In Progress': stats.tasks_by_status?.in_progress ?? 0,
          'Review': stats.tasks_by_status?.review ?? 0,
          'Done': stats.tasks_by_status?.done ?? 0,
        }}/>
      </>}

      {baUser && (
        <div className="card" style={{marginBottom:12}}>
          <div className="card-header"><span className="card-title">🔗 Linked BA Requirements (Portfolio 4)</span></div>
          {lBa ? <Spinner/> : eBa ? <div className="alert alert-error" style={{margin:16}}>{eBa}</div> :
            !baList.length ? <Empty icon="📋" text="No BA requirements found"/> :
            <div className="breakdown-row">
              <span className="badge badge-teal">Total: {baList.length}</span>
              {Object.entries(baByStatus).map(([k,v]) => <span key={k} className="badge badge-gray">{k}: {v}</span>)}
            </div>}
        </div>
      )}

      <div className="dash-grid">
        <AlertsCard alerts={alerts} loading={lAl} error={eAl}/>
        <ActivityCard items={activity} loading={lAct} error={eAct}/>
      </div>
    </div>
  );
}

// ─── NOTIFICATION BELL ──────────────────────────────────────────────────────────
function NotificationBell({ module }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);

  const api = API[module].notifications;

  const refresh = useCallback(async () => {
    try {
      const r = await api.unreadCount();
      setUnread((r?.data ?? r)?.unread_count ?? 0);
    } catch { /* ignore */ }
  }, [module]);

  useEffect(() => { refresh(); }, [refresh]);

  const toggle = async () => {
    if (!open) {
      try {
        const r = await api.list();
        setItems(r?.data ?? r ?? []);
      } catch { setItems([]); }
    }
    setOpen(o => !o);
  };

  const onItemClick = async (n) => {
    if (!n.is_read) {
      try { await api.markRead(n.notification_id); } catch { /* ignore */ }
      setItems(prev => prev.map(i => i.notification_id === n.notification_id ? { ...i, is_read: true } : i));
      refresh();
    }
  };

  const onMarkAllRead = async () => {
    try { await api.markAllRead(); } catch { /* ignore */ }
    setItems(prev => prev.map(i => ({ ...i, is_read: true })));
    setUnread(0);
  };

  return (
    <div className="notif-wrap">
      <button className="notif-bell" onClick={toggle}>
        🔔
        {unread > 0 && <span className="notif-count">{unread > 99 ? '99+' : unread}</span>}
      </button>
      {open && (
        <>
        <div style={{position:'fixed',inset:0,zIndex:99}} onClick={()=>setOpen(false)}/>
        <div className="notif-dropdown">
          <div className="notif-header">
            <span>Notifications</span>
            <button className="btn-ghost btn-sm" onClick={onMarkAllRead}>Mark all read</button>
          </div>
          {items.length === 0 && <div className="notif-empty">No notifications</div>}
          {items.map(n => (
            <div key={n.notification_id} className={`notif-item ${n.is_read ? '' : 'unread'}`} onClick={() => onItemClick(n)}>
              <div className="notif-item-msg">{n.message}</div>
              <div className="notif-item-meta">{fmtDateTime(n.created_at)}</div>
            </div>
          ))}
        </div>
        </>
      )}
    </div>
  );
}

// ─── NAV CONFIG ───────────────────────────────────────────────────────────────
const BA_NAV = [
  { id:'ba-dash',  label:'Dashboard',       icon:'📊', comp: BADashboard },
  { id:'ba-req',   label:'Requirements',    icon:'📋', comp: BARequirements },
  { id:'ba-uc',    label:'Use Cases',       icon:'🗂️', comp: BAUseCases },
  { id:'ba-ac',    label:'Acceptance Criteria', icon:'✅', comp: BAAC },
  { id:'ba-dep',   label:'Dependencies',   icon:'🔗', comp: BADependencies },
  { id:'ba-trace', label:'Traceability',   icon:'🔍', comp: BATraceability },
];

const PM_NAV = [
  { id:'pm-dash',   label:'Dashboard',     icon:'📊', comp: PMDashboard },
  { id:'pm-epic',   label:'Epics',         icon:'⚡', comp: PMEpics },
  { id:'pm-task',   label:'Tasks',         icon:'📌', comp: PMTasks },
  { id:'pm-block',  label:'Blockers',      icon:'🚧', comp: PMBlockers },
  { id:'pm-trace',  label:'Traceability',  icon:'🔍', comp: PMTraceability },
];

// ─── ROOT APP ─────────────────────────────────────────────────────────────────
function AppShell() {
  const { baUser, pmUser, logoutBA, logoutPM } = useAuth();
  const [module,  setModule]  = useState(baUser ? 'ba' : pmUser ? 'pm' : 'ba');
  const [page,    setPage]    = useState(baUser ? 'ba-dash' : pmUser ? 'pm-dash' : 'ba-dash');

  if (!baUser && !pmUser) return null; // handled by outer

  const nav   = module === 'ba' ? BA_NAV : PM_NAV;
  const user  = module === 'ba' ? baUser : pmUser;
  const PageComp = nav.find(n=>n.id===page)?.comp || (module==='ba' ? BARequirements : PMEpics);

  const switchModule = (m) => { setModule(m); setPage(m==='ba'?'ba-dash':'pm-dash'); };

  return (
    <div className="app">
      <div className="topbar">
        <span className="topbar-logo">TRUST PLATFORM</span>
        <div className="topbar-sep"/>
        <div className="topbar-tabs">
          {baUser && <button className={`tab-btn ${module==='ba'?'active':''}`} onClick={()=>switchModule('ba')}>
            <span style={{fontSize:10,marginRight:4}}>●</span> Business Analysis (P4)
          </button>}
          {pmUser && <button className={`tab-btn ${module==='pm'?'active':''}`} onClick={()=>switchModule('pm')}>
            <span style={{fontSize:10,marginRight:4}}>●</span> Project Mgmt (P6)
          </button>}
        </div>
        <div className="topbar-right">
          {baUser && module==='ba' && <div className="user-pill"><span className="dot"/>{baUser.sub} <span style={{fontSize:10,color:'var(--teal)',marginLeft:4}}>{baUser.role}</span></div>}
          {pmUser && module==='pm' && <div className="user-pill"><span className="dot"/>{pmUser.sub} <span style={{fontSize:10,color:'var(--teal)',marginLeft:4}}>{pmUser.role}</span></div>}
          <NotificationBell module={module}/>
          <button className="btn-ghost btn-sm" onClick={module==='ba'?logoutBA:logoutPM} style={{fontSize:12}}>Sign out</button>
        </div>
      </div>

      <div className="main-layout">
        <div className="sidebar">
          <div className="sidebar-section">
            <div className="sidebar-label">{module==='ba'?'BA Modules':'PM Modules'}</div>
            {nav.map(n=>(
              <button key={n.id} className={`sidebar-item ${page===n.id?'active':''}`} onClick={()=>setPage(n.id)}>
                <span>{n.icon}</span>{n.label}
              </button>
            ))}
          </div>

          {!pmUser && module==='ba' && (
            <div className="sidebar-section">
              <div className="sidebar-label">Portfolio 6</div>
              <div style={{padding:'8px',fontSize:12,color:'var(--text2)',lineHeight:1.5}}>
                Not connected.<br/>
                <span style={{color:'var(--amber)'}}>Log in to P6</span> to access PM modules.
              </div>
            </div>
          )}
          {!baUser && module==='pm' && (
            <div className="sidebar-section">
              <div className="sidebar-label">Portfolio 4</div>
              <div style={{padding:'8px',fontSize:12,color:'var(--text2)',lineHeight:1.5}}>
                Not connected.<br/>
                <span style={{color:'var(--amber)'}}>Log in to P4</span> to access BA modules.
              </div>
            </div>
          )}
        </div>

        <div className="content">
          <PageComp/>
        </div>
      </div>
    </div>
  );
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────
export default function App() {
  const { baUser, pmUser } = useAuth();
  const [showLogin, setShowLogin] = useState(!baUser && !pmUser);

  const handleLoginSuccess = (type) => {
    setShowLogin(false);
  };

  if (showLogin || (!baUser && !pmUser)) {
    return <LoginPage onSuccess={handleLoginSuccess}/>;
  }

  return <AppShell/>;
}

export function Root() {
  return (
    <>
      <style>{css}</style>
      <AuthProvider>
        <App/>
      </AuthProvider>
    </>
  );
}
