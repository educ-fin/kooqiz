/**
 * reservation.js — Page Réservation
 */

function renderReservation(container) {
  container.innerHTML = `
    <div id="reservation-page">
      <div class="section-inner" style="padding-top:2rem;padding-bottom:5rem">
        <div class="section-header">
          <span class="section-label">Votre table</span>
          <h1 class="section-title">Réserver <em>chez Kooqiz</em></h1>
          <div class="gold-divider"></div>
        </div>
        <div class="reservation-layout">
          <!-- Info side -->
          <div class="reservation-info reveal">
            <h2>Venez partager un moment d'exception</h2>
            <p>Que ce soit pour un déjeuner d'affaires, un anniversaire ou un simple moment gourmand, nous vous accueillons dans un cadre chaleureux et raffiné.</p>
            <div class="info-items">
              <div class="info-item">
                <div class="info-item-icon"><i class="fa-regular fa-clock"></i></div>
                <div class="info-item-text">
                  <strong>Horaires d'ouverture</strong>
                  <span>Lun – Ven : 07h00 – 22h00<br>Sam – Dim : 08h00 – 23h00</span>
                </div>
              </div>
              <div class="info-item">
                <div class="info-item-icon"><i class="fa-solid fa-location-dot"></i></div>
                <div class="info-item-text">
                  <strong>Notre adresse</strong>
                  <span>Rue des Cocotiers, Cotonou, Bénin</span>
                </div>
              </div>
              <div class="info-item">
                <div class="info-item-icon"><i class="fa-solid fa-phone"></i></div>
                <div class="info-item-text">
                  <strong>Réservation par téléphone</strong>
                  <span>+229 97 00 00 00</span>
                </div>
              </div>
              <div class="info-item">
                <div class="info-item-icon"><i class="fa-solid fa-users"></i></div>
                <div class="info-item-text">
                  <strong>Groupes & Événements privés</strong>
                  <span>Salle privée disponible pour 20+ personnes</span>
                </div>
              </div>
            </div>

            <!-- Decorative visual -->
            <div style="margin-top:3rem;background:linear-gradient(135deg,var(--cream-dark),var(--cream));border-radius:var(--radius-lg);padding:2rem;text-align:center;box-shadow:var(--shadow-sm)">
              <div style="font-size:4rem;margin-bottom:1rem">🍽️</div>
              <p style="font-family:var(--font-display);font-size:1.15rem;color:var(--choco-dark);font-style:italic">
                "Chaque repas est une invitation à la joie."
              </p>
            </div>
          </div>

          <!-- Form -->
          <div class="res-form-card reveal">
            <h3>Formulaire de réservation</h3>
            <form id="reservationForm" onsubmit="submitReservation(event)">
              <p class="form-section-title">Vos coordonnées</p>
              <div class="form-row">
                <div class="form-group">
                  <label>Prénom *</label>
                  <input type="text" class="form-control" name="firstname" required placeholder="Jean" />
                </div>
                <div class="form-group">
                  <label>Nom *</label>
                  <input type="text" class="form-control" name="lastname" required placeholder="Dupont" />
                </div>
              </div>
              <div class="form-group">
                <label>Email</label>
                <input type="email" class="form-control" name="email" placeholder="jean@email.com" />
              </div>
              <div class="form-group">
                <label>Téléphone *</label>
                <input type="tel" class="form-control" name="phone" required placeholder="+229 XX XX XX XX" />
              </div>

              <p class="form-section-title">Détails de la réservation</p>
              <div class="form-row">
                <div class="form-group">
                  <label>Date *</label>
                  <input type="date" class="form-control" name="date" required
                    min="${new Date().toISOString().split('T')[0]}" />
                </div>
                <div class="form-group">
                  <label>Heure *</label>
                  <select class="form-control" name="time" required>
                    <option value="">Choisir…</option>
                    ${['07:00','07:30','08:00','08:30','09:00','09:30','10:00','10:30',
                       '11:00','11:30','12:00','12:30','13:00','13:30','14:00','14:30',
                       '18:00','18:30','19:00','19:30','20:00','20:30','21:00','21:30']
                      .map(t => `<option>${t}</option>`).join('')}
                  </select>
                </div>
              </div>
              <div class="form-group">
                <label>Nombre de personnes *</label>
                <select class="form-control" name="guests" required>
                  <option value="">Choisir…</option>
                  ${[1,2,3,4,5,6,7,8,10,12,15,20].map(n => `<option>${n} personne${n>1?'s':''}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label>Occasion spéciale</label>
                <select class="form-control" name="occasion">
                  <option value="">Aucune</option>
                  <option>Anniversaire</option>
                  <option>Saint-Valentin</option>
                  <option>Repas d'affaires</option>
                  <option>Soirée entre amis</option>
                  <option>Célébration familiale</option>
                  <option>Autre</option>
                </select>
              </div>
              <div class="form-group">
                <label>Demandes spéciales</label>
                <textarea class="form-control" name="notes" rows="3"
                  placeholder="Allergies, préférences, dispositions particulières…"></textarea>
              </div>
              <button type="submit" class="btn btn-primary btn-full" style="margin-top:0.5rem">
                <i class="fa-regular fa-calendar-check"></i>
                Confirmer la réservation
              </button>
            </form>
          </div>
        </div>
      </div>
      ${renderFooter()}
    </div>`;
}

function submitReservation(e) {
  e.preventDefault();
  const form = e.target;
  const data = Object.fromEntries(new FormData(form));
  const refNum = 'RES-' + Date.now().toString().slice(-6);

  form.closest('.res-form-card').innerHTML = `
    <div style="text-align:center;padding:2rem 0">
      <div style="font-size:4rem;margin-bottom:1.25rem">✅</div>
      <h3 style="font-family:var(--font-display);font-size:2rem;color:var(--choco-dark);margin-bottom:0.75rem">
        Réservation confirmée !
      </h3>
      <p style="color:var(--text-light);margin-bottom:0.5rem">
        Merci <strong>${data.firstname}</strong>, votre table est réservée.
      </p>
      <p style="font-size:0.85rem;color:var(--gold);font-weight:600;margin-bottom:1.5rem">
        Référence : ${refNum}
      </p>
      <div style="background:var(--cream);border-radius:var(--radius-md);padding:1.25rem;text-align:left;margin-bottom:1.5rem">
        <p style="font-size:0.88rem;color:var(--text-mid);line-height:1.9">
          <strong>Date :</strong> ${data.date}<br>
          <strong>Heure :</strong> ${data.time}<br>
          <strong>Couverts :</strong> ${data.guests}<br>
          ${data.occasion ? `<strong>Occasion :</strong> ${data.occasion}` : ''}
        </p>
      </div>
      <p style="font-size:0.85rem;color:var(--text-light);margin-bottom:1.5rem">
        Un SMS de confirmation sera envoyé au <strong>${data.phone}</strong>
      </p>
      <a href="/" data-link class="btn btn-primary">Retour à l'accueil</a>
    </div>`;
  showToast('Réservation enregistrée avec succès !');
}

window.renderReservation = renderReservation;
window.submitReservation = submitReservation;
