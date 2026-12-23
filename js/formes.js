// HORIZON — les formes du nuage de particules.
// Chaque forme range N points (x, y, z, w) dans une grande texture ; w = rôle × 4 + éclat.
// Le rôle anime certains points dans le shader : balayage du radar, ondes de voix, flux d'e-mails, etc.
// Toutes les salles sont centrées sur l'origine : le nuage se métamorphose d'une salle à l'autre.
import * as THREE from 'three';

export const COLONNES = 1024;
export const ROLE = { aucun: 0, balayage: 1, clignote: 2, onde: 3, flux: 4, scan: 5, orbite: 6, souffle: 7, scanX: 8, galaxie: 9 };
export const FLUX = { x0: -4.6, long: 3.6, vitesse: 0.55 }; // le courant d'e-mails de l'Aiguilleur (repris dans le shader)

const TAU = Math.PI * 2;
const Y = new THREE.Vector3(0, 1, 0);
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- hasard reproductible
export function hasard(graine) {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const gauss = (r) => (r() + r() + r() - 1.5) / 1.5;
function dirAlea(r, o) { const z = r() * 2 - 1, a = r() * TAU, s = Math.sqrt(1 - z * z); return o.set(Math.cos(a) * s, z, Math.sin(a) * s); }
const quat = (rot) => (rot ? new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2])) : null);
const poser = (o, q, c) => { if (q) o.applyQuaternion(q); return o.add(c); };
const bruit = (o, r, ep) => { o.x += gauss(r) * ep; o.y += gauss(r) * ep; o.z += gauss(r) * ep; return o; };

// ---------------------------------------------------------------- les pinceaux
export const P = {
  boule: (c, R, coque = 0.8) => (r, o) => { dirAlea(r, o).multiplyScalar(R * (r() < coque ? 1 + gauss(r) * 0.035 : Math.cbrt(r()) * 0.94)).add(c); },
  sphereRelief: (c, R) => (r, o) => {
    dirAlea(r, o);
    const { x, y, z } = o;
    const relief = 0.16 * Math.sin(x * 5.1 + y * 3.3) * Math.cos(z * 4.2 - y * 2.1) + 0.07 * Math.sin(y * 13 + x * 7);
    o.multiplyScalar(R + relief + (r() < 0.82 ? gauss(r) * 0.035 : -r() * 0.9)).add(c);
  },
  anneau: (c, R, normale = Y, ep = 0.012) => {
    const q = new THREE.Quaternion().setFromUnitVectors(Y, normale.clone().normalize());
    return (r, o) => { const a = r() * TAU, rr = R + gauss(r) * ep; o.set(Math.cos(a) * rr, gauss(r) * ep, Math.sin(a) * rr).applyQuaternion(q).add(c); };
  },
  arc: (c, R, a0, a1, rot = null, ep = 0.012) => { const q = quat(rot); return (r, o) => { const a = a0 + r() * (a1 - a0); poser(bruit(o.set(Math.cos(a) * R, Math.sin(a) * R, 0), r, ep), q, c); }; },
  segment: (a, b, ep = 0.012, bombe = 0) => (r, o) => { const t = r(); o.lerpVectors(a, b, t); o.y += Math.sin(t * Math.PI) * bombe; bruit(o, r, ep); },
  courbe: (a, ctrl, b, ep = 0.012) => (r, o) => {
    const t = r(), u = 1 - t;
    o.set(u * u * a.x + 2 * u * t * ctrl.x + t * t * b.x, u * u * a.y + 2 * u * t * ctrl.y + t * t * b.y, u * u * a.z + 2 * u * t * ctrl.z + t * t * b.z);
    bruit(o, r, ep);
  },
  pointilles: (a, b, n, plein = 0.55, ep = 0.01) => (r, o) => { const k = Math.floor(r() * n); o.lerpVectors(a, b, (k + r() * plein) / n); bruit(o, r, ep); },
  // un rectangle aux coins arrondis, dans le plan XY local
  cadre: (c, w, h, rc = 0, rot = null, ep = 0.008) => {
    const q = quat(rot), lw = w - 2 * rc, lh = h - 2 * rc, al = (Math.PI / 2) * rc, L = 2 * lw + 2 * lh + 4 * al;
    return (r, o) => {
      let s = r() * L, x, y;
      if (s < lw) { x = -lw / 2 + s; y = -h / 2; }
      else if ((s -= lw) < al) { const a = -Math.PI / 2 + s / rc; x = lw / 2 + Math.cos(a) * rc; y = -lh / 2 + Math.sin(a) * rc; }
      else if ((s -= al) < lh) { x = w / 2; y = -lh / 2 + s; }
      else if ((s -= lh) < al) { const a = s / rc; x = lw / 2 + Math.cos(a) * rc; y = lh / 2 + Math.sin(a) * rc; }
      else if ((s -= al) < lw) { x = lw / 2 - s; y = h / 2; }
      else if ((s -= lw) < al) { const a = Math.PI / 2 + s / rc; x = -lw / 2 + Math.cos(a) * rc; y = lh / 2 + Math.sin(a) * rc; }
      else if ((s -= al) < lh) { x = -w / 2; y = lh / 2 - s; }
      else { s -= lh; const a = Math.PI + s / rc; x = -lw / 2 + Math.cos(a) * rc; y = -lh / 2 + Math.sin(a) * rc; }
      poser(bruit(o.set(x, y, 0), r, ep), q, c);
    };
  },
  plein: (c, w, h, rot = null, ep = 0.01) => { const q = quat(rot); return (r, o) => poser(bruit(o.set((r() - 0.5) * w, (r() - 0.5) * h, 0), r, ep), q, c); },
  boite: (c, w, h, d, rot = null, ep = 0.008) => {
    const q = quat(rot), s = [w / 2, h / 2, d / 2], coins = [];
    for (let k = 0; k < 8; k++) coins.push(V(k & 1 ? s[0] : -s[0], k & 2 ? s[1] : -s[1], k & 4 ? s[2] : -s[2]));
    const aretes = [];
    for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) if (!(a & bit)) aretes.push([coins[a], coins[a | bit]]);
    return (r, o) => { const [a, b] = aretes[Math.floor(r() * 12)]; poser(bruit(o.lerpVectors(a, b, r()), r, ep), q, c); };
  },
  octaedre: (c, R, ep = 0.008) => {
    const s = [V(R, 0, 0), V(-R, 0, 0), V(0, R * 1.25, 0), V(0, -R * 1.25, 0), V(0, 0, R), V(0, 0, -R)];
    const aretes = [];
    for (const a of [0, 1]) for (const b of [2, 3, 4, 5]) aretes.push([s[a], s[b]]);
    for (const a of [2, 3]) for (const b of [4, 5]) aretes.push([s[a], s[b]]);
    return (r, o) => { const [a, b] = aretes[Math.floor(r() * aretes.length)]; bruit(o.lerpVectors(a, b, r()), r, ep).add(c); };
  },
  disque: (c, r0, r1, rot = null, ep = 0.02) => { const q = quat(rot); return (r, o) => { const a = r() * TAU, rr = Math.sqrt(r0 * r0 + r() * (r1 * r1 - r0 * r0)); poser(o.set(Math.cos(a) * rr, gauss(r) * ep, Math.sin(a) * rr), q, c); }; },
  grille: (c, cols, rows, cw, ch, rot = null, ep = 0.006) => {
    const q = quat(rot), W = cols * cw, H = rows * ch, nV = cols + 1, nH = rows + 1, pv = (nV * H) / (nV * H + nH * W);
    return (r, o) => {
      if (r() < pv) o.set(-W / 2 + Math.floor(r() * nV) * cw, (r() - 0.5) * H, 0);
      else o.set((r() - 0.5) * W, -H / 2 + Math.floor(r() * nH) * ch, 0);
      poser(bruit(o, r, ep), q, c);
    };
  },
  texte: (ech, c, taille, rot = null, ep = 0.02) => {
    const q = quat(rot);
    return (r, o) => { const k = Math.floor(r() * ech.n) * 2; poser(o.set(ech.pts[k] * taille + gauss(r) * 0.005, ech.pts[k + 1] * taille + gauss(r) * 0.005, gauss(r) * ep), q, c); };
  },
  // des barres verticales centrées sur y = 0 (le rôle « onde » les fait danser)
  barres: (x0, x1, n, hmax, z = 0, graine = 1, ep = 0.013) => {
    const h = Array.from({ length: n }, (_, k) => hmax * (0.2 + 0.8 * Math.abs(Math.sin(k * 0.71 + graine) * Math.sin(k * 0.23 + graine * 2.1))));
    return (r, o) => { const k = Math.floor(r() * n); o.set(x0 + ((k + 0.5) / n) * (x1 - x0) + gauss(r) * ep, (r() * 2 - 1) * h[k] * 0.5, z + gauss(r) * ep); };
  },
  coche: (c, s, ep = 0.008) => {
    const a = V(-0.5, 0.05, 0).multiplyScalar(s).add(c), b = V(-0.15, -0.35, 0).multiplyScalar(s).add(c), d = V(0.55, 0.45, 0).multiplyScalar(s).add(c);
    return (r, o) => { const t = r(); if (t < 0.32) o.lerpVectors(a, b, t / 0.32); else o.lerpVectors(b, d, (t - 0.32) / 0.68); bruit(o, r, ep); };
  },
  // le sol de chaque salle : cercles concentriques, graduations et rayons
  sol: (y = -2.6, R = 6) => (r, o) => {
    const s = r();
    if (s < 0.68) { const rr = (R * (1 + Math.floor(r() * 4))) / 4 + gauss(r) * 0.01, a = r() * TAU; o.set(Math.cos(a) * rr, y, Math.sin(a) * rr); }
    else if (s < 0.88) { const a = (Math.floor(r() * 72) / 72) * TAU, rr = R * (0.955 + r() * 0.045); o.set(Math.cos(a) * rr, y, Math.sin(a) * rr); }
    else { const a = (Math.floor(r() * 8) / 8) * TAU, rr = 0.4 + r() * (R - 0.4); o.set(Math.cos(a) * rr, y, Math.sin(a) * rr); }
  },
  coque: (rMin, rMax, c = V()) => (r, o) => { dirAlea(r, o).multiplyScalar(rMin + Math.pow(r(), 0.6) * (rMax - rMin)).add(c); },
  choix: (gens) => (r, o) => gens[Math.floor(r() * gens.length)](r, o),
};

