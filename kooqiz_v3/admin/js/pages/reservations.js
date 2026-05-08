/**
 * js/pages/reservations.js
 * Gestion des réservations — liste + calendrier + validation
 */

const ReservationsPage = {
  _page: 1,
  _view: 'list', // 'list' | 'calendar'

  async render(container) {
    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-left">
          <h1>Réservations</h1>
          <p>Gérez les tables et les créneaux horaires</p>
        </div>
        <div class="page-header-actions">
          <div style="display:flex;border:1px solid var(--border);border-radius:var(--radius-sm);overflow:hidden">
            <button class="btn btn-secondary" id="viewListBtn" style="border-radius:0;border:none"
              onclick="ReservationsPage.switchView('list')">
              <i class="fa-solid fa-list"></i> Liste
            </button>
            <button class="btn" id="viewCalBtn" style="border-radius:0;border:none;border-left:1px solid var(--border)"
              onclick="ReservationsPage.switchView('calendar')">
              <i class="fa-regular fa-calendar"></i> Calendrier
            </button>
          </div>
          <button class="btn btn-secondary" onclick="ReservationsPage.load()">
            <i class="fa-solid fa-rotate-right"></i>
          </button>
        </div>
      </div>

      <!-- Vue Liste -->
      <div id="resListView">
        <div class="filters-bar">
          <div class="search-input-wrap">
            <i class="fa-solid fa-magnifying-glass"></i>
            <input type="text" class="search-input" id="resSearch" placeholder="Référence, client, téléphone…" />
          </div>
          <select class="filter-select" id="resStatusFilter">
            <option value="">Tous les statuts</option>
            <option value="en-attente">En attente</option>
            <option value="confirmee">Confirmée</option>
            <option value="annulee">Annulée</option>
            <option value="terminee">Terminée</option>
            <option value="no-show">No-show</option>
          </select>
          <input type="date" class="filter-select" id="resDateFilter" />
        </div>

        <div class="card">
          <div class="admin-table-wrap">
            <table class="admin-table">
              <thead>
                <tr>
                  <th>Référence</th>
                  <th>Client</th>
                  <th>Date & Heure</th>
                  <th>Couverts</th>
                  <th>Occasion</th>
                  <th>Table</th>
                  <th>Statut</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody id="resTableBody">
                <tr><td colspan="8" style="text-align:center;padding:3rem">
                  <div class="spinner" style="margin:0 auto"></div>
                </td></tr>
              </tbody>
            </table>
          </div>
          <div class="pagination" id="resPagination"></div>
        </div>
      </div>

      <!-- Vue Calendrier -->
      <div id="resCalView" style="display:none">
        <div class="filters-bar" style="margin-bottom:1.5rem">
          <button class="btn btn-secondary btn-sm" id="calPrev"><i class="fa-solid fa-chevron-left"></i></button>
          <span id="calMonthLabel" style="font-family:var(--font-display);font-size:1.1rem;padding:0 1rem;min-width:180px;text-align:center"></span>
          <button class="btn btn-secondary btn-sm" id="calNext"><i class="fa-solid fa-chevron-right"></i></button>
        </div>
        <div id="calendarGrid" class="card" style="padding:1.5rem"></div>
      </div>`;

    /* Filtres */
    document.getElementById('resSearch')?.addEventListener('input', debounce(() => { this._page=1; this.load(); }, 350));
    document.getElementById('resStatusFilter')?.addEventListener('change', () => { this._page=1; this.load(); });
    document.getElementById('resDateFilter')?.addEventListener('change', () => { this._page=1; this.load(); });

    /* Calendrier nav */
    this._calDate = new Date();
    document.getElementById('calPrev')?.addEventListener('click', () => {
      this._calDate.setMonth(this._calDate.getMonth()-1);
      this.loadCalendar();
    });
    document.getElementById('calNext')?.addEventListener('click', () => {
      this._calDate.setMonth(this._calDate.getMonth()+1);
      this.loadCalendar();
    });

    this.updateViewBtns();
    await this.load();
  },

  switchView(v) {
    this._view = v;
    document.getElementById('resListView').style.display = v === 'list' ? '' : 'none';
    document.getElementById('resCalView').style.display  = v === 'calendar' ? '' : 'none';
    this.updateViewBtns();
    if (v === 'calendar') this.loadCalendar();
  },

  updateViewBtns() {
    const listBtn = document.getElementById('viewListBtn');
    const calBtn  = document.getElementById('viewCalBtn');
    if (!listBtn || !calBtn) return;
    listBtn.className = `btn btn-sm ${this._view==='list' ? 'btn-primary' : 'btn-secondary'}`;
    calBtn.className  = `btn btn-sm ${this._view==='calendar' ? 'btn-primary' : 'btn-secondary'}`;
    listBtn.style.cssText = 'border-radius:0;border:none';
    calBtn.style.cssText  = 'border-radius:0;border:none;border-left:1px solid var(--border)';
  },

  async load() {
    const search = document.getElementById('resSearch')?.value?.trim();
    const status = document.getElementById('resStatusFilter')?.value;
    const date   = document.getElementById('resDateFilter')?.value;
    const filters = { page: this._page, limit: 15 };
    if (search) filters.search = search;
    if (status) filters.status = status;
    if (date)   filters.date   = date;

    const tbody = document.getElementById('resTableBody');
    if (tbody) tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:2rem"><div class="spinner" style="margin:0 auto"></div></td></tr>`;

    try {
      const { data, meta } = await AdminApiClient.reservations.list(filters);
      this.renderTable(data || []);
      this.renderPagination(meta);
    } catch (err) {
      if (tbody) tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:2rem;color:var(--red)">${err.message}</td></tr>`;
    }
  },

  renderTable(list) {
    const tbody = document.getElementById('resTableBody');
    if (!tbody) return;
    if (!list.length) {
      tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state">
        <i class="fa-regular fa-calendar-xmark"></i>
        <h3>Aucune réservation</h3>
        <p>Modifiez les filtres</p>
      </div></td></tr>`;
      return;
    }

    const OCCASION_LABELS = {
      'aucune':'—','anniversaire':'🎂 Anniversaire','saint-valentin':'❤️ St-Valentin',
      'affaires':'💼 Affaires','amis':'👥 Amis','famille':'👨‍👩‍👧 Famille','autre':'Autre',
    };

    tbody.innerHTML = list.map(r => `
      <tr>
        <td><span class="td-mono">${r.referenceNumber}</span></td>
        <td>
          <div class="td-primary">${r.customer?.name}</div>
          <div style="font-size:0.72rem;color:var(--text-muted)">${r.customer?.phone}</div>
        </td>
        <td>
          <div class="td-primary">${fmtDate(r.date)} à ${r.time}</div>
          <div style="font-size:0.72rem;color:var(--text-muted)">${r.duration || 90} min</div>
        </td>
        <td style="text-align:center">
          <span style="background:var(--bg-hover);padding:2px 10px;border-radius:10px;font-size:0.85rem;font-weight:600">
            ${r.guests}
          </span>
        </td>
        <td style="font-size:0.82rem;color:var(--text-secondary)">${OCCASION_LABELS[r.occasion] || r.occasion || '—'}</td>
        <td style="font-size:0.82rem;color:var(--text-secondary)">
          ${r.assignedTable?.number
            ? `<span style="background:var(--gold-dim);color:var(--gold);padding:2px 8px;border-radius:6px;font-size:0.75rem">Table ${r.assignedTable.number}</span>`
            : '<span style="color:var(--text-muted)">Non assignée</span>'}
        </td>
        <td>${resStatusBadge(r.status)}</td>
        <td>
          <div style="display:flex;gap:0.4rem">
            <button class="btn btn-secondary btn-sm" onclick="ReservationsPage.openDetail('${r._id}')" title="Voir détail">
              <i class="fa-solid fa-eye"></i>
            </button>
            <button class="btn btn-secondary btn-sm" onclick="ReservationsPage.openStatusModal('${r._id}','${r.status}','${r.referenceNumber}')" title="Changer statut">
              <i class="fa-solid fa-pen-to-square"></i>
            </button>
          </div>
        </td>
      </tr>`).join('');
  },

  renderPagination(meta) {
    const el = document.getElementById('resPagination');
    if (!el || !meta) return;
    el.innerHTML = `
      <span>${meta.total} réservation${meta.total > 1 ? 's' : ''}</span>
      <div class="pagination-btns">
        <button class="page-btn" ${meta.page<=1?'disabled':''} onclick="ReservationsPage.goPage(${meta.page-1})">
          <i class="fa-solid fa-chevron-left"></i></button>
        <button class="page-btn active">${meta.page}</button>
        <button class="page-btn" ${!meta.hasNext?'disabled':''} onclick="ReservationsPage.goPage(${meta.page+1})">
          <i class="fa-solid fa-chevron-right"></i></button>
      </div>
      <span>Page ${meta.page} / ${meta.totalPages}</span>`;
  },

  goPage(p) { this._page = p; this.load(); },

  /* ---- Calendrier ---- */
  async loadCalendar() {
    const year  = this._calDate.getFullYear();
    const month = this._calDate.getMonth() + 1;
    const label = document.getElementById('calMonthLabel');
    if (label) label.textContent = this._calDate.toLocaleDateString('fr-FR', { month:'long', year:'numeric' });

    const grid = document.getElementById('calendarGrid');
    if (grid) grid.innerHTML = '<div style="text-align:center;padding:3rem"><div class="spinner" style="margin:0 auto"></div></div>';

    try {
      const data = await AdminApiClient.reservations.calendar(`${year}-${String(month).padStart(2,'0')}`);
      this.renderCalendar(data, year, month, grid);
    } catch (err) {
      if (grid) grid.innerHTML = `<p style="color:var(--red);padding:2rem">${err.message}</p>`;
    }
  },

  renderCalendar(data, year, month, grid) {
    if (!grid) return;
    const byDate = {};
    (data || []).forEach(d => { byDate[d.date] = d; });

    const firstDay = new Date(year, month-1, 1).getDay();
    const daysInMonth = new Date(year, month, 0).getDate();
    const DAY_NAMES = ['Dim','Lun','Mar','Mer','Jeu','Ven','Sam'];
    const today = new Date().toISOString().slice(0,10);

    let html = `
      <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:1px;background:var(--border);border-radius:8px;overflow:hidden">
        ${DAY_NAMES.map(d=>`<div style="background:var(--bg-surface);padding:0.5rem;text-align:center;font-size:0.72rem;font-weight:700;color:var(--text-muted);letter-spacing:0.1em;text-transform:uppercase">${d}</div>`).join('')}
        ${Array(firstDay === 0 ? 6 : firstDay-1).fill(0).map(()=>`<div style="background:var(--bg-surface);min-height:80px"></div>`).join('')}
        ${Array.from({length:daysInMonth},(_,i)=>{
          const dayNum = i+1;
          const dateStr= `${year}-${String(month).padStart(2,'0')}-${String(dayNum).padStart(2,'0')}`;
          const dayData= byDate[dateStr];
          const isToday= dateStr === today;
          const isPast = dateStr < today;
          return `
            <div style="background:var(--bg-surface);min-height:80px;padding:0.5rem;cursor:${dayData?'pointer':'default'};transition:background 0.2s"
              ${dayData?`onclick="ReservationsPage.showDayReservations('${dateStr}',${JSON.stringify(dayData.reservations).replace(/"/g,'&quot;')})"`:``}
              onmouseover="if(${!!dayData})this.style.background='var(--bg-hover)'"
              onmouseout="this.style.background='var(--bg-surface)'">
              <div style="font-weight:${isToday?'700':'400'};font-size:0.85rem;margin-bottom:4px;color:${isToday?'var(--gold)':isPast?'var(--text-muted)':'var(--text-primary)'}">
                ${dayNum}${isToday?' ●':''}
              </div>
              ${dayData ? `
                <div style="font-size:0.7rem;background:var(--blue-dim);color:var(--blue);padding:2px 6px;border-radius:4px;display:inline-block;font-weight:600">
                  ${dayData.count} rés.
                </div>
                <div style="font-size:0.68rem;color:var(--text-muted);margin-top:2px">${dayData.totalGuests} pers.</div>
              ` : ''}
            </div>`;
        }).join('')}
      </div>`;
    grid.innerHTML = html;
  },

  showDayReservations(date, reservations) {
    AdminModal.open({
      title: `Réservations du ${fmtDate(date)}`, size: 'modal-md', icon: 'fa-calendar',
      body: reservations.length ? reservations.map(r => `
        <div style="display:flex;align-items:center;gap:1rem;padding:0.85rem;background:var(--bg-surface);border-radius:8px;margin-bottom:0.75rem">
          <div style="font-size:1.5rem;width:40px;text-align:center">🪑</div>
          <div style="flex:1">
            <div style="font-weight:600;font-size:0.9rem">${r.customer?.name}</div>
            <div style="font-size:0.78rem;color:var(--text-muted)">${r.time} · ${r.guests} pers.</div>
          </div>
          ${resStatusBadge(r.status)}
        </div>`).join('')
        : '<div class="empty-state" style="padding:1rem"><i class="fa-regular fa-calendar"></i><p>Aucune réservation ce jour</p></div>',
      footer: `<button class="btn btn-secondary" onclick="AdminModal.close()">Fermer</button>`,
    });
  },

  /* ---- Détail réservation ---- */
  async openDetail(id) {
    AdminModal.open({
      title: 'Détail réservation', size: 'modal-md', icon: 'fa-calendar-check',
      body: '<div style="text-align:center;padding:2rem"><div class="spinner" style="margin:0 auto"></div></div>',
    });
    try {
      const r = await AdminApiClient.reservations.get(id);
      const rid = r._id; const rstatus = r.status; const rref = r.referenceNumber;

      const topCards = [
        ['Date',     fmtDate(r.date),                              'fa-calendar'],
        ['Heure',    r.time,                                       'fa-clock'],
        ['Couverts', r.guests + ' personne' + (r.guests>1?'s':''),'fa-users'],
      ].map(function(item) {
        return '<div style="background:var(--bg-surface);border-radius:8px;padding:0.85rem;text-align:center">' +
          '<i class="fa-solid ' + item[2] + '" style="color:var(--gold);margin-bottom:0.4rem;display:block"></i>' +
          '<div style="font-size:0.7rem;color:var(--text-muted);margin-bottom:0.2rem">' + item[0] + '</div>' +
          '<div style="font-weight:600;font-size:0.88rem">' + item[1] + '</div></div>';
      }).join('');

      const bodyHTML =
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem;margin-bottom:1rem">' +
          '<div style="background:var(--bg-surface);border-radius:8px;padding:1rem">' +
            '<div style="font-size:0.72rem;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.1em;margin-bottom:0.4rem">Client</div>' +
            '<div style="font-weight:600">' + r.customer.name + '</div>' +
            '<div style="font-size:0.85rem;color:var(--text-muted)">' + r.customer.phone + '</div>' +
          '</div>' +
          '<div style="background:var(--bg-surface);border-radius:8px;padding:1rem">' +
            '<div style="font-size:0.72rem;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.1em;margin-bottom:0.4rem">Référence</div>' +
            '<div style="font-family:monospace;color:var(--gold);font-weight:600">' + r.referenceNumber + '</div>' +
            '<div style="margin-top:0.35rem">' + resStatusBadge(r.status) + '</div>' +
          '</div>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:1rem;margin-bottom:1rem">' + topCards + '</div>' +
        (r.specialRequests ? '<div style="background:var(--yellow-dim);border:1px solid rgba(252,211,77,0.2);border-radius:8px;padding:0.85rem;margin-bottom:1rem">' +
          '<div style="font-size:0.72rem;color:var(--yellow);font-weight:700;text-transform:uppercase;letter-spacing:0.1em;margin-bottom:0.35rem">Demandes spéciales</div>' +
          '<p style="font-size:0.88rem">' + r.specialRequests + '</p></div>' : '') +
        (r.adminNote ? '<div style="background:var(--bg-surface);border-radius:8px;padding:0.85rem">' +
          '<div style="font-size:0.72rem;color:var(--text-muted);font-weight:700;text-transform:uppercase;letter-spacing:0.1em;margin-bottom:0.35rem">Note admin</div>' +
          '<p style="font-size:0.88rem">' + r.adminNote + '</p></div>' : '');

      const footerHTML =
        '<button class="btn btn-secondary" onclick="AdminModal.close()">Fermer</button>' +
        '<button class="btn btn-primary" onclick="AdminModal.close();ReservationsPage.openStatusModal(' +
        "'" + rid + "','" + rstatus + "','" + rref + "'" +
        ')"><i class="fa-solid fa-pen"></i> Mettre à jour</button>';

      const mb = document.querySelector('.modal-body');
      const mf = document.querySelector('.modal-footer');
      if (mb) mb.innerHTML = bodyHTML;
      if (mf) mf.innerHTML = footerHTML;
      else {
        const box = document.querySelector('.modal-box');
        if (box) {
          const footer = document.createElement('div');
          footer.className = 'modal-footer';
          footer.innerHTML = footerHTML;
          box.appendChild(footer);
        }
      }
    } catch(err) {
      const mb = document.querySelector('.modal-body');
      if (mb) mb.innerHTML = '<p style="color:var(--red);padding:1rem">' + err.message + '</p>';
    }
  },

  /* ---- Modal statut ---- */
  openStatusModal(id, currentStatus, ref) {
    const NEXT = {
      'en-attente':['confirmee','annulee'],
      'confirmee': ['terminee','no-show','annulee'],
      'terminee':[],'annulee':[],'no-show':[],
    };
    const LABELS = { 'confirmee':'Confirmer','terminee':'Marquer terminée','no-show':'No-show','annulee':'Annuler' };
    const next = NEXT[currentStatus] || [];

    AdminModal.open({
      title: `Statut — ${ref}`, size: 'modal-sm', icon: 'fa-pen-to-square',
      body: `
        <p style="color:var(--text-secondary);font-size:0.85rem;margin-bottom:1.25rem">
          Statut actuel : ${resStatusBadge(currentStatus)}
        </p>
        ${next.length ? `
          <div style="display:flex;flex-direction:column;gap:0.75rem">
            ${next.map(s=>`
              <button class="btn ${s==='annulee'||s==='no-show'?'btn-danger':'btn-secondary'}"
                style="justify-content:flex-start;gap:0.75rem"
                onclick="ReservationsPage.doUpdate('${id}','${s}')">
                <i class="fa-solid ${s==='confirmee'?'fa-check':s==='annulee'?'fa-xmark':s==='no-show'?'fa-user-xmark':'fa-flag'}"></i>
                ${LABELS[s]||s}
              </button>`).join('')}
          </div>
          <div class="form-group" style="margin-top:1.25rem">
            <label class="form-label">Assigner une table (optionnel)</label>
            <input type="number" class="form-control" id="tableNumber" placeholder="N° de table" min="1" max="50" />
          </div>
          <div class="form-group">
            <label class="form-label">Note admin</label>
            <textarea class="form-control" id="resStatusNote" rows="2" placeholder="Note interne…"></textarea>
          </div>` : `
          <div class="empty-state" style="padding:1rem">
            <i class="fa-solid fa-lock"></i>
            <p>Aucune action disponible pour ce statut.</p>
          </div>`}`,
      footer: `<button class="btn btn-secondary" onclick="AdminModal.close()">Annuler</button>`,
    });
  },

  async doUpdate(id, status) {
    const note  = document.getElementById('resStatusNote')?.value || '';
    const table = document.getElementById('tableNumber')?.value;
    const btn   = event.target.closest('button');
    btnLoading(btn, true);
    try {
      await AdminApiClient.reservations.updateStatus(id, status, note, table ? { number: parseInt(table) } : undefined);
      AdminModal.close();
      adminToast(`Réservation ${status}`, 'success');
      this.load();
    } catch (err) {
      adminToast(err.message, 'error');
      btnLoading(btn, false);
    }
  },
};

AdminRouter.register('reservations', (el) => ReservationsPage.render(el));
window.ReservationsPage = ReservationsPage;
