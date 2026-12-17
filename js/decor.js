// Les décors de la Station Horizon : un observatoire suspendu dans la nuit, dont chaque projet est une pièce.
// Chaque lieu (une photographie, et son film en boucle : voir js/lieux.js) enveloppe la scène comme une toile de fond de cinéma,
// mais une toile EN RELIEF : les murs glissent selon leur distance quand la caméra se déplace. Et il VIT avec la scène :
//   - les murs bougent au même rythme que les particules devant eux (mêmes formules que le nuage de salle-3d.js) ;
//   - une lueur suit sur les murs chaque message qui vole d'un robot à l'autre ;
//   - quand le message arrive, une onde parcourt l'architecture, à la couleur de celui qui le reçoit ;
//   - le lieu entier se reflète dans la laque, la porcelaine et le verre des personnages (js/matieres.js).
// Le décor écoute la scène, il ne la dirige jamais : la chorégraphie des robots ne dépend pas de lui.
// Deux façons de s'en servir : aller(salle) dans la Salle 3D, où le temps ouvre l'iris d'un lieu à l'autre ;
// suivre(a, b, m) dans le film de l'accueil, où c'est le défilement qui l'ouvre, et qui peut donc le refermer.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { FLUX } from './formes.js';
import { LIEUX_PHOTO, CLES_VIE, RELIEF } from './lieux.js';
import { commun } from './matieres.js';

// Une pièce par salle.
//   image : le lieu (media/decors/<image>.webp, sa version -petit pour le téléphone, son film dans media/lieux)
//   force : sa lumière, si ce n'est pas l'habituelle (js/lieux.js) ; tours : combien de fois le lieu et son miroir font le tour (entier : aucun raccord visible)
//   vie   : ce qui bouge en accord avec la scène ; sans cette ligne, la vie habituelle du lieu (js/lieux.js)
const PIECES = {
  // l'ouverture : l'observatoire, encore endormi
  logo: { image: 'observatoire', force: 0.5, tours: 2.5, vie: { filets: 0.4, eau: 1 } },
  sphere: { image: 'observatoire', force: 0.5, tours: 2.5, vie: { filets: 0.4, eau: 1 } },
  // Encaisse 2 : la grande nef de Rhonda
  rhonda: { image: 'observatoire', tours: 2.5 },
  // le Radar : la salle de veille et sa grande antenne
  radar: { image: 'veille', tours: 2.5 },
  // l'Éclaireur : la galerie des lentilles, pour examiner un site de près
  eclaireur: { image: 'lentilles', tours: 2.5 },
  // le doublage : la chambre des ondes, qui vibre avec la voix
  doublage: { image: 'ondes', tours: 2 },
  // Lucie : le grand standard, ses fils de verre et la ligne qui attend au fond
  standardiste: { image: 'standard', tours: 2.5 },
  // les rendez-vous par SMS : la salle des heures, dont les créneaux s'allument
  sms: { image: 'heures', tours: 2.5 },
  // les devis : la salle des plans
  devis: { image: 'plans', tours: 2.5 },
  // l'Aiguilleur : les rails qui convergent vers le prisme
  aiguilleur: { image: 'aiguillage', tours: 2.5 },
  // le rapport de ventes : la salle des colonnes
  rapport: { image: 'colonnes', tours: 2.5 },
  // la synchronisation : la salle des mécanismes, son horloge et ses archives
  doublons: { image: 'mecanismes', tours: 2.5 },
  // l'atelier : le planétarium
  atelier: { image: 'planetarium', tours: 2.5 },
  // les sites web : la galerie des fenêtres
  ecran: { image: 'fenetres', tours: 2.5 },
  // les films : la salle de projection, dont le faisceau traverse la brume
  pellicule: { image: 'projection', tours: 2.5 },
  // l'épilogue : la grande terrasse, ouverte sur l'horizon
  horizon: { image: 'terrasse', tours: 2.5 },
};
for (const p of Object.values(PIECES)) p.force ??= LIEUX_PHOTO[p.image].force; // sans précision, la lumière habituelle du lieu
const GLACE = new THREE.Color(0x8db8ff), mix = THREE.MathUtils.lerp;
const IMPACTS = 3, VIE_ONDE = 1.9; // trois ondes au plus en même temps, chacune traverse la salle en un peu moins de deux secondes
const DISTANCE = 46, LATITUDE = 2.6; // le mur du fond est à 46 pas ; au-delà de quelques pas, le visiteur avance de moins en moins