// un téléphone de profil fin : contour, encoche, barre d'accueil
const telephone = (c, w, h) => P.choix([
  P.cadre(c, w, h, w * 0.16), P.cadre(c, w, h, w * 0.16), P.cadre(c, w, h, w * 0.16),
  P.segment(V(c.x - w * 0.12, c.y + h * 0.44, c.z), V(c.x + w * 0.12, c.y + h * 0.44, c.z), 0.01),
  P.segment(V(c.x - w * 0.16, c.y - h * 0.44, c.z), V(c.x + w * 0.16, c.y - h * 0.44, c.z), 0.01),
]);
const enveloppe = (c, w, h) => P.choix([
  P.cadre(c, w, h, 0.02), P.cadre(c, w, h, 0.02),
  P.segment(V(c.x - w / 2, c.y + h / 2, c.z), V(c.x, c.y - h * 0.08, c.z), 0.006),
  P.segment(V(c.x + w / 2, c.y + h / 2, c.z), V(c.x, c.y - h * 0.08, c.z), 0.006),
]);
const noeud = (c, R) => P.choix([P.boule(c, R), P.boule(c, R), P.anneau(c, R * 1.75, Y, 0.008)]);

// ---------------------------------------------------------------- les lieux (positions partagées avec les comètes et les étiquettes)
const hex = (k, R = 3.05) => { const a = (k / 6) * TAU + Math.PI / 6; return V(Math.cos(a) * R, 0.3 * Math.sin(a * 2), Math.sin(a) * R); };
export const AGENTS_ENCAISSE = ['tresorier', 'logisticien', 'relanceur', 'conseiller', 'prospecteur', 'veilleur'];

const RADAR_Y = -0.7;
const agentsRadar = Array.from({ length: 14 }, (_, k) => { const a = (k / 14) * TAU + 0.12; return V(Math.cos(a) * 4.1, RADAR_Y + 0.15, Math.sin(a) * 4.1); });
const NOMS_RADAR = ['profileur', 'chercheur', 'analyste', 'enqueteur', 'redacteur', 'verificateur', 'publieur'];
const rb = hasard(74);
export const BLIPS = Array.from({ length: 74 }, (_, k) => { const a = rb() * TAU, rr = 0.6 + Math.sqrt(rb()) * 2.55; return { p: V(Math.cos(a) * rr, RADAR_Y + 0.02, Math.sin(a) * rr), garde: k < 34 }; });

export const RANGEES = [
  ['lecteur', 'documentaliste', 'mesureur', 'detective', 'chronometreur', 'graphiste'],
  ['ecouteur', 'comparateur', 'directeurArtistique', 'enqueteur', 'analyste', 'redacteur'],
  ['controleur', 'contreVerificateur', 'gardien', 'metteurEnPage', 'archiviste', 'messager'],
];
const COLS_ECL = [0.25, 1.4, 2.55];
const posEcl = (col, j) => V(COLS_ECL[col], 1.25 - j * 0.5, 0.12 * Math.cos(j * 1.1));

const FONCTIONS = ['verifier', 'reserver', 'trouver', 'deplacer', 'annuler', 'urgence'];
const posFonction = (j) => { const y = 1.9 - j * 0.76; return V(2.62 - 0.38 * (y / 1.9) ** 2, y, 0.1); };

const CAL = { x0: 0.4, y1: 1.05, cw: 0.62, ch: 0.5, cols: 5, rows: 4 };
const cellule = (col, row) => V(CAL.x0 + (col + 0.5) * CAL.cw, CAL.y1 - (row + 0.5) * CAL.ch, 0);

const DEST_AIG = [1.6, 0.8, 0, -0.8, -1.6].map((y, k) => V(3.95, y, (k - 2) * -0.12));
// le Guichet : ses cinq documents internes, en arc au-dessus des listes SharePoint
const DOCS_GUI = [0, 1, 2, 3, 4].map((k) => V(-0.35 + k * 0.78, 1.72 + 0.16 * Math.sin((k / 4) * Math.PI), -0.25));

