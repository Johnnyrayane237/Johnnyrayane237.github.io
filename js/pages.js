// Les pages fixes d'HORIZON prennent vie : révélations au défilement, étape lue en surbrillance,
// chiffres qui se brouillent puis se posent, visionneuse pour les captures et les films, barre de lecture.
// Tout reste lisible sans ce script : il ne fait qu'ajouter du mouvement.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- l'arrivée depuis le film, quand la 3D n'a pas pu démarrer
  const raison = new URLSearchParams(location.search).get('sans-3d');
  if (raison !== null) $$('.p-sans3d').forEach((el) => el.classList.add('vu'));

  // ---- le visuel de la salle : fondu à l'arrivée, léger décalage au défilement
  const visuel = $('.p-visuel img');
  if (visuel) {
    const montrer = () => visuel.classList.add('charge');
    if (visuel.complete && visuel.naturalWidth) montrer(); else visuel.addEventListener('load', montrer);
    visuel.addEventListener('error', () => visuel.remove());
  }

  // ---- révélations
  const brouiller = (el) => {
    if (reduit) return;
    const final = el.dataset.final || (el.dataset.final = el.textContent), t0 = performance.now();
    const pas = () => {
      const p = Math.min(1, (performance.now() - t0) / 1000), n = Math.floor(p * final.length);
      el.textContent = [...final].map((c, i) => (i < n || !/[0-9]/.test(c) ? c : String(Math.floor(Math.random() * 10)))).join('');
      if (p < 1) requestAnimationFrame(pas);
    };
    pas();
  };
  const obs = new IntersectionObserver((entrees) => entrees.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('vu');
    if (e.target.matches('[data-chiffre]')) brouiller(e.target);
    obs.unobserve(e.target);
  }), { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
  $$('.d-revele, [data-chiffre], .p-carte, .p-revele').forEach((el) => obs.observe(el));

  // ---- l'étape lue (celle qui passe un peu au-dessus du milieu de l'écran), et la barre de lecture
  const etapes = $$('.d-etape'), barre = $('.p-progression');
  let attente = false;
  const suivre = () => {
    attente = false;
    const ligne = innerHeight * 0.55;
    let actif = -1;
    for (const el of etapes) if (el.getBoundingClientRect().top < ligne) actif = Number(el.dataset.i);
    const zone = $('.d-section-etapes')?.getBoundingClientRect();
    if (zone && (zone.bottom < innerHeight * 0.3 || zone.top > innerHeight * 0.75)) actif = -1;
    etapes.forEach((el) => el.classList.toggle('actif', Number(el.dataset.i) === actif));
    if (barre) {
      const max = document.documentElement.scrollHeight - innerHeight;
      barre.style.transform = `scaleX(${max > 0 ? (scrollY / max).toFixed(4) : 0})`;
    }
  };
  addEventListener('scroll', () => { if (!attente) { attente = true; requestAnimationFrame(suivre); } }, { passive: true });
  suivre();

  // ---- visionneuse : captures n8n (avec précédente / suivante) et films
  const boite = $('.p-visionneuse');
  if (boite) {
    const scene = $('.p-scene', boite), prec = $('.p-precedent', boite), suiv = $('.p-suivant', boite);
    let liste = [], i = 0, retour = null;
    const afficher = () => {
      const lien = liste[i], nom = lien.querySelector('span')?.textContent ?? '';
      if (lien.hasAttribute('data-video')) {
        scene.innerHTML = `<video src="${lien.getAttribute('href')}" controls autoplay playsinline></video><figcaption>${lien.querySelector('b')?.textContent ?? ''}</figcaption>`;
      } else {
        scene.innerHTML = `<img src="${lien.getAttribute('href')}" alt="${nom}"><figcaption>${nom}</figcaption>`;
      }
      prec.hidden = suiv.hidden = liste.length < 2;
    };
    const ouvrir = (lien) => {
      const groupe = lien.closest('.d-vignettes, .d-films') ?? lien.parentElement;
      liste = $$('[data-image], [data-video]', groupe); i = liste.indexOf(lien); retour = lien;
      afficher(); boite.hidden = false; document.body.style.overflow = 'hidden'; $('.p-fermer', boite).focus();
    };
    const fermer = () => { boite.hidden = true; scene.innerHTML = ''; document.body.style.overflow = ''; retour?.focus(); };
    document.addEventListener('click', (e) => {
      const lien = e.target.closest('[data-image], [data-video]');
      if (lien) { e.preventDefault(); ouvrir(lien); return; }
      if (e.target === boite || e.target.closest('.p-fermer')) fermer();
      if (e.target.closest('.p-precedent')) { i = (i - 1 + liste.length) % liste.length; afficher(); }
      if (e.target.closest('.p-suivant')) { i = (i + 1) % liste.length; afficher(); }
    });
    addEventListener('keydown', (e) => {
      if (boite.hidden) return;
      if (e.key === 'Escape') fermer();
      if (e.key === 'ArrowLeft' && liste.length > 1) { i = (i - 1 + liste.length) % liste.length; afficher(); }
      if (e.key === 'ArrowRight' && liste.length > 1) { i = (i + 1) % liste.length; afficher(); }
    });
  }

  // ---- tous les projets : l'aperçu vidéo d'un projet se lance au survol (ordinateur seulement)
  if (matchMedia('(hover: hover)').matches && !reduit) {
    $$('.p-carte[data-apercu]').forEach((carte) => {
      let video = null;
      carte.addEventListener('mouseenter', () => {
        if (!video) {
          video = Object.assign(document.createElement('video'), { src: carte.dataset.apercu, muted: true, loop: true, playsInline: true, preload: 'auto' });
          $('.p-carte-image', carte).append(video);
        }
        video.play().then(() => carte.classList.add('lecture')).catch(() => {});
      });
      carte.addEventListener('mouseleave', () => { carte.classList.remove('lecture'); video?.pause(); });
    });
  }

  // ---- 404 : un ciel de particules en 2D (aucune 3D nécessaire)
  const ciel = $('.p-etoiles');
  if (ciel && !reduit) {
    const ctx = ciel.getContext('2d'), points = [];
    const taille = () => { ciel.width = innerWidth * devicePixelRatio; ciel.height = innerHeight * devicePixelRatio; };
    taille(); addEventListener('resize', taille);
    for (let k = 0; k < 220; k++) points.push({ x: Math.random(), y: Math.random(), z: Math.random(), v: 0.2 + Math.random() * 0.8 });
    const dessiner = (t) => {
      ctx.clearRect(0, 0, ciel.width, ciel.height);
      for (const p of points) {
        const x = ((p.x + t * 0.000006 * p.v) % 1) * ciel.width, y = p.y * ciel.height, r = (0.4 + p.z * 1.4) * devicePixelRatio;
        ctx.globalAlpha = 0.25 + 0.6 * p.z * (0.6 + 0.4 * Math.sin(t * 0.001 * p.v + p.x * 9));
        ctx.fillStyle = p.z > 0.8 ? '#8DB8FF' : '#2F80FF';
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
      requestAnimationFrame(dessiner);
    };
    requestAnimationFrame(dessiner);
  }
})();
