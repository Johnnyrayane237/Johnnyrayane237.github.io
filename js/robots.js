// Les robots de la Salle 3D : Rhonda et ses agents, les étapes de code et les humains qui valident,
// posés sur les postes de chaque salle. Ils se passent le travail sous les yeux du visiteur
// en rejouant les échanges réels du film (le fil de js/contenu.js), avec un sous-titre et une caméra de cinéma.
// Tout est dessiné en code, sans fichier 3D à charger :
//   laque bleu nuit et yeux bleus pour les agents IA, nacre et double halo pour Rhonda,
//   drones à anneau menthe pour les étapes de code, silhouettes de verre pour les humains.
import * as THREE from 'three';
import { TROUPES } from './troupes.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const C = { bleu: 0x2f80ff, clair: 0x8db8ff, glace: 0xcfe0ff, blanc: 0xeef4ff, menthe: 0x5cf2b8 };
const vif = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k);
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const doux = (x) => { x = borne(x); return x * x * (3 - 2 * x); };
const rebond = (x) => { x = borne(x); return 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2; };
const mix = (a, b, k) => a + (b - a) * k;
const angleVers = (a, b, k) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * k; };
// une impulsion qui monte puis retombe, quand un état passe de 1 à 0
const impulsion = (x) => (x > 0 ? Math.sin((1 - x) * Math.PI) : 0);

// le temps d'un échange : départ du paquet, vol, puis le travail du destinataire ; une respiration en fin de scène
const DUREE = 3.6, DEPART = 0.35, VOL = 1.15, PAUSE = 2.6;
const TEINTE = { rhonda: C.bleu, agent: C.clair, code: C.menthe, humain: C.glace };

// ---- un studio de lumière, rendu une fois en carte d'environnement : il donne aux coques leurs reflets
function studio(rendu) {
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x01030a);
  const boite = (w, h, couleur, k, pos) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: vif(couleur, k), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m);
  };
  boite(7, 2.2, C.blanc, 2.6, [0, 6, 2.5]);   // la grande boîte à lumière, au-dessus et devant
  boite(2.2, 6, C.bleu, 3.4, [-6, 0.5, -1]);  // la latérale bleue
  boite(1.6, 5, C.glace, 1.6, [6, 1, 2.5]);   // la latérale claire
  boite(9, 0.35, C.clair, 4.5, [0, 1.6, -6]);  // le liseré de contre-jour
  boite(12, 12, 0x0a1a3c, 1, [0, -6, 0]);      // le sol bleu nuit
  const pm = new THREE.PMREMGenerator(rendu);
  const env = pm.fromScene(s, 0.03).texture;
  pm.dispose();
  s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  return env;
}

// ---- les matières lumineuses (shaders maison, légers)
const SOMMET_UV = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const additif = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
// la lueur posée sous chaque robot
const lueurMat = (teinte) => new THREE.ShaderMaterial({
  ...additif, uniforms: { uCouleur: { value: vif(teinte) }, uForce: { value: 0.55 } }, vertexShader: SOMMET_UV,
  fragmentShader: `uniform vec3 uCouleur; uniform float uForce; varying vec2 vUv;
    void main(){ float d = length(vUv - .5) * 2.; float a = pow(max(0., 1. - d), 2.4); gl_FragColor = vec4(uCouleur * a * uForce, 1.); }`,
});
// le pupitre holographique : un cadre et des lignes de texte qui défilent
const ecranMat = (teinte, graine) => new THREE.ShaderMaterial({
  ...additif, side: THREE.DoubleSide, vertexShader: SOMMET_UV,
  uniforms: { uCouleur: { value: vif(teinte, 1.2) }, uTemps: { value: 0 }, uForce: { value: 0 }, uGraine: { value: graine } },
  fragmentShader: `uniform vec3 uCouleur; uniform float uTemps, uForce, uGraine; varying vec2 vUv;
    void main(){
      float b = min(min(vUv.x, 1. - vUv.x), min(vUv.y, 1. - vUv.y));
      float cadre = smoothstep(.04, .0, b);
      float rang = floor(vUv.y * 7. + uTemps * 1.6);
      float lg = .22 + .62 * fract(sin(rang * 12.9898 + uGraine) * 43758.5453);
      float y = fract(vUv.y * 7. + uTemps * 1.6);
      float txt = step(.3, y) * step(y, .62) * step(.1, vUv.x) * step(vUv.x, lg);
      gl_FragColor = vec4(uCouleur * (.12 + txt * .75 + cadre * 1.1) * uForce, 1.);
    }`,
});
// le verre des humains : lumineux sur les bords, traversé de lignes qui montent
const holoMat = (teinte) => new THREE.ShaderMaterial({
  ...additif,
  uniforms: { uCouleur: { value: vif(teinte) }, uTemps: { value: 0 }, uForce: { value: 1 }, uPas: { value: 0.03 } },
  vertexShader: `varying vec3 vN, vV; varying float vY;
    void main(){ vec4 w = modelMatrix * vec4(position, 1.); vY = w.y; vec4 mv = viewMatrix * w; vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform vec3 uCouleur; uniform float uTemps, uForce, uPas; varying vec3 vN, vV; varying float vY;
    void main(){
      float f = pow(1. - abs(dot(normalize(vN), normalize(vV))), 2.);
      float l = .6 + .4 * smoothstep(.3, .7, fract(vY / uPas - uTemps * 1.2));
      gl_FragColor = vec4(uCouleur * (f * 1.5 + .045) * l * uForce, 1.);
    }`,
});