export const LIEUX = {
  rhonda: {
    rhonda: V(0, 0, 0), controle: V(0, 2.15, 0), fondatrice: V(0, 3.4, 0), declencheur: V(-4.0, -1.45, 2.0), telegram: V(3.9, -1.3, -2.2),
    ...Object.fromEntries(AGENTS_ENCAISSE.map((n, k) => [n, hex(k)])),
  },
  radar: {
    rhonda: V(0, RADAR_Y, 0), humain: V(0, RADAR_Y + 1.7, 0), texte: V(0, 2.0, -3.1),
    ...Object.fromEntries(NOMS_RADAR.map((n, k) => [n, agentsRadar[k * 2]])),
  },
  eclaireur: {
    page: V(-2.35, 0.25, 0), rhonda: V(-2.35, 2.25, 0.3),
    col1: posEcl(0, -0.5), col2: posEcl(1, -0.5), col3: posEcl(2, -0.5),
    sortiePage: V(3.85, 0.75, 0), sortiePdf: V(3.85, 0, 0), sortieMessage: V(3.85, -0.75, 0),
    ...Object.fromEntries(RANGEES.flatMap((rangee, col) => rangee.map((n, j) => [n, posEcl(col, j)]))),
  },
  guichet: {
    salarie: V(-4.05, -0.2, 0.3), lanterne: V(-1.55, 0.05, 0.1), comptabilite: V(4.35, 1.1, 0.1), garde: V(3.45, 1.0, 0.1),
    ticket: V(1.2, -0.1, 0), facture: V(3.45, -0.1, 0), flux: V(0.55, -1.55, 0.25), numero: V(2.75, -1.55, 0),
    ...Object.fromEntries(DOCS_GUI.map((c, k) => [`doc${k + 1}`, c])),
  },
  doublage: {
    telegram: V(-4.65, 0, 0), source: V(-2.7, 0, 0), directeur: V(0, 0, 0), studio: V(0, 1.35, 0.25), voix: V(1.1, -1.0, 0.2),
    qualite: V(-1.1, -1.0, 0.2), cible: V(2.7, 0, 0), livraison: V(4.65, 0, 0), frise: V(0, -2.2, 0),
  },
  standardiste: {
    telephone: V(-3.75, 0, 0.2), lucie: V(-0.35, 0, 0), sortieLucie: V(1.05, 0, 0),
    agenda: V(4.2, 1.15, 0), sms: V(4.2, 0, 0), alerte: V(4.2, -1.2, 0),
    ...Object.fromEntries(FONCTIONS.map((n, j) => [n, posFonction(j)])),
  },
  sms: {
    telephone: V(-2.45, 0.05, 0.2), ia: V(-0.45, 1.65, 0), calendrier: V(1.95, 0.05, 0),
    creneau1: cellule(1, 0), creneau2: cellule(3, 1), creneau3: cellule(2, 3), mots: V(1.95, -1.26, 0),
  },
  devis: {
    demande: V(-4.55, 1.55, 0), grille: V(-3.15, -0.1, -0.2), ia: V(-1.35, 2.05, 0.2), document: V(0.45, -0.1, 0.3),
    total: V(0.95, -1.15, 0.3), horloge: V(3.35, 0.7, 0), responsable: V(2.05, 2.05, 0.2),
  },
  aiguilleur: {
    boite: V(-5.0, 0, 0), entree: V(-1.0, 0, 0), prisme: V(0, 0, 0), texte: V(0, 1.9, -0.5),
    collegue1: DEST_AIG[0], collegue2: DEST_AIG[1], collegue3: DEST_AIG[2], urgence: DEST_AIG[3], doute: DEST_AIG[4],
  },
  rapport: {
    fichier: V(-4.3, 0.4, 0), barres: V(-0.6, -0.6, 0), erreur: V(-0.21, 2.0, 0), verite: V(3.35, 0.85, 0.2), faux: V(3.35, 2.15, -0.25), coches: V(0.65, -2.3, 0),
  },
  doublons: {
    hub: V(0, 0.65, 0), hubspot: V(-3.1, 1.1, 3.1), zoho: V(3.1, 1.1, -3.1), sheets: V(3.1, 1.1, 3.1), agenda: V(-3.1, 1.1, -3.1), grille: V(0, -1.0, 0), doublon: V(1.4, -1.0, -0.9),
  },
  atelier: { centre: V(0, -1.9, 0) },
  ecran: { ecran: V(0, 0, 0), telephone: V(3.15, -0.65, 1.35) },
  pellicule: { entree: V(0, 0, 5.5) },
  horizon: { planete: V(0, 0, 0) },
  sphere: { centre: V(0, 0, 0) },
};

// ---------------------------------------------------------------- textes et logo en particules
export const echantillonner = async (texte, police) => relever(texte, police);
function relever(texte, police = '500 200px Clash, Switzer, Arial, sans-serif') {
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.font = police;
  const w = Math.ceil(ctx.measureText(texte).width + 40), h = 280, em = 200;
  cv.width = w; cv.height = h;
  ctx.font = police; ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  ctx.fillText(texte, w / 2, h / 2 + 8);
  const d = ctx.getImageData(0, 0, w, h).data, pts = [];
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (d[(y * w + x) * 4 + 3] > 120) pts.push((x - w / 2) / em, -(y - h / 2) / em);
  return { pts: Float32Array.from(pts), n: pts.length / 2 };
}
export async function echantillonnerImage(url, largeur = 560) {
  const img = new Image();
  img.src = url;
  await img.decode();
  const ratio = img.naturalHeight / img.naturalWidth, h = Math.round(largeur * ratio);
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d', { willReadFrequently: true });
  cv.width = largeur; cv.height = h;
  ctx.drawImage(img, 0, 0, largeur, h);
  const d = ctx.getImageData(0, 0, largeur, h).data, brut = [];
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let y = 0; y < h; y += 2) for (let x = 0; x < largeur; x += 2) if (d[(y * largeur + x) * 4 + 3] > 120) { brut.push(x, y); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, H = y1 - y0 || 1, pts = new Float32Array(brut.length);
  for (let k = 0; k < brut.length; k += 2) { pts[k] = (brut[k] - cx) / H; pts[k + 1] = -(brut[k + 1] - cy) / H; }
  return { pts, n: pts.length / 2 };
}

// ---------------------------------------------------------------- les formes
// la poussière reste loin de la caméra (qui tourne entre 9 et 13 unités du centre) : sinon elle voile l'image
const poussiere = (r, o) => (r() < 0.55 ? P.coque(15, 28)(r, o) : P.coque(3.4, 6.6)(r, o));
const poussiereLoin = P.coque(15, 28);
const L = LIEUX;

