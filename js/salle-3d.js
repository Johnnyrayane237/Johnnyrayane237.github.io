// La salle 3D : les dix-sept salles de particules du film, à parcourir librement, chacune avec ses étiquettes,
// un lien vers le dossier complet du projet et un retour au film sur le même plan.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { creerPost, optiqueStudio } from './post.js';
import { construireFormes, LIEUX, ORDRE_FORMES, COLONNES, FLUX } from './formes.js';
import { PLANS } from './contenu.js';
import { boitesObstacles, rectsObstacles } from './etiquettes.js';
import { creerRobots } from './robots.js';
import { creerDecor } from './decor.js';
import { ORDRE_DOSSIERS, deux } from './dossier-html.js';
import { LOCALE, tr, adresse } from './langue.js';

const $ = (s) => document.querySelector(s);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const petit = matchMedia('(max-width: 820px)').matches;
const tactile = matchMedia('(pointer: coarse)').matches;
const LIGNES = petit && !new URLSearchParams(location.search).has('capture') ? 52 : 64; // un peu moins de particules sur téléphone, comme sur le site
// mode capture (atelier local) : rendu fixe en 1920 × 1008, sans interface, pour les visuels des pages projets
// et les images de partage ; la salle est décalée vers la droite pour laisser la place au texte à gauche
const CAPTURE = new URLSearchParams(location.search).has('capture');
const CW = 1920, CH = 1008, CDECAL = 0.17;
const { tex, N, index } = await construireFormes(LIGNES, (p) => { $('#etat-texte').textContent = `${tr('Construction des salles…', 'Building the rooms…')} ${Math.round(p * 100)}${tr(' %', '%')}`; });

const rendu = new THREE.WebGLRenderer({ canvas: $('#scene'), antialias: false }); rendu.debug.checkShaderErrors = Boolean(window.verifier);
rendu.setPixelRatio(CAPTURE ? 1 : Math.min(devicePixelRatio, 1.5));
rendu.setClearColor(0x03060f, 1);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.05, 200);
camera.position.set(0, 0, 11);
const commandes = new OrbitControls(camera, rendu.domElement);
commandes.enableDamping = true;

const graines = new Float32Array(N * 4);
for (let i = 0; i < N; i++) graines.set([Math.random(), Math.random(), Math.random(), 0.6 + Math.random() * 0.8], i * 4);
const geo = new THREE.BufferGeometry();
geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
geo.setAttribute('aGraine', new THREE.BufferAttribute(graines, 4));

