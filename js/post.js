// La post-production : halo lumineux, puis une « optique de cinéma » maison —
// galbe de l'objectif, aberration chromatique, reflet anamorphique, flou de bougé par reprojection,
// rayons de lumière, vignette, grain, fondu au noir et éclair.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const SOMMET = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;

const OBJECTIF = /* glsl */`
  uniform sampler2D tDiffuse;
  uniform float uTemps, uAberr, uFlare, uBouge, uRayons, uNoir, uFlash, uFoyer, uVignette, uLisse;
  uniform vec2 uRes, uLumiere;
  uniform mat4 uInvVP, uPrevVP; uniform vec3 uCamPos;
  varying vec2 vUv;
  float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

  // où était ce pixel à l'image précédente ? (on le suppose à la distance de mise au point)
  vec2 vitesse(vec2 uv) {
    vec4 a = uInvVP * vec4(uv * 2. - 1., -1., 1.); a.xyz /= a.w;
    vec4 b = uInvVP * vec4(uv * 2. - 1., 1., 1.); b.xyz /= b.w;
    vec3 P = uCamPos + normalize(b.xyz - a.xyz) * uFoyer * 1.6;
    vec4 q = uPrevVP * vec4(P, 1.);
    return uv - (q.xy / q.w * .5 + .5);
  }

  // un lissage des contours en une passe, pour les machines où le vrai lissage coûterait trop cher
  vec3 lisser(vec2 uv) {
    vec2 px = 1. / uRes; const vec3 L = vec3(.299, .587, .114);
    vec3 m = texture2D(tDiffuse, uv).rgb;
    float no = dot(texture2D(tDiffuse, uv + vec2(-1., 1.) * px).rgb, L), ne = dot(texture2D(tDiffuse, uv + px).rgb, L);
    float so = dot(texture2D(tDiffuse, uv - px).rgb, L), se = dot(texture2D(tDiffuse, uv + vec2(1., -1.) * px).rgb, L), lm = dot(m, L);
    float bas = min(lm, min(min(no, ne), min(so, se))), haut = max(lm, max(max(no, ne), max(so, se)));
    if (haut - bas < .04) return m;
    vec2 dir = vec2(-((no + ne) - (so + se)), (no + so) - (ne + se));
    float red = max((no + ne + so + se) * .03125, .0078125);
    dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + red), -8., 8.) * px;
    vec3 a = .5 * (texture2D(tDiffuse, uv + dir * -.1667).rgb + texture2D(tDiffuse, uv + dir * .1667).rgb);
    vec3 b = a * .5 + .25 * (texture2D(tDiffuse, uv - dir * .5).rgb + texture2D(tDiffuse, uv + dir * .5).rgb);
    float lb = dot(b, L); return lb < bas || lb > haut ? a : b;
  }

  void main() {
    vec2 c = vUv - .5; float d = dot(c, c);
    vec2 uv = vUv + c * d * .06;
    uv = 1. - abs(1. - abs(uv)); // au ras du cadre, l'image se prolonge en miroir au lieu de s'étirer en traits
    vec3 col;
    if (uBouge > .001) {
      vec2 v = vitesse(uv) * uBouge;
      float l = length(v); if (l > .07) v *= .07 / l;
      float bruit = h(vUv * uRes + uTemps) - .5;
      col = vec3(0.);
      for (int i = 0; i < 8; i++) col += texture2D(tDiffuse, uv - v * ((float(i) + bruit) / 7. - .5)).rgb;
      col /= 8.;
    } else if (uLisse > .5) {
      col = lisser(uv);
    } else {
      vec2 o = c * (d * 2.2 + .15) * uAberr;
      col = vec3(texture2D(tDiffuse, uv + o).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - o).b);
    }
    // reflet anamorphique : les points très lumineux s'étirent à l'horizontale
    if (uFlare > .001) {
    vec3 flare = vec3(0.);
    for (int i = 1; i <= 6; i++) {
      float k = float(i) * .018;
      flare += (max(texture2D(tDiffuse, uv + vec2(k, 0.)).rgb - .6, 0.) + max(texture2D(tDiffuse, uv - vec2(k, 0.)).rgb - .6, 0.)) * (1. - float(i) / 7.);
    }
    col += flare * vec3(.35, .6, 1.) * uFlare * .4;
    }
    // rayons de lumière depuis la source de la salle
    if (uRayons > .001) {
      vec2 pas = (uLumiere - uv) / 14.; vec2 s = uv; float f = 1.; vec3 r = vec3(0.);
      for (int i = 0; i < 14; i++) { s += pas; r += max(texture2D(tDiffuse, s).rgb - .32, 0.) * f; f *= .9; }
      col += r * vec3(.4, .62, 1.) * uRayons * .16;
    }
    col *= mix(1., smoothstep(1.05, .18, d * 2.4), uVignette);
    col += (h(vUv * uRes + fract(uTemps) * 91.7) - .5) * .022;
    col = mix(col, vec3(.75, .86, 1.), uFlash);
    col *= 1. - uNoir;
    gl_FragColor = vec4(col, 1.);
  }`;

