// Les quatre personnages de la Station Horizon. Leurs formes sont sculptées dans Blender (media/modeles),
// leurs matières et leur vie sont ici :
//   rhonda : la cheffe d'orchestre, en porcelaine, une baguette de lumière dans la main droite ;
//   agent  : un petit robot laqué dont la visière est un écran : on y lit ce qu'il fait ;
//            la Lanterne, l'agent du Guichet, est un agent tenu dans une cage de verre (rôle « lanterne ») ;
//   code   : un tourbillon d'horlogerie autour d'une gemme menthe, sans visage (c'est un mécanisme exact) ;
//   humain : un buste de verre soufflé, une constellation à l'intérieur.
// Chaque personnage est construit dans un repère de hauteur 1 ; js/robots.js le place, le met à l'échelle et le dirige.
import * as THREE from 'three';
import { C, vif, commun, CIEL, solide, visiereMat, chargerModele } from './matieres.js';
import { creerRuban } from './ruban.js';

export { C, vif, commun };
export const additif = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const PI = Math.PI, TAU = PI * 2;
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const plage = (a, b, x) => { x = borne((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const mix = (a, b, k) => a + (b - a) * k;
const vers = (dt, v) => 1 - Math.exp(-dt * v);

// ================================================================ les pictogrammes des métiers, affichés sur les visières
// de simples traits (carré de 100), dessinés une fois dans une seule image
const TRAITS = [
  'M70 28a26 26 0 1 0 0 44M20 44h36M20 57h32', // 0 trésorier
  'M50 16 82 33v34L50 84 18 67V33zM18 33l32 17 32-17M50 50v34', // 1 logisticien
  'M16 28h68v46H16zM17 30l33 26 33-26', // 2 relance, message
  'M18 22h64v44H50L34 82V66H18zM34 38h32M34 50h20', // 3 conseil, réponse
  'M20 50a30 30 0 1 0 60 0a30 30 0 1 0-60 0M37 50a13 13 0 1 0 26 0a13 13 0 1 0-26 0M50 10v16M50 74v16M10 50h16M74 50h16', // 4 cible
  'M10 50Q50 12 90 50Q50 88 10 50zM38 50a12 12 0 1 0 24 0a12 12 0 1 0-24 0', // 5 œil
  'M34 38a16 16 0 1 0 32 0a16 16 0 1 0-32 0M20 84q4-25 30-25t30 25', // 6 profil
  'M18 43a25 25 0 1 0 50 0a25 25 0 1 0-50 0M62 62l23 23', // 7 loupe
  'M20 82V58M40 82V40M60 82V50M80 82V20', // 8 barres
  'M14 26h26l8 11h38v43H14z', // 9 dossier
  'M18 82l10-27L70 13l17 17-42 42zM59 24l17 17', // 10 plume
  'M18 52l22 22 42-48', // 11 coche
  'M12 48 88 14 62 86 46 58zM88 14 46 58', // 12 avion de papier
  'M22 14h56v72H22zM35 34h30M35 49h30M35 64h18', // 13 page
  'M10 35h80v30H10zM26 35v13M42 35v18M58 35v13M74 35v18', // 14 règle
  'M22 57a28 28 0 1 0 56 0a28 28 0 1 0-56 0M50 57V39M42 13h16M50 13v16', // 15 chronomètre
  'M50 11 86 50 50 89 14 50zM50 11v78M14 50h72', // 16 composition
  'M14 49v2M26 38v24M38 24v52M50 34v32M62 16v68M74 36v28M86 46v8', // 17 onde
  'M50 14v70M30 84h40M18 28h64M18 28 8 56h20zM82 28 72 56h20z', // 18 balance
  'M50 11l11.5 27 29 2.4-22 19 6.800 28.500L50 72.600 24.700 87.900l6.800-28.500-22-19 29-2.400z', // 19 étoile
  'M50 11 83 24v26q0 25-33 39Q17 75 17 50V24zM35 49l11 11 20-23', // 20 bouclier
  'M13 29l8 8 13-16M13 63l8 8 13-16M47 30h41M47 64h41', // 21 liste vérifiée
  'M8 54l18 18 36-42M46 66l7 7 40-44', // 22 double coche
  'M15 15h70v70H15zM15 37h70M44 37v48', // 23 mise en page
  'M13 20h74v19H13zM20 39v44h60V39M40 55h20', // 24 archives
  'M25 16l15-2 8 21-11 8q8 16 21 21l8-11 21 8-2 15q-2 8-12 8Q22 79 16 28q0-9 9-12z', // 25 téléphone
  'M24 11h52v78H24zM36 27h28M37 46h3M49 46h3M61 46h3M37 60h3M49 60h3M61 60h3M37 74h3M49 74h15', // 26 calcul
  'M10 50h27L58 24h30M37 50h51M37 50l21 26h30M79 15l10 9-10 9M79 41l10 9-10 9M79 67l10 9-10 9', // 27 aiguillage
  'M15 24h70v60H15zM15 43h70M34 13v19M66 13v19M33 60h9M55 60h13', // 28 agenda
  'M16 41v18h14l34 21V20L30 41zM77 37q9 13 0 26', // 29 porte-voix
];
const METIER = {
  tresorier: 0, logisticien: 1, relanceur: 2, conseiller: 3, prospecteur: 4, veilleur: 5, profileur: 6, chercheur: 7, analyste: 8, enqueteur: 9, redacteur: 10, verificateur: 11, publieur: 12,
  lecteur: 13, documentaliste: 9, mesureur: 14, detective: 7, chronometreur: 15, graphiste: 16, ecouteur: 17, comparateur: 18, directeurArtistique: 19, controleur: 21, contreVerificateur: 22, gardien: 20, metteurEnPage: 23, archiviste: 24, messager: 2,
  directeur: 29, studio: 17, voix: 17, qualite: 11, lucie: 25, ia: 3, prisme: 27, verite: 8,
};
function dessinerIcones() {
  const L = 1024, H = 512, K = 128;
  const trace = (flou) => {
    const c = Object.assign(document.createElement('canvas'), { width: L, height: H }), x = c.getContext('2d', { willReadFrequently: true });
    TRAITS.forEach((d, i) => {
      x.save(); x.translate((i % 8) * K + 20, Math.floor(i / 8) * K + 20); x.scale(0.88, 0.88);
      x.lineWidth = 7.5; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#fff';
      if (flou) { x.shadowColor = '#fff'; x.shadowBlur = 16; x.globalAlpha = 0.9; }
      x.stroke(new Path2D(d)); x.restore();
    });
    return x.getImageData(0, 0, L, H).data;
  };
  const net = trace(false), doux = trace(true), p = new Uint8Array(L * H * 4);
  for (let i = 0; i < L * H; i++) { p[i * 4] = net[i * 4 + 3]; p[i * 4 + 1] = doux[i * 4 + 3]; p[i * 4 + 3] = 255; }
  // la première ligne de l'image est en haut : on la retourne pour la carte graphique
  const r = new Uint8Array(p.length), l = L * 4;
  for (let y = 0; y < H; y++) r.set(p.subarray(y * l, (y + 1) * l), (H - 1 - y) * l);
  const t = new THREE.DataTexture(r, L, H); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

// ================================================================ les matières propres à un seul personnage
const SOMMET_UV = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const lueurMat = (teinte) => new THREE.ShaderMaterial({
  ...additif, uniforms: { uCouleur: { value: vif(teinte) }, uForce: { value: 0.5 } }, vertexShader: SOMMET_UV,
  fragmentShader: `uniform vec3 uCouleur; uniform float uForce; varying vec2 vUv;
    void main(){ float d = length(vUv - .5) * 2.; float a = pow(max(0., 1. - d), 2.6); float o = smoothstep(.03, .0, abs(d - .52)) * .55 + smoothstep(.012, .0, abs(d - .74)) * .3; gl_FragColor = vec4(uCouleur * (a + o * (1. - d)) * uForce, 1.); }`,
});
// le pupitre holographique : un cadre et des lignes de texte qui défilent
const ecranMat = (teinte, graine) => new THREE.ShaderMaterial({
  ...additif, side: THREE.DoubleSide, vertexShader: SOMMET_UV,
  uniforms: { uCouleur: { value: vif(teinte, 1.2) }, uTemps: commun.uTemps, uForce: { value: 0 }, uGraine: { value: graine } },
  fragmentShader: `uniform vec3 uCouleur; uniform float uTemps, uForce, uGraine; varying vec2 vUv;
    void main(){
      float b = min(min(vUv.x, 1. - vUv.x) * 1.8, min(vUv.y, 1. - vUv.y)), cadre = smoothstep(.03, .0, b);
      float rang = floor(vUv.y * 7. + uTemps * 1.6), lg = .22 + .62 * fract(sin(rang * 12.9898 + uGraine) * 43758.5453), y = fract(vUv.y * 7. + uTemps * 1.6);
      float txt = step(.34, y) * step(y, .58) * step(.1, vUv.x) * step(vUv.x, lg);
      gl_FragColor = vec4(uCouleur * (.07 + txt * .7 + cadre * .75) * uForce, 1.);
    }`,
});
// la gemme du code : un brillant à dix côtés. Le rayon entre, rebondit sur les facettes du fond, et ressort chargé des lumières du studio
const gemmeMat = () => new THREE.ShaderMaterial({
  uniforms: { ...commun, uEclat: { value: 1 }, uPouls: { value: 0 } },
  vertexShader: 'varying vec3 vN, vP, vL, vNl, vVl; void main(){ vL = position; vNl = normal; vVl = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz - position; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform float uTemps, uEclat, uPouls; uniform mat4 modelMatrix; varying vec3 vN, vP, vL, vNl, vVl; ${CIEL}
    vec3 facette(vec2 q, float n, float pente, float dec) { float s = 6.28318 / n, a = (floor(atan(q.y, q.x) / s + dec) + .5 - dec) * s; return normalize(vec3(cos(a) * pente, sin(a) * pente, -1.)); }
    void main(){
      vec3 N = normalize(vN), V = normalize(cameraPosition - vP), Nl = normalize(vNl); float nv = max(dot(N, V), 0.), fr = .10 + .90 * pow(1. - nv, 5.);
      vec3 T = refract(-normalize(vVl), Nl, .55); vec2 q = vL.xy + T.xy / max(-T.z, .35) * .040; float r = length(q) / .050;
      vec3 f1 = facette(q, 10., .95, 0.), D = reflect(T, f1), f2 = facette(-q, 10., .95, .5); D = reflect(D, f2);
      vec3 M = normalize(mat3(modelMatrix) * D); float jeu = fract(sin(dot(floor(f1.xy * 40.) + floor(f2.yx * 23.), vec2(12.98, 78.23))) * 43758.5);
      vec3 feu = studio(M, .05) * 1.1 + lieu(M, .1);
      vec3 c = mix(vec3(.002, .060, .052), vec3(.018, .34, .25), smoothstep(1.05, .1, r)) * (.45 + .9 * jeu) + vec3(.16, .95, .62) * dot(feu, vec3(.3, .4, .3)) * .85;
      float coeur = exp(-r * r * 5.5); c += vec3(.22, .95, .64) * coeur * (.50 + .18 * sin(uTemps * 2.2) + 1.5 * uPouls);
      c += vec3(.10, .62, .42) * uPouls * .5 + ciel(reflect(-V, N), .01) * fr * vec3(.55, 1., .88);
      gl_FragColor = vec4(min(c * uEclat, vec3(3.)), 1.);
    }`,
});
// les perles : de petites planètes lumineuses, au bord net
const perleMat = () => new THREE.ShaderMaterial({
  uniforms: { uForce: { value: 1 } }, vertexShader: 'varying vec3 vN, vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
  fragmentShader: 'uniform float uForce; varying vec3 vN, vV; void main(){ float f = max(dot(normalize(vN), normalize(vV)), 0.); vec3 c = mix(vec3(.05, .24, .95), vec3(.42, .74, 1.), smoothstep(.1, .95, f)) * (.65 + .75 * f) + vec3(.6, .85, 1.) * pow(f, 9.) * .9; gl_FragColor = vec4(c * uForce, 1.); }',
});
// le ruban de lumière que trace la pointe de la baguette : il naît du mouvement et s'éteint quand elle se repose
function traceur() {
  const ruban = creerRuban(); let pts = null;
  return { m: ruban.maille, mat: ruban.mat, elan: 0,
    suivre(p, dt) {
      if (pts) { const v = Math.min(1, pts[0].distanceTo(p) / Math.max(dt, 0.004) / 0.55); this.elan += (v * v - this.elan) * vers(dt, v * v > this.elan ? 9 : 2.4); }
      else pts = Array.from({ length: ruban.points }, () => p.clone());
      const d = pts.pop(); d.copy(p); pts.unshift(d); ruban.tracer(pts);
    } };
}
// le verre soufflé des humains : il plie la lumière du lieu derrière lui, se teinte dans l'épaisseur, s'allume sur les bords
const verreMat = () => new THREE.ShaderMaterial({
  uniforms: { ...commun, uEclat: { value: 1 }, uPouls: { value: 0 } }, transparent: true, premultipliedAlpha: true, depthWrite: true,
  vertexShader: 'attribute float aMat, aOmbre; varying vec3 vN, vP, vL; varying float vEp, vOmbre; void main(){ vL = position; vEp = fract(aMat + .004) / .9; vOmbre = aOmbre; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform float uTemps, uEclat, uPouls; varying vec3 vN, vP, vL; varying float vEp, vOmbre; ${CIEL}
    void main(){
      vec3 N = normalize(vN), V = normalize(cameraPosition - vP); float nv = max(dot(N, V), 0.), fr = .04 + .96 * pow(1. - nv, 5.), bord = pow(1. - nv, 2.2);
      // deux réfractions : à l'entrée, puis à la sortie, d'autant plus fortes que le verre est épais
      vec3 T = refract(-V, N, .72), S = normalize(mix(T, reflect(-V, N), .10 + .18 * vEp) + N * (vEp - .5) * .5);
      vec3 dedans = ciel(S, .06) * .55 + studio(normalize(S + vec3(0., .4, 0.)), .30) * .42;
      dedans *= mix(vec3(.72, .88, 1.), vec3(.10, .34, .86), smoothstep(.05, 1., vEp));
      float caustique = pow(max(0., dot(T, normalize(vec3(.15, -1., -.25)))), 6.);
      vec3 c = dedans + vec3(.35, .62, 1.) * caustique * .35 * (1. - vEp * .5);
      c += vec3(.02, .08, .30) * (.35 + .65 * vEp) + vec3(.10, .34, 1.) * bord * .85 + vec3(.55, .78, 1.) * pow(1. - nv, 5.) * .6;
      c += ciel(reflect(-V, N), .008) * fr * 1.1 * mix(.4, 1., vOmbre);
      c *= uEclat * (1. + .55 * uPouls);
      c *= mix(.35, 1., smoothstep(.25, .40, vL.y));
      float a = mix(.60, .97, max(bord, vEp * .55));
      gl_FragColor = vec4(min(c, vec3(2.2)), a);
    }`,
});
const etoileMat = () => new THREE.ShaderMaterial({
  ...additif, depthTest: false, uniforms: { uForce: { value: 1 }, uTemps: commun.uTemps, uTaille: { value: 1 } },
  vertexShader: 'attribute float aG; uniform float uTaille, uTemps; varying float vF; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = uTaille * (16. + aG * 26.) / -mv.z; vF = .55 + .45 * sin(uTemps * (1. + aG * 2.) + aG * 40.); }',
  fragmentShader: 'uniform float uForce; varying float vF; void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, 0., d); gl_FragColor = vec4(vec3(.72, .87, 1.) * a * a * vF * 1.5 * uForce, 1.); }',
});
// la validation : un cercle qui se ferme, puis la coche qui se trace
const cocheMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, depthTest: false, uniforms: { uK: { value: 0 }, uA: { value: 0 } }, vertexShader: SOMMET_UV,
  fragmentShader: `uniform float uK, uA; varying vec2 vUv;
    float seg(vec2 p, vec2 a, vec2 b, float k) { vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., max(k, .0001))); }
    void main(){
      vec2 p = vUv * 2. - 1.; float r = length(p), px = fwidth(r), a = fract(atan(-p.x, -p.y) / 6.28318 + .5);
      float cercle = smoothstep(px, -px, abs(r - .70) - .045) * step(a, uK * 1.6);
      float k = (uK - .45) / .5, d = min(k > 0. ? seg(p, vec2(-.32, .0), vec2(-.07, -.25), k * 2.5) : 9., k > .4 ? seg(p, vec2(-.07, -.25), vec2(.36, .27), (k - .4) / .6) : 9.);
      float trait = smoothstep(px, -px, d - .062), halo = exp(-max(min(d, abs(r - .70)), 0.) * 9.) * .30 * step(a, uK * 1.6);
      float m = max(cercle, trait); gl_FragColor = vec4(vec3(.36, .95, .72) * (m * 1.7 + halo) , max(m, halo) * uA);
    }`,
});

// ================================================================ la préparation : les modèles et les formes communes
let pret = null;
export function preparer() {
  if (!pret) pret = (async () => {
    const [agent, leger, rhonda, code, humain] = await Promise.all(['agent', 'agent-leger', 'rhonda', 'code', 'humain'].map((n) => chargerModele(n)));
    const O = { agent, leger, rhonda, code, humain, icones: dessinerIcones(), lueurs: {} };
    O.lueur = new THREE.PlaneGeometry(0.9, 0.9);
    O.ecran = new THREE.PlaneGeometry(0.42, 0.22);
    O.carre = new THREE.PlaneGeometry(1, 1);
    O.perle = new THREE.SphereGeometry(0.0125, 16, 12);
    O.orbite = new THREE.TorusGeometry(0.36, 0.0030, 6, 128);
    O.scan = new THREE.PlaneGeometry(0.56, 0.005);
    O.constellation = constellation(humain.groupes.buste);
    return O;
  })();
  return pret;
}
// Rhonda seule, pour la dernière scène du film : un modèle à télécharger au lieu de cinq
export async function preparerRhonda() {
  return { rhonda: await chargerModele('rhonda'), icones: null, lueurs: {}, lueur: new THREE.PlaneGeometry(0.9, 0.9), perle: new THREE.SphereGeometry(0.0125, 16, 12) };
}
// des étoiles tirées dans l'épaisseur du verre (toujours les mêmes), chacune reliée à ses deux plus proches voisines
function constellation(geo) {
  let graine = 11; const alea = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; };
  const P = geo.attributes.position, N = geo.attributes.normal, M = geo.attributes.aMat, e = [];
  for (let k = 0; k < 6000 && e.length < 74; k++) {
    const i = Math.floor(alea() * P.count), ep = (M.getX(i) % 1) / 0.9 * 0.32, d = ep * (0.18 + 0.5 * alea());
    const p = V3(P.getX(i) - N.getX(i) * d, P.getY(i) - N.getY(i) * d, P.getZ(i) - N.getZ(i) * d);
    if (p.y > 0.29 && e.every((q) => q.distanceTo(p) > 0.032)) e.push(p);
  }
  const liens = [];
  e.forEach((p, i) => e.map((q, j) => [p.distanceTo(q), j]).sort((a, b) => a[0] - b[0]).slice(1, 3).forEach(([d, j]) => { if (d < 0.13 && i < j) liens.push(...p.toArray(), ...e[j].toArray()); }));
  const etoiles = new THREE.BufferGeometry(), traits = new THREE.BufferGeometry();
  etoiles.setAttribute('position', new THREE.Float32BufferAttribute(e.flatMap((p) => p.toArray()), 3));
  etoiles.setAttribute('aG', new THREE.Float32BufferAttribute(e.map(() => alea()), 1));
  traits.setAttribute('position', new THREE.Float32BufferAttribute(liens, 3));
  return { etoiles, traits };
}

// ================================================================ la construction
const maille = (geo, mat, p = null) => { const x = new THREE.Mesh(geo, mat); if (p) x.position.set(...p); return x; };
function base(m, teinte, k) {
  const racine = new THREE.Group(), flotte = new THREE.Group(); racine.add(flotte);
  const r = { m, type: m.type, racine, flotte, phase: Math.random() * 6.28, travail: 0, envoi: 0, recoit: 0, regard: 0, regardVers: V3(), eclat: 1, app: 1, yaw: 0, joie: 0 };
  r.u = { uEclat: { value: 1 }, uPouls: { value: 0 }, uAccent: { value: vif(teinte, k) } };
  return r;
}
// les pièces d'un même personnage partagent leur éclat, leur pouls et leur couleur de lumière
const matiere = (r, gravure = 0, envers = false) => { const x = solide(gravure, envers); Object.assign(x.uniforms, r.u); return x; };
function socle(O, r, teinte) {
  const l = maille(O.lueur, O.lueurs[teinte] || (O.lueurs[teinte] = lueurMat(teinte)), [0, -0.05, 0]);
  l.rotation.x = -PI / 2; r.racine.add(l);
}

// la tâche finie, un air satisfait pendant une bonne seconde
function finir(r, dt) {
  r.joie = Math.max(0, r.joie - dt);
  if (r.travail > 0.5) r.fete = true; else if (r.fete && r.travail < 0.10) { r.fete = false; r.joie = 1.3; }
}

// ---------------------------------------------------------------- l'agent
const COU = 0.54;
function agent(O, m) {
  const r = base(m, 0x5aa2ff, 1.25), f = r.flotte, G = (m.leger ? O.leger : O.agent).groupes;
  f.add(maille(G.corps, matiere(r, 2)));
  r.tete = new THREE.Group(); r.tete.position.y = COU; f.add(r.tete);
  const dedans = new THREE.Group(); dedans.position.y = -COU; r.tete.add(dedans);
  r.visage = visiereMat(O.icones); r.visage.uniforms.uEclat = r.u.uEclat;
  r.visage.uniforms.uIcone.value.x = m.icone ?? METIER[m.n] ?? 3;
  dedans.add(maille(G.tete, matiere(r, 1)), maille(G.visiere, r.visage));
  if (m.role === 'voix') dedans.add(maille(G.micro, matiere(r)));
  if (m.role === 'chef') {
    const g = new THREE.Group(); g.position.y = 0.60; g.rotation.set(PI / 2 + 0.34, 0.2, 0); f.add(g);
    const a = maille(O.orbite, new THREE.MeshBasicMaterial({ color: vif(C.clair, 0.9), opacity: 0.75, ...additif })); a.scale.setScalar(1.12); g.add(a);
    r.halo = new THREE.Group(); g.add(r.halo);
    const mp = perleMat();
    for (let i = 0; i < 2; i++) r.halo.add(maille(O.perle, mp, [Math.cos(i * PI) * 0.403, Math.sin(i * PI) * 0.403, 0]));
  }
  if (m.role === 'lanterne') {
    // la Lanterne : l'agent du Guichet se tient dans une cage de verre ; trois cerceaux tournent lentement autour de sa lumière
    const g = new THREE.Group(); g.position.y = 0.5; f.add(g); r.cage = g;
    const verre = new THREE.MeshBasicMaterial({ color: vif(C.clair, 0.9), opacity: 0.55, ...additif });
    for (let i = 0; i < 3; i++) { const a = maille(O.orbite, verre); a.scale.setScalar(1.5); a.rotation.y = (i * PI) / 3; g.add(a); }
    const mp = perleMat();
    g.add(maille(O.perle, mp, [0, 0.56, 0]), maille(O.perle, mp, [0, -0.56, 0]));
  }
  r.matBras = matiere(r); r.matBras.uniforms.uGenou.value.set(-0.098, 0.004, 0.03);
  r.bras = [-1, 1].map((c) => { const b = maille(G.bras, r.matBras); b.scale.set(1.14 * c, 1.14, 1.14); f.add(b); return b; });
  r.matEcran = ecranMat(C.clair, Math.random() * 100);
  r.ecran = maille(O.ecran, r.matEcran, [0, 0.285, 0.43]); r.ecran.rotation.x = -0.95; r.ecran.visible = false; f.add(r.ecran);
  r.yeux = { prochain: 1 + Math.random() * 4, t: 1, x: 0, y: 0 };
  socle(O, r, C.bleu);
  r.haut = 0.99; r.centre = 0.5; r.large = 0.36;
  return r;
}
// la tête cherche, les yeux suivent, clignent et sourient ; à l'arrivée d'une tâche, la visière montre le métier puis l'avancée
function animerAgent(r, { tr, en, re, e, dt, t }) {
  const ph = r.phase, u = r.visage.uniforms, curieux = (1 - tr) * (1 - plage(0, 0.6, r.regard));
  r.u.uEclat.value = e; r.u.uPouls.value = mix(r.u.uPouls.value, borne(re * 1.1 + en * 0.6 + tr * 0.25), vers(dt, 9));
  finir(r, dt);
  r.tete.rotation.set(tr * 0.10 - en * 0.06 + Math.sin(t * 0.47 + ph) * 0.03 - re * 0.10, Math.sin(t * 0.43 + ph * 3) * 0.30 * curieux, Math.sin(t * 0.31 + ph) * 0.055 * curieux + Math.sin(t * 2.1 + ph) * 0.02 * tr);
  r.tete.position.y = COU + Math.sin(t * 1.7 + ph + 0.8) * 0.007 - re * 0.020 + en * 0.010;
  // le regard
  const y = r.yeux; y.prochain -= dt; y.t = Math.min(1, y.t + dt / 0.16);
  if (y.prochain < 0) { y.prochain = 2.2 + Math.random() * 4.2; y.t = 0; }
  const cligne = Math.abs(y.t * 2 - 1);
  y.x = mix(y.x, (Math.sin(t * 0.6 + ph) * 0.9 + Math.sin(t * 0.23 + ph * 2) * 0.5) * curieux + Math.sin(t * 2.3 + ph) * 0.35 * tr, vers(dt, 6));
  y.y = mix(y.y, Math.sin(t * 0.41 + ph * 4) * 0.5 * curieux - 0.55 * tr, vers(dt, 6));
  // où en est la tâche reçue, en secondes
  const w = r.travail > 0 ? (1 - r.travail) * 2.8 : 9, montre = plage(0.16, 0.40, w) * (1 - plage(1.25, 1.50, w));
  const jauge = plage(1.35, 1.60, w) * (1 - plage(2.45, 2.75, w)), joie = plage(0, 0.25, r.joie);
  u.uYeux.value.set(Math.max(0.05, cligne), Math.max(0.05, cligne), y.x, y.y);
  u.uHumeur.value.x = mix(u.uHumeur.value.x, joie, vers(dt, 14));
  u.uHumeur.value.y = mix(u.uHumeur.value.y, tr * (1 - joie), vers(dt, 8));
  u.uHumeur.value.z = re;
  u.uHumeur.value.w = r.m.role === 'voix' ? mix(u.uHumeur.value.w, borne(Math.max(tr * (1 - montre), en)), vers(dt, 9)) : 0;
  u.uIcone.value.z = montre;
  u.uProgres.value.set(borne((w - 1.45) / 0.95), r.m.role === 'voix' ? 0 : jauge);
  // les bras : au repos le long du corps, au travail devant lui, un bras tendu pour confier
  const tape = (i) => Math.max(0, Math.sin(t * 11 + i * 2.2 + ph)) * tr;
  r.bras.forEach((b, i) => {
    const s = i ? 1 : -1, souffle = Math.sin(t * 1.3 + ph + i * 2) * 0.012;
    let x = mix(0.300, 0.150, tr), yy = mix(0.318 + souffle, 0.335 + tape(i) * 0.022, tr), z = mix(0.020, 0.330, tr), rx = mix(0.05, -1.22, tr), rz = mix(0.22, -0.16, tr);
    if (i) { x = mix(x, 0.235, en); yy = mix(yy, 0.465, en); z = mix(z, 0.385, en); rx = mix(rx, -1.62, en); rz = mix(rz, -0.05, en); }
    const k = joie * (1 - tr) * (1 - en); x = mix(x, 0.335, k); yy = mix(yy, 0.430, k); rx = mix(rx, 0.25, k); rz = mix(rz, 0.95, k); // content : il écarte les bras
    const v = vers(dt, 11);
    b.position.x += (x * s - b.position.x) * v; b.position.y += (yy - b.position.y) * v; b.position.z += (z - b.position.z) * v;
    b.rotation.x += (rx - b.rotation.x) * v; b.rotation.z += (rz * s - b.rotation.z) * v;
  });
  r.matBras.uniforms.uPli.value = mix(r.matBras.uniforms.uPli.value, 0.10 + tr * (0.25 + 0.20 * Math.sin(t * 11 + ph)) - en * 0.30 - joie * 0.2, vers(dt, 12));
  const q = r.matEcran.uniforms; q.uForce.value = mix(q.uForce.value, tr * e * 0.9, vers(dt, 6)); r.ecran.visible = q.uForce.value > 0.01;
  if (r.halo) r.halo.rotation.z += dt * 0.6 * (1 + en * 5);
  if (r.cage) r.cage.rotation.y += dt * 0.35 * (1 + tr + en * 3);
}

// ---------------------------------------------------------------- rhonda
const L1 = 0.145, L2 = 0.135, EPAULE = V3(0.1265, 0.734, -0.003);
const vA = V3(), vB = V3(), vC = V3(), vD = V3(), vE = V3(), mB = new THREE.Matrix4();
const orienter = (o, y, x) => { vC.crossVectors(x, y).normalize(); vD.crossVectors(y, vC).normalize(); mB.makeBasis(vD, y, vC); o.quaternion.setFromRotationMatrix(mB); };
function rhonda(O, m) {
  const r = base(m, 0x4f9dff, 1.5), f = r.flotte, G = O.rhonda.groupes;
  r.matRobe = matiere(r, 0, true);
  r.robe = maille(G.robe, r.matRobe); f.add(r.robe, maille(G.buste, matiere(r, 3)));
  r.tete = new THREE.Group(); r.tete.position.set(0, 0.80, -0.005); f.add(r.tete);
  const dedans = new THREE.Group(); dedans.position.set(0, -0.80, 0.005); r.tete.add(dedans);
  r.visage = visiereMat(O.icones); r.visage.uniforms.uEclat = r.u.uEclat; r.visage.uniforms.uRuban.value = 1;
  const [vx, vy, rx, ry] = O.rhonda.infos.visiere; r.visage.uniforms.uBoite.value.set(vx, vy, rx, ry);
  dedans.add(maille(G.tete, matiere(r, 5)), maille(G.visiere, r.visage));
  // les bras : deux segments et une main ; le côté gauche de l'image (sa main droite) tient la baguette
  r.bras = [-1, 1].map((c) => {
    const g = new THREE.Group(); g.scale.x = c; f.add(g);
    const mat = matiere(r), matMain = matiere(r); matMain.uniforms.uGenou.value.set(-0.040, 0, 0.02);
    const haut = maille(G.bras, mat), avant = maille(G.avantbras, mat), main = maille(c < 0 ? G.mainbaguette : G.main, matMain);
    g.add(haut, avant, main);
    return { g, haut, avant, main, matMain, c, p: V3(0.17, 0.5, 0.05), doigts: V3(0, -1, 0), paume: V3(-1, 0, 0) };
  });
  r.pointe = V3(...O.rhonda.infos.pointe); r.ruban = traceur(); f.add(r.ruban.m);
  // l'anneau de planète, incliné, et ses trois perles : les agents qu'elle dirige
  r.anneau = new THREE.Group(); r.anneau.position.y = 0.545; r.anneau.rotation.set(0.20, 0, 0.30); f.add(r.anneau);
  r.disque = maille(G.anneau, matiere(r)); r.tour = new THREE.Group();
  const mp = perleMat();
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; r.tour.add(maille(O.perle, mp, [Math.cos(a) * 0.256, 0, Math.sin(a) * 0.256])); }
  r.anneau.add(r.disque, r.tour);
  r.yeux = { prochain: 2, t: 1, x: 0 };
  socle(O, r, C.bleu);
  r.haut = 1.03; r.centre = 0.54; r.large = 0.30;
  return r;
}
// la main va où on le lui demande : l'épaule, le coude et le poignet suivent
function poserBras(b, cible, doigts, paume) {
  const S = EPAULE; vA.copy(cible).sub(S); let d = vA.length(); const max = (L1 + L2) * 0.995; if (d > max) { vA.multiplyScalar(max / d); d = max; }
  vB.copy(vA).divideScalar(d); // la direction de l'épaule au poignet
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  vE.set(0.55, -0.75, -0.55); vE.addScaledVector(vB, -vE.dot(vB)).normalize(); // le coude reste bas et vers l'arrière
  const coude = b.coude || (b.coude = V3()), poignet = b.poignet || (b.poignet = V3()), gond = b.gond || (b.gond = V3());
  coude.copy(S).addScaledVector(vB, a).addScaledVector(vE, h); poignet.copy(S).add(vA);
  gond.crossVectors(vE, vB).normalize();
  b.haut.position.copy(S); orienter(b.haut, vA.copy(S).sub(coude).normalize(), gond);
  b.avant.position.copy(coude); orienter(b.avant, vA.copy(coude).sub(poignet).normalize(), gond);
  b.main.position.copy(poignet);
  // la main : les doigts suivent « doigts », la paume regarde « paume »
  const y = vA.copy(doigts).negate().normalize(), z = vB.copy(paume).negate(); z.addScaledVector(y, -z.dot(y)).normalize();
  vE.crossVectors(y, z).normalize(); mB.makeBasis(vE, y, z); b.main.quaternion.setFromRotationMatrix(mB);
}
const pD = V3(), dD = V3(), aD = V3(), pG = V3(), dG = V3(), aG_ = V3();
function animerRhonda(r, { tr, en, re, e, dt, t }) {
  const ph = r.phase, u = r.visage.uniforms, [D, g] = r.bras;
  r.u.uEclat.value = mix(1, e, 0.6); r.u.uPouls.value = mix(r.u.uPouls.value, borne(en * 0.9 + re * 0.8 + tr * 0.2), vers(dt, 7));
  finir(r, dt);
  r.robe.rotation.y = t * 0.16 + en * 0.5; // la robe tourne lentement, sa lumière monte dans les plis
  r.tete.rotation.set(tr * 0.16 - en * 0.07 - re * 0.05 + Math.sin(t * 0.6 + ph) * 0.02, Math.sin(t * 0.38 + ph) * 0.26 * (1 - plage(0, 0.6, r.regard)), Math.sin(t * 0.5 + ph) * 0.055 + en * 0.05);
  // ses yeux
  const y = r.yeux; y.prochain -= dt; y.t = Math.min(1, y.t + dt / 0.20); if (y.prochain < 0) { y.prochain = 3 + Math.random() * 4; y.t = 0; }
  const cl = Math.max(0.08, Math.abs(y.t * 2 - 1)); y.x = mix(y.x, Math.sin(t * 0.5 + ph) * 0.8 * (1 - tr), vers(dt, 5));
  u.uYeux.value.set(cl, cl, y.x, 0); u.uHumeur.value.set(plage(0, 0.25, r.joie), tr * 0.5, re, 0);
  // l'anneau
  r.tour.rotation.y += dt * 0.5 * (1 + en * 6); r.disque.rotation.y -= dt * 0.10;
  r.anneau.rotation.z = mix(r.anneau.rotation.z, 0.30 - en * 0.20 + Math.sin(t * 0.4) * 0.04, vers(dt, 3)); r.anneau.rotation.x = 0.20 + Math.sin(t * 0.33 + ph) * 0.05;
  // la main à la baguette bat une mesure à quatre temps ; pour confier une tâche, elle s'élance vers l'agent désigné
  const b = t * 1.95 + ph, s1 = Math.sin(b), s2 = Math.sin(b * 2);
  pD.set(0.195 + s1 * 0.040, 0.640 + s2 * 0.030 + Math.abs(s1) * 0.012, 0.150 + s2 * 0.018);
  dD.set(0.22 + s1 * 0.34, 0.62 + s2 * 0.28, 0.80); aD.set(-0.25, -0.85, 0.35);
  if (tr > 0) { pD.lerp(vC.set(0.150, 0.600, 0.175), tr * 0.6); }
  if (en > 0) { pD.lerp(vC.set(0.085, 0.700 + 0.05 * en, 0.262), en); dD.lerp(vC.set(-0.10, 0.06, 1), en); }
  // l'autre main accompagne, paume ouverte ; elle se pose sur le cœur quand un message lui revient
  pG.set(0.205 + Math.sin(t * 0.9 + ph) * 0.014, 0.545 + Math.sin(t * 1.15 + ph) * 0.020, 0.100);
  dG.set(0.34, -0.18 + Math.sin(t * 1.15 + ph) * 0.12, 0.86); aG_.set(-0.35, 0.86, 0.10);
  if (tr > 0 || re > 0) { const k = Math.max(tr * 0.85, re); pG.lerp(vC.set(0.060, 0.655, 0.118), k); dG.lerp(vC.set(-0.80, 0.42, 0.10), k); aG_.lerp(vC.set(-0.1, 0.1, -1), k); }
  const v = vers(dt, 9);
  D.p.lerp(pD, v); D.doigts.lerp(dD, v); D.paume.lerp(aD, v); poserBras(D, D.p, D.doigts, D.paume);
  // la pointe de la baguette, dans le repère du corps : elle y laisse son ruban
  vA.copy(r.pointe).applyQuaternion(D.main.quaternion).add(D.main.position); vA.x *= -1; r.ruban.suivre(vA, dt); r.ruban.mat.uniforms.uForce.value = (0.25 + en * 1.6) * r.ruban.elan;
  g.p.lerp(pG, v); g.doigts.lerp(dG, v); g.paume.lerp(aG_, v); poserBras(g, g.p, g.doigts, g.paume);
  g.matMain.uniforms.uPli.value = 0.10 + Math.sin(t * 1.15 + ph) * 0.10;
}

