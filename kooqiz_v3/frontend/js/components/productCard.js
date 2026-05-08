/**
 * productCard.js — Composant Carte Produit
 * Avec effet hover 3D léger via Three.js / CSS transforms
 */

/**
 * Génère le HTML d'une carte produit
 * @param {Object} item - Données du produit
 * @param {string} categoryName - Nom de la catégorie
 * @returns {string} HTML string
 */
function createProductCard(item, categoryName = '') {
  return `
    <div class="product-card" data-id="${item.id}" tabindex="0" role="button" aria-label="Ajouter ${item.name} au panier">
      <div class="card-img-placeholder" style="background: ${getCardGradient(item.id)}">
        <span style="font-size:3.5rem; user-select:none">${item.emoji || '🍽️'}</span>
        ${item.badge ? `<div class="card-badge">${item.badge}</div>` : ''}
      </div>
      <div class="card-body">
        ${categoryName ? `<div class="card-category">${categoryName}</div>` : ''}
        <h3 class="card-name">${item.name}</h3>
        <p class="card-desc">${item.desc}</p>
        <div class="card-footer">
          <div class="card-price">${formatPrice(item.price)}</div>
          <button class="card-add" onclick="event.stopPropagation();Cart.add(${JSON.stringify({ id: item.id, name: item.name, price: item.price, emoji: item.emoji || '🍽️', category: categoryName }).replace(/'/g, '&#39;')})" aria-label="Ajouter au panier">
            <i class="fa-solid fa-plus"></i>
          </button>
        </div>
      </div>
    </div>`;
}

/** Couleur de fond unique par produit */
function getCardGradient(id) {
  const gradients = [
    'linear-gradient(135deg, #f9e4cc, #f0c99e)',
    'linear-gradient(135deg, #e8d5c4, #d4b896)',
    'linear-gradient(135deg, #f5e6d3, #e8c9a0)',
    'linear-gradient(135deg, #fdf0e6, #f5d5b0)',
    'linear-gradient(135deg, #eddecf, #d9bfa0)',
    'linear-gradient(135deg, #f2e4d8, #e0c5a8)',
  ];
  const hash = id.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  return gradients[hash % gradients.length];
}

/**
 * Initialise l'effet 3D hover sur les cartes dans un container
 * @param {HTMLElement} container
 */
function init3DCardEffects(container) {
  const cards = container.querySelectorAll('.product-card');
  cards.forEach(card => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;
      const rotY = (x - 0.5) * 12;
      const rotX = (0.5 - y) * 8;
      card.style.transform = `perspective(800px) rotateY(${rotY}deg) rotateX(${rotX}deg) translateY(-6px)`;
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
    });
  });
}

window.createProductCard = createProductCard;
window.init3DCardEffects = init3DCardEffects;