const FORMES = {
  logo: (e) => ({ pieces: [[0.74, 1.35, ROLE.souffle, (r, o) => { P.texte(e.vx, V(0, 0, 0), 3.4, null, 0.09)(r, o); }]], poussiere: poussiereLoin }),

  sphere: () => ({ pieces: [[0.86, 1.0, ROLE.souffle, P.sphereRelief(V(), 2.05)], [0.05, 0.45, 0, P.coque(2.5, 3.3)]], poussiere }),

  rhonda: () => {
    const n = L.rhonda, pieces = [
      [0.07, 1.75, ROLE.souffle, P.boule(n.rhonda, 0.5)],
      [0.045, 1.1, ROLE.orbite, P.anneau(n.rhonda, 0.86, Y, 0.012)],
      [0.035, 0.9, ROLE.orbite, P.anneau(n.rhonda, 1.2, V(0.5, 1, 0.3), 0.01)],
      [0.03, 1.25, 0, P.anneau(n.controle, 0.58, Y, 0.012)],
      [0.012, 0.9, 0, P.anneau(n.controle, 0.4, Y, 0.01)],
      [0.016, 1.6, 0, P.boule(n.fondatrice, 0.22)],
      [0.009, 0.85, 0, P.anneau(n.fondatrice, 0.42, V(0, 0, 1), 0.008)],
      [0.008, 0.6, 0, P.segment(n.controle, n.fondatrice, 0.01)],
      [0.012, 1.05, 0, P.boite(n.declencheur, 0.42, 0.42, 0.42, [0.4, 0.5, 0])],
      [0.008, 0.55, 0, P.segment(n.declencheur, n.rhonda, 0.01, 0.4)],
      [0.012, 1.05, 0, P.octaedre(n.telegram, 0.3)],
      [0.008, 0.55, 0, P.segment(n.rhonda, n.telegram, 0.01, 0.4)],
      [0.085, 0.2, ROLE.orbite, P.disque(V(0, -0.05, 0), 1.5, 5.6)],
      [0.06, 0.32, 0, P.sol(-2.6, 6)],
    ];
    AGENTS_ENCAISSE.forEach((k, j) => {
      pieces.push([0.012, 1.45, 0, P.boule(n[k], 0.2)]);
      pieces.push([0.006, 0.9, 0, P.anneau(n[k], 0.34, Y, 0.008)]);
      pieces.push([0.017, 0.7, 0, P.segment(n.rhonda, n[k], 0.012, 0.2)]);
      pieces.push([0.007, 0.5, 0, P.segment(n[k], n.controle, 0.01, 0.35)]);
      pieces.push([0.005, 0.38, 0, P.segment(n[k], n[AGENTS_ENCAISSE[(j + 1) % 6]], 0.01, 0)]);
    });
    return { pieces, poussiere };
  },

  radar: (e) => {
    const n = L.radar, c = V(0, RADAR_Y, 0), pieces = [
      [0.15, 0.5, ROLE.balayage, P.disque(c, 0.2, 3.35, null, 0.008)],
      [0.07, 0.8, ROLE.balayage, P.choix([1.1, 2.2, 3.35].map((R) => P.anneau(c, R, Y, 0.008)))],
      [0.025, 0.4, 0, P.choix(Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * TAU; return P.segment(c, V(Math.cos(a) * 3.35, RADAR_Y, Math.sin(a) * 3.35), 0.006); }))],
      [0.06, 1.9, ROLE.clignote, P.choix(BLIPS.filter((b) => b.garde).map((b) => P.boule(b.p, 0.07)))],
      [0.04, 0.42, 0, P.choix(BLIPS.filter((b) => !b.garde).map((b) => P.boule(b.p, 0.055)))],
      [0.035, 1.7, ROLE.souffle, P.boule(n.rhonda, 0.32)],
      [0.015, 1.0, 0, P.anneau(n.rhonda, 0.55, Y, 0.01)],
      [0.07, 1.25, 0, P.choix(agentsRadar.map((p) => noeud(p, 0.11)))],
      [0.03, 0.4, 0, P.choix(agentsRadar.map((p) => P.segment(p, n.rhonda, 0.008, 0.25)))],
      [0.012, 1.3, 0, P.boule(n.humain, 0.14)],
      [0.006, 0.55, 0, P.segment(n.rhonda, n.humain, 0.008)],
      [0.13, 1.3, 0, P.texte(e.radar, n.texte, 1.3)],
      [0.05, 0.3, 0, P.sol(-2.6, 6)],
    ];
    return { pieces, poussiere };
  },

  eclaireur: () => {
    const n = L.eclaireur, p = n.page, pieces = [
      [0.05, 1.15, 0, P.cadre(p, 3.3, 2.35, 0.08)],
      [0.012, 0.9, 0, P.segment(V(p.x - 1.65, p.y + 0.9, 0), V(p.x + 1.65, p.y + 0.9, 0), 0.008)],
      [0.01, 0.9, 0, P.choix([0, 1, 2].map((k) => P.boule(V(p.x - 1.45 + k * 0.14, p.y + 1.02, 0), 0.03)))],
      [0.05, 0.75, ROLE.scan, P.choix([0, 1, 2, 3, 4, 5].map((k) => P.segment(V(p.x - 1.45, p.y + 0.55 - k * 0.24, 0), V(p.x + (k % 2 ? 0.1 : -0.25), p.y + 0.55 - k * 0.24, 0), 0.008)))],
      [0.04, 0.85, ROLE.scan, P.choix([P.cadre(V(p.x + 0.85, p.y + 0.25, 0), 1.2, 0.75, 0.04), P.cadre(V(p.x + 0.85, p.y - 0.65, 0), 1.2, 0.5, 0.04), P.plein(V(p.x + 0.85, p.y + 0.25, -0.02), 1.2, 0.75)])],
      [0.025, 1.6, ROLE.souffle, P.boule(n.rhonda, 0.24)],
      [0.01, 0.95, 0, P.anneau(n.rhonda, 0.42, Y, 0.01)],
      [0.008, 0.55, 0, P.segment(n.rhonda, V(p.x, p.y + 1.2, 0), 0.008)],
      [0.1, 1.3, 0, P.choix(RANGEES.flat().map((k) => noeud(n[k], 0.085)))],
      [0.04, 0.45, 0, P.choix(RANGEES[0].map((k) => P.segment(V(p.x + 1.65, p.y, 0), n[k], 0.008)))],
      [0.035, 0.45, 0, P.choix(RANGEES[0].flatMap((k, j) => [P.segment(n[k], n[RANGEES[1][j]], 0.008), P.segment(n[RANGEES[1][j]], n[RANGEES[2][j]], 0.008)]))],
      [0.03, 0.45, 0, P.choix(RANGEES[2].flatMap((k) => [P.segment(n[k], n.sortiePage, 0.008), P.segment(n[k], n.sortiePdf, 0.008), P.segment(n[k], n.sortieMessage, 0.008)]))],
      [0.04, 1.1, 0, P.choix([n.sortiePage, n.sortiePdf, n.sortieMessage].map((c) => P.cadre(c, 0.42, 0.55, 0.04)))],
      [0.05, 0.3, 0, P.sol(-2.6, 6)],
    ];
    return { pieces, poussiere };
  },

  // le Guichet : un salarié pose sa question à la Lanterne, qui répond d'après cinq documents, ou agit dans SharePoint ;
  // Power Automate numérote le ticket, et le RIB reste hors d'atteinte
  guichet: (e) => {
    const n = L.guichet, g = n.lanterne, s = n.salarie, pieces = [
      [0.06, 1.0, 0, P.cadre(V(g.x, g.y + 0.55, -0.7), 2.0, 3.0, 0.55)],
      [0.03, 0.85, 0, P.segment(V(g.x - 1.15, g.y - 0.8, 0.25), V(g.x + 1.15, g.y - 0.8, 0.25), 0.01)],
      [0.025, 0.45, 0, P.plein(V(g.x, g.y - 1.15, 0.25), 2.3, 0.7)],
      [0.03, 1.6, ROLE.souffle, P.boule(g, 0.2)],
      [0.03, 1.0, ROLE.orbite, P.choix([0, 1, 2].map((k) => P.anneau(g, 0.5, V(Math.cos(k * TAU / 6), 0, Math.sin(k * TAU / 6)), 0.008)))],
      [0.02, 1.2, 0, P.boule(s, 0.12)],
      [0.03, 0.9, 0, P.cadre(V(s.x + 0.2, s.y + 1.0, 0.3), 0.9, 0.42, 0.18)],
      [0.008, 0.6, 0, P.segment(V(s.x - 0.05, s.y + 0.79, 0.3), V(s.x - 0.15, s.y + 0.62, 0.3), 0.006)],
      [0.02, 0.45, 0, P.segment(V(s.x + 0.35, s.y, 0.3), V(g.x - 0.55, g.y, 0.1), 0.008)],
      [0.08, 1.15, 0, P.choix(DOCS_GUI.map((c) => P.cadre(c, 0.5, 0.66, 0.05)))],
      [0.05, 0.8, ROLE.scan, P.choix(DOCS_GUI.flatMap((c) => [0, 1, 2, 3].map((k) => P.segment(V(c.x - 0.16, c.y + 0.18 - k * 0.12, c.z), V(c.x + (k % 2 ? 0.08 : 0.16), c.y + 0.18 - k * 0.12, c.z), 0.005))))],
      [0.035, 0.45, 0, P.choix(DOCS_GUI.map((c) => P.courbe(V(g.x + 0.3, g.y + 0.45, 0.1), V((g.x + c.x) / 2, c.y + 0.35, 0), V(c.x, c.y - 0.36, c.z), 0.007)))],
      [0.09, 0.85, 0, P.choix([P.grille(n.ticket, 3, 5, 0.46, 0.24), P.grille(n.facture, 3, 5, 0.46, 0.24)])],
      [0.03, 1.7, ROLE.clignote, P.plein(V(n.ticket.x, n.ticket.y - 0.48, 0.01), 1.3, 0.2)],
      [0.02, 1.5, ROLE.clignote, P.plein(V(n.facture.x, n.facture.y + 0.24, 0.01), 1.3, 0.2)],
      [0.03, 0.45, 0, P.choix([P.courbe(V(g.x + 0.45, g.y - 0.1, 0.1), V(-0.1, -0.5, 0.3), V(n.ticket.x - 0.75, n.ticket.y, 0), 0.007), P.courbe(V(g.x + 0.45, g.y - 0.2, 0.1), V(1.2, -1.1, 0.4), V(n.facture.x - 0.75, n.facture.y - 0.2, 0), 0.007)])],
      [0.04, 1.1, ROLE.orbite, P.choix([0, 1, 2].map((k) => P.anneau(n.flux, 0.32 + k * 0.08, V(Math.sin(k * 0.9), Math.cos(k * 0.9), 0.4), 0.007)))],
      [0.015, 1.6, ROLE.souffle, P.boule(n.flux, 0.07)],
      [0.02, 0.45, 0, P.segment(V(n.ticket.x - 0.3, n.ticket.y - 0.6, 0), n.flux, 0.008)],
      [0.09, 1.3, 0, P.texte(e.guichet, n.numero, 0.5)],
      [0.03, 1.25, ROLE.clignote, P.choix([P.anneau(n.garde, 0.26, V(0, 0, 1), 0.008), P.segment(V(n.garde.x - 0.18, n.garde.y - 0.18, n.garde.z), V(n.garde.x + 0.18, n.garde.y + 0.18, n.garde.z), 0.008)])],
      [0.015, 0.45, 0, P.segment(V(n.facture.x, n.facture.y + 0.62, 0), V(n.garde.x, n.garde.y - 0.28, n.garde.z), 0.007)],
      [0.05, 0.3, 0, P.sol(-2.6, 6)],
    ];
    return { pieces, poussiere };
  },

  doublage: () => {
    const n = L.doublage, pieces = [
      [0.15, 1.15, ROLE.onde, P.barres(-4.0, -1.35, 40, 1.7, 0, 1.3)],
      [0.15, 1.15, ROLE.onde, P.barres(1.35, 4.0, 40, 1.7, 0, 1.3)],
      [0.04, 1.7, ROLE.souffle, P.boule(n.directeur, 0.34)],
      [0.02, 1.0, ROLE.orbite, P.anneau(n.directeur, 0.6, V(0.2, 1, 0.1), 0.01)],
      [0.05, 1.3, 0, P.choix([n.studio, n.voix, n.qualite].map((c) => noeud(c, 0.14)))],
      [0.035, 0.55, 0, P.choix([n.studio, n.voix, n.qualite].flatMap((c) => [P.segment(n.directeur, c, 0.008)]).concat([P.segment(n.studio, n.voix, 0.008), P.segment(n.voix, n.qualite, 0.008), P.segment(n.qualite, n.studio, 0.008)]))],
      [0.03, 1.2, 0, P.choix([P.octaedre(n.telegram, 0.24), P.octaedre(n.livraison, 0.24)])],
      [0.02, 0.5, 0, P.choix([P.segment(n.telegram, V(-4.0, 0, 0), 0.008), P.segment(V(4.0, 0, 0), n.livraison, 0.008), P.segment(V(-1.35, 0, 0), n.directeur, 0.008), P.segment(n.directeur, V(1.35, 0, 0), 0.008)])],
      [0.035, 0.7, 0, P.segment(V(-4.0, -2.2, 0), V(4.0, -2.2, 0), 0.006)],
      [0.02, 0.9, 0, P.choix(Array.from({ length: 17 }, (_, k) => P.segment(V(-4.0 + k * 0.5, -2.32, 0), V(-4.0 + k * 0.5, -2.08, 0), 0.005)))],
      [0.01, 1.6, ROLE.clignote, P.choix([P.boule(V(-1.6, -2.2, 0), 0.06), P.boule(V(1.8, -2.2, 0), 0.06)])],
      [0.05, 0.3, 0, P.sol(-2.6, 6)],
    ];
    return { pieces, poussiere };
  },

  standardiste: () => {
    const n = L.standardiste, pieces = [
      [0.06, 1.15, 0, telephone(n.telephone, 1.0, 2.0)],
      [0.03, 0.8, ROLE.clignote, P.choix([0.35, 0.6, 0.85].map((R) => P.arc(V(n.telephone.x + 0.3, 0, 0.2), R, -0.7, 0.7)))],
      [0.16, 1.2, ROLE.onde, P.barres(-1.75, 1.05, 34, 1.9, 0, 2.2)],
      [0.025, 0.55, 0, P.boule(V(-0.35, 0, -0.5), 0.55, 0.3)],
      [0.08, 1.3, 0, P.choix(FONCTIONS.map((k) => P.cadre(n[k], 0.34, 0.34, 0.08)))],
      [0.02, 1.5, 0, P.choix(FONCTIONS.map((k) => P.boule(n[k], 0.05)))],
      [0.05, 0.5, 0, P.choix(FONCTIONS.map((k) => P.courbe(n.sortieLucie, V(1.7, n[k].y * 0.6, 0.05), V(n[k].x - 0.17, n[k].y, 0.1), 0.008)))],
      [0.04, 1.1, 0, P.choix([P.grille(n.agenda, 4, 3, 0.2, 0.17), P.cadre(n.sms, 0.62, 0.36, 0.12), P.segment(V(n.sms.x - 0.12, n.sms.y - 0.18, 0), V(n.sms.x - 0.22, n.sms.y - 0.3, 0), 0.006),
        P.segment(V(n.alerte.x - 0.3, n.alerte.y - 0.22, 0), V(n.alerte.x + 0.3, n.alerte.y - 0.22, 0), 0.006), P.segment(V(n.alerte.x - 0.3, n.alerte.y - 0.22, 0), V(n.alerte.x, n.alerte.y + 0.3, 0), 0.006), P.segment(V(n.alerte.x + 0.3, n.alerte.y - 0.22, 0), V(n.alerte.x, n.alerte.y + 0.3, 0), 0.006)])],
      [0.035, 0.45, 0, P.choix([['verifier', 'agenda'], ['reserver', 'agenda'], ['reserver', 'sms'], ['deplacer', 'agenda'], ['annuler', 'agenda'], ['urgence', 'alerte'], ['trouver', 'agenda']].map(([a, b]) => P.segment(V(n[a].x + 0.17, n[a].y, 0.1), V(n[b].x - 0.4, n[b].y, 0), 0.007)))],
      [0.02, 0.45, 0, P.segment(V(n.telephone.x + 0.5, 0, 0.2), V(-1.75, 0, 0), 0.008)],
      [0.05, 0.3, 0, P.sol(-2.6, 6)],
    ];
    return { pieces, poussiere };
  },

  sms: (e) => {
    const n = L.sms, t = n.telephone, pieces = [
      [0.075, 1.15, 0, telephone(t, 1.5, 3.0)],
      [0.06, 0.95, 0, P.choix([P.cadre(V(t.x - 0.18, 0.95, 0.2), 1.0, 0.36, 0.14), P.cadre(V(t.x + 0.28, 0.42, 0.2), 0.7, 0.3, 0.12), P.cadre(V(t.x - 0.13, -0.22, 0.2), 1.1, 0.56, 0.16), P.cadre(V(t.x + 0.32, -0.92, 0.2), 0.56, 0.3, 0.12)])],
      [0.02, 0.6, 0, P.choix([P.plein(V(t.x - 0.18, 0.95, 0.2), 0.8, 0.16), P.plein(V(t.x - 0.13, -0.22, 0.2), 0.9, 0.36)])],
      [0.1, 0.75, 0, P.grille(n.calendrier, CAL.cols, CAL.rows, CAL.cw, CAL.ch)],
      [0.02, 0.9, 0, P.segment(V(CAL.x0, 1.32, 0), V(CAL.x0 + CAL.cols * CAL.cw, 1.32, 0), 0.01)],
      [0.07, 1.8, ROLE.clignote, P.choix([n.creneau1, n.creneau2, n.creneau3].map((c) => P.plein(c, CAL.cw * 0.8, CAL.ch * 0.72, null, 0.01)))],
      [0.03, 1.5, ROLE.souffle, P.boule(n.ia, 0.2)],
      [0.01, 0.9, 0, P.anneau(n.ia, 0.36, Y, 0.008)],
      [0.035, 0.45, 0, P.choix([n.creneau1, n.creneau2, n.creneau3].map((c) => P.courbe(V(t.x + 0.75, 0.3, 0.2), V((t.x + c.x) / 2, 1.9, 0.3), c, 0.008)).concat([P.segment(V(t.x + 0.4, 1.2, 0.2), n.ia, 0.008)]))],
      [0.085, 1.25, 0, P.texte(e.sms, n.mots, 0.4)],
      [0.05, 0.3, 0, P.sol(-2.6, 6)],
    ];
    return { pieces, poussiere };
  },

  devis: (e) => {
    const n = L.devis, d = n.document, pieces = [
      [0.025, 0.9, 0, P.cadre(n.demande, 0.95, 0.5, 0.16)],
      [0.01, 0.6, 0, P.choix([0, 1].map((k) => P.segment(V(n.demande.x - 0.3, n.demande.y + 0.08 - k * 0.15, 0), V(n.demande.x + 0.3 - k * 0.2, n.demande.y + 0.08 - k * 0.15, 0), 0.006)))],
      [0.075, 0.85, 0, P.grille(n.grille, 4, 7, 0.4, 0.3, [0, 0.38, 0])],
      [0.025, 1.5, ROLE.souffle, P.boule(n.ia, 0.18)],
      [0.01, 0.9, 0, P.anneau(n.ia, 0.32, Y, 0.008)],
      [0.06, 1.1, 0, P.cadre(d, 2.2, 3.0, 0.06)],
      [0.02, 1.0, 0, P.plein(V(d.x - 0.5, d.y + 1.15, d.z), 0.8, 0.22)],
      [0.07, 0.9, ROLE.scan, P.choix(Array.from({ length: 7 }, (_, k) => P.segment(V(d.x - 0.9, d.y + 0.85 - k * 0.27, d.z), V(d.x + 0.1 - (k % 3) * 0.18, d.y + 0.85 - k * 0.27, d.z), 0.007)))],
      [0.04, 1.25, 0, P.choix(Array.from({ length: 7 }, (_, k) => P.segment(V(d.x + 0.42, d.y + 0.85 - k * 0.27, d.z), V(d.x + 0.86, d.y + 0.85 - k * 0.27, d.z), 0.007)))],
      [0.02, 1.6, 0, P.segment(V(d.x - 0.1, d.y - 1.05, d.z), V(d.x + 0.86, d.y - 1.05, d.z), 0.014)],
      [0.04, 0.42, 0, P.choix(Array.from({ length: 7 }, (_, k) => P.courbe(V(n.grille.x + 0.7, n.grille.y + 0.9 - k * 0.3, n.grille.z + 0.2), V(-1.4, 0.6 - k * 0.1, 0.6), V(d.x - 1.1, d.y + 0.85 - k * 0.27, d.z), 0.007)))],
      [0.015, 0.45, 0, P.choix([P.segment(n.demande, n.ia, 0.008, 0.2), P.segment(n.ia, V(n.grille.x, n.grille.y + 1.1, n.grille.z), 0.008)])],
      [0.04, 1.1, 0, P.choix([P.anneau(n.horloge, 0.75, V(0, 0, 1), 0.01), P.anneau(n.horloge, 0.75, V(0, 0, 1), 0.01), ...Array.from({ length: 12 }, (_, k) => { const a = (k / 12) * TAU; return P.segment(V(n.horloge.x + Math.cos(a) * 0.6, n.horloge.y + Math.sin(a) * 0.6, 0), V(n.horloge.x + Math.cos(a) * 0.7, n.horloge.y + Math.sin(a) * 0.7, 0), 0.005); }),
        P.segment(n.horloge, V(n.horloge.x + 0.18, n.horloge.y + 0.5, 0), 0.01)])],
      [0.08, 1.3, 0, P.texte(e.devis, V(n.horloge.x - 0.06, n.horloge.y - 1.22, 0), 0.62)],
      [0.015, 1.4, 0, P.boule(n.responsable, 0.13)],
      [0.01, 0.45, 0, P.segment(V(d.x + 0.9, d.y + 1.4, d.z), n.responsable, 0.008)],
      [0.05, 0.3, 0, P.sol(-2.6, 6)],
    ];
    return { pieces, poussiere };
  },

  aiguilleur: (e) => {
    const n = L.aiguilleur, re = hasard(32);
    const centres = Array.from({ length: 26 }, () => V(FLUX.x0 + re() * FLUX.long, (re() - 0.5) * 0.95, (re() - 0.5) * 1.0));
    const pieces = [
      [0.2, 1.1, ROLE.flux, P.choix(centres.map((c) => enveloppe(c, 0.34, 0.22)))],
      [0.02, 0.8, 0, P.boite(n.boite, 0.7, 0.5, 0.6)],
      [0.05, 1.5, 0, P.octaedre(n.prisme, 0.75, 0.01)],
      [0.025, 1.9, ROLE.souffle, P.boule(n.prisme, 0.17)],
      [0.07, 0.6, 0, P.choix(DEST_AIG.map((c) => P.courbe(V(0.7, 0, 0), V(2.0, c.y * 0.35, c.z), V(c.x - 0.25, c.y, c.z), 0.008)))],
      [0.05, 1.3, 0, P.choix(DEST_AIG.slice(0, 3).map((c) => noeud(c, 0.13)))],
      [0.03, 1.7, ROLE.clignote, noeud(n.urgence, 0.15)],
      [0.02, 1.2, 0, noeud(n.doute, 0.13)],
      [0.12, 1.3, 0, P.texte(e.aiguilleur, n.texte, 1.15)],
      [0.05, 0.3, 0, P.sol(-2.6, 6)],
    ];
    return { pieces, poussiere };
  },

  rapport: (e) => {
    const n = L.rapport, H = [1.45, 1.85, 1.3, 2.15, 1.65, 1.95], base = -1.75, xk = (k) => -2.55 + k * 0.78;
    const pieces = [
      [0.035, 0.85, 0, P.choix([0, 1, 2].map((k) => P.cadre(V(n.fichier.x + k * 0.09, n.fichier.y + k * 0.09, -k * 0.09), 0.78, 1.02, 0.04)))],
      [0.12, 1.1, 0, P.choix(H.map((h, k) => P.boite(V(xk(k), base + h / 2, 0), 0.42, h, 0.42)))],
      [0.06, 0.55, ROLE.scan, P.choix(H.map((h, k) => P.plein(V(xk(k), base + h / 2, 0.21), 0.42, h)))],
      [0.035, 0.55, ROLE.clignote, P.boite(V(xk(3), base + 3.75 / 2, 0), 0.42, 3.75, 0.42)],
      [0.025, 0.4, 0, P.choix([P.segment(V(-3.0, base, 0), V(1.8, base, 0), 0.006), P.segment(V(-3.0, base, 0), V(-3.0, 2.3, 0), 0.006)])],
      [0.1, 1.45, 0, P.texte(e.verite, n.verite, 1.05)],
      [0.05, 0.32, 0, P.texte(e.faux, n.faux, 0.72)],
      [0.012, 1.3, 0, P.segment(V(2.5, 2.15, -0.2), V(4.2, 2.15, -0.2), 0.008)],
      [0.06, 1.35, 0, P.choix(Array.from({ length: 18 }, (_, k) => P.coche(V(-2.75 + k * 0.4, -2.3, 0), 0.16)))],
      [0.02, 0.45, 0, P.segment(V(n.fichier.x + 0.5, n.fichier.y, 0), V(-3.0, 0, 0), 0.008)],
      [0.05, 0.3, 0, P.sol(-2.6, 6)],
    ];
    return { pieces, poussiere };
  },

  doublons: (e) => {
    const n = L.doublons, G = 100, E = 3.6, pas = (2 * E) / G, y = n.grille.y, rd = hasard(800);
    const dup = new Set(); while (dup.size < 800) dup.add(Math.floor(rd() * G * G));
    const listeDup = [...dup];
    const cellule = (k, r, o) => o.set(-E + ((k % G) + 0.5) * pas + gauss(r) * 0.008, y + gauss(r) * 0.006, -E + (Math.floor(k / G) + 0.5) * pas + gauss(r) * 0.008);
    const outils = ['hubspot', 'zoho', 'sheets', 'agenda'];
    const pieces = [
      [0.36, 0.72, ROLE.scanX, (r, o) => { let k; do k = Math.floor(r() * G * G); while (dup.has(k)); cellule(k, r, o); }],
      [0.04, 1.9, ROLE.clignote, (r, o) => cellule(listeDup[Math.floor(r() * listeDup.length)], r, o)],
      [0.02, 0.6, 0, P.cadre(V(0, y, 0), 2 * E + 0.2, 2 * E + 0.2, 0.1, [-Math.PI / 2, 0, 0])],
      [0.025, 1.7, ROLE.souffle, P.boule(n.hub, 0.22)],
      [0.01, 1.0, 0, P.anneau(n.hub, 0.42, Y, 0.01)],
      [0.06, 1.3, 0, P.choix(outils.map((k) => noeud(n[k], 0.16)))],
      [0.035, 0.5, 0, P.choix(outils.map((k) => P.segment(n.hub, n[k], 0.008, 0.35)))],
      [0.02, 0.4, 0, P.segment(n.hub, V(0, y, 0), 0.008)],
      [0.1, 1.35, 0, P.texte(e.doublons, V(-1.7, y, 4.2), 1.3, [-Math.PI / 2, 0, 0], 0.01)],
      [0.04, 0.28, 0, P.sol(-2.6, 6.5)],
    ];
    return { pieces, poussiere };
  },

  atelier: () => {
    const c = L.atelier.centre;
    const bras = (r, o) => {
      const rr = 0.7 + Math.pow(r(), 1.5) * 8.6, b = Math.floor(r() * 3);
      const a = (b / 3) * TAU + Math.log(rr) * 2.1 + gauss(r) * (0.36 / Math.pow(rr, 0.25));
      o.set(Math.cos(a) * rr, gauss(r) * 0.07 * (1 + 1.6 / (rr + 0.4)), Math.sin(a) * rr).add(c);
    };
    return {
      pieces: [
        [0.56, 0.85, ROLE.galaxie, bras],
        [0.08, 1.5, ROLE.galaxie, (r, o) => { dirAlea(r, o); o.multiplyScalar(Math.pow(r(), 1.6) * 0.95); o.y *= 0.45; o.add(c); }],
        [0.1, 0.3, ROLE.galaxie, P.disque(c, 0.5, 9.5, null, 0.12)],
      ],
      poussiere: poussiereLoin,
    };
  },

  ecran: () => {
    const W = 5.2, H = 3.2, galbe = (x) => -0.32 * (x / (W / 2)) ** 2;
    const contour = (r) => {
      const p = r() * 2 * (W + H);
      return [p < W ? p : p < W + H ? W : p < 2 * W + H ? 2 * W + H - p : 0, p < W ? 0 : p < W + H ? p - W : p < 2 * W + H ? H : 2 * (W + H) - p];
    };
    return {
      pieces: [
        [0.5, 1.0, 0, (r, o) => { let [x, y] = contour(r); x -= W / 2; y -= H / 2; x += gauss(r) * 0.012; y += gauss(r) * 0.012; o.set(x, y, galbe(x) + gauss(r) * 0.01); }],
        [0.12, 0.9, 0, (r, o) => { const x = (r() - 0.5) * W; o.set(x, H / 2 - 0.22, galbe(x)); }],
        [0.27, 0.35, 0, (r, o) => { const x = (r() - 0.5) * W; o.set(x, (r() - 0.5) * H, galbe(x) - 0.04); }],
        [0.11, 1.0, 0, (r, o) => {
          const pw = 1.05, ph = 2.1; let x, y;
          if (r() < 0.55) { const p = r() * 2 * (pw + ph); x = p < pw ? p : p < pw + ph ? pw : p < 2 * pw + ph ? 2 * pw + ph - p : 0; y = p < pw ? 0 : p < pw + ph ? p - pw : p < 2 * pw + ph ? ph : 2 * (pw + ph) - p; }
          else { x = 0.12 + r() * (pw - 0.24); y = (Math.floor(r() * 9) / 9) * (ph - 0.4) + 0.2; }
          o.set(x - pw / 2 + 3.15, y - ph / 2 - 0.65, 1.35 + gauss(r) * 0.01);
        }],
      ],
      poussiere,
    };
  },

  pellicule: () => {
    const HEL = { r: 2.6, tours: 4.6, z0: 5.5, long: 31, larg: 1.25 };
    const place = (u, v, o) => { const a = u * HEL.tours * TAU; o.set(Math.cos(a) * (HEL.r + v * 0.12), Math.sin(a) * (HEL.r + v * 0.12), HEL.z0 - u * HEL.long + v * HEL.larg * 0.55); };
    const gen = (r, o) => {
      const u = r(), s = r();
      if (s < 0.42) return place(u, r() < 0.5 ? -0.5 : 0.5, o);
      if (s < 0.66) { if ((u * 700) % 1 > 0.55) return gen(r, o); return place(u, (r() < 0.5 ? -0.41 : 0.41) + gauss(r) * 0.02, o); }
      if (s < 0.8) return place(Math.round(u * 100) / 100, (r() - 0.5) * 0.64, o);
      place(u, (r() - 0.5) * 0.64 * (r() < 0.5 ? 1 : 0.3), o);
    };
    return { pieces: [[1, 1.0, 0, gen]], poussiere };
  },

  horizon: () => {
    const ax = new THREE.Vector3(1, 0, 0);
    return {
      pieces: [
        [0.3, 1.1, ROLE.souffle, (r, o) => { P.sphereRelief(V(), 2.05)(r, o); o.multiplyScalar(0.48); }],
        [0.7, 0.95, ROLE.orbite, (r, o) => {
          const a = r() * TAU, b = r();
          const rr = b < 0.55 ? 2.0 + Math.pow(r(), 0.7) * 1.0 : b < 0.8 ? 3.2 + r() * 0.22 : b < 0.9 ? 3.85 + r() * 0.07 : 4.4 + r() * 2.6;
          o.set(Math.cos(a) * rr, gauss(r) * (b < 0.9 ? 0.02 : 0.3), Math.sin(a) * rr).applyAxisAngle(ax, 0.22);
        }],
      ],
      poussiere,
    };
  },
};

