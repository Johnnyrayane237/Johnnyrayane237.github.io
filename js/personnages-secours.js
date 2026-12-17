// Les personnages de secours, modélisés en code : ils prennent la place de ceux de js/personnages.js si les modèles
// sculptés ne peuvent pas être chargés (navigateur ancien, réseau coupé). Même interface : preparer, FABRIQUE, ANIMER.
//   rhonda : la cheffe d'orchestre, en porcelaine, ceinte d'un anneau de planète ;
//   agent  : le veilleur, une coupole d'observatoire dont la lentille est le regard ;
//   code   : l'astrolabe, des anneaux gradués autour d'un cristal menthe, sans visage (c'est un mécanisme) ;
//   humain : un buste de verre soufflé, une constellation à l'intérieur.
// Chaque personnage est construit dans un repère de hauteur 1 ; js/robots.js le place, le met à l'échelle et l'anime.
import * as THREE from 'three';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const V2 = (x, y) => new THREE.Vector2(x, y);
export const C = { bleu: 0x2f80ff, clair: 0x8db8ff, glace: 0xcfe0ff, blanc: 0xeef4ff, menthe: 0x5cf2b8 };
export const vif = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k);
export const additif = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
const PI = Math.PI, TAU = PI * 2;

// ---- le studio : une carte d'environnement rendue une fois, pensée pour la laque et la porcelaine
// (une grande boîte à lumière au plafond, deux rubans latéraux, un liseré d'horizon)
export function studio(rendu) {
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x01030a);
  const boite = (w, h, couleur, k, pos) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: vif(couleur, k), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m);
  };
  boite(6.5, 2.6, C.blanc, 3.4, [0.6, 6, 3.2]);
  boite(1.1, 7, C.bleu, 5.2, [-6, 0.4, 0.6]);
  boite(0.7, 6, C.glace, 3.4, [5.4, 0.8, 3.2]);
  boite(1.4, 6, C.bleu, 3.6, [5.2, 0.4, -3.4]);
  boite(12, 0.28, C.clair, 5.5, [0, 0.5, -6]);
  boite(14, 14, 0x081a40, 1, [0, -6, 0]);
  const pm = new THREE.PMREMGenerator(rendu);
  const env = pm.fromScene(s, 0.012).texture;
  pm.dispose();
  s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  return env;
}

// ================================================================ outils de modélisation
// plusieurs pièces de même matière réunies en une seule : un seul appel de dessin par matière
function souder(pieces) {
  const pos = [], nor = [], uv = [], idx = [];
  for (const p of pieces) {
    const g = p.geo || p, m = p.mat;
    const src = g.clone();
    if (m) src.applyMatrix4(m);
    const base = pos.length / 3, P = src.attributes.position, N = src.attributes.normal, U = src.attributes.uv;
    for (let i = 0; i < P.count; i++) {
      pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i));
      uv.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0);
    }
    const retourne = m && m.determinant() < 0;
    const I = src.index ? Array.from(src.index.array) : Array.from({ length: P.count }, (_, i) => i);
    for (let i = 0; i < I.length; i += 3) idx.push(base + I[i], base + I[i + (retourne ? 2 : 1)], base + I[i + (retourne ? 1 : 2)]);
    src.dispose();
  }
  const r = new THREE.BufferGeometry();
  r.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  r.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  r.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  r.setIndex(idx);
  return r;
}
const pose = (p = [0, 0, 0], r = [0, 0, 0], e = [1, 1, 1]) => new THREE.Matrix4().compose(V3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), V3(...e));

// un profil tourné, dont les angles sont adoucis pour accrocher la lumière
function tourner(points, segments = 56, rayon = 0.012, pas = 5) {
  if (points[0][1] > points[points.length - 1][1]) points = [...points].reverse(); // de bas en haut : les faces regardent vers l'extérieur
  const res = [];
  points.forEach(([x, y, dur], i) => {
    const a = points[i - 1], b = points[i + 1], p = V2(x, y);
    if (!a || !b || dur) { res.push(p); return; }
    const va = V2(a[0] - x, a[1] - y), vb = V2(b[0] - x, b[1] - y);
    const q = Math.min(rayon, va.length() * 0.45, vb.length() * 0.45);
    va.setLength(q); vb.setLength(q);
    const d = p.clone().add(va), f = p.clone().add(vb);
    for (let k = 0; k <= pas; k++) { const t = k / pas, u = 1 - t; res.push(V2(u * u * d.x + 2 * u * t * x + t * t * f.x, u * u * d.y + 2 * u * t * y + t * t * f.y)); }
  });
  return new THREE.LatheGeometry(res, segments);
}
// un anneau à section rectangulaire chanfreinée (astrolabe, couronne, anneau de planète)
function bague(rInt, rExt, epaisseur, segments = 96, ch = 0.004) {
  const e = epaisseur / 2;
  const pts = [[rInt, -e + ch], [rInt + ch, -e], [rExt - ch, -e], [rExt, -e + ch], [rExt, e - ch], [rExt - ch, e], [rInt + ch, e], [rInt, e - ch], [rInt, -e + ch]];
  // chaque face garde sa propre arête : on sépare les points pour des reflets nets
  const g = new THREE.LatheGeometry(pts.map(([x, y]) => V2(x, y)), segments).toNonIndexed();
  const P = g.attributes.position, N = g.attributes.normal, a = V3(), b = V3(), c = V3(), n = V3(), ab = V3();
  for (let i = 0; i < P.count; i += 3) {
    a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2);
    n.subVectors(c, b).cross(ab.subVectors(a, b)).normalize();
    for (let k = 0; k < 3; k++) {
      const x = P.getX(i + k), z = P.getZ(i + k), r = Math.hypot(x, z) || 1, h = Math.hypot(n.x, n.z) * Math.sign(n.x * x + n.z * z || 1);
      N.setXYZ(i + k, x / r * h, n.y, z / r * h);
    }
  }
  return g;
}
// un arc de section rectangulaire dans le plan vertical (les rails de la coupole)
function rail(rInt, rExt, a0, a1, epaisseur) {
  const s = new THREE.Shape();
  s.absarc(0, 0, rExt, a0, a1, false); s.absarc(0, 0, rInt, a1, a0, true); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: epaisseur, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2, curveSegments: 40 });
  g.translate(0, 0, -epaisseur / 2); g.rotateY(-PI / 2);
  return g;
}

