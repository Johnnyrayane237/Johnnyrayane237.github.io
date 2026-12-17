// Un ruban de lumière : la trace que laisse ce qui bouge (la pointe de la baguette de Rhonda, un message en vol).
// Toujours tourné vers l'œil, plus fin et plus pâle en s'éloignant de sa source.
import * as THREE from 'three';

export function creerRuban({ points = 44, largeur = 0.0105, teinte = 0x1a66ff } = {}) {
  const n = points, geo = new THREE.BufferGeometry(), P = new Float32Array(n * 6), S = new Float32Array(n * 6), B = new Float32Array(n * 4), idx = [];
  for (let i = 0; i < n; i++) { B.set([-1, i / (n - 1), 1, i / (n - 1)], i * 4); if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); }
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('aSuiv', new THREE.BufferAttribute(S, 3)); geo.setAttribute('aB', new THREE.BufferAttribute(B, 2)); geo.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uForce: { value: 0.6 }, uLargeur: { value: largeur }, uTeinte: { value: new THREE.Color(teinte) } },
    vertexShader: `attribute vec3 aSuiv; attribute vec2 aB; uniform float uLargeur; varying vec2 vB;
      void main(){ vB = aB; mat4 M = projectionMatrix * modelViewMatrix; vec4 a = M * vec4(position, 1.), b = M * vec4(aSuiv, 1.); float ratio = projectionMatrix[1][1] / projectionMatrix[0][0];
        vec2 d = (a.xy / a.w - b.xy / b.w) * vec2(ratio, 1.); float l = length(d); vec2 n = l > 1e-5 ? vec2(-d.y, d.x) / l : vec2(0.);
        a.xy += n * vec2(1. / ratio, 1.) * aB.x * uLargeur * length(modelMatrix[0].xyz) * projectionMatrix[1][1] * pow(1. - aB.y, .7); gl_Position = a; }`,
    fragmentShader: 'uniform float uForce; uniform vec3 uTeinte; varying vec2 vB; void main(){ float t = 1. - abs(vB.x), k = 1. - vB.y; gl_FragColor = vec4((uTeinte * t + mix(uTeinte, vec3(.75, .90, 1.), .75) * pow(t, 5.)) * k * k * uForce, 1.); }',
  });
  const maille = new THREE.Mesh(geo, mat); maille.frustumCulled = false;
  // pts : du plus récent au plus ancien
  function tracer(pts) {
    for (let i = 0; i < n; i++) {
      const a = pts[i]; P.set([a.x, a.y, a.z, a.x, a.y, a.z], i * 6);
      const b = pts[Math.min(n - 1, i + 1)], q = pts[i - 1], d = i < n - 1 ? [b.x, b.y, b.z] : [2 * a.x - q.x, 2 * a.y - q.y, 2 * a.z - q.z];
      S.set([...d, ...d], i * 6);
    }
    geo.attributes.position.needsUpdate = geo.attributes.aSuiv.needsUpdate = true;
  }
  return { maille, mat, points: n, tracer };
}
