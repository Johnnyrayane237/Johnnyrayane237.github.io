// Le nuage de particules : toutes les salles vivent dans une seule texture,
// chaque point lit sa place avec son propre numéro (gl_VertexID), puis s'anime selon son rôle.
import * as THREE from 'three';
import { COLONNES, FLUX } from './formes.js';

const VERTEX = /* glsl */`
  uniform sampler2D uFormes;
  uniform float uLignes, uFa, uFb, uF, uTemps, uRatio, uEchelle, uIntro, uOuverture, uFoyer, uCalme;
  uniform vec3 uSouris;
  uniform float uSphere, uVoile; uniform mat3 uDisque; uniform vec3 uCentre;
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

  // l'ouverture : quand l'Astre se condense, la sphère de poussière lui laisse la place — un disque autour du rail, et un halo
  vec3 orbiter(vec3 p, inout float lum) {
    float h = fract(aGraine.z * 91.7 + aGraine.y * 13.1), g = fract(aGraine.z * 57.3 + aGraine.x * 7.7), v = smoothstep(aGraine.x * .4, aGraine.x * .4 + .6, uVoile);
    vec3 q; float l;
    if (h < .66) {
      float r = h < .10 ? mix(2.32, 2.80, g) : 3.45 + 4.6 * g * g, a = atan(p.z, p.x) + uTemps * .55 / (r * sqrt(r));
      q = uDisque * vec3(cos(a) * r, sin(a) * r, (p.y / 2.05) * (.03 + .035 * max(0., r - 3.4)));
      l = (.34 + .66 * pow(.5 + .5 * sin(r * 8.5), 2.)) * smoothstep(8.4, 4.2, r) * .95;
    } else { q = normalize(p + 1e-4) * (2.4 + 3.2 * g); l = .20; }
    lum *= mix(1., l, v);
    return mix(p, q + uCentre, v) + vec3(0., sin(v * 3.14159) * .35 * (aGraine.y - .5), 0.);
  }

  void main() {
    // les deux formes de la métamorphose, l'une après l'autre ; salle en place, c'est la même : une seule lecture
    float la, lb; vec3 pa, pb; int nb = abs(uFa - uFb) < .5 ? 1 : 2;
    for (int k = 0; k < nb; k++) {
      float forme = k == 0 ? uFa : uFb, l; vec3 q = animer(lire(forme), l);
      if (uVoile > .001 && abs(forme - uSphere) <= .5) q = orbiter(q, l);
      if (k == 0) { pa = q; la = l; } else { pb = q; lb = l; }
    }
    if (nb < 2) { pb = pa; lb = la; }
    float retrait = 0.; // autour de l'objet, un grain sur deux suffit : la place, et le temps de calcul, reviennent à la matière
    if (uVoile > .001) {
      float da = step(abs(uFa - uSphere), .5), db = step(abs(uFb - uSphere), .5);
      retrait = uVoile * max(da * (1. - smoothstep(.12, .5, uF)), db * smoothstep(.5, .88, uF)) * step(.50, fract(aGraine.y * 43.7 + aGraine.x * 17.3));
    }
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
    gl_PointSize = (net + coc) * (1. - retrait); if (retrait > .99) gl_Position = vec4(2., 2., 2., 1.);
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
    col = mix(col, mix(vec3(.82, .9, 1.), vec3(.26, .56, 1.), smoothstep(.1, .5, vFlou)), pow(vTeinte, 9.) * 1.2); // un point blanc hors du plan net devient un disque pâle : il reste bleu, jamais gris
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
    uOuverture: { value: 0.5 }, uFoyer: { value: 10 }, uCalme: { value: 1 }, uSouris: { value: new THREE.Vector3(99, 99, 99) }, uSphere: { value: -9 }, uVoile: { value: 0 }, uDisque: { value: new THREE.Matrix3() }, uCentre: { value: new THREE.Vector3() },
  };
  const nuage = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: u, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  nuage.frustumCulled = false; geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 30); // connue d'avance : la chercher parmi toutes les particules prenait un douzième de seconde
  return { nuage, u, geo };
}