export const ORDRE_FORMES = ['logo', 'sphere', 'rhonda', 'radar', 'eclaireur', 'guichet', 'doublage', 'standardiste', 'sms', 'devis', 'aiguilleur', 'rapport', 'doublons', 'atelier', 'ecran', 'pellicule', 'horizon'];

// en rendant la main tous les 512 points : qui verse décide s'il va jusqu'au bout ou s'il s'arrête un instant
function* verser(N, { pieces, poussiere: pous }, r, data, decalage) {
  let total = 0;
  const cumul = pieces.map((p) => (total += p[0]));
  const o = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    const x = (i * 0.6180339887498949) % 1;
    let lo = 0, hi = cumul.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (x < cumul[m]) hi = m; else lo = m + 1; }
    let lum, role;
    if (lo < pieces.length) { const pc = pieces[lo]; pc[3](r, o); lum = pc[1]; role = pc[2]; }
    else { pous(r, o); lum = 0.24; role = 0; }
    const j = (decalage + i) * 4;
    data[j] = o.x; data[j + 1] = o.y; data[j + 2] = o.z; data[j + 3] = role * 4 + Math.min(lum, 3.95);
    if ((i & 511) === 511) yield;
  }
}

// Les textes en particules, relevés au moment où une forme en a besoin
const TEXTES = { radar: '74 → 34', aiguilleur: '32/32', doublons: '100 %', devis: '< 1 min', verite: '−2,2 %', faux: '+47 %', sms: 'OUI · DEPLACER · ANNULER', guichet: 'T-2026-0004' };

