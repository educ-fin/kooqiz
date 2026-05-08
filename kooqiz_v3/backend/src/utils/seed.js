/**
 * src/utils/seed.js
 * Peuple la base de données avec les données initiales
 * Usage : node src/utils/seed.js
 *         node src/utils/seed.js --reset  (supprime et recrée tout)
 */

require('dotenv').config();

const mongoose = require('mongoose');
const User     = require('../models/User');
const MenuItem = require('../models/MenuItem');
const logger   = require('./logger');

const RESET = process.argv.includes('--reset');

/* ============================================================
   DONNÉES DU MENU (basées sur le frontend Kooqiz)
   ============================================================ */
const MENU_SEED = [
  /* ---- Petit Déjeuner ---- */
  { name:'Formule Complète',    category:'petit-dejeuner', price:3500, emoji:'🍳', badge:'Populaire',     description:'Café ou thé, jus d\'orange, pain beurre confiture, œuf à la coque', isFeatured:true },
  { name:'Pancakes Maison',     category:'petit-dejeuner', price:2800, emoji:'🥞', badge:null,             description:'Pancakes moelleux, sirop d\'érable, fruits de saison' },
  { name:'Granola Bowl',        category:'petit-dejeuner', price:2500, emoji:'🥣', badge:null,             description:'Granola artisanal, yaourt grec, miel, fruits frais' },
  { name:'Avocado Toast',       category:'petit-dejeuner', price:3200, emoji:'🥑', badge:'Nouveau',        description:'Pain de seigle grillé, avocat, œufs pochés, graines' },
  { name:'Tartines Dorées',     category:'petit-dejeuner', price:2000, emoji:'🍞', badge:null,             description:'Pain brioché grillé, beurre demi-sel, confiture maison' },
  { name:'Omelette Fromage',    category:'petit-dejeuner', price:2200, emoji:'🍳', badge:null,             description:'Omelette onctueuse, fromage fondu, herbes fraîches' },

  /* ---- Sandwichs ---- */
  { name:'Club Kooqiz',         category:'sandwichs', price:3800, emoji:'🥪', badge:'Best-seller', description:'Poulet grillé, bacon, tomate, laitue, mayo maison', isFeatured:true },
  { name:'Croque Monsieur',     category:'sandwichs', price:2800, emoji:'🧀', badge:null,          description:'Jambon, emmental fondant, béchamel maison' },
  { name:'Burger Gourmet',      category:'sandwichs', price:5500, emoji:'🍔', badge:'Populaire',   description:'Steak haché, cheddar, oignons caramélisés, sauce secrète', isFeatured:true },
  { name:'Wrap Végétarien',     category:'sandwichs', price:3200, emoji:'🌯', badge:null,          description:'Légumes grillés, houmous, feta, roquette' },
  { name:'Bagel Saumon',        category:'sandwichs', price:4200, emoji:'🥯', badge:null,          description:'Saumon fumé, cream cheese, concombre, câpres' },
  { name:'Panini Thon',         category:'sandwichs', price:2600, emoji:'🥖', badge:null,          description:'Thon, maïs, tomate, mozzarella, pesto' },

  /* ---- Crêpes ---- */
  { name:'Crêpe Nutella',         category:'crepes', price:1800, emoji:'🥞', badge:'Populaire',   description:'Crêpe fine, Nutella généreux, noisettes concassées', isFeatured:true },
  { name:'Crêpe Complète',        category:'crepes', price:2400, emoji:'🍳', badge:null,           description:'Crêpe de blé noir, jambon, œuf, emmental' },
  { name:'Crêpe Fraise',          category:'crepes', price:2000, emoji:'🍓', badge:null,           description:'Crêpe fine, coulis de fraise, chantilly maison' },
  { name:'Gaufre Bruxelles',      category:'crepes', price:2200, emoji:'🧇', badge:null,           description:'Gaufre croustillante, sucre glace, chantilly, fruits' },
  { name:'Gaufre Caramel',        category:'crepes', price:2500, emoji:'🍦', badge:null,           description:'Gaufre, caramel au beurre salé, glace vanille' },
  { name:'Crêpe Banane-Chocolat', category:'crepes', price:2000, emoji:'🍫', badge:null,           description:'Crêpe, chocolat noir fondu, banane, amandes' },

  /* ---- Déjeuner ---- */
  { name:'Poulet Yassa',   category:'dejeuner', price:5500, emoji:'🍗', badge:'Signature', description:'Poulet mariné aux oignons caramélisés, citron, olives, riz', isFeatured:true },
  { name:'Thiébou Dieun',  category:'dejeuner', price:6000, emoji:'🐟', badge:null,        description:'Riz sénégalais au poisson, légumes, sauce tomate' },
  { name:'Steak Frites',   category:'dejeuner', price:7500, emoji:'🥩', badge:null,        description:'Steak grillé, frites dorées, salade verte, sauce au poivre' },
  { name:'Poulet Rôti',    category:'dejeuner', price:6500, emoji:'🍗', badge:null,        description:'Demi-poulet rôti, herbes de Provence, purée maison' },
  { name:'Alloco Crevettes',category:'dejeuner', price:5000, emoji:'🍌', badge:null,       description:'Plantains frits, crevettes sautées, sauce pimentée' },
  { name:'Riz Sauté Légumes',category:'dejeuner',price:4000, emoji:'🍚', badge:null,       description:'Riz cantonais, légumes croquants, œuf, sauce soja' },

  /* ---- Pizzas ---- */
  { name:'Margherita',      category:'pizzas', price:5500, emoji:'🍕', badge:null,      description:'Sauce tomate San Marzano, mozzarella di bufala, basilic frais' },
  { name:'Quattro Formaggi',category:'pizzas', price:7000, emoji:'🧀', badge:'Populaire', description:'Mozzarella, gorgonzola, parmesan, provolone', isFeatured:true },
  { name:'Poulet BBQ',      category:'pizzas', price:7500, emoji:'🍗', badge:null,      description:'Sauce BBQ maison, poulet, oignons rouges, poivrons' },
  { name:'Végétarienne',    category:'pizzas', price:6000, emoji:'🥗', badge:null,      description:'Légumes de saison grillés, pesto, roquette, parmesan' },
  { name:'Diavola',         category:'pizzas', price:7000, emoji:'🌶️', badge:'Piquant', description:'Salami piquant, chili, mozzarella, olives noires' },
  { name:'Calzone Kooqiz',  category:'pizzas', price:7000, emoji:'🫓', badge:null,      description:'Chausson farci, ricotta, épinards, jambon, sauce tomate' },

  /* ---- Pâtisseries ---- */
  { name:'Fondant Chocolat',  category:'patisseries', price:2500, emoji:'🍫', badge:'Incontournable', description:'Coulant au chocolat noir 70%, glace vanille bourbon', isFeatured:true },
  { name:'Tarte aux Fruits',  category:'patisseries', price:2200, emoji:'🍰', badge:null,             description:'Pâte sablée maison, crème pâtissière, fruits de saison' },
  { name:'Macaron Box',       category:'patisseries', price:4500, emoji:'🫠', badge:null,             description:'Assortiment de 6 macarons, saveurs du moment' },
  { name:'Cheesecake',        category:'patisseries', price:2800, emoji:'🍰', badge:'Populaire',      description:'New-York style, coulis de fruits rouges', isFeatured:true },
  { name:'Profiteroles',      category:'patisseries', price:2500, emoji:'🍮', badge:null,             description:'Choux à la crème, sauce chocolat chaude' },
  { name:'Gâteau Personnalisé',category:'patisseries',price:25000,emoji:'🎂', badge:'Sur cmd',        description:'Sur commande, design et saveur au choix' },

  /* ---- Bubble Tea ---- */
  { name:'Taro Milk Tea',     category:'bubble-tea', price:2800, emoji:'🧋', badge:'N°1',      description:'Taro crémeux, lait, perles de tapioca noir', isFeatured:true },
  { name:'Matcha Latte',      category:'bubble-tea', price:3000, emoji:'🍵', badge:null,       description:'Thé matcha japonais, lait d\'amande, perles' },
  { name:'Fraise & Litchi',   category:'bubble-tea', price:2600, emoji:'🍓', badge:null,       description:'Jus fraise-litchi, perles fruitées, glaçons' },
  { name:'Brown Sugar Boba',  category:'bubble-tea', price:2800, emoji:'🍮', badge:'Nouveau',  description:'Lait frais, sirop caramel brun, perles fondantes' },
  { name:'Mangue Passion',    category:'bubble-tea', price:2600, emoji:'🥭', badge:null,       description:'Mangue, fruit de la passion, perles colorées' },
  { name:'Classic Milk Tea',  category:'bubble-tea', price:2400, emoji:'🫖', badge:null,       description:'Thé noir earl grey, lait, perles de tapioca' },

  /* ---- Boissons ---- */
  { name:'Jus Frais Maison',  category:'boissons', price:1800, emoji:'🍊', badge:null,        description:'Orange, ananas, mangue ou bissap — pressé à la minute' },
  { name:'Smoothie Tropical', category:'boissons', price:2500, emoji:'🥤', badge:null,        description:'Mangue, ananas, gingembre, lait de coco' },
  { name:'Café Latte Art',    category:'boissons', price:2000, emoji:'☕', badge:'Signature', description:'Double expresso, mousse de lait, dessin barista', isFeatured:true },
  { name:'Chocolat Chaud',    category:'boissons', price:1800, emoji:'🍫', badge:null,        description:'Chocolat belge fondu, crème chantilly maison' },
  { name:'Limonade Maison',   category:'boissons', price:1600, emoji:'🍋', badge:null,        description:'Citron frais, menthe, sucre de canne, pétillant' },
  { name:'Eau de Coco',       category:'boissons', price:1200, emoji:'🥥', badge:null,        description:'Eau de coco naturelle, fraîche' },

  /* ---- Glaces ---- */
  { name:'Coupe Kooqiz',         category:'glaces', price:3500, emoji:'🍨', badge:'Best-seller', description:'3 boules, chantilly, sauce chocolat, éclats de pralin', isFeatured:true },
  { name:'Sorbet Bissap',        category:'glaces', price:1500, emoji:'🌺', badge:null,          description:'Sorbet artisanal à l\'hibiscus, léger et parfumé' },
  { name:'Glace Vanille Bourbon',category:'glaces', price:1200, emoji:'🍦', badge:null,          description:'Glace onctueuse à la vanille de Madagascar' },
  { name:'Banana Split',         category:'glaces', price:3500, emoji:'🍌', badge:null,          description:'Banane, 3 boules, chantilly, sauce fraise et chocolat' },
];