// ================================================================ les matières
// le liseré : une lumière rasante sur le bord des coques, qui détache la silhouette de la nuit
const BORNE = '#include <opaque_fragment>\n  gl_FragColor.rgb = min(gl_FragColor.rgb, vec3(1.7));'; // des éclats bornés, sans scintillement
function avecLisere(mat, teinte, force, extra = null) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uLisere = { value: vif(teinte, force) };
    sh.fragmentShader = `uniform vec3 uLisere;\n${extra?.entete || ''}${sh.fragmentShader}`
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n  totalEmissiveRadiance += uLisere * pow(1. - saturate(abs(dot(normal, normalize(vViewPosition)))), 3.);\n${extra?.lueur || ''}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', BORNE);
    if (extra) {
      sh.vertexShader = `varying vec3 vLoc; varying vec2 vPlan;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vLoc = position; vPlan = uv;');
      if (extra.debut) sh.fragmentShader = sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${extra.debut}`);
    }
  };
  mat.customProgramCacheKey = () => `lisere-${teinte}-${force}-${extra?.cle || ''}`;
  return mat;
}
const ENTETE = 'varying vec3 vLoc; varying vec2 vPlan;\n';
// les graduations d'un instrument : un trait par degré, un trait long tous les dix, gravés en lumière
const gradue = (traits, teinte, k, v0, v1) => ({
  cle: `gradue-${traits}-${teinte}-${k}-${v0}-${v1}`, entete: ENTETE,
  lueur: `{ float g = vPlan.x * ${traits.toFixed(1)}; float l = abs(fract(g) - .5); float grand = step(abs(mod(floor(g), 10.)), .5);
    float larg = fwidth(g); float trait = 1. - smoothstep(.06, .06 + larg * 1.5, .5 - l); trait *= 1. - smoothstep(.25, .9, larg);
    float bande = smoothstep(${v0.toFixed(3)}, ${(v0 + 0.01).toFixed(3)}, vPlan.y) * (1. - smoothstep(${(v1 - 0.01).toFixed(3)}, ${v1.toFixed(3)}, vPlan.y));
    totalEmissiveRadiance += vec3(${vif(teinte, k).toArray().map((x) => x.toFixed(4)).join(',')}) * trait * bande * (.35 + .9 * grand); }`,
});

export function materiaux(env) {
  const verni = (o) => new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: 0.03, envMap: env, ...o });
  const laque = { color: 0x0d2560, metalness: 0.3, roughness: 0.2, envMapIntensity: 1.5 };
  const porcelaine = { color: 0xcdeaff, metalness: 0, roughness: 0.2, envMapIntensity: 0.8, emissive: new THREE.Color(0x3c9aff), emissiveIntensity: 0.16, side: THREE.DoubleSide };
  return {
    laque: avecLisere(verni(laque), C.bleu, 0.8),
    // la coupole : la même laque, découpée d'une fente verticale à largeur constante
    coupole: avecLisere(verni({ ...laque, side: THREE.DoubleSide }), C.bleu, 0.8, { cle: 'fente', entete: ENTETE, debut: 'if (abs(vLoc.x) < .078 && vLoc.z > -.07 && vLoc.y > -.02) discard;' }),
    couronne: avecLisere(verni({ ...laque, metalness: 0.8, roughness: 0.25 }), C.clair, 0.4, gradue(120, C.clair, 1.5, 0.38, 0.5)),
    chrome: avecLisere(new THREE.MeshPhysicalMaterial({ color: 0x58a0ff, metalness: 1, roughness: 0.2, envMap: env, envMapIntensity: 1.6 }), C.bleu, 0.3),
    noir: new THREE.MeshPhysicalMaterial({ color: 0x01040e, metalness: 0.6, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.04, envMap: env, envMapIntensity: 0.9, side: THREE.DoubleSide }),
    porcelaine: avecLisere(verni(porcelaine), 0x2f96ff, 0.9),
    // les pétales : la même porcelaine, dont les bords laissent filer la lumière du cœur
    petale: avecLisere(verni(porcelaine), 0x2f96ff, 0.7, { cle: 'petale', entete: ENTETE, lueur: `{ float w = abs(vPlan.x * 2. - 1.); float b = smoothstep(.5, .98, w) * smoothstep(1.05, .6, vPlan.y);
      diffuseColor.rgb *= mix(vec3(1.), vec3(.02, .16, .62), b); diffuseColor.rgb *= mix(vec3(.55, .72, 1.), vec3(1.), smoothstep(0., .3, vPlan.y));
      totalEmissiveRadiance += vec3(.02, .26, 1.1) * (b * b * 1.1 + .12 * smoothstep(.55, 1., vPlan.y)) * smoothstep(1.02, .5, vPlan.y) * smoothstep(.0, .12, vPlan.y); }` }),
    acier: avecLisere(new THREE.MeshPhysicalMaterial({ color: 0x3f94e6, metalness: 0.9, roughness: 0.22, envMap: env, envMapIntensity: 1.7 }), C.clair, 0.35, gradue(180, C.menthe, 1.1, 0.5, 0.62)),
    planete: avecLisere(new THREE.MeshPhysicalMaterial({ color: 0x6fc2ff, metalness: 0.85, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05, envMap: env, envMapIntensity: 1.2 }), C.clair, 0.5, gradue(144, C.clair, 1.2, 0.62, 0.76)),
    lueurs: {}, anneaux: {},
  };
}

