/**
 * ui.js — Améliorations UI avancées
 * Barre de progression, compteurs animés, accordéon, back-to-top
 */

/* ---- Scroll Progress Bar ---- */
function initScrollProgress() {
  const bar = document.createElement('div');
  bar.id = 'scroll-progress';
  document.body.prepend(bar);

  window.addEventListener('scroll', () => {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
    bar.style.width = pct + '%';
  }, { passive: true });
}

/* ---- Animated Counters ---- */
function animateCounters(container) {
  const els = container.querySelectorAll('[data-count]');
  els.forEach(el => {
    const target = parseFloat(el.dataset.count);
    const suffix = el.dataset.suffix || '';
    const duration = 1800;
    const start = performance.now();

    function tick(now) {
      const progress = Math.min((now - start) / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(target * ease * 10) / 10;
      el.textContent = (Number.isInteger(target) ? Math.round(current) : current) + suffix;
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });
}

/* ---- Accordion ---- */
function initAccordions(container) {
  container.querySelectorAll('.accordion-trigger').forEach(trigger => {
    trigger.addEventListener('click', () => {
      const content = trigger.nextElementSibling;
      const isOpen = trigger.classList.contains('open');

      // Close all siblings
      const parent = trigger.closest('.accordion-group');
      if (parent) {
        parent.querySelectorAll('.accordion-trigger.open').forEach(t => {
          t.classList.remove('open');
          t.nextElementSibling?.classList.remove('open');
        });
      }

      if (!isOpen) {
        trigger.classList.add('open');
        content?.classList.add('open');
      }
    });
  });
}

/* ---- Back to Top ---- */
function initBackToTop() {
  const btn = document.createElement('button');
  btn.id = 'backToTop';
  btn.setAttribute('aria-label', 'Retour en haut');
  btn.innerHTML = '<i class="fa-solid fa-chevron-up"></i>';
  btn.style.cssText = `
    position: fixed; bottom: 2rem; right: 2rem;
    width: 46px; height: 46px; border-radius: 50%;
    background: var(--choco-dark);
    border: 1.5px solid rgba(201,168,76,0.3);
    color: var(--gold-light);
    display: flex; align-items: center; justify-content: center;
    font-size: 0.9rem; cursor: pointer;
    opacity: 0; visibility: hidden;
    transition: all 0.35s cubic-bezier(0.4,0,0.2,1);
    z-index: 800; box-shadow: 0 4px 20px rgba(42,21,9,0.3);
  `;
  document.body.appendChild(btn);

  window.addEventListener('scroll', () => {
    if (window.scrollY > 400) {
      btn.style.opacity = '1';
      btn.style.visibility = 'visible';
    } else {
      btn.style.opacity = '0';
      btn.style.visibility = 'hidden';
    }
  }, { passive: true });

  btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  btn.addEventListener('mouseover', () => { btn.style.background = 'var(--gold)'; btn.style.color = 'var(--choco-deep)'; });
  btn.addEventListener('mouseout',  () => { btn.style.background = 'var(--choco-dark)'; btn.style.color = 'var(--gold-light)'; });
}

/* ---- Lazy Image Placeholder ---- */
function initCardHoverDetails(container) {
  // Click on product card to open modal
  container.querySelectorAll('.product-card').forEach(card => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('.card-add')) return; // Don't open modal when clicking add
      const id = card.dataset.id;
      if (!id) return;
      // Find product in data
      let found = null, foundCat = '';
      MENU_DATA.categories.forEach(cat => {
        const item = cat.items.find(i => i.id === id);
        if (item) { found = item; foundCat = cat.name; }
      });
      if (found) Modal.openProduct(found, foundCat);
    });
  });
}

/* ---- WhatsApp Float Button ---- */
function initWhatsApp() {
  const btn = document.createElement('a');
  btn.href = 'https://wa.me/22997000000?text=Bonjour Kooqiz, je souhaite passer une commande.';
  btn.target = '_blank';
  btn.rel = 'noopener';
  btn.setAttribute('aria-label', 'Commander via WhatsApp');
  btn.setAttribute('data-tooltip', 'Commander sur WhatsApp');
  btn.innerHTML = '<i class="fa-brands fa-whatsapp"></i>';
  btn.style.cssText = `
    position: fixed; bottom: 5.5rem; right: 2rem;
    width: 46px; height: 46px; border-radius: 50%;
    background: #25D366;
    color: white;
    display: flex; align-items: center; justify-content: center;
    font-size: 1.3rem;
    text-decoration: none;
    box-shadow: 0 4px 20px rgba(37,211,102,0.4);
    z-index: 800;
    transition: all 0.3s ease;
    animation: floatBadge 3s ease-in-out infinite;
  `;
  btn.addEventListener('mouseover', () => { btn.style.transform = 'scale(1.12)'; });
  btn.addEventListener('mouseout',  () => { btn.style.transform = ''; });
  document.body.appendChild(btn);
}

/* ---- Init all UI on app start ---- */
function initGlobalUI() {
  initScrollProgress();
  initBackToTop();
  initWhatsApp();
}

window.initGlobalUI = initGlobalUI;
window.initAccordions = initAccordions;
window.animateCounters = animateCounters;
window.initCardHoverDetails = initCardHoverDetails;
