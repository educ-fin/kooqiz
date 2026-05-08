/**
 * cart.js — Gestionnaire de Panier
 * Persistance via localStorage, événements, UI synchronisée
 */

const Cart = {
  _items: [],
  _listeners: [],

  init() {
    const stored = localStorage.getItem('kooqiz_cart');
    if (stored) {
      try { this._items = JSON.parse(stored); } catch { this._items = []; }
    }
    this._updateUI();
  },

  add(product) {
    const existing = this._items.find(i => i.id === product.id);
    if (existing) {
      existing.qty += 1;
    } else {
      this._items.push({ ...product, qty: 1 });
    }
    this._save();
    this._notify('add', product);
    showToast(`${product.name} ajouté au panier`);
    // Bump counter animation
    const countEl = document.getElementById('cartCount');
    if (countEl) {
      countEl.classList.remove('bump');
      void countEl.offsetWidth;
      countEl.classList.add('bump');
    }
  },

  remove(id) {
    this._items = this._items.filter(i => i.id !== id);
    this._save();
    this._notify('remove', { id });
  },

  updateQty(id, delta) {
    const item = this._items.find(i => i.id === id);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
      this.remove(id);
      return;
    }
    this._save();
    this._notify('update', item);
  },

  clear() {
    this._items = [];
    this._save();
    this._notify('clear');
  },

  getItems() { return [...this._items]; },

  getCount() { return this._items.reduce((s, i) => s + i.qty, 0); },

  getTotal() { return this._items.reduce((s, i) => s + i.price * i.qty, 0); },

  _save() {
    localStorage.setItem('kooqiz_cart', JSON.stringify(this._items));
    this._updateUI();
  },

  _updateUI() {
    const count = this.getCount();
    const countEl = document.getElementById('cartCount');
    if (countEl) countEl.textContent = count;
    // Render cart drawer items
    this._renderDrawer();
    // Render order page if open
    const orderItems = document.getElementById('orderItemsList');
    if (orderItems && typeof renderOrderItems === 'function') renderOrderItems();
  },

  _renderDrawer() {
    const container = document.getElementById('cartItems');
    const totalEl = document.getElementById('cartTotal');
    if (!container) return;
    if (!this._items.length) {
      container.innerHTML = `
        <div class="cart-empty-state">
          <i class="fa-solid fa-bag-shopping"></i>
          <p>Votre panier est vide</p>
        </div>`;
      if (totalEl) totalEl.textContent = '0 FCFA';
      return;
    }
    container.innerHTML = this._items.map(item => `
      <div class="cart-item" data-id="${item.id}">
        <div class="cart-item-emoji">${item.emoji || '🍽️'}</div>
        <div class="cart-item-info" style="flex:1;min-width:0">
          <div class="cart-item-name">${item.name}</div>
          <div class="cart-item-price">${formatPrice(item.price)}</div>
          <div class="cart-item-qty">
            <button class="cart-qty-btn" onclick="Cart.updateQty('${item.id}', -1)">−</button>
            <span class="cart-qty-val">${item.qty}</span>
            <button class="cart-qty-btn" onclick="Cart.updateQty('${item.id}', 1)">+</button>
          </div>
        </div>
        <button class="cart-item-remove" onclick="Cart.remove('${item.id}')">
          <i class="fa-solid fa-trash"></i>
        </button>
      </div>`).join('');
    if (totalEl) totalEl.textContent = formatPrice(this.getTotal());
  },

  _notify(event, data) {
    this._listeners.forEach(fn => fn(event, data));
  },

  on(fn) { this._listeners.push(fn); },
};

window.Cart = Cart;