// ---- les matières lumineuses (shaders maison, légers)
const SOMMET_UV = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
export const lueurMat = (teinte) => new THREE.ShaderMaterial({
  ...additif, uniforms: { uCouleur: { value: vif(teinte) }, uForce: { value: 0.5 } }, vertexShader: SOMMET_UV,
  fragmentShader: `uniform vec3 uCouleur; uniform float uForce; varying vec2 vUv;
    void main(){ float d = length(vUv - .5) * 2.; float a = pow(max(0., 1. - d), 2.6); float o = smoothstep(.03, .0, abs(d - .52)) * .55 + smoothstep(.012, .0, abs(d - .74)) * .3; gl_FragColor = vec4(uCouleur * (a + o * (1. - d)) * uForce, 1.); }`,
});
// le pupitre holographique : un cadre et des lignes de texte qui défilent
export const ecranMat = (teinte, graine) => new THREE.ShaderMaterial({
  ...additif, side: THREE.DoubleSide, vertexShader: SOMMET_UV,
  uniforms: { uCouleur: { value: vif(teinte, 1.2) }, uTemps: { value: 0 }, uForce: { value: 0 }, uGraine: { value: graine } },
  fragmentShader: `uniform vec3 uCouleur; uniform float uTemps, uForce, uGraine; varying vec2 vUv;
    void main(){
      float b = min(min(vUv.x, 1. - vUv.x), min(vUv.y, 1. - vUv.y));
      float cadre = smoothstep(.03, .0, b);
      float rang = floor(vUv.y * 7. + uTemps * 1.6);
      float lg = .22 + .62 * fract(sin(rang * 12.9898 + uGraine) * 43758.5453);
      float y = fract(vUv.y * 7. + uTemps * 1.6);
      float txt = step(.34, y) * step(y, .58) * step(.1, vUv.x) * step(vUv.x, lg);
      gl_FragColor = vec4(uCouleur * (.1 + txt * .7 + cadre * .9) * uForce, 1.);
    }`,
});
// la lentille : un vrai objectif (verre bombé, anneaux optiques, pupille) et deux paupières d'iris qui clignent
const lentilleMat = () => new THREE.ShaderMaterial({
  uniforms: { uEclat: { value: 1 }, uOuvert: { value: 1 }, uPupille: { value: 0.3 }, uRegard: { value: V2(0, 0) }, uTemps: { value: 0 } },
  vertexShader: `varying vec2 vP; varying vec3 vN, vV;
    void main(){ vP = position.xy; vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform float uEclat, uOuvert, uPupille, uTemps; uniform vec2 uRegard; varying vec2 vP; varying vec3 vN, vV;
    void main(){
      vec2 p = vP / .0655; float r = length(p); vec2 q = p - uRegard * .22; float s = length(q);
      vec3 verre = mix(vec3(.60, .84, 1.), vec3(.05, .24, .86), smoothstep(.12, 1., s));
      float anneaux = .5 + .5 * cos(s * 34.); verre += vec3(.18, .36, .7) * pow(anneaux, 5.) * smoothstep(1., .3, s) * .5;
      float pup = smoothstep(uPupille + .05, uPupille - .03, s); verre = mix(verre, vec3(.93, .98, 1.) * 1.25, pup);
      verre *= .62 + .5 * smoothstep(1., .2, r);
      vec3 col = verre * 1.45 * uEclat;
      float bord = smoothstep(uOuvert * 1.06 - .05, uOuvert * 1.06 + .03, abs(p.y) + p.x * p.x * .16 * (1. - uOuvert));
      col = mix(col, vec3(.008, .02, .06), bord);
      vec3 R = reflect(-normalize(vV), normalize(vN));
      col += vec3(.75, .88, 1.) * smoothstep(.5, .62, R.y) * smoothstep(.95, .84, R.y) * smoothstep(.5, .3, abs(R.x)) * .55;
      col += vec3(.12, .3, .9) * pow(1. - max(dot(normalize(vN), normalize(vV)), 0.), 3.);
      gl_FragColor = vec4(col, 1.);
    }`,
});
// la lumière intérieure de Rhonda, entre ses pétales : vive au col, éteinte vers le bas, parcourue d'une onde lente
const coeurMat = () => new THREE.ShaderMaterial({
  uniforms: { uEclat: { value: 1 }, uTemps: { value: 0 } },
  vertexShader: `varying float vH; varying vec3 vN, vV; void main(){ vH = position.y; vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform float uEclat, uTemps; varying float vH; varying vec3 vN, vV;
    void main(){ float h = clamp(vH / .5, 0., 1.); float f = max(dot(normalize(vN), normalize(vV)), 0.);
      float onde = .9 + .2 * sin(h * 16. + uTemps * 2.2);
      vec3 c = mix(vec3(.02, .10, .42), vec3(.14, .50, 1.1), smoothstep(.15, .8, h)) * (.5 + .9 * f) * onde;
      gl_FragColor = vec4(c * 1.25 * uEclat, 1.); }`,
});
// le cristal de l'astrolabe : des facettes franches, une lumière menthe qui vient du dedans
const cristalMat = () => new THREE.ShaderMaterial({
  uniforms: { uEclat: { value: 1 }, uTemps: { value: 0 } },
  vertexShader: `varying vec3 vN, vV, vL; void main(){ vL = position; vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform float uEclat, uTemps; varying vec3 vN, vV, vL;
    void main(){
      vec3 N = normalize(vN), V = normalize(vV); float f = max(dot(N, V), 0.); vec3 R = reflect(-V, N), T = refract(-V, N, .66);
      float veine = sin(dot(vL, vec3(61., 47., 53.)) + T.x * 7. + uTemps * .6) * sin(dot(vL, vec3(-39., 67., 31.)) + T.y * 6.);
      vec3 c = mix(vec3(.01, .20, .17), vec3(.16, .86, .60), f * f) + vec3(.22, .62, .48) * smoothstep(.25, 1., veine) * .5;
      c += vec3(.75, 1., .92) * smoothstep(.55, .8, R.y) * .55 + vec3(.1, .45, .8) * smoothstep(.45, .9, -R.x) * .4;
      c += vec3(.25, .85, .65) * pow(1. - f, 3.) * .7;
      gl_FragColor = vec4(c * 1.25 * uEclat, 1.);
    }`,
});
// le verre des humains : presque invisible de face, lumineux sur les bords, avec les reflets du plafond et d'une fenêtre
const verreMat = () => new THREE.ShaderMaterial({
  ...additif, uniforms: { uForce: { value: 1 }, uTemps: { value: 0 } },
  vertexShader: `varying vec3 vN, vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform float uForce, uTemps; varying vec3 vN, vV;
    void main(){
      vec3 N = normalize(vN), V = normalize(vV); float f = 1. - abs(dot(N, V)); vec3 R = reflect(-V, N);
      vec3 c = vec3(.30, .58, 1.) * pow(f, 2.6) * 1.25 + vec3(.05, .13, .34) * .5;
      c += vec3(.5, .78, 1.) * smoothstep(.66, .72, R.y) * smoothstep(.86, .80, R.y) * smoothstep(.5, .4, abs(R.x)) * .17;
      c += vec3(.4, .66, 1.) * smoothstep(.1, .0, abs(R.x - .62)) * smoothstep(.6, .3, abs(R.y)) * .4;
      gl_FragColor = vec4(c * uForce, 1.);
    }`,
});

