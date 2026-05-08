/**
 * tests/stats.test.js
 * Tests des endpoints statistiques admin
 */

require('./setup');

const request  = require('supertest');
const app      = require('../src/app');
const User     = require('../src/models/User');
const MenuItem = require('../src/models/MenuItem');
const Order    = require('../src/models/Order');

/* ---- Helpers ---- */
const createAdmin = async () => {
  await User.create({ name: 'Admin', email: 'admin@test.com', password: 'AdminPass1', role: 'admin' });
  const login = await request(app).post('/api/v1/auth/login').send({ email: 'admin@test.com', password: 'AdminPass1' });
  return login.body.data.accessToken;
};

const createStaff = async () => {
  await User.create({ name: 'Staff', email: 'staff@test.com', password: 'StaffPass1', role: 'staff' });
  const login = await request(app).post('/api/v1/auth/login').send({ email: 'staff@test.com', password: 'StaffPass1' });
  return login.body.data.accessToken;
};

const seedOrders = async (count = 5) => {
  const item = await MenuItem.create({
    name: 'Test Item', description: 'Pour les tests de statistiques du dashboard',
    category: 'bubble-tea', price: 2500, isAvailable: true,
  });

  for (let i = 0; i < count; i++) {
    await Order.create({
      customer:    { name: `Client ${i}`, phone: `+2296000000${i}` },
      items:       [{ menuItem: item._id, name: item.name, emoji: '🧋', price: 2500, quantity: 2 }],
      delivery:    { type: 'emporter' },
      payment:     { method: 'especes', amount: 5000 },
      subtotal:    5000,
      deliveryFee: 0,
      total:       5000,
      status:      i === 0 ? 'annulee' : 'livree',
    });
  }
};

/* ============================================================
   Sécurité — accès refusé aux non-admins
   ============================================================ */
describe('Stats — contrôle d'accès', () => {

  let staffToken;

  beforeEach(async () => { staffToken = await createStaff(); });

  const statsEndpoints = [
    '/api/v1/admin/stats/dashboard',
    '/api/v1/admin/stats/revenue',
    '/api/v1/admin/stats/products',
    '/api/v1/admin/stats/reservations',
    '/api/v1/admin/stats/clients',
  ];

  it('❌ refuse un staff (403)', async () => {
    for (const endpoint of statsEndpoints) {
      const res = await request(app)
        .get(endpoint)
        .set('Authorization', `Bearer ${staffToken}`);
      expect(res.status).toBe(403);
    }
  });

  it('❌ refuse sans token (401)', async () => {
    for (const endpoint of statsEndpoints) {
      const res = await request(app).get(endpoint);
      expect(res.status).toBe(401);
    }
  });
});

/* ============================================================
   GET /admin/stats/dashboard
   ============================================================ */
