// Rhonda sur la grande terrasse, dans la dernière scène : elle entre, salue le visiteur, l'écoute, lui montre la place libre,
// puis confie sa demande à l'instrument. Son corps et ses gestes sont ceux de la Salle 3D (js/personnages.js) ; ici, sa place et son jeu.
import * as THREE from 'three';
import { programmesPrets } from './post.js';

const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), plage = (a, b, x) => { x = borne((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const vers = (dt, v) => 1 - Math.exp(-dt * v), impulsion = (x) => (x > 0 ? Math.sin((1 - x) * Math.PI) : 0), lent = (x) => 1 - (1 - borne(x)) ** 3;
const V3 = () => new THREE.Vector3();
// sa place à l'écran quand la caméra a fini son mouvement (de -1 à 1), sa distance à l'œil, et la part de l'image qu'elle occupe en hauteur
const PIEDS = { x: 0.645, y: -0.79 }, DISTANCE = 5, HAUTEUR = 0.40, CALQUE = 3;

export function creerHotesse(scene, camera, rendu, { calme = false } = {}) {
  const temoin = new THREE.PerspectiveCamera(), axe = V3(), rai = V3(), tmp = V3(), place = V3(), droite = V3(), pied = new THREE.Vector4(0, 0, 0.1, 0), cadre = new THREE.Vector4(), studio = { value: new THREE.Vector2(0, 1) };
  const etat = { demandee: false, la: 0, parle: 0, voix: 0, bonjour: false, salut: 0, ecoute: 0, note: 0, montre: 0, envoi: 0, joie: 0, x: 0, y: 0, yaw: null, cle: '' };
  let r = null, animer = null, taille = 1, profondeur = DISTANCE;

  // sa silhouette, seule, en demi-définition : js/post.js y arrête les reflets de l'eau et la lumière de l'aube
  const ombre = { scene: new THREE.Scene(), cible: null, taille: new THREE.Vector2(), noir: new THREE.Color(0), avant: new THREE.Color() };
  ombre.scene.matrixWorldAutoUpdate = false; ombre.scene.overrideMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, depthTest: false, depthWrite: false, toneMapped: false });
  function decouper() {
    const t = rendu.getDrawingBufferSize(ombre.taille), l = Math.ceil(t.x / 2), h = Math.ceil(t.y / 2);
    ombre.cible ??= new THREE.WebGLRenderTarget(l, h, { format: THREE.RedFormat, depthBuffer: false }); if (ombre.cible.width !== l || ombre.cible.height !== h) ombre.cible.setSize(l, h);
    const avant = rendu.getRenderTarget(), alpha = rendu.getClearAlpha(), vues = camera.layers.mask; rendu.getClearColor(ombre.avant); rendu.setClearColor(ombre.noir, 1);
    camera.layers.set(CALQUE); rendu.setRenderTarget(ombre.cible); rendu.clear(); if (r?.racine.visible) rendu.render(ombre.scene, camera);
    camera.layers.mask = vues; rendu.setRenderTarget(avant); rendu.setClearColor(ombre.avant, alpha); return ombre.cible.texture;
  }

  // un seul modèle à télécharger, et ses programmes se préparent en silence. Reste le tout premier dessin de son métal : quoi qu'on fasse, il arrête
  // la carte graphique un tiers de seconde. Il se joue donc dans le noir, entre deux actes, où personne ne peut le voir (repeter())
  let repetition = null;
  async function charger() {
    if (etat.demandee) return; etat.demandee = true;
    try {
      const p = await import('./personnages.js'), O = await p.preparerRhonda(), q = p.FABRIQUE.rhonda(O, { n: 'rhonda', type: 'rhonda' });
      // elle se tient devant la mer, qui repasse par-dessus l'instrument : elle se dessine donc après elle
      q.racine.traverse((m) => { if (!m.material) return; const lumiere = m.material.blending === THREE.AdditiveBlending; m.renderOrder = lumiere ? 72 : 70; if (!lumiere) m.layers.enable(CALQUE); m.material.transparent = true; m.frustumCulled = false; if (m.material.uniforms?.uStudio) Object.assign(m.material.uniforms, { uStudio: studio, uLieuForce: { value: 0.4 } }); }); // sa lumière vient de l'instrument, pas du visiteur ; le lieu s'y reflète à peine
      q.visage.uniforms.uTeinte.value.multiplyScalar(1.7); q.disque.material.uniforms.uEclat = { value: 1 };
      const cible = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), petite = new THREE.WebGLRenderTarget(4, 4, { format: THREE.RedFormat, depthBuffer: false }), loge = new THREE.Scene(), mur = new THREE.Scene(), pieces = []; loge.add(q.racine);
      q.racine.traverse((m) => { if (m.isMesh) pieces.push(m); }); mur.add(new THREE.Mesh(pieces[0].geometry, ombre.scene.overrideMaterial));
      const sur = (c, faire) => { const avant = rendu.getRenderTarget(); rendu.setRenderTarget(c); faire(); rendu.setRenderTarget(avant); };
      sur(cible, () => rendu.compile(loge, camera)); sur(petite, () => rendu.compile(mur, camera)); await programmesPrets(rendu);
      repetition = () => {
        sur(cible, () => rendu.render(loge, camera)); cible.dispose(); petite.dispose();
        scene.add(q.racine); ombre.scene.children.push(q.racine); r = q; animer = p.ANIMER.rhonda; q.racine.updateMatrixWorld(true); decouper(); q.racine.visible = false;
      };
    } catch (err) { console.warn('Rhonda n’a pas pu venir :', err.message); }
  }

  function repeter(noir) { if (!noir || !repetition) return false; const jouee = repetition; repetition = null; jouee(); return true; }

  // sa place dans le monde se déduit du dernier cadrage : elle reste bien posée sur toutes les tailles d'écran
  function placer(p, c, fov, decalX, W, H) {
    const cle = [W, H, Math.round(decalX), fov.toFixed(2)].join(); if (!r || cle === etat.cle) return; etat.cle = cle;
    temoin.fov = fov; temoin.aspect = W / H; temoin.position.copy(p); temoin.lookAt(c); temoin.setViewOffset(W, H, -decalX, 0, W, H); temoin.updateProjectionMatrix(); temoin.updateMatrixWorld();
    temoin.getWorldDirection(axe); rai.set(PIEDS.x, PIEDS.y, 0.5).unproject(temoin).sub(p); droite.setFromMatrixColumn(temoin.matrixWorld, 0);
    place.copy(p).addScaledVector(rai, DISTANCE / rai.dot(axe)); taille = (HAUTEUR * 2 * DISTANCE * Math.tan(THREE.MathUtils.degToRad(fov / 2))) / r.haut;
  }

  // ce que raconte le dialogue (js/accueil.js) : saluer, parler, ecouter, montrer, envoyer
  function jouer(quoi, duree = 1.6) {
    if (quoi === 'saluer') { etat.bonjour = true; etat.parle = duree; }
    else if (quoi === 'parler') { etat.parle = duree; etat.ecoute = 0; }
    else if (quoi === 'ecouter') etat.ecoute = 1;
    else if (quoi === 'montrer') { if (etat.montre < 0.3) etat.montre = 1; }
    else if (quoi === 'envoyer') { etat.envoi = 1; etat.montre = 1; etat.joie = 3.4; etat.ecoute = 0; etat.parle = duree; }
  }

  // present : la dernière scène est à l'écran et l'instrument se lève ; pointeur : la souris en coordonnées d'écran ; siege : la place libre du rail
  // derive : ce que la caméra s'est écartée du dernier cadrage ; Rhonda la suit en partie, sinon elle glisserait sur la pierre, qui est peinte
  function maj(dt, t, { present, pointeur = null, siege, derive }) {
    if (!r) return;
    etat.la = present ? Math.min(1, etat.la + dt / (calme ? 0.01 : 2.1)) : 0; r.racine.visible = etat.la > 0; if (!etat.la) { pied.w = 0; cadre.set(0, 0, 0, 0); etat.yaw = null; return; }
    if (etat.bonjour && etat.la > 0.62) { etat.bonjour = false; etat.salut = 1; etat.joie = 2.2; }
    const baisse = (nom, d) => { etat[nom] = Math.max(0, etat[nom] - dt / d); };
    baisse('salut', 1.9); baisse('montre', 2.6); baisse('envoi', 1.1); baisse('joie', 1); baisse('parle', 1);
    etat.voix += (Number(etat.parle > 0) - etat.voix) * vers(dt, 9); etat.note += (etat.ecoute - etat.note) * vers(dt, 3);
    const en = impulsion(etat.envoi), re = impulsion(etat.salut), loin = 1 - lent(etat.la), montre = plage(0, 0.35, etat.montre) * plage(1, 0.82, etat.montre), p = r.racine.position;
    // elle entre par la droite, en glissant ; puis elle fait face au visiteur, et se tourne à demi vers l'instrument pour montrer la place libre
    p.copy(place).addScaledVector(derive, 0.72).addScaledVector(droite, loin * 2.3); p.z -= loin * 0.9;
    const cap = Math.atan2(camera.position.x - p.x, camera.position.z - p.z); let ecart = Math.atan2(siege.x - p.x, siege.z - p.z) - cap; ecart = Math.atan2(Math.sin(ecart), Math.cos(ecart));
    const vise = cap + ecart * 0.40 * montre - loin * 1.25; etat.yaw = etat.yaw === null ? vise : etat.yaw + (vise - etat.yaw) * vers(dt, 4.5); r.racine.rotation.y = etat.yaw; r.racine.scale.setScalar(taille);
    const T = calme ? 0 : t; r.flotte.position.y = Math.sin(T * 1.5) * 0.018 + loin * 0.05; r.flotte.rotation.set(re * 0.15 + en * 0.10 + loin * 0.10, 0, Math.sin(T * 0.8) * 0.016);
    studio.value.set(Math.sin(cap - 1.15), Math.cos(cap - 1.15));
    animer(r, { tr: etat.note * 0.55, en: Math.max(en, montre * 0.55), re: re * 0.9, e: 1, dt, t: T }); r.u.uEclat.value = 0.52; // la nuit : elle ne brille pas plus que le reste
    // ses yeux suivent le curseur ; sa tête accompagne à peine
    tmp.copy(p).setY(p.y + 0.86 * taille).project(camera); const suit = pointeur && pointeur.x < 5 && !calme ? 1 - montre : 0;
    etat.x += (borne((suit ? pointeur.x - tmp.x : 0) * 1.1, -1, 1) - etat.x) * vers(dt, 5); etat.y += (borne((suit ? pointeur.y - tmp.y : 0) * 1.1, -1, 1) - etat.y) * vers(dt, 5);
    r.tete.rotation.y = r.tete.rotation.y * 0.35 + etat.x * 0.42; r.tete.rotation.x += -etat.y * 0.16 + etat.note * 0.05; r.tete.rotation.z += etat.note * 0.10;
    const oeil = r.visage.uniforms; oeil.uYeux.value.z = borne(oeil.uYeux.value.z * 0.3 + etat.x * 1.1, -1, 1); oeil.uYeux.value.w = etat.y * 0.9;
    oeil.uHumeur.value.x = Math.max(oeil.uHumeur.value.x, plage(0, 0.3, etat.joie)); oeil.uHumeur.value.w = etat.voix * (0.65 + 0.35 * Math.sin(t * 13));
    // l'endroit où elle touche la pierre mouillée, à l'écran : js/post.js y renverse son reflet
    tmp.copy(p).setY(p.y - 0.05 * taille).project(camera); pied.set(tmp.x * 0.5 + 0.5, tmp.y * 0.5 + 0.5, (0.42 * taille) / (2 * camera.position.distanceTo(p) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect), 1);
    // ce que js/post.js doit savoir pour garder ses contours nets pendant qu'elle bouge : son repère, sa distance, la place qu'elle occupe
    r.racine.updateMatrixWorld(true); profondeur = -tmp.copy(p).setY(p.y + 0.54 * taille).applyMatrix4(camera.matrixWorldInverse).z; tmp.applyMatrix4(camera.projectionMatrix);
    cadre.set(tmp.x * 0.5 + 0.5, tmp.y * 0.5 + 0.5, pied.z, (0.66 * taille) / (2 * profondeur * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))));
  }

  // la pointe de sa baguette : c'est de là que part la demande du visiteur
  function pointe(cible) {
    if (!r?.racine.visible) return cible.copy(camera.position).add(axe.set(0.4, -0.6, -2));
    const main = r.bras[0].main; cible.copy(r.pointe).applyQuaternion(main.quaternion).add(main.position); cible.x *= -1; return r.flotte.localToWorld(cible);
  }
  return { charger, repeter, placer, jouer, maj, decouper, pointe, pied, cadre, etat, get profondeur() { return profondeur; }, get repere() { return r.flotte.matrixWorld; }, get visible() { return Boolean(r?.racine.visible); }, get pret() { return Boolean(r); } };
}