// ---- les formes, partagées par tous les robots
function geometries() {
  const arc = (r, y, a0, a1, n = 24) => new THREE.CatmullRomCurve3(Array.from({ length: n }, (_, i) => {
    const a = a0 + (a1 - a0) * i / (n - 1); return V3(Math.sin(a) * r, y, Math.cos(a) * r);
  }));
  return {
    corps: new THREE.CapsuleGeometry(0.165, 0.1, 10, 28),
    tete: new THREE.SphereGeometry(0.25, 40, 26),
    visiere: new THREE.SphereGeometry(0.257, 40, 14, Math.PI / 2 - 1.08, 2.16, Math.PI * 0.33, Math.PI * 0.33),
    oeil: new THREE.SphereGeometry(0.036, 16, 12),
    bandeau: new THREE.TubeGeometry(arc(0.26, 0.015, -0.8, 0.8), 40, 0.014, 8),
    main: new THREE.SphereGeometry(0.05, 20, 14),
    ceinture: new THREE.TorusGeometry(0.166, 0.007, 6, 72),
    cou: new THREE.TorusGeometry(0.085, 0.02, 8, 36),
    halo: new THREE.TorusGeometry(0.36, 0.006, 6, 120),
    perle: new THREE.SphereGeometry(0.022, 12, 8),
    antenne: new THREE.CylinderGeometry(0.008, 0.008, 0.12, 8),
    bout: new THREE.SphereGeometry(0.026, 14, 10),
    embleme: new THREE.CircleGeometry(0.03, 28),
    emblemeAnneau: new THREE.RingGeometry(0.044, 0.054, 40),
    ecran: new THREE.PlaneGeometry(0.4, 0.22),
    socle: new THREE.TorusGeometry(0.2, 0.005, 4, 72),
    lueur: new THREE.PlaneGeometry(0.8, 0.8),
    arceau: new THREE.TorusGeometry(0.274, 0.014, 8, 48, Math.PI),
    ecouteur: new THREE.CylinderGeometry(0.06, 0.06, 0.05, 24),
    micro: new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V3(0.27, -0.04, 0.03), V3(0.25, -0.2, 0.16), V3(0.09, -0.16, 0.24)), 14, 0.009, 6),
    microBout: new THREE.SphereGeometry(0.02, 12, 8),
    coque: new THREE.SphereGeometry(0.17, 40, 24),
    dome: new THREE.SphereGeometry(0.06, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    anneauDrone: new THREE.TorusGeometry(0.12, 0.005, 8, 64),
    arcDrone: new THREE.TorusGeometry(0.255, 0.0035, 6, 80, 4.4),
    lentille: new THREE.CylinderGeometry(0.078, 0.085, 0.04, 36),
    iris: new THREE.CircleGeometry(0.044, 32),
    nacelle: new THREE.CapsuleGeometry(0.042, 0.08, 6, 16),
    feu: new THREE.TorusGeometry(0.034, 0.006, 6, 24),
    scan: new THREE.PlaneGeometry(0.52, 0.008),
    buste: new THREE.CapsuleGeometry(0.17, 0.07, 10, 28),
    crane: new THREE.SphereGeometry(0.12, 30, 20),
    coche: new THREE.BoxGeometry(1, 1, 1),
    noyau: new THREE.SphereGeometry(1, 18, 12),
    onde: new THREE.RingGeometry(0.94, 1, 96),
  };
}

// le liseré : une lumière rasante sur le bord des coques, qui détache la silhouette de la nuit
function avecLisere(mat, teinte, force) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uLisere = { value: vif(teinte, force) };
    sh.fragmentShader = `uniform vec3 uLisere;\n${sh.fragmentShader}`.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n  totalEmissiveRadiance += uLisere * pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.);');
  };
  mat.customProgramCacheKey = () => `lisere-${teinte}-${force}`;
  return mat;
}
function materiaux(env) {
  return {
    laque: avecLisere(new THREE.MeshPhysicalMaterial({ color: 0x122a5c, metalness: 0.25, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05, envMap: env, envMapIntensity: 1.1 }), C.clair, 0.75),
    nacre: avecLisere(new THREE.MeshPhysicalMaterial({ color: 0x9cb2e0, metalness: 0.05, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.04, sheen: 0.5, sheenColor: new THREE.Color(C.clair), sheenRoughness: 0.4, envMap: env, envMapIntensity: 0.6 }), C.bleu, 1.1),
    visiere: new THREE.MeshPhysicalMaterial({ color: 0x01040c, metalness: 0.7, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.02, envMap: env, envMapIntensity: 1.8 }),
    // la visière des agents : un verre noir qui luit doucement, comme un écran allumé
    visage: new THREE.MeshPhysicalMaterial({ color: 0x020814, emissive: new THREE.Color(0x0d3278), emissiveIntensity: 0.75, metalness: 0.4, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.02, envMap: env, envMapIntensity: 1.5 }),
    lueurs: {}, anneaux: {},
  };
}