// ================================================================ les formes, partagées par tous les personnages
export function geometries() {
  const G = {};
  // ---- le veilleur : la coupole (centre à l'origine), ses rails, sa couronne, le barillet de l'objectif
  const R = 0.25;
  G.coupole = new THREE.SphereGeometry(R, 72, 34, 0, TAU, 0, PI / 2);
  G.coupoleDedans = souder([new THREE.SphereGeometry(R * 0.9, 40, 20, 0, TAU, 0, PI / 2), { geo: new THREE.CircleGeometry(R * 0.9, 40), mat: pose([0, 0, 0], [-PI / 2, 0, 0]) }]);
  G.rails = souder([-1, 1].map((c) => ({ geo: rail(0.222, 0.252, -0.02, PI * 0.585, 0.017), mat: pose([c * 0.083, 0, 0]) })));
  G.couronne = bague(0.2, 0.272, 0.03, 96, 0.005);
  G.menton = tourner([[0.262, -0.012], [0.255, -0.03], [0.2, -0.078], [0.115, -0.098], [0.0001, -0.098, 1]], 56, 0.02);
  G.barillet = souder([
    { geo: new THREE.CylinderGeometry(0.074, 0.076, 0.11, 48, 1, true), mat: pose([0, 0, -0.055], [PI / 2, 0, 0]) },
  ]);
  G.cerclages = souder([
    { geo: new THREE.TorusGeometry(0.072, 0.0075, 12, 56) },
    { geo: new THREE.TorusGeometry(0.077, 0.004, 8, 56), mat: pose([0, 0, -0.03]) },
  ]);
  const dome = new THREE.SphereGeometry(0.115, 40, 14, 0, TAU, 0, 0.606); dome.translate(0, -0.0945, 0); dome.rotateX(PI / 2); // le verre bombé
  G.lentille = dome;
  // trois segments de corps, une fine lame de lumière entre eux
  G.segments = souder([
    tourner([[0.0001, 0.462, 1], [0.196, 0.462], [0.226, 0.436], [0.19, 0.322], [0.182, 0.316], [0.0001, 0.316, 1]], 64, 0.014),
    tourner([[0.0001, 0.291, 1], [0.168, 0.291], [0.178, 0.28], [0.152, 0.176], [0.144, 0.17], [0.0001, 0.17, 1]], 60, 0.012),
    tourner([[0.0001, 0.145, 1], [0.132, 0.145], [0.141, 0.135], [0.122, 0.035], [0.07, -0.03], [0.0001, -0.046, 1]], 60, 0.045, 8),
  ]);
  G.lames = souder([[0.1, 0.475, 0.04], [0.135, 0.3035, 0.03], [0.108, 0.1575, 0.03]].map(([r, y, h]) => ({ geo: new THREE.CylinderGeometry(r, r, h, 56), mat: pose([0, y, 0]) })));
  G.bouche = new THREE.TorusGeometry(0.106, 0.007, 10, 56);
  // la main-pétale : une grande lame galbée et son pouce
  const petale = (L, l, e, courbure) => {
    const g = new THREE.SphereGeometry(1, 22, 18), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const y = P.getY(i), k = Math.sqrt(Math.max(0, 1 - y * y)), fin = 1 - 0.42 * Math.max(0, -y);
      P.setXYZ(i, P.getX(i) * l * fin - courbure * y * y, y * L, P.getZ(i) * e * fin + k * 0);
    }
    g.computeVertexNormals(); return g;
  };
  G.main = [-1, 1].map((c) => souder([
    { geo: petale(0.098, 0.034, 0.021, 0.022), mat: pose([c * 0.004, 0, 0], [0, 0, c * 0.18], [c, 1, 1]) },
    { geo: petale(0.046, 0.016, 0.013, 0.008), mat: pose([c * -0.032, -0.03, 0.012], [0, 0, c * -0.2], [c, 1, 1]) },
  ]));
  // les paraboles d'écoute des agents qui tiennent la voix
  const parabole = new THREE.LatheGeometry([[0.004, 0.0], [0.03, 0.004], [0.056, 0.017], [0.074, 0.034], [0.077, 0.036], [0.074, 0.039], [0.055, 0.023], [0.03, 0.01], [0.004, 0.006]].map(([x, y]) => V2(x, y)), 40);
  G.paraboles = souder([-1, 1].flatMap((c) => [
    { geo: parabole, mat: pose([c * 0.262, 0.05, 0], [0, 0, -c * PI / 2]) },
    { geo: new THREE.CylinderGeometry(0.012, 0.018, 0.04, 20), mat: pose([c * 0.25, 0.05, 0], [0, 0, PI / 2]) },
  ]));
  G.recepteurs = souder([-1, 1].flatMap((c) => [
    { geo: new THREE.SphereGeometry(0.012, 14, 10), mat: pose([c * 0.318, 0.05, 0]) },
    { geo: new THREE.CylinderGeometry(0.0025, 0.0025, 0.05, 8), mat: pose([c * 0.293, 0.05, 0], [0, 0, PI / 2]) },
    { geo: new THREE.TorusGeometry(0.076, 0.003, 8, 48), mat: pose([c * 0.299, 0.05, 0], [0, PI / 2, 0]) },
  ]));
  G.orbite = new THREE.TorusGeometry(0.36, 0.0035, 6, 128);

  // ---- l'astrolabe : quatre anneaux emboîtés, leurs pivots, le cristal
  G.anneaux = [bague(0.252, 0.29, 0.034, 120, 0.005), bague(0.208, 0.236, 0.024, 108), bague(0.168, 0.193, 0.02, 96), bague(0.13, 0.152, 0.016, 84)];
  G.pivots = [0.244, 0.2005, 0.16].map((r) => souder([-1, 1].map((c) => ({ geo: new THREE.CylinderGeometry(0.0055, 0.0055, 0.022, 14), mat: pose([c * r, 0, 0], [0, 0, PI / 2]) }))));
  const ico = new THREE.IcosahedronGeometry(0.108, 0); ico.computeVertexNormals();
  G.cristal = ico;
  G.arete = new THREE.EdgesGeometry(ico);
  G.scan = new THREE.PlaneGeometry(0.5, 0.006);

  // ---- rhonda : la tête ovoïde, la ligne d'horizon, le buste, les pétales de la robe
  const tete = new THREE.SphereGeometry(1, 56, 44), T = tete.attributes.position;
  const ovale = (y) => Math.sqrt(Math.max(0, 1 - y * y)) * (1 - 0.13 * Math.max(0, -y) - 0.1 * y * y * (y < 0 ? 1 : 0));
  for (let i = 0; i < T.count; i++) {
    const y = T.getY(i), h = Math.hypot(T.getX(i), T.getZ(i)) || 1, k = ovale(y) / h;
    T.setXYZ(i, T.getX(i) * k * 0.112, y * 0.155, T.getZ(i) * k * 0.122);
  }
  tete.computeVertexNormals();
  G.teteR = tete;
  const yH = -0.05, kH = ovale(yH / 0.155);
  const ligne = (e, r) => { const g = new THREE.TorusGeometry(1, r, 10, 120); g.rotateX(PI / 2); g.scale(0.112 * kH + e, 1, 0.122 * kH + e); g.translate(0, yH, 0); return g; };
  G.horizon = ligne(0.0005, 0.032); // le tore est mis à l'échelle : on resserre son épaisseur ensuite
  { const P = G.horizon.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, yH + (P.getY(i) - yH) * 0.12); G.horizon.computeVertexNormals(); }
  G.busteR = tourner([[0.0001, 0.62, 1], [0.03, 0.622], [0.078, 0.608], [0.088, 0.585], [0.074, 0.545], [0.062, 0.5], [0.06, 0.45], [0.0001, 0.45, 1]], 56, 0.03, 8);
  G.coeurR = new THREE.LatheGeometry([[0.056, 0.52], [0.064, 0.44], [0.08, 0.35], [0.098, 0.25], [0.112, 0.17], [0.105, 0.13], [0.0001, 0.12]].reverse().map(([x, y]) => V2(x, y)), 40);
  // un pétale : une lame bombée qui descend du col, s'évase, puis se relève à la pointe
  const lame = (n, rang) => {
    const NU = 12, NV = 34, pos = [], uv = [], idx = [], y0 = rang ? 0.5 : 0.53, y1 = rang ? 0.1 : 0.0;
    const rayon = (v) => 0.064 + 0.14 * v ** 1.35 + 0.03 * v ** 8 - (rang ? 0.03 : 0);
    const larg = (v) => (rang ? 0.036 : 0.06) * Math.sin(PI * Math.min(1, 0.1 + 0.898 * v ** 0.8)) ** 0.78;
    for (const face of [1, -1]) {
      const base = pos.length / 3;
      for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
        const v = j / NV, w = (i / NU) * 2 - 1, r = rayon(v), l = larg(v), a = (w * l) / r;
        const bombe = r + (face > 0 ? 0.02 : 0.006) * (1 - w * w) * Math.min(1, l / 0.03) - 0.012 * w * w * 0.4;
        pos.push(Math.sin(a) * bombe, y0 + (y1 - y0) * v, Math.cos(a) * bombe); uv.push(i / NU, v);
      }
      for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
        const a = base + j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1;
        if (face > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    return { geo: g, mat: pose([0, 0, 0], [0, n, 0]) };
  };
  G.petales = souder(Array.from({ length: 8 }, (_, i) => lame((i / 8) * TAU, 0)));
  G.petalesDedans = souder(Array.from({ length: 8 }, (_, i) => lame(((i + 0.5) / 8) * TAU, 1)));
  G.planete = bague(0.335, 0.385, 0.011, 160, 0.003);
  G.filPlanete = new THREE.TorusGeometry(0.327, 0.0022, 6, 160);
  G.perle = new THREE.SphereGeometry(0.0155, 16, 12);
  // la main de Rhonda : avant-bras effilé, paume, quatre doigts, pouce ; l'index levé donne le départ
  const capsule = (r, l, p, rot) => ({ geo: new THREE.CapsuleGeometry(r, l, 4, 10), mat: pose(p, rot) });
  const bras = tourner([[0.0001, -0.1, 1], [0.013, -0.094], [0.0165, -0.06], [0.0125, 0.0], [0.011, 0.03], [0.0001, 0.038, 1]], 22, 0.012);
  const mainR = (tendue) => souder([
    bras,
    { geo: new THREE.SphereGeometry(1, 18, 14), mat: pose([0, 0.05, 0], [0, 0, 0], [0.0185, 0.026, 0.0105]) },
    capsule(0.0052, 0.034, [-0.0125, 0.089, 0], [0, 0, 0.1]),
    capsule(0.0052, tendue ? 0.038 : 0.02, [-0.0042, tendue ? 0.094 : 0.08, tendue ? 0 : 0.008], [tendue ? 0 : 0.7, 0, 0.03]),
    capsule(0.005, tendue ? 0.034 : 0.016, [0.0042, tendue ? 0.091 : 0.077, tendue ? 0 : 0.01], [tendue ? 0.05 : 0.9, 0, -0.04]),
    capsule(0.0045, tendue ? 0.026 : 0.012, [0.0118, tendue ? 0.084 : 0.071, tendue ? 0.002 : 0.011], [tendue ? 0.1 : 1.0, 0, -0.14]),
    capsule(0.0052, 0.02, [-0.023, 0.058, 0.004], [0.1, 0, 0.75]),
  ]);
  G.mainsR = [mainR(true), mainR(false)];

  // ---- l'humain : un buste lofté (demi-largeur, demi-profondeur, avancée à chaque hauteur), puis sa constellation
  const coupe = [
    [0.0, 0.128, 0.072, 0], [0.05, 0.13, 0.077, 0], [0.14, 0.142, 0.086, 0.002], [0.23, 0.168, 0.097, 0.008], [0.295, 0.214, 0.1, 0.008], [0.345, 0.246, 0.09, 0.002],
    [0.385, 0.244, 0.074, -0.004], [0.415, 0.205, 0.064, -0.006], [0.438, 0.13, 0.058, -0.006], [0.458, 0.07, 0.053, -0.004], [0.49, 0.051, 0.05, 0], [0.525, 0.05, 0.054, 0.006],
    [0.556, 0.066, 0.082, 0.016], [0.6, 0.081, 0.1, 0.014], [0.66, 0.092, 0.109, 0.006], [0.72, 0.088, 0.104, 0.0], [0.765, 0.063, 0.073, -0.003], [0.784, 0.024, 0.028, -0.003], [0.788, 0.001, 0.001, -0.003],
  ];
  const courbe = new THREE.CatmullRomCurve3(coupe.map(([y, a, b]) => V3(a, y, b)), false, 'centripetal');
  const avance = new THREE.CatmullRomCurve3(coupe.map(([y, , , z]) => V3(z, y, 0)), false, 'centripetal');
  const NV = 72, NU = 56, ph = [], ih = [];
  for (let j = 0; j <= NV; j++) {
    const c = courbe.getPoint(j / NV), z = avance.getPoint(j / NV).x, e = c.y < 0.43 ? 0.82 : 1;
    for (let i = 0; i <= NU; i++) {
      const a = (i / NU) * TAU, s = Math.sin(a), k = Math.cos(a);
      ph.push(Math.sign(s) * Math.abs(s) ** e * Math.max(0.001, c.x), c.y, Math.sign(k) * Math.abs(k) ** e * Math.max(0.001, c.z) + z);
    }
  }
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + NU + 1; ih.push(a, a + 1, b, a + 1, b + 1, b); }
  G.buste = new THREE.BufferGeometry();
  G.buste.setAttribute('position', new THREE.Float32BufferAttribute(ph, 3)); G.buste.setIndex(ih); G.buste.computeVertexNormals();
  // la constellation : des points tirés dans le volume (toujours les mêmes), chacun relié à ses deux plus proches voisins
  let graine = 7; const alea = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; };
  const etoiles = [];
  while (etoiles.length < 64) {
    const c = courbe.getPoint(0.04 + alea() * 0.9), a = alea() * TAU, k = Math.sqrt(alea()) * 0.74;
    const p = V3(Math.sin(a) * c.x * k, c.y, Math.cos(a) * c.z * k);
    if (etoiles.every((q) => q.distanceTo(p) > 0.026)) etoiles.push(p);
  }
  const liens = [];
  etoiles.forEach((p, i) => etoiles.map((q, j) => [p.distanceTo(q), j]).sort((a, b) => a[0] - b[0]).slice(1, 3).forEach(([d, j]) => { if (d < 0.12 && i < j) liens.push(p.x, p.y, p.z, etoiles[j].x, etoiles[j].y, etoiles[j].z); }));
  G.etoiles = new THREE.BufferGeometry();
  G.etoiles.setAttribute('position', new THREE.Float32BufferAttribute(etoiles.flatMap((p) => p.toArray()), 3));
  G.etoiles.setAttribute('aG', new THREE.Float32BufferAttribute(etoiles.map(() => alea()), 1));
  G.liens = new THREE.BufferGeometry(); G.liens.setAttribute('position', new THREE.Float32BufferAttribute(liens, 3));

  // ---- le commun
  G.ecran = new THREE.PlaneGeometry(0.4, 0.22);
  G.lueur = new THREE.PlaneGeometry(0.9, 0.9);
  G.coche = new THREE.BoxGeometry(1, 1, 1);
  G.noyau = new THREE.IcosahedronGeometry(1, 2);
  G.onde = new THREE.RingGeometry(0.965, 1, 112);
  return G;
}
const etoileMat = () => new THREE.ShaderMaterial({
  ...additif, uniforms: { uForce: { value: 1 }, uTemps: { value: 0 }, uTaille: { value: 1 } },
  vertexShader: `attribute float aG; uniform float uTaille, uTemps; varying float vF; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = uTaille * (22. + aG * 34.) / -mv.z; vF = .55 + .45 * sin(uTemps * (1. + aG * 2.) + aG * 40.); }`,
  fragmentShader: `uniform float uForce; varying float vF; void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, 0., d); gl_FragColor = vec4(vec3(.8, .91, 1.) * a * a * vF * 1.7 * uForce, 1.); }`,
});

