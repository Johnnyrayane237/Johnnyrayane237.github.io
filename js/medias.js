// Les vrais travaux dans la scène : les 21 workflows n8n en hologrammes (l'atelier),
// les sites en ligne allumés dans l'écran de particules, et les films dans le tunnel de pellicule.
import * as THREE from 'three';
import { tr } from './langue.js';

const SOMMET = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;

// Les captures n8n sont sur fond clair : le fond devient transparent, les traits s'allument en bleu, les vraies couleurs reviennent au survol.
const HOLO = /* glsl */`
  uniform sampler2D map; uniform float uOpacite, uSurvol, uTemps; varying vec2 vUv;
  void main() {
    vec3 c = texture2D(map, vUv).rgb;
    float encre = 1. - dot(c, vec3(.299, .587, .114));
    float sat = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
    vec3 bleu = vec3(.25, .58, 1.);
    vec3 col = mix(bleu * (.5 + encre * 2.2), c * 1.4, sat * .55);
    // au survol, l'écran devient plein et net : fond de nuit, traits clairs, et les vraies couleurs des nœuds, sans jamais éblouir
    vec3 net = mix(vec3(.008, .024, .075), vec3(.40, .60, .95), smoothstep(.08, .62, encre));
    col = mix(col, mix(net, c * c * .55, smoothstep(.16, .5, sat)), uSurvol);
    float bord = max(step(vUv.x, .006) + step(.994, vUv.x), step(vUv.y, .01) + step(.99, vUv.y));
    float balayage = smoothstep(.02, 0., abs(fract(vUv.y - uTemps * .08) - .5)) * .35;
    float a = mix(clamp(encre * 1.6 + sat * .8 + .07, 0., 1.), 1., uSurvol);
    col += bord * bleu * 1.5 + balayage * bleu;
    gl_FragColor = vec4(col, (a + bord) * uOpacite * (gl_FrontFacing ? 1. : .25));
  }`;

const ECRAN = /* glsl */`
  uniform sampler2D tA, tB; uniform float uMix, uOpacite, uTemps, uAllume; varying vec2 vUv;
  float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
  void main() {
    float ligne = floor(vUv.y * 60.);
    float seuil = uMix * 1.4 - h(vec2(ligne, 3.)) * .4;
    vec3 c = mix(texture2D(tA, vUv).rgb, texture2D(tB, vUv).rgb, step(vUv.x, seuil));
    float on = step(1. - vUv.y + h(vec2(ligne, 7.)) * .15, uAllume * 1.2);
    c *= .93 + .07 * sin(vUv.y * 900. + uTemps * 8.);
    gl_FragColor = vec4(c, uOpacite * on);
  }`;

