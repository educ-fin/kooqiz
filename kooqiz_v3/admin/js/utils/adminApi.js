/**
 * js/utils/adminApi.js
 * Client HTTP + gestion JWT pour le dashboard admin
 */

const API_BASE = 'http://localhost:5000/api/v1';

const AdminApiClient = {
  _token: null,

  getToken()  { return this._token || localStorage.getItem('kooqiz_admin_token'); },
  setToken(t) { this._token = t; localStorage.setItem('kooqiz_admin_token', t); },
  clearToken(){ this._token = null; localStorage.removeItem('kooqiz_admin_token'); localStorage.removeItem('kooqiz_admin_user'); },
  getUser()   { try { return JSON.parse(localStorage.getItem('kooqiz_admin_user')); } catch { return null; } },
  setUser(u)  { localStorage.setItem('kooqiz_admin_user', JSON.stringify(u)); },
  isLoggedIn(){ return !!this.getToken(); },

  async request(endpoint, options = {}) {
    const url     = `${API_BASE}${endpoint}`;
    const token   = this.getToken();
    const headers = { 'Content-Type': 'application/json', ...options.headers };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const controller = new AbortController();
    const tid        = setTimeout(() => controller.abort(), 12000);

    try {
      const response = await fetch(url, { ...options, headers, signal: controller.signal });
      clearTimeout(tid);

      if (response.status === 401) {
        this.clearToken();
        window.AdminApp?.showLogin();
        throw new Error('Session expirée. Reconnectez-vous.');
      }

      const data = await response.json();
      if (!response.ok) {
        throw Object.assign(new Error(data.message || 'Erreur API'), { status: response.status, errors: data.errors });
      }
      return data;
    } catch (err) {
      clearTimeout(tid);
      if (err.name === 'AbortError') throw new Error('Délai dépassé. Vérifiez que le serveur est démarré sur le port 5000.');
      throw err;
    }
  },

  get:    (ep, opts={})       => AdminApiClient.request(ep, { ...opts, method:'GET' }),
  post:   (ep, body, opts={}) => AdminApiClient.request(ep, { ...opts, method:'POST',   body: JSON.stringify(body) }),
  put:    (ep, body, opts={}) => AdminApiClient.request(ep, { ...opts, method:'PUT',    body: JSON.stringify(body) }),
  patch:  (ep, body, opts={}) => AdminApiClient.request(ep, { ...opts, method:'PATCH',  body: JSON.stringify(body) }),
  delete: (ep, opts={})       => AdminApiClient.request(ep, { ...opts, method:'DELETE' }),

  async upload(endpoint, formData) {
    const token   = this.getToken();
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const res     = await fetch(`${API_BASE}${endpoint}`, { method:'POST', headers, body: formData });
    const data    = await res.json();
    if (!res.ok) throw new Error(data.message || 'Erreur upload');
    return data;
  },

  async uploadPut(endpoint, formData) {
    const token   = this.getToken();
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const res     = await fetch(`${API_BASE}${endpoint}`, { method:'PUT', headers, body: formData });
    const data    = await res.json();
    if (!res.ok) throw new Error(data.message || 'Erreur upload');
    return data;
  },

  /* ---- Auth ---- */
  async login(email, password) {
    const res = await this.post('/auth/login', { email, password });
    if (!['admin','staff'].includes(res.data?.user?.role)) {
      throw new Error('Accès réservé aux administrateurs.');
    }
    this.setToken(res.data.accessToken);
    this.setUser(res.data.user);
    return res.data;
  },

  async logout() {
    try { await this.post('/auth/logout', {}); } catch {}
    this.clearToken();
  },

  /* ---- Stats ---- */
  stats: {
    dashboard: ()            => AdminApiClient.get('/admin/stats/dashboard').then(r => r.data),
    revenue:   (p, y, m)    => AdminApiClient.get(`/admin/stats/revenue?period=${p}&year=${y}&month=${m}`).then(r => r.data),
    products:  (days=30)     => AdminApiClient.get(`/admin/stats/products?days=${days}`).then(r => r.data),
  },

  /* ---- Menu ---- */
  menu: {
    list:       (f={})  => AdminApiClient.get(`/admin/menu?${new URLSearchParams(f)}`).then(r => r.data),
    get:        (id)    => AdminApiClient.get(`/menu/${id}`).then(r => r.data),
    create:     (fd)    => AdminApiClient.upload('/admin/menu', fd),
    update:     (id,fd) => AdminApiClient.uploadPut(`/admin/menu/${id}`, fd),
    delete:     (id)    => AdminApiClient.delete(`/admin/menu/${id}`),
    toggle:     (id)    => AdminApiClient.patch(`/admin/menu/${id}/toggle`, {}),
    delImage:   (id,pid)=> AdminApiClient.delete(`/admin/menu/${id}/images/${encodeURIComponent(pid)}`),
  },

  /* ---- Commandes ---- */
  orders: {
    list:         (f={})         => AdminApiClient.get(`/admin/orders?${new URLSearchParams(f)}`).then(r=>({data:r.data,meta:r.meta})),
    get:          (id)           => AdminApiClient.get(`/admin/orders/${id}`).then(r=>r.data),
    updateStatus: (id,status,note)=>AdminApiClient.patch(`/admin/orders/${id}/status`,{status,kitchenNote:note||''}),
    delete:       (id)           => AdminApiClient.delete(`/admin/orders/${id}`),
  },

  /* ---- Réservations ---- */
  reservations: {
    list:         (f={})         => AdminApiClient.get(`/admin/reservations?${new URLSearchParams(f)}`).then(r=>({data:r.data,meta:r.meta})),
    calendar:     (month)        => AdminApiClient.get(`/admin/reservations/calendar?month=${month}`).then(r=>r.data),
    get:          (id)           => AdminApiClient.get(`/admin/reservations/${id}`).then(r=>r.data),
    updateStatus: (id,status,note,table)=>AdminApiClient.patch(`/admin/reservations/${id}/status`,{status,adminNote:note||'',assignedTable:table}),
    delete:       (id)           => AdminApiClient.delete(`/admin/reservations/${id}`),
  },

  /* ---- Users ---- */
  users: {
    list:   (f={}) => AdminApiClient.get(`/admin/users?${new URLSearchParams(f)}`).then(r=>({data:r.data,meta:r.meta})),
    toggle: (id)   => AdminApiClient.patch(`/admin/users/${id}/toggle`, {}),
  },

  /* ---- Health check ---- */
  async ping() {
    try {
      const r = await fetch(`${API_BASE}/health`, { signal: AbortSignal.timeout(3000) });
      return r.ok;
    } catch { return false; }
  },
};

window.AdminApiClient = AdminApiClient;