// ================================================================ les quatre natures de personnages
function base(m) {
  const racine = new THREE.Group(), flotte = new THREE.Group();
  racine.add(flotte);
  return { m, type: m.type, racine, flotte, phase: Math.random() * 6.28, travail: 0, envoi: 0, recoit: 0, regard: 0, regardVers: V3(), eclat: 1, app: 1, yaw: 0 };
}
const maille = (geo, mat, p = null) => { const x = new THREE.Mesh(geo, mat); if (p) x.position.set(...p); return x; };
function socle(G, M, r, teinte) {
  const l = maille(G.lueur, M.lueurs[teinte] || (M.lueurs[teinte] = lueurMat(teinte)), [0, -0.06, 0]);
  l.rotation.x = -PI / 2; r.racine.add(l);
}
const accent = (r, teinte, k) => { r.matAccent = new THREE.MeshBasicMaterial({ color: vif(teinte, k) }); r.baseAccent = r.matAccent.color.clone(); return r.matAccent; };

// le veilleur : l'agent IA
function veilleur(G, M, m) {
  const r = base(m), f = r.flotte, lum = accent(r, 0x5aa2ff, 2.1);
  f.add(maille(G.segments, M.laque), maille(G.lames, lum));
  r.tete = new THREE.Group(); r.tete.position.y = 0.588; f.add(r.tete);
  const cerne = maille(G.bouche, lum, [0, -0.098, 0]); cerne.rotation.x = PI / 2;
  r.tete.add(maille(G.coupole, M.coupole), maille(G.coupoleDedans, M.noir), maille(G.rails, M.chrome), maille(G.couronne, M.couronne), maille(G.menton, M.laque), cerne);
  // l'objectif glisse dans la fente : il monte et descend avec le regard
  r.oeil = new THREE.Group(); r.oeil.rotation.x = -0.36; r.tete.add(r.oeil);
  const barillet = new THREE.Group(); barillet.position.set(0, 0, 0.246); r.oeil.add(barillet);
  r.matLentille = lentilleMat();
  barillet.add(maille(G.barillet, M.noir), maille(G.cerclages, M.chrome), maille(G.lentille, r.matLentille));
  if (m.role === 'voix') r.tete.add(maille(G.paraboles, M.porcelaine), maille(G.recepteurs, lum));
  if (m.role === 'chef') r.halos = [orbite(G, M, r, 0.6, 0.36, 1.04, 2)];
  r.mains = [0, 1].map((i) => { const h = maille(G.main[i], M.porcelaine); f.add(h); return h; });
  r.matEcran = ecranMat(C.clair, Math.random() * 100);
  r.ecran = maille(G.ecran, r.matEcran, [0, 0.26, 0.32]); r.ecran.rotation.x = -1.0; r.ecran.visible = false; f.add(r.ecran);
  socle(G, M, r, C.bleu);
  r.haut = 0.9; r.centre = 0.42; r.large = 0.31;
  return r;
}
function orbite(G, M, r, y, inclinaison, rayon, perles) {
  const g = new THREE.Group(); g.position.y = y; g.rotation.set(PI / 2 + inclinaison, 0.2, 0); r.flotte.add(g);
  const a = maille(G.orbite, new THREE.MeshBasicMaterial({ color: vif(C.clair, 0.9), opacity: 0.8, ...additif })); a.scale.setScalar(rayon); g.add(a);
  const tour = new THREE.Group(); g.add(tour);
  for (let i = 0; i < perles; i++) { const b = (i / perles) * TAU; tour.add(maille(G.perle, r.matAccent, [Math.cos(b) * 0.36 * rayon, Math.sin(b) * 0.36 * rayon, 0])); }
  return { g, tour };
}

