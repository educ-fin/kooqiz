/**
 * data.js — Kooqiz Menu Data
 * Toutes les catégories et produits du restaurant
 */

const MENU_DATA = {
  categories: [
    {
      id: 'petit-dejeuner',
      name: 'Petit Déjeuner',
      icon: '🌅',
      description: 'Commencez la journée avec douceur',
      items: [
        { id: 'pd1', name: 'Formule Complète', price: 3500, desc: 'Café ou thé, jus d\'orange, pain beurre confiture, œuf à la coque', badge: 'Populaire', emoji: '🍳' },
        { id: 'pd2', name: 'Pancakes Maison', price: 2800, desc: 'Pancakes moelleux, sirop d\'érable, fruits de saison', emoji: '🥞' },
        { id: 'pd3', name: 'Granola Bowl', price: 2500, desc: 'Granola artisanal, yaourt grec, miel, fruits frais', emoji: '🥣' },
        { id: 'pd4', name: 'Avocado Toast', price: 3200, desc: 'Pain de seigle grillé, avocat, œufs pochés, graines', badge: 'Nouveau', emoji: '🥑' },
        { id: 'pd5', name: 'Tartines Dorées', price: 2000, desc: 'Pain brioché grillé, beurre demi-sel, confiture maison', emoji: '🍞' },
        { id: 'pd6', name: 'Omelette Fromage', price: 2200, desc: 'Omelette onctueuse, fromage fondu, herbes fraîches', emoji: '🍳' },
      ]
    },
    {
      id: 'sandwichs',
      name: 'Sandwichs',
      icon: '🥪',
      description: 'Fraîcheur et saveur dans chaque bouchée',
      items: [
        { id: 's1', name: 'Club Kooqiz', price: 3800, desc: 'Poulet grillé, bacon, tomate, laitue, mayo maison', badge: 'Best-seller', emoji: '🥪' },
        { id: 's2', name: 'Croque Monsieur', price: 2800, desc: 'Jambon, emmental fondant, béchamel maison', emoji: '🧀' },
        { id: 's3', name: 'Burger Gourmet', price: 5500, desc: 'Steak haché, cheddar, oignons caramélisés, sauce secrète', badge: 'Populaire', emoji: '🍔' },
        { id: 's4', name: 'Wrap Végétarien', price: 3200, desc: 'Légumes grillés, houmous, feta, roquette', emoji: '🌯' },
        { id: 's5', name: 'Bagel Saumon', price: 4200, desc: 'Saumon fumé, cream cheese, concombre, câpres', emoji: '🥯' },
        { id: 's6', name: 'Panini Thon', price: 2600, desc: 'Thon, maïs, tomate, mozzarella, pesto', emoji: '🥖' },
      ]
    },
    {
      id: 'crepes',
      name: 'Crêpes & Gaufres',
      icon: '🥞',
      description: 'Crêpes artisanales sucrées et salées',
      items: [
        { id: 'cr1', name: 'Crêpe Nutella', price: 1800, desc: 'Crêpe fine, Nutella généreux, noisettes concassées', badge: 'Favori', emoji: '🥞' },
        { id: 'cr2', name: 'Crêpe Complète', price: 2400, desc: 'Crêpe de blé noir, jambon, œuf, emmental', emoji: '🍳' },
        { id: 'cr3', name: 'Crêpe Fraise', price: 2000, desc: 'Crêpe fine, coulis de fraise, chantilly maison', emoji: '🍓' },
        { id: 'cr4', name: 'Gaufre Bruxelles', price: 2200, desc: 'Gaufre croustillante, sucre glace, chantilly, fruits', emoji: '🧇' },
        { id: 'cr5', name: 'Gaufre Caramel', price: 2500, desc: 'Gaufre, caramel au beurre salé, glace vanille', emoji: '🍦' },
        { id: 'cr6', name: 'Crêpe Banane-Chocolat', price: 2000, desc: 'Crêpe, chocolat noir fondu, banane, amandes', emoji: '🍫' },
      ]
    },
    {
      id: 'dejeuner',
      name: 'Déjeuner',
      icon: '🍽️',
      description: 'Plats mijotés et saveurs du terroir',
      items: [
        { id: 'dj1', name: 'Poulet Yassa', price: 5500, desc: 'Poulet mariné aux oignons caramélisés, citron, olives, riz', badge: 'Signature', emoji: '🍗' },
        { id: 'dj2', name: 'Thiébou Dieun', price: 6000, desc: 'Riz sénégalais au poisson, légumes, sauce tomate', emoji: '🐟' },
        { id: 'dj3', name: 'Steak Frites', price: 7500, desc: 'Steak grillé, frites dorées, salade verte, sauce au poivre', emoji: '🥩' },
        { id: 'dj4', name: 'Poulet Rôti', price: 6500, desc: 'Demi-poulet rôti, herbes de Provence, purée maison', emoji: '🍗' },
        { id: 'dj5', name: 'Alloco Crevettes', price: 5000, desc: 'Plantains frits, crevettes sautées, sauce pimentée', emoji: '🍌' },
        { id: 'dj6', name: 'Riz Sauté Légumes', price: 4000, desc: 'Riz cantonais, légumes croquants, œuf, sauce soja', emoji: '🍚' },
      ]
    },
    {
      id: 'pizzas',
      name: 'Pizzas',
      icon: '🍕',
      description: 'Pâte maison cuite au four à bois',
      items: [
        { id: 'pz1', name: 'Margherita', price: 5500, desc: 'Sauce tomate San Marzano, mozzarella di bufala, basilic frais', emoji: '🍕' },
        { id: 'pz2', name: 'Quattro Formaggi', price: 7000, desc: 'Mozzarella, gorgonzola, parmesan, provolone', badge: 'Populaire', emoji: '🧀' },
        { id: 'pz3', name: 'Poulet BBQ', price: 7500, desc: 'Sauce BBQ maison, poulet, oignons rouges, poivrons', emoji: '🍗' },
        { id: 'pz4', name: 'Végétarienne', price: 6000, desc: 'Légumes de saison grillés, pesto, roquette, parmesan', emoji: '🥗' },
        { id: 'pz5', name: 'Diavola', price: 7000, desc: 'Salami piquant, chili, mozzarella, olives noires', badge: 'Piquant', emoji: '🌶️' },
        { id: 'pz6', name: 'Calzone Kooqiz', price: 7000, desc: 'Chausson farci, ricotta, épinards, jambon, sauce tomate', emoji: '🫓' },
      ]
    },
    {
      id: 'patisseries',
      name: 'Pâtisseries',
      icon: '🎂',
      description: 'Créations sucrées faites avec amour',
      items: [
        { id: 'pt1', name: 'Fondant Chocolat', price: 2500, desc: 'Coulant au chocolat noir 70%, glace vanille bourbon', badge: 'Incontournable', emoji: '🍫' },
        { id: 'pt2', name: 'Tarte aux Fruits', price: 2200, desc: 'Pâte sablée maison, crème pâtissière, fruits de saison', emoji: '🍰' },
        { id: 'pt3', name: 'Macaron Box', price: 4500, desc: 'Assortiment de 6 macarons, saveurs du moment', emoji: '🫠' },
        { id: 'pt4', name: 'Cheesecake', price: 2800, desc: 'New-York style, coulis de fruits rouges', badge: 'Populaire', emoji: '🍰' },
        { id: 'pt5', name: 'Profiteroles', price: 2500, desc: 'Choux à la crème, sauce chocolat chaude', emoji: '🍮' },
        { id: 'pt6', name: 'Gâteau Personnalisé', price: 25000, desc: 'Sur commande, design et saveur au choix', badge: 'Sur cmd', emoji: '🎂' },
      ]
    },
    {
      id: 'bubble-tea',
      name: 'Bubble Tea',
      icon: '🧋',
      description: 'Bubble teas frais, perles de tapioca',
      items: [
        { id: 'bt1', name: 'Taro Milk Tea', price: 2800, desc: 'Taro crémeux, lait, perles de tapioca noir', badge: 'N°1', emoji: '🧋' },
        { id: 'bt2', name: 'Matcha Latte', price: 3000, desc: 'Thé matcha japonais, lait d\'amande, perles', emoji: '🍵' },
        { id: 'bt3', name: 'Fraise & Litchi', price: 2600, desc: 'Jus fraise-litchi, perles fruitées, glaçons', emoji: '🍓' },
        { id: 'bt4', name: 'Brown Sugar Boba', price: 2800, desc: 'Lait frais, sirop caramel brun, perles fondantes', badge: 'Nouveau', emoji: '🍮' },
        { id: 'bt5', name: 'Mangue Passion', price: 2600, desc: 'Mangue, fruit de la passion, perles colorées', emoji: '🥭' },
        { id: 'bt6', name: 'Classic Milk Tea', price: 2400, desc: 'Thé noir earl grey, lait, perles de tapioca', emoji: '🫖' },
      ]
    },
    {
      id: 'boissons',
      name: 'Boissons',
      icon: '🥤',
      description: 'Fraîcheur et gourmandise liquide',
      items: [
        { id: 'bv1', name: 'Jus Frais Maison', price: 1800, desc: 'Orange, ananas, mangue ou bissap — pressé à la minute', emoji: '🍊' },
        { id: 'bv2', name: 'Smoothie Tropical', price: 2500, desc: 'Mangue, ananas, gingembre, lait de coco', emoji: '🥤' },
        { id: 'bv3', name: 'Café Latte Art', price: 2000, desc: 'Double expresso, mousse de lait, dessin barista', badge: 'Signature', emoji: '☕' },
        { id: 'bv4', name: 'Chocolat Chaud', price: 1800, desc: 'Chocolat belge fondu, crème chantilly maison', emoji: '🍫' },
        { id: 'bv5', name: 'Limonade Maison', price: 1600, desc: 'Citron frais, menthe, sucre de canne, pétillant', emoji: '🍋' },
        { id: 'bv6', name: 'Eau de Coco', price: 1200, desc: 'Eau de coco naturelle, fraîche', emoji: '🥥' },
      ]
    },
    {
      id: 'glaces',
      name: 'Glaces & Sorbets',
      icon: '🍦',
      description: 'Fraîcheur glacée, recettes artisanales',
      items: [
        { id: 'gl1', name: 'Coupe Kooqiz', price: 3500, desc: '3 boules, chantilly, sauce chocolat, éclats de pralin', badge: 'Best', emoji: '🍨' },
        { id: 'gl2', name: 'Sorbet Bissap', price: 1500, desc: 'Sorbet artisanal à l\'hibiscus, léger et parfumé', emoji: '🌺' },
        { id: 'gl3', name: 'Glace Vanille Bourbon', price: 1200, desc: 'Glace onctueuse à la vanille de Madagascar', emoji: '🍦' },
        { id: 'gl4', name: 'Banana Split', price: 3500, desc: 'Banane, 3 boules, chantilly, sauce fraise et chocolat', emoji: '🍌' },
      ]
    }
  ]
};

// Expose globally
window.MENU_DATA = MENU_DATA;
