/**
 * src/config/swagger.js
 * Configuration Swagger / OpenAPI 3.0 pour Kooqiz API
 */

const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Kooqiz API',
      version: '1.0.0',
      description: `
## API REST pour Kooqiz — Restaurant & Pâtisserie 🍰

### Authentification
La plupart des routes admin nécessitent un **JWT Bearer Token**.
1. Appelez \`POST /auth/login\` avec vos identifiants
2. Copiez le champ \`accessToken\` de la réponse
3. Cliquez sur **Authorize** (🔒) et entrez \`Bearer <votre_token>\`

### Rôles
- **client** : créer commandes, réservations, voir son profil
- **staff** : gérer commandes et réservations (admin panel)
- **admin** : accès complet + statistiques + gestion utilisateurs

### Codes de réponse communs
| Code | Signification |
|------|--------------|
| 200 | Succès |
| 201 | Créé avec succès |
| 400 | Données invalides |
| 401 | Non authentifié |
| 403 | Accès refusé |
| 404 | Ressource introuvable |
| 409 | Conflit (ex: email déjà utilisé) |
| 422 | Erreur de validation Joi |
| 429 | Trop de requêtes (rate limit) |
| 500 | Erreur serveur interne |
      `,
      contact: {
        name: 'Kooqiz Support',
        email: 'dev@kooqiz.com',
      },
    },
    servers: [
      {
        url: `http://localhost:${process.env.PORT || 5000}/api/v1`,
        description: 'Serveur de développement',
      },
      {
        url: 'https://api.kooqiz.com/api/v1',
        description: 'Serveur de production',
      },
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Entrez votre JWT token : Bearer <token>',
        },
      },
      schemas: {
        /* ---- Succès générique ---- */
        ApiSuccess: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            message: { type: 'string', example: 'Opération réussie' },
            data:    { type: 'object' },
          },
        },
        ApiError: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string', example: 'Une erreur est survenue' },
            errors:  { type: 'array', items: { type: 'object' } },
          },
        },
        /* ---- User ---- */
        User: {
          type: 'object',
          properties: {
            _id:       { type: 'string', example: '64a1b2c3d4e5f6a7b8c9d0e1' },
            name:      { type: 'string', example: 'Kofi Mensah' },
            email:     { type: 'string', format: 'email', example: 'kofi@example.com' },
            phone:     { type: 'string', example: '+22961000000' },
            role:      { type: 'string', enum: ['client', 'staff', 'admin'], example: 'client' },
            isActive:  { type: 'boolean', example: true },
            lastLogin: { type: 'string', format: 'date-time' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        AuthResponse: {
          type: 'object',
          properties: {
            success:      { type: 'boolean', example: true },
            message:      { type: 'string', example: 'Connexion réussie' },
            data: {
              type: 'object',
              properties: {
                accessToken:  { type: 'string', example: 'eyJhbGciOiJIUzI1NiIs...' },
                refreshToken: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIs...' },
                user:         { $ref: '#/components/schemas/User' },
              },
            },
          },
        },
        /* ---- MenuItem ---- */
        MenuItem: {
          type: 'object',
          properties: {
            _id:          { type: 'string', example: '64a1b2c3d4e5f6a7b8c9d0e1' },
            name:         { type: 'string', example: 'Bubble Tea Taro' },
            slug:         { type: 'string', example: 'bubble-tea-taro-1699000000000' },
            description:  { type: 'string', example: 'Délicieux bubble tea à la taro avec perles de tapioca' },
            category:     { type: 'string', enum: ['petit-dejeuner','sandwichs','crepes','dejeuner','pizzas','patisseries','bubble-tea','boissons','glaces'], example: 'bubble-tea' },
            price:        { type: 'number', example: 2500 },
            discountPrice:{ type: 'number', example: 2000, nullable: true },
            emoji:        { type: 'string', example: '🧋' },
            badge:        { type: 'string', enum: ['Nouveau','Populaire','Best-seller','Signature','Incontournable','N°1','Piquant','Sur cmd'], nullable: true },
            isAvailable:  { type: 'boolean', example: true },
            isFeatured:   { type: 'boolean', example: false },
            images:       { type: 'array', items: { type: 'object', properties: { url: { type: 'string' }, alt: { type: 'string' }, isPrimary: { type: 'boolean' } } } },
            variants:     { type: 'array', items: { type: 'object', properties: { label: { type: 'string' }, price: { type: 'number' } } } },
            allergens:    { type: 'array', items: { type: 'string' } },
            tags:         { type: 'array', items: { type: 'string' } },
            createdAt:    { type: 'string', format: 'date-time' },
          },
        },
        /* ---- Order ---- */
        Order: {
          type: 'object',
          properties: {
            _id:         { type: 'string' },
            orderNumber: { type: 'string', example: 'KQZ-20240101-AB12' },
            customer: {
              type: 'object',
              properties: {
                name:  { type: 'string', example: 'Ama Koffi' },
                phone: { type: 'string', example: '+22967000000' },
                email: { type: 'string', example: 'ama@example.com' },
              },
            },
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name:     { type: 'string' },
                  price:    { type: 'number' },
                  quantity: { type: 'integer' },
                  emoji:    { type: 'string' },
                },
              },
            },
            delivery: {
              type: 'object',
              properties: {
                type:    { type: 'string', enum: ['livraison','emporter','sur-place'] },
                address: { type: 'string' },
                quarter: { type: 'string' },
              },
            },
            status:    { type: 'string', enum: ['en-attente','confirmee','en-preparation','prete','en-livraison','livree','annulee'] },
            subtotal:  { type: 'number', example: 5000 },
            deliveryFee:{ type: 'number', example: 500 },
            total:     { type: 'number', example: 5500 },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        /* ---- Reservation ---- */
        Reservation: {
          type: 'object',
          properties: {
            _id:             { type: 'string' },
            referenceNumber: { type: 'string', example: 'RES-20240101-XY99' },
            customer: {
              type: 'object',
              properties: {
                name:  { type: 'string', example: 'Jean Dupont' },
                phone: { type: 'string', example: '+22961234567' },
                email: { type: 'string', example: 'jean@example.com' },
              },
            },
            date:           { type: 'string', format: 'date', example: '2024-12-25' },
            time:           { type: 'string', example: '19:00' },
            guests:         { type: 'integer', example: 4 },
            occasion:       { type: 'string', enum: ['aucune','anniversaire','romantique','affaires','famille','autre'] },
            status:         { type: 'string', enum: ['en-attente','confirmee','annulee','terminee','no-show'] },
            specialRequests:{ type: 'string' },
            createdAt:      { type: 'string', format: 'date-time' },
          },
        },
        /* ---- Pagination ---- */
        Pagination: {
          type: 'object',
          properties: {
            total:       { type: 'integer', example: 100 },
            page:        { type: 'integer', example: 1 },
            limit:       { type: 'integer', example: 20 },
            totalPages:  { type: 'integer', example: 5 },
            hasNextPage: { type: 'boolean', example: true },
            hasPrevPage: { type: 'boolean', example: false },
          },
        },
      },
      parameters: {
        PageParam: {
          in: 'query', name: 'page', schema: { type: 'integer', default: 1 }, description: 'Numéro de page',
        },
        LimitParam: {
          in: 'query', name: 'limit', schema: { type: 'integer', default: 20, maximum: 100 }, description: 'Nombre de résultats par page',
        },
      },
      responses: {
        Unauthorized: {
          description: 'Token manquant ou invalide',
          content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' }, example: { success: false, message: 'Token manquant ou invalide.' } } },
        },
        Forbidden: {
          description: 'Accès refusé — rôle insuffisant',
          content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' }, example: { success: false, message: 'Accès refusé.' } } },
        },
        NotFound: {
          description: 'Ressource introuvable',
          content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' }, example: { success: false, message: 'Ressource introuvable.' } } },
        },
        ValidationError: {
          description: 'Erreur de validation',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ApiError' },
              example: { success: false, message: 'Données invalides', errors: [{ field: 'email', message: 'Format email invalide' }] },
            },
          },
        },
      },
    },
    tags: [
      { name: 'Auth',         description: 'Authentification et gestion du profil' },
      { name: 'Menu',         description: 'Consultation du menu (public)' },
      { name: 'Orders',       description: 'Commandes (public + admin)' },
      { name: 'Reservations', description: 'Réservations (public + admin)' },
      { name: 'Admin - Menu', description: 'Gestion du menu (admin/staff)' },
      { name: 'Admin - Orders',       description: 'Gestion des commandes (admin/staff)' },
      { name: 'Admin - Reservations', description: 'Gestion des réservations (admin/staff)' },
      { name: 'Admin - Stats',        description: 'Statistiques & KPIs (admin uniquement)' },
      { name: 'Admin - Users',        description: 'Gestion des utilisateurs (admin uniquement)' },
      { name: 'System',       description: 'Health check et infos système' },
    ],
  },
  apis: [
    './src/docs/*.yaml',
    './src/routes/*.js',
  ],
};

module.exports = swaggerJsdoc(options);