// rhonda : la cheffe d'orchestre
function rhonda(G, M, m) {
  const r = base(m), f = r.flotte, lum = accent(r, C.bleu, 2.1);
  r.matCoeur = coeurMat();
  r.robe = new THREE.Group(); f.add(r.robe);
  r.robe.add(maille(G.coeurR, r.matCoeur), maille(G.petales, M.petale), maille(G.petalesDedans, M.petale));
  f.add(maille(G.busteR, M.porcelaine));
  r.tete = new THREE.Group(); r.tete.position.y = 0.815; f.add(r.tete);
  r.matOeil = new THREE.MeshBasicMaterial({ color: vif(0x6fb0ff, 2.3) }); r.baseOeil = r.matOeil.color.clone();
  r.tete.add(maille(G.teteR, M.porcelaine), maille(G.horizon, r.matOeil));
  // l'anneau de planète, incliné, et ses perles : les agents qu'elle dirige
  const g = new THREE.Group(); g.position.y = 0.46; g.rotation.set(0.2, 0, 0.36); f.add(g);
  const fil = maille(G.filPlanete, lum); fil.rotation.x = PI / 2;
  const tour = new THREE.Group();
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; tour.add(maille(G.perle, r.matOeil, [Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4])); }
  g.add(maille(G.planete, M.planete), fil, tour);
  r.planete = { g, tour };
  r.mainsR = G.mainsR.map((geo, i) => { const h = maille(geo, M.porcelaine); h.scale.setScalar(1.18); if (i) h.scale.x *= -1; f.add(h); return h; });
  socle(G, M, r, C.bleu);
  r.haut = 0.99; r.centre = 0.48; r.large = 0.4;
  return r;
}

