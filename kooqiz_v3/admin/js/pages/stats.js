/**
 * js/pages/stats.js — Page Statistiques détaillées
 */

const StatsPage = {
  _period: 'month',
  _year:   new Date().getFullYear(),
  _month:  new Date().getMonth() + 1,

  async render(container) {
    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-left">
          <h1>Statistiques</h1>
          <p>Analyse des performances et du chiffre d'affaires</p>
        </div>
        <div class="page-header-actions">
          <select class="filter-select" id="statPeriod">
            <option value="week">Cette semaine</option>
            <option value="month" selected>Ce mois</option>
            <option value="year">Cette année</option>
          </select>
          <input type="month" class="filter-select" id="statMonth"
            value="${this._year}-${String(this._month).padStart(2,'0')}" />
          <button class="btn btn-secondary" onclick="StatsPage.load()">
            <i class="fa-solid fa-rotate-right"></i>
          </button>
        </div>
      </div>

      <!-- KPIs Revenus -->
      <div class="kpi-grid" id="statsKpis">
        ${Array(4).fill(0).map(()=>`
          <div class="kpi-card"><div class="skeleton" style="height:80px"></div></div>`).join('')}
      </div>

      <!-- Graphiques -->
      <div class="dash-grid" style="margin-bottom:1.25rem">
        <div class="card">
          <div class="card-header">
            <h3><i class="fa-solid fa-chart-line"></i> Évolution du CA</h3>
          </div>
          <div class="chart-container" style="height:280px"><canvas id="statsRevChart"></canvas></div>
        </div>
        <div class="card">
          <div class="card-header">
            <h3><i class="fa-solid fa-truck"></i> Type de commandes</h3>
          </div>
          <div class="chart-container" style="height:280px"><canvas id="statsTypeChart"></canvas></div>
        </div>
      </div>

      <!-- Top produits détaillé -->
      <div class="card">
        <div class="card-header">
          <h3><i class="fa-solid fa-ranking-star"></i> Classement produits</h3>
          <select class="filter-select" id="statsDays" style="font-size:0.78rem;padding:0.35rem 0.75rem">
            <option value="7">7 jours</option>
            <option value="30" selected>30 jours</option>
            <option value="90">90 jours</option>
          </select>
        </div>
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead><tr><th>#</th><th>Produit</th><th>Catégorie</th><th>Qté vendue</th><th>CA généré</th><th>Moy/vente</th></tr></thead>
            <tbody id="statsProductsBody">
              <tr><td colspan="6" style="text-align:center;padding:2rem"><div class="spinner" style="margin:0 auto"></div></td></tr>
            </tbody>
          </table>
        </div>
      </div>`;

    document.getElementById('statPeriod')?.addEventListener('change', () => this.load());
    document.getElementById('statMonth')?.addEventListener('change', () => this.load());
    document.getElementById('statsDays')?.addEventListener('change', () => this.loadProducts());
    await this.load();
  },

  async load() {
    const period    = document.getElementById('statPeriod')?.value || 'month';
    const monthVal  = document.getElementById('statMonth')?.value  || `${this._year}-${String(this._month).padStart(2,'0')}`;
    const [y, m]    = monthVal.split('-');
    this._period    = period; this._year = parseInt(y); this._month = parseInt(m);

    try {
      const [rev, dash] = await Promise.all([
        AdminApiClient.stats.revenue(period, y, m),
        AdminApiClient.stats.dashboard(),
      ]);

      /* KPIs */
      document.getElementById('statsKpis').innerHTML = `
        <div class="kpi-card kpi-gold">
          <div class="kpi-header"><div class="kpi-icon"><i class="fa-solid fa-coins"></i></div></div>
          <div class="kpi-value">${fmtPrice(rev.totals?.revenue)}</div>
          <div class="kpi-label">CA sur la période</div>
        </div>
        <div class="kpi-card kpi-blue">
          <div class="kpi-header"><div class="kpi-icon"><i class="fa-solid fa-bag-shopping"></i></div></div>
          <div class="kpi-value">${rev.totals?.orders || 0}</div>
          <div class="kpi-label">Commandes totales</div>
        </div>
        <div class="kpi-card kpi-green">
          <div class="kpi-header"><div class="kpi-icon"><i class="fa-solid fa-receipt"></i></div></div>
          <div class="kpi-value">${fmtPrice(rev.totals?.orders ? Math.round(rev.totals.revenue / rev.totals.orders) : 0)}</div>
          <div class="kpi-label">Panier moyen</div>
        </div>
        <div class="kpi-card kpi-purple">
          <div class="kpi-header"><div class="kpi-icon"><i class="fa-solid fa-users"></i></div></div>
          <div class="kpi-value">${dash.totals?.clients || 0}</div>
          <div class="kpi-label">Clients inscrits</div>
        </div>`;

      /* Graphique CA */
      if (rev.data?.length) {
        AdminCharts.revenue('statsRevChart', rev.data.map(d=>d._id), rev.data.map(d=>d.revenue));
      }

      /* Graphique types livraison */
      if (dash.charts?.ordersByType?.length) {
        const TYPE_LABELS = { 'livraison':'Livraison','emporter':'Emporter','sur-place':'Sur place' };
        AdminCharts.donut('statsTypeChart',
          dash.charts.ordersByType.map(t=>TYPE_LABELS[t._id]||t._id),
          dash.charts.ordersByType.map(t=>t.count),
        );
      }

    } catch (err) { adminToast(err.message, 'error'); }
    await this.loadProducts();
  },

  async loadProducts() {
    const days = document.getElementById('statsDays')?.value || 30;
    const body = document.getElementById('statsProductsBody');
    if (!body) return;
    body.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:2rem"><div class="spinner" style="margin:0 auto"></div></td></tr>`;
    try {
      const res = await AdminApiClient.stats.products(days);
      const top = res.topProducts || [];
      if (!top.length) {
        body.innerHTML = `<tr><td colspan="6"><div class="empty-state" style="padding:2rem"><i class="fa-solid fa-chart-bar"></i><p>Pas de données sur cette période</p></div></td></tr>`;
        return;
      }
      body.innerHTML = top.map((p, i) => `
        <tr>
          <td><span class="top-product-rank rank-${i+1}">${i+1}</span></td>
          <td>
            <div style="display:flex;align-items:center;gap:0.75rem">
              <span style="font-size:1.4rem">${p.emoji||'🍽️'}</span>
              <span class="td-primary">${p.name}</span>
            </div>
          </td>
          <td style="font-size:0.82rem;color:var(--text-muted)">${p.category||'—'}</td>
          <td style="text-align:center">
            <span style="background:var(--gold-dim);color:var(--gold);padding:2px 10px;border-radius:10px;font-weight:600">${p.quantity}</span>
          </td>
          <td style="font-family:var(--font-display);color:var(--gold)">${fmtPrice(p.revenue)}</td>
          <td style="color:var(--text-secondary)">${fmtPrice(p.quantity ? Math.round(p.revenue/p.quantity) : 0)}</td>
        </tr>`).join('');
    } catch (err) { adminToast(err.message,'error'); }
  },
};

