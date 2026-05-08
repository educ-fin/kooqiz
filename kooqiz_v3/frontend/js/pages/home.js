/**
 * home.js — Page d'Accueil Kooqiz
 * Hero 3D + stats animées + best-sellers + CTA + bubble tea showcase
 */

function renderHome(container) {
  // Sélectionner les best-sellers depuis toutes les catégories
  const bestSellers = [];
  MENU_DATA.categories.forEach(cat => {
    cat.items
      .filter(i => i.badge === 'Populaire' || i.badge === 'Best-seller'
               || i.badge === 'Incontournable' || i.badge === 'N°1'
               || i.badge === 'Signature')
      .forEach(item => bestSellers.push({ ...item, categoryName: cat.name }));
  });
  const featured = bestSellers.slice(0, 8);

  // Bubble tea items
  const btItems = MENU_DATA.categories.find(c => c.id === 'bubble-tea')?.items || [];
  // Patisseries spotlight
  const ptItems = MENU_DATA.categories.find(c => c.id === 'patisseries')?.items.slice(0,3) || [];

  container.innerHTML = `

    <!-- ====== HERO ====== -->
    <section id="hero" aria-label="Bienvenue chez Kooqiz">
      <canvas id="hero-canvas" aria-hidden="true"></canvas>
      <div class="hero-overlay" aria-hidden="true"></div>
      <div class="hero-content">
        <span class="hero-eyebrow">
          <i class="fa-solid fa-location-dot" style="margin-right:0.4rem;font-size:0.7rem"></i>
          Restaurant & Pâtisserie — Cotonou, Bénin
        </span>
        <h1 class="hero-title">
          L'art de<br><em>bien manger</em>
        </h1>
        <p class="hero-sub">
          Saveurs authentiques, pâtisseries artisanales et bubble teas signature. 
          Un cadre chaleureux, une cuisine du cœur.
        </p>
        <div class="hero-actions">
          <a href="/menu" data-link class="btn btn-primary">
            <i class="fa-solid fa-utensils" aria-hidden="true"></i>
            Explorer le menu
          </a>
          <a href="/reservation" data-link class="btn btn-outline">
            <i class="fa-regular fa-calendar" aria-hidden="true"></i>
            Réserver une table
          </a>
        </div>

        <!-- Hero badges flottants -->
        <div class="hero-badges" aria-hidden="true">
          <div class="hero-badge float-badge" style="animation-delay:0s">
            <span class="stars">★★★★★</span>
            <span>4.9 Google</span>
          </div>
          <div class="hero-badge float-badge" style="animation-delay:1s">
            <i class="fa-solid fa-truck-fast"></i>
            <span>Livraison rapide</span>
          </div>
          <div class="hero-badge float-badge" style="animation-delay:2s">
            <i class="fa-solid fa-leaf"></i>
            <span>Produits frais</span>
          </div>
        </div>
      </div>
      <div class="hero-scroll" aria-hidden="true">
        <div class="scroll-line"></div>
        <span>Découvrir</span>
      </div>
    </section>

    <!-- ====== STATS BAND ====== -->
    <div class="stats-band">
      <div class="stats-inner">
        ${[
          { val: 12,  suffix: '+', label: 'Années d\'expérience', icon: 'fa-award' },
          { val: 80,  suffix: '+', label: 'Plats au menu',        icon: 'fa-utensils' },
          { val: 200, suffix: '+', label: 'Clients par jour',     icon: 'fa-users' },
          { val: 4.9, suffix: '★', label: 'Note Google',          icon: 'fa-star' },
        ].map(s => `
          <div class="stat-item reveal">
            <i class="fa-solid ${s.icon}" style="color:var(--gold);font-size:1.1rem;margin-bottom:0.5rem;display:block"></i>
            <div class="stat-value" data-count="${s.val}" data-suffix="${s.suffix}">0${s.suffix}</div>
            <div class="stat-label">${s.label}</div>
          </div>`).join('')}
      </div>
    </div>

    <!-- ====== BEST-SELLERS ====== -->
    <section id="best-sellers" aria-labelledby="bestsellers-title">
      <div class="section-inner">
        <div class="section-header">
          <span class="section-label">Nos Incontournables</span>
          <h2 class="section-title" id="bestsellers-title">Coups de <em>cœur</em></h2>
          <div class="gold-divider"></div>
          <p class="section-sub">Des créations qui ont conquis nos habitués, revisitées chaque saison avec amour et passion.</p>
        </div>
        <div class="products-grid stagger-children" id="bestSellersGrid">
          ${featured.map(item => createProductCard(item, item.categoryName)).join('')}
        </div>
        <div style="text-align:center;margin-top:3rem">
          <a href="/menu" data-link class="btn btn-dark">
            Voir tout le menu
            <i class="fa-solid fa-arrow-right" style="margin-left:0.5rem"></i>
          </a>
        </div>
      </div>
    </section>

    <!-- ====== BUBBLE TEA SHOWCASE ====== -->
    <section class="bt-showcase" aria-labelledby="bt-title">
      <div class="section-inner">
        <div class="bt-layout">
          <div class="bt-visual reveal" aria-hidden="true">
            <div class="bt-visual-inner">
              <div style="font-size:7rem;line-height:1;margin-bottom:1rem;animation:floatBadge 3s ease-in-out infinite">🧋</div>
              <div class="bt-visual-rings">
                <div class="bt-ring bt-ring-1"></div>
                <div class="bt-ring bt-ring-2"></div>
                <div class="bt-ring bt-ring-3"></div>
              </div>
            </div>
            <!-- Mini cards -->
            <div class="bt-mini-grid" id="btMiniGrid">
              ${btItems.slice(0,4).map(item => `
                <div class="bt-mini-card hover-lift"
                     data-id="${item.id}" data-cat="Bubble Tea"
                     style="cursor:pointer" tabindex="0" role="button"
                     aria-label="Voir ${item.name}">
                  <div style="font-size:1.8rem;margin-bottom:0.35rem">${item.emoji}</div>
                  <div class="bt-mini-name">${item.name}</div>
                  <div class="bt-mini-price">${formatPrice(item.price)}</div>
                </div>`).join('')}
            </div>
          </div>
          <div class="bt-text reveal" data-delay="120">
            <span class="section-label">Notre Spécialité</span>
            <h2 class="section-title">Bubble Tea<br><em>Signature</em></h2>
            <div class="gold-divider"></div>
            <p style="color:var(--text-light);line-height:1.9;margin-bottom:1rem;font-size:0.97rem">
              Nos bubble teas sont préparés minute avec des perles de tapioca maison, 
              des thés d'exception soigneusement sélectionnés et des laits frais de qualité.
            </p>
            <p style="color:var(--text-light);line-height:1.9;margin-bottom:2rem;font-size:0.97rem">
              Chaque sip est une explosion de saveurs — doux, frais, onctueux. 
              Disponibles en version chaude ou glacée, avec ou sans lactose.
            </p>
            <div style="display:flex;gap:1rem;flex-wrap:wrap">
              <a href="/menu" data-link class="btn btn-primary">Voir toutes les saveurs</a>
              <a href="/commande" data-link class="btn btn-dark">Commander maintenant</a>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ====== PATISSERIES SPOTLIGHT ====== -->
    <section style="background:var(--cream);padding:6rem 0" aria-labelledby="pt-title">
      <div class="section-inner">
        <div class="section-header center">
          <span class="section-label">Fait Maison</span>
          <h2 class="section-title" id="pt-title">Nos <em>Pâtisseries</em></h2>
          <div class="gold-divider"></div>
          <p class="section-sub">Chaque matin, nos pâtissiers préparent avec amour des créations sucrées d'exception.</p>
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:2rem" class="stagger-children">
          ${ptItems.map(item => createProductCard(item, 'Pâtisseries')).join('')}
        </div>
        <div style="text-align:center;margin-top:2.5rem">
          <a href="/menu" data-link class="btn btn-outline" style="color:var(--choco-dark);border-color:var(--cream-dark)">
            Voir toutes les pâtisseries
          </a>
        </div>
      </div>
    </section>

    <!-- ====== TESTIMONIALS ====== -->
    <section class="testimonials-section" aria-labelledby="testi-title">
      <div class="section-inner">
        <div class="section-header center">
          <span class="section-label">Avis Clients</span>
          <h2 class="section-title" id="testi-title">Ce qu'ils <em>disent</em></h2>
          <div class="gold-divider"></div>
        </div>
        <div class="testimonials-grid stagger-children">
          ${[
            { name: 'Aminata K.', role: 'Cliente fidèle', text: 'Le bubble tea taro est absolument divin. Je viens chaque semaine et l\'accueil est toujours aussi chaleureux. Kooqiz, c\'est ma deuxième maison !', stars: 5 },
            { name: 'Jean-Paul M.', role: 'Entrepreneur', text: 'J\'organise tous mes déjeuners d\'affaires ici. La cuisine est excellente, le cadre raffiné et le service impeccable. Je recommande vivement.', stars: 5 },
            { name: 'Fatoumata D.', role: 'Blogueuse food', text: 'Le fondant chocolat est une véritable révélation. La croûte craquante, le cœur coulant… une maîtrise parfaite de la pâtisserie française en Afrique.', stars: 5 },
          ].map(t => `
            <div class="testi-card reveal">
              <div class="testi-stars">${'★'.repeat(t.stars)}</div>
              <p class="testi-text">"${t.text}"</p>
              <div class="testi-author">
                <div class="testi-avatar">${t.name[0]}</div>
                <div>
                  <div class="testi-name">${t.name}</div>
                  <div class="testi-role">${t.role}</div>
                </div>
              </div>
            </div>`).join('')}
        </div>
      </div>
    </section>

    <!-- ====== CTA BAND ====== -->
    <section id="cta-band" aria-label="Appel à l'action">
      <div class="section-inner" style="position:relative;z-index:1;text-align:center">
        <span class="section-label" style="color:var(--gold-light)">Réservation & Commande</span>
        <h2 class="section-title" style="color:var(--cream);max-width:640px;margin:0 auto 1rem">
          Prêt pour une expérience <em>inoubliable</em> ?
        </h2>
        <p class="section-sub" style="color:rgba(245,237,228,0.6);margin:0 auto 2.5rem">
          Réservez votre table ou commandez directement en ligne. Livraison rapide sur Cotonou.
        </p>
        <div style="display:flex;gap:1rem;justify-content:center;flex-wrap:wrap">
          <a href="/reservation" data-link class="btn btn-primary" style="font-size:0.9rem;padding:0.85rem 2.25rem">
            <i class="fa-regular fa-calendar-check"></i>
            Réserver une table
          </a>
          <a href="/commande" data-link class="btn btn-outline" style="font-size:0.9rem;padding:0.85rem 2.25rem">
            <i class="fa-solid fa-bag-shopping"></i>
            Commander en ligne
          </a>
        </div>
      </div>
    </section>

    ${renderFooter()}
  `;

  // Lancer la scène Three.js après insertion DOM
  setTimeout(() => {
    window._hero3DCleanup = initHero3D('hero-canvas');
  }, 50);

  // Gestionnaire clicks bt-mini-cards (data-id approach, pas de JSON inline)
  setTimeout(() => {
    const btGrid = document.getElementById('btMiniGrid');
    if (btGrid) {
      btGrid.addEventListener('click', (e) => {
        const card = e.target.closest('[data-id]');
        if (!card) return;
        const id  = card.dataset.id;
        const cat = card.dataset.cat || 'Bubble Tea';
        let found = null;
        MENU_DATA.categories.forEach(c => {
          const item = c.items.find(i => i.id === id);
          if (item) found = item;
        });
        if (found) Modal.openProduct(found, cat);
      });
      // Keyboard support
      btGrid.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.target.closest('[data-id]')?.click();
        }
      });
    }
  }, 80);
}

window.renderHome = renderHome;