const u = { uFormes: { value: tex }, uLignes: { value: LIGNES }, uFa: { value: 0 }, uFb: { value: 0 }, uF: { value: 0 }, uTemps: { value: 0 }, uRatio: { value: rendu.getPixelRatio() }, uEchelle: { value: 1 } };
const nuage = new THREE.Points(geo, new THREE.ShaderMaterial({
  uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: /* glsl */`
    uniform sampler2D uFormes; uniform float uLignes, uFa, uFb, uF, uTemps, uRatio, uEchelle;
    attribute vec4 aGraine; varying float vLum; varying float vTeinte;
    vec4 lire(float forme){ int i = gl_VertexID; return texelFetch(uFormes, ivec2(i % ${COLONNES}, i / ${COLONNES} + int(forme + .5) * int(uLignes + .5)), 0); }
    vec3 animer(vec4 f, out float lum){
      float role = floor(f.w / 4.); lum = f.w - role * 4.; vec3 p = f.xyz;
      if (role < .5) return p;
      if (role < 1.5) { float a = atan(p.z, p.x); float d = mod(uTemps * 1.25 - a, 6.28318); lum *= .3 + 2.6 * exp(-d * 1.8); }
      else if (role < 2.5) { lum *= .45 + 2.2 * pow(.5 + .5 * sin(uTemps * 1.9 + aGraine.z * 37.), 8.); }
      else if (role < 3.5) { p.y *= .22 + .78 * abs(sin(uTemps * 2.4 + p.x * 1.9 + sin(uTemps * .7 + p.x * .6) * 2.)); }
      else if (role < 4.5) { float v = mod(p.x - (${FLUX.x0}) + uTemps * ${FLUX.vitesse}, ${FLUX.long}); p.x = ${FLUX.x0} + v; lum *= smoothstep(0., .5, v) * smoothstep(${FLUX.long}, ${FLUX.long - 0.5}, v); }
      else if (role < 5.5) { lum *= .55 + 1.8 * smoothstep(.06, 0., abs(fract(p.y * .22 - uTemps * .18) - .5)); }
      else if (role < 6.5) { float a = uTemps * .5 / (.6 + length(p.xz)); float c = cos(a), s = sin(a); p.xz = vec2(c * p.x - s * p.z, s * p.x + c * p.z); }
      else if (role < 7.5) { p *= 1. + .035 * sin(uTemps * 1.3 + length(p) * 2.); }
      else if (role < 8.5) { lum *= .55 + 1.8 * smoothstep(.05, 0., abs(fract(p.x * .16 - uTemps * .14) - .5)); }
      else { float a = uTemps * .035; float c = cos(a), s = sin(a); p.xz = vec2(c * p.x - s * p.z, s * p.x + c * p.z); }
      return p;
    }
    void main(){
      float la, lb; vec3 pa = animer(lire(uFa), la), pb = animer(lire(uFb), lb);
      float dec = aGraine.x * .35, t = smoothstep(dec, dec + .65, uF);
      vec3 p = mix(pa, pb, t);
      float vol = sin(t * 3.14159) * step(.5, abs(uFa - uFb));
      p += vec3(sin(p.y * 1.7 + uTemps), sin(p.z * 1.3 + uTemps * .8), sin(p.x * 1.5 - uTemps * .9)) * vol * 1.2;
      vec4 mv = modelViewMatrix * vec4(p, 1.);
      gl_Position = projectionMatrix * mv;
      float scint = .65 + .35 * sin(uTemps * (1. + aGraine.y * 3.) + aGraine.z * 40.);
      float lum = mix(la, lb, t);
      gl_PointSize = 1.6 * aGraine.w * uRatio * uEchelle * (8. / -mv.z) * mix(.55, 1., clamp(lum, 0., 1.));
      vLum = scint * lum * smoothstep(.05, 1.2, -mv.z);
      vTeinte = aGraine.y;
    }`,
  fragmentShader: /* glsl */`
    varying float vLum; varying float vTeinte;
    void main(){
      float d = length(gl_PointCoord - .5); float a = smoothstep(.5, 0., d); a *= a;
      vec3 col = mix(vec3(.08, .27, 1.), vec3(.184, .502, 1.), smoothstep(.2, .7, vTeinte));
      col = mix(col, vec3(.82, .9, 1.), pow(vTeinte, 9.) * 1.2);
      gl_FragColor = vec4(col * vLum, a * .72);
    }`,
}));
nuage.frustumCulled = false;
scene.add(nuage);

// l'optique du film (halo, vignette, grain), réglée pour les matières : laque, porcelaine, verre
const post = creerPost(rendu, scene, camera);
// une puce graphique modeste commence directement sur un réglage léger, pour ne jamais saccader au démarrage
const puce = (() => { try { const gl = rendu.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); return String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch { return ''; } })();
const modeste = /Intel.*(HD|UHD) Graphics|SwiftShader|Basic Render/i.test(puce);
optiqueStudio(rendu, post, petit || tactile || modeste ? 0 : 4);
const compo = post.compo;
// la qualité s'adapte à la machine : on part du meilleur rendu, et si l'image saccade on allège
// d'abord le lissage des contours, puis la finesse ; jamais le contenu
const PALIERS = [{ lissage: 4, finesse: 1.5 }, { lissage: 2, finesse: 1.25 }, { lissage: 0, finesse: 1.25 }, { lissage: 0, finesse: 1 }, { lissage: 0, finesse: 0.82 }, { lissage: 0, finesse: 0.7 }];
if (petit || tactile) PALIERS[2].finesse = 1.5; // un écran de téléphone est très dense
let palier = petit || tactile || modeste ? (modeste ? 3 : 2) : 0, mesureImages = 0, mesureTemps = 0, repos = 1.5;
function appliquerPalier() {
  const { lissage, finesse } = PALIERS[palier], ratio = Math.min(devicePixelRatio, finesse);
  post.u.uLisse.value = lissage ? 0 : 1;
  decor.simplifier(palier >= 4);
  for (const c of [compo.renderTarget1, compo.renderTarget2]) if (c.samples !== lissage) { c.samples = lissage; c.dispose(); }
  if (Math.abs(ratio - rendu.getPixelRatio()) > 0.01) { rendu.setPixelRatio(ratio); compo.setPixelRatio(ratio); u.uRatio.value = ratio; cadrer(); }
}
function surveillerFluidite(dt) {
  if (CAPTURE || document.hidden || palier >= PALIERS.length - 1) return;
  // une longue pause = fenêtre cachée ou page occupée à charger, pas une machine lente : on ne la compte pas
  if (dt > 0.25) return;
  if (repos > 0) { repos -= dt; mesureImages = mesureTemps = 0; return; }
  mesureImages++; mesureTemps += dt;
  if (mesureTemps < 2) return;
  const ips = mesureImages / mesureTemps;
  mesureImages = mesureTemps = 0;
  if (ips < (palier < 2 ? 40 : 27)) { palier += ips < 20 && palier < 2 ? 2 : 1; appliquerPalier(); repos = 1.2; }
}

