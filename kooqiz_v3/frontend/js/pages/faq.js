/**
 * faq.js — Page FAQ
 */

function renderFaq(container) {
  const faqs = [
    {
      q: 'Acceptez-vous les commandes en ligne ?',
      a: 'Oui ! Vous pouvez passer votre commande directement sur notre site via la page Commander. Nous proposons la livraison à domicile, le click & collect et le service sur place.'
    },
    {
      q: 'Quel est le délai de livraison ?',
      a: 'La livraison est effectuée sous 30 à 45 minutes dans un rayon de 5 km autour de notre établissement à Cadjehoun, Cotonou.'
    },
    {
      q: 'Puis-je commander un gâteau personnalisé ?',
      a: 'Absolument. Nos pâtissiers créent des gâteaux sur-mesure pour tous les événements. Contactez-nous au moins 72h à l\'avance pour les grandes pièces.'
    },
    {
      q: 'Proposez-vous des options végétariennes ?',
      a: 'Oui, plusieurs plats de notre menu sont végétariens. Consultez le menu et filtrez par catégorie, ou demandez à notre équipe en salle.'
    },
    {
      q: 'Comment réserver une salle privée ?',
      a: 'Notre espace privatisable accueille jusqu\'à 50 personnes pour vos événements. Utilisez le formulaire de réservation ou appelez-nous directement.'
    },
    {
      q: 'Quels sont vos moyens de paiement ?',
      a: 'Nous acceptons les espèces, le paiement par Mobile Money (MTN, Moov), et les cartes bancaires en salle.'
    },
    {
      q: 'Les bubble teas sont-ils disponibles le matin ?',
      a: 'Oui, nos bubble teas sont disponibles dès l\'ouverture du restaurant à 7h. C\'est une excellente façon de commencer la journée !'
    },
    {
      q: 'Avez-vous une livraison gratuite ?',
      a: 'La livraison est gratuite pour toute commande supérieure à 5 000 FCFA dans un rayon de 3 km. Au-delà, des frais de livraison s\'appliquent selon la distance.'
    },
  ];

  container.innerHTML = `
    <div id="faq-page" style="min-height:100vh;padding-top:calc(var(--nav-h) + 3rem)">
      <!-- Hero -->
      <div style="background:linear-gradient(135deg,var(--choco-deep),var(--choco-dark));padding:4rem 0;text-align:center;margin-bottom:4rem">
        <div class="section-inner">
          <span class="section-label" style="color:var(--gold-light)">Questions fréquentes</span>
          <h1 class="section-title" style="color:var(--cream)">FAQ</h1>
          <div class="gold-divider" style="margin:1rem auto"></div>
          <p style="color:rgba(245,237,228,0.65);max-width:500px;margin:0 auto;font-size:0.97rem;line-height:1.8">
            Retrouvez les réponses aux questions les plus fréquentes sur Kooqiz.
          </p>
        </div>
      </div>

      <div class="section-inner" style="max-width:760px;padding-bottom:5rem">
        <div class="accordion-group">
          ${faqs.map((faq, i) => `
            <div class="accordion-item reveal">
              <button class="accordion-trigger ${i === 0 ? 'open' : ''}">
                ${faq.q}
                <i class="fa-solid fa-chevron-down"></i>
              </button>
              <div class="accordion-content ${i === 0 ? 'open' : ''}">
                <p>${faq.a}</p>
              </div>
            </div>`).join('')}
        </div>

        <div style="margin-top:3.5rem;background:linear-gradient(135deg,var(--choco-dark),var(--choco-deep));border-radius:var(--radius-lg);padding:2.5rem;text-align:center">
          <p style="font-family:var(--font-display);font-size:1.4rem;color:var(--cream);margin-bottom:0.75rem">
            Vous n'avez pas trouvé votre réponse ?
          </p>
          <p style="color:rgba(245,237,228,0.65);font-size:0.9rem;margin-bottom:1.5rem">
            Notre équipe est disponible pour répondre à toutes vos questions.
          </p>
          <a href="/contact" data-link class="btn btn-primary">
            <i class="fa-solid fa-envelope"></i>
            Nous contacter
          </a>
        </div>
      </div>

      ${renderFooter()}
    </div>`;

  setTimeout(() => initAccordions(container), 50);
}

window.renderFaq = renderFaq;
