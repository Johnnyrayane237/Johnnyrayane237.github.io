// HORIZON — le film : seize salles de particules, une caméra de cinéma pilotée par le défilement,
// les vrais travaux mis en scène dedans (équipes d'agents, automatisations, workflows n8n, sites, films),
// et pour chaque projet un dossier complet qui s'ouvre par-dessus sa salle.
import * as THREE from 'three';
import Lenis from 'lenis';
import { construireFormes, LIEUX, V } from './js/formes.js';
import { PLANS, WORKFLOWS, SITES, FILMS } from './js/contenu.js';
import { creerNuage } from './js/particules.js';
import { DUREES, DEBUTS, TOTAL, segment, cadrage, cadrageDossier } from './js/camera.js';
import { creerPost } from './js/post.js';
import { creerCometes } from './js/cometes.js';
import { creerEtiquettes } from './js/etiquettes.js';
import { creerMedias } from './js/medias.js';
import { creerInterface } from './js/interface.js';
import { creerDossier } from './js/dossier.js';
import { creerSon } from './js/son.js';
import { creerDecor } from './js/decor.js';
import { LOCALE, tr } from './js/langue.js';

const gsap = window.gsap;
const $ = (s) => document.querySelector(s);
const { clamp, smoothstep, lerp } = THREE.MathUtils;
const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = innerWidth < 820 || matchMedia('(pointer: coarse)').matches;
const ACCORDS = [55, 49, 58.27, 51.91, 55, 46.25, 61.74, 55, 49, 51.91, 58.27, 43.65, 55, 49, 49, 41.2];

// ================================================================ sans 3D, la version lecture prend le relais
// (vieux PC sans WebGL, 3D désactivée par l'entreprise…) : on ne laisse jamais un visiteur devant un écran figé
// (filmEnPanne est dans index.html : elle doit marcher même si ce fichier n'arrive pas ou plante en route)
function versionLecture() { window.filmEnPanne(); return new Promise(() => {}); }
const essai = document.createElement('canvas');
if (!(essai.getContext('webgl2') || essai.getContext('webgl'))) await versionLecture('webgl');

// ================================================================ construction des salles, derrière le rideau
const LIGNES = mobile ? 52 : 64;
fetch(`/media/decors/observatoire${mobile ? '-petit' : ''}.webp`).catch(() => {}); // le premier lieu arrive pendant ce temps
$('.rideau-sous').textContent = `${PLANS.length} ${tr('plans', 'shots')} · ${(LIGNES * 1024).toLocaleString(LOCALE)} ${tr('particules', 'particles')}`;
const { tex, N, index } = await construireFormes(LIGNES, (p) => { $('#compte').textContent = String(Math.round(p * 100)).padStart(3, '0'); });

// ================================================================ moteur
let rendu;
try { rendu = new THREE.WebGLRenderer({ canvas: $('#scene'), antialias: false, powerPreference: 'high-performance' }); } catch { await versionLecture('webgl'); }
// si la carte graphique lâche en cours de route, on le dit et on propose de relancer ou de lire sans 3D
rendu.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); $('#alerte-3d').hidden = false; });
let ratio = Math.min(devicePixelRatio, mobile ? 1.3 : 1.5);
rendu.setPixelRatio(ratio);
rendu.setSize(innerWidth, innerHeight);
rendu.setClearColor(0x03060f, 1);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x03060f); // la nuit : posée ici et non au moteur, qui la laisserait virer au gris
const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.05, 220);

const { nuage, u, geo } = creerNuage({ tex, N, lignes: LIGNES, ratio });
u.uCalme.value = reduit ? 0.3 : 1;
scene.add(nuage);
const cometes = creerCometes();
cometes.u.uRatio.value = ratio;
scene.add(cometes.points);
const post = creerPost(rendu, scene, camera);
const son = creerSon();
const etiquettes = creerEtiquettes($('#etiquettes-salles'), { seulementFortes: mobile });

