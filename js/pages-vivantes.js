// Les pages d'HORIZON s'ouvrent sur les lieux de la Station Horizon. Quatre usages du même moteur (js/relief.js) :
//   une page projet     : on entre dans la salle du projet à mesure qu'on lit ; chaque étape lue y fait courir une onde ;
//   tous les projets    : la rotonde aux treize portes, chacune entrouverte sur la salle de son projet ;
//   le pouls du serveur : la salle des machines, qui bat une fois par heure réellement relevée ;
//   la page 404         : la passerelle, et au bout la porte qui ramène au film.
// Chargé par js/pages.js. Sans carte graphique, ou si le visiteur demande moins de mouvement, les images fixes suffisent.
import { creerRelief, cadreDe } from './relief.js';
import { LIEUX_PHOTO, LIEU_DU_PROJET } from './lieux.js';
import { EN, LOCALE, tr, nombre } from './langue.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const borner = (x, a = 0, b = 1) => Math.min(Math.max(x, a), b), lisse = (x) => { const k = borner(x); return k * k * (3 - 2 * k); };
const TELEPHONE = 820;

// ---------------------------------------------------------------- une page projet
// le cœur du lieu se place au milieu de la partie libre : à droite du texte, ou au centre sur un téléphone (voir pages.css)
const colonne = (W) => (W <= TELEPHONE ? 0 : W <= 1100 ? Math.min(760, W * 0.64) : Math.min(780, W * 0.56));
const cadrerProjet = (W) => ({ x: (colonne(W) + W) / 2 / W, haut: 0.96 });

async function pageProjet(hote) {
  const lieu = hote.dataset.lieu, L = LIEUX_PHOTO[lieu];
  // la salle de projection montre pour de vrai les films du portfolio
  const projection = lieu === 'projection' ? { film: '/media/lieux/projection-films.mp4', image: '/media/lieux/projection-films.webp' } : null;
  const api = await creerRelief(hote, { lieu, mode: projection ? 'projection' : 'lieu', projection, cadrer: cadrerProjet, marche: 0.17, deja: document.documentElement.classList.contains('entree') });
  if (!api) return;
  // on avance d'un bon pas au premier défilement, puis lentement jusqu'au bout de la lecture
  const marcher = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    api.vise.avance = 0.42 * lisse(scrollY / (innerHeight * 1.1)) + (max > 0 ? 0.58 * scrollY / max : 0);
  };
  addEventListener('scroll', marcher, { passive: true }); marcher();
  addEventListener('horizon:etape', (e) => api.frapper(L.fuite[0], L.eau + 0.12, 0.9, e.detail.nature === 'humain' ? [0.16, 0.85, 0.58] : undefined));
}

// ---------------------------------------------------------------- tous les projets : la rotonde
// les treize portes, mesurées sur la photographie : milieu, seuil, demi-largeur, sommet (0 en bas et à gauche, 1 en haut et à droite)
const PORTES = [
  [0.0561, 0.3300, 0.0263, 0.5950], [0.1540, 0.3480, 0.0195, 0.5560], [0.2340, 0.3570, 0.0196, 0.5330], [0.3017, 0.3630, 0.0164, 0.5180], [0.3700, 0.3655, 0.0179, 0.5100],
  [0.4349, 0.3667, 0.0169, 0.5010], [0.5003, 0.3678, 0.0162, 0.5007], [0.5655, 0.3667, 0.0172, 0.5026], [0.6302, 0.3655, 0.0180, 0.5098], [0.6985, 0.3630, 0.0169, 0.5183],
  [0.7660, 0.3570, 0.0197, 0.5333], [0.8460, 0.3480, 0.0195, 0.5582], [0.9439, 0.3300, 0.0263, 0.5954],
];
// l'ouverture laissée par chaque battant : son milieu et sa demi-largeur
const BAIES = [[0.0344, 0.0461], [0.1375, 0.1484], [0.2180, 0.2309], [0.2879, 0.3047], [0.3543, 0.3746], [0.4195, 0.4426], [0.4867, 0.5133], [0.5578, 0.5809], [0.6258, 0.6457], [0.6953, 0.7125], [0.7695, 0.7824], [0.8516, 0.8625], [0.9539, 0.9656]]
  .map(([a, b]) => [(a + b) / 2, (b - a) / 2]);