// ---- les quatre natures de robots
function base(m) {
  const racine = new THREE.Group(), flotte = new THREE.Group();
  racine.add(flotte);
  return { m, type: m.type, racine, flotte, phase: Math.random() * 6.28, travail: 0, envoi: 0, recoit: 0, regard: 0, regardVers: V3(), eclat: 1, app: 1, yaw: 0, yeux: [] };
}
function socle(G, M, r, teinte) {
  const ml = M.lueurs[teinte] || (M.lueurs[teinte] = lueurMat(teinte));
  const l = new THREE.Mesh(G.lueur, ml); l.rotation.x = -Math.PI / 2; l.position.y = -0.03; r.racine.add(l);
  const ma = M.anneaux[teinte] || (M.anneaux[teinte] = new THREE.MeshBasicMaterial({ color: vif(teinte, 1.2), opacity: 0.55, ...additif }));
  const a = new THREE.Mesh(G.socle, ma); a.rotation.x = Math.PI / 2; a.position.y = -0.03; r.racine.add(a);
}
function halo(G, r, y, inclinaison, rayon, perles, teinte) {
  const g = new THREE.Group(); g.position.y = y; g.rotation.x = Math.PI / 2 + inclinaison; r.flotte.add(g);
  const anneau = new THREE.Mesh(G.halo, new THREE.MeshBasicMaterial({ color: vif(teinte, 1.4), opacity: 0.85, ...additif }));
  anneau.scale.setScalar(rayon); g.add(anneau);
  const tour = new THREE.Group(); g.add(tour);
  for (let i = 0; i < perles; i++) {
    const a = (i / perles) * Math.PI * 2, p = new THREE.Mesh(G.perle, r.matOeil);
    p.position.set(Math.cos(a) * 0.36 * rayon, Math.sin(a) * 0.36 * rayon, 0); tour.add(p);
  }
  return { g, tour };
}
function casque(G, M, r, visage) {
  const mat = new THREE.MeshBasicMaterial({ color: vif(C.clair, 1.25) });
  visage.add(new THREE.Mesh(G.arceau, mat), new THREE.Mesh(G.micro, mat));
  for (const c of [-1, 1]) { const e = new THREE.Mesh(G.ecouteur, M.laque); e.position.set(c * 0.268, 0, 0); e.rotation.z = Math.PI / 2; visage.add(e); }
  const b = new THREE.Mesh(G.microBout, r.matOeil); b.position.set(0.09, -0.16, 0.24); visage.add(b);
}

