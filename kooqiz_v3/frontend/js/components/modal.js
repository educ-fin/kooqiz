/**
 * components/modal.js — Composant Modal réutilisable
 * Gestion de modals produit, confirmation, etc.
 */

const Modal = {
  /**
   * Ouvre un modal avec titre + contenu HTML
   * @param {string} title
   * @param {string} bodyHTML
   * @param {Array}  buttons [{label, class, onClick}]
   */
  open(title, bodyHTML, buttons = []) {
    // Supprimer modal existant
    this.close();

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.id = 'activeModal';

    const footerHTML = buttons.length ? `
      <div class="modal-footer">
        ${buttons.map((b, i) =>
          `<button class="btn ${b.class || 'btn-dark'}" data-modal-btn="${i}">${b.label}</button>`
        ).join('')}
      </div>` : '';

    backdrop.innerHTML = `
      <div class="modal-box" role="dialog" aria-modal="true">
        <div class="modal-header">
          <h3 class="modal-title">${title}</h3>
          <button class="modal-close" id="modalClose" aria-label="Fermer">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
        <div class="modal-body">${bodyHTML}</div>
        ${footerHTML}
      </div>`;

    document.body.appendChild(backdrop);
    document.body.style.overflow = 'hidden';

    // Close on backdrop click
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) this.close();
    });
    document.getElementById('modalClose')?.addEventListener('click', () => this.close());

    // Button handlers
    buttons.forEach((b, i) => {
      backdrop.querySelector(`[data-modal-btn="${i}"]`)?.addEventListener('click', () => {
        if (b.onClick) b.onClick();
        if (b.closeOnClick !== false) this.close();
      });
    });
  },

  /** Ouvre un modal produit détaillé */
  openProduct(item, categoryName) {
    this.open(
      item.name,
      `<div style="text-align:center;margin-bottom:1.5rem">
        <div style="font-size:5rem;margin-bottom:0.75rem">${item.emoji || '🍽️'}</div>
        ${item.badge ? `<span class="chip chip-gold">${item.badge}</span>` : ''}
      </div>
      <p style="font-size:0.78rem;color:var(--gold);text-transform:uppercase;letter-spacing:0.12em;font-weight:600;margin-bottom:0.5rem">${categoryName}</p>
      <p style="color:var(--text-light);line-height:1.9;margin-bottom:1.5rem;font-size:0.95rem">${item.desc}</p>
      <div style="display:flex;align-items:center;justify-content:space-between;padding-top:1rem;border-top:1px solid var(--cream-dark)">
        <span style="font-family:var(--font-display);font-size:1.6rem;font-weight:600;color:var(--choco-dark)">${formatPrice(item.price)}</span>
        <div class="stepper" id="modalStepper">
          <button class="stepper-btn" onclick="Modal._changeQty(-1)">−</button>
          <span class="stepper-val" id="modalQty">1</span>
          <button class="stepper-btn" onclick="Modal._changeQty(1)">+</button>
        </div>
      </div>`,
      [
        {
          label: '<i class="fa-solid fa-plus"></i> Ajouter au panier',
          class: 'btn-primary',
          closeOnClick: true,
          onClick: () => {
            const qty = parseInt(document.getElementById('modalQty')?.textContent || '1');
            for (let i = 0; i < qty; i++) {
              Cart.add({ id: item.id, name: item.name, price: item.price, emoji: item.emoji, category: categoryName });
            }
          }
        }
      ]
    );
  },

  _qty: 1,
  _changeQty(delta) {
    const el = document.getElementById('modalQty');
    if (!el) return;
    let q = parseInt(el.textContent) + delta;
    if (q < 1) q = 1;
    if (q > 20) q = 20;
    el.textContent = q;
  },

  close() {
    const m = document.getElementById('activeModal');
    if (m) m.remove();
    document.body.style.overflow = '';
  }
};

window.Modal = Modal;
