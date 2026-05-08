/**
 * contact.js — Page Contact
 */

function renderContact(container) {
  container.innerHTML = `
    <div id="contact-page">
      <div class="section-inner" style="padding-top:2rem;padding-bottom:5rem">
        <div class="section-header">
          <span class="section-label">Parlons</span>
          <h1 class="section-title">Nous <em>contacter</em></h1>
          <div class="gold-divider"></div>
        </div>
        <div class="contact-layout">
          <!-- Info card -->
          <div class="contact-info-card reveal">
            <h2>On est là pour vous</h2>
            <p>Pour toute demande, commande spéciale ou partenariat, n'hésitez pas à nous contacter.</p>
            <div class="contact-detail">
              <div class="contact-detail-icon"><i class="fa-solid fa-location-dot"></i></div>
              <div class="contact-detail-text">
                <strong>Adresse</strong>
                <p>Rue des Cocotiers, Quartier Cadjehoun<br>Cotonou, Bénin</p>
              </div>
            </div>
            <div class="contact-detail">
              <div class="contact-detail-icon"><i class="fa-solid fa-phone"></i></div>
              <div class="contact-detail-text">
                <strong>Téléphone</strong>
                <p>+229 97 00 00 00<br>+229 66 00 00 00</p>
              </div>
            </div>
            <div class="contact-detail">
              <div class="contact-detail-icon"><i class="fa-solid fa-envelope"></i></div>
              <div class="contact-detail-text">
                <strong>Email</strong>
                <p>contact@kooqiz.com<br>commandes@kooqiz.com</p>
              </div>
            </div>
            <div class="contact-detail">
              <div class="contact-detail-icon"><i class="fa-regular fa-clock"></i></div>
              <div class="contact-detail-text">
                <strong>Horaires</strong>
                <p>Lun – Ven : 07h00 – 22h00<br>Sam – Dim : 08h00 – 23h00</p>
              </div>
            </div>
            <div class="social-links">
              <a href="#" class="social-link"><i class="fa-brands fa-facebook-f"></i></a>
              <a href="#" class="social-link"><i class="fa-brands fa-instagram"></i></a>
              <a href="#" class="social-link"><i class="fa-brands fa-tiktok"></i></a>
              <a href="#" class="social-link"><i class="fa-brands fa-whatsapp"></i></a>
            </div>
          </div>

          <!-- Form -->
          <div class="contact-form-card reveal">
            <h3>Envoyez-nous un message</h3>
            <form id="contactForm" onsubmit="submitContact(event)">
              <div class="form-row">
                <div class="form-group">
                  <label>Prénom *</label>
                  <input type="text" class="form-control form-control-lg" name="firstname" required placeholder="Jean" />
                </div>
                <div class="form-group">
                  <label>Nom</label>
                  <input type="text" class="form-control form-control-lg" name="lastname" placeholder="Dupont" />
                </div>
              </div>
              <div class="form-group">
                <label>Email *</label>
                <input type="email" class="form-control form-control-lg" name="email" required placeholder="jean@email.com" />
              </div>
              <div class="form-group">
                <label>Téléphone</label>
                <input type="tel" class="form-control form-control-lg" name="phone" placeholder="+229 XX XX XX XX" />
              </div>
              <div class="form-group">
                <label>Sujet *</label>
                <select class="form-control form-control-lg" name="subject" required>
                  <option value="">Choisir un sujet…</option>
                  <option>Commande de gâteau personnalisé</option>
                  <option>Réservation de salle privée</option>
                  <option>Partenariat professionnel</option>
                  <option>Retour d'expérience</option>
                  <option>Question générale</option>
                  <option>Autre</option>
                </select>
              </div>
              <div class="form-group">
                <label>Message *</label>
                <textarea class="form-control form-control-lg" name="message" rows="5" required
                  placeholder="Comment pouvons-nous vous aider ?"></textarea>
              </div>
              <button type="submit" class="btn btn-primary btn-full" style="margin-top:0.5rem;font-size:0.9rem;padding:0.9rem">
                <i class="fa-solid fa-paper-plane"></i>
                Envoyer le message
              </button>
            </form>
          </div>
        </div>

        <!-- Map placeholder -->
        <div style="margin-top:4rem;border-radius:var(--radius-lg);overflow:hidden;height:300px;background:linear-gradient(135deg,var(--cream-dark),var(--cream));display:flex;align-items:center;justify-content:center;box-shadow:var(--shadow-md)">
          <div style="text-align:center;color:var(--text-light)">
            <i class="fa-solid fa-map-location-dot" style="font-size:3rem;display:block;margin-bottom:1rem;color:var(--choco-mid)"></i>
            <p style="font-family:var(--font-display);font-size:1.25rem;color:var(--choco-dark)">Kooqiz — Cotonou, Bénin</p>
            <p style="font-size:0.85rem">Rue des Cocotiers, Cadjehoun</p>
          </div>
        </div>
      </div>
      ${renderFooter()}
    </div>`;
}

function submitContact(e) {
  e.preventDefault();
  const firstname = e.target.elements['firstname'].value;
  e.target.closest('.contact-form-card').innerHTML = `
    <div style="text-align:center;padding:3rem 1rem">
      <div style="font-size:4rem;margin-bottom:1.25rem">✉️</div>
      <h3 style="font-family:var(--font-display);font-size:2rem;color:var(--choco-dark);margin-bottom:0.75rem">
        Message reçu !
      </h3>
      <p style="color:var(--text-light);margin-bottom:2rem">
        Merci <strong>${firstname}</strong>, nous avons bien reçu votre message.<br>
        Nous vous répondrons dans les 24 heures.
      </p>
      <a href="/" data-link class="btn btn-primary">Retour à l'accueil</a>
    </div>`;
  showToast('Message envoyé avec succès !');
}

window.renderContact = renderContact;
window.submitContact = submitContact;