// les robots : Rhonda et ses agents, les étapes de code et les humains, qui se passent le travail (js/robots.js)
const robots = creerRobots(scene, rendu, camera, { leger: petit });
const mouvementReduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
// le lieu : un tableau par projet, qui vit au rythme de la scène (js/decor.js)
const decor = creerDecor(scene, { petit, calme: mouvementReduit, films: !CAPTURE });
robots.surArrivee = (p, teinte) => decor.frapper(p, teinte);
robots.surPret = () => montrerEtiquettes(SALLES[courante]);
// le sous-titre de la scène : qui confie quoi à qui
const sousTitre = $('#sous-titre');
let minuterieSousTitre;
robots.surEvenement = (ev) => {
  clearTimeout(minuterieSousTitre);
  sousTitre.classList.remove('vu');
  if (!ev) return;
  minuterieSousTitre = setTimeout(() => {
    sousTitre.querySelector('.st-qui').textContent = ev.qui;
    sousTitre.querySelector('.st-texte').textContent = ev.texte;
    sousTitre.classList.add('vu');
  }, 240);
};

// ---- cadrage : la même largeur utile quel que soit le format de la fenêtre,
// et le centre de la scène placé dans l'espace libre (au-dessus des salles, sous la fiche sur téléphone)
let zones = [], vueY = null, vueCible = 0;
function mesurerZones() {
  document.documentElement.style.setProperty('--bas-salle', `${$('#bas-salle').offsetHeight}px`);
  zones = ['#entete-salle', '#bas-salle', '#sortie', '.barre-salle .marque', '#sous-titre .st-texte'].map((s) => { const r = $(s).getBoundingClientRect(); return { x0: r.left - 10, y0: r.top - 10, x1: r.right + 10, y1: r.bottom + 10 }; });
  decor.fiche($('#entete-salle').getBoundingClientRect(), innerWidth, innerHeight);
  const bas = $('#bas-salle').offsetHeight;
  // sur ordinateur la fiche est à gauche : on remonte seulement la scène ; sur téléphone elle occupe le haut
  vueCible = innerWidth > 820 ? bas * 0.45 : (bas - $('#entete-salle').getBoundingClientRect().bottom) / 2;
}
function poserVue(y) {
  vueY = y;
  camera.setViewOffset(innerWidth, innerHeight, 0, y, innerWidth, innerHeight);
  camera.updateProjectionMatrix();
}
function cadrer() {
  const W = CAPTURE ? CW : innerWidth, H = CAPTURE ? CH : innerHeight, a = W / H;
  const demi = Math.atan(Math.tan(THREE.MathUtils.degToRad(20)) * Math.max(1, 1.7 / a));
  camera.fov = THREE.MathUtils.radToDeg(2 * demi);
  camera.aspect = a;
  rendu.setSize(W, H, !CAPTURE);
  compo.setSize(W, H);
  post.u.uRes.value.set(W * rendu.getPixelRatio(), H * rendu.getPixelRatio());
  u.uEchelle.value = THREE.MathUtils.clamp(H / (2 * Math.tan(demi)) / 875, 0.8, 1.8);
  if (CAPTURE) { camera.setViewOffset(W, H, -W * CDECAL, 0, W, H); camera.updateProjectionMatrix(); return; }
  mesurerZones();
  poserVue(vueY ?? vueCible);
}

