/**
 * js/pages/menuManager.js
 * Gestion du menu — CRUD produits + upload images + toggle dispo
 */

const MenuManager = {
  _page: 1, _filter: {}, _editingId: null,

  async render(container) {
    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-left">
          <h1>Menu & Produits</h1>
          <p>Créez, modifiez et organisez les produits du menu</p>
        </div>
        <div class="page-header-actions">
          <button class="btn btn-primary" onclick="MenuManager.openForm()">
            <i class="fa-solid fa-plus"></i> Nouveau produit
          </button>
        </div>
      </div>

      <!-- Filtres -->
      <div class="filters-bar">
        <div class="search-input-wrap">
          <i class="fa-solid fa-magnifying-glass"></i>
          <input type="text" class="search-input" id="menuSearch" placeholder="Nom du produit…" />
        </div>
        <select class="filter-select" id="menuCatFilter">
          <option value="">Toutes les catégories</option>
          ${Object.entries(CATEGORY_LABELS).map(([id,{label,icon}])=>
            `<option value="${id}">${icon} ${label}</option>`).join('')}
        </select>
        <select class="filter-select" id="menuAvailFilter">
          <option value="">Tous</option>
          <option value="true">Disponibles</option>
          <option value="false">Indisponibles</option>
        </select>
        <select class="filter-select" id="menuViewFilter">
          <option value="grid">Vue grille</option>
          <option value="table">Vue tableau</option>
        </select>
      </div>

      <!-- Contenu -->
      <div id="menuContent">
        <div style="text-align:center;padding:4rem"><div class="spinner" style="margin:0 auto"></div></div>
      </div>
      <div class="pagination" id="menuPagination" style="background:var(--bg-card);border:1px solid var(--border);border-top:none;border-radius:0 0 var(--radius-md) var(--radius-md)"></div>`;

    document.getElementById('menuSearch')?.addEventListener('input', debounce(() => { this._page=1; this.load(); }, 350));
    document.getElementById('menuCatFilter')?.addEventListener('change', () => { this._page=1; this.load(); });
    document.getElementById('menuAvailFilter')?.addEventListener('change', () => { this._page=1; this.load(); });
    document.getElementById('menuViewFilter')?.addEventListener('change', () => this.renderContent(this._lastData));
    await this.load();
  },

  async load() {
    const search  = document.getElementById('menuSearch')?.value?.trim();
    const category= document.getElementById('menuCatFilter')?.value;
    const avail   = document.getElementById('menuAvailFilter')?.value;
    const filters = { page: this._page, limit: 24 };
    if (search)   filters.search      = search;
    if (category) filters.category    = category;
    if (avail !== '') filters.isAvailable = avail;

    document.getElementById('menuContent').innerHTML =
      '<div style="text-align:center;padding:4rem"><div class="spinner" style="margin:0 auto"></div></div>';
    try {
      const res = await AdminApiClient.menu.list(filters);
      // flatten grouped or array
      let items = [];
      if (Array.isArray(res)) items = res;
      else if (res && typeof res === 'object') items = Object.values(res).flat();
      this._lastData = items;
      this.renderContent(items);
      // pagination simple
      document.getElementById('menuPagination').innerHTML =
        items.length >= 24
          ? `<span style="padding:1rem;color:var(--text-muted);font-size:0.82rem">${items.length} produits affichés</span>
             <div class="pagination-btns">
               <button class="page-btn" ${this._page<=1?'disabled':''} onclick="MenuManager.goPage(${this._page-1})"><i class="fa-solid fa-chevron-left"></i></button>
               <button class="page-btn active">${this._page}</button>
               <button class="page-btn" onclick="MenuManager.goPage(${this._page+1})"><i class="fa-solid fa-chevron-right"></i></button>
             </div>`
          : `<span style="padding:1rem;color:var(--text-muted);font-size:0.82rem">${items.length} produit${items.length>1?'s':''}</span>`;
    } catch (err) {
      document.getElementById('menuContent').innerHTML =
        `<div class="empty-state"><i class="fa-solid fa-triangle-exclamation"></i><h3>Erreur</h3><p>${err.message}</p></div>`;
    }
  },

  renderContent(items) {
    const view = document.getElementById('menuViewFilter')?.value || 'grid';
    const el   = document.getElementById('menuContent');
    if (!el || !items) return;
    if (!items.length) {
      el.innerHTML = `<div class="empty-state card" style="margin:0">
        <i class="fa-solid fa-utensils"></i><h3>Aucun produit</h3>
        <p>Modifiez les filtres ou créez un produit</p>
        <button class="btn btn-primary" style="margin-top:1rem" onclick="MenuManager.openForm()">
          <i class="fa-solid fa-plus"></i> Créer un produit
        </button></div>`;
      return;
    }
    el.innerHTML = view === 'grid' ? this.renderGrid(items) : this.renderTable(items);
  },

  renderGrid(items) {
    return `<div class="product-grid">${items.map(item => `
      <div class="product-item">
        <div class="product-item-img">
          ${item.images?.[0]?.url
            ? `<img src="${item.images[0].url}" alt="${item.name}" style="width:100%;height:100%;object-fit:cover">`
            : `<span>${item.emoji||'🍽️'}</span>`}
          <div class="product-item-avail ${item.isAvailable?'avail-on':'avail-off'}"></div>
          ${item.badge ? `<div style="position:absolute;top:8px;left:8px;background:var(--gold);color:#1A0D06;font-size:0.65rem;font-weight:700;padding:2px 8px;border-radius:10px">${item.badge}</div>` : ''}
        </div>
        <div class="product-item-body">
          <div class="product-item-cat">${catIcon(item.category)} ${catLabel(item.category)}</div>
          <div class="product-item-name">${item.name}</div>
          <div class="product-item-price">${fmtPrice(item.effectivePrice || item.price)}</div>
          ${item.isOnSale ? `<div style="font-size:0.72rem;color:var(--red);text-decoration:line-through">${fmtPrice(item.price)}</div>` : ''}
          <div class="product-item-actions">
            <button class="btn btn-secondary btn-sm" style="flex:1" onclick="MenuManager.openForm('${item._id}')">
              <i class="fa-solid fa-pen"></i> Modifier
            </button>
            <button class="btn btn-sm ${item.isAvailable?'btn-success':'btn-danger'}" onclick="MenuManager.toggle('${item._id}',this)" title="${item.isAvailable?'Désactiver':'Activer'}">
              <i class="fa-solid ${item.isAvailable?'fa-eye':'fa-eye-slash'}"></i>
            </button>
            <button class="btn btn-ghost btn-sm" onclick="MenuManager.confirmDelete('${item._id}','${item.name}')">
              <i class="fa-solid fa-trash" style="color:var(--red)"></i>
            </button>
          </div>
        </div>
      </div>`).join('')}</div>`;
  },

  renderTable(items) {
    return `<div class="card"><div class="admin-table-wrap"><table class="admin-table">
      <thead><tr>
        <th>Produit</th><th>Catégorie</th><th>Prix</th><th>Badge</th>
        <th>Commandes</th><th>Dispo</th><th>Actions</th>
      </tr></thead>
      <tbody>${items.map(item=>`
        <tr>
          <td>
            <div style="display:flex;align-items:center;gap:0.75rem">
              <span style="font-size:1.5rem">${item.emoji||'🍽️'}</span>
              <div>
                <div class="td-primary">${item.name}</div>
                <div style="font-size:0.72rem;color:var(--text-muted)">${item.description?.slice(0,50)}…</div>
              </div>
            </div>
          </td>
          <td style="font-size:0.82rem">${catIcon(item.category)} ${catLabel(item.category)}</td>
          <td><span style="font-family:var(--font-display);color:var(--gold)">${fmtPrice(item.price)}</span></td>
          <td>${item.badge ? `<span class="badge badge-new">${item.badge}</span>` : '—'}</td>
          <td style="text-align:center">${item.stats?.totalOrders||0}</td>
          <td>
            <div class="toggle-wrap">
              <div class="toggle ${item.isAvailable?'on':''}" onclick="MenuManager.toggle('${item._id}',this)"></div>
            </div>
          </td>
          <td>
            <div style="display:flex;gap:0.4rem">
              <button class="btn btn-secondary btn-sm" onclick="MenuManager.openForm('${item._id}')"><i class="fa-solid fa-pen"></i></button>
              <button class="btn btn-danger btn-sm" onclick="MenuManager.confirmDelete('${item._id}','${item.name}')"><i class="fa-solid fa-trash"></i></button>
            </div>
          </td>
        </tr>`).join('')}
      </tbody></table></div></div>`;
  },

  goPage(p) { this._page = p; this.load(); },

  async toggle(id, el) {
    try {
      const res = await AdminApiClient.menu.toggle(id);
      const on  = res?.data?.isAvailable;
      // update UI
      if (el.classList.contains('toggle')) { el.classList.toggle('on', on); }
      else { el.innerHTML = `<i class="fa-solid ${on?'fa-eye':'fa-eye-slash'}"></i>`; }
      adminToast(`Produit ${on?'activé':'désactivé'}`, 'success');
    } catch (err) { adminToast(err.message,'error'); }
  },

  confirmDelete(id, name) {
    adminConfirm(`Supprimer <strong>${name}</strong> ? Cette action est irréversible.`, async () => {
      try {
        await AdminApiClient.menu.delete(id);
        adminToast('Produit supprimé','success');
        this.load();
      } catch (err) { adminToast(err.message,'error'); }
    }, { title:'Supprimer le produit', confirmText:'Supprimer', danger:true });
  },

  /* ---- Formulaire création / édition ---- */
  async openForm(id = null) {
    this._editingId = id;
    let item = null;
    if (id) {
      try { item = await AdminApiClient.menu.get(id); } catch {}
    }

    AdminModal.open({
      title: id ? 'Modifier le produit' : 'Nouveau produit',
      size:  'modal-lg',
      icon:  id ? 'fa-pen-to-square' : 'fa-plus',
      body:  this.formHTML(item),
      footer:`
        <button class="btn btn-secondary" onclick="AdminModal.close()">Annuler</button>
        <button class="btn btn-primary" id="saveProductBtn" onclick="MenuManager.save()">
          <i class="fa-solid fa-floppy-disk"></i> ${id ? 'Enregistrer' : 'Créer le produit'}
        </button>`,
      onMount: () => this.initUploadZone(),
    });
  },

  formHTML(item) {
    const BADGES = ['','Nouveau','Populaire','Best-seller','Signature','Incontournable','N°1','Piquant','Sur cmd'];
    return `
      <div class="form-grid">
        <div class="form-group">
          <label class="form-label">Nom <span>*</span></label>
          <input id="fName" type="text" class="form-control" value="${item?.name||''}" placeholder="Ex: Fondant Chocolat" required />
        </div>
        <div class="form-group">
          <label class="form-label">Emoji</label>
          <input id="fEmoji" type="text" class="form-control" value="${item?.emoji||'🍽️'}" maxlength="4" />
        </div>
        <div class="form-group full">
          <label class="form-label">Description <span>*</span></label>
          <textarea id="fDesc" class="form-control" rows="3" placeholder="Décrivez le produit…">${item?.description||''}</textarea>
        </div>
        <div class="form-group">
          <label class="form-label">Catégorie <span>*</span></label>
          <select id="fCategory" class="form-control">
            ${Object.entries(CATEGORY_LABELS).map(([v,{label,icon}])=>
              `<option value="${v}" ${item?.category===v?'selected':''}>${icon} ${label}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Badge</label>
          <select id="fBadge" class="form-control">
            ${BADGES.map(b=>`<option value="${b}" ${item?.badge===b?'selected':''}>${b||'Aucun'}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Prix (FCFA) <span>*</span></label>
          <input id="fPrice" type="number" class="form-control" value="${item?.price||''}" min="0" placeholder="2500" />
        </div>
        <div class="form-group">
          <label class="form-label">Prix promo (FCFA)</label>
          <input id="fDiscountPrice" type="number" class="form-control" value="${item?.discountPrice||''}" min="0" placeholder="Optionnel" />
        </div>
        <div class="form-group full">
          <label class="form-label">Tags (séparés par virgule)</label>
          <input id="fTags" type="text" class="form-control" value="${(item?.tags||[]).join(', ')}" placeholder="chocolat, fondant, dessert…" />
        </div>
        <div class="form-group" style="grid-column:1/-1;display:flex;gap:2rem">
          <label style="display:flex;align-items:center;gap:0.75rem;cursor:pointer">
            <input type="checkbox" id="fAvailable" ${item?.isAvailable!==false?'checked':''} style="width:16px;height:16px;accent-color:var(--gold)" />
            <span style="font-size:0.88rem">Produit disponible</span>
          </label>
          <label style="display:flex;align-items:center;gap:0.75rem;cursor:pointer">
            <input type="checkbox" id="fFeatured" ${item?.isFeatured?'checked':''} style="width:16px;height:16px;accent-color:var(--gold)" />
            <span style="font-size:0.88rem">Mettre en avant (accueil)</span>
          </label>
        </div>
        <div class="form-group full">
          <label class="form-label">Images</label>
          <div class="upload-zone" id="uploadZone">
            <i class="fa-solid fa-cloud-arrow-up"></i>
            <p>Glissez vos images ici ou <span>cliquez pour parcourir</span></p>
            <p style="font-size:0.75rem;margin-top:0.25rem;color:var(--text-muted)">JPG, PNG, WebP — Max 5MB par image</p>
          </div>
          <input type="file" id="fileInput" multiple accept="image/*" style="display:none" />
          <div class="upload-previews" id="uploadPreviews"></div>
          ${item?.images?.length ? `
            <div style="margin-top:0.75rem">
              <p class="form-hint">Images existantes :</p>
              <div class="upload-previews">
                ${item.images.map(img=>`
                  <div class="upload-preview">
                    <img src="${img.url}" alt="" />
                    <button class="upload-preview-del" onclick="MenuManager.delExistingImg('${item._id}','${img.publicId}',this.closest('.upload-preview'))">
                      <i class="fa-solid fa-xmark"></i>
                    </button>
                  </div>`).join('')}
              </div>
            </div>` : ''}
        </div>
      </div>`;
  },

  initUploadZone() {
    const zone  = document.getElementById('uploadZone');
    const input = document.getElementById('fileInput');
    const prev  = document.getElementById('uploadPreviews');
    if (!zone || !input) return;

    zone.addEventListener('click', () => input.click());
    zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('drag-over'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
    zone.addEventListener('drop', e => {
      e.preventDefault(); zone.classList.remove('drag-over');
      this._handleFiles(Array.from(e.dataTransfer.files), prev);
    });
    input.addEventListener('change', () => {
      this._handleFiles(Array.from(input.files), prev);
    });
    this._selectedFiles = [];
  },

  _selectedFiles: [],
  _handleFiles(files, previewEl) {
    files.forEach(file => {
      if (!file.type.startsWith('image/')) return;
      this._selectedFiles.push(file);
      const reader = new FileReader();
      reader.onload = e => {
        const div = document.createElement('div');
        div.className = 'upload-preview';
        div.innerHTML = `<img src="${e.target.result}" /><button class="upload-preview-del" onclick="this.closest('.upload-preview').remove()"><i class="fa-solid fa-xmark"></i></button>`;
        previewEl.appendChild(div);
      };
      reader.readAsDataURL(file);
    });
  },

  async delExistingImg(itemId, publicId, el) {
    if (!publicId) return;
    try {
      await AdminApiClient.menu.delImage(itemId, publicId);
      el.remove();
      adminToast('Image supprimée', 'success');
    } catch (err) { adminToast(err.message, 'error'); }
  },

  async save() {
    const btn = document.getElementById('saveProductBtn');
    btnLoading(btn, true);
    try {
      const fd = new FormData();
      const fields = {
        name:          document.getElementById('fName')?.value?.trim(),
        description:   document.getElementById('fDesc')?.value?.trim(),
        category:      document.getElementById('fCategory')?.value,
        emoji:         document.getElementById('fEmoji')?.value?.trim(),
        badge:         document.getElementById('fBadge')?.value || null,
        price:         document.getElementById('fPrice')?.value,
        discountPrice: document.getElementById('fDiscountPrice')?.value || '',
        isAvailable:   document.getElementById('fAvailable')?.checked,
        isFeatured:    document.getElementById('fFeatured')?.checked,
        tags:          (document.getElementById('fTags')?.value||'').split(',').map(t=>t.trim()).filter(Boolean).join(','),
      };

      for (const [k,v] of Object.entries(fields)) {
        if (v !== null && v !== '') fd.append(k, v);
      }
      this._selectedFiles?.forEach(f => fd.append('images', f));

      if (this._editingId) {
        await AdminApiClient.menu.update(this._editingId, fd);
        adminToast('Produit mis à jour','success');
      } else {
        await AdminApiClient.menu.create(fd);
        adminToast('Produit créé','success');
      }
      this._selectedFiles = [];
      AdminModal.close();
      this.load();
    } catch (err) {
      adminToast(err.message,'error');
      btnLoading(btn, false);
    }
  },
};

AdminRouter.register('menu', (el) => MenuManager.render(el));
window.MenuManager = MenuManager;
