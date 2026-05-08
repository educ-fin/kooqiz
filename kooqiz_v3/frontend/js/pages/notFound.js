/**
 * notFound.js — Page 404
 */

function render404(container) {
  container.innerHTML = `
    <div style="min-height:100vh;display:flex;align-items:center;justify-content:center;background:var(--cream-light);padding-top:var(--nav-h)">
      <div style="text-align:center;padding:4rem 2rem;max-width:560px">
        <div style="font-size:7rem;margin-bottom:1.5rem;line-height:1">🍰</div>
        <h1 style="font-family:var(--font-display);font-size:clamp(3rem,8vw,6rem);font-weight:700;color:var(--choco-dark);line-height:1;margin-bottom:0.5rem">
          4<em style="color:var(--gold)">0</em>4
        </h1>
        <p style="font-family:var(--font-display);font-size:1.5rem;color:var(--choco-mid);margin-bottom:1rem;font-style:italic">
          Cette page n'est pas au menu…
        </p>
        <p style="color:var(--text-light);font-size:0.95rem;line-height:1.8;margin-bottom:2.5rem">
          Il semblerait que ce plat ne soit plus disponible — ou n'ait jamais existé. Retournez à l'accueil et choisissez quelque chose de délicieux.
        </p>
        <div style="display:flex;gap:1rem;justify-content:center;flex-wrap:wrap">
          <a href="/" data-link class="btn btn-primary">
            <i class="fa-solid fa-house"></i>
            Retour à l'accueil
          </a>
          <a href="/menu" data-link class="btn btn-dark">
            <i class="fa-solid fa-utensils"></i>
            Voir le menu
          </a>
        </div>
      </div>
    </div>`;
}

window.render404 = render404;
