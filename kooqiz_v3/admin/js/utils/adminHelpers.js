/**
 * js/utils/adminHelpers.js
 */

/* ---- Format prix FCFA ---- */
function fmtPrice(n) {
  return new Intl.NumberFormat('fr-FR').format(n || 0) + ' FCFA';
}

/* ---- Format date ---- */
function fmtDate(d, opts = {}) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('fr-FR', {
    day: '2-digit', month: 'short', year: 'numeric', ...opts,
  });
}

function fmtDateTime(d) {
  if (!d) return '—';
  return new Date(d).toLocaleString('fr-FR', {
    day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit',
  });
}

function fmtRelative(d) {
  if (!d) return '';
  const diff = Date.now() - new Date(d).getTime();
  const mins  = Math.floor(diff / 60000);
  if (mins < 1)   return 'À l\'instant';
  if (mins < 60)  return `Il y a ${mins} min`;
  const hrs  = Math.floor(mins / 60);
  if (hrs  < 24)  return `Il y a ${hrs}h`;
  const days = Math.floor(hrs / 24);
  return `Il y a ${days}j`;
}

/* ---- Badge HTML par statut commande ---- */
function orderStatusBadge(status) {
  const map = {
    'en-attente':    ['badge-waiting',  'En attente'],
    'confirmee':     ['badge-confirmed','Confirmée'],
    'en-preparation':['badge-cooking',  'En préparation'],
    'prete':         ['badge-ready',    'Prête'],
    'en-livraison':  ['badge-delivery', 'En livraison'],
    'livree':        ['badge-done',     'Livrée'],
    'annulee':       ['badge-cancelled','Annulée'],
  };
  const [cls, lbl] = map[status] || ['badge-waiting', status];
  return `<span class="badge ${cls}">${lbl}</span>`;
}

/* ---- Badge HTML par statut réservation ---- */
function resStatusBadge(status) {
  const map = {
    'en-attente': ['badge-waiting',   'En attente'],
    'confirmee':  ['badge-confirmed', 'Confirmée'],
    'annulee':    ['badge-cancelled', 'Annulée'],
    'no-show':    ['badge-cancelled', 'No-show'],
    'terminee':   ['badge-done',      'Terminée'],
  };
  const [cls, lbl] = map[status] || ['badge-waiting', status];
  return `<span class="badge ${cls}">${lbl}</span>`;
}

/* ---- Toast admin ---- */
let _toastTimer;
function adminToast(message, type = 'info', duration = 3500) {
  const el = document.getElementById('adminToast');
  if (!el) return;
  el.className = `admin-toast show toast-${type}`;
  const icon = { success:'fa-check-circle', error:'fa-circle-exclamation', info:'fa-circle-info' }[type] || 'fa-circle-info';
  el.innerHTML = `<i class="fa-solid ${icon}" style="color:var(--${type==='success'?'green':type==='error'?'red':'gold'})"></i> ${message}`;
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => el.classList.remove('show'), duration);
}

/* ---- Debounce ---- */
function debounce(fn, ms = 300) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

/* ---- Confirm dialog ---- */
function adminConfirm(message, onConfirm, options = {}) {
  const { title = 'Confirmation', confirmText = 'Confirmer', danger = false } = options;
  AdminModal.open({
    title, size: 'modal-sm',
    body: `<p style="color:var(--text-secondary);font-size:0.9rem;line-height:1.7">${message}</p>`,
    footer: `
      <button class="btn btn-secondary" id="modalCancelBtn">Annuler</button>
      <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" id="modalConfirmBtn">${confirmText}</button>`,
    onMount: () => {
      document.getElementById('modalCancelBtn')?.addEventListener('click', AdminModal.close);
      document.getElementById('modalConfirmBtn')?.addEventListener('click', () => {
        AdminModal.close();
        onConfirm();
      });
    },
  });
}

/* ---- Loading state on button ---- */
function btnLoading(btn, loading = true) {
  if (!btn) return;
  if (loading) {
    btn._originalHTML = btn.innerHTML;
    btn.innerHTML     = '<span class="spinner"></span>';
    btn.disabled      = true;
  } else {
    btn.innerHTML = btn._originalHTML || btn.innerHTML;
    btn.disabled  = false;
  }
}

/* ---- Catégories labels ---- */
const CATEGORY_LABELS = {
  'petit-dejeuner': { label:'Petit Déjeuner', icon:'🌅' },
  'sandwichs':      { label:'Sandwichs',      icon:'🥪' },
  'crepes':         { label:'Crêpes & Gaufres',icon:'🥞' },
  'dejeuner':       { label:'Déjeuner',        icon:'🍽️' },
  'pizzas':         { label:'Pizzas',           icon:'🍕' },
  'patisseries':    { label:'Pâtisseries',      icon:'🎂' },
  'bubble-tea':     { label:'Bubble Tea',       icon:'🧋' },
  'boissons':       { label:'Boissons',         icon:'🥤' },
  'glaces':         { label:'Glaces & Sorbets', icon:'🍦' },
};

function catLabel(id) { return CATEGORY_LABELS[id]?.label || id; }
function catIcon(id)  { return CATEGORY_LABELS[id]?.icon  || '🍽️'; }

window.fmtPrice = fmtPrice;
window.fmtDate  = fmtDate;
window.fmtDateTime = fmtDateTime;
window.fmtRelative = fmtRelative;
window.orderStatusBadge = orderStatusBadge;
window.resStatusBadge   = resStatusBadge;
window.adminToast   = adminToast;
window.debounce     = debounce;
window.adminConfirm = adminConfirm;
window.btnLoading   = btnLoading;
window.catLabel     = catLabel;
window.catIcon      = catIcon;
window.CATEGORY_LABELS = CATEGORY_LABELS;