export function creerMedias(scene, { WORKFLOWS, SITES, FILMS }, { conteneurFilms, ouvrirFilm, surSite }) {
  const chargeur = new THREE.TextureLoader();
  const texture = (url) => { const t = chargeur.load(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

  // ---------------------------------------------------------------- l'atelier : un anneau d'hologrammes tournés vers la caméra, au centre
  const atelier = new THREE.Group();
  scene.add(atelier);
  const holos = WORKFLOWS.map(([fichier, titre, famille], k) => {
    const mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: texture(`/media/n8n/${fichier}.jpg`) }, uOpacite: { value: 0 }, uSurvol: { value: 0 }, uTemps: { value: 0 } },
      vertexShader: SOMMET, fragmentShader: HOLO, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    const img = new Image();
    img.onload = () => { const r = img.width / img.height, h = Math.min(1.05, 1.75 / r); m.scale.set(h * r, h, 1); };
    img.src = `/media/n8n/${fichier}.jpg`;
    const a = (k / WORKFLOWS.length) * Math.PI * 2 + 0.4, R = 6.2;
    m.position.set(Math.sin(a) * R, 1.25 + (k % 2 ? 0.6 : -0.52) + Math.sin(k * 1.7) * 0.06, Math.cos(a) * R);
    m.lookAt(0, m.position.y, 0);
    m.userData = { type: 'workflow', fichier, titre, famille, survol: 0 };
    atelier.add(m);
    return m;
  });

  // ---------------------------------------------------------------- l'écran : les vrais sites s'y allument et s'y succèdent
  const W = 5.2, H = 3.2, galbe = (x) => -0.32 * (x / (W / 2)) ** 2;
  const ecranGeo = new THREE.PlaneGeometry(W * 0.985, H * 0.86, 48, 1);
  { const p = ecranGeo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, galbe(p.getX(i)) + 0.02); }
  const sitesTex = SITES.map(([f]) => texture(`/media/sites/${f}.jpg`));
  const ecranMat = new THREE.ShaderMaterial({
    uniforms: { tA: { value: sitesTex[0] }, tB: { value: sitesTex[1] }, uMix: { value: 0 }, uOpacite: { value: 0 }, uTemps: { value: 0 }, uAllume: { value: 0 } },
    vertexShader: SOMMET, fragmentShader: ECRAN, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  });
  const ecran = new THREE.Mesh(ecranGeo, ecranMat);
  ecran.position.y = -0.2;
  scene.add(ecran);
  const site = { courant: 0, debut: -1, prochain: 0 };
  surSite(SITES[0]);

  // ---------------------------------------------------------------- les films : suspendus dans la pellicule, ils jouent quand on passe devant
  const films = FILMS.map((film) => {
    const v = document.createElement('video');
    Object.assign(v, { src: `/media/films/${film.f}.mp4`, muted: true, loop: true, playsInline: true, preload: 'metadata' });
    const tex = new THREE.VideoTexture(v); tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({ map: tex, color: 0xb8c4d8, transparent: true, opacity: 0, side: THREE.DoubleSide, toneMapped: false });
    const plan = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    v.addEventListener('loadedmetadata', () => { const r = v.videoWidth / v.videoHeight; if (r >= 1) plan.scale.set(2.6, 2.6 / r, 1); else plan.scale.set(2.1 * r, 2.1, 1); });
    plan.position.set(...film.pos); plan.rotation.y = film.ry;
    const cadre = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(1.03, 1.03)), new THREE.LineBasicMaterial({ color: 0x6fa4ff, transparent: true, opacity: 0 }));
    plan.add(cadre);
    plan.userData = { type: 'film', film };
    scene.add(plan);
    const etiquette = document.createElement('button');
    etiquette.className = 'etiquette';
    etiquette.innerHTML = `<b>${film.t}</b><span>${film.d}</span><i>${tr('▶ Regarder avec le son', '▶ Watch with sound')}</i>`;
    etiquette.addEventListener('click', () => ouvrirFilm(film));
    conteneurFilms.appendChild(etiquette);
    return { v, plan, mat, cadre, etiquette, film };
  });

  const ecranPt = new THREE.Vector3();
  function maj(t, camera, vis, survole) {
    // atelier
    atelier.visible = vis.atelier > 0.001;
    holos.forEach((h, k) => {
      const u = h.material.uniforms;
      h.userData.survol += ((h === survole ? 1 : 0) - h.userData.survol) * 0.12;
      u.uSurvol.value = h.userData.survol; u.uTemps.value = t + k;
      u.uOpacite.value = Math.min(vis.atelier, Math.max(0, vis.atelier * 1.6 - (k % 7) * 0.08));
    });
    // écran des sites
    ecran.visible = vis.sites > 0.001;
    ecranMat.uniforms.uOpacite.value = vis.sites; ecranMat.uniforms.uTemps.value = t;
    ecranMat.uniforms.uAllume.value = Math.min(1, vis.sites * 1.3);
    if (vis.sites > 0.5) {
      if (site.prochain === 0) site.prochain = t + 3.2;
      if (site.debut < 0 && t > site.prochain) { site.debut = t; ecranMat.uniforms.tA.value = sitesTex[site.courant]; ecranMat.uniforms.tB.value = sitesTex[(site.courant + 1) % SITES.length]; }
      if (site.debut >= 0) {
        const f = Math.min(1, (t - site.debut) / 1.1);
        ecranMat.uniforms.uMix.value = f < 0.5 ? 4 * f * f * f : 1 - Math.pow(-2 * f + 2, 3) / 2;
        if (f >= 1) {
          site.courant = (site.courant + 1) % SITES.length; site.debut = -1; site.prochain = t + 3.8;
          ecranMat.uniforms.tA.value = sitesTex[site.courant]; ecranMat.uniforms.uMix.value = 0; surSite(SITES[site.courant]);
        }
      }
    } else site.prochain = 0;
    // films
    films.forEach((fm) => {
      fm.mat.opacity = vis.films; fm.cadre.material.opacity = vis.films * (fm.plan === survole ? 1 : 0.5);
      fm.plan.visible = vis.films > 0.001;
      const dist = fm.plan.position.distanceTo(camera.position);
      const proche = dist < 12 && vis.films > 0.02 && fm.plan.position.z < camera.position.z + 1;
      if (proche && fm.v.paused) fm.v.play().catch(() => {});
      if (!proche && !fm.v.paused) fm.v.pause();
      ecranPt.copy(fm.plan.position); ecranPt.y -= fm.plan.scale.y / 2 + 0.12; ecranPt.project(camera);
      const devant = ecranPt.z < 1 && fm.plan.position.z < camera.position.z - 0.8;
      const o = devant ? vis.films * THREE.MathUtils.clamp((10 - dist) / 3, 0, 1) * THREE.MathUtils.clamp((dist - 1.8) / 1.5, 0, 1) : 0;
      fm.etiquette.style.opacity = o;
      fm.etiquette.style.pointerEvents = o > 0.5 ? 'auto' : 'none';
      fm.etiquette.style.transform = `translate(${((ecranPt.x + 1) / 2 * innerWidth).toFixed(1)}px, ${((1 - ecranPt.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%, 0)`;
    });
  }

  const cibles = () => [...holos.filter((h) => h.material.uniforms.uOpacite.value > 0.3), ...films.filter((fm) => fm.mat.opacity > 0.3).map((fm) => fm.plan)];
  const couperSon = () => films.forEach((fm) => fm.v.pause());
  return { maj, cibles, couperSon };
}
