// Les comètes : les messages qui voyagent d'un agent à l'autre (une tête et sa traînée),
// et l'onde qui s'ouvre quand un message arrive. Calculées à chaque image, sur le processeur.
import * as THREE from 'three';

const TRAINE = 22, MAX = 64, TAU = Math.PI * 2;

export function creerCometes() {
  const n = MAX * TRAINE;
  const pos = new Float32Array(n * 3), info = new Float32Array(n * 2);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aInfo', new THREE.BufferAttribute(info, 2).setUsage(THREE.DynamicDrawUsage));
  const u = { uRatio: { value: 1 }, uEchelle: { value: 1 }, uOpacite: { value: 1 } };
  const points = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      uniform float uRatio, uEchelle; attribute vec2 aInfo; varying float vLum;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aInfo.x * uRatio * uEchelle * (8. / max(-mv.z, .1));
        vLum = aInfo.y;
      }`,
    fragmentShader: /* glsl */`
      uniform float uOpacite; varying float vLum;
      void main() {
        float d = length(gl_PointCoord - .5); float a = smoothstep(.5, 0., d); a *= a;
        vec3 col = mix(vec3(.22, .52, 1.), vec3(.9, .96, 1.), smoothstep(.6, 1.4, vLum));
        gl_FragColor = vec4(col * vLum * uOpacite, a);
      }`,
  }));
  points.frustumCulled = false;

  const liste = [];
  const tmp = new THREE.Vector3(), droite = new THREE.Vector3(), haut = new THREE.Vector3();
  const sur = (c, t, o) => { const s = 1 - t; return o.set(0, 0, 0).addScaledVector(c.a, s * s).addScaledVector(c.k, 2 * s * t).addScaledVector(c.b, t * t); };

  // type « flux » : petit message régulier ; « evenement » : message du fil, plus brillant, avec une onde à l'arrivée
  function lancer(a, b, { ctrl, duree = 1.7, taille = 6, lum = 1.2, type = 'flux', maintenant = performance.now() / 1000 } = {}) {
    if (liste.length >= MAX) liste.shift();
    const k = ctrl ? ctrl.clone() : a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, 0.25 + a.distanceTo(b) * 0.12, 0.15));
    liste.push({ a: a.clone(), b: b.clone(), k, t0: maintenant, duree, taille, lum, type });
  }
  function onde(p, maintenant = performance.now() / 1000) {
    if (liste.length >= MAX) liste.shift();
    liste.push({ a: p.clone(), b: p.clone(), k: p.clone(), t0: maintenant - 1.7, duree: 1.7, taille: 5, lum: 1.3, type: 'evenement' });
  }
  function vider() { liste.length = 0; }

  function maj(t, camera) {
    droite.setFromMatrixColumn(camera.matrixWorld, 0); haut.setFromMatrixColumn(camera.matrixWorld, 1);
    let j = 0;
    for (let i = liste.length - 1; i >= 0; i--) if ((t - liste[i].t0) / liste[i].duree > 1.45) liste.splice(i, 1);
    for (const c of liste) {
      const tau = (t - c.t0) / c.duree;
      if (tau < 0 || j + TRAINE > n) continue;
      if (tau <= 1) {
        const tete = (1 - Math.cos(Math.PI * tau)) / 2, ecart = c.type === 'evenement' ? 0.024 : 0.018;
        for (let s = 0; s < TRAINE; s++, j++) {
          const ts = tete - s * ecart;
          if (ts < 0) { info[j * 2] = 0; info[j * 2 + 1] = 0; continue; }
          sur(c, ts, tmp); pos[j * 3] = tmp.x; pos[j * 3 + 1] = tmp.y; pos[j * 3 + 2] = tmp.z;
          const f = 1 - s / TRAINE;
          info[j * 2] = c.taille * (s === 0 ? 1.7 : 0.35 + 0.65 * f);
          info[j * 2 + 1] = c.lum * f * f * (s === 0 ? 1.5 : 1);
        }
      } else if (c.type === 'evenement') {
        const g = (tau - 1) / 0.45, r = 0.1 + g * 0.6, a = 1 - g;
        for (let s = 0; s < TRAINE; s++, j++) {
          const an = (s / TRAINE) * TAU;
          tmp.copy(c.b).addScaledVector(droite, Math.cos(an) * r).addScaledVector(haut, Math.sin(an) * r);
          pos[j * 3] = tmp.x; pos[j * 3 + 1] = tmp.y; pos[j * 3 + 2] = tmp.z;
          info[j * 2] = 3.5; info[j * 2 + 1] = 1.3 * a * a;
        }
      }
    }
    for (; j < n; j++) { info[j * 2] = 0; info[j * 2 + 1] = 0; }
    geo.attributes.position.needsUpdate = true; geo.attributes.aInfo.needsUpdate = true;
  }

  return { points, u, lancer, onde, vider, maj };
}
