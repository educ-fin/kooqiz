/**
 * app.js — Bootstrap SPA Kooqiz
 * Routing, initialisation globale, footer partagé, hooks post-render
 */

/* ============================================================
   FOOTER — composant partagé entre toutes les pages
   ============================================================ */
function renderFooter() {
  return `
    <footer id="footer">
      <div class="footer-grid">

        <!-- Brand -->
        <div class="footer-brand">
          <div class="footer-logo"><span style="color:var(--gold)">K</span>ooqiz</div>
          <p>Restaurant & Pâtisserie artisanale au cœur de Cotonou. Saveurs authentiques, moments inoubliables depuis 2012.</p>
          <div style="display:flex;gap:0.75rem;margin-top:1.5rem">
            ${[
              ['fa-facebook-f','#'],
              ['fa-instagram','#'],
              ['fa-tiktok','#'],
              ['fa-whatsapp','https://wa.me/22997000000'],
            ].map(([icon, href]) => `
              <a href="${href}" target="_blank" rel="noopener" class="footer-social" aria-label="${icon}">
                <i class="fa-brands ${icon}"></i>
              </a>`).join('')}
          </div>
        </div>

        <!-- Navigation -->
        <div class="footer-col">
          <h4>Navigation</h4>
          <ul>
            <li><a href="/"            data-link>Accueil</a></li>
            <li><a href="/menu"        data-link>Menu</a></li>
            <li><a href="/commande"    data-link>Commander</a></li>
            <li><a href="/reservation" data-link>Réservation</a></li>
            <li><a href="/galerie"     data-link>À propos</a></li>
            <li><a href="/faq"         data-link>FAQ</a></li>
            <li><a href="/contact"     data-link>Contact</a></li>
          </ul>
        </div>

        <!-- Menu rapide -->
        <div class="footer-col">
          <h4>Menu Rapide</h4>
          <ul>
            ${MENU_DATA.categories.slice(0, 7).map(cat =>
              `<li><a href="/menu" data-link>${cat.icon} ${cat.name}</a></li>`
            ).join('')}
          </ul>
        </div>

        <!-- Contact -->
        <div class="footer-col">
          <h4>Contact & Horaires</h4>
          <ul>
            <li>
              <a href="tel:+22997000000" style="display:flex;align-items:center;gap:0.5rem">
                <i class="fa-solid fa-phone" style="color:var(--gold);font-size:0.75rem"></i>
                +229 97 00 00 00
              </a>
            </li>
            <li>
              <a href="mailto:contact@kooqiz.com" style="display:flex;align-items:center;gap:0.5rem">
                <i class="fa-solid fa-envelope" style="color:var(--gold);font-size:0.75rem"></i>
                contact@kooqiz.com
              </a>
            </li>
            <li style="color:rgba(245,237,228,0.55);font-size:0.85rem;margin-top:0.5rem;display:flex;gap:0.5rem;align-items:flex-start">
              <i class="fa-solid fa-location-dot" style="color:var(--gold);font-size:0.75rem;margin-top:3px;flex-shrink:0"></i>
              Cadjehoun, Cotonou, Bénin
            </li>
            <li style="color:rgba(245,237,228,0.55);font-size:0.82rem;margin-top:0.25rem;line-height:1.7">
              <i class="fa-regular fa-clock" style="color:var(--gold);font-size:0.75rem"></i>
              &nbsp;Lun–Ven : 07h – 22h<br>
              &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Sam–Dim : 08h – 23h
            </li>
          </ul>
        </div>

      </div>

      <!-- Divider wave -->
      <div style="max-width:1280px;margin:0 auto;padding:0 2rem">
        <div style="height:1px;background:linear-gradient(90deg,transparent,rgba(201,168,76,0.25),transparent)"></div>
      </div>

      <!-- Bottom bar -->
      <div class="footer-bottom">
        <span>&copy; ${new Date().getFullYear()} Kooqiz. Tous droits réservés.</span>
        <span style="display:flex;align-items:center;gap:0.5rem">
          <i class="fa-solid fa-heart" style="color:var(--gold);font-size:0.7rem"></i>
          Fait avec amour à Cotonou, Bénin
        </span>
        <span>
          <a href="/faq" data-link style="color:rgba(245,237,228,0.35);transition:color 0.2s"
             onmouseover="this.style.color='var(--gold)'" onmouseout="this.style.color='rgba(245,237,228,0.35)'">FAQ</a>
          &nbsp;·&nbsp;
          <a href="/contact" data-link style="color:rgba(245,237,228,0.35);transition:color 0.2s"
             onmouseover="this.style.color='var(--gold)'" onmouseout="this.style.color='rgba(245,237,228,0.35)'">Contact</a>
        </span>
      </div>
    </footer>`;
}
window.renderFooter = renderFooter;

/* ============================================================
   POST-RENDER HOOK — appelé après chaque changement de page
   ============================================================ */
function afterRender(container) {
  // Scroll reveal
  setTimeout(() => {
    setupReveal();
    // Cartes cliquables → modal produit
    initCardHoverDetails(container);
    // Accordéons
    initAccordions(container);
    // Compteurs animés
    animateCounters(container);
  }, 80);
}

/* ============================================================
   ROUTER — routes de la SPA
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {

  // Initialiser le panier (localStorage)
  Cart.init();

  // Initialiser la navbar
  initNavbar();

  // Initialiser les UI globaux (progress bar, back-to-top, WhatsApp)
  initGlobalUI();

  // Définir les routes
  const routes = {
    '/':            (el) => { renderHome(el);        afterRender(el); },
    '/menu':        (el) => { renderMenu(el);         afterRender(el); },
    '/commande':    (el) => { renderOrder(el);        afterRender(el); },
    '/reservation': (el) => { renderReservation(el);  afterRender(el); },
    '/galerie':     (el) => { renderGallery(el);      afterRender(el); },
    '/contact':     (el) => { renderContact(el);      afterRender(el); },
    '/faq':         (el) => { renderFaq(el);          afterRender(el); },
    '404':          (el) => { render404(el);          afterRender(el); },
  };

  // Créer le router
  window.router = new Router(routes);
  window.router.init();

  // Masquer le loader avec délai minimal pour l'animation
  setTimeout(() => {
    const loader = document.getElementById('loader');
    if (loader) loader.classList.add('hidden');
  }, 1900);

  // Fermer le cart drawer quand on navigue via le bouton checkout
  document.getElementById('checkoutBtn')?.addEventListener('click', () => {
    if (typeof closeCartDrawer === 'function') closeCartDrawer();
  });

});