// ---------------------------------------------------------------- l'étape de code
function code(O, m) {
  const r = base(m, C.menthe, 1.15), f = r.flotte, G = O.code.groupes, Y = 0.37, mat = matiere(r, 4);
  r.mecanique = new THREE.Group(); r.mecanique.position.y = Y; f.add(r.mecanique);
  // chaque anneau pivote dans le précédent, comme un vrai cardan
  r.c1 = new THREE.Group(); r.c2 = new THREE.Group(); r.cage = new THREE.Group();
  r.mecanique.add(maille(G.lunette, mat), r.c1); r.c1.add(maille(G.cardan1, mat), r.c2); r.c2.add(maille(G.cardan2, mat), r.cage);
  r.roue = maille(G.roue, mat); r.balancier = maille(G.balancier, mat); r.matGemme = gemmeMat();
  r.matGemme.uniforms.uEclat = r.u.uEclat; r.matGemme.uniforms.uPouls = r.u.uPouls;
  r.gemme = maille(G.gemme, r.matGemme); r.cage.add(r.roue, r.balancier, maille(G.sertissure, mat), r.gemme);
  r.matScan = new THREE.MeshBasicMaterial({ color: vif(C.menthe, 1.8), opacity: 0, side: THREE.DoubleSide, ...additif });
  r.scan = maille(O.scan, r.matScan, [0, Y, 0.34]); r.scan.visible = false; f.add(r.scan);
  socle(O, r, C.menthe);
  r.haut = 0.72; r.centre = Y; r.large = 0.34; r.Y = Y; r.h = r.phase * 3;
  return r;
}
// tout est exact : la roue avance d'une dent à chaque battement ; pendant un contrôle, les anneaux s'emballent puis s'alignent
function animerCode(r, { tr, en, re, e, dt, t }) {
  r.u.uEclat.value = e; r.u.uPouls.value = mix(r.u.uPouls.value, borne(re + tr * 0.35 + en * 0.5), vers(dt, 8));
  const elan = r.travail > 0 ? plage(0, 0.15, 1 - r.travail) * (1 - plage(0.35, 0.62, 1 - r.travail)) : 0; // les tours rapides, au début
  r.h += dt * (0.40 + elan * 9);
  const calme = 1 - tr * (1 - elan);
  r.c1.rotation.x = elan > 0.01 ? r.h * 1.0 : mix(r.c1.rotation.x % TAU, Math.sin(r.h) * 0.42 * calme, vers(dt, 4));
  r.c2.rotation.y = elan > 0.01 ? r.h * 1.3 : mix(r.c2.rotation.y % TAU, Math.sin(r.h * 0.77 + 1) * 0.50 * calme, vers(dt, 4));
  r.cage.rotation.x = mix(r.cage.rotation.x, -r.c1.rotation.x * (elan > 0.01 ? 0 : 0.85), vers(dt, 5));
  r.cage.rotation.y = mix(r.cage.rotation.y, -r.c2.rotation.y * (elan > 0.01 ? 0 : 0.85), vers(dt, 5));
  const bat = t * (3 + tr * 5) + r.phase, n = Math.floor(bat), k = borne((bat - n) / 0.22), pas = 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; // une dent, un petit rebond
  if (n !== r.dent) { r.avance = (r.avance || 0) + 1; r.dent = n; }
  r.roue.rotation.z = -((r.avance || 0) + pas) * TAU / 44;
  const o = Math.sin(t * (4.2 + tr * 4)) ; r.balancier.rotation.z = o * 1.5;
  r.gemme.rotation.z = t * 0.25; r.gemme.scale.setScalar(1 + re * 0.16 + tr * 0.03 * Math.sin(t * 7));
  r.matScan.opacity = tr * (1 - elan) * 0.8; r.scan.position.y = r.Y + Math.sin(t * 4.4) * 0.26; r.scan.visible = r.matScan.opacity > 0.01;
}

