// La caméra de cinéma : dix-sept plans, chacun avec son mouvement (orbite, grue, bras robot, effet Vertigo…),
// reliés par des transitions en courbes de Hermite qui gardent l'élan du plan précédent.
import * as THREE from 'three';
import { PLANS } from './contenu.js';
import { LIEUX } from './formes.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const Y = V(0, 1, 0);
const { lerp, clamp } = THREE.MathUtils;
const lisse = (x) => x * x * (3 - 2 * x);
const tresLisse = (x) => x * x * x * (x * (x * 6 - 15) + 10);
const lv = (a, b, t) => a.clone().lerp(b, t);
const bezier = (a, b, c, t) => a.clone().multiplyScalar((1 - t) ** 2).addScaledVector(b, 2 * (1 - t) * t).addScaledVector(c, t * t);

// ---------------------------------------------------------------- le découpage du défilement (en hauteurs d'écran)
export const DUREES = PLANS.map((p) => ({ pose: { encaisse: 1.15, atelier: 1.2, 'films-2': 1.5 }[p.id] ?? 0.75, trans: 0.6 }));
export const DEBUTS = [];
let cumul = 0;
PLANS.forEach((p, k) => { DEBUTS.push(cumul); cumul += DUREES[k].pose + (k < PLANS.length - 1 ? DUREES[k].trans : 0); });
export const TOTAL = cumul;

export function segment(s) {
  s = clamp(s, 0, TOTAL);
  const dernier = PLANS.length - 1;
  let k = dernier;
  for (let i = 0; i < dernier; i++) if (s < DEBUTS[i + 1]) { k = i; break; }
  const r = s - DEBUTS[k];
  if (k === dernier || r <= DUREES[k].pose) return { k, enPose: true, u: clamp(r / DUREES[k].pose, 0, 1), v: 0 };
  return { k, enPose: false, u: 1, v: clamp((r - DUREES[k].pose) / DUREES[k].trans, 0, 1) };
}

// ---------------------------------------------------------------- les poses : u va de 0 à 1 pendant le plan
// p : position, c : point visé, fov : focale verticale, decal : part du décalage d'objectif (texte à gauche),
// ouv : ouverture (profondeur de champ), foyer : distance de mise au point
const POSES = {
  ouverture: (u) => ({ p: lv(V(0.3, 0.25, 10.2), V(0.1, 0.1, 8.9), lisse(u)), c: V(0, 0, 0), fov: 38, ouv: 0.35 }),
  encaisse: (u) => { const a = 0.5 + u * Math.PI * 2; return { p: V(Math.sin(a) * 10.8, 3.4 - 0.9 * u, Math.cos(a) * 10.8), c: V(0, 0.9, 0), fov: 39, ouv: 0.9 }; },
  radar: (u) => ({ p: lv(V(3.4, -0.25, 9.6), V(2.3, 7.2, 7.3), lisse(u)), c: lv(V(0, 0.3, 0), V(0, -0.6, 0), lisse(u)), fov: 40, ouv: 0.7 }),
  eclaireur: (u) => ({ p: bezier(V(-4, 2.4, 8.6), V(1, 3.2, 10.6), V(4.2, 0.8, 8.8), u), c: lv(V(-0.6, 0.2, 0), V(0.6, 0, 0), u), fov: 40, roulis: lerp(-0.05, 0.035, u), ouv: 0.8 }),
  guichet: (u) => ({ p: lv(V(1.6, 1.3, 12.0), V(-0.3, 0.55, 9.6), lisse(u)), c: lv(V(0.5, 0.2, 0), V(-0.4, 0.1, 0), lisse(u)), fov: 40, ouv: 0.8 }),
  doublage: (u) => ({ p: lv(V(-3.2, 0.9, 10.8), V(2.6, 0.7, 10.8), u), c: lv(V(-1.4, 0, 0), V(1.2, 0, 0), u), fov: 42, ouv: 0.6 }),
  standardiste: (u) => ({ p: lv(V(0.9, 0.6, 12.2), V(0.5, 0.3, 9.9), lisse(u)), c: V(0.3, 0, 0), fov: 42, ouv: 0.7 }),
  sms: (u) => { const a = lerp(-0.42, 0.32, u); return { p: V(0.4 + Math.sin(a) * 10.2, 1.0, Math.cos(a) * 10.2), c: V(0.4, 0, 0), fov: 40, ouv: 0.8 }; },
  devis: (u) => {
    const p = lv(V(-0.4, 0.7, 9.8), V(0.5, 0.45, 9.2), u), f = lisse(clamp((u - 0.25) / 0.5, 0, 1));
    return { p, c: lv(V(-1.6, 0, 0), V(0.2, 0, 0), u), fov: 40, ouv: 1.3, foyer: lerp(p.distanceTo(LIEUX.devis.grille), p.distanceTo(LIEUX.devis.document), f) };
  },
  aiguilleur: (u) => ({ p: lv(V(-2.2, 1, 9.8), V(1.6, 0.6, 9.8), u), c: lv(V(-2.4, 0, 0), V(1.6, 0, 0), u), fov: 42, ouv: 0.7 }),
  rapport: (u) => ({ p: lv(V(0.6, -2.1, 9.2), V(0.2, -0.9, 8.7), lisse(u)), c: V(0.3, 0.4, 0), fov: 42, ouv: 0.8 }),
  doublons: (u) => ({ p: lv(V(0, 7.5, 8.6), V(0, 12.4, 1.2), lisse(u)), c: V(0, -1, 0.3), fov: 42, roulis: lerp(0, 0.35, lisse(u)), ouv: 0.6 }),
  atelier: (u) => { const a = 0.4 + u * Math.PI * 2; return { p: V(0, 1.25, 0), c: V(Math.sin(a) * 5.9, 0.75, Math.cos(a) * 5.9), fov: 52, decal: 0, ouv: 0.9, foyer: 5.9 }; },
  sites: (u) => ({ p: lv(V(5.6, -2.3, 8.4), V(4.6, -1.6, 7.6), lisse(u)), c: V(0.2, 0.1, 0), fov: 36, ouv: 0.6 }),
  films: (u) => {
    const z = lerp(14.5, 9.0, lisse(u));
    return { p: V(0.5, 0.35, z), c: V(0.4, 0.2, -8), fov: Math.min(95, THREE.MathUtils.radToDeg(2 * Math.atan(3.4 / (z - 5.5)))), decal: 0.6, ouv: 0.5 };
  },
  'films-2': (u) => {
    const p = V(0.2 + 0.35 * Math.sin(u * 5.3), 0.25 * Math.cos(u * 4.1), lerp(2.5, -21, u));
    return { p, c: p.clone().add(V(0.5 + 0.3 * Math.sin(u * 3), 0.05, -6)), fov: 74, roulis: 0.22 * Math.sin(u * 6.3), decal: 0, ouv: 0.7, foyer: 3.2 };
  },
  epilogue: (u) => ({ p: lv(V(1.15, -0.3, 12.7), V(0.24, 0.0, 11.5), lisse(u)), c: V(0, 0, 0), fov: 40, decal: 0.74, ouv: 0.35 }),
};