const SOMMET = 'varying vec3 vD; varying vec2 vUv; void main(){ vD = position; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const LIEU = /* glsl */`
  uniform sampler2D tA, tB, tFilm; uniform vec4 uPiece[2], uFuite[2], uFond[2], uVie[4], uFiche, uVol, uImpact[${IMPACTS}]; uniform vec3 uPas[2];
  uniform vec2 uAz, uFilm, uLod, uPixels; uniform mat3 uBascule; uniform float uM, uTemps, uBrume, uFicheDose; uniform vec3 uNuit, uCam, uAvant, uVolTeinte, uImpactTeinte[${IMPACTS}]; varying vec3 vD; varying vec2 vUv;
  ${RELIEF}
  vec2 cadre(vec4 piece, float az, float el) { // de la direction regardée à la photographie, répétée en miroir tout autour de la scène
    float k = mod(az / piece.w + .5, 2.); return vec2(k > 1. ? 2. - k : k, piece.x + el / (piece.w * piece.z));
  }
  // P : le point de la scène qui se trouve juste devant ce bout de mur ; c'est lui qui accorde le mur aux particules
  vec3 peindre(sampler2D t, int i, float azm, float elm, vec3 P, vec3 d) {
    vec4 piece = uPiece[i], vie = uVie[i * 2], vie2 = uVie[i * 2 + 1]; float az = mod(azm - uAz[i] + 3.14159265, 6.2831853) - 3.14159265, el = elm;
    // le relief : ce point de l'image est-il près ou loin ? On le devine, on corrige, on vérifie
    vec2 uv = cadre(piece, az, el); float m = 0., sa = sin(azm), ca = cos(azm), se = sin(elm);
    vec2 pas = vec2(dot(uPas[i], vec3(ca, 0., sa)), dot(uPas[i], vec3(-se * sa, cos(elm), se * ca)));
    for (int j = 0; j < 2; j++) { m = proche(uv, uFuite[i], uFond[i]); uv = cadre(piece, az + pas.x * m, el + pas.y * m); }
    az += pas.x * m; el += pas.y * m;
    float x = uv.x, y = uv.y, brut = az / piece.w + .5, eau = smoothstep(0., -.02, el) * vie.w, fond = max(0., -el);
    x += (sin(fond * 90. + uTemps * .7) * .0007 + sin(fond * 37. - uTemps * .45 + az * 9.) * .0010) * eau;
    // la voix : la même onde que les barres de particules, juste derrière elles
    float voix = vie.y > .001 ? abs(sin(uTemps * 2.4 + P.x * 1.9 + sin(uTemps * .7 + P.x * .6) * 2.)) * vie.y : 0.;
    x += voix * sin(y * 46. + uTemps * 3.) * .0010;
    uv = vec2(clamp(x, .002, .998), clamp(y < .004 ? abs(.008 - y) * .6 + .0016 : y, .004, .996));
    vec3 photo = textureLod(t, uv, uLod[i]).rgb, c = photo;
    if (uFilm[i] > .002) c = filmer(c, textureLod(t, uv, uLod[i] + 1.6).rgb, texture2D(tFilm, uv).rgb, uFilm[i]);
    float ombre = mix(1., 1. - .72 * smoothstep(.10, .42, fond), eau) // l'eau s'assombrit en venant vers nous
      * smoothstep(1.25, .90, y) * mix(.30, 1., smoothstep(-.10, .20, y)) * smoothstep(-.75, -.15, y) // l'image s'éteint en haut ; en bas, l'eau se prolonge
      * smoothstep(3.1416, 2.75, abs(az)), nu = clarte(photo) * ombre; // juste derrière la scène, la nuit : c'est là que l'image rejoint son miroir
    c = etalonner(pow(max(c, 0.), vec3(2.2))) * ombre;
    // ---- la vie du lieu : elle n'éclaire que ce qui est déjà lumineux dans l'image
    float clair = smoothstep(.04, .34, nu), k = 1.;
    if (uBrume > .001) k += uBrume * (brume(vec2(brut * 5. + uTemps * .022, y * 4.5 - uTemps * .010)) - .5) * 1.5 / max(m, .6); // la brume dérive, plus dense au loin
    if (vie.x > .001) k += vie.x * clair * 1.7 * filets(brut, y, uTemps);
    if (vie.y > .001) k += (voix - .42 * vie.y) * .95;
    if (vie.z > .001) k += vie.z * smoothstep(.1, .36, nu) * .6 * sin(uTemps * (1.2 + 2. * hasard(floor(uv * 420.))) + hasard(floor(uv * 420.) + 7.) * 40.);
    // le faisceau du radar : même angle et même vitesse que le balayage des particules, avec une avant-garde douce
    if (vie2.x > .001) { float ba = mod(uTemps * 1.25 - atan(d.z, d.x), 6.28318), fa = exp(-ba * 1.5) * smoothstep(0., .18, ba); k += vie2.x * (1.3 * fa - .2); c += vie2.x * vec3(.002, .012, .036) * fa * smoothstep(.6, 0., abs(el)); }
    if (vie2.y > .001) k += vie2.y * clair * 2. * pow(.5 + .5 * sin((P.x - uTemps * ${FLUX.vitesse}) * 2.6), 8.);
    if (vie2.z > .001) k += vie2.z * 1.5 * smoothstep(.07, 0., abs(fract(P.y * .22 - uTemps * .18) - .5)) * (.25 + clair);
    if (vie2.w > .001) { vec2 casier = floor(vec2(x * 34., y * 19.)); k += vie2.w * smoothstep(.13, .16, abs(x - .5)) * smoothstep(.16, .42, nu) * (1.4 * smoothstep(.1, .8, sin(uTemps * (.35 + .5 * hasard(casier)) + hasard(casier + 3.) * 40.)) - .55); }
    return c * max(k, .25) * piece.y;
  }
  void main() {
    #ifdef PANORAMA
    float lon = (vUv.x - .5) * 6.28318, lat = (vUv.y - .5) * 3.14159; vec3 d = vec3(sin(lon) * cos(lat), sin(lat), -cos(lon) * cos(lat));
    #else
    vec3 d = normalize(vD);
    #endif
    vec3 b = uBascule * d; float az = atan(b.x, -b.z) + sin(uTemps * .06) * .012, el = asin(clamp(b.y, -1., 1.)); // la direction, vue de la toile
    vec3 P = uCam + d * (max(dot(-uCam, uAvant), 1.) / max(dot(d, uAvant), .2));
    vec3 c;
    if (uM >= .999) c = peindre(tB, 1, az, el, P, d);
    else {
      // le changement de lieu part du centre de l'image et s'ouvre comme un iris, au bord allumé
      float ouv = acos(clamp(dot(d, uAvant), -1., 1.)) / 3.1416, f = smoothstep(0., .1, uM * .75 - ouv);
      vec3 a = f < .999 ? peindre(tA, 0, az, el, P, d) : vec3(0.);
      vec3 n = f > .001 ? peindre(tB, 1, az, el, P, d) : vec3(0.);
      c = mix(a, n, f); c = c * (1. + 5. * f * (1. - f)) + vec3(.02, .07, .2) * f * (1. - f);
    }
    float lum = smoothstep(.0, .3, c.b);
    // la lueur du message en vol, sur les murs derrière lui
    if (uVol.w > .001) { float g = exp((dot(d, uVol.xyz) - 1.) * 26.) * uVol.w; c = c * (1. + 1.7 * g) + uVolTeinte * g * (.012 + .10 * lum); }
    // l'arrivée : une onde qui court sur l'architecture depuis le destinataire
    for (int i = 0; i < ${IMPACTS}; i++) {
      float age = uImpact[i].w; if (age >= 1.) continue;
      float ang = acos(clamp(dot(d, uImpact[i].xyz), -1., 1.)), front = age * 1.5, e = (ang - front) * (ang > front ? 13. : 4.5);
      float o = exp(-e * e) * pow(1. - age, 1.5);
      c = c * (1. + 1.5 * o) + uImpactTeinte[i] * o * (.008 + .26 * lum);
    }
    #ifndef PANORAMA
    // derrière la fiche de la salle, le décor se fait discret : le texte se lit toujours
    if (uFiche.z > uFiche.x) { vec2 s = gl_FragCoord.xy / uPixels, q = max(max(uFiche.xy - s, s - uFiche.zw), 0.) * vec2(uPixels.x / uPixels.y, 1.); c *= 1. - uFicheDose * .84 * smoothstep(.17, 0., length(q)); }
    #endif
    gl_FragColor = vec4(uNuit * .7 + c, 1.);
  }`;

export function creerDecor(scene, { petit = false, calme = false, films = true, reflets = true } = {}) {
  const vide = new THREE.DataTexture(new Uint8Array([3, 8, 22, 255]), 1, 1); vide.needsUpdate = true;
  const V4 = (...v) => new THREE.Vector4(...v), V3 = () => new THREE.Vector3(), V2 = (x = 0, y = 0) => new THREE.Vector2(x, y);
  const u = {
    tA: { value: vide }, tB: { value: vide }, tFilm: { value: vide },
    uPiece: { value: [V4(0.3, 0, 0.5625, 1.047), V4(0.3, 0, 0.5625, 1.047)] }, uFuite: { value: [V4(0.5, 0.4, 0, 0), V4(0.5, 0.4, 0, 0)] }, uFond: { value: [V4(0.2, 0.5, 0.05, 2), V4(0.2, 0.5, 0.05, 2)] },
    uVie: { value: [V4(0, 0, 0, 0), V4(0, 0, 0, 0), V4(0, 0, 0, 0), V4(0, 0, 0, 0)] }, uPas: { value: [V3(), V3()] }, uAz: { value: V2() }, uFilm: { value: V2() }, uLod: { value: V2() }, uBrume: { value: calme ? 0 : 1 },
    uFiche: { value: V4(0, 0, 0, 0) }, uFicheDose: { value: 1 }, uPixels: { value: V2(1, 1) }, uM: { value: 1 }, uBascule: { value: new THREE.Matrix3() }, uTemps: { value: 0 }, uNuit: { value: new THREE.Color(0x03060f) },
    uCam: { value: V3() }, uAvant: { value: new THREE.Vector3(0, 0, -1) },
    uVol: { value: V4(0, 0, -1, 0) }, uVolTeinte: { value: new THREE.Color(0x8db8ff) },
    uImpact: { value: Array.from({ length: IMPACTS }, () => V4(0, 0, -1, 9)) }, uImpactTeinte: { value: Array.from({ length: IMPACTS }, () => new THREE.Color(0x8db8ff)) },
  };
  const toile = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 20), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, depthTest: false, vertexShader: SOMMET, fragmentShader: LIEU }));
  toile.frustumCulled = false; toile.renderOrder = -100; scene.add(toile);

  // ---- le lieu, peint une seconde fois en tout petit et tout autour : c'est ce que reflètent les personnages
  const miroir = reflets && new THREE.WebGLRenderTarget(petit ? 256 : 512, petit ? 128 : 256, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping });
  const tour = reflets && new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: u, defines: { PANORAMA: 1 }, depthWrite: false, depthTest: false, vertexShader: SOMMET, fragmentShader: LIEU }));
  let image = 0, leger = false;

  // ---- les photographies : chargées à la demande, quatre gardées au plus (la mémoire des petites machines est comptée)
  // l'image est décodée hors du fil principal : la scène ne se fige pas pendant qu'un lieu arrive
  const apart = typeof createImageBitmap === 'function', reserve = new Map(), pretes = new Map();
  const chargeur = apart ? new THREE.ImageBitmapLoader().setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }) : new THREE.TextureLoader();
  const habiller = (recu) => {
    const t = apart ? new THREE.Texture(recu) : recu;
    if (apart) { t.flipY = false; t.needsUpdate = true; }
    t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
    return t;
  };
  const charger = (nom) => {
    const deja = reserve.get(nom);
    if (deja) { reserve.delete(nom); reserve.set(nom, deja); return deja; }
    const p = new Promise((ok) => {
      chargeur.load(`/media/decors/${nom}${petit ? '-petit' : ''}.webp`, (recu) => { const t = habiller(recu); pretes.set(nom, t); ok(t); }, undefined, () => { setTimeout(() => reserve.delete(nom), 4000); ok(null); });
    });
    reserve.set(nom, p);
    return p;
  };
  const alleger = () => {
    for (const nom of [...reserve.keys()]) {
      if (reserve.size <= 4) return;
      const t = pretes.get(nom);
      if (!t || t === u.tA.value || t === u.tB.value) continue;
      reserve.delete(nom); pretes.delete(nom); allume.delete(nom); t.dispose(); t.image.close?.();
    }
  };

  // ---- les deux places : 0, le lieu qu'on quitte ; 1, celui où l'on arrive
  // l : { forme, azimut, vue } — la salle, la direction où regarde sa caméra (le cœur du lieu se place derrière la scène),
  // et la place de cette caméra, d'où la photographie est juste
  const doseVie = calme ? 0.3 : 1; // mouvements réduits demandés par le visiteur : le lieu respire à peine
  const places = [{}, {}], base = [V3(), V3()], allume = new Map();
  let jour = 1, entre = 1; // entre : d'une salle à l'autre à l'intérieur d'un même lieu
  const nomDe = (i) => places[i].piece?.image;
  function habillerPlace(i, l) {
    const p = places[i];
    if (p.l !== l) {
      const piece = PIECES[l.forme] || PIECES.rhonda, L = LIEUX_PHOTO[piece.image];
      Object.assign(p, { l, piece, t: null });
      if (l.vue) base[i].set(...l.vue); else base[i].set(0, 0, 10);
      u.uFuite.value[i].set(...L.fuite); u.uFond.value[i].set(...L.fond);
      CLES_VIE.forEach((cles, j) => u.uVie.value[i * 2 + j].set(...cles.map((c) => ((piece.vie || L.vie)[c] || 0) * (c === 'eau' ? 1 : doseVie))));
    }
    if (p.t) return;
    const t = pretes.get(p.piece.image);
    (i ? u.tB : u.tA).value = t || vide;
    if (t) { p.t = t; u.uPiece.value[i].set(LIEUX_PHOTO[p.piece.image].eau, 0, t.image.height / t.image.width, Math.PI / p.piece.tours); } else { u.uPiece.value[i].y = 0; charger(p.piece.image); }
  }
  // un lieu s'allume en douceur quand sa photographie arrive ; « jour » règle la lumière de tous les lieux à la fois
  function eclairer(dt) {
    for (const nom of new Set([nomDe(0), nomDe(1)])) if (nom && pretes.has(nom)) allume.set(nom, Math.min(1, (allume.get(nom) || 0) + dt / 1.4));
    const [A, B] = places, forceB = B.piece && mix(A.piece?.force ?? B.piece.force, B.piece.force, entre);
    for (const i of [0, 1]) if (places[i].t) { const a = allume.get(nomDe(i)) || 0; u.uPiece.value[i].y = (i ? forceB : A.piece.force) * jour * a * a * (3 - 2 * a); }
  }

  // ---- le film du lieu : un seul à la fois, lancé quand le lieu est en place depuis un instant ; il n'apporte que le mouvement
  const filmable = films && !petit && !calme && !navigator.connection?.saveData;
  let video = null, texFilm = null, enCours = null, demande = null, stable = 0;
  function couper() { enCours = null; demande = null; u.uFilm.value.set(0, 0); u.tFilm.value = vide; if (video?.src) { video.pause(); video.removeAttribute('src'); video.load(); } }
  async function lancerFilm(nom) {
    demande = nom;
    if (!LIEUX_PHOTO[nom]?.film) return;
    if (!video) {
      video = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'auto' });
      texFilm = new THREE.VideoTexture(video); texFilm.colorSpace = THREE.NoColorSpace; texFilm.generateMipmaps = false; texFilm.minFilter = THREE.LinearFilter;
    }
    const jeton = { nom, pret: false, k: 0 }; enCours = jeton;
    video.src = `/media/lieux/${nom}.mp4`;
    try {
      await new Promise((ok, non) => { video.onloadeddata = ok; video.onerror = non; });
      if (enCours !== jeton) return;
      u.tFilm.value = texFilm; texFilm.needsUpdate = true;
      await video.play(); jeton.pret = true;
    } catch { if (enCours === jeton) enCours = null; } // lecture refusée ou fichier absent : la photographie suffit
  }
  function suivreFilm(dt) {
    const nom = nomDe(1);
    if (enCours && enCours.nom !== nom && enCours.nom !== nomDe(0)) couper();
    stable = filmable && !leger && !document.hidden && u.uM.value >= 1 && nom && places[1].t ? stable + dt : 0;
    if (stable > 0.5 && demande !== nom) { couper(); lancerFilm(nom); }
    if (!enCours?.pret) return;
    enCours.k = Math.min(1, enCours.k + dt / 1.6);
    u.uFilm.value.set(nomDe(0) === enCours.nom ? enCours.k : 0, nom === enCours.nom ? enCours.k : 0);
  }

  let voulue = null, prochainImpact = 0, minuterie;
  const dir = V3(), axe = V3(), tmp = V3(), tourne = new THREE.Matrix4();
  const api = {
    u, toile,
    // la Salle 3D : passe à la pièce de cette salle, en même temps que les particules se métamorphosent.
    // « net » : sans fondu (captures) ; « voisines » : les salles à charger d'avance
    async aller(forme, { net = false, azimut = 0, vue = null, voisines = [] } = {}) {
      const piece = PIECES[forme] || PIECES.rhonda;
      if (voulue?.piece === piece) return;
      const l = { forme, azimut, vue }; voulue = { piece, l };
      const t = await charger(piece.image);
      if (!t || voulue.l !== l) return;
      // un iris encore à moitié fermé : on repart du lieu qu'on voit le mieux, pas de celui qui s'ouvrait à peine
      if (places[1].l && u.uM.value > 0.5) { habillerPlace(0, places[1].l); u.uLod.value.x = u.uLod.value.y; }
      habillerPlace(1, l); entre = 1; allume.set(piece.image, 1); eclairer(0);
      u.uM.value = net ? 1 : 0;
      if (!petit) setTimeout(() => { if (voulue.l === l) api.prevoir(voisines); }, 3600);
    },
    // le film de l'accueil : à chaque image, le lieu d'avant, celui d'après, et où l'on en est de l'un à l'autre
    // quand les deux salles partagent le même lieu, pas d'iris : il accompagne la caméra, et sa lumière passe de l'une à l'autre
    suivre(a, b, m) {
      habillerPlace(0, a); habillerPlace(1, b);
      const meme = a !== b && nomDe(0) === nomDe(1);
      entre = meme ? m * m * (3 - 2 * m) : 1; u.uM.value = a === b || meme ? 1 : m;
    },
    // les lieux qui viendront bientôt à l'écran
    prevoir(formes, delai = 0) {
      clearTimeout(minuterie);
      minuterie = setTimeout(async () => { for (const f of formes) if (PIECES[f]) await charger(PIECES[f].image); alleger(); }, delai);
    },
    // la lumière de tous les lieux (1 : celle de la Salle 3D)
    lumiere(x) { jour = x; },
    // machine modeste : ni film ni brume, la photographie et son relief suffisent
    simplifier(oui) { if (oui === leger) return; leger = oui; u.uBrume.value = oui || calme ? 0 : 1; if (oui) couper(); },
    // la place du texte à l'écran (en pixels de page), derrière lequel le décor s'assombrit
    fiche(b, W, H, dose = 1) { if (b) u.uFiche.value.set(b.left / W, 1 - b.bottom / H, b.right / W, 1 - b.top / H); u.uFicheDose.value = dose; },
    // un message arrive en p : l'onde part de là, à la couleur de celui qui le reçoit
    frapper(p, teinte) {
      if (calme) return;
      const i = prochainImpact++ % IMPACTS;
      dir.copy(p).sub(toile.position).normalize();
      u.uImpact.value[i].set(dir.x, dir.y, dir.z, 0); u.uImpactTeinte.value[i].set(teinte).lerp(GLACE, 0.55); // la couleur du destinataire, sans teindre la nuit
    },
    // vol : { p, teinte } du message en vol, ou rien
    maj(dt, t, camera, vol = null, rendu = null) {
      if (rendu) rendu.getDrawingBufferSize(u.uPixels.value);
      u.uTemps.value = t;
      if (voulue) u.uM.value = Math.min(1, u.uM.value + dt / 1.8); // le temps que les particules finissent leur métamorphose
      eclairer(dt); suivreFilm(dt);
      toile.position.copy(camera.position);
      u.uCam.value.copy(camera.position);
      // la toile accompagne la plongée de la caméra : le lieu reste à l'image même vu d'en haut
      camera.getWorldDirection(dir); u.uAvant.value.copy(dir);
      const bascule = -Math.asin(THREE.MathUtils.clamp(dir.y, -1, 1)) * 0.82;
      axe.set(-dir.z, 0, dir.x); if (axe.lengthSq() < 1e-6) axe.set(1, 0, 0); axe.normalize();
      u.uBascule.value.setFromMatrix4(tourne.makeRotationAxis(axe, bascule));
      // le relief : la distance entre l'œil et la place d'où la photographie a été prise
      const azA = places[0].l?.azimut || 0, azB = places[1].l?.azimut || 0, ecart = Math.atan2(Math.sin(azA - azB), Math.cos(azA - azB));
      u.uAz.value.set(azA, azB + ecart * (1 - entre));
      for (let i = 0; i < 2; i++) { const p = u.uPas.value[i].copy(camera.position).sub(i ? tmp.copy(base[0]).lerp(base[1], entre) : base[0]); p.multiplyScalar((calme ? 0.35 : 1) / DISTANCE / (1 + p.length() / LATITUDE)).applyAxisAngle(axe, bascule); }
      // la finesse de l'image qui convient à cette taille d'écran : ni scintillement, ni flou
      const pixel = THREE.MathUtils.degToRad(camera.fov) / Math.max(1, u.uPixels.value.y);
      const finesse = (i) => Math.max(0, Math.log2(((i ? u.tB : u.tA).value.image?.width || 1) / u.uPiece.value[i].w * pixel) - 0.35);
      u.uLod.value.set(finesse(0), finesse(1));
      const v = u.uVol.value, w = v.w + ((vol && !calme ? 1 : 0) - v.w) * (1 - Math.exp(-dt * 7));
      if (vol) { dir.copy(vol.p).sub(camera.position).normalize(); v.set(dir.x, dir.y, dir.z, w); u.uVolTeinte.value.set(vol.teinte); } else v.w = w < 0.004 ? 0 : w;
      for (const i of u.uImpact.value) if (i.w < 1) i.w += dt / VIE_ONDE;
      if (!rendu || !reflets) return;
      // les reflets : repeints quatre fois moins souvent que l'image, sauf quand une onde passe
      const vif = u.uVol.value.w > 0.05 || u.uImpact.value.some((x) => x.w < 1) || u.uM.value < 1;
      if (image++ % (leger ? 6 : vif ? 2 : 4) === 0) {
        const avant = rendu.getRenderTarget(); rendu.setRenderTarget(miroir); tour.render(rendu); rendu.setRenderTarget(avant);
        commun.uLieu.value = miroir.texture; commun.uLieuForce.value = 1.7;
      }
    },
  };
  document.addEventListener('visibilitychange', () => { if (!enCours?.pret) return; if (document.hidden) video.pause(); else video.play().catch(() => {}); });
  return api;
}
