/**
 * tests/menu.test.js
 * Tests des endpoints menu (public + admin)
 */

require('./setup');

const request  = require('supertest');
const app      = require('../src/app');
const User     = require('../src/models/User');

/* ---- Helpers ---- */
const createAdmin = async () => {
  const admin = await User.create({
    name:     'Admin Test',
    email:    'admin@test.com',
    password: 'AdminPass1',
    role:     'admin',
  });
  const login = await request(app)
    .post('/api/v1/auth/login')
    .send({ email: 'admin@test.com', password: 'AdminPass1' });
  return login.body.data.accessToken;
};

const validMenuItem = {
  name:        'Bubble Tea Taro',
  description: 'Délicieux bubble tea à la taro avec perles de tapioca noires',
  category:    'bubble-tea',
  price:       2500,
  emoji:       '🧋',
  badge:       'Populaire',
};

let adminToken;

beforeEach(async () => {
  adminToken = await createAdmin();
});

/* ============================================================
   POST /admin/menu  — Créer un produit
   ============================================================ */
describe('POST /api/v1/admin/menu', () => {

  it('✅ crée un produit avec des données valides', async () => {
    const res = await request(app)
      .post('/api/v1/admin/menu')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('name',        validMenuItem.name)
      .field('description', validMenuItem.description)
      .field('category',    validMenuItem.category)
      .field('price',       validMenuItem.price)
      .field('emoji',       validMenuItem.emoji);

    expect(res.status).toBe(201);
    expect(res.body.data.name).toBe(validMenuItem.name);
    expect(res.body.data.category).toBe(validMenuItem.category);
    expect(res.body.data.price).toBe(validMenuItem.price);
    expect(res.body.data).toHaveProperty('slug');
  });

  it('❌ rejette sans token (401)', async () => {
    const res = await request(app)
      .post('/api/v1/admin/menu')
      .field('name', 'Test')
      .field('description', 'Test')
      .field('category', 'bubble-tea')
      .field('price', 2000);

    expect(res.status).toBe(401);
  });

  it('❌ rejette une catégorie invalide (422)', async () => {
    const res = await request(app)
      .post('/api/v1/admin/menu')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('name',        'Test')
      .field('description', 'Une description valide pour le test')
      .field('category',    'categorie-inexistante')
      .field('price',       1500);

    expect(res.status).toBe(422);
  });

  it('❌ rejette un prix négatif (422)', async () => {
    const res = await request(app)
      .post('/api/v1/admin/menu')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('name',        'Test')
      .field('description', 'Description valide pour le test produit')
      .field('category',    'boissons')
      .field('price',       -100);

    expect(res.status).toBe(422);
  });
});

/* ============================================================
   GET /menu  — Liste publique
   ============================================================ */
describe('GET /api/v1/menu', () => {

  beforeEach(async () => {
    /* Créer 3 produits de test */
    for (const item of [
      { ...validMenuItem, name: 'Produit A', category: 'bubble-tea', isAvailable: true },
      { ...validMenuItem, name: 'Produit B', category: 'patisseries', price: 1500, isAvailable: true },
      { ...validMenuItem, name: 'Produit C', category: 'boissons', isAvailable: false },
    ]) {
      await request(app)
        .post('/api/v1/admin/menu')
        .set('Authorization', `Bearer ${adminToken}`)
        .field('name',        item.name)
        .field('description', item.description)
        .field('category',    item.category)
        .field('price',       item.price);
    }
  });

  it('✅ retourne les produits disponibles', async () => {
    const res = await request(app).get('/api/v1/menu');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('✅ filtre par catégorie', async () => {
    const res = await request(app).get('/api/v1/menu?category=bubble-tea');

    expect(res.status).toBe(200);
    res.body.data.forEach(item => {
      expect(item.category).toBe('bubble-tea');
    });
  });

  it('✅ retourne la pagination', async () => {
    const res = await request(app).get('/api/v1/menu?limit=2&page=1');

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('pagination');
    expect(res.body.pagination).toHaveProperty('total');
    expect(res.body.pagination).toHaveProperty('page');
  });
});

/* ============================================================
   GET /menu/categories
   ============================================================ */
describe('GET /api/v1/menu/categories', () => {

  it('✅ retourne les catégories', async () => {
    const res = await request(app).get('/api/v1/menu/categories');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});

/* ============================================================
   PATCH /admin/menu/:id/toggle
   ============================================================ */
describe('PATCH /api/v1/admin/menu/:id/toggle', () => {

  it('✅ bascule la disponibilité d'un produit', async () => {
    const create = await request(app)
      .post('/api/v1/admin/menu')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('name',        'Toggle Test')
      .field('description', 'Description du produit de test toggle')
      .field('category',    'boissons')
      .field('price',       1000);

    const id      = create.body.data._id;
    const initial = create.body.data.isAvailable;

    const res = await request(app)
      .patch(`/api/v1/admin/menu/${id}/toggle`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.isAvailable).toBe(!initial);
  });
});

/* ============================================================
   DELETE /admin/menu/:id
   ============================================================ */
describe('DELETE /api/v1/admin/menu/:id', () => {

  it('✅ supprime un produit', async () => {
    const create = await request(app)
      .post('/api/v1/admin/menu')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('name',        'À supprimer')
      .field('description', 'Ce produit va être supprimé dans le test')
      .field('category',    'glaces')
      .field('price',       500);

    const id  = create.body.data._id;
    const res = await request(app)
      .delete(`/api/v1/admin/menu/${id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);

    const check = await request(app).get(`/api/v1/menu/${id}`);
    expect(check.status).toBe(404);
  });

  it('❌ retourne 404 pour un ID inexistant', async () => {
    const res = await request(app)
      .delete('/api/v1/admin/menu/000000000000000000000000')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(404);
  });
});
