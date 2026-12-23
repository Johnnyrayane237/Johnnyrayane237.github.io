// HORIZON — le film : seize salles de particules, une caméra de cinéma pilotée par le défilement,
// les vrais travaux mis en scène dedans (équipes d'agents, automatisations, workflows n8n, sites, films),
// et pour chaque projet un dossier complet qui s'ouvre par-dessus sa salle.
import * as THREE from 'three';
import Lenis from 'lenis';
import { reserverFormes, LIEUX, V } from './js/formes.js';
import { PLANS, WORKFLOWS, SITES, FILMS } from './js/contenu.js';
import { creerNuage } from './js/particules.js';
import { DUREES, DEBUTS, TOTAL, segment, cadrage, cadrageDossier } from './js/camera.js';
import { creerPost, rayons as rayons3 } from './js/post.js';
import { creerCometes } from './js/cometes.js';
import { creerEtiquettes } from './js/etiquettes.js';
import { creerMedias } from './js/medias.js';
import { creerInterface } from './js/interface.js';
import { creerDossier } from './js/dossier.js';
import { creerSon } from './js/son.js';
import { creerDecor } from './js/decor.js';
import { creerAstre, choisirTravaux, PENTE } from './js/astre.js';
import { maille } from './js/orfevrerie.js';
import { creerHotesse } from './js/hotesse.js';
import { creerAccueil } from './js/accueil.js';
import { LOCALE, tr } from './js/langue.js';

const gsap = window.gsap;
const $ = (s) => document.querySelector(s);
const { clamp, smoothstep, lerp } = THREE.MathUtils;
const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = innerWidth < 820 || matchMedia('(pointer: coarse)').matches;
const ACCORDS = { ouverture: 55, encaisse: 49, radar: 58.27, eclaireur: 51.91, guichet: 65.41, doublage: 55, standardiste: 46.25, sms: 61.74, devis: 55, aiguilleur: 49, rapport: 51.91, doublons: 58.27, atelier: 43.65, sites: 55, films: 49, 'films-2': 49, epilogue: 41.2 }; // la note grave de chaque salle, par son nom : ajouter une salle ne décale plus les autres

// ================================================================ sans 3D, la version lecture prend le relais
// (vieux PC sans WebGL, 3D désactivée par l'entreprise…) : on ne laisse jamais un visiteur devant un écran figé
// (filmEnPanne est dans index.html : elle doit marcher même si ce fichier n'arrive pas ou plante en route)
function versionLecture() { window.filmEnPanne(); return new Promise(() => {}); }
const essai = document.createElement('canvas');
if (!(essai.getContext('webgl2') || essai.getContext('webgl'))) await versionLecture('webgl');

// ================================================================ construction des salles, derrière le rideau
const LIGNES = mobile ? 52 : 64;
fetch(`/media/decors/observatoire${mobile ? '-petit' : ''}.webp`).catch(() => {}); // le premier lieu arrive pendant ce temps
// l'attente : le nom est déjà à l'écran (copie du panneau d'ouverture), seule la petite barre avance
const compte = $('#compte'), barreAttente = $('.attente-barre i'), sousAttente = $('.rideau-sous');
const avancer = (p) => {
  if (compte) compte.textContent = String(Math.round(p * 100)).padStart(3, '0');
  if (barreAttente) barreAttente.style.transform = `scaleX(${p.toFixed(3)})`;
};
if (sousAttente) sousAttente.textContent = `${PLANS.length} ${tr('plans', 'shots')} · ${(LIGNES * 1024).toLocaleString(LOCALE)} ${tr('particules', 'particles')}`;
const formes = reserverFormes(LIGNES), { tex, N, index } = formes; // la place des particules ; les deux premières formes se calculent plus bas, les autres pendant le film

// ================================================================ moteur
let rendu;
try { rendu = new THREE.WebGLRenderer({ canvas: $('#scene'), antialias: false, powerPreference: 'high-performance' }); } catch { await versionLecture('webgl'); }
// si la carte graphique lâche en cours de route, on le dit et on propose de relancer ou de lire sans 3D
rendu.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); $('#alerte-3d').hidden = false; });
rendu.debug.checkShaderErrors = Boolean(window.verifier); // le détail des erreurs ne sert qu'aux contrôles : le demander fige l'image à chaque nouvel effet
rendu.capabilities.getMaxAnisotropy(); // question posée tout de suite, derrière le rideau : posée plus tard, la page s'arrêterait un cinquième de seconde pour attendre la réponse
let ratio = Math.min(devicePixelRatio, mobile ? 1.3 : 1.5);
rendu.setPixelRatio(ratio);
rendu.setSize(innerWidth, innerHeight);
rendu.setClearColor(0x03060f, 1);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x03060f); // la nuit : posée ici et non au moteur, qui la laisserait virer au gris
const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.05, 220);