// ================================================================ les lieux : chaque salle de particules est dans une pièce de l'observatoire
// son cœur se place derrière la scène, vu du milieu du plan
const decor = creerDecor(scene, { petit: mobile, calme: reduit, reflets: false });
const JOUR = 0.86; // les lieux se voient vraiment ; sous le texte, ils s'effacent tout seuls (decor.fiche)
const PLACES = [];
PLANS.forEach((p, k) => {
  if (k && PLANS[k - 1].forme === p.forme) { PLACES.push(PLACES[k - 1]); return; }
  const c = cadrage({ k, enPose: true, u: 0.5, v: 0 }), azimut = Math.atan2(c.c.x - c.p.x, c.p.z - c.c.z);
  PLACES.push({ forme: p.forme, azimut, milieu: azimut, vue: c.p.toArray() });
});
// dans deux plans la caméra fait un tour complet : le lieu l'accompagne aux quatre cinquièmes, et son cœur reste dans l'image
const TOURS = ['encaisse', 'atelier'].map((id) => PLANS.findIndex((p) => p.id === id));
function accompagner(seg, dt, t) {
  for (const k of TOURS) {
    const l = PLACES[k], u = seg.k === k && seg.enPose ? seg.u : Number(seg.k >= k);
    const cible = dossier.k === k ? Math.atan2(dir.x, -dir.z) + 0.2 * Math.sin(t * 0.06) : l.milieu - Math.PI * 1.6 * (u - 0.5);
    l.azimut += Math.atan2(Math.sin(cible - l.azimut), Math.cos(cible - l.azimut)) * (1 - Math.exp(-dt * 8));
  }
}
let placeVue = PLACES[0], placeVoisine = -1;
// le texte à l'écran, derrière lequel le lieu s'efface : sa place suit les panneaux en douceur
const texte = { rect: null, dose: 0, cible: 0 };

// ================================================================ défilement
const lenis = new Lenis({ duration: 1.4, easing: (t) => 1 - Math.pow(1 - t, 4), smoothWheel: !reduit, touchMultiplier: 1.4 });
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);
$('#piste').style.height = `${(TOTAL + 1) * 100}vh`;
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function allerA(id) {
  const k = PLANS.findIndex((p) => p.id === id);
  if (k < 0) return;
  arreterFilm();
  if (dossierUI.courant) dossierUI.fermer({ historique: false });
  const cible = (DEBUTS[k] + 0.04) * innerHeight, ecart = Math.abs(cible - lenis.scroll) / innerHeight;
  lenis.scrollTo(cible, { duration: clamp(1.2 + ecart * 0.32, 1.4, 5), easing: easeInOut });
}

// le mode film : la caméra parcourt les seize plans toute seule (environ 3 minutes)
let film = null;
function lancerFilm() {
  arreterFilm();
  son.activer(); ui.majBoutonSon(true);
  lenis.scrollTo(0, { immediate: true, force: true });
  const proxy = { s: 0 };
  film = gsap.timeline({ onUpdate: () => lenis.scrollTo(proxy.s * innerHeight, { immediate: true, force: true }), onComplete: arreterFilm });
  PLANS.forEach((p, k) => {
    film.to(proxy, { s: DEBUTS[k] + DUREES[k].pose, duration: DUREES[k].pose * 10, ease: 'none' });
    if (k < PLANS.length - 1) film.to(proxy, { s: DEBUTS[k + 1], duration: 3.4, ease: 'power2.inOut' });
  });
  document.body.classList.add('mode-film');
}
function arreterFilm() { if (!film) return; film.kill(); film = null; document.body.classList.remove('mode-film'); }
addEventListener('wheel', () => arreterFilm(), { passive: true });
addEventListener('touchstart', () => arreterFilm(), { passive: true });
addEventListener('keydown', (e) => { if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' ', 'Home', 'End'].includes(e.key)) arreterFilm(); });

// ================================================================ les dossiers : la caméra quitte le défilement et s'approche de la salle
const dossier = { k: -1, mix: 0, morph: 1, depuis: 0, cible: 0, depart: null, tl: null, place: null };
let dernierCad = null;
const copieCad = (c) => ({ ...c, p: c.p.clone(), c: c.c.clone() });