// ---- les vues de travail (une par forme)
const VUES = {
  logo: [[0, 0, 9.5], [0, 0, 0]], sphere: [[0.3, 0.2, 9.6], [0, 0, 0]], rhonda: [[5.2, 4.2, 9.8], [0, 1.35, 0]], radar: [[2.6, 5.8, 9.4], [0, 0.3, 0]],
  eclaireur: [[0.6, 1.4, 10.6], [0.4, 0.2, 0]], guichet: [[0.2, 0.9, 11.4], [0.1, 0.15, 0]], doublage: [[0, 0.8, 11.8], [0, 0, 0]], standardiste: [[0.5, 0.5, 11.2], [0.3, 0, 0]], sms: [[1.2, 0.9, 9.8], [0.4, 0, 0]],
  devis: [[0, 0.6, 10.6], [-0.2, 0.1, 0]], aiguilleur: [[-0.4, 0.9, 11.6], [-0.4, 0, 0]], rapport: [[0.5, -1.4, 10], [0.3, 0.3, 0]], doublons: [[0, 9.5, 7.5], [0, -1, 0.4]],
  atelier: [[0, 4.5, 12.5], [0, -1.9, 0]], ecran: [[4.6, -1.7, 8.2], [0, 0, 0]], pellicule: [[0.5, 0.6, 14], [0, 0, -6]], horizon: [[2.4, 3.6, 9.6], [0, -0.2, 0]],
};
const SALLES = ORDRE_FORMES.map((forme) => {
  const plan = PLANS.find((p) => p.forme === forme);
  return { forme, plan, nom: plan ? plan.chapitre : tr('Logo VX · générique', 'VX logo · opening titles'), etiquettes: plan?.etiquettes || [] };
});

let courante = 0, auto = true, camLibre = false, dernierChangement = 0, vueBase = VUES.logo;
const visee = new THREE.Vector3(), viseeCible = new THREE.Vector3(), posCible = new THREE.Vector3();
commandes.addEventListener('start', () => { camLibre = true; if (robots.actif) bCine.hidden = false; });

// ---- la caméra de cinéma : à chaque échange, elle glisse vers les deux postes concernés,
// avec un léger pas de côté d'un échange à l'autre ; plan large pendant la respiration
const AXE_Y = new THREE.Vector3(0, 1, 0), cineCentre = new THREE.Vector3(), cineDir = new THREE.Vector3(), cineEcart = new THREE.Vector3();
function cadrageCinema() {
  const [p, c] = vueBase;
  const f = !mouvementReduit && !CAPTURE && robots.focus();
  if (!f) { posCible.set(...p); viseeCible.set(...c); return; }
  cineDir.set(p[0] - c[0], p[1] - c[1], p[2] - c[2]);
  const dBase = cineDir.length();
  cineDir.normalize().applyAxisAngle(AXE_Y, (f.i % 2 ? 1 : -1) * 0.22);
  // en gros plan, la caméra descend à hauteur de robot : jamais plus de 22° de plongée
  const plongee = 0.38, h = Math.hypot(cineDir.x, cineDir.z) || 1;
  if (Math.asin(cineDir.y) > plongee) cineDir.set(cineDir.x / h * Math.cos(plongee), Math.sin(plongee), cineDir.z / h * Math.cos(plongee));
  cineCentre.copy(f.a).add(f.b).multiplyScalar(0.5);
  // le recul : les deux acteurs, robots entiers, tiennent dans l'image (75 % de la hauteur, 70 % de la largeur)
  const tanDemi = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  cineEcart.subVectors(f.b, f.a); cineEcart.addScaledVector(cineDir, -cineEcart.dot(cineDir));
  const haut = Math.abs(cineEcart.y) + f.ra + f.rb, large = Math.hypot(cineEcart.x, cineEcart.z) + f.ra + f.rb;
  const besoin = Math.max(haut / (2 * tanDemi * 0.75), large / (2 * tanDemi * camera.aspect * 0.7));
  let dist = THREE.MathUtils.clamp(besoin, f.s * 5, dBase * 0.9);
  posCible.copy(cineCentre).addScaledVector(cineDir, dist);
  // aucun robot à moins de trois tailles de l'objectif (sur téléphone, l'angle est très large)
  for (let k = 0; k < 8 && dist < dBase * 0.9 && robots.proche(posCible) < 3; k++) {
    dist = Math.min(dist * 1.15, dBase * 0.9);
    posCible.copy(cineCentre).addScaledVector(cineDir, dist);
  }
  viseeCible.copy(cineCentre);
}

