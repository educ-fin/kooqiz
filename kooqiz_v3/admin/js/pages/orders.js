/**
 * js/pages/orders.js
 * Gestion des commandes — liste, filtres, changement de statut, détail
 */

const OrdersPage = {
  _page:    1,
  _filters: {},
  _total:   0,

  async render(container) {
    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-left">
          <h1>Commandes</h1>
          <p>Gérez et suivez toutes les commandes en temps réel</p>
        </div>
        <div class="page-header-actions">
          <button class="btn btn-secondary" onclick="OrdersPage.load()">
            <i class="fa-solid fa-rotate-right"></i> Actualiser
          </button>
        </div>
      </div>

      <!-- Filtres -->
      <div class="filters-bar">
        <div class="search-input-wrap">
          <i class="fa-solid fa-magnifying-glass"></i>
          <input type="text" class="search-input" id="orderSearch"
            placeholder="N° commande, client, téléphone…" />
        </div>
        <select class="filter-select" id="orderStatusFilter">
          <option value="">Tous les statuts</option>
          <option value="en-attente">En attente</option>
          <option value="confirmee">Confirmée</option>
          <option value="en-preparation">En préparation</option>
          <option value="prete">Prête</option>
          <option value="en-livraison">En livraison</option>
          <option value="livree">Livrée</option>
          <option value="annulee">Annulée</option>
        </select>
        <select class="filter-select" id="orderSourceFilter">
          <option value="">Toutes les sources</option>
          <option value="web">Web</option>
          <option value="whatsapp">WhatsApp</option>
          <option value="telephone">Téléphone</option>
          <option value="sur-place">Sur place</option>
        </select>
        <input type="date" class="filter-select" id="orderDateFilter"
          title="Filtrer par date" />
      </div>

      <!-- Table -->
      <div class="card">
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th>N° Commande</th>
                <th>Client</th>
                <th>Articles</th>
                <th>Total</th>
                <th>Type</th>
                <th>Source</th>
                <th>Statut</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="ordersTableBody">
              <tr><td colspan="9" style="text-align:center;padding:3rem">
                <div class="spinner" style="margin:0 auto"></div>
              </td></tr>
            </tbody>
          </table>
        </div>
        <div class="pagination" id="ordersPagination"></div>
      </div>`;

    /* Événements filtres */
    const debouncedSearch = debounce(() => { this._page = 1; this.load(); }, 350);
    document.getElementById('orderSearch')?.addEventListener('input', debouncedSearch);
    document.getElementById('orderStatusFilter')?.addEventListener('change', () => { this._page = 1; this.load(); });
    document.getElementById('orderSourceFilter')?.addEventListener('change', () => { this._page = 1; this.load(); });
    document.getElementById('orderDateFilter')?.addEventListener('change', () => { this._page = 1; this.load(); });

    await this.load();
  },

  async load() {
    const search = document.getElementById('orderSearch')?.value?.trim();
    const status = document.getElementById('orderStatusFilter')?.value;
    const source = document.getElementById('orderSourceFilter')?.value;
    const date   = document.getElementById('orderDateFilter')?.value;

    const filters = { page: this._page, limit: 15 };
    if (search) filters.search = search;
    if (status) filters.status = status;
    if (source) filters.source = source;
    if (date)   filters.dateFrom = date, filters.dateTo = date;

    const tbody = document.getElementById('ordersTableBody');
    if (tbody) tbody.innerHTML = `<tr><td colspan="9" style="text-align:center;padding:2rem"><div class="spinner" style="margin:0 auto"></div></td></tr>`;

    try {
      const { data, meta } = await AdminApiClient.orders.list(filters);
      this._total = meta?.total || 0;
      this.renderTable(data || []);
      this.renderPagination(meta);
    } catch (err) {
      if (tbody) tbody.innerHTML = `<tr><td colspan="9" style="text-align:center;padding:2rem;color:var(--red)">${err.message}</td></tr>`;
    }
  },

  renderTable(orders) {
    const tbody = document.getElementById('ordersTableBody');
    if (!tbody) return;
    if (!orders.length) {
      tbody.innerHTML = `<tr><td colspan="9"><div class="empty-state">
        <i class="fa-solid fa-bag-shopping"></i>
        <h3>Aucune commande</h3>
        <p>Modifiez les filtres pour en trouver</p>
      </div></td></tr>`;
      return;
    }

    const DELIVERY_LABELS = { 'livraison':'Livraison','emporter':'À emporter','sur-place':'Sur place' };
    const SOURCE_LABELS   = { 'web':'Web','whatsapp':'WhatsApp','telephone':'Tél.','sur-place':'Place' };

    tbody.innerHTML = orders.map(o => `
      <tr>
        <td><span class="td-mono">${o.orderNumber}</span></td>
        <td>
          <div class="td-primary">${o.customer?.name}</div>
          <div style="font-size:0.72rem;color:var(--text-muted)">${o.customer?.phone}</div>
        </td>
        <td style="text-align:center">
          <span style="background:var(--bg-hover);padding:2px 10px;border-radius:10px;font-size:0.78rem">
            ${o.itemCount || o.items?.length || '—'}
          </span>
        </td>
        <td><span class="td-primary">${fmtPrice(o.total)}</span></td>
        <td style="font-size:0.78rem;color:var(--text-secondary)">${DELIVERY_LABELS[o.delivery?.type] || '—'}</td>
        <td style="font-size:0.78rem;color:var(--text-muted)">${SOURCE_LABELS[o.source] || o.source || '—'}</td>
        <td>${orderStatusBadge(o.status)}</td>
        <td style="font-size:0.78rem;color:var(--text-muted);white-space:nowrap">${fmtDateTime(o.createdAt)}</td>
        <td>
          <div style="display:flex;gap:0.4rem">
            <button class="btn btn-secondary btn-sm" onclick="OrdersPage.openDetail('${o._id}')" title="Voir détail">
              <i class="fa-solid fa-eye"></i>
            </button>
            <button class="btn btn-secondary btn-sm" onclick="OrdersPage.openStatusModal('${o._id}','${o.status}','${o.orderNumber}')" title="Changer statut">
              <i class="fa-solid fa-pen-to-square"></i>
            </button>
          </div>
        </td>
      </tr>`).join('');
  },

  renderPagination(meta) {
    const el = document.getElementById('ordersPagination');
    if (!el || !meta) return;
    el.innerHTML = `
      <span>${meta.total} commande${meta.total > 1 ? 's' : ''}</span>
      <div class="pagination-btns">
        <button class="page-btn" ${meta.page <= 1 ? 'disabled' : ''} onclick="OrdersPage.goPage(${meta.page-1})">
          <i class="fa-solid fa-chevron-left"></i>
        </button>
        <button class="page-btn active">${meta.page}</button>
        <button class="page-btn" ${!meta.hasNext ? 'disabled' : ''} onclick="OrdersPage.goPage(${meta.page+1})">
          <i class="fa-solid fa-chevron-right"></i>
        </button>
      </div>
      <span>Page ${meta.page} / ${meta.totalPages}</span>`;
  },

  goPage(p) { this._page = p; this.load(); },

  /* ---- Détail commande ---- */
  async openDetail(id) {
    AdminModal.open({
      title: 'Détail commande', size: 'modal-lg', icon: 'fa-bag-shopping',
      body:  '<div style="text-align:center;padding:2rem"><div class="spinner" style="margin:0 auto"></div></div>',
    });
    try {
      const o = await AdminApiClient.orders.get(id);
      const oid = o._id; const ostatus = o.status; const onum = o.orderNumber;
      const DELIVERY_LABELS = { 'livraison':'Livraison à domicile','emporter':'À emporter','sur-place':'Sur place' };

      const itemsHTML = (o.items || []).map(function(item) {
        return '<div style="display:flex;align-items:center;gap:0.85rem;padding:0.85rem 1rem;border-bottom:1px solid var(--border)">' +
          '<span style="font-size:1.5rem">' + (item.emoji || '🍽️') + '</span>' +
          '<div style="flex:1"><div style="font-weight:500;font-size:0.9rem">' + item.name + '</div>' +
          (item.note ? '<div style="font-size:0.75rem;color:var(--text-muted)">Note: ' + item.note + '</div>' : '') +
          '</div>' +
          '<div style="text-align:right">' +
          '<div style="font-size:0.82rem;color:var(--text-muted)">x' + item.quantity + '</div>' +
          '<div style="font-family:var(--font-display);color:var(--gold)">' + fmtPrice(item.price * item.quantity) + '</div>' +
          '</div></div>';
      }).join('');

      const historyHTML = (o.statusHistory || []).map(function(h) {
        return '<div class="timeline-step">' +
          '<div class="timeline-dot done"><i class="fa-solid fa-check" style="font-size:0.65rem"></i></div>' +
          '<div class="timeline-info">' +
          '<div class="timeline-label">' + orderStatusBadge(h.status) + '</div>' +
          '<div class="timeline-time">' + fmtDateTime(h.updatedAt) + '</div>' +
          '</div></div>';
      }).join('');

      const bodyHTML =
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:1.5rem">' +
          '<div><p class="form-label">Client</p>' +
          '<div style="background:var(--bg-surface);border-radius:8px;padding:1rem">' +
          '<div style="font-weight:600;margin-bottom:0.25rem">' + o.customer.name + '</div>' +
          '<div style="font-size:0.85rem;color:var(--text-muted)">' + o.customer.phone + '</div>' +
          (o.customer.email ? '<div style="font-size:0.85rem;color:var(--text-muted)">' + o.customer.email + '</div>' : '') +
          '</div></div>' +
          '<div><p class="form-label">Livraison</p>' +
          '<div style="background:var(--bg-surface);border-radius:8px;padding:1rem">' +
          '<div style="font-weight:600;margin-bottom:0.25rem">' + (DELIVERY_LABELS[o.delivery.type] || o.delivery.type) + '</div>' +
          (o.delivery.address ? '<div style="font-size:0.85rem;color:var(--text-muted)">' + o.delivery.address + '</div>' : '') +
          '</div></div>' +
        '</div>' +
        '<div style="margin-top:1.5rem"><p class="form-label">Articles</p>' +
        '<div style="background:var(--bg-surface);border-radius:8px;overflow:hidden">' + itemsHTML + '</div></div>' +
        '<div style="margin-top:1rem;background:var(--bg-surface);border-radius:8px;padding:1rem">' +
          '<div style="display:flex;justify-content:space-between;font-size:0.85rem;color:var(--text-muted);margin-bottom:0.5rem"><span>Sous-total</span><span>' + fmtPrice(o.subtotal) + '</span></div>' +
          (o.deliveryFee ? '<div style="display:flex;justify-content:space-between;font-size:0.85rem;color:var(--text-muted);margin-bottom:0.5rem"><span>Livraison</span><span>' + fmtPrice(o.deliveryFee) + '</span></div>' : '') +
          '<div style="display:flex;justify-content:space-between;font-weight:700;border-top:1px solid var(--border);padding-top:0.5rem;margin-top:0.5rem"><span>Total</span><span style="font-family:var(--font-display);font-size:1.2rem;color:var(--gold)">' + fmtPrice(o.total) + '</span></div>' +
        '</div>' +
        (o.customerNote ? '<div style="margin-top:1rem;padding:0.85rem;background:var(--yellow-dim);border-radius:8px"><p style="font-size:0.88rem">' + o.customerNote + '</p></div>' : '') +
        '<div style="margin-top:1.5rem"><p class="form-label">Historique</p>' +
        '<div class="order-timeline">' + historyHTML + '</div></div>';

      const footerHTML =
        '<button class="btn btn-secondary" onclick="AdminModal.close()">Fermer</button>' +
        '<button class="btn btn-primary" onclick="AdminModal.close();OrdersPage.openStatusModal(' +
        "'" + oid + "','" + ostatus + "','" + onum + "'" +
        ')"><i class="fa-solid fa-pen"></i> Changer le statut</button>';

      document.querySelector('.modal-body').innerHTML = bodyHTML;
      document.querySelector('.modal-footer').innerHTML = footerHTML;
    } catch(err) {
      const mb = document.querySelector('.modal-body');
      if (mb) mb.innerHTML = '<p style="color:var(--red);padding:1rem">' + err.message + '</p>';
    }
  },

  /* ---- Modal changement de statut ---- */
  openStatusModal(id, currentStatus, orderNumber) {
    const TRANSITIONS = {
      'en-attente':    ['confirmee','annulee'],
      'confirmee':     ['en-preparation','annulee'],
      'en-preparation':['prete'],
      'prete':         ['en-livraison','livree'],
      'en-livraison':  ['livree'],
      'livree': [], 'annulee': [],
    };
    const STATUS_LABELS = {
      'confirmee':'Confirmer','en-preparation':'Mettre en préparation',
      'prete':'Marquer prête','en-livraison':'En livraison','livree':'Marquer livrée','annulee':'Annuler',
    };
    const next = TRANSITIONS[currentStatus] || [];

    AdminModal.open({
      title: `Statut — ${orderNumber}`, size: 'modal-sm', icon: 'fa-pen-to-square',
      body: `
        <p style="color:var(--text-secondary);font-size:0.85rem;margin-bottom:1.25rem">
          Statut actuel : ${orderStatusBadge(currentStatus)}
        </p>
        ${next.length ? `
          <div style="display:flex;flex-direction:column;gap:0.75rem" id="statusBtns">
            ${next.map(s => `
              <button class="btn ${s === 'annulee' ? 'btn-danger' : 'btn-secondary'}" style="justify-content:flex-start;gap:0.75rem"
                onclick="OrdersPage.doUpdateStatus('${id}','${s}')">
                <i class="fa-solid ${s === 'annulee' ? 'fa-xmark' : s === 'livree' ? 'fa-check' : 'fa-arrow-right'}"></i>
                ${STATUS_LABELS[s] || s}
              </button>`).join('')}
          </div>
          <div class="form-group" style="margin-top:1.25rem">
            <label class="form-label">Note cuisine (optionnelle)</label>
            <textarea class="form-control" id="statusNote" rows="2" placeholder="Information pour la cuisine…"></textarea>
          </div>` : `
          <div class="empty-state" style="padding:1rem">
            <i class="fa-solid fa-lock"></i>
            <p>Aucune transition disponible depuis ce statut.</p>
          </div>`}`,
      footer: `<button class="btn btn-secondary" onclick="AdminModal.close()">Annuler</button>`,
    });
  },

  async doUpdateStatus(id, status) {
    const note = document.getElementById('statusNote')?.value || '';
    const btn  = event.target.closest('button');
    btnLoading(btn, true);
    try {
      await AdminApiClient.orders.updateStatus(id, status, note);
      AdminModal.close();
      adminToast(`Statut mis à jour : ${status}`, 'success');
      this.load();
    } catch (err) {
      adminToast(err.message, 'error');
      btnLoading(btn, false);
    }
  },
};

AdminRouter.register('orders', (el) => OrdersPage.render(el));
window.OrdersPage = OrdersPage;