function ouvrirDossierScene(id) {
  const k = PLANS.findIndex((p) => p.id === id);
  arreterFilm();
  ui.fermerRecruteur();
  dossier.depuis = u.uF.value < 0.5 ? u.uFa.value : u.uFb.value;
  dossier.cible = index[PLANS[k].forme];
  dossier.place = placeVue;
  dossier.k = k;
  dossier.depart = dernierCad ? copieCad(dernierCad) : null;
  dossier.tl?.kill();
  dossier.mix = 0;
  dossier.morph = dossier.depuis === dossier.cible ? 1 : 0;
  dossier.tl = gsap.timeline()
    .to(dossier, { mix: 1, duration: reduit ? 0.01 : 2.3, ease: 'power3.inOut' }, 0)
    .to(dossier, { morph: 1, duration: reduit ? 0.01 : 2.4, ease: 'power2.inOut' }, 0);
  lenis.stop();
  lenis.scrollTo((DEBUTS[k] + DUREES[k].pose * 0.5) * innerHeight, { immediate: true, force: true });
  cometes.vider();
  son.impact();
}
function fermerDossierScene() {
  dossier.depart = null;
  dossier.tl?.kill();
  dossier.tl = gsap.to(dossier, { mix: 0, duration: reduit ? 0.01 : 1.8, ease: 'power3.inOut', onComplete: () => { dossier.k = -1; } });
  lenis.start();
}
function melanger(a, b, w, envol) {
  const p = a.p.clone().lerp(b.p, w);
  p.y += Math.sin(Math.PI * w) * envol;
  return {
    p, c: a.c.clone().lerp(b.c, w), fov: lerp(a.fov, b.fov, w) * (1 - 0.12 * Math.sin(Math.PI * w)),
    roulis: lerp(a.roulis, b.roulis, w), decal: lerp(a.decal, b.decal, w), ouv: lerp(a.ouv, b.ouv, w), foyer: lerp(a.foyer, b.foyer, w), noir: a.noir * (1 - w),
  };
}

// ================================================================ interface et médias
const ui = creerInterface({
  allerA, lancerFilm, arreterFilm, son, mobile,
  ouvrirDossier: (id) => dossierUI.ouvrir(id),
  pause: () => { lenis.stop(); film?.pause(); },
  reprise: () => { if (!dossierUI.courant) lenis.start(); film?.resume(); },
});
const dossierUI = creerDossier({
  surOuverture: ouvrirDossierScene,
  surFermeture: fermerDossierScene,
  surEtape: (i) => {
    const plan = PLANS[dossier.k], lieu = LIEUX[plan?.forme], evs = plan?.fil?.evenements;
    if (!evs || !lieu) return;
    const [de, vers] = evs[i % evs.length], t = horloge.elapsedTime;
    if (lieu[de] && lieu[vers] && de !== vers) cometes.lancer(lieu[de], lieu[vers], { type: 'evenement', duree: 1.4, taille: 9, lum: 1.8, maintenant: t });
    else if (lieu[vers]) cometes.onde(lieu[vers], t);
    son.signal(1 + (i % 5) * 0.06);
  },
  ouvrirGalerie: (fichiers, j) => ui.galerie(fichiers, j),
  ouvrirFilm: (f) => ui.ouvrirFilm(f),
});
const medias = creerMedias(scene, { WORKFLOWS, SITES, FILMS }, {
  conteneurFilms: $('#etiquettes-films'),
  ouvrirFilm: (f) => ui.ouvrirFilm(f),
  surSite: ([, nom, url]) => { $('#site-nom').textContent = nom; $('#site-url').textContent = url; },
});

// le menu du site s'ouvre par-dessus le film : la caméra attend
addEventListener('horizon:menu', (e) => { if (e.detail) { arreterFilm(); lenis.stop(); } else if (!dossierUI.courant && !ui.ouvert()) lenis.start(); });

// ================================================================ souris : survol, clic, et les particules qui s'écartent
const souris = new THREE.Vector2(9, 9), parallaxe = new THREE.Vector2(), zero = new THREE.Vector2();
const rayon = new THREE.Raycaster(), planSouris = new THREE.Plane();
let survole = null;
addEventListener('pointermove', (e) => souris.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1));
document.documentElement.addEventListener('pointerleave', () => souris.set(9, 9));
$('#scene').addEventListener('click', () => {
  if (!survole) return;
  if (survole.userData.type === 'workflow') ui.ouvrirWorkflow(survole.userData);
  else ui.ouvrirFilm(survole.userData.film);
});

await post.preparer(); // derrière le rideau : à son lever, l'image bouge tout de suite