// ---- étiquettes : projetées depuis la 3D, jamais l'une sur l'autre ni sur les textes
const etiquettes = [];
let boites = [];
function viderEtiquettes() { etiquettes.forEach((e) => e.el.remove()); etiquettes.length = 0; boites = []; }
function montrerEtiquettes(salle) {
  viderEtiquettes();
  const lieu = LIEUX[salle.forme] || {};
  boites = boitesObstacles(lieu, salle.plan?.obstacles);
  const liste = [...salle.etiquettes].sort((a, b) => (b.fort ? 1 : 0) - (a.fort ? 1 : 0));
  for (const e of liste) {
    if (!lieu[e.n]) continue;
    const el = document.createElement('div');
    el.className = 'eti' + (e.fort ? ' fort' : '') + (e.cote ? ` ${e.cote}` : '');
    el.innerHTML = `<b>${e.t}</b>${e.s ? `<span>${e.s}</span>` : ''}`;
    $('#etiquettes-apercu').appendChild(el);
    // un robot sur le poste : l'étiquette passe au-dessus de sa tête, ou à côté de lui
    const r = robots.poste(e.n);
    const ecart = e.cote === 'droite' ? V3(0.36 + (r ? r.dx + r.large : 0), e.dy ?? 0, 0) : e.cote === 'gauche' ? V3(-0.36 + (r ? r.dx - r.large : 0), e.dy ?? 0, 0) : V3(r ? r.dx : 0, r ? r.haut : e.dy ?? 0.32, 0);
    etiquettes.push({ el, n: e.n, p: lieu[e.n].clone().add(ecart), cote: e.cote, w: el.offsetWidth, h: el.offsetHeight, d: 0, o: 0 });
  }
}
const ESSAIS = [0, -1, 1, -2, 2];
const pt = new THREE.Vector3();
function placerEtiquettes() {
  const W = innerWidth, H = innerHeight, occupe = zones.concat(rectsObstacles(boites, camera, W, H)), cadres = robots.cadres(W, H);
  const acteurs = petit && !camLibre ? robots.acteurs() : null;
  for (const e of etiquettes) {
    pt.copy(e.p).project(camera);
    const sx = (pt.x + 1) / 2 * W, sy = (1 - pt.y) / 2 * H;
    const sien = cadres.find((c) => c.n === e.n), autres = cadres.filter((c) => c !== sien);
    // celui qui passe derrière un autre se tait un instant
    const masque = sien && autres.some((c) => c.d < sien.d && (sien.x0 + sien.x1) / 2 > c.x0 && (sien.x0 + sien.x1) / 2 < c.x1 && sien.y0 < c.y1 && sien.y1 > c.y0);
    let place = null;
    if (!masque && (!acteurs || acteurs.includes(e.n)) && pt.z < 1 && sx > -30 && sx < W + 30 && sy > 0 && sy < H) {
      let x = e.cote === 'droite' ? sx + 4 : e.cote === 'gauche' ? sx - 4 - e.w : sx - e.w / 2;
      x = Math.min(Math.max(x, 8), W - e.w - 8);
      const y0 = e.cote ? sy - e.h / 2 : sy - e.h - 2;
      for (const d of [0, e.d, ...ESSAIS]) {
        const y = y0 + d * (e.h + 4);
        if (y < 4 || y + e.h > H - 4) continue;
        if (occupe.concat(autres).every((o) => x + e.w + 3 <= o.x0 || x - 3 >= o.x1 || y + e.h + 3 <= o.y0 || y - 3 >= o.y1)) { place = { x0: x, y0: y, x1: x + e.w, y1: y + e.h }; e.d = d; break; }
      }
    }
    if (place) { occupe.push(place); e.el.style.transform = `translate(${place.x0.toFixed(1)}px, ${place.y0.toFixed(1)}px)`; }
    const o = place ? 1 : 0;
    if (o !== e.o) { e.o = o; e.el.style.opacity = o; }
  }
}

