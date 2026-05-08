/**
 * hero3d.js — Kooqiz Hero Scene
 * Stratégie : image PNG réaliste rendue comme texture Three.js sur un plan
 * billboard + particules dorées volumétriques + anneaux + parallax souris.
 *
 * Si l'image externe échoue → fallback vers la bulle tea CSS SVG embarquée.
 */

function initHero3D(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas || typeof THREE === 'undefined') return;

  const W = canvas.clientWidth  || window.innerWidth;
  const H = canvas.clientHeight || window.innerHeight;

  /* ---- Renderer ---- */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setSize(W, H);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  /* ---- Scene & Camera ---- */
  const scene  = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 200);
  camera.position.set(0, 0, 10);

  /* ---- Fog subtil ---- */
  scene.fog = new THREE.FogExp2(0x2A1509, 0.018);

  /* ---- LIGHTS ---- */
  // Ambiante chaude
  scene.add(new THREE.AmbientLight(0xF5EDE4, 0.5));

  // Lumière-clé dorée (côté droit, devant)
  const keyLight = new THREE.DirectionalLight(0xC9A84C, 2.5);
  keyLight.position.set(5, 8, 6);
  keyLight.castShadow = true;
  scene.add(keyLight);

  // Lumière de remplissage (côté gauche, derrière)
  const fillLight = new THREE.DirectionalLight(0x8B5E3C, 1.2);
  fillLight.position.set(-6, -2, 4);
  scene.add(fillLight);

  // Rim light blanc-crème (derrière le sujet)
  const rimLight = new THREE.DirectionalLight(0xFDF7F2, 0.8);
  rimLight.position.set(0, 3, -8);
  scene.add(rimLight);

  // Point light doré animé (clignote doucement)
  const pointLight = new THREE.PointLight(0xE8C97A, 1.8, 20);
  pointLight.position.set(2, 2, 5);
  scene.add(pointLight);

  /* ======================================================
     SUJET PRINCIPAL — Bubble tea SVG-texture haute qualité
     On génère le SVG en JS, on le convertit en texture Three.js.
     Avantage : aucune dépendance réseau, rendu vectoriel parfait.
  ====================================================== */

  function buildBubbleTeaTexture() {
    const size = 512;
    const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
  <defs>
    <!-- Gradient corps de la tasse -->
    <linearGradient id="cupGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%"   stop-color="#8B5E3C"/>
      <stop offset="40%"  stop-color="#6B3E2A"/>
      <stop offset="100%" stop-color="#3D1E0F"/>
    </linearGradient>
    <!-- Gradient liquide -->
    <linearGradient id="liqGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%"   stop-color="#C9A84C" stop-opacity="0.9"/>
      <stop offset="100%" stop-color="#8B5E3C" stop-opacity="0.95"/>
    </linearGradient>
    <!-- Gradient couvercle dôme -->
    <linearGradient id="lidGrad" x1="20%" y1="0%" x2="80%" y2="100%">
      <stop offset="0%"   stop-color="#5A3420"/>
      <stop offset="60%"  stop-color="#3D1E0F"/>
      <stop offset="100%" stop-color="#2A1509"/>
    </linearGradient>
    <!-- Gradient paille -->
    <linearGradient id="strawGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%"   stop-color="#E8C97A"/>
      <stop offset="50%"  stop-color="#C9A84C"/>
      <stop offset="100%" stop-color="#9A7A30"/>
    </linearGradient>
    <!-- Reflet sur la tasse -->
    <linearGradient id="shineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%"   stop-color="white" stop-opacity="0.18"/>
      <stop offset="40%"  stop-color="white" stop-opacity="0.06"/>
      <stop offset="100%" stop-color="white" stop-opacity="0"/>
    </linearGradient>
    <!-- Ombre portée -->
    <filter id="shadow" x="-20%" y="-20%" width="140%" height="160%">
      <feDropShadow dx="0" dy="18" stdDeviation="22" flood-color="#1A0D06" flood-opacity="0.55"/>
    </filter>
    <!-- Glow doré -->
    <filter id="glow">
      <feGaussianBlur stdDeviation="4" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <!-- Clip cercle pour le liquide -->
    <clipPath id="cupClip">
      <path d="M168,210 Q155,430 175,460 Q210,490 256,492 Q302,490 337,460 Q357,430 344,210 Z"/>
    </clipPath>
  </defs>

  <!-- === OMBRE AU SOL === -->
  <ellipse cx="256" cy="490" rx="105" ry="16" fill="#1A0D06" opacity="0.35"/>

  <!-- === CORPS DE LA TASSE (forme effilée vers le bas) === -->
  <g filter="url(#shadow)">
    <!-- Corps principal -->
    <path d="M168,210 Q155,430 175,460 Q210,492 256,494 Q302,492 337,460 Q357,430 344,210 Z"
          fill="url(#cupGrad)"/>

    <!-- Liquide à l'intérieur (visible par transparence simulée) -->
    <g clip-path="url(#cupClip)">
      <rect x="160" y="210" width="192" height="290" fill="url(#liqGrad)" opacity="0.82"/>
      <!-- Surface liquide ondulée -->
      <path d="M163,215 Q200,208 256,212 Q310,208 348,215 L348,235 Q310,228 256,232 Q200,228 163,235 Z"
            fill="#C9A84C" opacity="0.5"/>
    </g>

    <!-- Perles de tapioca (boba) -->
    ${Array.from({length: 18}, (_, i) => {
      const angle  = (i / 18) * Math.PI * 2;
      const r      = 20 + (i % 3) * 18;
      const cx     = 256 + Math.cos(angle) * r;
      const cy     = 440 + Math.sin(angle) * (r * 0.35);
      const size_b = 10 + (i % 3) * 3;
      return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${size_b}"
        fill="#1A0D06" stroke="#3D1E0F" stroke-width="1.5" opacity="0.9"/>
        <circle cx="${(cx-2).toFixed(1)}" cy="${(cy-2).toFixed(1)}" r="${(size_b*0.3).toFixed(1)}"
        fill="white" opacity="0.18"/>`;
    }).join('')}

    <!-- Reflet latéral gauche -->
    <path d="M168,210 Q155,350 172,440 Q178,310 174,210 Z"
          fill="url(#shineGrad)" opacity="0.7"/>

    <!-- Branding Kooqiz sur la tasse -->
    <text x="256" y="340" text-anchor="middle" font-family="Georgia, serif"
          font-size="28" font-weight="700" fill="white" opacity="0.18"
          letter-spacing="3">KOOQIZ</text>
    <text x="256" y="365" text-anchor="middle" font-family="Georgia, serif"
          font-size="13" fill="white" opacity="0.12" letter-spacing="2">BUBBLE TEA</text>

    <!-- Bande décorative bas de tasse -->
    <path d="M175,458 Q210,490 256,492 Q302,490 337,458 Q302,472 256,474 Q210,472 175,458 Z"
          fill="#C9A84C" opacity="0.25"/>
  </g>

  <!-- === COUVERCLE DÔME === -->
  <g filter="url(#shadow)">
    <!-- Dôme principal -->
    <path d="M158,215 Q158,145 256,138 Q354,145 354,215 L344,215 Q344,158 256,152 Q168,158 168,215 Z"
          fill="url(#lidGrad)"/>
    <!-- Bague du couvercle -->
    <rect x="158" y="208" width="196" height="16" rx="8" fill="#2A1509"/>
    <rect x="160" y="209" width="192" height="7" rx="3.5" fill="#4A2C1F"/>
    <!-- Reflet dôme -->
    <path d="M180,195 Q200,155 256,148 Q230,150 200,168 Q180,182 178,200 Z"
          fill="white" opacity="0.09"/>
    <!-- Bouton central du couvercle -->
    <ellipse cx="256" cy="140" rx="22" ry="8" fill="#2A1509"/>
    <ellipse cx="256" cy="138" rx="20" ry="6" fill="#3D1E0F"/>
  </g>

  <!-- === PAILLE === -->
  <g filter="url(#glow)">
    <!-- Corps paille -->
    <rect x="270" y="30" width="16" height="200" rx="8"
          fill="url(#strawGrad)" transform="rotate(-8, 278, 130)"/>
    <!-- Haut paille (bout arrondi) -->
    <ellipse cx="265" cy="32" rx="8" ry="5" fill="#E8C97A"
             transform="rotate(-8, 265, 32)"/>
    <!-- Reflet paille -->
    <rect x="272" y="35" width="5" height="185" rx="2.5"
          fill="white" opacity="0.2" transform="rotate(-8, 274, 128)"/>
    <!-- Emballage paille (petite bague colorée) -->
    <rect x="268" y="110" width="16" height="22" rx="4"
          fill="#C9A84C" transform="rotate(-8, 276, 121)"/>
    <rect x="269" y="113" width="14" height="16" rx="3"
          fill="#4A2C1F" opacity="0.4" transform="rotate(-8, 276, 121)"/>
  </g>

  <!-- === BUÉE / VAPEUR (petites volutes) === -->
  <g opacity="0.35" fill="white">
    <path d="M230,130 Q226,118 230,108 Q234,98 230,88" stroke="white" stroke-width="3"
          stroke-linecap="round" fill="none" opacity="0.3"/>
    <path d="M256,122 Q252,110 256,100 Q260,90 256,80" stroke="white" stroke-width="2.5"
          stroke-linecap="round" fill="none" opacity="0.25"/>
    <path d="M280,128 Q276,116 280,106 Q284,96 280,86" stroke="white" stroke-width="2"
          stroke-linecap="round" fill="none" opacity="0.2"/>
  </g>

  <!-- === DÉCORATION : petites étoiles dorées autour === -->
  ${[
    [120, 180, 8], [390, 160, 6], [100, 320, 5],
    [400, 300, 7], [140, 430, 5], [370, 420, 6]
  ].map(([x, y, r]) => `
    <circle cx="${x}" cy="${y}" r="${r}" fill="#C9A84C" opacity="0.55"/>
    <circle cx="${x}" cy="${y}" r="${r*0.45}" fill="white" opacity="0.4"/>
  `).join('')}
</svg>`;

    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url  = URL.createObjectURL(blob);
    return new Promise((resolve) => {
      const loader = new THREE.TextureLoader();
      loader.load(url, (tex) => {
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        URL.revokeObjectURL(url);
        resolve(tex);
      }, undefined, () => resolve(null));
    });
  }

  /* ---- Plan billboard pour le bubble tea ---- */
  const subjectGroup = new THREE.Group();
  scene.add(subjectGroup);
  subjectGroup.position.set(1.6, -0.2, 0);

  buildBubbleTeaTexture().then((tex) => {
    if (!tex) return;
    const mat  = new THREE.MeshStandardMaterial({
      map:         tex,
      transparent: true,
      alphaTest:   0.01,
      roughness:   0.3,
      metalness:   0.1,
      side:        THREE.FrontSide,
    });
    const geo  = new THREE.PlaneGeometry(4.2, 4.2);
    const mesh = new THREE.Mesh(geo, mat);
    subjectGroup.add(mesh);

    /* Halo doré derrière le sujet */
    const halGeo = new THREE.CircleGeometry(2.2, 64);
    const halMat = new THREE.MeshBasicMaterial({
      color:       0xC9A84C,
      transparent: true,
      opacity:     0.07,
      side:        THREE.FrontSide,
    });
    const halo = new THREE.Mesh(halGeo, halMat);
    halo.position.z = -0.05;
    subjectGroup.add(halo);
  });

  /* ======================================================
     PARTICULES VOLUMÉTRIQUES — 200 points dorés
  ====================================================== */
  const PART_COUNT = 200;
  const partPositions = new Float32Array(PART_COUNT * 3);
  const partSpeeds    = new Float32Array(PART_COUNT);     // vitesse individuelle
  const partAmps      = new Float32Array(PART_COUNT);     // amplitude oscillation
  const partPhases    = new Float32Array(PART_COUNT);     // phase initiale

  for (let i = 0; i < PART_COUNT; i++) {
    partPositions[i * 3]     = (Math.random() - 0.5) * 22;
    partPositions[i * 3 + 1] = (Math.random() - 0.5) * 16;
    partPositions[i * 3 + 2] = (Math.random() - 0.5) * 12;
    partSpeeds[i]  = 0.12 + Math.random() * 0.25;
    partAmps[i]    = 0.4  + Math.random() * 0.8;
    partPhases[i]  = Math.random() * Math.PI * 2;
  }

  const partGeo = new THREE.BufferGeometry();
  partGeo.setAttribute('position', new THREE.BufferAttribute(partPositions.slice(), 3));

  const partMat = new THREE.PointsMaterial({
    color:          0xC9A84C,
    size:           0.1,
    transparent:    true,
    opacity:        0.65,
    sizeAttenuation:true,
    depthWrite:     false,
  });
  const particles = new THREE.Points(partGeo, partMat);
  scene.add(particles);

  /* ======================================================
     ANNEAUX ORBITAUX — 4 tores fins
  ====================================================== */
  const ringConfigs = [
    { r: 2.8, tube: 0.008, tilt: 0.4,  speed: 0.18,  opacity: 0.20 },
    { r: 3.6, tube: 0.006, tilt: -0.6, speed: -0.12, opacity: 0.14 },
    { r: 4.5, tube: 0.005, tilt: 1.1,  speed: 0.09,  opacity: 0.10 },
    { r: 5.5, tube: 0.004, tilt: -0.3, speed: -0.07, opacity: 0.07 },
  ];
  const rings = ringConfigs.map(cfg => {
    const geo  = new THREE.TorusGeometry(cfg.r, cfg.tube, 8, 80);
    const mat  = new THREE.MeshBasicMaterial({
      color:       0xC9A84C,
      transparent: true,
      opacity:     cfg.opacity,
      side:        THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = cfg.tilt;
    mesh.rotation.y = cfg.tilt * 0.5;
    mesh.userData.speed = cfg.speed;
    scene.add(mesh);
    return mesh;
  });

  /* ======================================================
     POINTS DE LUMIÈRE FLOTTANTS (orbes lumineux)
  ====================================================== */
  const orbMat = new THREE.MeshBasicMaterial({ color: 0xE8C97A, transparent: true, opacity: 0.55 });
  const orbs = Array.from({ length: 6 }, (_, i) => {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), orbMat);
    const angle = (i / 6) * Math.PI * 2;
    orb.position.set(Math.cos(angle) * 3.5, Math.sin(angle) * 2.2, Math.sin(angle * 2) * 1.5);
    orb.userData = { baseAngle: angle, speed: 0.25 + i * 0.05 };
    scene.add(orb);
    return orb;
  });

  /* ======================================================
     PLAN DE SOL RÉFLÉCHISSANT
  ====================================================== */
  const floorMat = new THREE.MeshStandardMaterial({
    color:       0x2A1509,
    roughness:   0.15,
    metalness:   0.6,
    transparent: true,
    opacity:     0.55,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -3.8;
  scene.add(floor);

  /* ======================================================
     PARALLAX SOURIS
  ====================================================== */
  let targetX = 0, targetY = 0;
  let currentX = 0, currentY = 0;

  document.addEventListener('mousemove', (e) => {
    targetX = (e.clientX / window.innerWidth  - 0.5) * 2;
    targetY = (e.clientY / window.innerHeight - 0.5) * 2;
  });

  /* ======================================================
     BOUCLE D'ANIMATION
  ====================================================== */
  let frameId;
  const clock = new THREE.Clock();
  const posAttr = partGeo.getAttribute('position');

  function animate() {
    frameId = requestAnimationFrame(animate);
    const t  = clock.getElapsedTime();
    const dt = clock.getDelta ? 0.016 : 0.016;

    /* Parallax caméra fluide */
    currentX += (targetX * 1.2 - currentX) * 0.05;
    currentY += (-targetY * 0.8 - currentY) * 0.05;
    camera.position.x = currentX;
    camera.position.y = currentY;
    camera.lookAt(0.8, 0, 0);

    /* Sujet : float + légère rotation */
    subjectGroup.position.y = -0.2 + Math.sin(t * 0.7) * 0.18;
    subjectGroup.rotation.y  = Math.sin(t * 0.3) * 0.04;

    /* Point light pulsation */
    pointLight.intensity = 1.8 + Math.sin(t * 1.5) * 0.6;
    pointLight.position.x = 2 + Math.sin(t * 0.8) * 0.8;
    pointLight.position.y = 2 + Math.cos(t * 0.6) * 0.5;

    /* Particules : chaque point dérive verticalement */
    for (let i = 0; i < PART_COUNT; i++) {
      const idx = i * 3;
      let y = posAttr.getY(i);
      y += partSpeeds[i] * 0.008;
      // Reboucler vers le bas quand elles sortent par le haut
      if (y > 8) y = -8;
      posAttr.setY(i, y);

      // Oscillation latérale douce
      const baseX = partPositions[idx];
      posAttr.setX(i, baseX + Math.sin(t * partSpeeds[i] + partPhases[i]) * partAmps[i] * 0.3);
    }
    posAttr.needsUpdate = true;
    particles.rotation.y = t * 0.02;

    /* Anneaux rotation */
    rings.forEach(ring => {
      ring.rotation.z += ring.userData.speed * 0.012;
      ring.rotation.x += ring.userData.speed * 0.004;
    });

    /* Orbes circulation */
    orbs.forEach((orb, i) => {
      const angle = orb.userData.baseAngle + t * orb.userData.speed;
      const r = 3.5 + Math.sin(t * 0.4 + i) * 0.5;
      orb.position.set(
        Math.cos(angle) * r,
        Math.sin(angle) * 2.2 + Math.sin(t * 0.6 + i) * 0.4,
        Math.sin(angle * 1.3) * 1.8
      );
      // Pulsation opacité
      orb.material.opacity = 0.3 + Math.sin(t * 2 + i * 1.2) * 0.25;
    });

    renderer.render(scene, camera);
  }
  animate();

  /* ---- Resize ---- */
  function onResize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  window.addEventListener('resize', onResize);

  /* ---- Cleanup (appelé par le router au changement de page) ---- */
  return function cleanup() {
    cancelAnimationFrame(frameId);
    renderer.dispose();
    window.removeEventListener('resize', onResize);
  };
}

window.initHero3D = initHero3D;
