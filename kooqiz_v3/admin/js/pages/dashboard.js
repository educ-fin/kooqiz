/**
 * js/pages/dashboard.js
 */

async function renderDashboard(container) {
  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-left">
        <h1>Bonjour, <span class="gold">${AdminApiClient.getUser()?.name?.split(' ')[0] || 'Admin'}</span> 👋</h1>
        <p>${new Date().toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</p>
      </div>
      <div class="page-header-actions">
        <button class="btn btn-secondary" onclick="renderDashboard(document.getElementById('pageContent'))">
          <i class="fa-solid fa-rotate-right"></i> Actualiser
        </button>
      </div>
    </div>

    <!-- KPI Skeletons -->
    <div class="kpi-grid" id="kpiGrid">
      ${Array(4).fill(0).map(()=>`
        <div class="kpi-card">
          <div class="skeleton" style="height:40px;width:40px;border-radius:8px;margin-bottom:1rem"></div>
          <div class="skeleton" style="height:32px;width:60%;margin-bottom:0.5rem"></div>
          <div class="skeleton" style="height:14px;width:40%"></div>
        </div>`).join('')}
    </div>

    <!-- Charts row -->
    <div class="dash-grid">
      <div class="card">
        <div class="card-header">
          <h3><i class="fa-solid fa-chart-line"></i> Chiffre d'affaires — 7 derniers jours</h3>
          <div id="revTotal" style="font-family:var(--font-display);font-size:1.1rem;color:var(--gold)"></div>
        </div>
        <div class="chart-container" style="height:260px">
          <canvas id="chartRevenue"></canvas>
        </div>
      </div>
      <div class="card">
        <div class="card-header">
          <h3><i class="fa-solid fa-chart-pie"></i> Commandes par statut</h3>
        </div>
        <div class="chart-container" style="height:260px">
          <canvas id="chartStatus"></canvas>
        </div>
      </div>
    </div>

    <!-- Bottom row -->
    <div class="dash-grid-3">
      <!-- Top produits -->
      <div class="card">
        <div class="card-header">
          <h3><i class="fa-solid fa-trophy"></i> Top Produits</h3>
          <span style="font-size:0.72rem;color:var(--text-muted)">30 derniers jours</span>
        </div>
        <div class="card-body" id="topProductsContainer">
          ${Array(5).fill(0).map(()=>`
            <div class="top-product">
              <div class="skeleton" style="width:38px;height:38px;border-radius:8px;flex-shrink:0"></div>
              <div style="flex:1"><div class="skeleton" style="height:14px;width:70%;margin-bottom:6px"></div><div class="skeleton" style="height:11px;width:40%"></div></div>
            </div>`).join('')}
        </div>
      </div>

      <!-- Commandes récentes -->
      <div class="card">
        <div class="card-header">
          <h3><i class="fa-solid fa-bag-shopping"></i> Commandes récentes</h3>
          <button class="btn-link" onclick="AdminRouter.navigate('orders')">Voir tout</button>
        </div>
        <div class="card-body" id="recentOrdersContainer">
          <div style="display:flex;align-items:center;justify-content:center;padding:2rem">
            <div class="spinner"></div>
          </div>
        </div>
      </div>

      <!-- Réservations du jour -->
      <div class="card">
        <div class="card-header">
          <h3><i class="fa-regular fa-calendar"></i> Réservations du jour</h3>
          <button class="btn-link" onclick="AdminRouter.navigate('reservations')">Voir tout</button>
        </div>
        <div class="card-body" id="todayResContainer">
          <div style="display:flex;align-items:center;justify-content:center;padding:2rem">
            <div class="spinner"></div>
          </div>
        </div>
      </div>
    </div>`;

  /* ---- Charger les données ---- */
  try {
    const [dash, orders, reservations] = await Promise.all([
      AdminApiClient.stats.dashboard(),
      AdminApiClient.orders.list({ limit: 5, sort: '-createdAt' }),
      AdminApiClient.reservations.list({
        date:  new Date().toISOString().slice(0,10),
        limit: 5,
      }),
    ]);

    /* KPIs */
    document.getElementById('kpiGrid').innerHTML = `
      <div class="kpi-card kpi-gold">
        <div class="kpi-header">
          <div class="kpi-icon"><i class="fa-solid fa-coins"></i></div>
          ${dash.today?.revenue > 0 ? '<span class="kpi-trend up"><i class="fa-solid fa-arrow-trend-up"></i></span>' : '<span class="kpi-trend neu">—</span>'}
        </div>
        <div class="kpi-value">${fmtPrice(dash.today?.revenue)}</div>
        <div class="kpi-label">CA aujourd'hui</div>
      </div>
      <div class="kpi-card kpi-blue">
        <div class="kpi-header">
          <div class="kpi-icon"><i class="fa-solid fa-bag-shopping"></i></div>
          <span class="kpi-trend ${dash.active?.orders > 0 ? 'up' : 'neu'}">${dash.active?.orders || 0} actives</span>
        </div>
        <div class="kpi-value">${dash.today?.orders || 0}</div>
        <div class="kpi-label">Commandes aujourd'hui</div>
      </div>
      <div class="kpi-card kpi-green">
        <div class="kpi-header">
          <div class="kpi-icon"><i class="fa-regular fa-calendar-check"></i></div>
          <span class="kpi-trend ${dash.active?.reservations > 0 ? 'up' : 'neu'}">${dash.active?.reservations || 0} en attente</span>
        </div>
        <div class="kpi-value">${dash.today?.reservations || 0}</div>
        <div class="kpi-label">Réservations aujourd'hui</div>
      </div>
      <div class="kpi-card kpi-orange">
        <div class="kpi-header">
          <div class="kpi-icon"><i class="fa-solid fa-chart-line"></i></div>
          ${dash.month?.revenueVariation
            ? `<span class="kpi-trend ${dash.month.revenueVariation.startsWith('+') ? 'up' : 'down'}">${dash.month.revenueVariation}</span>`
            : '<span class="kpi-trend neu">—</span>'}
        </div>
        <div class="kpi-value">${fmtPrice(dash.month?.revenue)}</div>
        <div class="kpi-label">CA ce mois</div>
      </div>`;

    /* Graphique CA 7 jours */
    if (dash.charts?.last7Days) {
      const days = dash.charts.last7Days;
      AdminCharts.revenue('chartRevenue', days.map(d=>d.label), days.map(d=>d.revenue));
      const total = days.reduce((s,d)=>s+d.revenue,0);
      const revEl = document.getElementById('revTotal');
      if (revEl) revEl.textContent = fmtPrice(total);
    }

    /* Graphique statuts */
    if (dash.charts?.ordersByStatus?.length) {
      const STATUS_LABELS = {
        'en-attente':'En attente','confirmee':'Confirmée',
        'en-preparation':'Préparation','prete':'Prête',
        'en-livraison':'Livraison','livree':'Livrée','annulee':'Annulée',
      };
      AdminCharts.donut('chartStatus',
        dash.charts.ordersByStatus.map(s => STATUS_LABELS[s._id] || s._id),
        dash.charts.ordersByStatus.map(s => s.count)
      );
    }

    /* Top produits */
    const topEl = document.getElementById('topProductsContainer');
    if (topEl) {
      if (dash.topProducts?.length) {
        topEl.innerHTML = dash.topProducts.slice(0,5).map((p, i) => `
          <div class="top-product">
            <div class="top-product-rank rank-${i+1}">${i+1}</div>
            <div class="top-product-emoji">${p.emoji || '🍽️'}</div>
            <div class="top-product-info">
              <div class="top-product-name">${p.name}</div>
              <div class="top-product-cat">${p.quantity} commandes</div>
            </div>
            <div class="top-product-val">${fmtPrice(p.revenue)}</div>
          </div>`).join('');
      } else {
        topEl.innerHTML = '<div class="empty-state" style="padding:1.5rem"><i class="fa-solid fa-chart-bar"></i><p>Pas encore de données</p></div>';
      }
    }

    /* Commandes récentes */
    const ordEl = document.getElementById('recentOrdersContainer');
    if (ordEl) {
      const list = orders?.data || [];
      if (list.length) {
        ordEl.innerHTML = list.map(o => `
          <div class="activity-item" style="cursor:pointer" onclick="AdminRouter.navigate('orders')">
            <div class="activity-icon" style="background:var(--gold-dim);color:var(--gold)">
              <i class="fa-solid fa-bag-shopping"></i>
            </div>
            <div class="activity-text">
              <strong>${o.orderNumber}</strong>
              <p>${o.customer?.name} · ${fmtPrice(o.total)}</p>
            </div>
            <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px">
              ${orderStatusBadge(o.status)}
              <span class="activity-time">${fmtRelative(o.createdAt)}</span>
            </div>
          </div>`).join('');
      } else {
        ordEl.innerHTML = '<div class="empty-state" style="padding:1.5rem"><i class="fa-solid fa-bag-shopping"></i><p>Aucune commande aujourd\'hui</p></div>';
      }
    }

    /* Réservations du jour */
    const resEl = document.getElementById('todayResContainer');
    if (resEl) {
      const list = reservations?.data || [];
      if (list.length) {
        resEl.innerHTML = list.map(r => `
          <div class="activity-item" style="cursor:pointer" onclick="AdminRouter.navigate('reservations')">
            <div class="activity-icon" style="background:var(--blue-dim);color:var(--blue)">
              <i class="fa-regular fa-calendar"></i>
            </div>
            <div class="activity-text">
              <strong>${r.customer?.name}</strong>
              <p>${r.time} · ${r.guests} pers. ${r.occasion !== 'aucune' ? '· ' + r.occasion : ''}</p>
            </div>
            <div>${resStatusBadge(r.status)}</div>
          </div>`).join('');
      } else {
        resEl.innerHTML = '<div class="empty-state" style="padding:1.5rem"><i class="fa-regular fa-calendar"></i><p>Aucune réservation aujourd\'hui</p></div>';
      }
    }

  } catch (err) {
    document.getElementById('kpiGrid').innerHTML = `
      <div style="grid-column:1/-1;padding:2rem;text-align:center;color:var(--red)">
        <i class="fa-solid fa-triangle-exclamation" style="font-size:2rem;margin-bottom:0.75rem;display:block"></i>
        <strong>Erreur de chargement</strong><br>
        <span style="font-size:0.85rem;color:var(--text-muted)">${err.message}</span>
      </div>`;
  }
}

AdminRouter.register('dashboard', renderDashboard);
window.renderDashboard = renderDashboard;