// ================================================================ le générique : la poussière forme le logo VX, puis la sphère
const gen = { intro: 0, morph: 0, decal: 0, bandes: 1, rayons: 0.55, fini: false };
function finGenerique() {
  Object.assign(gen, { intro: 1, morph: 1, decal: 1, rayons: 0, fini: true });
  const id = dossierUI.idDemande(); // une adresse #dossier/… ouvre directement le dossier
  if (id) dossierUI.ouvrir(id, { historique: 'aucun' });
}
// une adresse #plan/… (le retour depuis la salle 3D) saute le générique et pose la caméra sur ce plan
const planDemande = location.hash.startsWith('#plan/') ? PLANS.findIndex((p) => p.id === location.hash.slice(6)) : -1;
if (location.hash.startsWith('#plan/')) history.replaceState(null, '', location.pathname + location.search);
if (planDemande >= 0) lenis.scrollTo((DEBUTS[planDemande] + 0.04) * innerHeight, { immediate: true, force: true });
// le générique ne se joue qu'une fois par visite, et le nom est à l'écran en moins de trois secondes
let dejaVu = false;
window.filmPret = true; // à partir d'ici le rideau s'ouvre : une petite erreur ne doit plus remplacer le film par le texte
try { dejaVu = sessionStorage.getItem('horizon-generique') === 'vu'; sessionStorage.setItem('horizon-generique', 'vu'); } catch { /* navigation privée stricte */ }
if (scrollY > innerHeight * 0.5 || reduit || dejaVu || dossierUI.idDemande() || planDemande >= 0) { $('#rideau').classList.add('fini'); gen.bandes = 0; finGenerique(); }
else {
  const tl = gsap.timeline({ onComplete: finGenerique });
  tl.add(() => $('#rideau').classList.add('fini'), 0.05)
    .to(gen, { intro: 1, duration: 2.1, ease: 'expo.out' }, 0.1)
    .fromTo('#generique p', { opacity: 0, letterSpacing: '0.6em' }, { opacity: 1, letterSpacing: '0.32em', duration: 1.0, stagger: 0.3, ease: 'power2.out' }, 0.35)
    .to('#generique', { opacity: 0, duration: 0.6 }, 1.9)
    .to(gen, { morph: 1, duration: 2.2, ease: 'power2.inOut' }, 2.0)
    .to(gen, { decal: 1, duration: 1.7, ease: 'power3.out' }, 1.9)
    .to(gen, { bandes: 0, duration: 1.6, ease: 'power3.inOut' }, 2.0)
    .to(gen, { rayons: 0, duration: 1.8 }, 2.0);
  const passer = () => { if (!gen.fini) tl.progress(1); };
  addEventListener('wheel', passer, { passive: true, once: true });
  addEventListener('touchstart', passer, { passive: true, once: true });
  addEventListener('keydown', passer, { once: true });
}

// ================================================================ cadrage, zones réservées, qualité
let bordPanneau = 0, bordDossier = 0;
function mesurer() {
  const ref = $('.panneau:not(.panneau-titre)');
  bordPanneau = mobile || !ref ? 0 : Math.min(innerWidth * 0.5, ref.getBoundingClientRect().right + 24);
  bordDossier = mobile ? 0 : $('#dossier-defile').getBoundingClientRect().right;
  etiquettes.mesurer();
}
mesurer();
setInterval(() => {
  const zones = dossierUI.courant
    ? [$('.entete'), $('#dossier-defile'), $('.legende-etape.vu'), ...document.querySelectorAll('.hud')]
    : [$('.entete'), ui.panneauActif(), $('#fil.vu'), ...document.querySelectorAll('.hud'), $('#frise'), $('#frise .actif span'), $('.site-etiquette')];
  etiquettes.fixerZones(zones.filter(Boolean).map((el) => el.getBoundingClientRect()));
  const bloc = dossierUI.courant ? $('#dossier-defile') : gen.fini ? ui.panneauActif() : null, b = bloc?.getBoundingClientRect();
  texte.cible = b && b.width ? 1 : 0;
  if (texte.cible) texte.but = { left: b.left, top: Math.max(b.top, 0), right: b.right, bottom: Math.min(b.bottom, innerHeight) };
}, 300);
addEventListener('resize', () => {
  rendu.setSize(innerWidth, innerHeight); post.compo.setSize(innerWidth, innerHeight);
  post.u.uRes.value.set(innerWidth, innerHeight); mesurer();
});

