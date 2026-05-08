# Kooqiz — SPA Restaurant & Pâtisserie

> Application web monopage (SPA) pour le restaurant-pâtisserie **Kooqiz** à Cotonou, Bénin.
> Développée en **Vanilla HTML5 / CSS3 / JavaScript** sans aucun framework.

---

## Architecture du projet

```
kooqiz/
├── index.html                  ← Shell unique de la SPA
├── server.js                   ← Serveur dev Node.js (zéro dépendance)
├── .htaccess                   ← Config Apache (SPA routing)
├── nginx.conf                  ← Config Nginx (production)
│
├── css/
│   ├── main.css                ← Styles principaux (~1 500 lignes)
│   └── animations.css          ← Animations avancées (~330 lignes)
│
├── js/
│   ├── app.js                  ← Bootstrap + footer partagé + hooks
│   │
│   ├── utils/
│   │   ├── router.js           ← SPA Router (History API pushState)
│   │   ├── cart.js             ← Panier (localStorage persistant)
│   │   ├── data.js             ← Menu complet (9 catégories, 70+ produits)
│   │   └── helpers.js          ← formatPrice, showToast, debounce
│   │
│   ├── components/
│   │   ├── navbar.js           ← Navbar (scroll, mobile, cart drawer)
│   │   ├── productCard.js      ← Carte produit + effet 3D hover
│   │   ├── modal.js            ← Modal réutilisable + modal produit
│   │   └── ui.js               ← Scroll progress, back-to-top, WhatsApp,
│   │                              accordéon, compteurs animés, card clicks
│   │
│   └── pages/
│       ├── home.js             ← Accueil (hero 3D + stats + best-sellers...)
│       ├── menu.js             ← Menu (filtres + recherche + catégories)
│       ├── order.js            ← Commande (panier + formulaire livraison)
│       ├── reservation.js      ← Réservation (formulaire + confirmation)
│       ├── gallery.js          ← À propos (story + galerie + équipe)
│       ├── contact.js          ← Contact (formulaire + coordonnées)
│       ├── faq.js              ← FAQ (accordéon interactif)
│       └── notFound.js         ← Page 404 personnalisée
│
├── three/
│   └── hero3d.js               ← Scène Three.js (bubble tea 3D + particules)
│
└── assets/
    └── svg/
        ├── logo.svg            ← Logo vectoriel Kooqiz
        └── favicon.svg         ← Favicon SVG
```

---

## Démarrage rapide

### Option 1 — Serveur Node.js intégré (recommandé)

```bash
# Depuis le dossier kooqiz/
node server.js

# Sur un port personnalisé
node server.js --port=3000
```
Ouvrez **http://localhost:8080**

> Aucune dépendance npm requise — Node.js suffit.

### Option 2 — Python (si disponible)

```bash
python3 -m http.server 8080
```

### Option 3 — Live Server (VS Code)

Installez l'extension **Live Server** → clic droit sur `index.html` → *Open with Live Server*

> ⚠️ Ne pas ouvrir `index.html` directement via `file://` — le routing History API requiert un serveur HTTP.

---

## Pages & Routes

| Route          | Page               | Description                              |
|----------------|--------------------|------------------------------------------|
| `/`            | Accueil            | Hero 3D, stats, best-sellers, téstimonials|
| `/menu`        | Menu               | 9 catégories, filtres, recherche live    |
| `/commande`    | Commander          | Panier complet + formulaire livraison    |
| `/reservation` | Réservation        | Formulaire + confirmation                |
| `/galerie`     | À propos / Galerie | Story, équipe, valeurs, galerie          |
| `/contact`     | Contact            | Formulaire + coordonnées + réseaux       |
| `/faq`         | FAQ                | Accordéon interactif                     |
| `/*`           | 404                | Page non trouvée                         |

---

## Fonctionnalités

### Navigation SPA
- History API (`pushState`) — navigation sans rechargement
- Mise à jour du `<title>` à chaque route
- Restauration scroll position

### Panier
- Persistance `localStorage`
- Ajout / suppression / modification quantité
- Drawer latéral animé
- Total mis à jour en temps réel

### Three.js Hero
- Bubble tea 3D (LatheGeometry)
- Tranche de gâteau (ExtrudeGeometry)
- 120 particules dorées animées
- 3 anneaux orbitaux
- Parallax souris
- Nettoyage automatique au changement de page

### UI / UX
- Loader splash avec barre de progression
- Scroll reveal (IntersectionObserver)
- Barre de progression de scroll
- Bouton back-to-top
- Bouton WhatsApp flottant
- Toast notifications
- Modal produit détaillé avec quantité
- Compteurs animés (stats)
- Accordéon FAQ
- Effet 3D hover sur les cartes
- Design 100% responsive (mobile-first)

---

## Catégories du menu

| Catégorie           | Articles |
|---------------------|----------|
| Petit Déjeuner      | 6        |
| Sandwichs           | 6        |
| Crêpes & Gaufres    | 6        |
| Déjeuner            | 6        |
| Pizzas              | 6        |
| Pâtisseries         | 6        |
| Bubble Tea          | 6        |
| Boissons            | 6        |
| Glaces & Sorbets    | 4        |
| **Total**           | **52**   |

---

## Stack technique

| Technologie      | Usage                              |
|------------------|------------------------------------|
| HTML5            | Structure sémantique, accessibilité|
| CSS3             | Variables CSS, Grid, Flexbox, animations |
| Vanilla JS ES6+  | Classes, modules (via `<script>`), Promises |
| Three.js r128    | Scène 3D hero                      |
| Font Awesome 6   | Icônes                             |
| Google Fonts     | Cormorant Garamond + Jost          |
| localStorage     | Persistance du panier              |
| History API      | Routing SPA                        |
| IntersectionObserver | Scroll reveal animations       |

---

## Déploiement

### Apache
Copier `.htaccess` à la racine du vhost. Activer `mod_rewrite`.

### Nginx
Utiliser `nginx.conf` comme base de configuration.

### Hébergements statiques (Netlify, Vercel, etc.)
Créer un fichier `_redirects` (Netlify) :
```
/* /index.html 200
```
Ou `vercel.json` :
```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

---

## Design System

| Variable              | Valeur      | Usage                    |
|-----------------------|-------------|--------------------------|
| `--choco-deep`        | `#2A1509`   | Fond sombre, navbar      |
| `--choco-dark`        | `#4A2C1F`   | Titre, boutons principaux|
| `--choco-mid`         | `#6B3E2A`   | Accents, hover           |
| `--cream-light`       | `#FDF7F2`   | Fond principal           |
| `--cream`             | `#F5EDE4`   | Fond sections alternées  |
| `--gold`              | `#C9A84C`   | Accents dorés            |
| `--gold-light`        | `#E8C97A`   | Textes sur fond sombre   |
| `--font-display`      | Cormorant Garamond | Titres, prix    |
| `--font-body`         | Jost        | Corps, labels            |

---

*Kooqiz — Fait avec amour à Cotonou, Bénin*
