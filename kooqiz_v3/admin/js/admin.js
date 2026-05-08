/**
 * js/admin.js — Bootstrap principal du Dashboard Admin Kooqiz
 * Initialisation : loader, login, socket, navigation, notifications
 */

const AdminApp = {
  _notifications: [],
  _socket:        null,

  /* ============================================================
     INIT
     ============================================================ */
  async init() {
    /* 1. Vérifier si le backend est disponible */
    const online = await AdminApiClient.ping();
    this.updateStatusDot(online ? 'green' : 'red');

    /* 2. Masquer le loader */
    setTimeout(() => {
      const loader = document.getElementById('adminLoader');
      if (loader) loader.classList.add('fade-out');
      setTimeout(() => loader && (loader.style.display = 'none'), 500);
    }, 1200);

    /* 3. Déjà connecté ? */
    if (AdminApiClient.isLoggedIn()) {
      this.showApp();
    } else {
      this.showLogin();
    }
  },

  /* ============================================================
     LOGIN
     ============================================================ */
  showLogin() {
    document.getElementById('loginScreen')?.classList.remove('hidden');
    document.getElementById('adminApp')?.classList.add('hidden');
    this.initLoginForm();
  },

  initLoginForm() {
    const form     = document.getElementById('loginForm');
    const pwdInput = document.getElementById('loginPassword');
    const togglePwd= document.getElementById('togglePwd');

    /* Toggle password visibility */
    togglePwd?.addEventListener('click', () => {
      const isText = pwdInput.type === 'text';
      pwdInput.type = isText ? 'password' : 'text';
      const icon = togglePwd.querySelector('i');
      if (icon) icon.className = `fa-solid fa-eye${isText ? '' : '-slash'}`;
    });

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email    = document.getElementById('loginEmail')?.value?.trim();
      const password = document.getElementById('loginPassword')?.value;
      const btn      = document.getElementById('loginBtn');
      const errEl    = document.getElementById('loginError');

      errEl?.classList.add('hidden');
      btnLoading(btn, true);

      try {
        await AdminApiClient.login(email, password);
        document.getElementById('loginScreen')?.classList.add('hidden');
        this.showApp();
      } catch (err) {
        if (errEl) {
          errEl.textContent = err.message;
          errEl.classList.remove('hidden');
        }
        btnLoading(btn, false);
      }
    });
  },

  /* ============================================================
     APP PRINCIPALE
     ============================================================ */
  showApp() {
    document.getElementById('loginScreen')?.classList.add('hidden');
    document.getElementById('adminApp')?.classList.remove('hidden');

    /* Infos utilisateur dans la sidebar */
    const user = AdminApiClient.getUser();
    if (user) {
      const initials = user.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'A';
      const avatar   = document.getElementById('userAvatar');
      const nameEl   = document.getElementById('userName');
      const roleEl   = document.getElementById('userRole');
      if (avatar) avatar.textContent = initials;
      if (nameEl)  nameEl.textContent = user.name;
      if (roleEl)  roleEl.textContent = user.role === 'admin' ? 'Administrateur' : 'Staff';
    }

    this.initNav();
    this.initSocket();
    AdminRouter.init();

    /* Actualiser les badges de nav toutes les 30 secondes */
    this.refreshBadges();
    setInterval(() => this.refreshBadges(), 30000);
  },

  /* ============================================================
     NAVIGATION
     ============================================================ */
  initNav() {
    /* Liens sidebar */
    document.querySelectorAll('.nav-item[data-page]').forEach(item => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        AdminCharts.destroyAll();
        AdminRouter.navigate(item.dataset.page);
        if (window.innerWidth < 900) {
          document.getElementById('sidebar')?.classList.remove('open');
        }
      });
    });

    /* Toggle sidebar mobile */
    document.getElementById('sidebarToggle')?.addEventListener('click', () => {
      document.getElementById('sidebar')?.classList.toggle('open');
    });

    /* Fermer sidebar au clic ailleurs (mobile) */
    document.getElementById('pageContent')?.addEventListener('click', () => {
      if (window.innerWidth < 900) {
        document.getElementById('sidebar')?.classList.remove('open');
      }
    });

    /* Déconnexion */
    document.getElementById('logoutBtn')?.addEventListener('click', () => {
      adminConfirm('Voulez-vous vous déconnecter ?', async () => {
        await AdminApiClient.logout();
        this._socket?.disconnect();
        location.reload();
      }, { title: 'Déconnexion', confirmText: 'Se déconnecter' });
    });

    /* Panel notifications */
    const notifBtn   = document.getElementById('notifBtn');
    const notifPanel = document.getElementById('notifPanel');

    notifBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      notifPanel?.classList.toggle('hidden');
    });

    document.addEventListener('click', (e) => {
      if (notifPanel && !notifPanel.contains(e.target) && e.target !== notifBtn) {
        notifPanel.classList.add('hidden');
      }
    });

    document.getElementById('clearNotifs')?.addEventListener('click', () => {
      this._notifications = [];
      this.renderNotifications();
    });
  },

  /* ============================================================
     SOCKET.IO
     ============================================================ */
  initSocket() {
    if (typeof io === 'undefined') {
      console.warn('[Admin] socket.io-client non disponible.');
      return;
    }

    const token = AdminApiClient.getToken();
    this._socket = io('http://localhost:5000', {
      auth:               { token },
      transports:         ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay:  3000,
    });

    this._socket.on('connect', () => {
      console.log('%c[Admin Socket] Connecté', 'color:#C9A84C;font-weight:bold');
      this.updateStatusDot('green');
    });

    this._socket.on('disconnect', () => {
      this.updateStatusDot('orange');
    });

    this._socket.on('connect_error', () => {
      this.updateStatusDot('red');
    });

    /* Nouvelle commande */
    this._socket.on('order:new', (data) => {
      this.addNotification({
        type:  'order',
        title: `Nouvelle commande : ${data.orderNumber}`,
        body:  `${data.customer} — ${fmtPrice(data.total)}`,
        time:  new Date(),
        action:'orders',
      });
      adminToast(`Nouvelle commande : ${data.orderNumber} — ${fmtPrice(data.total)}`, 'info');
      this.playNotifSound();
      this.refreshBadges();

      /* Recharger la page commandes si active */
      if (AdminRouter.current() === 'orders') {
        setTimeout(() => OrdersPage.load(), 500);
      }
    });

    /* Mise à jour commande */
    this._socket.on('order:updated', () => {
      if (AdminRouter.current() === 'orders') {
        setTimeout(() => OrdersPage.load(), 300);
      }
    });

    /* Nouvelle réservation */
    this._socket.on('reservation:new', (data) => {
      this.addNotification({
        type:  'res',
        title: `Nouvelle réservation`,
        body:  `${data.customer} — ${fmtDate(data.date)} à ${data.time}`,
        time:  new Date(),
        action:'reservations',
      });
      adminToast(`Nouvelle réservation : ${data.customer}`, 'info');
      this.refreshBadges();

      if (AdminRouter.current() === 'reservations') {
        setTimeout(() => ReservationsPage.load(), 500);
      }
    });

    /* Réservation mise à jour */
    this._socket.on('reservation:updated', () => {
      if (AdminRouter.current() === 'reservations') {
        setTimeout(() => ReservationsPage.load(), 300);
      }
    });

    /* Admin connecté/déconnecté */
    this._socket.on('admin:connected', (data) => {
      console.log(`[Admin] ${data.name} connecté — ${data.connectedAdmins} admin(s) en ligne`);
    });
  },

  /* ============================================================
     NOTIFICATIONS
     ============================================================ */
  addNotification(notif) {
    this._notifications.unshift(notif);
    if (this._notifications.length > 50) this._notifications.pop();
    this.renderNotifications();
    this.updateNotifBadge();
  },

  renderNotifications() {
    const list = document.getElementById('notifList');
    if (!list) return;

    if (!this._notifications.length) {
      list.innerHTML = '<div class="notif-empty">Aucune notification</div>';
      this.updateNotifBadge(0);
      return;
    }

    list.innerHTML = this._notifications.map((n, i) => `
      <div class="notif-item notif-${n.type}" onclick="AdminRouter.navigate('${n.action || 'dashboard'}');document.getElementById('notifPanel').classList.add('hidden')">
        <div class="notif-item-title">
          <i class="fa-solid ${n.type === 'order' ? 'fa-bag-shopping' : 'fa-calendar'}"></i>
          ${n.title}
        </div>
        <div style="font-size:0.8rem;color:var(--text-muted);margin-top:0.2rem">${n.body}</div>
        <div class="notif-item-time">${fmtRelative(n.time)}</div>
      </div>`).join('');

    this.updateNotifBadge(this._notifications.length);
  },

  updateNotifBadge(count) {
    const badge = document.getElementById('notifCount');
    if (!badge) return;
    const n = count ?? this._notifications.length;
    badge.textContent = n > 9 ? '9+' : n;
    badge.classList.toggle('hidden', n === 0);
  },

  /* ============================================================
     BADGES DE NAVIGATION
     ============================================================ */
  async refreshBadges() {
    try {
      const [orders, reservations] = await Promise.all([
        AdminApiClient.orders.list({ status:'en-attente', limit:1 }),
        AdminApiClient.reservations.list({ status:'en-attente', limit:1 }),
      ]);

      const orderBadge = document.getElementById('pendingOrdersBadge');
      const resBadge   = document.getElementById('pendingResBadge');

      const oCount = orders?.meta?.total || 0;
      const rCount = reservations?.meta?.total || 0;

      if (orderBadge) {
        orderBadge.textContent = oCount;
        orderBadge.style.display = oCount > 0 ? '' : 'none';
      }
      if (resBadge) {
        resBadge.textContent = rCount;
        resBadge.style.display = rCount > 0 ? '' : 'none';
      }
    } catch {}
  },

  /* ============================================================
     STATUS DOT (backend connecté ou non)
     ============================================================ */
  updateStatusDot(color) {
    const dotEl   = document.getElementById('statusDot');
    const labelEl = dotEl?.querySelector('.dot-label');
    const dotCirc = dotEl?.querySelector('.dot');
    if (!dotCirc) return;

    dotCirc.className = `dot dot-${color}`;
    if (labelEl) {
      const labels = { green:'En ligne', orange:'Reconnexion…', red:'Hors ligne' };
      labelEl.textContent = labels[color] || color;
    }
  },

  /* ============================================================
     SON DE NOTIFICATION (optionnel, Web Audio API)
     ============================================================ */
  playNotifSound() {
    try {
      const ctx  = new (window.AudioContext || window.webkitAudioContext)();
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.setValueAtTime(660, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.4);
    } catch {}
  },
};

/* ============================================================
   DÉMARRAGE
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  AdminApp.init();
});

window.AdminApp = AdminApp;