// Le cadrage automatique : si un point clé de la salle (ou son étiquette) sortirait de la zone libre,
// la caméra recule juste ce qu'il faut, le long de son axe, quelle que soit la taille de l'écran.
const CADRAGE_AUTO = new Set(['rhonda', 'radar', 'eclaireur', 'doublage', 'standardiste', 'sms', 'devis', 'aiguilleur', 'rapport', 'doublons', 'ecran']);
const BORDS_EN_PLUS = {
  ecran: [V(-2.6, 1.6, -0.3), V(2.6, 1.6, -0.3), V(-2.6, -1.6, -0.3), V(2.6, -1.6, -0.3)],
  doublons: [V(-3.6, -1, -3.6), V(3.6, -1, -3.6), V(-3.6, -1, 3.6), V(3.6, -1, 3.6), V(-1.6, -1, 4.6), V(1.6, -1, 4.6)],
};
const POINTS_CADRAGE = Object.fromEntries(PLANS.filter((p) => CADRAGE_AUTO.has(p.forme)).map((p) => {
  const noms = new Map((p.etiquettes ?? []).map((e) => [e.n, e]));
  const points = Object.entries(LIEUX[p.forme]).map(([n, pt]) => {
    const e = noms.get(n);
    return { pt, d: e ? (e.cote === 'droite' ? 160 : e.cote ? 0 : 60) : 0, g: e ? (e.cote === 'gauche' ? 160 : e.cote ? 0 : 60) : 0, h: e && !e.cote ? 40 : 0 };
  });
  (BORDS_EN_PLUS[p.forme] ?? []).forEach((pt) => points.push({ pt, d: 0, g: 0, h: 0 }));
  return [p.id, points];
}));
const pc = new THREE.Vector3();
let recul = 0;
function reculNecessaire(idPlan, F, pcx, pcy, gauche, droite, haut, bas) {
  let besoin = 0;
  for (const { pt, d, g, h } of POINTS_CADRAGE[idPlan] ?? []) {
    pc.copy(pt).applyMatrix4(camera.matrixWorldInverse);
    const z = -pc.z;
    if (z < 0.4) continue;
    const zx = pc.x > 0 ? (pc.x * F) / Math.max(droite - d - pcx, 50) : (-pc.x * F) / Math.max(pcx - gauche - g, 50);
    const zy = pc.y > 0 ? (pc.y * F) / Math.max(pcy - haut - h, 50) : (-pc.y * F) / Math.max(bas - pcy, 50);
    besoin = Math.max(besoin, Math.max(zx, zy) - z);
  }
  return clamp(besoin, 0, 12);
}

const qualite = { niveau: 0, ouverture: 1, flou: reduit ? 0 : 1, rayons: 1, flare: 1, images: 0, cumul: 0 };
function changerRatio(r) { ratio = r; rendu.setPixelRatio(r); post.compo.setPixelRatio(r); u.uRatio.value = r; cometes.u.uRatio.value = r; }
function reguler(dt) {
  if (!gen.fini || document.hidden) return;
  qualite.images++; qualite.cumul += dt;
  if (qualite.images < 90) return;
  const moyenne = qualite.cumul / qualite.images; qualite.images = 0; qualite.cumul = 0;
  if (moyenne < 1 / 38 || qualite.niveau >= 5) return;
  qualite.niveau++;
  if (qualite.niveau === 1) { changerRatio(Math.min(ratio, 1.15)); qualite.flare = 0.6; }
  if (qualite.niveau === 2) { geo.setDrawRange(0, Math.floor(N * 0.75)); qualite.rayons = 0.5; qualite.ouverture = 0.7; }
  if (qualite.niveau === 3) { changerRatio(Math.min(ratio, 0.9)); qualite.flou = 0; decor.simplifier(true); }
  if (qualite.niveau === 4) { geo.setDrawRange(0, Math.floor(N * 0.55)); qualite.ouverture = 0.4; }
  if (qualite.niveau === 5) { changerRatio(0.75); qualite.rayons = 0; } // le lieu reste toujours là : c'est la finesse qui cède, jamais le décor
}

// visibilité d'un groupe de plans (1 pendant la pose, fondu pendant les transitions)
function visibilite({ k, enPose, v }, ids) {
  const a = ids.includes(PLANS[k].id);
  if (enPose) return a ? 1 : 0;
  const b = ids.includes(PLANS[k + 1].id);
  if (a && b) return 1;
  if (a) return 1 - smoothstep(v, 0, 0.4);
  if (b) return smoothstep(v, 0.6, 1);
  return 0;
}

// ================================================================ la boucle
const horloge = new THREE.Clock();
const VP = new THREE.Matrix4(), VPprec = new THREE.Matrix4(), dir = new THREE.Vector3(), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
const posPrec = new THREE.Vector3();
let sPrec = 0, vitesse = 0, salle = -1, accord = -1, prochainFlux = 0;

