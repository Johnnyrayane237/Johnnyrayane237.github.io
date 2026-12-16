// Le nuage de particules : toutes les salles vivent dans une seule texture,
// chaque point lit sa place avec son propre numéro (gl_VertexID), puis s'anime selon son rôle.
import * as THREE from 'three';
import { COLONNES, FLUX } from './formes.js';

const VERTEX = /* glsl */`
  uniform sampler2D uFormes;
  uniform float uLignes, uFa, uFb, uF, uTemps, uRatio, uEchelle, uIntro, uOuverture, uFoyer, uCalme;
  uniform vec3 uSouris;
  attribute vec4 aGraine;
  varying float vLum; varying float vTeinte; varying float vFlou;

  vec4 lire(float forme) {
    int i = gl_VertexID;
    return texelFetch(uFormes, ivec2(i % ${COLONNES}, i / ${COLONNES} + int(forme + .5) * int(uLignes + .5)), 0);
  }

  // w = rôle × 4 + éclat : le rôle dit comment le point bouge, l'éclat combien il brille
  vec3 animer(vec4 f, out float lum) {
    float role = floor(f.w / 4.); lum = f.w - role * 4.; vec3 p = f.xyz;
    if (role < .5) return p;
    if (role < 1.5) { float a = atan(p.z, p.x); float d = mod(uTemps * 1.25 - a, 6.28318); lum *= .3 + 2.6 * exp(-d * 1.8); }
    else if (role < 2.5) { lum *= .45 + 2.2 * pow(.5 + .5 * sin(uTemps * 1.9 + aGraine.z * 37.), 8.); }
    else if (role < 3.5) { p.y *= .22 + .78 * abs(sin(uTemps * 2.4 + p.x * 1.9 + sin(uTemps * .7 + p.x * .6) * 2.)); }
    else if (role < 4.5) { float v = mod(p.x - (${FLUX.x0}) + uTemps * ${FLUX.vitesse}, ${FLUX.long}); p.x = ${FLUX.x0} + v; lum *= smoothstep(0., .5, v) * smoothstep(${FLUX.long}, ${FLUX.long - 0.5}, v); }
    else if (role < 5.5) { lum *= .55 + 1.8 * smoothstep(.06, 0., abs(fract(p.y * .22 - uTemps * .18) - .5)); }
    else if (role < 6.5) { float a = uTemps * .5 / (.6 + length(p.xz)); float c = cos(a), s = sin(a); p.xz = vec2(c * p.x - s * p.z, s * p.x + c * p.z); }
    else if (role < 7.5) { p *= 1. + .035 * sin(uTemps * 1.3 + length(p) * 2.); }
    else if (role < 8.5) { lum *= .55 + 1.8 * smoothstep(.05, 0., abs(fract(p.x * .16 - uTemps * .14) - .5)); }
    else { float a = uTemps * .035; float c = cos(a), s = sin(a); p.xz = vec2(c * p.x - s * p.z, s * p.x + c * p.z); }
    return p;
  }

  void main() {
    float la, lb;
    vec3 pa = animer(lire(uFa), la), pb = animer(lire(uFb), lb);
    float dec = aGraine.x * .35, t = smoothstep(dec, dec + .65, uF);
    vec3 p = mix(pa, pb, t);
    // pendant la métamorphose, les points s'envolent en tourbillon avant de se poser
    float vol = sin(t * 3.14159) * step(.5, abs(uFa - uFb));
    p += vec3(sin(p.y * 1.7 + uTemps), sin(p.z * 1.3 + uTemps * .8), sin(p.x * 1.5 - uTemps * .9)) * vol * 1.2 * uCalme;
    // le générique : la poussière converge vers la première forme
    p = mix((aGraine.xyz - .5) * vec3(60., 34., 60.) + vec3(0., 0., -6.), p, uIntro);
    // la souris écarte les points
    vec3 d = p - uSouris; float dist = length(d);
    p += normalize(d + 1e-4) * smoothstep(1.2, 0., dist) * .4 * uCalme;

    vec4 mv = modelViewMatrix * vec4(p, 1.);
    gl_Position = projectionMatrix * mv;
    float prof = max(-mv.z, .05);
    float lum = mix(la, lb, t);
    // profondeur de champ : hors du plan net, le point grossit en disque de bokeh et garde la même énergie
    float net = 1.6 * aGraine.w * uRatio * uEchelle * (8. / prof) * mix(.55, 1., clamp(lum, 0., 1.)) * (1. + vol * .5);
    float coc = min(uOuverture * abs(prof - uFoyer) / prof * 9. * uRatio * uEchelle, 16. * uRatio);
    gl_PointSize = net + coc;
    vFlou = coc / (net + coc);
    float energie = mix(1., pow(net / (net + coc), 1.1) * 1.8, smoothstep(0., .35, vFlou));
    float scint = .65 + .35 * sin(uTemps * (1. + aGraine.y * 3.) + aGraine.z * 40.);
    vLum = scint * lum * energie * smoothstep(.05, 1.2, prof) * (1. + smoothstep(1.2, 0., dist) * .8) * (.35 + .65 * uIntro);
    vTeinte = aGraine.y;
  }`;

const FRAGMENT = /* glsl */`
  varying float vLum; varying float vTeinte; varying float vFlou;
  void main() {
    float d = length(gl_PointCoord - .5);
    float net = smoothstep(.5, 0., d); net *= net;
    float disque = smoothstep(.5, .4, d) * (.45 + .55 * smoothstep(.28, .46, d));
    float a = mix(net, disque * .55, smoothstep(.15, .6, vFlou));
    if (a < .003) discard;
    vec3 col = mix(vec3(.08, .27, 1.), vec3(.184, .502, 1.), smoothstep(.2, .7, vTeinte));
    col = mix(col, vec3(.82, .9, 1.), pow(vTeinte, 9.) * 1.2);
    gl_FragColor = vec4(col * vLum, a * .72);
  }`;

export function creerNuage({ tex, N, lignes, ratio }) {
  const graines = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) graines.set([Math.random(), Math.random(), Math.random(), 0.6 + Math.random() * 0.8], i * 4);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  geo.setAttribute('aGraine', new THREE.BufferAttribute(graines, 4));
  const u = {
    uFormes: { value: tex }, uLignes: { value: lignes }, uFa: { value: 0 }, uFb: { value: 0 }, uF: { value: 0 },
    uTemps: { value: 0 }, uRatio: { value: ratio }, uEchelle: { value: 1 }, uIntro: { value: 0 },
    uOuverture: { value: 0.5 }, uFoyer: { value: 10 }, uCalme: { value: 1 }, uSouris: { value: new THREE.Vector3(99, 99, 99) },
  };
  const nuage = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: u, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  nuage.frustumCulled = false;
  return { nuage, u, geo };
}