AdminRouter.register('stats', (el) => StatsPage.render(el));
window.StatsPage = StatsPage;


/* ============================================================
   js/pages/users.js — Gestion des clients
   ============================================================ */
const UsersPage = {
  _page: 1,

  async render(container) {
    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-left">
          <h1>Clients</h1>
          <p>Gérez les comptes clients enregistrés</p>
        </div>
      </div>

      <div class="filters-bar">
        <div class="search-input-wrap">
          <i class="fa-solid fa-magnifying-glass"></i>
          <input type="text" class="search-input" id="userSearch" placeholder="Nom, email…" />
        </div>
        <select class="filter-select" id="userRoleFilter">
          <option value="">Tous les rôles</option>
          <option value="client">Client</option>
          <option value="staff">Staff</option>
          <option value="admin">Admin</option>
        </select>
      </div>

      <div class="card">
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead><tr>
              <th>Utilisateur</th><th>Email</th><th>Téléphone</th>
              <th>Rôle</th><th>Statut</th><th>Inscrit le</th><th>Actions</th>
            </tr></thead>
            <tbody id="usersTableBody">
              <tr><td colspan="7" style="text-align:center;padding:3rem">
                <div class="spinner" style="margin:0 auto"></div>
              </td></tr>
            </tbody>
          </table>
        </div>
        <div class="pagination" id="usersPagination"></div>
      </div>`;

    document.getElementById('userSearch')?.addEventListener('input', debounce(()=>{this._page=1;this.load();},350));
    document.getElementById('userRoleFilter')?.addEventListener('change',()=>{this._page=1;this.load();});
    await this.load();
  },

  async load() {
    const search = document.getElementById('userSearch')?.value?.trim();
    const role   = document.getElementById('userRoleFilter')?.value;
    const f = { page: this._page, limit: 20 };
    if (search) f.search = search;
    if (role)   f.role   = role;

    const tbody = document.getElementById('usersTableBody');
    try {
      const { data, meta } = await AdminApiClient.users.list(f);
      this.renderTable(data||[], tbody);
      const pag = document.getElementById('usersPagination');
      if (pag && meta) pag.innerHTML = `
        <span>${meta.total} utilisateur${meta.total>1?'s':''}</span>
        <div class="pagination-btns">
          <button class="page-btn" ${meta.page<=1?'disabled':''} onclick="UsersPage.goPage(${meta.page-1})"><i class="fa-solid fa-chevron-left"></i></button>
          <button class="page-btn active">${meta.page}</button>
          <button class="page-btn" ${!meta.hasNext?'disabled':''} onclick="UsersPage.goPage(${meta.page+1})"><i class="fa-solid fa-chevron-right"></i></button>
        </div>
        <span>Page ${meta.page}/${meta.totalPages}</span>`;
    } catch (err) {
      if (tbody) tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:2rem;color:var(--red)">${err.message}</td></tr>`;
    }
  },

  renderTable(users, tbody) {
    if (!tbody) return;
    if (!users.length) {
      tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><i class="fa-solid fa-users"></i><h3>Aucun utilisateur</h3></div></td></tr>`;
      return;
    }
    const ROLE_BADGES = {
      admin: '<span class="badge badge-new">Admin</span>',
      staff: '<span class="badge badge-confirmed">Staff</span>',
      client:'<span style="font-size:0.78rem;color:var(--text-muted)">Client</span>',
    };
    tbody.innerHTML = users.map(u => `
      <tr>
        <td>
          <div style="display:flex;align-items:center;gap:0.75rem">
            <div class="user-avatar" style="width:32px;height:32px;font-size:0.82rem">${u.name?.[0]||'?'}</div>
            <span class="td-primary">${u.name}</span>
          </div>
        </td>
        <td style="color:var(--text-secondary);font-size:0.85rem">${u.email}</td>
        <td style="color:var(--text-muted);font-size:0.82rem">${u.phone||'—'}</td>
        <td>${ROLE_BADGES[u.role]||u.role}</td>
        <td>${u.isActive
          ? '<span class="badge badge-done">Actif</span>'
          : '<span class="badge badge-cancelled">Inactif</span>'}</td>
        <td style="font-size:0.78rem;color:var(--text-muted)">${fmtDate(u.createdAt)}</td>
        <td>
          <button class="btn btn-sm ${u.isActive?'btn-danger':'btn-success'}"
            onclick="UsersPage.toggle('${u._id}','${u.name}',${!u.isActive},this)">
            <i class="fa-solid ${u.isActive?'fa-ban':'fa-circle-check'}"></i>
            ${u.isActive?'Désactiver':'Activer'}
          </button>
        </td>
      </tr>`).join('');
  },

  async toggle(id, name, newState, btn) {
    adminConfirm(
      `${newState?'Activer':'Désactiver'} le compte de <strong>${name}</strong> ?`,
      async () => {
        try {
          await AdminApiClient.users.toggle(id);
          adminToast(`Compte ${newState?'activé':'désactivé'}`, 'success');
          this.load();
        } catch (err) { adminToast(err.message,'error'); }
      },
      { confirmText: newState?'Activer':'Désactiver', danger: !newState }
    );
  },

  goPage(p) { this._page = p; this.load(); },
};

AdminRouter.register('users', (el) => UsersPage.render(el));
window.UsersPage = UsersPage;