describe('GET /api/v1/admin/stats/dashboard', () => {

  let adminToken;

  beforeEach(async () => {
    adminToken = await createAdmin();
    await seedOrders(4);
  });

  it('✅ retourne le dashboard complet', async () => {
    const res = await request(app)
      .get('/api/v1/admin/stats/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('today');
    expect(res.body.data).toHaveProperty('month');
    expect(res.body.data).toHaveProperty('active');
    expect(res.body.data).toHaveProperty('totals');
    expect(res.body.data).toHaveProperty('charts');
    expect(res.body.data).toHaveProperty('topProducts');
  });

  it('✅ le chart last7Days contient 7 entrées', async () => {
    const res = await request(app)
      .get('/api/v1/admin/stats/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.body.data.charts.last7Days).toHaveLength(7);
  });

  it('✅ les totaux sont des nombres valides', async () => {
    const res = await request(app)
      .get('/api/v1/admin/stats/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);

    const { today, month } = res.body.data;
    expect(typeof today.revenue).toBe('number');
    expect(typeof today.orders).toBe('number');
    expect(typeof month.revenue).toBe('number');
  });
});

/* ============================================================
   GET /admin/stats/revenue
   ============================================================ */
describe('GET /api/v1/admin/stats/revenue', () => {

  let adminToken;

  beforeEach(async () => {
    adminToken = await createAdmin();
    await seedOrders(3);
  });

  it('✅ retourne le CA mensuel (défaut)', async () => {
    const res = await request(app)
      .get('/api/v1/admin/stats/revenue')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('period');
    expect(res.body.data).toHaveProperty('totals');
    expect(res.body.data).toHaveProperty('data');
    expect(res.body.data.period).toBe('month');
  });

  it('✅ retourne le CA hebdomadaire', async () => {
    const res = await request(app)
      .get('/api/v1/admin/stats/revenue?period=week')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.period).toBe('week');
    expect(Array.isArray(res.body.data.data)).toBe(true);
  });

  it('✅ retourne le CA annuel', async () => {
    const res = await request(app)
      .get(`/api/v1/admin/stats/revenue?period=year&year=${new Date().getFullYear()}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.period).toBe('year');
  });

  it('✅ les totaux excluent les commandes annulées', async () => {
    const res = await request(app)
      .get('/api/v1/admin/stats/revenue')
      .set('Authorization', `Bearer ${adminToken}`);

    /* 3 commandes seedées dont 1 annulée → 2 valides × 5000 = 10000 */
    expect(res.body.data.totals.revenue).toBe(10000);
    expect(res.body.data.totals.orders).toBe(2);
  });
});

/* ============================================================
   GET /admin/stats/products
   ============================================================ */
describe('GET /api/v1/admin/stats/products', () => {

  let adminToken;

  beforeEach(async () => {
    adminToken = await createAdmin();
    await seedOrders(3);
  });

  it('✅ retourne les top produits et les produits jamais commandés', async () => {
    const res = await request(app)
      .get('/api/v1/admin/stats/products')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('topProducts');
    expect(res.body.data).toHaveProperty('neverOrdered');
    expect(res.body.data).toHaveProperty('period');
  });

  it('✅ respecte le paramètre limit', async () => {
    const res = await request(app)
      .get('/api/v1/admin/stats/products?limit=3')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.topProducts.length).toBeLessThanOrEqual(3);
  });
});

/* ============================================================
   GET /admin/stats/reservations
   ============================================================ */
describe('GET /api/v1/admin/stats/reservations', () => {

  let adminToken;

  beforeEach(async () => {
    adminToken = await createAdmin();
    /* Créer quelques réservations */
    for (let i = 0; i < 3; i++) {
      await request(app).post('/api/v1/reservations').send({
        customer:  { name: `Client ${i}`, phone: `+2296100000${i}` },
        date:      new Date(Date.now() + 86400000).toISOString().slice(0, 10),
        time:      `1${i + 8}:00`,
        guests:    i + 2,
        occasion:  i === 0 ? 'anniversaire' : 'aucune',
      });
    }
  });

  it('✅ retourne les stats de réservations', async () => {
    const res = await request(app)
      .get('/api/v1/admin/stats/reservations')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('totals');
    expect(res.body.data).toHaveProperty('byStatus');
    expect(res.body.data).toHaveProperty('byOccasion');
    expect(res.body.data).toHaveProperty('byTimeSlot');
    expect(res.body.data).toHaveProperty('byDayOfWeek');
    expect(res.body.data).toHaveProperty('evolution');
  });

  it('✅ les totaux sont cohérents', async () => {
    const res = await request(app)
      .get('/api/v1/admin/stats/reservations?period=month')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.body.data.totals.reservations).toBe(3);
    expect(typeof res.body.data.totals.confirmationRate).toBe('string');
    expect(res.body.data.totals.confirmationRate).toMatch(/%$/);
  });

  it('✅ accepte period=week', async () => {
    const res = await request(app)
      .get('/api/v1/admin/stats/reservations?period=week')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.period).toBe('week');
  });
});

/* ============================================================
   GET /admin/stats/clients
   ============================================================ */
describe('GET /api/v1/admin/stats/clients', () => {

  let adminToken;

  beforeEach(async () => {
    adminToken = await createAdmin();
    /* Créer quelques clients */
    for (let i = 0; i < 3; i++) {
      await User.create({
        name:     `Client ${i}`,
        email:    `client${i}@test.com`,
        password: 'ClientPass1',
        role:     'client',
      });
    }
  });

  it('✅ retourne les stats clients', async () => {
    const res = await request(app)
      .get('/api/v1/admin/stats/clients')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('totals');
    expect(res.body.data).toHaveProperty('topClients');
    expect(res.body.data).toHaveProperty('registrations');
  });

  it('✅ le total clients est correct', async () => {
    const res = await request(app)
      .get('/api/v1/admin/stats/clients')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.body.data.totals.clients).toBe(3);
  });
});
