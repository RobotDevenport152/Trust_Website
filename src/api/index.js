// ─── Base URLs (override via .env) ────────────────────────────────────────────
const BA_BASE  = (typeof import.meta !== 'undefined' ? import.meta.env?.VITE_BA_API  : null) || 'http://localhost:8000';
const PM_BASE  = (typeof import.meta !== 'undefined' ? import.meta.env?.VITE_PM_API  : null) || 'http://localhost:8001';

// ─── Token helpers ─────────────────────────────────────────────────────────────
export const getToken = (type) => localStorage.getItem(`trust_${type}_token`);
export const setToken = (type, val) => localStorage.setItem(`trust_${type}_token`, val);
export const clearToken = (type) => localStorage.removeItem(`trust_${type}_token`);

// ─── Core fetch wrapper ────────────────────────────────────────────────────────
async function req(base, path, options = {}, authType = null) {
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (authType) {
    const token = getToken(authType);
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }

  // OAuth2PasswordRequestForm requires form-encoded body
  let body = options.body;
  if (options.form) {
    headers['Content-Type'] = 'application/x-www-form-urlencoded';
    body = new URLSearchParams(options.form).toString();
  }

  const res = await fetch(`${base}${path}`, { ...options, headers, body });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw { status: res.status, message: err.detail || 'Request failed' };
  }
  return res.json();
}

const ba  = (path, opts, auth = 'ba')  => req(BA_BASE, path, opts, auth);
const pm  = (path, opts, auth = 'pm')  => req(PM_BASE, path, opts, auth);

// ══════════════════════════════════════════════════════════════════════════════
// PORTFOLIO 4 — BUSINESS ANALYSIS
// ══════════════════════════════════════════════════════════════════════════════

// ── Auth ──────────────────────────────────────────────────────────────────────
export const baAuth = {
  register: (payload) => ba('/api/v1/ba/auth/register', { method: 'POST', body: JSON.stringify(payload) }, null),
  login:    (email, password) => ba('/api/v1/ba/auth/login', { method: 'POST', form: { username: email, password } }, null),
};

