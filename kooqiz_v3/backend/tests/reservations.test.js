/**
 * tests/reservations.test.js
 * Tests des endpoints réservations
 */

require('./setup');

const request = require('supertest');
const app     = require('../src/app');
const User    = require('../src/models/User');

/* ---- Helper admin ---- */
const createAdmin = async () => {
  await User.create({ name: 'Admin', email: 'admin@test.com', password: 'AdminPass1', role: 'admin' });
  const login = await request(app).post('/api/v1/auth/login').send({ email: 'admin@test.com', password: 'AdminPass1' });
  return login.body.data.accessToken;
};

const tomorrow = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
};

const validReservation = () => ({
  customer: {
    name:  'Jean Dupont',
    phone: '+22961234567',
    email: 'jean@test.com',
  },
  date:    tomorrow(),
  time:    '19:00',
  guests:  4,
  occasion: 'anniversaire',
  specialRequests: 'Table près de la fenêtre si possible',
});

/* ============================================================
   POST /reservations  — Créer une réservation
   ============================================================ */
describe('POST /api/v1/reservations', () => {

  it('✅ crée une réservation avec des données valides', async () => {
    const res = await request(app)
      .post('/api/v1/reservations')
      .send(validReservation());

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('referenceNumber');
    expect(res.body.data.status).toBe('en-attente');
    expect(res.body.data.guests).toBe(4);
  });

  it('❌ rejette sans nom client (422)', async () => {
    const r = validReservation();
    delete r.customer.name;
    const res = await request(app).post('/api/v1/reservations').send(r);
    expect(res.status).toBe(422);
  });

  it('❌ rejette sans téléphone (422)', async () => {
    const r = validReservation();
    delete r.customer.phone;
    const res = await request(app).post('/api/v1/reservations').send(r);
    expect(res.status).toBe(422);
  });

  it('❌ rejette 0 convives (422)', async () => {
    const res = await request(app)
      .post('/api/v1/reservations')
      .send({ ...validReservation(), guests: 0 });
    expect(res.status).toBe(422);
  });

  it('❌ retourne 409 quand le créneau est complet (8 résa)', async () => {
    /* Créer 8 réservations sur le même créneau */
    for (let i = 0; i < 8; i++) {
      await request(app)
        .post('/api/v1/reservations')
        .send({ ...validReservation(), customer: { name: `Client ${i}`, phone: `+2296100000${i}` } });
    }

    const res = await request(app)
      .post('/api/v1/reservations')
      .send(validReservation());

    expect(res.status).toBe(409);
  });
});

/* ============================================================
   GET /reservations/slots
   ============================================================ */
describe('GET /api/v1/reservations/slots', () => {

  it('✅ retourne les créneaux disponibles pour une date', async () => {
    const res = await request(app)
      .get(`/api/v1/reservations/slots?date=${tomorrow()}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('slots');
    expect(Array.isArray(res.body.data.slots)).toBe(true);
  });
});

/* ============================================================
   PATCH /admin/reservations/:id/status
   ============================================================ */
describe('PATCH /api/v1/admin/reservations/:id/status', () => {

  let adminToken;
  let resId;

  beforeEach(async () => {
    adminToken = await createAdmin();
    const res  = await request(app)
      .post('/api/v1/reservations')
      .send(validReservation());
    resId = res.body.data._id;
  });

  it('✅ confirme une réservation', async () => {
    const res = await request(app)
      .patch(`/api/v1/admin/reservations/${resId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'confirmee', note: 'Confirmé !' });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('confirmee');
  });

  it('✅ annule une réservation', async () => {
    const res = await request(app)
      .patch(`/api/v1/admin/reservations/${resId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'annulee', cancelReason: 'Fermeture exceptionnelle' });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('annulee');
  });

  it('❌ rejette un statut invalide (422)', async () => {
    const res = await request(app)
      .patch(`/api/v1/admin/reservations/${resId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'statut-invalide' });

    expect(res.status).toBe(422);
  });

  it('❌ rejette sans token (401)', async () => {
    const res = await request(app)
      .patch(`/api/v1/admin/reservations/${resId}/status`)
      .send({ status: 'confirmee' });

    expect(res.status).toBe(401);
  });
});

/* ============================================================
   GET /admin/reservations
   ============================================================ */
describe('GET /api/v1/admin/reservations', () => {

  let adminToken;

  beforeEach(async () => {
    adminToken = await createAdmin();
    for (let i = 0; i < 3; i++) {
      await request(app)
        .post('/api/v1/reservations')
        .send({
          ...validReservation(),
          time:     `1${i + 8}:00`,
          customer: { name: `Client ${i}`, phone: `+2296000000${i}` },
        });
    }
  });

  it('✅ retourne toutes les réservations', async () => {
    const res = await request(app)
      .get('/api/v1/admin/reservations')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(3);
  });

  it('✅ filtre par statut', async () => {
    const res = await request(app)
      .get('/api/v1/admin/reservations?status=en-attente')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    res.body.data.forEach(r => expect(r.status).toBe('en-attente'));
  });
});