// l'astrolabe : l'étape de code
function astrolabe(G, M, m) {
  const r = base(m), f = r.flotte, Y = 0.36;
  accent(r, C.menthe, 1.5);
  const centre = new THREE.Group(); centre.position.y = Y; f.add(centre);
  // quatre anneaux emboîtés : chacun tourne dans le précédent, comme un vrai cardan
  let parent = centre; r.cardan = [];
  G.anneaux.forEach((geo, i) => {
    const g = new THREE.Group(), a = maille(geo, M.acier); g.add(a); parent.add(g);
    if (G.pivots[i]) g.add(maille(G.pivots[i], r.matAccent));
    r.cardan.push(g); parent = g;
  });
  r.matCristal = cristalMat();
  r.cristal = maille(G.cristal, r.matCristal);
  r.matArete = new THREE.LineBasicMaterial({ color: vif(C.menthe, 1.2), opacity: 0.8, ...additif });
  r.cristal.add(new THREE.LineSegments(G.arete, r.matArete));
  centre.add(r.cristal);
  r.matScan = new THREE.MeshBasicMaterial({ color: vif(C.menthe, 1.8), opacity: 0, side: THREE.DoubleSide, ...additif });
  r.scan = maille(G.scan, r.matScan, [0, Y, 0.3]); r.scan.visible = false; f.add(r.scan);
  socle(G, M, r, C.menthe);
  r.haut = 0.68; r.centre = Y; r.large = 0.31; r.Y = Y;
  return r;
}

// l'humain : celui qui valide, une coche menthe quand il tranche
function humain(G, M, m) {
  const r = base(m), f = r.flotte;
  r.matHolo = verreMat(); r.matEtoiles = etoileMat();
  r.matLiens = new THREE.LineBasicMaterial({ color: vif(C.clair, 1.5), opacity: 0.7, ...additif });
  const pts = new THREE.Points(G.etoiles, r.matEtoiles);
  f.add(maille(G.buste, r.matHolo), new THREE.LineSegments(G.liens, r.matLiens), pts);
  r.matCoche = new THREE.MeshBasicMaterial({ color: vif(C.menthe, 1.8), transparent: true, opacity: 0, depthWrite: false });
  r.coche = new THREE.Group(); r.coche.position.set(0, 0.92, 0); r.coche.visible = false; f.add(r.coche);
  const t1 = maille(G.coche, r.matCoche, [-0.03, -0.03, 0]); t1.scale.set(0.085, 0.02, 0.02); t1.rotation.z = -PI / 4;
  const t2 = maille(G.coche, r.matCoche, [0.058, 0.012, 0]); t2.scale.set(0.19, 0.02, 0.02); t2.rotation.z = Math.atan2(0.14, 0.12);
  r.coche.add(t1, t2);
  socle(G, M, r, C.clair);
  r.haut = 0.8; r.centre = 0.38; r.large = 0.26;
  return r;
}

// ================================================================ leurs gestes
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const doux = (x) => { x = borne(x); return x * x * (3 - 2 * x); };
const rebond = (x) => { x = borne(x); return 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2; };
const mix = (a, b, k) => a + (b - a) * k;
const vers = (dt, v) => 1 - Math.exp(-dt * v);
// le veilleur : la coupole pivote, l'objectif monte et descend dans la fente, l'iris cligne, les mains pianotent
function animerVeilleur(r, { tr, en, re, e, dt, t }) {
  const l = r.matLentille.uniforms, ph = r.phase;
  const curieux = (1 - tr) * (1 - doux(r.regard));
  r.tete.rotation.y = Math.sin(t * 0.43 + ph * 3) * 0.34 * curieux;
  r.tete.rotation.z = Math.sin(t * 0.31 + ph) * 0.05 * curieux;
  r.tete.position.y = 0.588 + Math.sin(t * 1.7 + ph + 0.8) * 0.008 - re * 0.022 + en * 0.012;
  const vise = tr * 0.3 - en * 0.2 + Math.sin(t * 0.37 + ph * 2) * 0.1 * curieux - 0.36;
  r.oeil.rotation.x = mix(r.oeil.rotation.x, vise, vers(dt, 5));
  const c = (t * 0.21 + ph) % 1, cligne = c < 0.035 ? Math.abs(c / 0.0175 - 1) : 1;
  l.uOuvert.value = mix(0.04, 1 - tr * 0.2, cligne);
  l.uPupille.value = mix(l.uPupille.value, 0.3 + re * 0.16 - tr * 0.07, vers(dt, 7));
  l.uRegard.value.set(Math.sin(t * 0.6 + ph) * 0.7 * curieux + Math.sin(t * 2.6 + ph) * 0.5 * tr, tr * -0.35);
  l.uEclat.value = e * (0.86 + re * 0.8 + tr * 0.12);
  r.mains.forEach((h, i) => {
    const s = i ? 1 : -1;
    let x = mix(s * 0.265, s * 0.115, tr), y = mix(0.27 + Math.sin(t * 1.3 + ph + i * 2) * 0.018, 0.285 + Math.abs(Math.sin(t * 13 + i * 1.9)) * 0.022, tr), z = mix(0.02, 0.27, tr);
    let rz = mix(s * 0.12, s * 0.3, tr), rx = mix(0, -1.05, tr);
    if (i) { x = mix(x, 0.2, en); y = mix(y, 0.46, en); z = mix(z, 0.34, en); rx = mix(rx, 0.5, en); rz = mix(rz, -0.2, en); }
    h.position.set(x, y, z); h.rotation.set(rx, 0, rz);
  });
  const u = r.matEcran.uniforms;
  u.uForce.value = mix(u.uForce.value, tr * e, vers(dt, 6)); u.uTemps.value = t;
  r.ecran.visible = u.uForce.value > 0.01;
  if (r.halos) r.halos.forEach((h) => { h.tour.rotation.z += dt * 0.6 * (1 + en * 5); });
}