function pose(k, u) {
  const r = POSES[PLANS[k].id](clamp(u, 0, 1));
  return { p: r.p, c: r.c, fov: r.fov, roulis: r.roulis ?? 0, decal: r.decal ?? 1, ouv: r.ouv ?? 0.6, foyer: r.foyer ?? r.p.distanceTo(r.c) };
}
function derivee(k, u) {
  const a = clamp(u - 0.01, 0, 1), b = clamp(u + 0.01, 0, 1), A = pose(k, a), B = pose(k, b);
  return { p: B.p.sub(A.p).divideScalar(b - a), c: B.c.sub(A.c).divideScalar(b - a) };
}
const hermite = (a, ma, b, mb, v) => {
  const v2 = v * v, v3 = v2 * v;
  return a.clone().multiplyScalar(2 * v3 - 3 * v2 + 1).addScaledVector(ma, v3 - 2 * v2 + v).addScaledVector(b, -2 * v3 + 3 * v2).addScaledVector(mb, v3 - v2);
};

// Le cadrage d'un dossier ouvert : la salle reste vivante à droite du texte, la caméra dérive lentement autour d'elle.
export function cadrageDossier(k, t) {
  const id = PLANS[k].id;
  const u = id === 'atelier' ? (t * 0.008) % 1 : id === 'films' ? 0.78 + 0.08 * Math.sin(t * 0.05) : 0.5 + 0.18 * Math.sin(t * 0.045);
  const b = pose(k, u);
  if (id !== 'atelier' && id !== 'films') b.p = b.c.clone().add(b.p.clone().sub(b.c).applyAxisAngle(Y, 0.16 * Math.sin(t * 0.07)));
  return { ...b, decal: 1, roulis: b.roulis * 0.5, noir: 0 };
}

// Le cadrage pour un instant du défilement. Les transitions spéciales :
// « zoom » (zoom éclair, creux de focale), « tour » (panoramique filé à 360°), « coupe » (coupe franche au noir).
export function cadrage({ k, enPose, u, v }) {
  if (enPose) return { ...pose(k, u), noir: 0 };
  const A = pose(k, 1), B = pose(k + 1, 0), dA = derivee(k, 1), dB = derivee(k + 1, 0);
  const mA = DUREES[k].trans / DUREES[k].pose, mB = DUREES[k].trans / DUREES[k + 1].pose;
  const entree = PLANS[k + 1].entree, w = tresLisse(v);
  let p, c, noir = 0;
  if (entree === 'coupe') {
    if (v < 0.5) { p = A.p.clone().addScaledVector(dA.p, mA * v * 1.6); c = A.c.clone().addScaledVector(dA.c, mA * v * 1.6); }
    else { p = B.p.clone().addScaledVector(dB.p, -mB * (1 - v) * 1.2); c = B.c.clone().addScaledVector(dB.c, -mB * (1 - v) * 1.2); }
    noir = clamp((0.2 - Math.abs(v - 0.5)) / 0.14, 0, 1); // le noir tient un instant : c'est là que la scène suivante répète en coulisses
  } else {
    p = hermite(A.p, dA.p.multiplyScalar(mA), B.p, dB.p.multiplyScalar(mB), v);
    c = hermite(A.c, dA.c.multiplyScalar(mA), B.c, dB.c.multiplyScalar(mB), v);
    // la caméra contourne le cœur de la métamorphose au lieu de le traverser (sauf pour entrer dans la pellicule)
    const r = p.length(), R = 4.2;
    if (r < R && PLANS[k].id !== 'films') p.addScaledVector(p.clone().add(V(0.01, 0.4, 0.9)).normalize(), (R - r) * Math.sin(Math.PI * v));
  }
  let fov = lerp(A.fov, B.fov, w);
  if (entree === 'zoom') fov *= 1 - 0.62 * Math.pow(Math.sin(Math.PI * v), 3);
  if (entree === 'tour') c = p.clone().add(c.clone().sub(p).applyAxisAngle(Y, Math.PI * 2 * tresLisse(v)));
  return { p, c, fov, roulis: lerp(A.roulis, B.roulis, w), decal: lerp(A.decal, B.decal, w), ouv: lerp(A.ouv, B.ouv, w), foyer: lerp(A.foyer, B.foyer, w), noir };
}