async function rotonde(section, calme) {
  const hote = $('.p-rotonde-image', section), liens = $$('.p-porte', section), n = liens.length;
  let W = 1, H = 1, pan = 0.5, vise = 0.5;
  const etroit = () => section.clientWidth <= TELEPHONE;
  // sur un téléphone on ne voit que quelques portes à la fois : la rotonde tourne sous le doigt
  const cadrer = (w, h) => { W = w; H = h; const c = { x: 0.5, haut: 0.12 }; if (etroit()) { const l = cadreDe(c, LIEUX_PHOTO.rotonde, W, H).w; c.x = 0.5 + (0.5 - borner(pan, l / 2, 1 - l / 2)) / l; } return c; };

  // ---- les liens se posent sur leurs portes : ce sont de vrais liens, au clavier comme à la souris
  const api = calme ? null : await creerRelief(hote, { lieu: 'rotonde', mode: 'rotonde', cadrer, marche: 0.10, glisse: 0.6, portes: PORTES, baies: BAIES, poussieres: 90 }).catch(() => null);
  const versEcran = api ? api.versEcran : (x, y) => { const c = cadreDe(cadrer(hote.clientWidth, hote.clientHeight), LIEUX_PHOTO.rotonde, W, H); return { x: ((x - c.x) / c.w + 0.5) * W, y: (0.5 - (y - c.y) / c.h) * H }; };
  function poser() {
    liens.forEach((a, i) => {
      const [x, bas, l, haut] = PORTES[i], g = versEcran(x - l, bas), d = versEcran(x + l, bas), h = versEcran(x, haut), milieu = (g.x + d.x) / 2;
      a.style.transform = `translate(${g.x.toFixed(1)}px, ${h.y.toFixed(1)}px)`;
      a.style.width = `${(d.x - g.x).toFixed(1)}px`; a.style.height = `${(g.y - h.y).toFixed(1)}px`;
      // l'étiquette reste dans l'écran, même aux deux bouts
      const demi = Math.min(150, W / 2 - 16); a.style.setProperty('--dx', `${(borner(milieu, demi + 14, W - demi - 14) - milieu).toFixed(1)}px`);
    });
  }
  if (!api) {
    const fixe = () => { const c = cadreDe(cadrer(hote.clientWidth, hote.clientHeight), LIEUX_PHOTO.rotonde, W, H), img = $('img', hote); Object.assign(img.style, { inset: 'auto', left: `${((c.w / 2 - c.x) / c.w * W).toFixed(1)}px`, top: `${((c.h / 2 - 1 + c.y) / c.h * H).toFixed(1)}px`, width: `${(W / c.w).toFixed(1)}px`, height: `${(H / c.h).toFixed(1)}px`, maxWidth: 'none' }); poser(); };
    new ResizeObserver(fixe).observe(hote); fixe(); section.classList.add('posee');
    liens.forEach((a) => { const voir = (oui) => () => a.classList.toggle('ouverte', oui); a.addEventListener('pointerenter', voir(true)); a.addEventListener('focus', voir(true)); a.addEventListener('pointerleave', voir(false)); a.addEventListener('blur', voir(false)); });
    return;
  }
  api.charger(3, '/media/decors/portes.webp').catch(() => {});

  // ---- la porte éclairée : celle qu'on survole ; au repos, la lumière fait seule le tour de la rotonde
  const allume = new Float32Array(13); let actif = -1, choisie = -1, depuis = performance.now() - 1500, tour = -1;
  function eclairer(i) { if (i === actif) return; actif = i; liens.forEach((a, k) => a.classList.toggle('ouverte', k === i)); }
  liens.forEach((a, i) => {
    const entrer = () => { choisie = i; api.figer(true); eclairer(i); setTimeout(() => { if (choisie === i) preparer(i); }, 120); };
    const sortir = () => { if (choisie === i && !passage) { choisie = -1; api.figer(false); tour = i; depuis = performance.now(); } };
    a.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') entrer(); }); a.addEventListener('pointerleave', sortir);
    a.addEventListener('focus', () => { if (etroit()) vise = PORTES[i][0]; entrer(); }); a.addEventListener('blur', sortir);
    a.addEventListener('click', (e) => franchir(e, i));
  });

  // ---- sous le doigt, la rotonde tourne
  let glisse = null;
  section.addEventListener('pointerdown', (e) => { if (etroit()) glisse = { x: e.clientX, pan: vise, bouge: false }; });
  addEventListener('pointermove', (e) => {
    if (!glisse) return;
    const dx = e.clientX - glisse.x; if (Math.abs(dx) > 6) glisse.bouge = true;
    vise = borner(glisse.pan - dx / W * api.cadre.w, api.cadre.w / 2, 1 - api.cadre.w / 2); depuis = performance.now();
  }, { passive: true });
  const lacher = () => { const g = glisse; glisse = null; if (g?.bouge) setTimeout(() => { relache = 0; }, 60); relache = g?.bouge ? 1 : 0; };
  let relache = 0; addEventListener('pointerup', lacher); addEventListener('pointercancel', lacher);

  // ---- franchir une porte : la caméra s'en approche, l'ouverture grandit, et la salle est déjà là quand la page s'ouvre
  let prete = -1, enRoute = -1, passage = null;
  function preparer(i) {
    if (prete === i || enRoute === i) return; enRoute = i;
    api.charger(4, `/media/decors/${LIEU_DU_PROJET[liens[i].dataset.projet]}${innerWidth < TELEPHONE ? '-petit' : ''}.webp`).then(() => { if (enRoute === i) { prete = i; enRoute = -1; } else { prete = -1; } }, () => { enRoute = -1; });
    if (!$(`link[href="${liens[i].getAttribute('href')}"]`)) document.head.append(Object.assign(document.createElement('link'), { rel: 'prefetch', href: liens[i].getAttribute('href') }));
  }
  // la salle derrière la porte et la page du projet sont la même image : on passe de l'une à l'autre en ligne droite, à vitesse constante pour l'œil
  function avancer(p, poserValeur) {
    const c = api.cadre, [x, bas, demi, haut] = PORTES[p.i], [bx, bd] = BAIES[p.i], h = (haut - bas) / 0.86, L = LIEUX_PHOTO[LIEU_DU_PROJET[liens[p.i].dataset.projet]], [fx, fy] = LIEUX_PHOTO.rotonde.fuite;
    if (!p.de) { // où est la porte, compte tenu du relief ; où sera la salle dans la page
      const m = api.proche(bx, bas + 0.05), k = 1 - api.etat.avance * m, la = cadreDe(cadrerProjet(W), L, W, H), u = [fx + (bx - fx - api.etat.px * m) / k, fy + (bas + 0.4 * h - fy - api.etat.py * m) / k];
      p.de = { u, h: h / k, ratio: c.w / c.h, s: h / k / c.h, x: (u[0] - c.x) / c.w + 0.5, y: (u[1] - c.y) / c.h + 0.5 };
      p.a = { s: 1 / la.h, x: (0.5 - la.x) / la.w + 0.5, y: (0.5 - la.y) / la.h + 0.5 };
    }
    const v = borner((p.t - 0.10) / 0.90), pas = v < 0.5 ? 2 * v * v : 1 - 2 * (1 - v) * (1 - v), s = p.de.s * (p.a.s / p.de.s) ** pas, f = (s - p.de.s) / (p.a.s - p.de.s), X = p.de.x + (p.a.x - p.de.x) * f, Y = p.de.y + (p.a.y - p.de.y) * f;
    c.h = p.de.h / s; c.w = c.h * p.de.ratio; c.x = p.de.u[0] - (X - 0.5) * c.w; c.y = p.de.u[1] - (Y - 0.5) * c.h;
    const arche = lisse((pas - 0.30) / 0.70);
    poserValeur('uPage', X, Y, s / p.de.ratio, s); poserValeur('uSeuil', 0.5 - bd / h, 0.5 + bd / h, 0.5 + (x - demi - bx) / h, 0.5 + (x + demi - bx) / h);
    poserValeur('uClarte', 3.2 + (L.force * 1.05 - 3.2) * lisse(pas * 1.3)); poserValeur('uPassage', p.i + 1, lisse(p.t / 0.34), arche, Math.max(0, Math.log2(2560 * p.de.ratio / s / api.toile.width) - 0.35));
  }
  function franchir(e, i) {
    if (relache) { e.preventDefault(); return; }
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); if (passage) return;
    choisie = i; eclairer(i); preparer(i);
    passage = { i, t: 0, attente: 0, url: liens[i].href };
    section.classList.add('franchie'); api.vif = true;
  }
  addEventListener('pageshow', (e) => { if (!e.persisted) return; passage = null; choisie = -1; api.figer(false); api.vif = false; section.classList.remove('franchie'); api.mesurer(); });

  api.surImage = (dt, t, poserValeur) => {
    const maintenant = performance.now();
    if (etroit() && !passage) {
      if (Math.abs(vise - pan) > 0.0004) { pan += (vise - pan) * (1 - Math.exp(-dt * 6)); Object.assign(api.cadre, cadreDe(cadrer(W, H), LIEUX_PHOTO.rotonde, W, H)); }
      if (maintenant - depuis > 4200) { tour = (tour + 1) % n; vise = PORTES[tour][0]; depuis = maintenant - 1600; }
      eclairer(PORTES.reduce((m, p, k) => (Math.abs(p[0] - api.cadre.x) < Math.abs(PORTES[m][0] - api.cadre.x) ? k : m), 0));
    } else if (choisie < 0 && maintenant - depuis > 2500) { tour = (tour + 1) % n; depuis = maintenant - 100; eclairer(tour); }
    for (let i = 0; i < 13; i++) allume[i] += ((i === actif ? (choisie === i ? 1 : 0.72) : 0) - allume[i]) * (1 - Math.exp(-dt * (i === actif ? 7 : 3.2)));
    poserValeur('uAllume', allume, 1);
    if (passage) {
      const p = passage; p.attente += dt; if (prete === p.i) p.t = Math.min(1, p.t + dt / 1.3);
      avancer(p, poserValeur);
      if (p.t >= 1 || p.attente > 3) { try { sessionStorage.setItem('horizon:entree', new URL(p.url).pathname); } catch { /* navigation privée : la page fera son entrée habituelle */ } location.href = p.url; passage = { ...p, t: 0.999, attente: -1e9 }; }
    } else poserValeur('uPassage', 0, 0, 0, 0);
    poser();
  };
  section.classList.add('posee');
}

