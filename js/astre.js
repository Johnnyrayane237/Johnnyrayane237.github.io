// L'Astre : la pièce d'ouverture. Un mécanisme d'horlogerie modelé dans Blender (horizon-univers/blender/astre.py),
// autour duquel circulent les vrais travaux : workflows n8n, sites en ligne, films publicitaires.
// Au défilement, les anneaux s'alignent, le cœur s'ouvre comme un iris, et la caméra traverse le saphir.
import * as THREE from 'three';
import { chargerModele, commun } from './matieres.js';
import { ecran, halo, lames, orfevre, orienterLampes, peindreStudio, saphir, signature } from './orfevrerie.js';
import { tr } from './langue.js';

const PREMIER = 4; // le travail présenté d'abord : un workflow aux blocs assez grands pour se lire d'un coup d'œil
const PI = Math.PI, TAU = PI * 2, ECHELLE = 5.5, RAIL = 0.94, FACE = -PI / 2 - 0.16;
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const plage = (a, b, x) => { x = borne((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const mix = (a, b, k) => a + (b - a) * k;
const vers = (dt, v) => 1 - Math.exp(-dt * v);
const court = (a) => a - TAU * Math.round(a / TAU); // le chemin le plus court autour du cercle
const lent = (x) => 1 - (1 - borne(x)) ** 4;         // part vite, se pose longuement
// l'échappement : tout le mécanisme bat ensemble, un tic toutes les six secondes, puis le repos — comme une montre, jamais comme un manège.
// Pendant le repos, l'image se pose et devient nette comme une photo ; un travail se présente alors juste devant.
const BATTEMENT = 6.4, declic = (x) => { if (x >= 1) return 1; const y = x * x * (1.7 - 0.7 * x); return 1 - (1 - y) ** 3 * Math.cos(y * 3.6); }; // part, dépasse d'un rien, se cale
const tic = (T, retard, duree) => { const k = Math.max(0, T - retard) / BATTEMENT, n = Math.floor(k); return n + declic(((k - n) * BATTEMENT) / duree); };

// le plan où tourne le rail, penché vers le visiteur ; la poussière en disque suit le même
export const PENTE = new THREE.Euler(-PI / 2 + 0.70, 0, 0);
const ROULIS = 0.13, TORSION = 1.15;

export function creerAstre({ scene, rendu, camera, travaux, vague, repeter, optique, feuVert, silence, mobile = false, calme = false }) {
  const racine = new THREE.Group(), penche = new THREE.Group(); // penche : tout l'instrument suit la souris, comme posé sur un cardan
  racine.scale.setScalar(ECHELLE); racine.visible = false; racine.add(penche);
  const partage = { uCentre: { value: new THREE.Vector3() }, uForce: { value: 0 }, uLoin: { value: 9 }, uPlonge: { value: 0 } };
  const etat = { pret: false, recu: false, demande: false, ne: 0, fois: 0, tour: 0, cap: 0, battue: 0, tenu: false, vitesse: 0, eclat: 0, souris: new THREE.Vector2(), age: 0, vedette: null, elu: null, coeur: 0, final: false, lever: 0, elan: 0 };

  const CADRAN = tr('HORIZON|AUTOMATISATION|N8N|AGENTS IA|SITES WEB|THREE.JS|FILMS|MOTION|PARIS|MMXXVI|DISPONIBLE|J. PAMEGNE', 'HORIZON|AUTOMATION|N8N|AI AGENTS|WEBSITES|THREE.JS|FILMS|MOTION|PARIS|MMXXVI|AVAILABLE|J. PAMEGNE').split('|');
  const m1 = orfevre({ partage, depart: 0.25, signe: signature(CADRAN, mobile ? 0.5 : 1) }), m2 = orfevre({ partage, depart: 0.58, sens: -1 }), m3 = orfevre({ partage, depart: 0.92 }), mRail = orfevre({ partage, depart: 0.75, eclat: 0.85 });
  const mCoeur = orfevre({ partage, piece: 1, accent: 0x5aa8ff }), mPetit = orfevre({ partage, piece: 2, eclat: 0.62 });
  const piece = (geo, mat, dans) => { const x = new THREE.Mesh(geo, mat); dans.add(x); return x; };

  const a1 = new THREE.Group(), a2 = new THREE.Group(), a3 = new THREE.Group(), coeur = new THREE.Group(), plateau = new THREE.Group(), rail = new THREE.Group();
  a1.add(a2); a2.add(a3); penche.add(a1, coeur, plateau); plateau.rotation.z = ROULIS; plateau.position.y = -0.055; plateau.add(rail); rail.rotation.copy(PENTE); rail.scale.setScalar(RAIL);
  const petales = [], ecrans = [], PAS = TAU / travaux.length; etat.tour = etat.cap = FACE - PREMIER * PAS; let place, gemme, lumieres, lueur, polAvant, polArriere;

  function monter({ groupes, infos }) {
    piece(groupes.anneau1, m1, a1); piece(groupes.anneau2, m2, a2); piece(groupes.anneau3, m3, a3); piece(groupes.rail, mRail, rail);
    const recul = 0.122, n = infos.petales;
    for (let i = 0; i < n; i++) {
      const quartier = new THREE.Group(), charniere = new THREE.Group(); quartier.rotation.z = (i / n) * TAU; charniere.position.z = -recul;
      piece(groupes.petale, mCoeur, charniere).position.z = recul; quartier.add(charniere); coeur.add(quartier); petales.push({ g: charniere, x: 0, v: 0, i });
    }
    polAvant = piece(groupes.pole, mCoeur, coeur); polArriere = piece(groupes.pole, mCoeur, coeur); polArriere.rotation.x = PI;
    gemme = saphir(partage, mobile ? 3 : 4); gemme.renderOrder = 1; coeur.add(gemme);
    lumieres = lames(n, partage); lumieres.renderOrder = 3; coeur.add(lumieres);
    lueur = piece(new THREE.PlaneGeometry(1.0, 1.0), halo(partage), coeur); lueur.renderOrder = 2;
    travaux.forEach((w, i) => ecrans.push(monterEcran(w, i, groupes, infos)));
    place = monterEcran({ type: 'libre', titre: tr('Votre système', 'Your system') }, PREMIER, groupes, infos); ecrans.push(place);
  }

  // ---- un écran : le chariot sur le rail, la rotule, le pli, le cadre, l'image
  const chargeur = new THREE.TextureLoader(), vide = new THREE.DataTexture(new Uint8Array([2, 6, 20, 255]), 1, 1); vide.needsUpdate = true;
  function monterEcran(w, i, groupes, infos) {
    const porteur = new THREE.Group(), rotule = new THREE.Group(), pli = new THREE.Group(), tableau = new THREE.Group(), debout = w.debout, [l, h] = debout ? infos.debout : infos.couche;
    rail.add(porteur); piece(groupes.chariot, mPetit, porteur).scale.setScalar(1.15);
    rotule.position.y = 0.027; rotule.rotation.order = 'YXZ'; porteur.add(rotule); rotule.add(pli); pli.add(tableau);
    const taille = debout ? 0.86 : w.type === 'libre' ? 1.34 : 1.02; tableau.position.y = (h / 2 + 0.0034) * taille + 0.004;
    piece(debout ? groupes.debout : groupes.couche, mPetit, tableau);
    const mat = ecran(w.type === 'workflow' ? 1 : w.clair ? 2 : 0, vide), image = piece(new THREE.PlaneGeometry(l, h), mat, tableau); image.position.z = 0.0014;
    image.userData = { type: w.type, titre: w.titre, film: w.film, fichier: w.fichier, astre: true };
    const e = { w, porteur, rotule, pli, tableau, image, mat, taille, l: l * taille, angle: i * PAS, video: null, allume: 0, survol: 0, fond: 1, pret: false, r: l / h };
    // l'image remplit le cadre ; une capture de workflow, bien plus large, défile lentement comme sous une caméra
    e.cadrer = (r) => { const k = r / e.r, m = w.type === 'workflow' ? 1.08 : 1, x = Math.min(1, 1 / k) * m, y = Math.min(1, k) * m; mat.uniforms.uCadre.value.set(x, y); if (m > 1) mat.uniforms.uPan.value.set(Math.max(0, (1 - x) / 2), Math.max(0, (1 - y) / 2)); e.pret = true; };
    return e;
  }
  function remplir(e) {
    if (e.w.type === 'libre') { e.plaque = plaqueLibre(e.r); e.mat.uniforms.uImage.value = e.plaque.texture; e.cadrer(e.r); return; }
    if (e.w.video) {
      const v = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'auto', src: e.w.video });
      v.addEventListener('loadeddata', () => { const t = new THREE.VideoTexture(v); t.colorSpace = THREE.NoColorSpace; e.mat.uniforms.uImage.value = t; e.mat.uniforms.uVideo.value = 1; e.cadrer(v.videoWidth / v.videoHeight); if (v.paused) v.currentTime = v.duration * 0.4; }, { once: true }); // un film qui attend son tour montre une belle image, pas son premier noir
      e.video = v;
    } else chargeur.load(e.w.image, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; e.mat.uniforms.uImage.value = t; e.cadrer(t.image.width / t.image.height); });
  }

  // le modèle arrive en tâche de fond : le film n'attend jamais après lui, et s'il n'arrive pas la poussière reste en sphère
  const charger = () => (etat.demande ||= arriver());
  async function arriver() {
    try {
      const modele = await chargerModele(mobile ? 'astre-leger' : 'astre');
      etat.recu = true; monter(modele); await feuVert(); // le modèle est là d'avance ; ses matières attendent que la première image et le lieu aient les leurs
      const studio = peindreStudio(rendu, mobile ? 128 : 256); await Promise.all([studio, vague([racine], optique, { ensemble: 2, avec: studio, pas: 25, delai: 12000 })]); // jamais plus de deux fabrications à la fois
      await silence(); await repeter(racine, optique); // son premier dessin arrête l'image une demi-seconde : il se joue pendant le carton du générique, quand rien ne bouge
      scene.add(racine); etat.pret = true;
      ecrans.forEach((e, i) => setTimeout(remplir, i * 140, e)); // les images et les films du rail arrivent un par un, avant qu'il se déplie
    } catch (err) { console.warn('L’Astre n’a pas pu se charger :', err); }
  }

  const V = () => new THREE.Vector3(), local = V(), regard = V(), ax = V(), ay = new THREE.Vector3(0, 0, 1), az = V(), rai = V(), touche = V(), centre = V(), base = new THREE.Matrix4(), alignes = new THREE.Quaternion(), libre = new THREE.Quaternion(), euler = new THREE.Euler();

  const suivis = []; // les écrans qui passent devant, un par un

  // la main du visiteur sur le cœur : les pétales les plus proches du curseur se soulèvent et laissent voir la lumière
  function approche(pointeur) {
    if (!pointeur || pointeur.x > 1.5) return null;
    rai.set(pointeur.x, pointeur.y, 0.5).unproject(camera).sub(camera.position).normalize(); centre.setFromMatrixPosition(coeur.matrixWorld);
    const r = 0.135 * ECHELLE, tca = touche.copy(centre).sub(camera.position).dot(rai); touche.copy(camera.position).addScaledVector(rai, tca);
    const loin = touche.distanceTo(centre), force = plage(r * 2.3, r * 0.9, loin); if (force <= 0) return null;
    if (loin < r) touche.addScaledVector(rai, -Math.sqrt(r * r - loin * loin));
    coeur.worldToLocal(touche).normalize(); const th = Math.acos(borne(-touche.z, -1, 1));
    return { force, dessus: loin < r * 1.02, rang: (Math.atan2(touche.y, touche.x) - TORSION * Math.cos(th)) / (TAU / petales.length) };
  }

  // u : où l'on en est du plan ; v : de la traversée (0 : pas commencée) ; present : l'ouverture est à l'écran
  // final : la dernière scène, { u } ; le même instrument se lève alors sur l'horizon, ses anneaux s'alignent, et une place est libre sur le rail
  // pointeur : la souris en coordonnées d'écran ; vedette : le métier à présenter ; marge : où finit le texte, de -1 à 1
  function maj(dt, t, { present, final = null, u: up, v, souris, pointeur = null, survole = null, vedette = null, marge = -2 }) {
    if (!etat.pret) return;
    if (Boolean(final) !== etat.final) { // on y entre et on en sort dans le noir d'une coupe : l'instrument change de scène d'un coup
      Object.assign(etat, { final: Boolean(final), ne: final ? 1 : 0, lever: 0, elan: 0, vedette: null, elu: null, vitesse: 0 }); etat.tour = etat.cap = FACE - PREMIER * PAS; for (const e of ecrans) e.allume = 0;
    }
    if (present && etat.ne === 0) etat.fois++;
    etat.ne = final ? 1 : borne(etat.ne + dt * (present ? (calme ? 4 : etat.fois > 1 ? 0.5 : 0.30) : -1.9));
    racine.visible = etat.ne > 0.001 && v < 0.62;
    if (!racine.visible) { for (const e of ecrans) if (e.video && !e.video.paused) e.video.pause(); return; }
    etat.age += dt; const T = calme ? 0 : etat.age, n = etat.ne;
    commun.uTemps.value = t; camera.getWorldDirection(regard); const lr = Math.hypot(regard.x, regard.z) || 1;
    etat.souris.lerp(souris, vers(dt, 2.6));
    // la lumière du studio glisse avec la souris : les reflets courent sur les pièces
    const gl = etat.souris.x * 0.42 + (calme ? 0 : 0.10 * Math.sin(t * 0.21)), sx = -regard.x / lr, sz = -regard.z / lr; orienterLampes(sx * Math.cos(gl) + sz * Math.sin(gl), sz * Math.cos(gl) - sx * Math.sin(gl));

    // ---- la traversée : l'instrument vient à nous, axe contre axe, et passe autour de la caméra
    const al = final ? plage(0.18, 0.95, final.u) : plage(0, 0.3, v), fonce = borne(v / 0.52), passe = fonce * fonce * (3 - 2 * fonce), souple = final ? 1 : 1 - al;
    if (final) { // l'aube : il se lève seul, lentement ; le défilement achève le mouvement
      const vise = 0.72 + 0.28 * plage(0, 0.8, final.u), h = Math.min(dt, 0.05); etat.elan += ((vise - etat.lever) * 0.85 - etat.elan * 1.7) * h; etat.lever += etat.elan * h; if (calme) etat.lever = vise;
      racine.position.set(0, mix(-3.7, 0.82, etat.lever), 0);
    } else racine.position.copy(camera.position).multiplyScalar(passe * 1.10);
    penche.rotation.set((-etat.souris.y * 0.15 + (calme ? 0 : Math.sin(t * 0.23) * 0.03)) * souple, (etat.souris.x * 0.22 + (calme ? 0 : Math.sin(t * 0.19) * 0.04)) * souple, 0);
    partage.uCentre.value.copy(racine.position); partage.uLoin.value = camera.position.distanceTo(racine.position); partage.uPlonge.value = final ? 0 : al;

    // ---- la naissance : la gemme s'allume, les pétales poussent, la lumière trace les anneaux puis le rail
    const trace = (m, a, b) => { m.uniforms.uTrace.value = calme ? 1 : plage(a, b, n) * 1.001; }, elance = (a, k) => (calme ? 0 : (1 - lent((n - a) / (1 - a))) * k);
    trace(mCoeur, 0.10, 0.50); trace(m3, 0.22, 0.60); trace(m2, 0.30, 0.70); trace(m1, 0.38, 0.82); trace(mRail, 0.50, 0.92);

    // ---- les trois anneaux, chacun à son rythme, par crans
    const seul = (a) => mix(a, Math.round(a / PI) * PI, al), tour1 = tic(T, 0, 1.3) * (TAU / 24) - elance(0.3, 2.4);
    libre.setFromEuler(euler.set(-0.50, 0.42, tour1)); alignes.setFromEuler(final ? euler.set(0.24, -0.44, tour1) : euler.set(0, 0, tour1)); // à la fin, les anneaux se rangent l'un dans l'autre, mais de trois quarts : on en voit l'épaisseur
     a1.quaternion.slerpQuaternions(libre, alignes, al);
    a2.rotation.y = seul(0.55 + tic(T, 0.12, 1.7) * (PI / 3) + elance(0.25, 3.2)); a3.rotation.x = seul(0.7 - tic(T, 0.24, 1.9) * (PI / 3) - elance(0.2, 3.8));

    // ---- le cœur : il respire, s'entrouvre quand on défile, se soulève sous la main, puis s'ouvre en grand
    coeur.rotation.set(final ? 0.28 : 0.30 * (1 - al), final ? -0.44 : -0.42 * (1 - al), tic(T, 0.05, 1.4) * (TAU / petales.length) - elance(0.12, 1.6)); coeur.updateWorldMatrix(true, false);
    const main = calme ? null : approche(pointeur), nait = plage(0.12, 0.55, n), souffle = 0.150 + (calme ? 0 : 0.030 * Math.sin(t * 0.9)) + 0.34 * plage(0.35, 0.62, n) * (1 - plage(0.62, 0.90, n)) + (final ? 0.20 * plage(0.3, 0.7, etat.lever) + 0.42 * al : 0.16 * plage(0.15, 1, up));
    etat.coeur += (Number(Boolean(main?.dessus)) - etat.coeur) * vers(dt, 6); etat.eclat *= Math.exp(-dt * 1.9); 
    let ouverture = 0; const pas = Math.min(dt, 0.033);
    for (const p of petales) {
      const ecart = main ? Math.abs(main.rang - p.i - petales.length * Math.round((main.rang - p.i) / petales.length)) : 9, vise = souffle + (main ? main.force * (0.05 + 0.27 * plage(1.7, 0.1, ecart)) : 0);
      p.v += (-(p.x - vise) * 58 - p.v * 8.5) * pas; p.x += p.v * pas; if (calme) { p.x = vise; p.v = 0; }
      const o = borne(p.x, 0.02, 0.9) + 1.25 * plage(0.02, 0.40, v); ouverture += o / petales.length; p.g.rotation.y = o; p.g.position.x = o * 0.018;
    }
    polAvant.position.z = 0.004 + 0.02 * plage(0.1, 0.5, ouverture); polAvant.visible = polArriere.visible = ouverture < 0.95 && n > 0.45;
    if (final) { const k = 1 - plage(0.34, 0.58, ouverture); polAvant.scale.setScalar(Math.max(0.001, k)); polAvant.visible &&= k > 0.01; } else polAvant.scale.setScalar(1); // la calotte se retire : rien ne cache plus la gemme
    const battement = calme ? 0 : Math.sin(t * 1.8), fin = 1 - plage(0.40, 0.56, v);
    partage.uForce.value = plage(0.0, 0.22, n) * (0.90 + 0.10 * battement + 0.55 * etat.eclat + 0.18 * etat.coeur) * (1 + 0.35 * plage(0.05, 0.35, v));
    gemme.rotation.set(0.16 * Math.sin(t * 0.31) * (1 - al), 0.22 * Math.sin(t * 0.23) * (1 - al), t * 0.12); gemme.scale.setScalar(0.074 * plage(0, 0.2, n) * (1 + 1.5 * plage(0.12, 0.40, v) + (final ? 0.42 * al : 0))); gemme.material.uniforms.uVoile.value = fin; gemme.visible = fin > 0.001;
    lumieres.material.uniforms.uLames.value = nait * borne((ouverture - 0.05) * 1.9, 0, final ? 0.24 : 0.62) * (1 - plage(0.16, 0.34, v)); lumieres.visible = lumieres.material.uniforms.uLames.value > 0.002; lumieres.scale.setScalar(1 + ouverture * 0.12);
    lueur.material.uniforms.uAmpleur.value = plage(0, 0.18, n) * (0.20 + 0.7 * (1 - plage(0.1, 0.45, n)) + 0.35 * etat.eclat) * (1 - plage(0.22, 0.38, v));

    // ---- le rail et ses écrans
    const garde = Boolean(survole?.userData.astre);
    if (vedette !== etat.vedette) { // un métier demandé : l'écran le plus proche vient se présenter
      etat.vedette = vedette; etat.elu = null; let mieux = 9;
      if (vedette) for (const e of ecrans) if (e.w.type === vedette) { const d = Math.abs(court(e.angle + etat.tour - FACE)); if (d < mieux) { mieux = d; etat.elu = e; } }
    }
    // le rail est cranté : à chaque tic, le travail suivant vient devant ; lancé à la main, il finit toujours sur un cran
    const battue = Math.floor(T / BATTEMENT); if (battue !== etat.battue) { etat.battue = battue; if (!garde && !vedette && !etat.tenu && n >= 1 && !final) etat.cap -= PAS; }
    if (etat.elu) etat.cap = etat.tour - court(etat.elu.angle + etat.tour - FACE);
    if (!etat.tenu) for (let k = 0, h = Math.min(dt, 0.05) / 2; k < 2; k++) { etat.vitesse += ((etat.cap - etat.tour) * 10 - etat.vitesse * 5.4) * h; etat.tour += etat.vitesse * h; }
    const elanRail = calme ? 0 : (1 - lent((n - 0.5) / 0.5)) * 1.5;
    rail.scale.setScalar(RAIL * (1 + passe * 1.8)); penche.updateWorldMatrix(true, false); plateau.updateWorldMatrix(false, false); rail.updateWorldMatrix(false, false);
    suivis.length = 0;
    ecrans.forEach((e, i) => {
      if (final ? i === PREMIER : e === place) { e.porteur.visible = false; e.allume = 0; if (e.video && !e.video.paused) e.video.pause(); return; } // à la fin, une place se libère devant le visiteur
      const a = e.angle + etat.tour + elanRail, c = Math.cos(a), s = Math.sin(a), devant = plage(-0.8, 0.5, -s), elu = etat.elu === e;
      ax.set(-s, c, 0); az.set(c, s, 0); base.makeBasis(ax, ay, az); e.porteur.quaternion.setFromRotationMatrix(base); e.porteur.position.set(0.43 * c, 0.43 * s, 0.0138);
      e.porteur.updateWorldMatrix(false, false); local.copy(camera.position); e.porteur.worldToLocal(local);
      e.rotule.rotation.set(-Math.atan2(local.y, Math.hypot(local.x, local.z)) * 0.8, Math.atan2(local.x, local.z), 0);
      e.survol += (Math.max(Number(survole === e.image), elu ? 0.8 : 0) - e.survol) * vers(dt, 7);
      if (e.pret && n > 0.80 + i * 0.025) e.allume = Math.min(1, e.allume + dt / 1.1);
      if (!present && !final) e.allume = Math.max(0, e.allume - dt * 3);
      const deplie = calme ? 1 : lent(e.allume * 1.15); e.porteur.visible = n > 0.70 && e.allume > 0.002; e.pli.rotation.x = (1 - deplie) * 1.5;
      e.tableau.scale.setScalar(e.taille * (1 + 0.20 * e.survol) * (0.55 + 0.45 * deplie));
      // ceux qui passent derrière s'éloignent dans la nuit ; ceux qui croisent le texte lui laissent la place
      local.setFromMatrixPosition(e.porteur.matrixWorld).project(camera); const bord = local.x - e.l * 0.42 * mix(0.8, 1.1, devant), libreTexte = plage(marge - 0.16, marge + 0.04, bord);
      e.fond += (mix(0.30, 1, devant) * mix(0.10, 1, libreTexte) * (etat.elu && !elu ? 0.42 : 1) - e.fond) * vers(dt, 8);
      e.mat.uniforms.uFond.value = e.fond; e.mat.uniforms.uSurvol.value = e.survol; e.mat.uniforms.uAllume.value = 1 - (1 - borne(e.allume * 1.4 - 0.3)) ** 3;
      if (devant > 0.45 && e.porteur.visible && e.allume > 0.2) { e.image.updateWorldMatrix(true, false); suivis.push(e); } // js/post.js garde son texte net pendant qu'il bouge
      if (e.video) { const joue = e.allume > 0 && devant > (e.video.paused ? 0.34 : 0.22) && !calme && !document.hidden; // un film qui passe derrière se fige : personne ne le regarde, et il coûterait autant que devant
        if (joue && e.video.paused) e.video.play().catch(() => {}); else if (!joue && !e.video.paused) e.video.pause(); }
    });
  }


  // un coup sur le cœur : l'onde parcourt les pétales, la gemme s'embrase, le grand anneau repart
  function frapper() { etat.eclat = 1; petales.forEach((p) => { p.v += 6.5 + 2.2 * Math.cos((p.i / petales.length) * TAU); }); }
  // la main qui lance le rail : dx en fraction de la largeur de l'écran
  const lancer = (dx, dt) => { etat.tenu = true; etat.tour += dx * 5.2; etat.vitesse = borne(mix(etat.vitesse, (dx * 5.2) / Math.max(dt, 0.008), 0.35), -7, 7); };
  const lacher = () => { if (!etat.tenu) return; etat.tenu = false; etat.cap = FACE - Math.round((FACE - etat.tour - etat.vitesse * 0.42) / PAS) * PAS; };

  const cibles = () => (racine.visible && etat.ne > 0.9 ? ecrans.filter((e) => e.allume > 0.8 && e.fond > 0.25).map((e) => e.image) : []);
  // la poussière laisse la place à la matière : 0, elle forme la sphère ; 1, elle est devenue disque et halo
  // aube : la lumière sur l'horizon, la plus vive quand la gemme le franchit ; ecrire : le nom du visiteur sur la place libre
  return { charger, maj, cibles, frapper, lancer, lacher, ecrire: (nom) => place?.plaque?.ecrire(nom), siege: (cible) => (place ? cible.setFromMatrixPosition(place.image.matrixWorld) : cible.copy(racine.position)), get aube() { return etat.final ? 0.22 + 0.9 * Math.exp(-(((etat.lever - 0.60) / 0.15) ** 2)) : 0; }, get repere() { return penche.matrixWorld; }, suivis, get distance() { return Math.max(0.3, partage.uLoin.value); }, rayon: 0.352 * ECHELLE, get visible() { return racine.visible; }, get voile() { return plage(0.0, 0.55, etat.ne); }, get pret() { return etat.pret; }, get surCoeur() { return etat.coeur > 0.4; }, toucheCoeur: (p) => Boolean(racine.visible && petales.length && approche(p)?.dessus), partage, racine, etat };
}

