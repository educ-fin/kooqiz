/**
 * navbar.js — Comportements Navbar Kooqiz
 * Scroll opaque, toggle mobile, cart drawer, aria-expanded
 */

function initNavbar() {
  const navbar    = document.getElementById('navbar');
  const toggle    = document.getElementById('navToggle');
  const navLinks  = document.getElementById('navLinks');
  const cartBtn   = document.getElementById('cartBtn');
  const cartDrawer  = document.getElementById('cartDrawer');
  const cartOverlay = document.getElementById('cartOverlay');
  const cartClose   = document.getElementById('cartClose');

  /* ---- Navbar opaque au scroll ---- */
  const onScroll = () => {
    navbar?.classList.toggle('scrolled', window.scrollY > 60);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---- Toggle menu mobile ---- */
  toggle?.addEventListener('click', () => {
    const isOpen = navLinks?.classList.toggle('open');
    toggle.classList.toggle('open', isOpen);
    toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  });

  /* ---- Fermer le menu mobile au clic sur un lien ---- */
  navLinks?.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('open');
      toggle?.classList.remove('open');
      toggle?.setAttribute('aria-expanded', 'false');
    });
  });

  /* ---- Fermer menu mobile au clic hors du menu ---- */
  document.addEventListener('click', (e) => {
    if (!navLinks?.contains(e.target) && !toggle?.contains(e.target)) {
      navLinks?.classList.remove('open');
      toggle?.classList.remove('open');
      toggle?.setAttribute('aria-expanded', 'false');
    }
  });

  /* ---- Cart Drawer ---- */
  const openCart = () => {
    cartDrawer?.classList.add('open');
    cartOverlay?.classList.add('open');
    cartDrawer?.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  };

  const closeCart = () => {
    cartDrawer?.classList.remove('open');
    cartOverlay?.classList.remove('open');
    cartDrawer?.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  };

  cartBtn?.addEventListener('click', openCart);
  cartClose?.addEventListener('click', closeCart);
  cartOverlay?.addEventListener('click', closeCart);

  /* Fermer avec Escape */
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeCart();
      navLinks?.classList.remove('open');
      toggle?.classList.remove('open');
      toggle?.setAttribute('aria-expanded', 'false');
    }
  });

  /* Exposer closeCart pour l'utiliser depuis d'autres modules */
  window.closeCartDrawer = closeCart;
}

window.initNavbar = initNavbar;
