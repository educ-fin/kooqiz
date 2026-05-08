/**
 * js/utils/adminRouter.js — Router SPA admin
 */

const AdminRouter = {
  _routes: {},
  _current: null,

  register(name, renderFn) {
    this._routes[name] = renderFn;
  },

  navigate(page, params = {}) {
    const fn = this._routes[page];
    if (!fn) return;

    /* Update nav active state */
    document.querySelectorAll('.nav-item').forEach(el => {
      el.classList.toggle('active', el.dataset.page === page);
    });

    /* Update topbar title */
    const titles = {
      dashboard:    'Dashboard',
      orders:       'Commandes',
      reservations: 'Réservations',
      menu:         'Menu & Produits',
      stats:        'Statistiques',
      users:        'Clients',
    };
    const titleEl = document.getElementById('topbarTitle');
    if (titleEl) titleEl.textContent = titles[page] || page;

    /* Update URL hash */
    history.replaceState(null, '', `#${page}`);
    this._current = page;

    /* Render */
    const content = document.getElementById('pageContent');
    if (content) {
      content.innerHTML = '';
      fn(content, params);
    }
  },

  init() {
    /* Route depuis le hash ou défaut dashboard */
    const hash = location.hash.replace('#', '') || 'dashboard';
    const page = this._routes[hash] ? hash : 'dashboard';
    this.navigate(page);
  },

  current() { return this._current; },
};

window.AdminRouter = AdminRouter;
