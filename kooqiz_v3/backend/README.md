# 🍰 Kooqiz Backend API

API REST + WebSocket pour **Kooqiz** — Restaurant & Pâtisserie à Cotonou.

---

## 🚀 Démarrage rapide

```bash
# 1. Cloner et installer
npm install

# 2. Variables d'environnement
cp .env.example .env
# Éditer .env avec vos valeurs (MongoDB, JWT, Cloudinary…)

# 3. Peupler la base (optionnel)
npm run seed

# 4. Démarrer en développement
npm run dev
```

L'API sera disponible sur `http://localhost:5000/api/v1`

---

## 📚 Documentation Swagger

Une fois le serveur démarré, la documentation interactive est disponible sur :

```
http://localhost:5000/api/v1/docs
```

> La Swagger UI permet de **tester tous les endpoints** directement depuis le navigateur.
> Cliquez sur **Authorize** 🔒 et collez votre `Bearer <token>` après vous être connecté.

Télécharger la spec OpenAPI au format JSON :
```
GET http://localhost:5000/api/v1/docs.json
```

---

## 🧪 Tests

```bash
# Lancer tous les tests avec couverture
npm test

# Mode watch (développement)
npm run test:watch
```

Les tests utilisent **MongoDB In-Memory** (pas besoin d'une instance MongoDB active).

### Couverture des tests

| Fichier | Endpoints testés |
|---------|-----------------|
| `auth.test.js` | register, login, refresh, logout, me, change-password |
| `menu.test.js` | CRUD menu, toggle disponibilité, filtres, pagination |
| `orders.test.js` | créer commande, suivi, mise à jour statut, liste admin |
| `reservations.test.js` | créer réservation, créneaux, statut, liste admin |
| `stats.test.js` | dashboard, revenue, products, reservations, clients |
| `health.test.js` | healthcheck, 404 |

---

## 📋 Endpoints

### Auth — `/api/v1/auth`
| Méthode | Route | Auth | Description |
|---------|-------|------|-------------|
| POST | `/register` | ❌ | Créer un compte |
| POST | `/login` | ❌ | Se connecter |
| POST | `/refresh` | ❌ | Renouveler le token |
| POST | `/logout` | ✅ | Se déconnecter |
| GET | `/me` | ✅ | Voir son profil |
| PUT | `/me` | ✅ | Modifier son profil |
| PUT | `/change-password` | ✅ | Changer son mot de passe |

### Menu public — `/api/v1/menu`
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/` | Lister le menu (filtres, pagination) |
| GET | `/categories` | Catégories avec comptage |
| GET | `/featured` | Produits mis en avant |
| GET | `/:id` | Détail d'un produit |

### Commandes — `/api/v1/orders`
| Méthode | Route | Auth | Description |
|---------|-------|------|-------------|
| POST | `/` | ❌ opt. | Passer une commande |
| GET | `/track/:number` | ❌ | Suivre une commande |
| GET | `/:id` | ✅ | Détail (client connecté) |

### Réservations — `/api/v1/reservations`
| Méthode | Route | Auth | Description |
|---------|-------|------|-------------|
| POST | `/` | ❌ opt. | Créer une réservation |
| GET | `/slots` | ❌ | Créneaux disponibles |

### Admin Menu — `/api/v1/admin/menu`
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/` | Liste complète (avec indisponibles) |
| POST | `/` | Créer un produit |
| PUT | `/:id` | Modifier un produit |
| DELETE | `/:id` | Supprimer un produit |
| PATCH | `/:id/toggle` | Activer / désactiver |
| DELETE | `/:id/images/:publicId` | Supprimer une image |

### Admin Commandes — `/api/v1/admin/orders`
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/` | Toutes les commandes |
| GET | `/:id` | Détail |
| PATCH | `/:id/status` | Mettre à jour le statut |
| DELETE | `/:id` | Supprimer (admin only) |

### Admin Réservations — `/api/v1/admin/reservations`
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/` | Toutes les réservations |
| GET | `/calendar` | Vue calendrier |
| GET | `/:id` | Détail |
| PATCH | `/:id/status` | Mettre à jour le statut |
| DELETE | `/:id` | Supprimer (admin only) |

### Admin Stats — `/api/v1/admin/stats` 🔒 admin only
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/dashboard` | KPIs + graphiques principaux |
| GET | `/revenue` | CA détaillé par période |
| GET | `/products` | Top produits + jamais commandés |
| GET | `/reservations` | Stats & taux des réservations |
| GET | `/clients` | Analyse base clients |

### Admin Utilisateurs — `/api/v1/admin/users` 🔒 admin only
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/` | Lister les utilisateurs |
| PATCH | `/:id/toggle` | Activer / désactiver un compte |

---

## 🔐 Variables d'environnement clés

```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://localhost:27017/kooqiz
JWT_SECRET=<secret_fort>
JWT_REFRESH_SECRET=<autre_secret_fort>
CLOUDINARY_CLOUD_NAME=<votre_cloud>
CLOUDINARY_API_KEY=<votre_key>
CLOUDINARY_API_SECRET=<votre_secret>
ALLOWED_ORIGINS=http://localhost:8080
SWAGGER_ENABLED=true          # activer Swagger en production
```

---

## 🏗️ Architecture

```
src/
├── app.js                    # Express app + middlewares + Swagger
├── server.js                 # Démarrage + Socket.io
├── config/
│   ├── database.js
│   ├── cloudinary.js
│   └── swagger.js            # ← Config OpenAPI 3.0
├── controllers/
│   ├── authController.js
│   ├── menuController.js
│   ├── orderController.js
│   ├── reservationController.js
│   └── statsController.js    # ← 5 endpoints stats
├── docs/                     # ← Specs YAML Swagger
│   ├── auth.yaml
│   ├── menu.yaml
│   ├── orders.yaml
│   ├── reservations.yaml
│   ├── stats.yaml
│   └── users.yaml
├── middlewares/
├── models/
├── routes/
│   └── adminRoutes.js        # ← Inclut les 5 routes stats
├── socket/
└── utils/

tests/
├── setup.js                  # MongoDB In-Memory
├── auth.test.js
├── menu.test.js
├── orders.test.js
├── reservations.test.js
├── stats.test.js
└── health.test.js
```

---

## ⚡ Technologies

- **Express 4** + **Mongoose 7** + **Socket.io 4**
- **Joi** — validation des requêtes
- **JWT** (access 7j + refresh 30j)
- **Cloudinary** — upload images
- **swagger-jsdoc** + **swagger-ui-express** — documentation
- **Jest** + **Supertest** + **MongoDB Memory Server** — tests
- **Helmet** + **rate-limit** + **mongo-sanitize** — sécurité

