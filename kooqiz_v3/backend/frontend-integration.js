/**
 * KOOQIZ FRONTEND — Guide d'intégration API + Socket.io
 * 
 * Ce fichier montre comment connecter le frontend vanilla SPA
 * au backend Express. À placer dans : kooqiz/js/utils/api.js
 */

/* ============================================================
   CONFIGURATION
   ============================================================ */
const API_BASE = 'http://localhost:5000/api/v1';
const WS_URL   = 'http://localhost:5000';

/* ============================================================
   CLIENT HTTP — wrapper fetch avec gestion JWT
   ============================================================ */
const ApiClient = {

  _getToken() {
    return localStorage.getItem('kooqiz_access_token');
  },

  _setTokens(accessToken, refreshToken) {
    localStorage.setItem('kooqiz_access_token',  accessToken);
    localStorage.setItem('kooqiz_refresh_token', refreshToken);
  },

  _clearTokens() {
    localStorage.removeItem('kooqiz_access_token');
    localStorage.removeItem('kooqiz_refresh_token');
  },

  async _request(endpoint, options = {}) {
    const url     = `${API_BASE}${endpoint}`;
    const token   = this._getToken();
    const headers = { 'Content-Type': 'application/json', ...options.headers };

    if (token) headers['Authorization'] = `Bearer ${token}`;

    let response = await fetch(url, { ...options, headers });

    /* Token expiré → refresh automatique */
    if (response.status === 401) {
      const refreshed = await this._refreshToken();
      if (refreshed) {
        headers['Authorization'] = `Bearer ${this._getToken()}`;
        response = await fetch(url, { ...options, headers });
      } else {
        this._clearTokens();
        window.router?.navigate('/');
        throw new Error('Session expirée. Veuillez vous reconnecter.');
      }
    }

    const data = await response.json();
    if (!response.ok) {
      throw Object.assign(new Error(data.message || 'Erreur API'), { data, status: response.status });
    }
    return data;
  },

  async _refreshToken() {
    try {
      const refreshToken = localStorage.getItem('kooqiz_refresh_token');
      if (!refreshToken) return false;

      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ refreshToken }),
      });
      const data = await res.json();
      if (data.success) {
        this._setTokens(data.data.accessToken, data.data.refreshToken);
        return true;
      }
      return false;
    } catch { return false; }
  },

  get:    (endpoint, options = {})       => ApiClient._request(endpoint, { ...options, method: 'GET' }),
  post:   (endpoint, body, options = {}) => ApiClient._request(endpoint, { ...options, method: 'POST',  body: JSON.stringify(body) }),
  put:    (endpoint, body, options = {}) => ApiClient._request(endpoint, { ...options, method: 'PUT',   body: JSON.stringify(body) }),
  patch:  (endpoint, body, options = {}) => ApiClient._request(endpoint, { ...options, method: 'PATCH', body: JSON.stringify(body) }),
  delete: (endpoint, options = {})       => ApiClient._request(endpoint, { ...options, method: 'DELETE' }),

  /** Upload multipart/form-data (images) */
  async upload(endpoint, formData) {
    const token = this._getToken();
    const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
    const response = await fetch(`${API_BASE}${endpoint}`, {
      method: 'POST', headers, body: formData,
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Erreur upload');
    return data;
  },
};

/* ============================================================
   AUTH
   ============================================================ */
const Auth = {
  async login(email, password) {
    const res = await ApiClient.post('/auth/login', { email, password });
    ApiClient._setTokens(res.data.accessToken, res.data.refreshToken);
    return res.data.user;
  },

  async register(name, email, phone, password) {
    const res = await ApiClient.post('/auth/register', { name, email, phone, password });
    ApiClient._setTokens(res.data.accessToken, res.data.refreshToken);
    return res.data.user;
  },

  async logout() {
    try { await ApiClient.post('/auth/logout', {}); } catch {}
    ApiClient._clearTokens();
  },

  async getMe()  { return (await ApiClient.get('/auth/me')).data; },
  isLoggedIn()   { return !!ApiClient._getToken(); },
  getToken()     { return ApiClient._getToken(); },
};

/* ============================================================
   MENU (API publique)
   ============================================================ */
const MenuAPI = {
  /** Récupère tout le menu, regroupé par catégorie */
  async getAll(filters = {}) {
    const params = new URLSearchParams(filters).toString();
    return (await ApiClient.get(`/menu${params ? '?' + params : ''}`)).data;
  },

  async getCategories() {
    return (await ApiClient.get('/menu/categories')).data;
  },

  async getFeatured() {
    return (await ApiClient.get('/menu/featured')).data;
  },

  async getById(id) {
    return (await ApiClient.get(`/menu/${id}`)).data;
  },

  /** Recherche live */
  async search(query, category = null) {
    const params = new URLSearchParams({ search: query, ...(category && { category }) });
    return (await ApiClient.get(`/menu?${params}`)).data;
  },
};

/* ============================================================
   COMMANDES (API publique)
   ============================================================ */
const OrderAPI = {
  /**
   * Créer une commande depuis le panier
   * @param {Object} orderData - { customer, items, delivery, payment, customerNote }
   */
  async create(orderData) {
    /* Transformer le panier Kooqiz en format API */
    const payload = {
      customer: orderData.customer,
      items: orderData.items.map(item => ({
        menuItemId: item.id,
        quantity:   item.qty,
        note:       item.note || '',
      })),
      delivery:     orderData.delivery,
      payment:      orderData.payment || { method: 'especes' },
      customerNote: orderData.customerNote || '',
      source:       'web',
    };
    return (await ApiClient.post('/orders', payload)).data;
  },

  async track(orderNumber) {
    return (await ApiClient.get(`/orders/track/${orderNumber}`)).data;
  },

  async getById(id) {
    return (await ApiClient.get(`/orders/${id}`)).data;
  },
};

/* ============================================================
   RÉSERVATIONS (API publique)
   ============================================================ */
const ReservationAPI = {
  async create(data) {
    return (await ApiClient.post('/reservations', data)).data;
  },

  async getSlots(date) {
    return (await ApiClient.get(`/reservations/slots?date=${date}`)).data;
  },
};

/* ============================================================
   ADMIN API
   ============================================================ */
const AdminAPI = {
  /* Stats */
  stats: {
    dashboard: ()                      => ApiClient.get('/admin/stats/dashboard').then(r => r.data),
    revenue:   (period, year, month)   => ApiClient.get(`/admin/stats/revenue?period=${period}&year=${year}&month=${month}`).then(r => r.data),
    products:  (days = 30)             => ApiClient.get(`/admin/stats/products?days=${days}`).then(r => r.data),
  },

  /* Menu CRUD */
  menu: {
    list:             (filters = {}) => ApiClient.get(`/admin/menu?${new URLSearchParams(filters)}`).then(r => r.data),
    create:           (formData)     => ApiClient.upload('/admin/menu', formData),
    update:           (id, formData) => ApiClient.upload(`/admin/menu/${id}`, formData),
    delete:           (id)           => ApiClient.delete(`/admin/menu/${id}`),
    toggleAvailability:(id)          => ApiClient.patch(`/admin/menu/${id}/toggle`, {}),
  },

  /* Commandes */
  orders: {
    list:         (filters = {}) => ApiClient.get(`/admin/orders?${new URLSearchParams(filters)}`).then(r => r.data),
    get:          (id)           => ApiClient.get(`/admin/orders/${id}`).then(r => r.data),
    updateStatus: (id, status, note) => ApiClient.patch(`/admin/orders/${id}/status`, { status, kitchenNote: note }),
    delete:       (id)           => ApiClient.delete(`/admin/orders/${id}`),
  },

  /* Réservations */
  reservations: {
    list:         (filters = {}) => ApiClient.get(`/admin/reservations?${new URLSearchParams(filters)}`).then(r => r.data),
    calendar:     (month)        => ApiClient.get(`/admin/reservations/calendar?month=${month}`).then(r => r.data),
    get:          (id)           => ApiClient.get(`/admin/reservations/${id}`).then(r => r.data),
    updateStatus: (id, status, note) => ApiClient.patch(`/admin/reservations/${id}/status`, { status, adminNote: note }),
    delete:       (id)           => ApiClient.delete(`/admin/reservations/${id}`),
  },
};

/* ============================================================
   SOCKET.IO CLIENT — Suivi en temps réel
   ============================================================ */
let socket = null;

const SocketClient = {
  /**
   * Connecter au serveur Socket.io
   * Nécessite socket.io-client dans le HTML :
   * <script src="http://localhost:5000/socket.io/socket.io.js"></script>
   */
  connect(token = null) {
    if (socket?.connected) return socket;

    socket = io(WS_URL, {
      auth:       token ? { token } : {},
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      console.log('[Socket] Connecté :', socket.id);
    });

    socket.on('disconnect', (reason) => {
      console.log('[Socket] Déconnecté :', reason);
    });

    socket.on('connected', (data) => {
      console.log('[Socket]', data.message);
    });

    socket.on('notification', (data) => {
      showToast(data.message);
    });

    return socket;
  },

  /** Suivre le statut d'une commande */
  subscribeToOrder(orderId, onStatusChange) {
    if (!socket) this.connect();
    socket.emit('order:subscribe', { orderId });
    socket.on('order:status', (data) => {
      console.log(`[Socket] Commande ${orderId} → ${data.status}`);
      onStatusChange(data);
    });
  },

  /** Admin — rejoindre la room admins */
  connectAsAdmin(token) {
    const s = this.connect(token);

    s.on('order:new', (data) => {
      console.log('[Admin] Nouvelle commande :', data.orderNumber);
      showToast(`Nouvelle commande : ${data.orderNumber} (${formatPrice(data.total)})`);
    });

    s.on('order:updated', (data) => {
      console.log('[Admin] Commande mise à jour :', data);
    });

    s.on('reservation:new', (data) => {
      console.log('[Admin] Nouvelle réservation :', data.referenceNumber);
      showToast(`Nouvelle réservation : ${data.customer} — ${data.time}`);
    });

    return s;
  },

  disconnect() {
    socket?.disconnect();
    socket = null;
  },

  emit: (event, data) => socket?.emit(event, data),
  on:   (event, cb)   => socket?.on(event, cb),
  off:  (event, cb)   => socket?.off(event, cb),
};

/* Exposer globalement */
window.ApiClient       = ApiClient;
window.Auth            = Auth;
window.MenuAPI         = MenuAPI;
window.OrderAPI        = OrderAPI;
window.ReservationAPI  = ReservationAPI;
window.AdminAPI        = AdminAPI;
window.SocketClient    = SocketClient;