// ── Requirements ──────────────────────────────────────────────────────────────
export const baRequirements = {
  list:   ()           => ba('/api/v1/ba/requirements/', { method: 'GET' }),
  get:    (id)         => ba(`/api/v1/ba/requirements/${id}`, { method: 'GET' }),
  create: (payload)    => ba('/api/v1/ba/requirements/', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, payload)=> ba(`/api/v1/ba/requirements/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  delete: (id)         => ba(`/api/v1/ba/requirements/${id}`, { method: 'DELETE' }),
};

// ── Use Cases ─────────────────────────────────────────────────────────────────
export const baUseCases = {
  list:   ()        => ba('/api/v1/ba/use-cases/', { method: 'GET' }),
  create: (payload) => ba('/api/v1/ba/use-cases/', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, p)   => ba(`/api/v1/ba/use-cases/${id}`, { method: 'PUT', body: JSON.stringify(p) }),
  delete: (id)      => ba(`/api/v1/ba/use-cases/${id}`, { method: 'DELETE' }),
};

// ── Acceptance Criteria ───────────────────────────────────────────────────────
export const baAC = {
  list:   ()        => ba('/api/v1/ba/acceptance-criteria/', { method: 'GET' }),
  create: (payload) => ba('/api/v1/ba/acceptance-criteria/', { method: 'POST', body: JSON.stringify(payload) }),
  delete: (id)      => ba(`/api/v1/ba/acceptance-criteria/${id}`, { method: 'DELETE' }),
};

// ── Dependencies ──────────────────────────────────────────────────────────────
export const baDependencies = {
  list:   ()        => ba('/api/v1/ba/dependencies/', { method: 'GET' }),
  create: (payload) => ba('/api/v1/ba/dependencies/', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, p)   => ba(`/api/v1/ba/dependencies/${id}`, { method: 'PUT', body: JSON.stringify(p) }),
  delete: (id)      => ba(`/api/v1/ba/dependencies/${id}`, { method: 'DELETE' }),
};

// ── Traceability ──────────────────────────────────────────────────────────────
export const baTraceability = {
  chain: (reqId) => ba(`/api/v1/ba/traceability/${reqId}`, { method: 'GET' }),
};

// ── Risks ─────────────────────────────────────────────────────────────────────
export const baRisks = {
  list:   ()        => ba('/api/v1/ba/risks/', { method: 'GET' }),
  create: (payload) => ba('/api/v1/ba/risks/', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, p)   => ba(`/api/v1/ba/risks/${id}`, { method: 'PUT', body: JSON.stringify(p) }),
};

// ══════════════════════════════════════════════════════════════════════════════
// PORTFOLIO 6 — PROJECT MANAGEMENT
// ══════════════════════════════════════════════════════════════════════════════

// ── Auth ──────────────────────────────────────────────────────────────────────
export const pmAuth = {
  register: (payload) => pm('/auth/register', { method: 'POST', body: JSON.stringify(payload) }, null),
  login:    (email, password) => pm('/auth/login', { method: 'POST', form: { username: email, password } }, null),
  me:       () => pm('/auth/me', { method: 'GET' }),
};

// ── Requirements ──────────────────────────────────────────────────────────────
export const pmRequirements = {
  list:   ()           => pm('/requirements/', { method: 'GET' }),
  get:    (id)         => pm(`/requirements/${id}`, { method: 'GET' }),
  create: (payload)    => pm('/requirements/', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, payload)=> pm(`/requirements/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  delete: (id)         => pm(`/requirements/${id}`, { method: 'DELETE' }),
};

// ── Epics ─────────────────────────────────────────────────────────────────────
export const pmEpics = {
  list:   ()           => pm('/epics/', { method: 'GET' }),
  get:    (id)         => pm(`/epics/${id}`, { method: 'GET' }),
  create: (payload)    => pm('/epics/', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, payload)=> pm(`/epics/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  delete: (id)         => pm(`/epics/${id}`, { method: 'DELETE' }),
};

// ── Tasks ─────────────────────────────────────────────────────────────────────
export const pmTasks = {
  list:    ()            => pm('/tasks/', { method: 'GET' }),
  get:     (id)          => pm(`/tasks/${id}`, { method: 'GET' }),
  create:  (payload)     => pm('/tasks/', { method: 'POST', body: JSON.stringify(payload) }),
  update:  (id, payload) => pm(`/tasks/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  delete:  (id)          => pm(`/tasks/${id}`, { method: 'DELETE' }),
  start:   (id)          => pm(`/tasks/${id}/start`, { method: 'PUT' }),
  submit:  (id)          => pm(`/tasks/${id}/submit`, { method: 'PUT' }),
  approve: (id)          => pm(`/tasks/${id}/approve`, { method: 'PUT' }),
  assign:  (id, email)   => pm(`/tasks/${id}/assign`, { method: 'POST', body: JSON.stringify({ assigned_to: email }) }),
};

// ── Subtasks ──────────────────────────────────────────────────────────────────
export const pmSubtasks = {
  create: (payload)    => pm('/subtasks/', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, payload)=> pm(`/subtasks/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  delete: (id)         => pm(`/subtasks/${id}`, { method: 'DELETE' }),
};

// ── Blockers ──────────────────────────────────────────────────────────────────
export const pmBlockers = {
  list:    ()            => pm('/blockers/', { method: 'GET' }),
  create:  (payload)     => pm('/blockers/', { method: 'POST', body: JSON.stringify(payload) }),
  update:  (id, payload) => pm(`/blockers/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  resolve: (id)          => pm(`/blockers/${id}/resolve`, { method: 'PUT' }),
  delete:  (id)          => pm(`/blockers/${id}`, { method: 'DELETE' }),
};

// ── Traceability ──────────────────────────────────────────────────────────────
export const pmTraceability = {
  chain: (reqId) => pm(`/traceability/${reqId}`, { method: 'GET' }),
};