// l'agent IA (et Rhonda, en nacre) : corps, tête à visière, mains flottantes, pupitre holographique
function agent(G, M, m) {
  const r = base(m), f = r.flotte, rh = m.type === 'rhonda';
  const teinte = rh ? C.bleu : C.clair, coque = rh ? M.nacre : M.laque;
  const corps = new THREE.Mesh(G.corps, coque); corps.position.y = 0.25; corps.scale.set(1, 1, 0.9); f.add(corps);
  r.matAccent = new THREE.MeshBasicMaterial({ color: vif(teinte, 1.6) }); r.baseAccent = r.matAccent.color.clone();
  const ceinture = new THREE.Mesh(G.ceinture, r.matAccent); ceinture.position.y = 0.19; ceinture.rotation.x = Math.PI / 2; ceinture.scale.set(1.03, 0.93, 1); f.add(ceinture);
  const cou = new THREE.Mesh(G.cou, M.visiere); cou.position.y = 0.49; cou.rotation.x = Math.PI / 2; f.add(cou);
  // l'emblème : un point pour un agent, un anneau et son point pour Rhonda
  const emb = new THREE.Mesh(G.embleme, r.matAccent); emb.position.set(0, 0.29, 0.151); f.add(emb);
  if (rh) { const an = new THREE.Mesh(G.emblemeAnneau, r.matAccent); an.position.copy(emb.position); f.add(an); }
  // la tête
  r.tete = new THREE.Group(); r.tete.position.y = 0.7; f.add(r.tete);
  const visage = new THREE.Group(); visage.scale.set(1.16, 0.9, 1); r.tete.add(visage);
  visage.add(new THREE.Mesh(G.tete, coque), new THREE.Mesh(G.visiere, rh ? M.visiere : M.visage));
  r.matOeil = new THREE.MeshBasicMaterial({ color: vif(rh ? C.blanc : C.clair, 2.2) }); r.baseOeil = r.matOeil.color.clone();
  if (rh) { const b = new THREE.Mesh(G.bandeau, r.matOeil); visage.add(b); r.yeux.push(b); }
  else for (const x of [-0.085, 0.085]) { const o = new THREE.Mesh(G.oeil, r.matOeil); o.position.set(x, 0.015, 0.246); o.scale.set(1.2, 0.85, 0.3); visage.add(o); r.yeux.push(o); }
  if (m.role === 'voix') casque(G, M, r, visage);
  else if (!rh) {
    const ant = new THREE.Mesh(G.antenne, M.visiere); ant.position.y = 0.31; visage.add(ant);
    r.matBout = new THREE.MeshBasicMaterial({ color: vif(teinte, 2) }); r.baseBout = r.matBout.color.clone();
    const bout = new THREE.Mesh(G.bout, r.matBout); bout.position.y = 0.38; visage.add(bout);
  }
  r.mains = [-1, 1].map((c) => { const h = new THREE.Mesh(G.main, coque); h.position.set(c * 0.25, 0.24, 0.03); f.add(h); return h; });
  r.matEcran = ecranMat(teinte, Math.random() * 100);
  r.ecran = new THREE.Mesh(G.ecran, r.matEcran); r.ecran.position.set(0, 0.2, 0.3); r.ecran.rotation.x = -1.05; r.ecran.visible = false; f.add(r.ecran);
  // les halos : double pour Rhonda, simple pour un agent chef d'équipe
  if (rh) r.halos = [halo(G, r, 0.74, 0.42, 1.05, 3, C.bleu), halo(G, r, 0.68, -0.5, 1.3, 1, C.clair)];
  else if (m.role === 'chef') r.halos = [halo(G, r, 0.72, 0.35, 0.98, 2, C.clair)];
  socle(G, M, r, teinte);
  r.haut = rh ? 0.94 : 1.08; r.centre = 0.45; r.large = 0.3;
  return r;
}
// l'étape de code : un drone sans visage humain, un œil unique, deux nacelles et des feux menthe
function drone(G, M, m) {
  const r = base(m), f = r.flotte, t = C.menthe, Y = 0.34;
  const coque = new THREE.Mesh(G.coque, M.laque); coque.position.y = Y; coque.scale.set(1, 0.94, 1); f.add(coque);
  const dome = new THREE.Mesh(G.dome, M.visiere); dome.position.y = Y + 0.145; f.add(dome);
  r.matAccent = new THREE.MeshBasicMaterial({ color: vif(t, 1.15) }); r.baseAccent = r.matAccent.color.clone();
  // deux nacelles sur les flancs, un feu au bout de chacune : une silhouette de drone, lisible sous tous les angles
  for (const c of [-1, 1]) {
    const n = new THREE.Mesh(G.nacelle, M.laque); n.position.set(c * 0.2, Y, -0.01); n.rotation.z = Math.PI / 2; f.add(n);
    const feu = new THREE.Mesh(G.feu, r.matAccent); feu.position.set(c * 0.27, Y, -0.01); feu.rotation.y = Math.PI / 2; f.add(feu);
  }
  // l'anneau de sustentation sous la coque, et un arc fin qui tourne autour d'elle (vite quand il contrôle)
  const anneau = new THREE.Mesh(G.anneauDrone, r.matAccent); anneau.position.y = Y - 0.2; anneau.rotation.x = Math.PI / 2; f.add(anneau);
  r.arc = new THREE.Mesh(G.arcDrone, new THREE.MeshBasicMaterial({ color: vif(t, 0.7), opacity: 0.5, ...additif }));
  r.arc.position.y = Y; r.arc.rotation.x = Math.PI / 2; f.add(r.arc);
  // l'œil : une grande lentille noire et son iris menthe
  const lentille = new THREE.Mesh(G.lentille, M.visiere); lentille.position.set(0, Y, 0.152); lentille.rotation.x = Math.PI / 2; f.add(lentille);
  r.matOeil = new THREE.MeshBasicMaterial({ color: vif(t, 2) }); r.baseOeil = r.matOeil.color.clone();
  const iris = new THREE.Mesh(G.iris, r.matOeil); iris.position.set(0, Y, 0.173); f.add(iris); r.yeux.push(iris);
  r.matScan = new THREE.MeshBasicMaterial({ color: vif(t, 1.8), opacity: 0, side: THREE.DoubleSide, ...additif });
  r.scan = new THREE.Mesh(G.scan, r.matScan); r.scan.position.set(0, 0.34, 0.3); r.scan.visible = false; f.add(r.scan);
  socle(G, M, r, t);
  r.haut = 0.54; r.centre = 0.34; r.large = 0.3;
  return r;
}
// l'humain : une silhouette de verre, et une coche menthe quand la personne valide
function humain(G, M, m) {
  const r = base(m), f = r.flotte;
  r.matHolo = holoMat(C.glace);
  // des épaules larges et une tête bien détachée : une personne, pas une bouteille
  const buste = new THREE.Mesh(G.buste, r.matHolo); buste.position.y = 0.2; buste.scale.set(1.5, 1, 0.72); f.add(buste);
  const crane = new THREE.Mesh(G.crane, r.matHolo); crane.position.y = 0.58; f.add(crane);
  r.matCoche = new THREE.MeshBasicMaterial({ color: vif(C.menthe, 1.8), transparent: true, opacity: 0, depthWrite: false });
  r.coche = new THREE.Group(); r.coche.position.set(0, 0.86, 0); r.coche.visible = false; f.add(r.coche);
  const t1 = new THREE.Mesh(G.coche, r.matCoche); t1.scale.set(0.085, 0.024, 0.024); t1.position.set(-0.03, -0.03, 0); t1.rotation.z = -Math.PI / 4;
  const t2 = new THREE.Mesh(G.coche, r.matCoche); t2.scale.set(0.19, 0.024, 0.024); t2.position.set(0.058, 0.012, 0); t2.rotation.z = Math.atan2(0.14, 0.12);
  r.coche.add(t1, t2);
  socle(G, M, r, C.glace);
  r.haut = 0.72; r.centre = 0.36; r.large = 0.28;
  return r;
}
const FABRIQUE = { rhonda: agent, agent, code: drone, humain };