const { nuage, u, geo } = creerNuage({ tex, N, lignes: LIGNES, ratio });
u.uCalme.value = reduit ? 0.3 : 1;
u.uSphere.value = index.sphere; u.uDisque.value.setFromMatrix4(new THREE.Matrix4().makeRotationZ(0.13).multiply(new THREE.Matrix4().makeRotationFromEuler(PENTE)));
scene.add(nuage);
const cometes = creerCometes();
cometes.u.uRatio.value = ratio;
scene.add(cometes.points);
const post = creerPost(rendu, scene, camera);
const son = creerSon();
const etiquettes = creerEtiquettes($('#etiquettes-salles'), { seulementFortes: mobile });

// ================================================================ les lieux : chaque salle de particules est dans une pièce de l'observatoire
// son cœur se place derrière la scène, vu du milieu du plan
const decor = creerDecor(scene, { petit: mobile, calme: reduit, reflets: !mobile });
decor.refleter(false); // seul l'instrument de l'ouverture reflète le lieu
const JOUR = 0.86; // les lieux se voient vraiment ; sous le texte, ils s'effacent tout seuls (decor.fiche)
const PLACES = [], FIN = PLANS.length - 1;
// sur un téléphone, ces deux salles remontent un peu : leur bas passerait derrière le titre
const ATELIER = PLANS.findIndex((p) => p.id === 'atelier'); let envois = 0; // ses images partent d'avance, une par une
const HAUSSE_TEL = { guichet: 0.035, doublons: 0.085 };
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
// la hauteur de la page d'abord : le défilement la mesure en naissant, et une arrivée directe sur la dernière scène s'arrêterait trop haut
$('#piste').style.height = `${(TOTAL + 1) * 100}vh`;
const lenis = new Lenis({ duration: 1.4, easing: (t) => 1 - Math.pow(1 - t, 4), smoothWheel: !reduit, touchMultiplier: 1.4 });
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// où l'on arrive quand on demande un plan : juste après son début ; pour le dernier, tout au bout, là où l'instrument est levé et la place libre visible
const arrivee = (k) => (k === PLANS.length - 1 ? TOTAL : DEBUTS[k] + 0.04) * innerHeight;
function allerA(id) {
  const k = PLANS.findIndex((p) => p.id === id);
  if (k < 0) return;
  arreterFilm();
  if (dossierUI.courant) dossierUI.fermer({ historique: false });
  const cible = arrivee(k), duree = clamp(1.2 + Math.abs(cible - lenis.scroll) / innerHeight * 0.32, 1.4, 5);
  decor.viser([k, k + (cible > lenis.scroll ? -1 : 1)].map((i) => PLANS[i]?.forme), duree * 1000);
  if (k >= ATELIER - 1 && k < FIN) medias.projeter();
  lenis.scrollTo(cible, { duration: duree, easing: easeInOut });
}

// le mode film : la caméra parcourt les dix-sept plans toute seule (environ 3 minutes)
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
const reprendreLaMain = () => { arreterFilm(); decor.viser(); }; // le visiteur défile lui-même : ni film, ni trajet du menu
addEventListener('wheel', reprendreLaMain, { passive: true });
addEventListener('touchstart', reprendreLaMain, { passive: true });
addEventListener('keydown', (e) => { if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' ', 'Home', 'End'].includes(e.key)) reprendreLaMain(); });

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

// l'instrument de l'ouverture, et les vrais travaux qui tournent autour
// son tout premier dessin arrête l'image un instant : il attend un moment où rien ne bouge. Derrière le rideau, sur le carton du générique (voir « seTaire »), ou plus tard, quand le visiteur ne défile pas
const rythme = { muet: true, libre: false, geste: 0 }; addEventListener('scroll', () => { rythme.geste = performance.now(); }, { passive: true });
const silence = () => new Promise((ok) => {
  const limite = performance.now() + 12000;
  const voir = () => { const h = performance.now(); if (rythme.muet || h > limite || (rythme.libre && h - rythme.geste > 320)) ok(); else setTimeout(voir, 40); }; voir();
});
const astre = creerAstre({ scene, rendu, camera, travaux: choisirTravaux({ WORKFLOWS, SITES, FILMS }, mobile), vague: post.vague, repeter: post.repeter, optique: post.OPTIQUE.instrument, feuVert: () => Promise.all([premiere, lieuPret]), silence, mobile, calme: reduit });
// la main du visiteur : survoler un métier le fait venir, glisser lance le rail, toucher le cœur le réveille
const METIERS = { encaisse: 'workflow', sites: 'site', films: 'film' };
let vedette = null, prise = null, glisse = 0;
const viser = (e) => { const b = e.target.closest?.('.trois [data-aller]'); vedette = b ? METIERS[b.dataset.aller] ?? null : null; };
addEventListener('pointerover', viser); addEventListener('focusin', viser);
$('#scene').addEventListener('pointerdown', (e) => { glisse = 0; if (astre.visible) prise = { x: e.clientX, t: performance.now() }; });
addEventListener('pointermove', (e) => {
  if (!prise) return;
  const dx = (e.clientX - prise.x) / innerWidth, h = performance.now(); glisse += Math.abs(dx); astre.lancer(dx, (h - prise.t) / 1000); prise = { x: e.clientX, t: h };
  document.body.classList.toggle('tient', glisse > 0.004);
}, { passive: true });
for (const fin of ['pointerup', 'pointercancel', 'blur']) addEventListener(fin, () => { prise = null; astre.lacher(); document.body.classList.remove('tient'); });