function boucle() {
  requestAnimationFrame(boucle);
  const dt = Math.min(horloge.getDelta(), 0.05), t = horloge.elapsedTime;
  reguler(dt);
  const s = gen.fini ? lenis.scroll / innerHeight : 0;
  if (dossier.k >= 0) sPrec = s; // le saut de défilement à l'ouverture d'un dossier ne compte pas comme une vitesse
  vitesse += ((s - sPrec) / Math.max(dt, 1e-3) - vitesse) * 0.12; sPrec = s;
  const vit = Math.abs(vitesse), seg = segment(s);

  // ---- le plan : celui du défilement, ou celui du dossier ouvert (avec un envol entre les deux)
  let cad = cadrage(seg);
  const wD = easeInOut(dossier.mix);
  if (dossier.k >= 0) cad = melanger(dossier.depart ?? cad, cadrageDossier(dossier.k, t), dossier.mix, dossier.depart ? 0.9 : 0.25);
  dernierCad = cad;

  // ---- caméra : le plan, la respiration de l'opérateur, la parallaxe de la souris
  const souffle = reduit ? 0 : 1;
  parallaxe.lerp(souris.x > 5 ? zero : souris, 0.04);
  camera.position.copy(cad.p);
  camera.position.x += (Math.sin(t * 0.21) * 0.12 + parallaxe.x * 0.3) * souffle;
  camera.position.y += (Math.cos(t * 0.17) * 0.09 + parallaxe.y * 0.2) * souffle;
  camera.up.set(0, 1, 0);
  camera.lookAt(cad.c);
  camera.rotateZ(cad.roulis - vitesse * 0.02 * souffle);
  const W = innerWidth, H = innerHeight, aspect = W / H;
  const elargir = Math.max(1, (mobile ? 1.1 : 1.7) / aspect);
  const demi = Math.min(THREE.MathUtils.degToRad(50), Math.atan(Math.tan(THREE.MathUtils.degToRad((cad.fov + Math.min(vit * 2.5, 6)) / 2)) * elargir));
  camera.fov = THREE.MathUtils.radToDeg(2 * demi);
  camera.aspect = aspect;
  const bord = lerp(bordPanneau, bordDossier, wD);
  const decalX = cad.decal * gen.decal * bord / 2, decalY = mobile ? H * (0.17 + 0.11 * wD) * gen.decal : 0;
  camera.setViewOffset(W, H, -decalX, decalY, W, H);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  camera.getWorldDirection(dir);

  // ---- la salle formée (celle du dossier ouvert, sinon celle du défilement)
  let kSalle = seg.k, visSalle = 1;
  if (!seg.enPose) { if (seg.v < 0.5) visSalle = 1 - smoothstep(seg.v, 0, 0.18); else { kSalle = seg.k + 1; visSalle = smoothstep(seg.v, 0.86, 1); } }
  if (dossier.k >= 0) { kSalle = dossier.k; visSalle = smoothstep(dossier.morph, 0.82, 1); }
  if (!gen.fini) visSalle = 0;
  const plan = PLANS[kSalle], lieu = LIEUX[plan.forme];

  // ---- cadrage automatique : recul le long de l'axe de la caméra, lissé
  const F = H / 2 / Math.tan(demi), pcx = W / 2 + decalX, pcy = H / 2 - decalY;
  const besoin = gen.fini && CADRAGE_AUTO.has(plan.forme)
    ? reculNecessaire(plan.id, F, pcx, pcy, bord > 0 ? bord + 28 : 20, W - (mobile ? 18 : 78), mobile ? 70 : 92, mobile ? H * (dossier.k >= 0 ? 0.36 : 0.5) : H - 72)
    : 0;
  recul += (besoin - recul) * (1 - Math.exp(-dt * 2.4));
  if (recul > 0.002) { camera.position.addScaledVector(dir, -recul); camera.updateMatrixWorld(); }
  const foyer = cad.foyer + recul;
  const echelle = clamp(H / (2 * Math.tan(demi)) / 875, 0.8, 1.8);

  // ---- particules : quelle salle, quelle métamorphose
  if (!gen.fini) { u.uFa.value = index.logo; u.uFb.value = index.sphere; u.uF.value = gen.morph; }
  else if (dossier.k >= 0) { u.uFa.value = dossier.depuis; u.uFb.value = dossier.cible; u.uF.value = dossier.morph; }
  else if (seg.enPose) { u.uFa.value = u.uFb.value = index[PLANS[seg.k].forme]; u.uF.value = 0; }
  else { u.uFa.value = index[PLANS[seg.k].forme]; u.uFb.value = index[PLANS[seg.k + 1].forme]; u.uF.value = clamp((seg.v - 0.05) / 0.9, 0, 1); }
  u.uIntro.value = gen.intro; u.uTemps.value = t; u.uEchelle.value = echelle; cometes.u.uEchelle.value = echelle;
  u.uOuverture.value = cad.ouv * qualite.ouverture; u.uFoyer.value = foyer;

  // ---- le lieu : il s'ouvre au même rythme que la métamorphose, et se referme si l'on remonte
  let de = PLACES[seg.k], vers = de, ouverture = 1;
  if (dossier.k >= 0) { vers = PLACES[dossier.k]; de = dossier.morph < 1 ? dossier.place ?? vers : vers; ouverture = dossier.morph * 0.62; }
  else if (!seg.enPose) { vers = PLACES[seg.k + 1]; ouverture = PLANS[seg.k + 1].entree === 'coupe' ? Number(seg.v >= 0.5) : clamp((seg.v - 0.18) / 0.62, 0, 1) * 0.62; }
  if (!gen.fini) de = vers = PLACES[0];
  placeVue = ouverture > 0.3 ? vers : de;
  accompagner(seg, dt, t);
  decor.suivre(de, vers, ouverture);
  decor.lumiere(JOUR * (gen.fini ? 1 : gen.intro));
  if (placeVoisine !== kSalle) { placeVoisine = kSalle; decor.prevoir([PLANS[kSalle + 1]?.forme, PLANS[kSalle - 1]?.forme], 700); }
  texte.dose += (texte.cible * (dossier.k >= 0 ? wD : seg.enPose ? 1 : 0) - texte.dose) * (1 - Math.exp(-dt * 5));
  if (texte.but) { const f = texte.dose < 0.05 || !texte.rect ? 1 : 1 - Math.exp(-dt * 7); texte.rect ??= { ...texte.but }; for (const c in texte.rect) texte.rect[c] = lerp(texte.rect[c], texte.but[c], f); }
  decor.fiche(texte.rect, W, H, texte.dose);
  decor.maj(dt, t, camera, null, rendu);

  // ---- étiquettes, fil en direct, comètes
  if (kSalle !== salle) { salle = kSalle; cometes.vider(); }
  etiquettes.montrer(plan.id, lieu, plan.etiquettes, plan.obstacles);
  etiquettes.placer(camera, visSalle);
  const posePaisible = gen.fini && (seg.enPose || dossier.k >= 0);
  if (posePaisible && plan.fil && !ui.ouvert() && dossier.k < 0) ui.filActiver(plan, t); else if (!seg.enPose || !plan.fil || dossier.k >= 0) ui.filArreter();
  ui.filMaj(t, ([de, vers]) => {
    const a = lieu[de], b = lieu[vers];
    if (a && b && a !== b) { cometes.lancer(a, b, { type: 'evenement', duree: 1.5, taille: 8, lum: 1.6, maintenant: t }); setTimeout(() => { son.impact(); decor.frapper(b, 0x8db8ff); }, 1500); }
    else if (b) cometes.onde(b, t);
    son.signal(1 + Math.random() * 0.25);
  });
  if (posePaisible && visSalle > 0.5 && plan.flux && t > prochainFlux) {
    const f = plan.flux[Math.floor(Math.random() * plan.flux.length)];
    const [de, vers, ctrl] = Array.isArray(f) ? [f[0], f[1], null] : [f.de, f.vers, f.ctrl];
    if (lieu[de] && lieu[vers]) cometes.lancer(lieu[de], lieu[vers], { ctrl, duree: 1.6 + Math.random() * 0.8, taille: 5, lum: 1, maintenant: t });
    prochainFlux = t + 0.45 + Math.random() * 0.7;
  }
  cometes.u.uOpacite.value = visSalle;
  cometes.maj(t, camera);

  // ---- souris : survol des hologrammes et des films, particules écartées
  if (!mobile && !ui.ouvert()) {
    rayon.setFromCamera(souris, camera);
    const cibles = medias.cibles(), touche = souris.x < 5 && cibles.length ? rayon.intersectObjects(cibles, false)[0] : null;
    survole = touche ? touche.object : null;
    planSouris.setFromNormalAndCoplanarPoint(tmp.copy(dir).negate(), tmp2.copy(camera.position).addScaledVector(dir, foyer));
    if (souris.x > 5 || !rayon.ray.intersectPlane(planSouris, u.uSouris.value)) u.uSouris.value.set(99, 99, 99);
  } else survole = null;
  document.body.classList.toggle('survol-3d', Boolean(survole));
  const segVis = dossier.k >= 0 ? { k: dossier.k, enPose: true, v: 0 } : seg;
  const vis = { atelier: visibilite(segVis, ['atelier']), sites: visibilite(segVis, ['sites']), films: visibilite(segVis, ['films', 'films-2']) };
  if (dossier.k >= 0) { const m = smoothstep(dossier.morph, 0.7, 1); vis.atelier *= m; vis.sites *= m; vis.films *= m; }
  if (!gen.fini) vis.atelier = vis.sites = vis.films = 0;
  medias.maj(t, camera, vis, survole);
  $('#site-etiquette').style.opacity = dossier.k >= 0 ? 0 : vis.sites;

  // ---- interface
  ui.majPanneaux(gen.fini ? seg : { k: 0, enPose: true, u: 0, v: 0 });
  const kAff = dossier.k >= 0 ? dossier.k : seg.enPose || seg.v < 0.5 ? seg.k : seg.k + 1;
  ui.majHabillage(kAff, s / TOTAL, t);
  ui.majCurseur(survole);
  document.documentElement.style.setProperty('--generique', gen.decal.toFixed(3));
  document.documentElement.style.setProperty('--bandes', Math.max(gen.bandes, Math.min(1, vit * 0.9) * 0.5, Math.sin(Math.PI * dossier.mix) * 0.35 * (dossier.depart ? 1 : 0)).toFixed(3));
  if (kAff !== accord) {
    // une montée sonore à chaque changement de salle, plus ample quand on change d'acte
    const acte = (k) => PLANS[k]?.carton?.match(/^ACTE? ([IVX]+)/)?.[1] ?? null;
    if (accord >= 0 && gen.fini) son.transition(Boolean(acte(kAff)) && acte(kAff) !== acte(accord));
    accord = kAff; son.accord(ACCORDS[kAff]);
  }
  son.vitesse(vit * 0.8 + Math.sin(Math.PI * dossier.mix) * 0.5);

  // ---- post-production : flou de bougé, rayons, reflets
  VP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  tmp.copy(camera.position).addScaledVector(dir, foyer * 1.6);
  tmp2.copy(tmp).applyMatrix4(VPprec); tmp.applyMatrix4(VP);
  const deplacement = Math.max(Math.hypot(tmp.x - tmp2.x, tmp.y - tmp2.y) / 2, camera.position.distanceTo(posPrec) / (foyer * 3.2));
  post.u.uBouge.value = deplacement > 0.08 ? 0 : smoothstep(deplacement, 0.0015, 0.006) * 0.75 * qualite.flou;
  post.u.uInvVP.value.copy(VP).invert(); post.u.uPrevVP.value.copy(VPprec); post.u.uCamPos.value.copy(camera.position); post.u.uFoyer.value = foyer;
  VPprec.copy(VP); posPrec.copy(camera.position);
  let rayons = 0;
  if (plan.lumiere && visSalle > 0) {
    const [f, point, force] = plan.lumiere;
    tmp.copy(LIEUX[f][point]).project(camera);
    if (tmp.z < 1) { post.u.uLumiere.value.set((tmp.x + 1) / 2, (tmp.y + 1) / 2); rayons = force * visSalle; }
  }
  if (!gen.fini) { tmp.set(0, 0, 0).project(camera); post.u.uLumiere.value.set((tmp.x + 1) / 2, (tmp.y + 1) / 2); rayons = Math.max(rayons, gen.rayons); }
  post.u.uRayons.value = rayons * qualite.rayons;
  post.u.uTemps.value = t;
  post.u.uAberr.value = 0.003 + Math.min(vit * 0.008, 0.014); // à peine : sur l'architecture, davantage ferait des franges arc-en-ciel
  post.u.uFlare.value = (0.45 + Math.min(vit * 0.4, 0.8)) * qualite.flare;
  post.u.uNoir.value = gen.fini ? cad.noir : 0;
  post.lueur.strength = 0.55 + Math.min(vit * 0.25, 0.4);
  post.compo.render();
}
requestAnimationFrame(boucle);
