/**
 * tests/orders.test.js
 * Tests des endpoints commandes
 */

require('./setup');

const request   = require('supertest');
const app       = require('../src/app');
const User      = require('../src/models/User');
const MenuItem  = require('../src/models/MenuItem');

/* ---- Helpers ---- */
const createAdmin = async () => {
  await User.create({ name: 'Admin', email: 'admin@test.com', password: 'AdminPass1', role: 'admin' });
  const login = await request(app).post('/api/v1/auth/login').send({ email: 'admin@test.com', password: 'AdminPass1' });
  return login.body.data.accessToken;
};

const createMenuItem = async () => {
  return MenuItem.create({
    name:        'Bubble Tea Test',
    description: 'Un délicieux bubble tea pour les tests automatisés',
    category:    'bubble-tea',
    price:       2500,
    emoji:       '🧋',
    isAvailable: true,
  });
};

const validOrder = (menuItemId) => ({
  customer: {
    name:  'Ama Test',
    phone: '+22967000000',
    email: 'ama@test.com',
  },
  items: [
    { menuItemId, quantity: 2 },
  ],
  delivery: {
    type:    'emporter',
  },
  payment: {
    method: 'especes',
  },
});

/* ============================================================
   POST /orders  — Créer une commande
   ============================================================ */
describe('POST /api/v1/orders', () => {

  let menuItem;

  beforeEach(async () => {
    menuItem = await createMenuItem();
  });

  it('✅ crée une commande avec des données valides', async () => {
    const res = await request(app)
      .post('/api/v1/orders')
      .send(validOrder(menuItem._id.toString()));

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('orderNumber');
    expect(res.body.data.orderNumber).toMatch(/^KQZ-/);
    expect(res.body.data.status).toBe('en-attente');
    expect(res.body.data.total).toBe(5000); // 2500 * 2
  });

  it('✅ calcule les frais de livraison pour une livraison à domicile', async () => {
    const res = await request(app)
      .post('/api/v1/orders')
      .send({
        ...validOrder(menuItem._id.toString()),
        delivery: {
          type:    'livraison',
          address: 'Akpakpa, Cotonou',
          quarter: 'Akpakpa',
        },
      });

    expect(res.status).toBe(201);
    expect(res.body.data.deliveryFee).toBe(500);
    expect(res.body.data.total).toBe(5500); // 5000 + 500
  });

  it('❌ rejette un produit inexistant (404)', async () => {
    const res = await request(app)
      .post('/api/v1/orders')
      .send(validOrder('000000000000000000000000'));

    expect(res.status).toBe(404);
  });

  it('❌ rejette une commande sans articles (422)', async () => {
    const res = await request(app)
      .post('/api/v1/orders')
      .send({
        ...validOrder(menuItem._id.toString()),
        items: [],
      });

    expect(res.status).toBe(422);
  });

  it('❌ rejette sans nom client (422)', async () => {
    const order = validOrder(menuItem._id.toString());
    delete order.customer.name;

    const res = await request(app).post('/api/v1/orders').send(order);
    expect(res.status).toBe(422);
  });

  it('❌ rejette un produit indisponible (400)', async () => {
    await MenuItem.findByIdAndUpdate(menuItem._id, { isAvailable: false });

    const res = await request(app)
      .post('/api/v1/orders')
      .send(validOrder(menuItem._id.toString()));

    expect(res.status).toBe(400);
  });
});

/* ============================================================
   GET /orders/track/:orderNumber
   ============================================================ */
describe('GET /api/v1/orders/track/:orderNumber', () => {

  let orderNumber;

  beforeEach(async () => {
    const menuItem = await createMenuItem();
    const res = await request(app)
      .post('/api/v1/orders')
      .send(validOrder(menuItem._id.toString()));
    orderNumber = res.body.data.orderNumber;
  });

  it('✅ retrouve une commande par son numéro', async () => {
    const res = await request(app).get(`/api/v1/orders/track/${orderNumber}`);

    expect(res.status).toBe(200);
    expect(res.body.data.orderNumber).toBe(orderNumber);
  });

  it('❌ retourne 404 pour un numéro inexistant', async () => {
    const res = await request(app).get('/api/v1/orders/track/KQZ-00000000-XXXX');
    expect(res.status).toBe(404);
  });
});

/* ============================================================
   PATCH /admin/orders/:id/status
   ============================================================ */
describe('PATCH /api/v1/admin/orders/:id/status', () => {

  let adminToken;
  let orderId;

  beforeEach(async () => {
    adminToken   = await createAdmin();
    const menuItem = await createMenuItem();
    const order  = await request(app)
      .post('/api/v1/orders')
      .send(validOrder(menuItem._id.toString()));
    orderId = order.body.data._id;
  });

  it('✅ confirme une commande', async () => {
    const res = await request(app)
      .patch(`/api/v1/admin/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'confirmee', note: 'OK !' });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('confirmee');
  });

  it('✅ annule une commande avec raison', async () => {
    const res = await request(app)
      .patch(`/api/v1/admin/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'annulee', cancelReason: 'Rupture de stock' });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('annulee');
  });

  it('❌ rejette sans token (401)', async () => {
    const res = await request(app)
      .patch(`/api/v1/admin/orders/${orderId}/status`)
      .send({ status: 'confirmee' });

    expect(res.status).toBe(401);
  });

  it('❌ rejette un statut invalide (422)', async () => {
    const res = await request(app)
      .patch(`/api/v1/admin/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'statut-inexistant' });

    expect(res.status).toBe(422);
  });
});

/* ============================================================
   GET /admin/orders
   ============================================================ */
describe('GET /api/v1/admin/orders', () => {

  let adminToken;

  beforeEach(async () => {
    adminToken = await createAdmin();
    const menuItem = await createMenuItem();
    /* Créer 3 commandes */
    for (let i = 0; i < 3; i++) {
      await request(app).post('/api/v1/orders').send(validOrder(menuItem._id.toString()));
    }
  });

  it('✅ retourne toutes les commandes', async () => {
    const res = await request(app)
      .get('/api/v1/admin/orders')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(3);
    expect(res.body).toHaveProperty('pagination');
  });

  it('✅ filtre par statut', async () => {
    const res = await request(app)
      .get('/api/v1/admin/orders?status=en-attente')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    res.body.data.forEach(o => expect(o.status).toBe('en-attente'));
  });

  it('✅ pagine correctement', async () => {
    const res = await request(app)
      .get('/api/v1/admin/orders?page=1&limit=2')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(2);
    expect(res.body.pagination.total).toBe(3);
  });
});