// la dernière scène : Rhonda reçoit le visiteur. En 3D sur la terrasse quand l'écran a la place, et toujours dans le dialogue du panneau
const hotesse = creerHotesse(scene, camera, rendu, { calme: reduit });
const FINALE = cadrage({ k: PLANS.length - 1, enPose: true, u: 1, v: 0 }); // le tout dernier cadrage : c'est de là qu'elle est placée
let confier = 0; // la demande part de sa baguette vers l'instrument ; si une autre application s'ouvre, le geste attend le retour du visiteur
const accueil = creerAccueil({ jouer: (quoi, duree) => { hotesse.jouer(quoi, duree); if (quoi === 'envoyer') confier = 2; }, ecrire: astre.ecrire, signal: son.signal });
post.u.uPied.value = hotesse.pied;

// le menu du site s'ouvre par-dessus le film : la caméra attend
addEventListener('horizon:menu', (e) => { if (e.detail) { arreterFilm(); lenis.stop(); } else if (!dossierUI.courant && !ui.ouvert()) lenis.start(); });

// ================================================================ souris : survol, clic, et les particules qui s'écartent
const souris = new THREE.Vector2(9, 9), parallaxe = new THREE.Vector2(), zero = new THREE.Vector2(), zero3 = new THREE.Vector3();
const rayon = new THREE.Raycaster(), planSouris = new THREE.Plane();
let survole = null;
addEventListener('pointermove', (e) => souris.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1));
document.documentElement.addEventListener('pointerleave', () => souris.set(9, 9));
$('#scene').addEventListener('click', (e) => {
  if (glisse > 0.006) return; // c'était un geste pour lancer le rail, pas un clic
  const ici = new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
  if (mobile) { rayon.setFromCamera(ici, camera); survole = rayon.intersectObjects(astre.cibles(), false)[0]?.object ?? null; }
  if (!survole) { if (astre.toucheCoeur(ici)) { astre.frapper(); son.impact(); decor.frapper(zero3, 0x8db8ff); } return; }
  if (survole.userData.type === 'libre') accueil.ouvrir(); // la place libre : on la prend
  else if (survole.userData.type === 'workflow') ui.ouvrirWorkflow(survole.userData);
  else if (survole.userData.type === 'site') allerA('sites');
  else ui.ouvrirFilm(survole.userData.film);
});

// une adresse #plan/… (le retour depuis la salle 3D) saute le générique et pose la caméra sur ce plan
const planDemande = location.hash.startsWith('#plan/') ? PLANS.findIndex((p) => p.id === location.hash.slice(6)) : -1;
if (location.hash.startsWith('#plan/')) history.replaceState(null, '', location.pathname + location.search);
if (planDemande >= 0) lenis.scrollTo(arrivee(planDemande), { immediate: true, force: true });
const enRoute = planDemande >= 0 || scrollY > innerHeight * 0.5 || Boolean(dossierUI.idDemande()); // on n'arrive pas par le début

// Le rideau se lève dès que la première image est prête : la poussière et l'optique. Le reste se fabrique pendant le générique, vague après vague (voir la fin du fichier)
avancer(0.25);
const premiere = post.vague(enRoute ? scene.children.filter((o) => o !== decor.toile) : [nuage, cometes.points], post.OPTIQUE.image, { pas: 25, delai: 5000 }), lieuPret = post.vague([decor.toile]); decor.attendre(lieuPret);
if (!mobile || enRoute) astre.charger(); // sur téléphone, il attend la fin du générique : le nom d'abord
const iciK = segment(scrollY / innerHeight).k, salles = [PLANS[iciK].forme, PLANS[Math.min(iciK + 1, FIN)].forme];
await formes.construire(enRoute ? salles : ['logo', 'sphere'], rendu, (p) => avancer(0.25 + p * 0.4)); formes.ensuite(index[salles[1]]);
await premiere;
avancer(0.9);