// ---------------------------------------------------------------- l'humain
function humain(O, m) {
  const r = base(m, C.clair, 1), f = r.flotte;
  r.matVerre = verreMat(); r.matVerre.uniforms.uEclat = r.u.uEclat; r.matVerre.uniforms.uPouls = r.u.uPouls;
  r.matEtoiles = etoileMat();
  r.matLiens = new THREE.LineBasicMaterial({ color: vif(0x8fc0ff, 1.0), opacity: 0.4, depthTest: false, ...additif });
  const g = new THREE.Group(); g.position.y = -0.16; f.add(g); r.buste = g;
  const verre = maille(O.humain.groupes.buste, r.matVerre), liens = new THREE.LineSegments(O.constellation.traits, r.matLiens), pts = new THREE.Points(O.constellation.etoiles, r.matEtoiles);
  verre.renderOrder = 1; liens.renderOrder = 2; pts.renderOrder = 2; g.add(verre, liens, pts);
  r.matCoche = cocheMat();
  r.coche = maille(O.carre, r.matCoche, [0, 0.96, 0.04]); r.coche.scale.setScalar(0.26); r.coche.renderOrder = 3; r.coche.visible = false; f.add(r.coche);
  socle(O, r, C.clair);
  r.haut = 0.80; r.centre = 0.42; r.large = 0.26;
  return r;
}
// la constellation s'éclaire quand on lui parle ; le cercle se ferme et la coche se trace quand il valide
function animerHumain(r, { re, e, dt, t, hauteur }) {
  const k = e * (0.85 + re * 1.2 + Math.sin(t * 1.7 + r.phase) * 0.07);
  r.u.uEclat.value = mix(1, e, 0.7); r.u.uPouls.value = mix(r.u.uPouls.value, borne(re + plage(0, 0.5, r.travail) * 0.35), vers(dt, 6));
  r.buste.rotation.y = Math.sin(t * 0.4 + r.phase) * 0.16;
  r.matEtoiles.uniforms.uForce.value = k; r.matEtoiles.uniforms.uTaille.value = r.taille * hauteur / 900; r.matLiens.opacity = 0.34 * k;
  const w = r.travail > 0 ? (1 - r.travail) * 2.8 : 9, u = r.matCoche.uniforms;
  u.uK.value = borne((w - 0.25) / 0.75); u.uA.value = plage(0.2, 0.35, w) * (1 - plage(2.35, 2.75, w)); r.coche.visible = u.uA.value > 0.01;
}

export const FABRIQUE = { rhonda, agent, code, humain };
export const ANIMER = { rhonda: animerRhonda, agent: animerAgent, code: animerCode, humain: animerHumain };
