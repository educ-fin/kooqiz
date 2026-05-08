/**
 * order.js — Page Commande en ligne
 * Panier complet + formulaire de livraison
 */

function renderOrder(container) {
  container.innerHTML = `
    <div id="order-page">
      <div class="section-inner" style="padding-top:2rem;padding-bottom:4rem">
        <div class="section-header">
          <span class="section-label">Votre sélection</span>
          <h1 class="section-title">Ma <em>Commande</em></h1>
          <div class="gold-divider"></div>
        </div>
        <div class="order-layout">
          <div>
            <h2>Articles sélectionnés</h2>
            <div id="orderItemsList"></div>
            <div style="margin-top:1.5rem">
              <a href="/menu" data-link class="btn btn-dark btn-sm">
                <i class="fa-solid fa-plus"></i>
                Ajouter des articles
              </a>
            </div>
          </div>
          <div class="order-summary" id="orderSummaryBox">
            <h3>Récapitulatif</h3>
            <div id="summaryRows"></div>
            <div id="orderFormArea"></div>
          </div>
        </div>
      </div>
      ${renderFooter()}
    </div>`;

  renderOrderItems();
}

function renderOrderItems() {
  const list = document.getElementById('orderItemsList');
  const summaryRows = document.getElementById('summaryRows');
  const formArea = document.getElementById('orderFormArea');
  if (!list) return;

  const items = Cart.getItems();

  if (!items.length) {
    list.innerHTML = `
      <div class="empty-cart">
        <i class="fa-solid fa-bag-shopping"></i>
        <h3>Panier vide</h3>
        <p>Ajoutez des articles depuis le menu</p>
        <a href="/menu" data-link class="btn btn-primary" style="margin-top:1.5rem">Explorer le menu</a>
      </div>`;
    if (summaryRows) summaryRows.innerHTML = `
      <div class="summary-row"><span>Sous-total</span><span>0 FCFA</span></div>
      <div class="summary-row"><span>Livraison</span><span>Gratuite</span></div>
      <div class="summary-row total"><span>Total</span><span>0 FCFA</span></div>`;
    if (formArea) formArea.innerHTML = '';
    return;
  }

  list.innerHTML = items.map(item => `
    <div class="order-item">
      <div class="order-item-emoji">${item.emoji || '🍽️'}</div>
      <div class="order-item-info">
        <div class="order-item-name">${item.name}</div>
        <div class="order-item-cat">${formatPrice(item.price)} / unité</div>
      </div>
      <div class="order-item-controls">
        <button class="qty-btn" onclick="Cart.updateQty('${item.id}', -1)">−</button>
        <span class="qty-val">${item.qty}</span>
        <button class="qty-btn" onclick="Cart.updateQty('${item.id}', 1)">+</button>
        <span class="item-price">${formatPrice(item.price * item.qty)}</span>
        <button class="item-del" onclick="Cart.remove('${item.id}')"><i class="fa-solid fa-trash"></i></button>
      </div>
    </div>`).join('');

  const subtotal = Cart.getTotal();
  const delivery = 0;
  const total = subtotal + delivery;

  if (summaryRows) summaryRows.innerHTML = `
    <div class="summary-row"><span>Sous-total</span><span>${formatPrice(subtotal)}</span></div>
    <div class="summary-row"><span>Livraison</span><span>${delivery === 0 ? 'Gratuite' : formatPrice(delivery)}</span></div>
    <div class="summary-row total"><span>Total</span><span>${formatPrice(total)}</span></div>`;

  if (formArea) formArea.innerHTML = `
    <div class="order-form">
      <p class="form-section-title">Informations de livraison</p>
      <div class="form-row">
        <div class="form-group">
          <label>Prénom</label>
          <input type="text" class="form-control" placeholder="Jean" id="ofFirstname" />
        </div>
        <div class="form-group">
          <label>Nom</label>
          <input type="text" class="form-control" placeholder="Dupont" id="ofLastname" />
        </div>
      </div>
      <div class="form-group">
        <label>Téléphone</label>
        <input type="tel" class="form-control" placeholder="+229 XX XX XX XX" id="ofPhone" />
      </div>
      <div class="form-group">
        <label>Adresse de livraison</label>
        <input type="text" class="form-control" placeholder="Quartier, rue…" id="ofAddress" />
      </div>
      <div class="form-group">
        <label>Type de commande</label>
        <select class="form-control" id="ofType">
          <option value="livraison">Livraison à domicile</option>
          <option value="emporter">À emporter</option>
          <option value="surplace">Sur place</option>
        </select>
      </div>
      <div class="form-group">
        <label>Note pour la cuisine</label>
        <textarea class="form-control" rows="2" placeholder="Allergies, préférences…" id="ofNote"></textarea>
      </div>
      <button class="btn btn-primary btn-full" style="margin-top:1rem" onclick="submitOrder()">
        <i class="fa-solid fa-paper-plane"></i>
        Confirmer la commande
      </button>
    </div>`;
}

function submitOrder() {
  const fname = document.getElementById('ofFirstname')?.value.trim();
  const phone = document.getElementById('ofPhone')?.value.trim();
  if (!fname || !phone) {
    showToast('Veuillez remplir au moins votre prénom et téléphone');
    return;
  }
  const items = Cart.getItems();
  if (!items.length) { showToast('Votre panier est vide'); return; }

  // Simulate order
  const orderNum = 'KQZ-' + Date.now().toString().slice(-6);
  Cart.clear();
  document.querySelector('.order-layout').innerHTML = `
    <div style="text-align:center;padding:4rem 2rem;grid-column:1/-1">
      <div style="font-size:5rem;margin-bottom:1.5rem">🎉</div>
      <h2 style="font-family:var(--font-display);font-size:2.5rem;color:var(--choco-dark);margin-bottom:0.75rem">
        Commande confirmée !
      </h2>
      <p style="color:var(--text-light);margin-bottom:0.5rem">Merci ${fname} — votre commande a bien été reçue.</p>
      <p style="font-size:0.9rem;color:var(--gold);font-weight:600;margin-bottom:2rem">Référence : ${orderNum}</p>
      <p style="color:var(--text-light);font-size:0.9rem;margin-bottom:2.5rem">
        Nous vous contacterons au <strong>${phone}</strong> pour la confirmation et le suivi.
      </p>
      <a href="/menu" data-link class="btn btn-primary">Recommander</a>
    </div>`;
  showToast('Commande envoyée avec succès !');
}

window.renderOrder = renderOrder;
window.renderOrderItems = renderOrderItems;
window.submitOrder = submitOrder;