// la place libre, sur le rail de la dernière scène : une vitre gravée qui attend un nom, et qui l'affiche pendant que le visiteur l'écrit
function plaqueLibre(rapport) {
  const L = 1024, H = Math.round(L / rapport), toile = Object.assign(document.createElement('canvas'), { width: L, height: H }), x = toile.getContext('2d'), texture = new THREE.CanvasTexture(toile);
  texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4; let nom = '';
  const dessiner = () => {
    const f = x.createLinearGradient(0, 0, L * 0.5, H); f.addColorStop(0, '#0C1A3E'); f.addColorStop(1, '#050B1E'); x.fillStyle = f; x.fillRect(0, 0, L, H);
    const c = x.createRadialGradient(L / 2, H * 0.36, 10, L / 2, H * 0.36, L * 0.5); c.addColorStop(0, 'rgba(76,141,255,.42)'); c.addColorStop(1, 'rgba(76,141,255,0)'); x.fillStyle = c; x.fillRect(0, 0, L, H);
    x.lineWidth = 5; x.strokeStyle = '#6FA4FF'; x.setLineDash(nom ? [] : [30, 20]); x.beginPath(); x.roundRect(40, 40, L - 80, H - 80, 26); x.stroke(); x.setLineDash([]);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#F2F6FF';
    const haut = nom ? H * 0.50 : H * 0.62; let taille = nom ? 140 : 118; x.letterSpacing = '-2px'; do { x.font = `600 ${taille}px Clash, sans-serif`; taille -= 4; } while (x.measureText(nom || tr('Votre système', 'Your system')).width > L - 170 && taille > 40);
    x.fillText(nom || tr('Votre système', 'Your system'), L / 2, haut);
    x.letterSpacing = '9px'; x.font = '500 46px Plex, monospace'; x.fillStyle = '#A9C9FF'; x.fillText(nom ? tr('PLACE RÉSERVÉE', 'SEAT RESERVED') : tr('PLACE LIBRE', 'OPEN SEAT'), L / 2 + 4, H * 0.80);
    if (!nom) { const cx = L / 2, cy = H * 0.31, r = 78; x.lineWidth = 6; x.strokeStyle = '#A9C9FF'; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.stroke(); x.lineWidth = 9; x.lineCap = 'round'; x.strokeStyle = '#F2F6FF'; x.beginPath(); x.moveTo(cx - 34, cy); x.lineTo(cx + 34, cy); x.moveTo(cx, cy - 34); x.lineTo(cx, cy + 34); x.stroke(); }
    texture.needsUpdate = true;
  };
  dessiner(); document.fonts?.load('600 40px Clash').then(dessiner).catch(() => {});
  return { texture, ecrire: (n) => { const v = String(n ?? '').trim().slice(0, 40); if (v !== nom) { nom = v; dessiner(); } } };
}

// les travaux qui circulent sur le rail : les trois métiers, à tour de rôle
export function choisirTravaux({ WORKFLOWS, SITES, FILMS }) {
  const flux = (f) => { const w = WORKFLOWS.find(([n]) => n === f); return w && { type: 'workflow', fichier: f, titre: w[1], image: `/media/n8n/${f}.jpg` }; };
  const site = (f) => { const s = SITES.find(([n]) => n === f); return s && { type: 'site', titre: `${s[1]} · ${tr('site en ligne', 'live site')}`, image: `/media/sites/${f}.jpg`, clair: f === 'tour' }; };
  const film = (f, debout) => { const x = FILMS.find((y) => y.f === f); return x && { type: 'film', film: x, titre: x.t, debout, video: `/media/films/boucles/${f}.mp4` }; };
  return [film('plaq-30', true), flux('19-eclaireur-rhonda'), site('marianne'), film('radar-60'), flux('10-aiguilleur-relance-urgences'), site('tour')].filter(Boolean);
}