// Toutes les formes tiennent dans une seule texture (une forme toutes les « lignes » lignes). On en réserve la place, vide ; le film n'attend que ses deux premières,
// et les autres se calculent par petites tranches pendant qu'on lit le nom. Chacune part vers la carte graphique dès qu'elle est prête :
// envoyées toutes ensemble (dix-neuf mégaoctets), elles figeaient la première image près d'une seconde.
export function reserverFormes(lignes) {
  const N = COLONNES * lignes, taille = N * 4, data = new Float32Array(taille * ORDRE_FORMES.length), index = Object.fromEntries(ORDRE_FORMES.map((n, k) => [n, k]));
  const image = (valeurs, hauteur) => new THREE.DataTexture(valeurs, COLONNES, hauteur, THREE.RGBAFormat, THREE.FloatType), tex = image(data, lignes * ORDRE_FORMES.length); tex.needsUpdate = true;
  const etat = ORDRE_FORMES.map(() => null), faites = new Set(), ech = {}; let file = [], rendu = null;
  for (const [cle, texte] of Object.entries(TEXTES)) { let releve = null; Object.defineProperty(ech, cle, { get: () => (releve ??= relever(texte)) }); }
  const debuter = (k) => (etat[k] ??= verser(N, FORMES[ORDRE_FORMES[k]](ech), hasard(1000 + k * 7919), data, k * N));
  function finir(k) {
    faites.add(k); etat[k] = true; formes.completes = faites.size === ORDRE_FORMES.length;
    if (!rendu) return;
    // l'envoi direct : la copie de three.js interroge d'abord la carte graphique, et la page s'arrête jusqu'à sa réponse
    const gl = rendu.getContext(); rendu.state.bindTexture(gl.TEXTURE_2D, rendu.properties.get(tex).__webglTexture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, k * lignes, COLONNES, lignes, gl.RGBA, gl.FLOAT, data, k * taille); rendu.state.unbindTexture();
  }
  const formes = {
    tex, N, index, completes: false,
    // les formes demandées, tout de suite. Avec un moteur de rendu, chacune part aussitôt vers la carte graphique ; sans, elles partiront ensemble à la première image
    async construire(noms = ORDRE_FORMES, moteur = null, progression = () => {}) {
      await Promise.all(['500 200px Clash', '500 200px Switzer'].map((f) => document.fonts.load(f).catch(() => {})));
      ech.vx ??= await echantillonnerImage('/media/vx.svg');
      if (moteur && !rendu) { rendu = moteur; tex.source.dataReady = false; rendu.initTexture(tex); tex.source.dataReady = true; } // la place seulement, sans les données
      for (const [i, nom] of noms.entries()) { formes.assurer(index[nom]); progression((i + 1) / noms.length); await new Promise((ok) => setTimeout(ok, 0)); }
      return formes;
    },
    // l'ordre des suivantes : à partir de la salle où l'on se trouve
    ensuite(depuis) { file = ORDRE_FORMES.map((_, i) => (depuis + i) % ORDRE_FORMES.length); },
    // quelques millisecondes de travail, à chaque image du film
    avancer(ms) {
      const fin = performance.now() + ms;
      while (file.length && performance.now() < fin) { const k = file[0]; if (faites.has(k)) { file.shift(); continue; } if (debuter(k).next().done) { finir(k); return; } }
    },
    // l'image a besoin de cette forme maintenant : si elle manque encore, elle se termine sur-le-champ
    assurer(k) { if (k === undefined || faites.has(k)) return; const g = debuter(k); while (!g.next().done); finir(k); },
  };
  return formes;
}
export const construireFormes = (lignes, progression) => reserverFormes(lignes).construire(ORDRE_FORMES, null, progression);
