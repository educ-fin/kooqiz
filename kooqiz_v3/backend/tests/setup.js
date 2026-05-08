/**
 * tests/setup.js
 * Configuration globale Jest — MongoDB In-Memory
 */

const mongoose            = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongoServer;

/* Démarre MongoDB en mémoire avant tous les tests */
beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri   = mongoServer.getUri();
  await mongoose.connect(uri);
});

/* Vide toutes les collections après chaque test */
afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
});

/* Ferme la connexion et arrête le serveur après tous les tests */
afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  await mongoServer.stop();
});
