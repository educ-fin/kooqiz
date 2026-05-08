/**
 * js/components/adminModal.js
 */

const AdminModal = {
  open({ title, body, footer = '', size = 'modal-md', onMount, icon = '' }) {
    this.close();
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'adminModalOverlay';
    overlay.innerHTML = `
      <div class="modal-box ${size}">
        <div class="modal-header">
          <h3>${icon ? `<i class="fa-solid ${icon}"></i>` : ''}${title}</h3>
          <button class="modal-close" id="adminModalClose"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="modal-body">${body}</div>
        ${footer ? `<div class="modal-footer">${footer}</div>` : ''}
      </div>`;
    document.getElementById('modalContainer').appendChild(overlay);
    document.body.style.overflow = 'hidden';

    overlay.addEventListener('click', e => { if (e.target === overlay) this.close(); });
    document.getElementById('adminModalClose')?.addEventListener('click', () => this.close());
    document.addEventListener('keydown', this._escHandler);

    if (onMount) setTimeout(onMount, 0);
  },

  close() {
    const el = document.getElementById('adminModalOverlay');
    if (el) el.remove();
    document.body.style.overflow = '';
    document.removeEventListener('keydown', this._escHandler);
  },

  _escHandler(e) {
    if (e.key === 'Escape') AdminModal.close();
  },
};

window.AdminModal = AdminModal;
