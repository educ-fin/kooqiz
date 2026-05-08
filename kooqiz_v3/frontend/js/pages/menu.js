/**
 * menu.js — Page Menu Kooqiz
 * Catégories dynamiques, filtres, recherche live, modal produit
 */

function renderMenu(container) {
  container.innerHTML = `
    <div id="menu-page">

      <!-- Hero menu -->
      <div class="menu-hero">
        <div class="section-inner" style="text-align:center">
          <span class="section-label" style="color:var(--gold-light)">
            <i class="fa-solid fa-utensils" style="margin-right:0.4rem"></i>
            ${MENU_DATA.categories.length} catégories &bull; ${MENU_DATA.categories.reduce((s,c)=>s+c.items.length,0)} plats
          </span>
          <h1 class="section-title" style="color:var(--cream)">Notre <em>Menu</em></h1>
          <div class="gold-divider" style="margin:1rem auto 1rem"></div>
          <p class="section-sub" style="color:rgba(245,237,228,0.65);margin:0 auto">
            Des saveurs authentiques, préparées avec des produits frais et du savoir-faire artisanal.
            Cliquez sur un plat pour en savoir plus.
          </p>
        </div>
      </div>

      <!-- Sticky Controls -->
      <div class="menu-controls" id="menuControls">
        <div class="menu-controls-inner">
          <div class="search-box">
            <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
            <input type="text" id="menuSearch" placeholder="Rechercher un plat, une boisson…"
              autocomplete="off" aria-label="Rechercher dans le menu" />
            <button class="search-clear" id="searchClear" aria-label="Effacer la recherche" style="display:none">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
          <div class="filter-tabs" id="filterTabs" role="tablist" aria-label="Filtrer par catégorie">
            <button class="filter-tab active" data-cat="all" role="tab" aria-selected="true">
              <i class="fa-solid fa-border-all" style="font-size:0.8rem"></i>
              Tout
            </button>
            ${MENU_DATA.categories.map(cat => `
              <button class="filter-tab" data-cat="${cat.id}" role="tab" aria-selected="false">
                ${cat.icon} ${cat.name}
              </button>`).join('')}
          </div>
        </div>
      </div>

      <!-- Menu Content -->
      <div class="menu-content">
        <div class="section-inner" id="menuGrid" role="region" aria-live="polite" aria-label="Résultats du menu">
          <!-- Injecté dynamiquement -->
        </div>
      </div>

      ${renderFooter()}
    </div>`;

  let activeFilter = 'all';
  let searchQuery  = '';

  /* ---- Rendu de la grille ---- */
  function renderMenuGrid() {
    const grid = document.getElementById('menuGrid');
    if (!grid) return;

    const cats = MENU_DATA.categories.filter(cat =>
      activeFilter === 'all' || cat.id === activeFilter
    );

    let totalResults = 0;
    const sections = [];

    cats.forEach(cat => {
      const items = cat.items.filter(item => {
        if (!searchQuery) return true;
        const q = searchQuery.toLowerCase();
        return item.name.toLowerCase().includes(q)
            || item.desc.toLowerCase().includes(q)
            || cat.name.toLowerCase().includes(q);
      });
      if (!items.length) return;
      totalResults += items.length;
      sections.push({ cat, items });
    });

    if (!totalResults) {
      grid.innerHTML = `
        <div class="no-results" role="status">
          <i class="fa-solid fa-face-sad-tear" aria-hidden="true"></i>
          <h3>Aucun résultat</h3>
          <p>Aucun plat ne correspond à "<strong>${searchQuery}</strong>"</p>
          <button class="btn btn-dark btn-sm" onclick="document.getElementById('menuSearch').value='';document.getElementById('menuSearch').dispatchEvent(new Event('input'))">
            Réinitialiser la recherche
          </button>
        </div>`;
      return;
    }

    grid.innerHTML = sections.map(({ cat, items }) => `
      <div class="menu-category-section reveal" id="cat-${cat.id}">
        <div class="menu-cat-header">
          <div>
            <h2 class="menu-category-title">
              <span class="cat-icon" aria-hidden="true">${cat.icon}</span>
              ${cat.name}
            </h2>
            <p class="menu-category-desc">${cat.description}</p>
          </div>
          <span class="menu-category-count chip chip-gold">${items.length} article${items.length>1?'s':''}</span>
        </div>
        <div class="products-grid stagger-children">
          ${items.map(item => createProductCard(item, cat.name)).join('')}
        </div>
      </div>`).join('');

    setTimeout(() => {
      setupReveal();
      init3DCardEffects(grid);
      initCardHoverDetails(grid);
    }, 60);
  }

  /* ---- Filtre par catégorie ---- */
  document.getElementById('filterTabs')?.addEventListener('click', (e) => {
    const btn = e.target.closest('.filter-tab');
    if (!btn) return;
    document.querySelectorAll('.filter-tab').forEach(t => {
      t.classList.remove('active');
      t.setAttribute('aria-selected', 'false');
    });
    btn.classList.add('active');
    btn.setAttribute('aria-selected', 'true');
    activeFilter = btn.dataset.cat;

    // Smooth scroll to category if specific
    if (activeFilter !== 'all') {
      renderMenuGrid();
      setTimeout(() => {
        const sec = document.getElementById(`cat-${activeFilter}`);
        if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    } else {
      renderMenuGrid();
    }
  });

  /* ---- Recherche live avec debounce ---- */
  const searchInput = document.getElementById('menuSearch');
  const clearBtn    = document.getElementById('searchClear');

  searchInput?.addEventListener('input', debounce((e) => {
    searchQuery = e.target.value.trim();
    clearBtn && (clearBtn.style.display = searchQuery ? 'flex' : 'none');
    renderMenuGrid();
  }, 280));

  clearBtn?.addEventListener('click', () => {
    if (searchInput) searchInput.value = '';
    searchQuery = '';
    clearBtn.style.display = 'none';
    searchInput?.focus();
    renderMenuGrid();
  });

  // Premier rendu
  renderMenuGrid();
}

window.renderMenu = renderMenu;