/* ============================================================
   SEED
   ============================================================ */
async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    logger.info('✅ Connecté à MongoDB');

    if (RESET) {
      await Promise.all([
        User.deleteMany({}),
        MenuItem.deleteMany({}),
      ]);
      logger.info('🗑️  Collections vidées');
    }

    /* ---- Admin ---- */
    const adminExists = await User.findOne({ email: process.env.ADMIN_EMAIL });
    let admin;
    if (!adminExists) {
      admin = await User.create({
        name:            process.env.ADMIN_NAME     || 'Admin Kooqiz',
        email:           process.env.ADMIN_EMAIL    || 'admin@kooqiz.com',
        password:        process.env.ADMIN_PASSWORD || 'Kooqiz@Admin2024!',
        role:            'admin',
        isEmailVerified: true,
        isActive:        true,
      });
      logger.info(`✅ Admin créé : ${admin.email}`);
    } else {
      admin = adminExists;
      logger.info(`ℹ️  Admin existant : ${admin.email}`);
    }

    /* ---- Menu ---- */
    const menuCount = await MenuItem.countDocuments();
    if (menuCount === 0 || RESET) {
      const items = MENU_SEED.map((item, i) => ({
        ...item,
        sortOrder: i,
        isAvailable: true,
        createdBy: admin._id,
        tags: item.name.toLowerCase().split(' ').concat([item.category]),
      }));
      await MenuItem.insertMany(items);
      logger.info(`✅ ${items.length} produits insérés`);
    } else {
      logger.info(`ℹ️  Menu déjà peuplé (${menuCount} produits)`);
    }

    logger.info('');
    logger.info('🎉 Seed terminé avec succès !');
    logger.info(`   Admin     : ${process.env.ADMIN_EMAIL || 'admin@kooqiz.com'}`);
    logger.info(`   Password  : ${process.env.ADMIN_PASSWORD || 'Kooqiz@Admin2024!'}`);
    logger.info('');

  } catch (err) {
    logger.error('❌ Erreur seed :', err.message);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

seed();
