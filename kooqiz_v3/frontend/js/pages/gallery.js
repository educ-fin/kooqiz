/**
 * gallery.js — Page Galerie & À propos
 */

function renderGallery(container) {
  const galleryItems = [
    { emoji: '🎂', label: 'Pâtisseries artisanales' },
    { emoji: '🧋', label: 'Bubble Tea signature' },
    { emoji: '🍕', label: 'Pizzas au four à bois' },
    { emoji: '🍗', label: 'Plats du terroir' },
    { emoji: '☕', label: 'Cafés & boissons' },
    { emoji: '🥞', label: 'Crêpes & Gaufres' },
  ];

  container.innerHTML = `
    <div id="gallery-page">
      <!-- About Hero -->
      <div class="about-hero">
        <div class="section-inner">
          <span class="section-label" style="color:var(--gold-light)">Notre histoire</span>
          <h1 class="section-title" style="color:var(--cream)">Bienvenue chez <em>Kooqiz</em></h1>
          <p>Un lieu où la gourmandise rencontre l'élégance, depuis plus de 12 ans au cœur de Cotonou.</p>
        </div>
      </div>

      <!-- Story -->
      <section style="padding:0">
        <div class="section-inner">
          <div class="about-story">
            <div class="story-visual reveal">
              <span>🏠</span>
              <div class="story-accent"></div>
            </div>
            <div class="story-text reveal">
              <span class="section-label">Notre passion</span>
              <h2>Une histoire de <em>saveurs</em> et d'amour</h2>
              <div class="gold-divider"></div>
              <p>
                Kooqiz est né d'une passion simple : offrir à Cotonou une expérience culinaire qui allie tradition africaine et techniques françaises. Fondé en 2012, notre restaurant-pâtisserie a grandi avec sa communauté.
              </p>
              <p>
                Chaque matin, notre équipe de pâtissiers prépare les viennoiseries et gâteaux maison. Nos cuisiniers sourcent les ingrédients frais auprès de producteurs locaux de confiance.
              </p>
              <p>
                Que vous veniez pour un bubble tea après-midi, un déjeuner en famille ou une commande de gâteau d'anniversaire personnalisé — nous mettons le même soin dans chaque préparation.
              </p>
              <a href="/menu" data-link class="btn btn-primary" style="margin-top:0.5rem">Découvrir notre menu</a>
            </div>
          </div>
        </div>
      </section>

      <!-- Values -->
      <section style="background:var(--cream);padding:5rem 0">
        <div class="section-inner">
          <div class="section-header center">
            <span class="section-label">Ce qui nous définit</span>
            <h2 class="section-title">Nos <em>valeurs</em></h2>
            <div class="gold-divider"></div>
          </div>
          <div class="values-grid">
            ${[
              { icon: 'fa-leaf', title: 'Produits Frais', text: 'Nous travaillons avec des producteurs locaux. Chaque ingrédient est sélectionné pour sa fraîcheur et sa qualité.' },
              { icon: 'fa-heart', title: 'Fait avec Amour', text: 'Chaque plat, chaque gâteau est préparé avec attention et passion. Nous mettons notre cœur dans tout ce que nous créons.' },
              { icon: 'fa-award', title: 'Excellence', text: 'Nos recettes sont perfectionnées depuis des années. Nous ne faisons aucun compromis sur la qualité.' },
            ].map(v => `
              <div class="value-card reveal">
                <div class="value-icon"><i class="fa-solid ${v.icon}"></i></div>
                <h4>${v.title}</h4>
                <p>${v.text}</p>
              </div>`).join('')}
          </div>
        </div>
      </section>

      <!-- Gallery -->
      <section style="padding:5rem 0">
        <div class="section-inner">
          <div class="section-header center">
            <span class="section-label">Galerie</span>
            <h2 class="section-title">Nos <em>créations</em></h2>
            <div class="gold-divider"></div>
            <p class="section-sub">Un aperçu de notre univers gourmand</p>
          </div>
          <div class="gallery-grid">
            ${galleryItems.map((item, i) => `
              <div class="gallery-item reveal" style="background:${getGalleryBg(i)};animation-delay:${i*0.1}s">
                <span>${item.emoji}</span>
                <div class="gallery-caption">${item.label}</div>
              </div>`).join('')}
          </div>
        </div>
      </section>

      <!-- Team -->
      <section style="background:var(--choco-deep);padding:5rem 0">
        <div class="section-inner">
          <div class="section-header center">
            <span class="section-label" style="color:var(--gold-light)">L'équipe</span>
            <h2 class="section-title" style="color:var(--cream)">Ceux qui font <em>Kooqiz</em></h2>
            <div class="gold-divider"></div>
            <p class="section-sub" style="color:rgba(245,237,228,0.6);margin:0 auto">
              Une équipe passionnée au service de votre plaisir gourmand
            </p>
          </div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:2rem">
            ${[
              { emoji: '👨‍🍳', name: 'Chef Amadou', role: 'Chef Cuisinier', desc: 'Formé à Paris, maître des saveurs africaines et françaises' },
              { emoji: '👩‍🍰', name: 'Fatima', role: 'Cheffe Pâtissière', desc: '10 ans d\'expérience, spécialiste macarons et bubble tea' },
              { emoji: '👨‍🍳', name: 'Kofi', role: 'Chef Pizzaiolo', desc: 'Authentique pizza napolitaine au four à bois depuis 2018' },
            ].map(m => `
              <div class="reveal" style="text-align:center;padding:2.5rem 1.5rem;background:rgba(245,237,228,0.05);border-radius:var(--radius-lg);border:1px solid rgba(201,168,76,0.15);transition:var(--transition)" 
                   onmouseover="this.style.background='rgba(201,168,76,0.1)'" 
                   onmouseout="this.style.background='rgba(245,237,228,0.05)'">
                <div style="font-size:4rem;margin-bottom:1rem">${m.emoji}</div>
                <h4 style="font-family:var(--font-display);font-size:1.3rem;color:var(--cream);margin-bottom:0.25rem">${m.name}</h4>
                <p style="font-size:0.75rem;color:var(--gold);letter-spacing:0.1em;text-transform:uppercase;font-weight:600;margin-bottom:0.75rem">${m.role}</p>
                <p style="font-size:0.85rem;color:rgba(245,237,228,0.6);line-height:1.7">${m.desc}</p>
              </div>`).join('')}
          </div>
        </div>
      </section>

      ${renderFooter()}
    </div>`;
}

function getGalleryBg(i) {
  const bgs = [
    'linear-gradient(135deg, #f9e4cc, #f0c99e)',
    'linear-gradient(135deg, #e8d5c4, #d4b896)',
    'linear-gradient(135deg, #f5e6d3, #e8c9a0)',
    'linear-gradient(135deg, #fdf0e6, #f5d5b0)',
    'linear-gradient(135deg, #eddecf, #d9bfa0)',
    'linear-gradient(135deg, #f2e4d8, #e0c5a8)',
  ];
  return bgs[i % bgs.length];
}

window.renderGallery = renderGallery;
