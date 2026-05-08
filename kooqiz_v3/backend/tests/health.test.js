/**
 * tests/health.test.js
 * Test du healthcheck et routes système
 */

require('./setup');

const request = require('supertest');
const app     = require('../src/app');

describe('GET /api/v1/health', () => {
  it('✅ retourne 200 avec les infos système', async () => {
    const res = await request(app).get('/api/v1/health');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body).toHaveProperty('version');
    expect(res.body).toHaveProperty('uptime');
    expect(res.body).toHaveProperty('time');
  });
});

describe('Route inconnue', () => {
  it('❌ retourne 404 pour une route inexistante', async () => {
    const res = await request(app).get('/api/v1/route-qui-nexiste-pas');
    expect(res.status).toBe(404);
  });
});