// ================================================================ la troupe d'une salle et sa mise en scène
export function creerRobots(scene, rendu, camera) {
  const G = geometries(), M = materiaux(studio(rendu));
  const racine = new THREE.Group(); racine.visible = false; scene.add(racine);
  // l'éclairage des robots (les particules n'en dépendent pas) : une lumière de face, un contre-jour bleu
  const cle = new THREE.DirectionalLight(C.blanc, 1.5); cle.position.set(3, 7, 8);
  const contre = new THREE.DirectionalLight(C.bleu, 2.2); contre.position.set(-5, 3, -7);
  racine.add(new THREE.HemisphereLight(C.glace, 0x02040c, 0.5), cle, contre);

  // le paquet de travail qui vole d'un poste à l'autre, avec sa traînée
  const paquet = new THREE.Group(); paquet.visible = false; racine.add(paquet);
  const matNoyau = new THREE.MeshBasicMaterial({ color: vif(C.clair, 2) });
  const noyau = new THREE.Mesh(G.noyau, matNoyau); paquet.add(noyau);
  const NT = 60, geoT = new THREE.BufferGeometry();
  geoT.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NT * 3), 3));
  geoT.setAttribute('aK', new THREE.BufferAttribute(Float32Array.from({ length: NT }, (_, i) => i / (NT - 1)), 1));
  const matT = new THREE.ShaderMaterial({
    ...additif, uniforms: { uCouleur: { value: vif(C.clair) }, uTaille: { value: 1 } },
    vertexShader: `attribute float aK; uniform float uTaille; varying float vK;
      void main(){ vK = aK; vec4 mv = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = uTaille * (1. - aK * .8) * 70. / -mv.z; }`,
    fragmentShader: `uniform vec3 uCouleur; varying float vK;
      void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, 0., d); gl_FragColor = vec4(uCouleur * a * a * (1. - vK) * 1.4, 1.); }`,
  });
  const trainee = new THREE.Points(geoT, matT); trainee.frustumCulled = false; paquet.add(trainee);
  const courbe = new THREE.QuadraticBezierCurve3(V3(), V3(), V3()), tmp = V3();
  // les ondes : l'arrivée d'un paquet, ou Rhonda qui confie une tâche
  const ondes = [0, 1, 2].map(() => {
    const o = new THREE.Mesh(G.onde, new THREE.MeshBasicMaterial({ color: vif(C.clair), opacity: 0, side: THREE.DoubleSide, ...additif }));
    o.visible = false; racine.add(o); return o;
  });
  let prochaine = 0;
  const onde = (p, teinte, taille) => { const o = ondes[prochaine++ % ondes.length]; o.position.copy(p); o.rotation.set(-Math.PI / 2, 0, 0); o.material.color.copy(vif(teinte, 1.5)); o.userData = { t: 0, taille }; o.visible = true; };
  // le pied d'un poste : sous le robot s'il y en a un, sinon sous le poste
  const pied = (eq, n) => { const r = acteur(eq, n); return r ? r.racine.position.clone() : point(eq, n).add(V3(0, -0.2, 0)); };

  const cache = new Map();
  let equipe = null;

  function construire(plan, cfg, lieu) {
    const groupe = new THREE.Group();
    const presents = cfg.membres.filter((m) => lieu[m.n]);
    const ancre = (m) => lieu[m.n].clone().add(V3(...(m.d || [0, 0, 0])));
    // une échelle commune à la salle : assez grande pour se lire, jamais au point que deux robots se touchent
    let dmin = Infinity;
    presents.forEach((a, i) => presents.slice(i + 1).forEach((b) => { dmin = Math.min(dmin, ancre(a).distanceTo(ancre(b))); }));
    const S = borne(dmin * 0.62, 0.3, 0.72);
    const robots = presents.map((m) => {
      const r = FABRIQUE[m.type](G, M, m);
      const k = m.echelle ?? (m.type === 'rhonda' ? 1.6 : m.role === 'chef' ? 1.3 : 1);
      r.taille = Math.min(S * k, m.type === 'rhonda' ? 1.05 : 0.95);
      r.ancre = ancre(m);
      r.racine.position.copy(r.ancre); r.racine.position.y -= r.centre * r.taille;
      groupe.add(r.racine);
      return r;
    });
    const script = plan.fil.evenements.map(([de, vers, texte]) => ({ de, vers, texte }));
    return { groupe, robots, parNom: new Map(robots.map((r) => [r.m.n, r])), script, cfg, plan, lieu, S, i: -1, t: 0, pause: 0, joues: 0, tours: 0, actifs: null };
  }

  const acteur = (eq, n) => eq.parNom.get(eq.cfg.alias?.[n] ?? n);
  // le point d'un poste : le cœur du robot s'il y en a un, sinon le poste lui-même (un outil, un fichier)
  function point(eq, n, cible = V3()) {
    const r = acteur(eq, n);
    if (r) return cible.copy(r.racine.position).setY(r.racine.position.y + r.centre * r.taille);
    return cible.copy(eq.lieu[n] || eq.lieu[eq.cfg.alias?.[n]] || V3());
  }
  const nomDe = (eq, n) => {
    const r = acteur(eq, n);
    return r ? r.m.nom : eq.cfg.noms?.[n] ?? eq.plan.etiquettes?.find((e) => e.n === n)?.t ?? n;
  };
  // le sous-titre : « Rhonda → Trésorier », puis la phrase du fil sans répéter qui parle
  function signaler(eq, ev) {
    if (!api.surEvenement) return;
    if (!ev) { api.surEvenement(null); return; }
    const de = nomDe(eq, ev.de), vers = nomDe(eq, ev.vers);
    let texte = ev.texte.replace(/<[^>]+>/g, '').replace(/^[^:→]{1,40}→[^:]{1,40} : /, '');
    if (texte.startsWith(`${de} : `)) texte = texte.slice(de.length + 3);
    api.surEvenement({ qui: ev.de === ev.vers ? de : `${de} → ${vers}`, texte: texte.charAt(0).toUpperCase() + texte.slice(1) });
  }

  function lancer(eq, ev) {
    ev.arrive = false;
    const A = acteur(eq, ev.de), B = acteur(eq, ev.vers);
    const pa = point(eq, ev.de), pb = point(eq, ev.vers);
    eq.actifs = new Set([A, B].filter(Boolean));
    if (A) { A.envoi = 1; A.regard = 1; A.regardVers.copy(pb); if (A.type === 'rhonda' && A !== B) onde(pied(eq, ev.de), C.bleu, 1.1 * A.taille); }
    if (ev.de === ev.vers || A && A === B) { if (B) { B.travail = 1; B.recoit = 1; } ev.arrive = true; }
    else {
      const mil = pa.clone().add(pb).multiplyScalar(0.5);
      mil.y += 0.25 + pa.distanceTo(pb) * 0.2;
      courbe.v0.copy(pa); courbe.v1.copy(mil); courbe.v2.copy(pb);
      const teinte = TEINTE[A ? A.type : 'humain'];
      matNoyau.color.copy(vif(teinte, 2)); matT.uniforms.uCouleur.value.copy(vif(teinte, 0.8));
      noyau.scale.setScalar(0.06 * Math.max(0.6, eq.S) / 0.6);
      matT.uniforms.uTaille.value = 1.25 * Math.max(0.6, eq.S) * rendu.getPixelRatio();
    }
    signaler(eq, ev);
  }
  function suivant(eq) {
    eq.i++;
    if (eq.i >= eq.script.length) { eq.i = -1; eq.pause = PAUSE; eq.tours++; eq.actifs = null; paquet.visible = false; signaler(eq, null); return; }
    eq.t = 0; eq.joues++;
    lancer(eq, eq.script[eq.i]);
  }
  function voler(eq, ev) {
    if (ev.arrive && !paquet.visible) return;
    const u = (eq.t - DEPART) / VOL;
    if (u < 0) { paquet.visible = false; return; }
    if (u >= 1) {
      paquet.visible = false;
      if (!ev.arrive) {
        ev.arrive = true;
        const B = acteur(eq, ev.vers);
        if (B) { B.recoit = 1; B.travail = 1; }
        onde(pied(eq, ev.vers), B ? TEINTE[B.type] : C.glace, 0.9 * (B ? B.taille : eq.S));
      }
      return;
    }
    paquet.visible = true;
    const k = doux(u);
    courbe.getPoint(k, noyau.position);
    const pos = geoT.attributes.position;
    for (let j = 0; j < NT; j++) { courbe.getPoint(Math.max(0, k - j * 0.008), tmp); pos.setXYZ(j, tmp.x, tmp.y, tmp.z); }
    pos.needsUpdate = true;
  }

  function animer(r, dt, t, eq) {
    // l'apparition, en cascade
    r.app += dt * 1.5;
    r.racine.visible = r.app > 0;
    r.racine.scale.setScalar(Math.max(1e-4, r.taille * rebond(r.app)));
    r.envoi = Math.max(0, r.envoi - dt / 0.9);
    r.recoit = Math.max(0, r.recoit - dt / 0.75);
    r.travail = Math.max(0, r.travail - dt / 2.8);
    r.regard = Math.max(0, r.regard - dt / 2.4);
    const tr = doux(r.travail * 1.5), en = impulsion(r.envoi), re = impulsion(r.recoit);
    // face à la caméra ; tourné vers son destinataire quand il envoie
    const p = r.racine.position;
    let cap = Math.atan2(camera.position.x - p.x, camera.position.z - p.z);
    if (r.regard > 0) cap = angleVers(cap, Math.atan2(r.regardVers.x - p.x, r.regardVers.z - p.z), doux(r.regard * 1.6) * 0.8);
    r.yaw = angleVers(r.yaw, cap, 1 - Math.exp(-dt * 4));
    r.racine.rotation.y = r.yaw;
    // le flottement, l'élan de l'envoi, le petit choc de la réception
    r.flotte.position.y = Math.sin(t * 1.7 + r.phase) * 0.025;
    r.flotte.rotation.x = en * 0.18 - re * 0.07;
    r.flotte.rotation.z = Math.sin(t * 0.9 + r.phase) * 0.025;
    const sq = re * 0.06; r.flotte.scale.set(1 + sq, 1 - sq, 1 + sq);
    // la mise au point par la lumière : les deux robots de l'échange brillent, les autres s'effacent un peu
    const vise = eq.actifs ? (eq.actifs.has(r) ? 1.3 : 0.55) : 1;
    r.eclat = mix(r.eclat, vise, 1 - Math.exp(-dt * 3));
    if (r.matOeil) r.matOeil.color.copy(r.baseOeil).multiplyScalar(r.eclat * (1 + tr * 0.5 + re * 1.4));
    if (r.matAccent) r.matAccent.color.copy(r.baseAccent).multiplyScalar(r.eclat * (1 + re));
    if (r.type === 'agent') { const cligne = (t * 0.23 + r.phase) % 1 < 0.025 ? 0.15 : 1; for (const o of r.yeux) o.scale.y = 0.8 * cligne; }
    if (r.tete) {
      r.tete.rotation.y = Math.sin(t * 0.43 + r.phase * 3) * 0.3 * (1 - tr) * (1 - doux(r.regard));
      r.tete.rotation.x = tr * 0.3 + Math.sin(t * 8 + r.phase) * 0.025 * tr;
    }
    if (r.mains) r.mains.forEach((h, i) => {
      const c = i ? 1 : -1;
      let x = mix(c * 0.25, c * 0.09, tr), y = mix(0.24 + Math.sin(t * 1.3 + r.phase + i * 2) * 0.02, 0.23 + Math.abs(Math.sin(t * 15 + i * 1.9)) * 0.03, tr), z = mix(0.03, 0.25, tr);
      if (i) { x = mix(x, 0.15, en); y = mix(y, 0.44, en); z = mix(z, 0.36, en); }
      h.position.set(x, y, z);
    });
    if (r.ecran) {
      const u = r.matEcran.uniforms;
      u.uForce.value = mix(u.uForce.value, tr * r.eclat, 1 - Math.exp(-dt * 6)); u.uTemps.value = t;
      r.ecran.visible = u.uForce.value > 0.01;
    }
    if (r.matBout) r.matBout.color.copy(r.baseBout).multiplyScalar(r.eclat * (0.7 + 0.45 * Math.sin(t * 3 + r.phase) + re * 2));
    if (r.halos) r.halos.forEach((h, i) => { h.tour.rotation.z += dt * (i ? -0.5 : 0.7) * (1 + en * 5); });
    if (r.arc) r.arc.rotation.z += dt * (0.8 + tr * 7);
    if (r.scan) { r.matScan.opacity = tr * 0.9; r.scan.position.y = 0.34 + Math.sin(t * 5.5) * 0.19; r.scan.visible = tr > 0.01; }
    if (r.matHolo) { const u = r.matHolo.uniforms; u.uForce.value = r.eclat * (0.85 + re * 1.3 + Math.sin(t * 1.7 + r.phase) * 0.08); u.uTemps.value = t; u.uPas.value = 0.032 * r.taille; }
    if (r.coche) { const v = doux(r.travail * 2.2); r.matCoche.opacity = v; r.coche.visible = v > 0.01; r.coche.scale.setScalar(0.55 + 0.45 * rebond((1 - r.recoit) * 1.4)); }
  }

  function montrer(plan, lieu) {
    cacher();
    const cfg = plan && TROUPES[plan.id];
    if (!cfg || !plan.fil || !lieu) return false;
    let eq = cache.get(plan.id);
    if (!eq) { eq = construire(plan, cfg, lieu); cache.set(plan.id, eq); racine.add(eq.groupe); }
    equipe = eq; eq.groupe.visible = true; racine.visible = true;
    Object.assign(eq, { i: -1, t: 0, pause: 1.1, joues: 0, tours: 0, actifs: null });
    eq.robots.forEach((r, k) => { Object.assign(r, { app: -k * 0.07, travail: 0, envoi: 0, recoit: 0, regard: 0, eclat: 1 }); r.racine.visible = false; });
    return true;
  }
  function cacher() {
    if (equipe) equipe.groupe.visible = false;
    equipe = null; racine.visible = false; paquet.visible = false;
    ondes.forEach((o) => { o.visible = false; });
    if (api.surEvenement) api.surEvenement(null);
  }
  function maj(dt, t) {
    const eq = equipe;
    if (!eq) return;
    if (eq.pause > 0) { eq.pause -= dt; if (eq.pause <= 0) suivant(eq); }
    else {
      eq.t += dt;
      const ev = eq.script[eq.i];
      if (ev) voler(eq, ev);
      if (eq.t >= DUREE) suivant(eq);
    }
    for (const r of eq.robots) animer(r, dt, t, eq);
    for (const o of ondes) {
      if (!o.visible) continue;
      o.userData.t += dt / 0.85;
      const k = o.userData.t;
      if (k >= 1) { o.visible = false; continue; }
      o.scale.setScalar(o.userData.taille * (0.2 + doux(k) * 1.1));
      o.material.opacity = (1 - k) ** 1.6 * 0.9;
    }
  }

  const api = {
    surEvenement: null,
    montrer, cacher, maj,
    get actif() { return Boolean(equipe); },
    // la scène a-t-elle assez joué pour la visite guidée ? (un tour complet, ou quelques échanges)
    fini(max) { return Boolean(equipe) && (equipe.tours > 0 || equipe.joues > max); },
    // ce que la caméra doit cadrer : les deux postes de l'échange en cours (rien pendant la respiration)
    focus() {
      const eq = equipe;
      if (!eq || eq.pause > 0 || eq.i < 0) return null;
      const ev = eq.script[eq.i];
      // le rayon de chacun : la moitié d'un robot (ou d'un poste sans robot), halos compris
      const rayon = (n) => { const r = acteur(eq, n); return (r ? r.taille : eq.S) * 0.72; };
      return { a: point(eq, ev.de), b: point(eq, ev.vers), i: eq.i, s: eq.S, ra: rayon(ev.de), rb: rayon(ev.vers) };
    },
    // l'écart entre un point et le robot le plus proche, mesuré en tailles de robot :
    // la caméra de cinéma s'en sert pour ne jamais frôler un robot du premier plan
    proche(p) {
      if (!equipe) return Infinity;
      let m = Infinity;
      const c = V3();
      for (const r of equipe.robots) {
        c.copy(r.racine.position); c.y += r.centre * r.taille;
        m = Math.min(m, p.distanceTo(c) / Math.max(r.taille, 0.2));
      }
      return m;
    },
    // la place d'un robot posé sur un poste, pour écrire son étiquette au-dessus de lui
    poste(n) {
      const r = equipe?.parNom.get(n);
      if (!r || r.m.etiquette === false) return null;
      const [dx, dy] = r.m.d || [0, 0];
      return { dx, haut: dy + (r.haut - r.centre) * r.taille + 0.1, large: r.large * r.taille };
    },
    // la légende de la salle : qui travaille ici, et la vraie nature de chacun
    legende(plan) {
      const cfg = plan && TROUPES[plan.id];
      if (!cfg) return '';
      const types = new Set(cfg.membres.map((m) => m.type));
      const puces = [
        types.has('rhonda') && '<li class="l-rhonda">Rhonda</li>',
        types.has('agent') && `<li class="l-ia">${cfg.libIA || 'Agent IA'}</li>`,
        types.has('code') && '<li class="l-code">Étape de code</li>',
        types.has('humain') && '<li class="l-humain">Humain</li>',
      ].filter(Boolean);
      return `<p class="troupe-resume">${cfg.resume}</p><ul class="legende mono">${puces.join('')}</ul>`;
    },
  };
  return api;
}
