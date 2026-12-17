// La mise en scène de la Salle 3D : les personnages de la Station Horizon (js/personnages.js), posés sur les postes
// de chaque salle. Ils se passent le travail sous les yeux du visiteur en rejouant les échanges réels du film
// (le fil de js/contenu.js), avec un sous-titre et une caméra de cinéma.
import * as THREE from 'three';
import { TROUPES } from './troupes.js';
import { C, vif, commun } from './matieres.js';
import { creerRuban } from './ruban.js';
import { tr } from './langue.js';

// les personnages : leurs modèles commencent à arriver dès l'ouverture de la page ; s'ils manquent, le secours prend la place
const MODELES = import('./personnages.js').then(async (p) => ({ ...p, O: await p.preparer() })).catch((e) => { console.warn('Personnages de secours :', e.message); return null; });
const additif = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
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

// ================================================================ la troupe d'une salle et sa mise en scène
export function creerRobots(scene, rendu, camera, { leger = false } = {}) {
  const racine = new THREE.Group(); racine.visible = false; scene.add(racine);
  // la troupe entre en scène dès que ses modèles sont là ; leurs matières sont préparées d'avance, pour que rien ne se fige
  let P = null, attente = null;
  MODELES.then(async (p) => {
    if (!p) { const m = await import('./personnages-secours.js'); p = { ...m, O: await m.preparer(rendu, racine) }; }
    else {
      const essai = new THREE.Group(), cible = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
      for (const type of Object.keys(p.FABRIQUE)) essai.add(p.FABRIQUE[type](p.O, { n: '', type, role: 'voix' }).racine);
      rendu.setRenderTarget(cible); const fini = rendu.compileAsync(essai, camera); rendu.setRenderTarget(null);
      await Promise.race([fini, new Promise((ok) => setTimeout(ok, 2500))]); cible.dispose();
    }
    P = p;
    if (attente) { const [plan, lieu] = attente; if (api.montrer(plan, lieu)) api.surPret?.(); }
  });

  // le messager : une petite étoile de travail qui vole d'un poste à l'autre, deux anneaux autour d'elle et un long ruban derrière
  const paquet = new THREE.Group(); paquet.visible = false; racine.add(paquet);
  const matNoyau = new THREE.ShaderMaterial({
    ...additif, depthTest: true, uniforms: { uTemps: commun.uTemps, uTaille: { value: 0.2 }, uTeinte: { value: vif(C.bleu) } },
    vertexShader: 'uniform float uTaille; varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * (modelViewMatrix * vec4(0., 0., 0., 1.) + vec4(position.xy * uTaille, uTaille * .5, 0.)); }',
    fragmentShader: `uniform float uTemps; uniform vec3 uTeinte; varying vec2 vP;
      float anneau(float a, float tour, float rayon) { float c = cos(a), s = sin(a); vec2 q = mat2(c, -s, s, c) * vP; float d = abs(length(q / vec2(1., .30)) - rayon) * .30, f = fwidth(d) + .004;
        return smoothstep(f * 1.6, 0., d) * (.25 + .75 * pow(.5 + .5 * cos(atan(q.y / .30, q.x) - tour), 2.)); }
      void main(){ float r = length(vP), e = max(0., 1. - r);
        vec3 c = vec3(.80, .92, 1.) * (exp(-r * r * 260.) * 3.2 + exp(-r * r * 70.) * .55) + uTeinte * (exp(-r * r * 16.) * .75 + e * e * e * .30);
        c += mix(uTeinte, vec3(.75, .90, 1.), .45) * (anneau(.5 + uTemps * .5, uTemps * 7., .62) + anneau(-.7 - uTemps * .4, -uTemps * 6., .80) * .7) * 1.1;
        gl_FragColor = vec4(c * smoothstep(1., .8, r), 1.); }`,
  });
  const noyau = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), matNoyau); noyau.frustumCulled = false; paquet.add(noyau);
  const sillage = creerRuban({ points: 48, largeur: 0.03 }); paquet.add(sillage.maille);
  const traces = Array.from({ length: sillage.points }, () => V3());
  const courbe = new THREE.QuadraticBezierCurve3(V3(), V3(), V3()), tmp = V3();
  // les ondes : l'arrivée d'un paquet, ou Rhonda qui confie une tâche
  const cercle = new THREE.RingGeometry(0.965, 1, 112);
  const ondes = [0, 1, 2].map(() => {
    const o = new THREE.Mesh(cercle, new THREE.MeshBasicMaterial({ color: vif(C.clair), opacity: 0, side: THREE.DoubleSide, ...additif }));
    o.visible = false; racine.add(o); return o;
  });
  let prochaine = 0;
  const onde = (p, teinte, taille) => { const o = ondes[prochaine++ % ondes.length]; o.position.copy(p); o.rotation.set(-Math.PI / 2, 0, 0); o.material.color.copy(vif(teinte, 1.5)); o.userData = { t: 0, taille }; o.visible = true; };
  // le pied d'un poste : sous le robot s'il y en a un, sinon sous le poste
  const pied = (eq, n) => { const r = acteur(eq, n); return r ? r.racine.position.clone() : point(eq, n).add(V3(0, -0.2, 0)); };

  const cache = new Map();
  let equipe = null, teinteVol = C.clair;

  function construire(plan, cfg, lieu) {
    const groupe = new THREE.Group();
    const presents = cfg.membres.filter((m) => lieu[m.n]);
    const ancre = (m) => lieu[m.n].clone().add(V3(...(m.d || [0, 0, 0])));
    // une échelle commune à la salle : assez grande pour se lire, jamais au point que deux robots se touchent
    let dmin = Infinity;
    presents.forEach((a, i) => presents.slice(i + 1).forEach((b) => { dmin = Math.min(dmin, ancre(a).distanceTo(ancre(b))); }));
    const S = borne(dmin * 0.62, 0.3, 0.72);
    const allege = leger || presents.length > 12; // une foule, ou un téléphone : des modèles trois fois plus légers
    const robots = presents.map((m) => {
      const r = P.FABRIQUE[m.type](P.O, allege ? { ...m, leger: true } : m);
      const k = m.echelle ?? (m.type === 'rhonda' ? 1.6 : m.role === 'chef' ? 1.3 : m.type === 'code' ? 1.25 : 1);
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
    let texte = ev.texte.replace(/<[^>]+>/g, '').replace(/^[^:→]{1,40}→[^:]{1,40} ?: /, '');
    for (const d of [`${de} : `, `${de}: `]) if (texte.startsWith(d)) texte = texte.slice(d.length);
    api.surEvenement({ qui: ev.de === ev.vers ? de : `${de} → ${vers}`, texte: texte.charAt(0).toUpperCase() + texte.slice(1) });
  }

  function lancer(eq, ev) {
    ev.arrive = false;
    const A = acteur(eq, ev.de), B = acteur(eq, ev.vers);
    const pa = point(eq, ev.de), pb = point(eq, ev.vers);
    eq.actifs = new Set([A, B].filter(Boolean));
    if (A) { A.envoi = 1; A.regard = 1; A.regardVers.copy(pb); if (A.type === 'rhonda' && A !== B) onde(pied(eq, ev.de), C.bleu, 1.1 * A.taille); }
    if (ev.de === ev.vers || A && A === B) { if (B) { B.travail = 1; B.recoit = 1; } ev.arrive = true; api.surArrivee?.(pb, B ? TEINTE[B.type] : C.glace); }
    else {
      const mil = pa.clone().add(pb).multiplyScalar(0.5);
      mil.y += 0.25 + pa.distanceTo(pb) * 0.2;
      courbe.v0.copy(pa); courbe.v1.copy(mil); courbe.v2.copy(pb);
      const teinte = TEINTE[A ? A.type : 'humain'];
      teinteVol = teinte;
      const lueur = A && A.type === 'code' ? C.menthe : C.bleu, taille = Math.max(0.55, eq.S) / 0.6;
      matNoyau.uniforms.uTeinte.value.copy(vif(lueur)); matNoyau.uniforms.uTaille.value = 0.19 * taille;
      sillage.mat.uniforms.uTeinte.value.copy(vif(lueur, 0.9)); sillage.mat.uniforms.uLargeur.value = 0.030 * taille; sillage.mat.uniforms.uForce.value = 1.5;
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
        api.surArrivee?.(point(eq, ev.vers), B ? TEINTE[B.type] : C.glace);
      }
      return;
    }
    paquet.visible = true;
    const k = doux(u);
    courbe.getPoint(k, noyau.position);
    for (let j = 0; j < sillage.points; j++) courbe.getPoint(Math.max(0, k - j * 0.0105), traces[j]);
    sillage.tracer(traces);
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
    if (r.regard > 0) cap = angleVers(cap, Math.atan2(r.regardVers.x - p.x, r.regardVers.z - p.z), doux(r.regard * 1.6) * (r.type === 'code' ? 0.3 : 0.8));
    r.yaw = angleVers(r.yaw, cap, 1 - Math.exp(-dt * 4));
    r.racine.rotation.y = r.yaw;
    // le flottement, l'élan de l'envoi, le petit choc de la réception
    r.flotte.position.y = Math.sin(t * 1.7 + r.phase) * 0.025;
    r.flotte.rotation.x = en * 0.14 - re * 0.07;
    r.flotte.rotation.z = Math.sin(t * 0.9 + r.phase) * 0.025;
    const sq = re * 0.06; r.flotte.scale.set(1 + sq, 1 - sq, 1 + sq);
    // la mise au point par la lumière : les deux robots de l'échange brillent, les autres s'effacent un peu
    const vise = eq.actifs ? (eq.actifs.has(r) ? 1.2 : 0.66) : 1;
    r.eclat = mix(r.eclat, vise, 1 - Math.exp(-dt * 3));
    const e = r.eclat;
    P.ANIMER[r.type](r, { tr, en, re, e, dt, t, hauteur: rendu.domElement.height });
  }

  function montrer(plan, lieu) {
    cacher();
    const cfg = plan && TROUPES[plan.id];
    if (!cfg || !plan.fil || !lieu) return false;
    if (!P) { attente = [plan, lieu]; return false; }
    let eq = cache.get(plan.id);
    if (!eq) { eq = construire(plan, cfg, lieu); cache.set(plan.id, eq); racine.add(eq.groupe); }
    equipe = eq; eq.groupe.visible = true; racine.visible = true;
    Object.assign(eq, { i: -1, t: 0, pause: 1.1, joues: 0, tours: 0, actifs: null });
    eq.robots.forEach((r, k) => { Object.assign(r, { app: -k * 0.07, travail: 0, envoi: 0, recoit: 0, regard: 0, eclat: 1 }); r.racine.visible = false; });
    return true;
  }
  function cacher() {
    attente = null;
    if (equipe) equipe.groupe.visible = false;
    equipe = null; racine.visible = false; paquet.visible = false;
    ondes.forEach((o) => { o.visible = false; });
    if (api.surEvenement) api.surEvenement(null);
  }
  function maj(dt, t) {
    const eq = equipe;
    if (!eq) return;
    // le studio de lumière suit le regard du visiteur
    camera.getWorldDirection(tmp); const l = Math.hypot(tmp.x, tmp.z) || 1;
    commun.uTemps.value = t; commun.uStudio.value.set(-tmp.x / l, -tmp.z / l);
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
    // la troupe vient d'arriver après coup (modèles longs à charger) : la page peut poser ses étiquettes
    surPret: null,
    // pour le décor, qui vit au rythme de la scène : l'arrivée d'un message, et le message en vol
    surArrivee: null,
    vol() { return equipe && paquet.visible ? { p: noyau.position, teinte: teinteVol } : null; },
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
    // les deux postes de l'échange en cours : sur téléphone, eux seuls gardent leur étiquette
    acteurs() {
      const eq = equipe;
      if (!eq || eq.pause > 0 || eq.i < 0) return null;
      const ev = eq.script[eq.i];
      return [ev.de, ev.vers].flatMap((n) => [n, eq.cfg.alias?.[n]]).filter(Boolean);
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
    // la place de chacun à l'écran, de la tête à la taille : aucune étiquette ne vient se poser sur un visage
    cadres(W, H) {
      if (!equipe) return [];
      const f = H / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))), liste = [];
      for (const r of equipe.robots) {
        if (!r.racine.visible) continue;
        const p = r.racine.position, haut = p.y + r.haut * r.taille, bas = p.y + r.centre * r.taille;
        tmp.set(p.x, (haut + bas) / 2, p.z); const d = tmp.distanceTo(camera.position); tmp.project(camera);
        if (tmp.z >= 1) continue;
        const x = (tmp.x + 1) / 2 * W, y = (1 - tmp.y) / 2 * H, dx = r.large * r.taille * 0.7 * f / d, dy = (haut - bas) / 2 * f / d;
        liste.push({ n: r.m.n, d, x0: x - dx, x1: x + dx, y0: y - dy, y1: y + dy });
      }
      return liste;
    },
    // la légende de la salle : qui travaille ici, et la vraie nature de chacun
    legende(plan) {
      const cfg = plan && TROUPES[plan.id];
      if (!cfg) return '';
      const types = new Set(cfg.membres.map((m) => m.type));
      const puces = [
        types.has('rhonda') && '<li class="l-rhonda">Rhonda</li>',
        types.has('agent') && `<li class="l-ia">${cfg.libIA || tr('Agent IA', 'AI agent')}</li>`,
        types.has('code') && `<li class="l-code">${tr('Étape de code', 'Code step')}</li>`,
        types.has('humain') && `<li class="l-humain">${tr('Humain', 'Human')}</li>`,
      ].filter(Boolean);
      return `<p class="troupe-resume">${cfg.resume}</p><ul class="legende mono">${puces.join('')}</ul>`;
    },
  };
  return api;
}