// rhonda : elle dirige. La main droite bat la mesure, donne le départ, et son anneau s'incline vers celui qu'elle désigne
function animerRhonda(r, { tr, en, re, e, dt, t }) {
  const ph = r.phase;
  r.matCoeur.uniforms.uEclat.value = e * (0.9 + en * 0.8 + re * 0.6); r.matCoeur.uniforms.uTemps.value = t;
  r.matOeil.color.copy(r.baseOeil).multiplyScalar(e * (0.85 + 0.15 * Math.sin(t * 1.1 + ph) + re * 1.1 + en * 0.5));
  r.robe.rotation.y = Math.sin(t * 0.35 + ph) * 0.12 + en * 0.14;
  const souffle = Math.sin(t * 1.15 + ph) * 0.02 + en * 0.07; r.robe.scale.set(1 + souffle, 1, 1 + souffle);
  r.tete.rotation.set(tr * 0.2 - en * 0.1, Math.sin(t * 0.38 + ph) * 0.24 * (1 - doux(r.regard)), Math.sin(t * 0.5 + ph) * 0.05);
  r.tete.position.y = 0.815 + Math.sin(t * 1.4 + ph) * 0.007;
  r.planete.tour.rotation.y += dt * 0.5 * (1 + en * 6);
  r.planete.g.rotation.z = mix(r.planete.g.rotation.z, 0.36 - en * 0.16 + Math.sin(t * 0.4) * 0.04, vers(dt, 4));
  const [d, g] = r.mainsR, bat = Math.sin(t * 1.9 + ph);
  d.position.set(mix(-0.205, -0.14, en), mix(0.64 + bat * 0.022, 0.7, en), mix(0.13, 0.32, en));
  d.rotation.set(mix(0.1 + bat * 0.12, 1.15, en), 0.2, mix(0.3 + bat * 0.08, 0.05, en));
  g.position.set(0.25 + Math.sin(t * 1.1 + ph) * 0.01, mix(0.4 + Math.sin(t * 1.3 + ph) * 0.014, 0.5, tr), mix(0.1, 0.22, tr));
  g.rotation.set(mix(2.75, 1.9, tr), 0, mix(0.34, 0.1, tr) + bat * 0.04);
}

// l'astrolabe : des anneaux en cardan, lents au repos ; pendant un contrôle, ils s'alignent et le plan de lumière balaie
function animerAstrolabe(r, { tr, en, re, e, dt, t }) {
  r.horloge = (r.horloge ?? r.phase * 3) + dt * (0.42 + tr * 2.6 + en * 2);
  const h = r.horloge, [a, b, c, d] = r.cardan;
  a.rotation.set(Math.PI / 2 - 0.16 + Math.sin(h * 0.5) * 0.1, 0, 0); a.children[0].rotation.y = h * 0.16;
  b.rotation.set(h * 0.8, 0, 0.1); c.rotation.set(0, 0, h * 0.9 + 0.7); d.rotation.set(h * 1.25 + 1, 0, 0);
  r.cristal.rotation.set(h * 0.35, h * 0.6, 0); r.cristal.scale.setScalar(1 + re * 0.22 + tr * 0.05 * Math.sin(t * 7));
  r.matCristal.uniforms.uEclat.value = e * (0.8 + tr * 0.35 + re * 0.8); r.matCristal.uniforms.uTemps.value = t;
  r.matScan.opacity = tr * 0.8; r.scan.position.y = r.Y + Math.sin(t * 5) * 0.24; r.scan.visible = tr > 0.01;
}

// l'humain : la constellation s'éclaire quand on lui parle ; la coche apparaît quand il valide
function animerHumain(r, { re, e, t, hauteur }) {
  const k = e * (0.85 + re * 1.2 + Math.sin(t * 1.7 + r.phase) * 0.07);
  r.matHolo.uniforms.uForce.value = k; r.matHolo.uniforms.uTemps.value = t;
  r.matEtoiles.uniforms.uForce.value = k; r.matEtoiles.uniforms.uTemps.value = t;
  r.matEtoiles.uniforms.uTaille.value = r.taille * hauteur / 900;
  r.matLiens.opacity = 0.6 * k;
  const v = doux(r.travail * 2.2);
  r.matCoche.opacity = v; r.coche.visible = v > 0.01; r.coche.scale.setScalar(0.55 + 0.45 * rebond((1 - r.recoit) * 1.4));
}

// ================================================================ la même interface que js/personnages.js
export async function preparer(rendu, racine) {
  // leur éclairage : une lumière de face, un contre-jour bleu
  const cle = new THREE.DirectionalLight(0xe4f2ff, 2.1); cle.position.set(4, 7, 7);
  const contre = new THREE.DirectionalLight(C.bleu, 2.2); contre.position.set(-5, 3, -7);
  racine.add(new THREE.HemisphereLight(0xa8d0ff, 0x02040c, 0.35), cle, contre);
  return { G: geometries(), M: materiaux(studio(rendu)) };
}
const fabrique = (f) => (O, m) => f(O.G, O.M, m);
export const FABRIQUE = { rhonda: fabrique(rhonda), agent: fabrique(veilleur), code: fabrique(astrolabe), humain: fabrique(humain) };
const anime = (f) => (r, jeu) => { if (r.matAccent) r.matAccent.color.copy(r.baseAccent).multiplyScalar(jeu.e * (1 + jeu.re * 1.2 + jeu.en * 0.5)); f(r, jeu); };
export const ANIMER = { rhonda: anime(animerRhonda), agent: anime(animerVeilleur), code: anime(animerAstrolabe), humain: anime(animerHumain) };