// ---- la fiche de la salle : son nom, sa phrase, le dossier complet du projet et le retour au film sur ce plan
function remplirFiche(k) {
  const { plan, nom } = SALLES[k], numero = plan ? ORDRE_DOSSIERS.indexOf(plan.id) + 1 : 0; // le même numéro que le dossier du projet, partout sur le site
  $('#titre-salle').textContent = nom;
  $('#phrase-salle').innerHTML = !plan ? tr('Le logo VX se forme en particules : c\'est l\'ouverture du film.', 'The VX logo takes shape in particles: this is how the film opens.') : plan.panneau.h1 ? plan.panneau.texte : plan.panneau.titre;
  $('#troupe-salle').innerHTML = robots.legende(plan);
  $('#actions-salle').innerHTML = plan && numero ? `<a class="bouton bouton-dossier" href="${adresse('/')}#dossier/${plan.id}">${tr('Ouvrir le dossier complet', 'Open the full case study')} <i>→</i></a>` : '';
  $('#sortie').href = adresse('/') + (plan ? `#plan/${plan.id}` : '');
  $('#etat-texte').textContent = `${numero ? `${tr('Salle', 'Room')} ${deux(numero)} / ${deux(ORDRE_DOSSIERS.length)}` : tr('Salle 3D', '3D room')} · ${N.toLocaleString(LOCALE)} ${tr('particules', 'particles')}`;
  document.title = `${nom} — ${tr('Salle 3D', '3D room')} · Johanne Pamegne`;
  history.replaceState(null, '', `#${plan ? plan.id : 'logo'}`);
  requestAnimationFrame(mesurerZones);
}
let minuterieFiche;
function aller(k, manuel = false) {
  if (manuel) auto = false;
  const avant = courante; courante = k; camLibre = false; dernierChangement = performance.now();
  u.uFa.value = index[SALLES[avant].forme]; u.uFb.value = index[SALLES[k].forme]; u.uF.value = 0;
  if (CAPTURE) { u.uFa.value = u.uFb.value; u.uF.value = 1; }
  const [vp, vc] = VUES[SALLES[k].forme];
  decor.aller(SALLES[k].forme, { net: CAPTURE, azimut: Math.atan2(vc[0] - vp[0], vp[2] - vc[2]), vue: vp, voisines: [SALLES[(k + 1) % SALLES.length].forme, SALLES[(k + SALLES.length - 1) % SALLES.length].forme] });
  vueBase = VUES[SALLES[k].forme]; const [p, c] = vueBase; posCible.set(...p); viseeCible.set(...c);
  robots.cacher(); bCine.hidden = true;
  // la fiche s'efface puis revient avec la nouvelle salle
  const fiche = $('#entete-salle');
  clearTimeout(minuterieFiche);
  if (!fiche.dataset.prete) { fiche.dataset.prete = '1'; remplirFiche(k); }
  else { fiche.classList.add('change'); minuterieFiche = setTimeout(() => { remplirFiche(k); fiche.classList.remove('change'); }, 320); }
  const boutons = [...$('#salles').children];
  boutons.forEach((b, j) => b.classList.toggle('actif', j === k));
  // la rangée défile pour garder la salle choisie au centre
  const nav = $('#salles'), b = boutons[k];
  if (nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: b.offsetLeft - nav.offsetLeft - (nav.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' });
  majAuto();
  viderEtiquettes();
  // la salle formée, les robots prennent leur poste, puis les étiquettes se posent au-dessus d'eux
  setTimeout(() => { if (courante === k) { robots.montrer(SALLES[k].plan, LIEUX[SALLES[k].forme]); montrerEtiquettes(SALLES[k]); } }, 1700);
}
$('#salles').textContent = ''; // les liens de la version texte laissent la place aux boutons
SALLES.forEach((s, k) => {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = s.nom; b.addEventListener('click', () => aller(k, true));
  $('#salles').appendChild(b);
});
// la visite guidée : une salle toutes les 7,5 secondes, qu'on met en pause d'un clic
const bAuto = document.createElement('button');
bAuto.type = 'button';
const etiqueter = (b, icone, mot) => { b.innerHTML = `<i aria-hidden="true">${icone}</i><span class="mot">${mot}</span>`; b.setAttribute('aria-label', mot); }; // au téléphone, seule l'icône reste
function majAuto() { bAuto.classList.toggle('actif', auto); etiqueter(bAuto, auto ? '❚❚' : '▶', auto ? 'Pause' : tr('Visite guidée', 'Guided tour')); }
bAuto.addEventListener('click', () => { if (auto) { auto = false; majAuto(); } else { auto = true; aller((courante + 1) % SALLES.length); } });
// après un tour de caméra à la main : revenir à la caméra de cinéma
const bCine = document.createElement('button');
bCine.type = 'button'; etiqueter(bCine, '◉', tr('Caméra cinéma', 'Cinema camera')); bCine.hidden = true;
bCine.addEventListener('click', () => { camLibre = false; bCine.hidden = true; });
// une seule rangée : les deux commandes, puis les salles ; la molette fait défiler la rangée
const rangee = document.createElement('div'); rangee.id = 'rangee-salles'; $('#salles').before(rangee); rangee.append(bAuto, bCine, $('#salles'));
$('#salles').addEventListener('wheel', (e) => { const nav = e.currentTarget; if (nav.scrollWidth <= nav.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; e.preventDefault(); nav.scrollLeft += e.deltaY; }, { passive: false });
$('#aide').textContent = tactile
  ? tr('Glissez pour tourner · pincez pour zoomer', 'Drag to look around · pinch to zoom')
  : tr('Glissez pour tourner autour · molette pour zoomer · ← → pour changer de salle', 'Drag to look around · scroll to zoom · ← → to change room');
addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') aller((courante + 1) % SALLES.length, true);
  if (e.key === 'ArrowLeft') aller((courante + SALLES.length - 1) % SALLES.length, true);
});
// la salle de départ : celle que donne l'adresse (#radar, #atelier…), sinon la visite part du logo
function salleDemandee() {
  const h = decodeURIComponent(location.hash.slice(1));
  if (!h) return 0;
  const plan = PLANS.find((p) => p.id === h);
  const k = SALLES.findIndex((s) => s.forme === (plan ? plan.forme : h));
  return Math.max(0, k);
}
cadrer();
addEventListener('resize', cadrer);
addEventListener('hashchange', () => { const k = salleDemandee(); if (k !== courante) aller(k, true); });
// arrivée par une adresse précise (depuis le film, ou un lien partagé) : la salle est déjà formée et la caméra déjà en place,
// pour que le fondu entre les deux pages passe d'un Radar à l'autre sans repartir du logo ; la visite guidée attend un clic
const depart = salleDemandee();
if (depart > 0) {
  courante = depart; auto = false;
  aller(depart);
  u.uFa.value = u.uFb.value; u.uF.value = 1;
  camera.position.copy(posCible); visee.copy(viseeCible); commandes.target.copy(visee);
} else aller(0);

if (palier && !CAPTURE) appliquerPalier();
const horloge = new THREE.Clock();
function boucle() {
  const ecoule = horloge.getDelta(), dt = Math.min(ecoule, 0.05), t = horloge.elapsedTime;
  surveillerFluidite(Math.min(ecoule, 0.5));
  u.uTemps.value = t;
  post.u.uTemps.value = t;
  u.uF.value = Math.min(1, u.uF.value + dt / 2.4);
  if (u.uF.value >= 1) u.uFa.value = u.uFb.value;
  robots.maj(dt, t);
  if (!camLibre) {
    cadrageCinema();
    // un glissement plus lent pendant la scène des robots : un travelling, pas un saut
    const v = robots.focus() ? 1.15 : 1.8;
    camera.position.lerp(posCible, CAPTURE ? 1 : 1 - Math.exp(-dt * v));
    visee.lerp(viseeCible, CAPTURE ? 1 : 1 - Math.exp(-dt * v));
    commandes.target.copy(visee);
  }
  commandes.update();
  // la visite guidée laisse chaque équipe jouer quelques échanges avant de passer à la salle suivante
  if (auto && (robots.actif ? robots.fini(5) : performance.now() - dernierChangement > 7500)) aller((courante + 1) % SALLES.length);
  if (!CAPTURE && Math.abs(vueCible - vueY) > 0.5) poserVue(vueY + (vueCible - vueY) * (1 - Math.exp(-dt * 3)));
  camera.updateMatrixWorld();
  decor.maj(dt, t, camera, robots.vol(), rendu);
  // avec les robots, un halo discret qui respecte les matières ; sans eux, les particules retrouvent tout leur éclat
  const doux = 1 - Math.exp(-dt * 1.8), seul = robots.actif ? 0 : 1, L = post.lueur;
  L.threshold += ((seul ? 0.22 : 0.82) - L.threshold) * doux; L.strength += ((seul ? 0.62 : 0.34) - L.strength) * doux;
  if (!CAPTURE) placerEtiquettes();
  compo.render();
  requestAnimationFrame(boucle);
}
requestAnimationFrame(boucle);

// ================================================================ l'atelier de captures (local seulement)
// capturerSalle('radar', { titre, sous, statut, adresse }) : photographie la salle en 1920 × 1008 (visuel de la page projet),
// puis compose l'image de partage 1200 × 630 (titre, sous-titre, statut) ; le petit serveur local range les deux fichiers.
if (CAPTURE) {
  document.body.classList.add('capture');
  auto = false; majAuto();
  const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
  const envoyer = (image, dossier, nom) => fetch(`/__capture?dossier=${dossier}&nom=${nom}`, { method: 'POST', body: image }).then((r) => r.text());
  // l'étalonnage : noirs ramenés vers la nuit bleue, bleus plus denses (jamais de gris)
  const etalonner = async (brut) => {
    const img = new Image(); img.src = brut; await img.decode();
    const c = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height }), x = c.getContext('2d');
    x.filter = 'brightness(.86) contrast(1.32) saturate(1.15)'; x.drawImage(img, 0, 0);
    return c.toDataURL('image/jpeg', 0.88);
  };
  const prendre = () => new Promise((r) => requestAnimationFrame(() => { compo.render(); r(rendu.domElement.toDataURL('image/png')); })).then(etalonner);
  const couper = (x, texte, largeur) => {
    const res = []; let l = '';
    for (const m of String(texte).split(' ')) { const essai = l ? `${l} ${m}` : m; if (x.measureText(essai).width > largeur && l) { res.push(l); l = m; } else l = essai; }
    if (l) res.push(l);
    return res;
  };
  async function carte(image, { titre, sous = '', statut = '', adresse = 'johanne.vorchex.tech' }) {
    await Promise.all(['500 62px Clash', 'italic 400 28px Zodiak', '400 16px Plex'].map((f) => document.fonts.load(f)));
    const c = Object.assign(document.createElement('canvas'), { width: 1200, height: 630 }), x = c.getContext('2d');
    const img = new Image(); img.src = image; await img.decode();
    x.drawImage(img, 0, 0, 1200, 630);
    const g = x.createLinearGradient(0, 0, 1200, 0);
    g.addColorStop(0, 'rgba(3,6,15,.95)'); g.addColorStop(0.4, 'rgba(3,6,15,.8)'); g.addColorStop(0.7, 'rgba(3,6,15,.15)'); g.addColorStop(1, 'rgba(3,6,15,0)');
    x.fillStyle = g; x.fillRect(0, 0, 1200, 630);
    // la marque, en haut à gauche
    x.fillStyle = '#2F80FF'; x.shadowColor = '#2F80FF'; x.shadowBlur = 14; x.beginPath(); x.arc(78, 78, 5, 0, Math.PI * 2); x.fill(); x.shadowBlur = 0;
    x.textBaseline = 'middle'; x.font = '400 16px Plex'; x.letterSpacing = '3px'; x.fillStyle = '#8DB8FF';
    x.fillText('JOHANNE PAMEGNE · HORIZON', 96, 79);
    // le titre puis le sous-titre
    // un titre long passe en plus petit, pour laisser respirer le sous-titre
    x.textBaseline = 'alphabetic'; x.letterSpacing = '-1px'; x.fillStyle = '#EEF4FF';
    let corps = 62; x.font = `500 ${corps}px Clash`;
    let lt = couper(x, titre, 640);
    if (lt.length > 2) { corps = 50; x.font = `500 ${corps}px Clash`; lt = couper(x, titre, 660); }
    lt = lt.slice(0, 3);
    let y = lt.length > 2 ? 176 : 214;
    for (const l of lt) { x.fillText(l, 72, y); y += corps * 1.07; }
    // le sous-titre : jamais coupé au milieu d'une phrase sans points de suspension
    x.letterSpacing = '0px'; x.font = 'italic 400 28px Zodiak'; x.fillStyle = '#CFE0FF'; y += 14;
    const max = lt.length > 2 ? 2 : 3, ls = couper(x, sous, 590);
    const vues = ls.slice(0, max);
    if (ls.length > max) {
      let fin = vues[max - 1];
      while (fin.includes(' ') && x.measureText(`${fin}…`).width > 590) fin = fin.slice(0, fin.lastIndexOf(' '));
      vues[max - 1] = `${fin.replace(/[,;:]$/, '')}…`;
    }
    for (const l of vues) { x.fillText(l, 72, y); y += 38; }
    // le pied : statut du projet et adresse
    x.font = '400 15px Plex'; x.letterSpacing = '2px'; x.textBaseline = 'middle';
    let px = 72;
    if (statut) {
      const t = statut.toUpperCase(), w = x.measureText(t).width + 50;
      x.strokeStyle = 'rgba(92,242,184,.5)'; x.lineWidth = 1.5; x.beginPath(); x.roundRect(px, 548, w, 38, 19); x.stroke();
      x.fillStyle = '#5CF2B8'; x.shadowColor = '#5CF2B8'; x.shadowBlur = 10; x.beginPath(); x.arc(px + 19, 567, 4, 0, Math.PI * 2); x.fill(); x.shadowBlur = 0;
      x.fillText(t, px + 32, 568); px += w + 22;
    }
    x.fillStyle = '#8DB8FF'; x.fillText(adresse, px, 568);
    return c.toDataURL('image/jpeg', 0.9);
  }
  // recompose l'image de partage à partir de la photo déjà prise (sans refaire le rendu 3D)
  window.composerPartage = async (nom, texte) => envoyer(await carte(`/media/salles/${nom}.jpg?${Date.now()}`, texte), 'partage', `${nom}.jpg`);
  window.capturerSalle = async (nom, forme, texte) => {
    const k = SALLES.findIndex((s) => s.forme === forme);
    aller(k, true);
    await attendre(2800);
    const image = await prendre();
    const r1 = await envoyer(image, 'salles', `${nom}.jpg`);
    const r2 = await envoyer(await carte(image, texte), 'partage', `${nom}.jpg`);
    return [r1, r2];
  };
}