// ================================================================ le générique : la poussière forme le logo VX, puis la sphère
const gen = { intro: 0, morph: 0, decal: 0, bandes: 1, rayons: 0.55, fini: false };
const POSEE = { intro: 1, morph: 1, decal: 1, rayons: 0, bandes: 0, fini: true };
let finir = null; const generiqueFini = new Promise((ok) => { finir = ok; });
function finGenerique() {
  if (!finir) return; // une seule fois, même si le visiteur passe le générique pendant le carton
  Object.assign(gen, POSEE); Object.assign(rythme, { muet: false, libre: true }); finir(); finir = null;
  poser('--generique', 1); // sans attendre l'image suivante : pas un instant sans le nom
  document.documentElement.classList.add('generique-fini'); // la copie du panneau d'ouverture a passé le relais
  medias.charger(); // les écrans des projets (captures, sites, films) se téléchargent maintenant, pendant qu'on lit le nom
  const id = dossierUI.idDemande(); // une adresse #dossier/… ouvre directement le dossier
  if (id) dossierUI.ouvrir(id, { historique: 'aucun' });
}
// le générique ne se joue qu'une fois par visite, et le nom est à l'écran en moins de trois secondes
let dejaVu = false, lever; // lever : ce que fait le rideau, une fois la première image répétée (à la fin du fichier)
try { dejaVu = sessionStorage.getItem('horizon-generique') === 'vu'; sessionStorage.setItem('horizon-generique', 'vu'); } catch { /* navigation privée stricte */ }
if (enRoute || reduit || dejaVu) { Object.assign(gen, POSEE); lever = () => { $('#rideau').classList.add('fini'); finGenerique(); }; } // la copie du nom reste à l'écran jusqu'au dernier moment
else {
  const tl = gsap.timeline({ onComplete: finGenerique, paused: true }); let saute = false; lever = () => { rythme.muet = false; tl.play(); };
  // le silence : le carton est affiché, la poussière a fini de se poser. L'instrument joue là son tout premier dessin, hors de vue, et le film reprend aussitôt après
  const seTaire = () => {
    if (saute || mobile || !astre.etat.recu) return; // pas encore téléchargé : le film n'attend pas
    rythme.muet = true; tl.pause();
    Promise.race([astre.charger(), new Promise((ok) => setTimeout(ok, 1300))]).then(() => { rythme.muet = false; if (!saute) tl.play(); });
  };
  tl.add(() => $('#rideau').classList.add('fini'), 0.05)
    .to(gen, { intro: 1, duration: 2.1, ease: 'expo.out' }, 0.1)
    .fromTo('#generique p', { opacity: 0.01, letterSpacing: '0.6em' }, { opacity: 1, letterSpacing: '0.32em', duration: 1.0, stagger: 0.3, ease: 'power2.out' }, 0.35)
    .add(seTaire, 1.75)
    .to('#generique', { opacity: 0, duration: 0.6 }, 1.9)
    .to(gen, { morph: 1, duration: 2.2, ease: 'power2.inOut' }, 2.0)
    .to(gen, { decal: 1, duration: 1.7, ease: 'power3.out' }, 1.9)
    .to(gen, { bandes: 0, duration: 1.6, ease: 'power3.inOut' }, 2.0)
    .to(gen, { rayons: 0, duration: 1.8 }, 2.0);
  const passer = () => { if (gen.fini) return; saute = true; tl.progress(1); };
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
    : [$('.entete'), ui.panneauActif(), $('#fil.vu'), ...document.querySelectorAll('.hud'), $('#frise'), $('#frise .actif span'), $('.site-etiquette'), $('#carton.vu')]; // le titre du plan garde sa place : aucune étiquette ne passe dessus
  // le fil en direct grandit ligne après ligne : sa place est réservée d'avance, pour qu'aucune étiquette ne se retrouve dessous
  etiquettes.fixerZones(zones.filter(Boolean).map((el) => { const b = el.getBoundingClientRect(), manque = el.id === 'fil' ? 3 - $('#fil-liste').children.length : 0; return manque > 0 ? { left: b.left, right: b.right, bottom: b.bottom, top: b.top - manque * 42 } : b; }));
  const bloc = dossierUI.courant ? $('#dossier-defile') : gen.fini ? ui.panneauActif() : null, b = bloc?.getBoundingClientRect();
  texte.cible = b && b.width ? 1 : 0;
  if (texte.cible) texte.but = { left: b.left, top: Math.max(b.top, 0), right: b.right, bottom: Math.min(b.bottom, innerHeight) };
}, 300);
addEventListener('resize', () => {
  rendu.setSize(innerWidth, innerHeight); post.compo.setSize(innerWidth, innerHeight);
  net.R = grandeur(); net.r = Math.min(net.r, net.R); definir(net.actif); mesurer();
});