export function creerPost(rendu, scene, camera) {
  const compo = new EffectComposer(rendu);
  compo.addPass(new RenderPass(scene, camera));
  const lueur = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.6, 0.45, 0.18);
  // le halo vire au bleu profond en s'étalant : une lumière pâle et diluée deviendrait grise
  [[1, 1, 1], [0.72, 0.88, 1], [0.42, 0.7, 1], [0.27, 0.57, 1], [0.2, 0.5, 1]].forEach((c, i) => lueur.bloomTintColors[i].set(...c));
  compo.addPass(lueur);
  compo.addPass(new OutputPass());
  const objectif = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null }, uTemps: { value: 0 }, uAberr: { value: 0.012 }, uFlare: { value: 0.5 }, uBouge: { value: 0 },
      uRayons: { value: 0 }, uNoir: { value: 0 }, uFlash: { value: 0 }, uFoyer: { value: 10 }, uVignette: { value: 1 }, uLisse: { value: 0 },
      uRes: { value: new THREE.Vector2(innerWidth, innerHeight) }, uLumiere: { value: new THREE.Vector2(0.5, 0.5) },
      uInvVP: { value: new THREE.Matrix4() }, uPrevVP: { value: new THREE.Matrix4() }, uCamPos: { value: new THREE.Vector3() },
    },
    vertexShader: SOMMET, fragmentShader: OBJECTIF,
  });
  compo.addPass(objectif);
  // tout ce qui se dessine (la salle, le halo, l'objectif) se prépare d'avance dans la carte graphique, sans figer la page ;
  // passé le délai, on lève le rideau quand même : le reste se préparera à la première image
  const preparer = (delai = 4000) => {
    const cible = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), plan = new THREE.PlaneGeometry(2, 2);
    const lot = (liste) => { const g = new THREE.Group(); liste.filter(Boolean).forEach((m) => g.add(new THREE.Mesh(plan, m))); return g; };
    rendu.setRenderTarget(cible);
    const attendre = [rendu.compileAsync(scene, camera), rendu.compileAsync(lot([lueur.materialHighPassFilter, ...lueur.separableBlurMaterials, lueur.compositeMaterial, lueur.blendMaterial]), camera)];
    rendu.setRenderTarget(null);
    attendre.push(rendu.compileAsync(lot([objectif.material]), camera));
    return Promise.race([Promise.all(attendre).catch(() => {}), new Promise((ok) => setTimeout(ok, delai))]).then(() => { cible.dispose(); plan.dispose(); });
  };
  return { compo, lueur, u: objectif.uniforms, preparer };
}

// l'optique de studio, pour la Salle 3D : les matières passent avant la lumière.
// Les hautes lumières sont comprimées sans changer de couleur, et le halo ne prend que les vraies sources.
export function optiqueStudio(rendu, post, lissage = 4) {
  for (const c of [post.compo.renderTarget1, post.compo.renderTarget2]) c.samples = lissage; // contours nets
  rendu.toneMapping = THREE.NeutralToneMapping;
  rendu.toneMappingExposure = 1;
  post.lueur.threshold = 0.82; post.lueur.strength = 0.34; post.lueur.radius = 0.55;
  // le halo est flou par nature : le calculer en demi-définition ne se voit pas et libère beaucoup de temps
  const taille = post.lueur.setSize.bind(post.lueur);
  post.lueur.setSize = (l, h) => taille(Math.round(l / 2), Math.round(h / 2));
  const pleine = rendu.getDrawingBufferSize(new THREE.Vector2()); post.lueur.setSize(pleine.x, pleine.y);
  post.u.uFlare.value = 0; post.u.uAberr.value = 0.004; post.u.uVignette.value = 0.6; post.u.uLisse.value = lissage ? 0 : 1;
}
