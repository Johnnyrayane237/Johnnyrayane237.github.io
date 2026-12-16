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
  uniform float uTemps, uAberr, uFlare, uBouge, uRayons, uNoir, uFlash, uFoyer;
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

  void main() {
    vec2 c = vUv - .5; float d = dot(c, c);
    vec2 uv = vUv + c * d * .06;
    vec3 col;
    if (uBouge > .001) {
      vec2 v = vitesse(uv) * uBouge;
      float l = length(v); if (l > .07) v *= .07 / l;
      float bruit = h(vUv * uRes + uTemps) - .5;
      col = vec3(0.);
      for (int i = 0; i < 8; i++) col += texture2D(tDiffuse, uv - v * ((float(i) + bruit) / 7. - .5)).rgb;
      col /= 8.;
    } else {
      vec2 o = c * (d * 2.2 + .15) * uAberr;
      col = vec3(texture2D(tDiffuse, uv + o).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - o).b);
    }
    // reflet anamorphique : les points très lumineux s'étirent à l'horizontale
    vec3 flare = vec3(0.);
    for (int i = 1; i <= 6; i++) {
      float k = float(i) * .018;
      flare += (max(texture2D(tDiffuse, uv + vec2(k, 0.)).rgb - .6, 0.) + max(texture2D(tDiffuse, uv - vec2(k, 0.)).rgb - .6, 0.)) * (1. - float(i) / 7.);
    }
    col += flare * vec3(.35, .6, 1.) * uFlare * .4;
    // rayons de lumière depuis la source de la salle
    if (uRayons > .001) {
      vec2 pas = (uLumiere - uv) / 14.; vec2 s = uv; float f = 1.; vec3 r = vec3(0.);
      for (int i = 0; i < 14; i++) { s += pas; r += max(texture2D(tDiffuse, s).rgb - .32, 0.) * f; f *= .9; }
      col += r * vec3(.4, .62, 1.) * uRayons * .16;
    }
    col *= smoothstep(1.05, .18, d * 2.4);
    col += (h(vUv * uRes + fract(uTemps) * 91.7) - .5) * .022;
    col = mix(col, vec3(.75, .86, 1.), uFlash);
    col *= 1. - uNoir;
    gl_FragColor = vec4(col, 1.);
  }`;

export function creerPost(rendu, scene, camera) {
  const compo = new EffectComposer(rendu);
  compo.addPass(new RenderPass(scene, camera));
  const lueur = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.6, 0.45, 0.18);
  compo.addPass(lueur);
  compo.addPass(new OutputPass());
  const objectif = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null }, uTemps: { value: 0 }, uAberr: { value: 0.012 }, uFlare: { value: 0.5 }, uBouge: { value: 0 },
      uRayons: { value: 0 }, uNoir: { value: 0 }, uFlash: { value: 0 }, uFoyer: { value: 10 },
      uRes: { value: new THREE.Vector2(innerWidth, innerHeight) }, uLumiere: { value: new THREE.Vector2(0.5, 0.5) },
      uInvVP: { value: new THREE.Matrix4() }, uPrevVP: { value: new THREE.Matrix4() }, uCamPos: { value: new THREE.Vector3() },
    },
    vertexShader: SOMMET, fragmentShader: OBJECTIF,
  });
  compo.addPass(objectif);
  return { compo, lueur, u: objectif.uniforms };
}
