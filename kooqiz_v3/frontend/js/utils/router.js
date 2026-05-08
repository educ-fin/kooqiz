/**
 * router.js — SPA Router via History API pushState
 * Support : routes exactes + fallback 404 + nettoyage Three.js
 */

class Router {
  constructor(routes) {
    this.routes   = routes;
    this._current = null;
    this._onPopState = this._onPopState.bind(this);
    window.addEventListener('popstate', this._onPopState);

    // Intercepter tous les [data-link]
    document.addEventListener('click', (e) => {
      const link = e.target.closest('[data-link]');
      if (!link) return;
      e.preventDefault();
      const href = link.getAttribute('href') || '/';
      if (href.startsWith('http') || href.startsWith('mailto') || href.startsWith('tel')) return;
      this.navigate(href);
    });
  }

  navigate(path) {
    if (window.location.pathname === path) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    history.pushState(null, null, path);
    this._render(path);
  }

  _onPopState() {
    this._render(window.location.pathname);
  }

  _render(path) {
    // Nettoyage Three.js si on quitte le hero
    if (window._hero3DCleanup && typeof window._hero3DCleanup === 'function') {
      window._hero3DCleanup();
      window._hero3DCleanup = null;
    }

    // Trouver la route correspondante
    const handler = this.routes[path] || this.routes['404'];
    const app = document.getElementById('app');
    if (!app) return;

    // Vider et injecter
    app.innerHTML = '';
    window.scrollTo({ top: 0, behavior: 'instant' });

    // Mettre à jour les liens actifs dans la navbar
    document.querySelectorAll('.nav-link').forEach(link => {
      link.classList.toggle('active', link.getAttribute('href') === path);
    });

    // Navbar opaque sur toutes les pages sauf accueil
    const navbar = document.getElementById('navbar');
    if (navbar) {
      navbar.classList.toggle('light-nav', path !== '/');
    }

    // Mettre à jour le <title>
    const titles = {
      '/':            'Kooqiz — Restaurant & Pâtisserie',
      '/menu':        'Menu — Kooqiz',
      '/commande':    'Commander — Kooqiz',
      '/reservation': 'Réservation — Kooqiz',
      '/galerie':     'À propos & Galerie — Kooqiz',
      '/contact':     'Contact — Kooqiz',
      '/faq':         'FAQ — Kooqiz',
    };
    document.title = titles[path] || 'Kooqiz — Restaurant & Pâtisserie';

    // Appeler le handler
    handler(app);
    this._current = path;

    // Setup reveal après rendu
    setTimeout(setupReveal, 120);
  }

  init() {
    this._render(window.location.pathname);
  }

  // Getter chemin actuel
  get current() { return this._current; }
}

/* ---- Scroll Reveal avec IntersectionObserver ---- */
function setupReveal() {
  const els = document.querySelectorAll('.reveal:not(.visible)');
  if (!els.length) return;
  const obs = new IntersectionObserver((entries) => {
    entries.forEach((entry, i) => {
      if (entry.isIntersecting) {
        const delay = entry.target.dataset.delay || i * 80;
        setTimeout(() => {
          entry.target.classList.add('visible');
        }, parseInt(delay));
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
  els.forEach(el => obs.observe(el));
}

window.Router    = Router;
window.setupReveal = setupReveal;
