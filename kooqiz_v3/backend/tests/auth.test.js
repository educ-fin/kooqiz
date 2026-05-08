/**
 * tests/auth.test.js
 * Tests des endpoints d'authentification
 */

require('./setup');

const request  = require('supertest');
const app      = require('../src/app');

/* ---- Données de test ---- */
const validUser = {
  name:     'Test User',
  email:    'test@kooqiz.com',
  password: 'TestPass1',
  phone:    '+22961000000',
};

let accessToken;
let refreshToken;

/* ============================================================
   POST /auth/register
   ============================================================ */
describe('POST /api/v1/auth/register', () => {

  it('✅ crée un compte avec des données valides', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send(validUser);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('accessToken');
    expect(res.body.data).toHaveProperty('refreshToken');
    expect(res.body.data.user.email).toBe(validUser.email);
    expect(res.body.data.user.role).toBe('client');
    expect(res.body.data.user).not.toHaveProperty('password');
  });

  it('❌ rejette un email déjà utilisé (409)', async () => {
    await request(app).post('/api/v1/auth/register').send(validUser);
    const res = await request(app).post('/api/v1/auth/register').send(validUser);

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('❌ rejette un mot de passe trop faible (422)', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ ...validUser, password: '123' });

    expect(res.status).toBe(422);
    expect(res.body.errors).toBeDefined();
  });

  it('❌ rejette sans email (422)', async () => {
    const { email, ...noEmail } = validUser;
    const res = await request(app).post('/api/v1/auth/register').send(noEmail);
    expect(res.status).toBe(422);
  });

  it('❌ rejette un email invalide (422)', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ ...validUser, email: 'not-an-email' });
    expect(res.status).toBe(422);
  });
});

/* ============================================================
   POST /auth/login
   ============================================================ */
describe('POST /api/v1/auth/login', () => {

  beforeEach(async () => {
    await request(app).post('/api/v1/auth/register').send(validUser);
  });

  it('✅ connecte avec des identifiants corrects', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: validUser.email, password: validUser.password });

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('accessToken');
    expect(res.body.data).toHaveProperty('refreshToken');

    accessToken  = res.body.data.accessToken;
    refreshToken = res.body.data.refreshToken;
  });

  it('❌ rejette un mauvais mot de passe (401)', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: validUser.email, password: 'WrongPass1' });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('❌ rejette un email inexistant (401)', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'nobody@kooqiz.com', password: 'TestPass1' });

    expect(res.status).toBe(401);
  });
});

/* ============================================================
   POST /auth/refresh
   ============================================================ */
describe('POST /api/v1/auth/refresh', () => {

  beforeEach(async () => {
    await request(app).post('/api/v1/auth/register').send(validUser);
    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: validUser.email, password: validUser.password });
    refreshToken = login.body.data.refreshToken;
  });

  it('✅ retourne un nouveau accessToken', async () => {
    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken });

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('accessToken');
  });

  it('❌ rejette un token invalide (401)', async () => {
    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: 'invalid.token.here' });

    expect(res.status).toBe(401);
  });

  it('❌ rejette sans token (401)', async () => {
    const res = await request(app).post('/api/v1/auth/refresh').send({});
    expect(res.status).toBe(401);
  });
});

/* ============================================================
   GET /auth/me
   ============================================================ */
describe('GET /api/v1/auth/me', () => {

  beforeEach(async () => {
    await request(app).post('/api/v1/auth/register').send(validUser);
    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: validUser.email, password: validUser.password });
    accessToken = login.body.data.accessToken;
  });

  it('✅ retourne le profil de l'utilisateur connecté', async () => {
    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.email).toBe(validUser.email);
    expect(res.body.data).not.toHaveProperty('password');
  });

  it('❌ rejette sans token (401)', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
  });

  it('❌ rejette un token invalide (401)', async () => {
    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer invalid.token');
    expect(res.status).toBe(401);
  });
});

/* ============================================================
   PUT /auth/change-password
   ============================================================ */
describe('PUT /api/v1/auth/change-password', () => {

  beforeEach(async () => {
    await request(app).post('/api/v1/auth/register').send(validUser);
    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: validUser.email, password: validUser.password });
    accessToken = login.body.data.accessToken;
  });

  it('✅ change le mot de passe avec succès', async () => {
    const res = await request(app)
      .put('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ currentPassword: validUser.password, newPassword: 'NewPass123' });

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('accessToken');
  });

  it('❌ rejette avec un mauvais mot de passe actuel (400)', async () => {
    const res = await request(app)
      .put('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ currentPassword: 'WrongPass1', newPassword: 'NewPass123' });

    expect(res.status).toBe(400);
  });
});

/* ============================================================
   POST /auth/logout
   ============================================================ */
describe('POST /api/v1/auth/logout', () => {

  it('✅ déconnecte l'utilisateur', async () => {
    await request(app).post('/api/v1/auth/register').send(validUser);
    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: validUser.email, password: validUser.password });

    const res = await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${login.body.data.accessToken}`);

    expect(res.status).toBe(200);
  });
});