// ---------------------------------------------------------------- le pouls du serveur : la salle des machines
async function machines(section) {
  const hote = $('.p-machines-image', section), barres = $$('.d-pouls-graphe rect', section), quand = $('.p-battement b', section), combien = $('.p-battement span', section);
  const { ACTIVITE } = await import('./activite-n8n.js');
  const H = ACTIVITE.heuresCouvertes, heures = ACTIVITE.total.heures.slice(-H), max = Math.max(1, ...heures), fin = new Date(ACTIVITE.date).getTime();
  const jour = new Intl.DateTimeFormat(LOCALE, { timeZone: 'Europe/Paris', weekday: 'long', day: 'numeric', month: 'long' }), heure = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: 'numeric', hourCycle: 'h23' });
  const api = await creerRelief(hote, { lieu: 'machines', mode: 'machines', cadrer: () => ({ x: 0.5, haut: 0.42 }), marche: 0.12, poussieres: 70 });
  if (!api) return;
  section.classList.add('vivante');
  const impulsions = Array.from({ length: 6 }, () => ({ x: 2, f: 0, h: -1 }));
  let h = 0, attente = 1.2, coeur = 0, place = 0, cumul = 0, allumee = null;
  function battre(k) {
    if (k === 0) cumul = 0;
    cumul += heures[k]; allumee?.classList.remove('bat'); allumee = barres[k]; allumee?.classList.add('bat');
    const d = fin - (H - k) * 3600000 + 1800000;
    quand.textContent = `${jour.format(d)} · ${heure.format(d).replace(/\D/g, '')}${tr(' h', ':00')}`;
    const s = heures[k] > 1 ? 's' : '', debut = EN ? `${nombre(cumul)} since the start of the reading` : `${nombre(cumul)} depuis le début du relevé`;
    combien.textContent = `${heures[k] ? (EN ? `${nombre(heures[k])} run${s} within the hour` : `${nombre(heures[k])} exécution${s} dans l'heure`) : tr('le serveur se repose', 'the server is resting')} · ${debut}`;
  }
  api.surImage = (dt, t, poser) => {
    attente -= dt;
    if (attente <= 0) { Object.assign(impulsions[place++ % 6], { x: 0, f: heures[h] ? 0.35 + 0.65 * Math.sqrt(heures[h] / max) : 0, h }); h = (h + 1) % H; attente = h ? 0.44 : 3; }
    impulsions.forEach((p, i) => {
      if (p.h >= 0) { p.x += dt / 1.05; if (p.x >= 1) { coeur = Math.max(coeur, p.f); battre(p.h); p.h = -1; p.f = 0; } }
      poser(`uPouls[${i}]`, Math.min(p.x, 1), p.f);
    });
    coeur *= Math.exp(-dt * 4.2); poser('uCoeur', 0.10 + coeur);
  };
}

// ---------------------------------------------------------------- 404 : la passerelle
async function passerelle(hote) {
  const api = await creerRelief(hote, { lieu: 'passerelle', mode: 'passerelle', cadrer: () => ({ x: 0.5, haut: 0.5 }), marche: 0.22, poussieres: 80 });
  if (!api) return;
  // quand on s'apprête à revenir au film, on fait quelques pas vers la porte
  $$('[data-porte-film]').forEach((a) => { const aller = (x) => () => { api.vise.avance = x; }; a.addEventListener('pointerenter', aller(1)); a.addEventListener('focus', aller(1)); a.addEventListener('pointerleave', aller(0)); a.addEventListener('blur', aller(0)); });
}

export function animer({ calme = false } = {}) {
  const essai = (f, el, ...reste) => { if (el) Promise.resolve(f(el, ...reste)).catch((e) => console.warn('lieu vivant indisponible, image fixe conservée :', e.message)); };
  essai(rotonde, $('.p-rotonde'), calme);
  if (calme) return;
  essai(pageProjet, $('.p-visuel[data-lieu]'));
  essai(machines, $('.p-machines'));
  essai(passerelle, $('.p-ciel'));
}