// Le cadrage automatique : si un point clé de la salle (ou son étiquette) sortirait de la zone libre,
// la caméra recule juste ce qu'il faut, le long de son axe, quelle que soit la taille de l'écran.
const CADRAGE_AUTO = new Set(['rhonda', 'radar', 'eclaireur', 'guichet', 'doublage', 'standardiste', 'sms', 'devis', 'aiguilleur', 'rapport', 'doublons', 'ecran']);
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

// Les paliers de qualité : ce que la machine ne suit pas s'enlève dans l'ordre où l'œil le remarque le moins
// (la finesse du halo, puis celle du fond, puis les effets d'optique), et la netteté en tout dernier
const PALIERS = [
  { ratio: 1.5, points: 1, ouverture: 1, rayons: 1, flare: 1, fond: 0, flou: 1, simple: false },
  { ratio: 1.15, points: 1, ouverture: 1, rayons: 1, flare: 0.6, fond: 0, flou: 1, simple: false },
  { ratio: 1, points: 0.75, ouverture: 0.7, rayons: 0.5, flare: 0.6, fond: 0.7, flou: 1, simple: false },
  { ratio: 0.9, points: 0.75, ouverture: 0.7, rayons: 0.5, flare: 0.6, fond: 0.7, flou: 0, simple: true },
  { ratio: 0.9, points: 0.55, ouverture: 0.4, rayons: 0, flare: 0.4, fond: 0.6, flou: 0, simple: true },
  { ratio: 0.75, points: 0.55, ouverture: 0.4, rayons: 0, flare: 0, fond: 0.6, flou: 0, simple: true }, // le lieu reste toujours là : c'est la finesse qui cède, jamais le décor
];
const qualite = { ...PALIERS[0], flou: reduit ? 0 : 1, niveau: 0, temps: [], calme: 0, remontees: 0 }, RATIO0 = ratio;
const mediane = (t) => { const m = t.sort((x, y) => x - y)[t.length >> 1]; t.length = 0; return m; };
function changerRatio(r) { ratio = r; rendu.setPixelRatio(r); post.compo.setPixelRatio(r); u.uRatio.value = r; cometes.u.uRatio.value = r; post.u.uRes.value.set(innerWidth * r, innerHeight * r); }
function palier(n) {
  const p = PALIERS[n], r = Math.min(RATIO0, p.ratio); Object.assign(qualite, p, { flou: reduit ? 0 : p.flou, niveau: n, calme: 0 }); qualite.temps.length = 0;
  geo.setDrawRange(0, Math.floor(N * p.points)); decor.simplifier(p.simple); if (net.actif) ratio = r; else if (r !== ratio) changerRatio(r);
}
// Quand un objet plein est à l'écran : la scène se dessine en petit (r), la grande image (R) se reconstruit au fil du temps.
// On règle la finesse du dessin sur ce que la machine sait faire, sans jamais toucher à la taille de l'image.
const grandeur = () => clamp(Math.min(devicePixelRatio, Math.sqrt(3.7e6 / (innerWidth * innerHeight))), 0.9, 1.5);
const net = { R: grandeur(), r: 1, actif: false, temps: [], baisse: false, calme: 0, retours: 0 };
net.r = Math.min(net.R, mobile ? 0.85 : 1);
function definir(actif) {
  if (!actif && net.actif && net.baisse) { net.actif = false; palier(Math.max(qualite.niveau, net.r < 0.8 ? 3 : 2)); } // l'ouverture a pris la mesure de la machine : le film part tout de suite au bon niveau
  const R = actif ? net.R : ratio, r = actif ? net.r : ratio; net.actif = actif; net.temps.length = qualite.temps.length = 0;
  rendu.setPixelRatio(R); post.compo.setPixelRatio(r); u.uRatio.value = cometes.u.uRatio.value = r; post.u.uRes.value.set(innerWidth * R, innerHeight * R); maille.uMaille.value.set(r / R, Math.log2(r / R));
}
function reglerFinesse(dt) {
  net.temps.push(dt); if (net.temps.length < 45) return;
  const m = mediane(net.temps);
  // en dessous de trois quarts, on perdrait plus en gravure qu'on ne gagnerait en fluidité : réservé aux machines vraiment lentes
  // (les premières secondes ne comptent pas pour cela : les écrans et le lieu sont encore en train d'arriver)
  const pose = astre.etat.age > 9, plancher = pose && m > 1 / 28 ? 0.6 : 0.75;
  if (m > 1 / 44 && net.r > plancher + 0.01) { net.r = Math.max(plancher, net.r * (m > 1 / 30 ? 0.8 : 0.9)); net.baisse = true; definir(true); }
  else if (pose && m > 1 / 28 && net.R > 1) { net.R = Math.max(1, net.R * 0.86); definir(true); }
  // un ralentissement passager (Rhonda qui arrive, un film qui se charge) ne condamne pas la finesse de la suite
  else if (net.r < 0.74 && m < 1 / 31 && net.retours < 2) { if (++net.calme >= 2) { net.calme = 0; net.retours++; net.r = 0.75; definir(true); } }
  else if (m < 1 / 57 && net.r < net.R && !net.baisse) { net.r = Math.min(net.R, net.r * 1.25); definir(true); }
}
function reguler(dt) {
  if (!gen.fini || document.hidden) return;
  if (net.actif) return reglerFinesse(dt);
  qualite.temps.push(dt); if (qualite.temps.length < 60) return;
  const m = mediane(qualite.temps);
  if (m > 1 / 36) { if (qualite.niveau < PALIERS.length - 1) palier(qualite.niveau + 1); }
  else if (m < 1 / 50 && ++qualite.calme >= 3 && qualite.niveau > 2 && qualite.remontees < 3) { qualite.remontees++; palier(qualite.niveau - 1); } // un ralentissement passager ne condamne pas la suite du film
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
// une variable de style touche toute la page : on ne l'écrit que si elle a vraiment bougé
const bandes = document.querySelectorAll('.bande'), bander = (x) => { const v = `scaleY(${x.toFixed(x < 0.004 ? 0 : 3)})`; if (pose.bandes !== v) { pose.bandes = v; bandes.forEach((b) => { b.style.transform = v; }); } };
const pose = {}, porteurs = document.querySelectorAll('.entete, .hud, .viseur, .frise, .panneaux, .calque, .panneau-attente .actions'), poser = (nom, x) => { const v = x.toFixed(x < 0.004 ? 0 : 2); if (pose[nom] !== v) { pose[nom] = v; porteurs.forEach((el) => el.style.setProperty(nom, v)); } };
const horloge = new THREE.Clock();
const VP = new THREE.Matrix4(), VPprec = new THREE.Matrix4(), dir = new THREE.Vector3(), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
const posPrec = new THREE.Vector3(), rond = new THREE.Vector3(), repereLoin = new THREE.Matrix4();
let cadreTel = 0.17, sPrec = 0, vitesse = 0, salle = -1, accord = -1, prochainFlux = 0;

function boucle() {
  requestAnimationFrame(boucle);
  const dt = Math.min(horloge.getDelta(), 0.05), t = horloge.elapsedTime;
  reguler(dt);
  const s = gen.fini ? lenis.scroll / innerHeight : 0;
  if (dossier.k >= 0 || Math.abs(s - sPrec) > 1.2) sPrec = s; // ni l'ouverture d'un dossier ni l'arrivée directe sur un plan ne comptent comme une vitesse : la caméra se coucherait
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
  // sur un téléphone, l'instrument prend la largeur de l'écran et se place au milieu de l'espace que le texte lui laisse
  const seul = seg.k === FIN || (seg.k === FIN - 1 && !seg.enPose && seg.v >= 0.5) ? 1 : seg.k === 0 ? gen.morph * (1 - smoothstep(seg.enPose ? 0 : seg.v, 0, 0.3)) : 0;
  const milieu = seul > 0.5 && dossier.k < 0 && texte.cible ? clamp(0.5 - (60 + texte.but.top) / (2 * H), 0.12, 0.35) : 0.17 + (HAUSSE_TEL[PLANS[!seg.enPose && seg.v >= 0.5 ? seg.k + 1 : seg.k].id] ?? 0); cadreTel += (milieu - cadreTel) * (1 - Math.exp(-dt * 2.6));
  const elargir = Math.max(1, (mobile ? lerp(1.1, seg.k === 0 ? 0.94 : 0.80, dossier.k < 0 ? seul : 0) : 1.7) / aspect);
  const demi = Math.min(THREE.MathUtils.degToRad(50), Math.atan(Math.tan(THREE.MathUtils.degToRad((cad.fov + Math.min(vit * 2.5, 6)) / 2)) * elargir));
  camera.fov = THREE.MathUtils.radToDeg(2 * demi);
  camera.aspect = aspect;
  const bord = lerp(bordPanneau, bordDossier, wD);
  const plonge = astre.visible && seg.k === 0 && !seg.enPose ? smoothstep(seg.v, 0, 0.28) * (1 - smoothstep(seg.v, 0.52, 0.95)) : 0; // on se centre pour traverser la pierre
  const decalX = cad.decal * gen.decal * (1 - plonge) * bord / 2, decalY = mobile ? H * lerp(cadreTel, 0.28, wD) * gen.decal : 0;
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
  if (!formes.completes) { formes.assurer(u.uFa.value); formes.assurer(u.uFb.value); if (window.filmPret) formes.avancer(5); }
  u.uIntro.value = gen.intro; u.uTemps.value = t; u.uEchelle.value = echelle; cometes.u.uEchelle.value = echelle;
  u.uOuverture.value = cad.ouv * qualite.ouverture; u.uFoyer.value = foyer;

  // ---- l'ouverture : l'instrument se condense dans la poussière, puis la caméra le traverse
  const present = dossier.k < 0 && seg.k === 0 && (gen.fini || gen.morph > 0.72);
  // et la dernière scène : le même instrument se lève sur l'horizon (on y entre dans le noir d'une coupe)
  const final = dossier.k < 0 && gen.fini && (seg.k === FIN || (seg.k === FIN - 1 && !seg.enPose && seg.v >= 0.5)) ? { u: seg.k === FIN ? seg.u : 0 } : null;
  if (present || (gen.fini && seg.k >= FIN - 1)) astre.charger(); // qui arrive au milieu du film le trouve quand même à la fin
  astre.maj(dt, t, { present, final, u: seg.enPose ? seg.u : 1, v: final ? 0 : seg.k > 0 ? 1 : seg.enPose ? 0 : seg.v, souris: parallaxe, pointeur: mobile || ui.ouvert() ? null : souris, survole, vedette, marge: mobile ? -2 : (bord / W) * 2 - 1.06 });
  u.uVoile.value = astre.voile; u.uSphere.value = final ? index.horizon : index.sphere; u.uCentre.value.copy(final ? astre.racine.position : zero3);
  decor.refleter(astre.visible); decor.adoucir(net.actif && astre.voile > 0.95 ? (final ? 1 : 0.5) : qualite.fond); // à la fin, le lieu compte autant que l'objet
  decor.immerger(Boolean(final && net.actif && astre.visible));

  // ---- Rhonda : elle arrive un plan d'avance en coulisses, entre quand l'instrument se lève, et reste à la même place à l'écran
  if (gen.fini && !mobile && dossier.k < 0 && seg.k >= ATELIER) hotesse.charger();
  if (hotesse.repeter((cad.noir > 0.85 && post.u.uNoir.value > 0.85) || seg.k === FIN)) accueil.repeter();
  const recoit = Boolean(final && seg.k === FIN && astre.visible);
  if (final && !mobile) hotesse.placer(FINALE.p, FINALE.c, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(FINALE.fov / 2)) * elargir)), FINALE.decal * bord / 2, W, H);
  hotesse.maj(dt, t, { present: recoit && astre.etat.lever > 0.12, pointeur: mobile || ui.ouvert() ? null : souris, siege: astre.siege(tmp2), derive: tmp.copy(camera.position).sub(FINALE.p) });
  accueil.saluer(recoit && (hotesse.pret ? hotesse.etat.la > 0.5 : astre.etat.lever > 0.35));
  if (confier > 0) {
    const avant = confier; confier -= dt;
    if (avant > 1.5 && confier <= 1.5) cometes.lancer(hotesse.pointe(tmp), astre.racine.position, { type: 'evenement', duree: 1.4, taille: 12, lum: 2, maintenant: t });
    if (confier <= 0) { astre.frapper(); son.impact(); decor.frapper(zero3, 0x8db8ff); }
  }
  cometes.points.renderOrder = final ? 61 : 0; // au-dessus de la mer, qui repasse par-dessus l'instrument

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
  decor.maj(dt, t, camera, null, rendu, post.compo.renderTarget1);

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
    const cibles = [...astre.cibles(), ...medias.cibles()], touche = souris.x < 5 && cibles.length ? rayon.intersectObjects(cibles, false)[0] : null;
    survole = touche ? touche.object : null;
    planSouris.setFromNormalAndCoplanarPoint(tmp.copy(dir).negate(), tmp2.copy(camera.position).addScaledVector(dir, foyer));
    if (souris.x > 5 || !rayon.ray.intersectPlane(planSouris, u.uSouris.value)) u.uSouris.value.set(99, 99, 99);
  } else survole = null;
  document.body.classList.toggle('survol-3d', Boolean(survole) || (astre.visible && astre.surCoeur));
  const segVis = dossier.k >= 0 ? { k: dossier.k, enPose: true, v: 0 } : seg;
  const vis = { atelier: visibilite(segVis, ['atelier']), sites: visibilite(segVis, ['sites']), films: visibilite(segVis, ['films', 'films-2']) };
  if (dossier.k >= 0) { const m = smoothstep(dossier.morph, 0.7, 1); vis.atelier *= m; vis.sites *= m; vis.films *= m; }
  if (!gen.fini) vis.atelier = vis.sites = vis.films = 0;
  if (gen.fini && seg.k >= ATELIER - 1 && seg.k < FIN && vit < 2) medias.projeter(); // les films partent quand on approche de leur salle, jamais quand on la traverse en courant
  medias.maj(t, camera, vis, survole); if (seg.k >= ATELIER - 3 && ++envois % 5 === 0) medias.envoyer(rendu);
  const oSite = dossier.k >= 0 ? 0 : Math.round(vis.sites * 50) / 50; if (oSite !== pose.site) { pose.site = oSite; $('#site-etiquette').style.cssText = `opacity:${oSite};visibility:${oSite ? 'visible' : 'hidden'}`; }

  // ---- interface
  ui.majPanneaux(gen.fini ? seg : { k: 0, enPose: true, u: 0, v: 0 });
  const kAff = dossier.k >= 0 ? dossier.k : seg.enPose || seg.v < 0.5 ? seg.k : seg.k + 1;
  ui.majHabillage(kAff, s / TOTAL, t);
  ui.majCurseur(survole);
  poser('--generique', Math.max(0.01, gen.decal));
  bander(Math.max(gen.bandes, Math.min(1, vit * 0.9) * 0.5, Math.sin(Math.PI * dossier.mix) * 0.35 * (dossier.depart ? 1 : 0)));
  if (kAff !== accord) {
    // une montée sonore à chaque changement de salle, plus ample quand on change d'acte
    const acte = (k) => PLANS[k]?.carton?.match(/^ACTE? ([IVX]+)/)?.[1] ?? null;
    if (accord >= 0 && gen.fini) son.transition(Boolean(acte(kAff)) && acte(kAff) !== acte(accord));
    accord = kAff; son.accord(ACCORDS[PLANS[kAff]?.id] ?? 55);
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
  const studio = astre.visible ? astre.voile : 0; // devant l'instrument, la matière passe avant les effets d'optique
  post.u.uRayons.value = rayons * qualite.rayons * (1 - studio);
  post.u.uTemps.value = t;
  post.u.uAberr.value = 0.003 + Math.min(vit * 0.008, 0.014); // à peine : sur l'architecture, davantage ferait des franges arc-en-ciel
  const lisible = Math.max(studio, vis.sites * 0.85); // devant l'instrument et l'écran des sites, la matière et le texte passent avant l'éclat
  post.u.uFlare.value = (0.45 + Math.min(vit * 0.4, 0.8)) * qualite.flare * (1 - lisible);
  post.u.uNoir.value = gen.fini ? cad.noir : 0;
  post.halo(lerp(0.18, 0.62, lisible), lerp(0.55, 0.30, lisible) + Math.min(vit * 0.25, 0.4) * (1 - studio * 0.7), studio > 0.5 || qualite.niveau > 0);
  if (net.actif !== studio > 0.5) definir(studio > 0.5);
  // sous l'horizon, l'instrument ne se voit plus que dans l'eau
  const mer = Boolean(final && net.actif && astre.visible); post.u.uMer.value = Number(mer);
  if (mer) {
    const [h, q] = decor.horizon; post.u.uHorizon.value = h; post.u.uQuai.value = q; post.u.tFond.value = decor.seul; post.u.uBascule.value.copy(decor.u.uBascule.value); post.u.uVP.value.copy(VP); rayons3(camera, post.u.uBascule.value, post.u.uRai.value);
    tmp.copy(astre.racine.position).project(camera); post.u.uAube.value.set(tmp.x * 0.5 + 0.5, astre.aube); post.u.tElle.value = hotesse.decouper();
  }
  if (net.actif) { tmp.copy(astre.racine.position).project(camera); rond.set(tmp.x * 0.5 + 0.5, tmp.y * 0.5 + 0.5, astre.rayon / astre.distance / (2 * Math.tan(demi))); }
  post.dessiner(net.actif ? astre.distance : foyer, net.actif, net.actif ? { repere: astre.repere, rond, loin: decor.repere(camera, repereLoin), elle: hotesse.visible ? hotesse : null, ecrans: astre.suivis, avant: mer ? () => decor.peindre(rendu, camera) : null } : undefined);
}
requestAnimationFrame(boucle);

// la répétition : la toute première image se joue derrière le rideau. Ce qu'elle demande arrive alors dans la carte graphique, et rien ne se fige quand il s'ouvre
await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
await post.rattraper(1500);
avancer(1); window.filmPret = true; // à partir d'ici le rideau s'ouvre : une petite erreur ne doit plus remplacer le film par le texte
lever();

// les coulisses : ce que le film montrera plus tard se fabrique une fois le générique fini ; d'ici là, le processeur est à ce qu'on regarde.
// Qui passe le générique, ou revient d'une autre page, peut défiler tout de suite : cette vague n'attend donc pas l'instrument, elle avance à côté de lui, un effet à la fois
await generiqueFini;
const reste = post.vague(scene.children, post.OPTIQUE.instrument, { ensemble: astre.etat.pret ? 2 : 1, pas: 25, delai: 20000 });
await astre.charger();
await reste;
if (!mobile) decor.preparerReflets(rendu, camera);
