// La post-production : halo lumineux, puis une « optique de cinéma » maison —
// galbe de l'objectif, aberration chromatique, reflet anamorphique, flou de bougé par reprojection,
// rayons de lumière, vignette, grain, fondu au noir et éclair.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js';

const SOMMET = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;

const OBJECTIF = /* glsl */`
  uniform sampler2D tDiffuse;
  uniform float uTemps, uAberr, uFlare, uBouge, uRayons, uNoir, uFlash, uFoyer, uVignette, uLisse, uFin;
  uniform vec2 uRes, uLumiere;
  uniform mat4 uInvVP, uPrevVP; uniform vec3 uCamPos;
  uniform sampler2D tElle, tReflets, tTrainee; uniform mat3 uRai; uniform float uMer, uHorizon; uniform vec2 uAube;
  varying vec2 vUv;
  // toujours lue à son niveau exact : une lecture ordinaire, à l'intérieur d'une condition, obligerait la carte graphique à calculer tous les effets, même éteints
  vec4 lire(vec2 v) { return textureLod(tDiffuse, v, 0.); }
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
    vec3 m = lire(uv).rgb;
    float no = dot(lire(uv + vec2(-1., 1.) * px).rgb, L), ne = dot(lire(uv + px).rgb, L);
    float so = dot(lire(uv - px).rgb, L), se = dot(lire(uv + vec2(1., -1.) * px).rgb, L), lm = dot(m, L);
    float bas = min(lm, min(min(no, ne), min(so, se))), haut = max(lm, max(max(no, ne), max(so, se)));
    if (haut - bas < .04) return m;
    vec2 dir = vec2(-((no + ne) - (so + se)), (no + so) - (ne + se));
    float red = max((no + ne + so + se) * .03125, .0078125);
    dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + red), -8., 8.) * px;
    vec3 a = .5 * (lire(uv + dir * -.1667).rgb + lire(uv + dir * .1667).rgb);
    vec3 b = a * .5 + .25 * (lire(uv - dir * .5).rgb + lire(uv + dir * .5).rgb);
    float lb = dot(b, L); return lb < bas || lb > haut ? a : b;
  }

  // les reflets dans l'eau et sur la pierre mouillée arrivent tout faits (REFLETS) ; ici on les pose, et l'aube court le long de l'horizon
  vec3 baigner(vec2 uv, vec3 ici) {
    vec3 d = uRai * vec3(uv, 1.); float sous = uHorizon - asin(clamp(d.y / length(d), -1., 1.)); if (sous < -.012) return ici; // en plein ciel, rien à poser
    float raie = exp(-abs(sous) * 420.) * exp(-pow((uv.x - uAube.x) * 2.3, 2.)) * uAube.y, libre = 1. - textureLod(tElle, uv, 0.).r; // Rhonda se tient devant : sa silhouette (js/hotesse.js) arrête la lumière
    return ici + (textureLod(tReflets, uv, 0.).rgb + vec3(.16, .46, 1.) * raie * exp(-max(sous, 0.) * 60.)) * libre;
  }

  void main() {
    vec2 c = vUv - .5; float d = dot(c, c);
    vec2 uv = vUv + c * (d - .5) * .06; // le galbe se replie vers l'intérieur : rien ne manque au bord du cadre
    uv = 1. - abs(1. - abs(uv)); // au ras du cadre, l'image se prolonge en miroir au lieu de s'étirer en traits
    vec3 col;
    if (uBouge > .001) {
      vec2 v = vitesse(uv) * uBouge;
      float l = length(v); if (l > .07) v *= .07 / l;
      float bruit = h(vUv * uRes + uTemps) - .5;
      col = vec3(0.);
      for (int i = 0; i < 8; i++) col += lire(uv - v * ((float(i) + bruit) / 7. - .5)).rgb;
      col /= 8.;
    } else if (uFin > .5) { // l'image accumulée : très lisse, on lui rend son mordant
      vec2 px = 1. / uRes; col = lire(uv).rgb;
      vec3 a = lire(uv + vec2(px.x, 0.)).rgb, b = lire(uv - vec2(px.x, 0.)).rgb, e = lire(uv + vec2(0., px.y)).rgb, f = lire(uv - vec2(0., px.y)).rgb;
      col = clamp(col + (col - (a + b + e + f) * .25) * .85, min(col, min(min(a, b), min(e, f))), max(col, max(max(a, b), max(e, f))));
    } else if (uLisse > .5) {
      col = lisser(uv);
    } else {
      vec2 o = c * (d * 2.2 + .15) * uAberr;
      col = vec3(lire(uv + o).r, lire(uv).g, lire(uv - o).b);
    }
    if (uMer > .5) col = baigner(uv, col);
    // reflet anamorphique : les points très lumineux s'étirent à l'horizontale ; la traînée arrive toute faite (Trainee)
    if (uFlare > .001) col += textureLod(tTrainee, uv, 0.).rgb * vec3(.35, .6, 1.) * uFlare * .4;
    // rayons de lumière depuis la source de la salle
    if (uRayons > .001) {
      vec2 pas = (uLumiere - uv) / 14.; vec2 s = uv; float f = 1.; vec3 r = vec3(0.);
      for (int i = 0; i < 14; i++) { s += pas; r += max(lire(s).rgb - .32, 0.) * f; f *= .9; }
      col += r * vec3(.4, .62, 1.) * uRayons * .16;
    }
    col *= mix(1., smoothstep(1.05, .18, d * 2.4), uVignette);
    // une lumière trop forte garde sa teinte et pâlit vers un blanc de glace ; coupée couleur par couleur, elle virait au vert d'eau
    float fort = max(col.r, max(col.g, col.b)); if (fort > 1.) col = mix(col / fort, vec3(.84, .93, 1.), 1. - exp((1. - fort) * 1.1));
    col += (h(vUv * uRes + fract(uTemps) * 91.7) - .5) * .022;
    col = mix(col, vec3(.75, .86, 1.), uFlash);
    col *= 1. - uNoir;
    gl_FragColor = vec4(col, 1.);
  }`;

// L'accumulation : la scène se dessine en petit, décalée à chaque image d'une fraction de pixel, et la grande image se
// reconstruit au fil du temps. En une demi-seconde, contours et gravures ont la finesse d'une photo, sur une puce ordinaire.
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const PLANS = 4, NOMS = Array.from({ length: PLANS }, (_, i) => `e${i}`); // les écrans suivis un par un : ceux qui passent devant
const TREMBLE = Array.from({ length: 16 }, (_, i) => [halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5]);
class Accumulation extends Pass {
  constructor() {
    super(); this.needsSwap = false; this.actif = false; this.neuf = true; this.n = 0; this.VP = new THREE.Matrix4(); this.VPloin = new THREE.Matrix4(); this.VPelle = new THREE.Matrix4(); this.fixe = new THREE.Matrix4(); this.inv = new THREE.Matrix4(); this.cibles = null; this.taille = new THREE.Vector2();
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: { tIci: { value: null }, tAvant: { value: null }, uPetit: { value: new THREE.Vector2() }, uGrand: { value: new THREE.Vector2() }, uJit: { value: new THREE.Vector2() }, uAvant: { value: new THREE.Matrix3() }, uAvantLoin: { value: new THREE.Matrix3() }, uAvantElle: { value: new THREE.Matrix3() }, uElle: { value: new THREE.Vector4() }, uPlan: { value: Array.from({ length: PLANS }, () => new THREE.Matrix3()) }, uVers: { value: Array.from({ length: PLANS }, () => new THREE.Matrix3()) }, uRond: { value: new THREE.Vector3(0.5, 0.5, 9) }, uNeuf: { value: 1 } },
      vertexShader: `uniform mat3 uVers[${PLANS}]; uniform mat3 uAvant, uAvantLoin; varying vec2 v; varying vec3 h1, h2, ${NOMS.join(', ')}; void main(){ v = uv; vec3 h = vec3(uv * 2. - 1., 1.); h1 = uAvant * h; h2 = uAvantLoin * h; ${NOMS.map((n, i) => `${n} = uVers[${i}] * h;`).join(' ')} gl_Position = vec4(position.xy, 0., 1.); }`,
      fragmentShader: `uniform sampler2D tIci, tAvant; uniform vec2 uPetit, uGrand, uJit; uniform mat3 uAvantElle, uPlan[${PLANS}]; uniform vec3 uRond; uniform vec4 uElle; uniform float uNeuf; varying vec2 v; varying vec3 h1, h2, ${NOMS.join(', ')};
        void main() {
          vec2 p = v * uPetit - uJit, pix = floor(p) + .5, x = vec2(1. / uPetit.x, 0.), y = vec2(0., 1. / uPetit.y), w = pix / uPetit, d = (p - pix) * uGrand / uPetit;
          vec3 c = texture2D(tIci, w).rgb, a = texture2D(tIci, w + x).rgb, b = texture2D(tIci, w - x).rgb, e = texture2D(tIci, w + y).rgb, f = texture2D(tIci, w - y).rgb, doux = texture2D(tIci, p / uPetit).rgb;
          vec3 bas = min(c, min(min(a, b), min(e, f))) - .008, haut = max(c, max(max(a, b), max(e, f))) + .008;
          // où était ce point à l'image d'avant ? Sur l'objet, il a suivi l'objet ; ailleurs, le lieu. On essaie les deux et on garde celui qui ressemble au présent
          vec3 h = vec3(v * 2. - 1., 1.); vec2 q1 = h1.xy / h1.z * .5 + .5, q2 = h2.xy / h2.z * .5 + .5;
          vec3 p1 = texture2D(tAvant, q1).rgb, p2 = texture2D(tAvant, q2).rgb, g1 = clamp(p1, bas, haut), g2 = clamp(p2, bas, haut);
          float dedans = length((v - uRond.xy) * vec2(uGrand.x / uGrand.y, 1.)) < uRond.z ? .012 : -.012; bool objet = distance(p1, g1) - distance(p2, g2) < dedans;
          vec2 q = objet ? q1 : q2; vec3 passe = objet ? p1 : p2, garde = objet ? g1 : g2; // le passé ne reste que s'il ressemble au présent : pas de traînée
          // un écran du rail tourne et se balance autrement que le reste : à l'intérieur de son cadre, on essaie son mouvement à lui, et son texte reste net même quand il bouge
          ${NOMS.map((n, i) => `if (max(abs(${n}.x), abs(${n}.y)) < ${n}.z) { vec3 k = uPlan[${i}] * h; vec2 qk = k.xy / k.z * .5 + .5; vec3 pk = textureLod(tAvant, qk, 0.).rgb, gk = clamp(pk, bas, haut); if (distance(pk, gk) < distance(passe, garde) + .010) { q = qk; passe = pk; garde = gk; } }`).join('\n          ')}
          // Rhonda flotte et se tourne à son rythme : là où elle se tient (uElle : centre, demi-tailles), on essaie aussi son mouvement à elle
          if (abs(v.x - uElle.x) < uElle.z && abs(v.y - uElle.y) < uElle.w) {
            vec3 h3 = uAvantElle * h, p3 = textureLod(tAvant, h3.xy / h3.z * .5 + .5, 0.).rgb, g3 = clamp(p3, bas, haut);
            if (distance(p3, g3) < distance(passe, garde) + .006) { q = h3.xy / h3.z * .5 + .5; passe = p3; garde = g3; }
          }
          doux = doux * .5 + (a + b + e + f) * .125; // ce qui bouge s'adoucit au lieu de se créneler
          float change = smoothstep(.02, .14, length(passe - garde)), part = .20 * exp(-dot(d, d) * 1.6); // l'échantillon compte d'autant plus qu'il tombe près du pixel
          vec3 ici = mix(c, doux, change); part = max(part, .42 * change);
          if (uNeuf > .5 || q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) { ici = doux; part = 1.; }
          gl_FragColor = vec4(mix(garde, ici, part), 1.);
        }`, depthTest: false, depthWrite: false, toneMapped: false,
    }));
  }
  // avant le rendu : où regardait la caméra à l'image d'avant, et le décalage d'une fraction de pixel
  // repere : l'objet qui bouge ; on suit son mouvement en même temps que celui de la caméra. rond : la place qu'il occupe à l'écran (centre, rayon) ; loin : le repère du lieu
  reculer(camera, foyer, repere, VP, cible) {
    const P = camera.projectionMatrix.elements, z = (P[14] - P[10] * foyer) / foyer, inv = this.inv.copy(repere).invert(), point = (x, y) => new THREE.Vector3(x, y, z).unproject(camera).applyMatrix4(inv), o = point(0, 0), x = point(1, 0).sub(o), y = point(0, 1).sub(o);
    const col = (p, w) => new THREE.Vector4(p.x, p.y, p.z, w).applyMatrix4(VP), a = col(x, 0), b = col(y, 0), c = col(o, 1);
    cible.set(a.x, b.x, c.x, a.y, b.y, c.y, a.w, b.w, c.w); VP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(repere);
  }
  // un écran plan : ses points (de -1 à 1 en largeur et en hauteur) vers l'image, maintenant et à l'image d'avant
  suivre(camera, ecran, vers, avant) {
    if (!ecran) return vers.set(0, 0, 0, 0, 0, 0, 0, 0, -1); // aucun point de l'image n'est dedans
    const M = this.inv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(ecran.image.matrixWorld).elements, { width: l, height: h } = ecran.image.geometry.parameters, a = l / 2, b = h / 2;
    const ici = ecran.ici ??= new THREE.Matrix3(), passe = ecran.passe ??= new THREE.Matrix3(); if (ecran.quand === this.n - 1) passe.copy(ici);
    ici.set(M[0] * a, M[4] * b, M[12], M[1] * a, M[5] * b, M[13], M[3] * a, M[7] * b, M[15]); if (ecran.quand !== this.n - 1) passe.copy(ici); ecran.quand = this.n;
    vers.copy(ici).invert(); avant.multiplyMatrices(passe, vers);
  }
  viser(camera, foyer, petit, repere, rond, loin, elle, ecrans) {
    const { uVers, uPlan } = this.quad.material.uniforms; for (let i = 0; i < PLANS; i++) this.suivre(camera, ecrans?.[i], uVers.value[i], uPlan.value[i]);
    const P = camera.projectionMatrix.elements, U = this.quad.material.uniforms; this.reculer(camera, foyer, repere, this.VP, U.uAvant.value); this.reculer(camera, 160, loin ?? this.fixe, this.VPloin, U.uAvantLoin.value); if (rond) U.uRond.value.copy(rond); else U.uRond.value.set(0.5, 0.5, 9);
    if (elle) { this.reculer(camera, elle.profondeur, elle.repere, this.VPelle, U.uAvantElle.value); U.uElle.value.copy(elle.cadre); } else U.uElle.value.set(0, 0, 0, 0);
    const [jx, jy] = TREMBLE[this.n++ % TREMBLE.length]; U.uJit.value.set(jx, jy); this.jx = (2 * jx) / petit.width; this.jy = (2 * jy) / petit.height; P[8] += this.jx; P[9] += this.jy;
  }
  relacher(camera) { const P = camera.projectionMatrix.elements; P[8] -= this.jx; P[9] -= this.jy; }
  render(rendu, ecrit, lu) {
    if (!this.actif) { this.neuf = true; return; }
    const { x: l, y: h } = rendu.getDrawingBufferSize(this.taille), U = this.quad.material.uniforms;
    this.cibles ??= [0, 1].map(() => new THREE.WebGLRenderTarget(l, h, { type: 'UNSIGNED_INT_2_10_10_10_REV', internalFormat: 'RGB10_A2', depthBuffer: false })); // dix bits par couleur : assez fin pour un dégradé de nuit, deux fois plus léger
    if (this.cibles[0].width !== l || this.cibles[0].height !== h) { this.cibles.forEach((c) => c.setSize(l, h)); this.neuf = true; }
    const [avant, ici] = this.cibles;
    U.tIci.value = lu.texture; U.tAvant.value = avant.texture; U.uPetit.value.set(lu.width, lu.height); U.uGrand.value.set(l, h); U.uNeuf.value = Number(this.neuf); this.neuf = false;
    rendu.setRenderTarget(ici); this.quad.render(rendu); this.cibles.reverse(); this.texture = ici.texture;
  }
}

// Les reflets : au-dessous de l'horizon on ne voit plus l'objet qui se lève, mais son image renversée dans l'eau, puis sur la pierre mouillée du quai.
// Flous par nature, ils se calculent en demi-définition : quatre fois moins de points, et l'œil n'en sait rien.
const REFLETS = /* glsl */`
  uniform sampler2D tDiffuse, tFond; uniform mat4 uVP; uniform mat3 uRai, uBascule; uniform float uTemps, uHorizon, uQuai; uniform vec2 uDemi, uAube; uniform vec4 uPied;
  varying vec2 vUv;
  float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  vec3 ecran(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(.4166667)) - .055, step(.0031308, c)); }
  float onde(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y) - .5; }
  vec3 devant(vec2 s) { return max(textureLod(tDiffuse, s, 0.).rgb - ecran(textureLod(tFond, s, 0.).rgb), 0.); } // ce qui se tient devant le lieu, sans le lieu
  void main() {
    vec2 uv = vUv; vec3 a = uRai * vec3(uv, 1.), d = a / length(a), total = vec3(0.); float sous = uHorizon - asin(clamp(d.y, -1., 1.)), large = smoothstep(.40, .30, abs(uv.x - uAube.x)), grain = h(floor(uv * uDemi)) - .5, pierre = dot(texture2D(tDiffuse, uv).rgb, vec3(.3, .4, .3)); // la pierre mouillée ne brille que là où elle est mouillée
    if (sous > -.002 && large > .002) { sous = max(sous, 0.);
      vec2 cap = normalize(d.xz); float D = 1. / (sous + .006), az = atan(cap.x, -cap.y), quai = smoothstep(uHorizon - uQuai - .001, uHorizon - uQuai + .001, sous);
      vec2 p = vec2(az * D * .55, D * 1.1); float vu = smoothstep(75., 22., D), poids = 0.; vec3 r = vec3(0.); // les vaguelettes, en vraie perspective ; au loin elles se fondent
      for (int i = 0; i < 7; i++) {
        float k = (float(i) - 3. + grain) / 3., v = onde(p + vec2(uTemps * .10 + k * 3.7, uTemps * .55 + k * 1.3)) + .5 * onde(p * 2.3 - vec2(uTemps * .16, k * 2.1 - uTemps * .8));
        float ampleur = mix(sous * (.30 + .85 * vu), .012 + (sous - uHorizon + uQuai) * .22, quai), e = uHorizon + sous + (k * .55 + v * mix(1.5 * vu, .10, quai)) * ampleur, w = exp(-k * k * 1.3);
        vec3 m = vec3(cap.x * cos(e), sin(e), cap.y * cos(e)) * uBascule; vec4 q = uVP * vec4(m, 0.); vec2 s = q.xy / q.w * .5 + .5; s.x += v * mix(.0060 * vu, .0008, quai);
        r += devant(s) * w * step(e, 1.2) * step(uHorizon, e); poids += w;
      }
      total += r / poids * large * mix(vec3(.62, .82, 1.) * (.86 - 3.2 * sous), vec3(.52, .74, 1.) * (.34 + 2.4 * pierre) * smoothstep(.40, .10, sous), quai) * (1. - .75 * exp(-abs(sous - uHorizon + uQuai) * 900.));
    }
    // Rhonda se tient sur la pierre : son reflet part de l'endroit où elle la touche (uPied : x, y, demi-largeur, présence) et se brouille en s'éloignant
    float bas = uPied.y - uv.y, cote = abs(uv.x - uPied.x), loin = bas / .24;
    if (uPied.w > .001 && bas > 0. && loin < 1. && cote < uPied.z * 1.5) {
      vec3 r = vec3(0.); float poids = 0.;
      for (int i = 0; i < 6; i++) { float k = (float(i) - 2.5 + grain) / 3., w = exp(-k * k * 1.4); r += devant(vec2(uv.x + k * .004 * loin, uPied.y + bas * 1.04 + k * (.003 + .055 * loin))) * w; poids += w; }
      total += r / poids * vec3(.50, .74, 1.) * (.26 + 1.9 * pierre) * smoothstep(0., .022, bas) * (1. - loin) * smoothstep(uPied.z * 1.5, uPied.z * .8, cote) * uPied.w;
    }
    gl_FragColor = vec4(total, 1.);
  }`;
class Reflets extends Pass {
  constructor(u, net) {
    super(); this.needsSwap = false; this.net = net; this.u = u; this.taille = new THREE.Vector2(); this.cible = null;
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: null }, tFond: u.tFond, uVP: u.uVP, uRai: u.uRai, uBascule: u.uBascule, uTemps: u.uTemps, uHorizon: u.uHorizon, uQuai: u.uQuai, uAube: u.uAube, uPied: u.uPied, uDemi: { value: new THREE.Vector2() } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: REFLETS, depthTest: false, depthWrite: false, toneMapped: false,
    }));
  }
  render(rendu) {
    if (this.u.uMer.value < 0.5 || !this.net.texture) return;
    const t = rendu.getDrawingBufferSize(this.taille), l = Math.ceil(t.x / 2), h = Math.ceil(t.y / 2), U = this.quad.material.uniforms;
    this.cible ??= new THREE.WebGLRenderTarget(l, h, { type: 'UNSIGNED_INT_2_10_10_10_REV', internalFormat: 'RGB10_A2', depthBuffer: false }); if (this.cible.width !== l || this.cible.height !== h) this.cible.setSize(l, h);
    U.tDiffuse.value = this.net.texture; U.uDemi.value.set(l, h); rendu.setRenderTarget(this.cible); this.quad.render(rendu); this.u.tReflets.value = this.cible.texture;
  }
}
// La traînée de l'objectif de cinéma : la lumière qui dépasse .6 est recueillie sur une image étroite (160 colonnes), puis étirée là, à l'horizontale.
// Parfaitement continue, et bien plus légère que douze lectures éparpillées en chaque point de l'écran. Rien n'est lu hors du cadre : un écran qui sort de l'image n'y laisse pas de barre.
const COLONNES = 160;
class Trainee extends Pass {
  constructor(u, net) {
    super(); this.needsSwap = false; this.net = net; this.u = u; this.taille = new THREE.Vector2(); this.cibles = null;
    const passe = (fragmentShader) => new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv; void main() { vec3 s = vec3(0.); ${fragmentShader} gl_FragColor = vec4(s, 1.); }`, depthTest: false, depthWrite: false, toneMapped: false }));
    let recueil = '', etire = ''; const w = (j) => Math.max(0, 1 - j / COLONNES / 0.126), lire = (e, p) => `s += (textureLod(tDiffuse, vUv + vec2(${e}, 0.), 0.).rgb * step(vUv.x + ${e}, 1.) + textureLod(tDiffuse, vUv - vec2(${e}, 0.), 0.).rgb * step(${e}, vUv.x)) * ${p}; `;
    for (let i = 0; i < 8; i++) recueil += `s += max(textureLod(tDiffuse, vUv + vec2(${((i - 3.5) / 8 / COLONNES).toFixed(7)}, 0.), 0.).rgb - .6, 0.) * .0372; `;
    for (let j = 1; j <= 20; j += 2) { const p = w(j) + w(j + 1); etire += lire(((j + w(j + 1) / p) / COLONNES).toFixed(7), p.toFixed(6)); } // chaque lecture en vaut deux : la carte graphique fait la moyenne
    this.recueil = passe(recueil); this.etire = passe(`s = textureLod(tDiffuse, vUv, 0.).rgb; ${etire}`);
  }
  render(rendu, ecrit, lu) {
    if (this.u.uFlare.value < 0.001) return;
    const h = Math.ceil(rendu.getDrawingBufferSize(this.taille).y / 2); this.cibles ??= [0, 1].map(() => new THREE.WebGLRenderTarget(COLONNES, h, { type: THREE.HalfFloatType, depthBuffer: false })); if (this.cibles[0].height !== h) this.cibles.forEach((c) => c.setSize(COLONNES, h));
    this.recueil.material.uniforms.tDiffuse.value = (this.net.actif ? this.net : lu).texture; rendu.setRenderTarget(this.cibles[0]); this.recueil.render(rendu);
    this.etire.material.uniforms.tDiffuse.value = this.cibles[0].texture; rendu.setRenderTarget(this.cibles[1]); this.etire.render(rendu); this.u.tTrainee.value = this.cibles[1].texture;
  }
}
// la direction regardée en chaque point de l'écran, dans le repère du lieu : direction = matrice × (x, y, 1)
export function rayons(camera, bascule, cible) {
  const P = camera.projectionMatrix.elements, M = camera.matrixWorld.elements, x = 2 / P[0], y = 2 / P[5], x0 = (P[8] - 1) / P[0], y0 = (P[9] - 1) / P[5], c = (i) => [M[i] * x, M[4 + i] * y, M[i] * x0 + M[4 + i] * y0 - M[8 + i]];
  return cible.set(...c(0), ...c(1), ...c(2)).premultiply(bascule);
}

// Le flou d'origine du halo est coupé net : autour d'un point très lumineux, on devinait un carré. Celui-ci s'éteint vraiment, en rond.
// À la verticale, une lecture sur deux suffit : la carte graphique fait elle-même la moyenne de deux voisins.
function arrondir(passe) {
  passe.separableBlurMaterials.forEach((m, i) => {
    const R = [5, 8, 11, 14, 17][i], s = R / 2.9, g = (x) => Math.exp(-0.5 * x * x / (s * s)) - Math.exp(-0.5 * (R + 1) ** 2 / (s * s)), w = Array.from({ length: R + 2 }, (_, x) => (x > R ? 0 : g(x))), total = w[0] + 2 * w.slice(1).reduce((a, b) => a + b, 0);
    const lire = (e, p) => `c += (textureLod(colorTexture, vUv + pas * ${e.toFixed(5)}, 0.).rgb + textureLod(colorTexture, vUv - pas * ${e.toFixed(5)}, 0.).rgb) * ${(p / total).toFixed(7)};`;
    let large = '', haut = ''; for (let x = 1; x <= R; x++) large += lire(x, w[x]); for (let x = 1; x <= R; x += 2) { const p = w[x] + w[x + 1]; haut += lire(x + w[x + 1] / p, p); }
    m.fragmentShader = `varying vec2 vUv; uniform sampler2D colorTexture; uniform vec2 invSize, direction;
      void main() { vec2 pas = direction * invSize; vec3 c = textureLod(colorTexture, vUv, 0.).rgb * ${(w[0] / total).toFixed(7)}; if (direction.x > .5) { ${large} } else { ${haut} } gl_FragColor = vec4(c, 1.); }`;
    m.needsUpdate = true;
  });
}

export function creerPost(rendu, scene, camera) {
  const compo = new EffectComposer(rendu);
  compo.addPass(new RenderPass(scene, camera));
  const lueur = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.6, 0.45, 0.18);
  // le halo vire au bleu profond en s'étalant : une lumière pâle et diluée deviendrait grise
  [[0.86, 0.94, 1], [0.5, 0.76, 1], [0.34, 0.64, 1], [0.24, 0.55, 1], [0.18, 0.48, 1]].forEach((c, i) => lueur.bloomTintColors[i].set(...c)); arrondir(lueur);
  compo.addPass(lueur);
  // le même halo en petit, quand un objet plein occupe l'image : flou par nature, il coûte cinq fois moins sans que l'œil le voie
  const douce = new UnrealBloomPass(new THREE.Vector2(innerWidth / 3, innerHeight / 3), 0.6, 0.45, 0.18), tailleDouce = douce.setSize.bind(douce);
  douce.setSize = (l, h) => tailleDouce(Math.round(l / 2.8), Math.round(h / 2.8)); douce.enabled = false;
  douce.bloomTintColors.forEach((c, i) => c.copy(lueur.bloomTintColors[i])); arrondir(douce);
  compo.addPass(douce);
  const halo = (seuil, force, allege) => { for (const x of [lueur, douce]) { x.threshold = seuil; x.strength = force; } lueur.enabled = !allege; douce.enabled = Boolean(allege); };
  // la passe de sortie choisit ses réglages à sa première image, et se refabrique alors sous les yeux du visiteur : on les pose d'avance
  const sortie = new OutputPass(); Object.assign(sortie, { _outputColorSpace: rendu.outputColorSpace, _toneMapping: rendu.toneMapping }); if (THREE.ColorManagement.getTransfer(rendu.outputColorSpace) === THREE.SRGBTransfer) sortie.material.defines.SRGB_TRANSFER = '';
  compo.addPass(sortie);
  const objectif = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null }, uTemps: { value: 0 }, uAberr: { value: 0.012 }, uFlare: { value: 0.5 }, uBouge: { value: 0 },
      uRayons: { value: 0 }, uNoir: { value: 0 }, uFlash: { value: 0 }, uFoyer: { value: 10 }, uVignette: { value: 1 }, uLisse: { value: 0 }, uFin: { value: 0 },
      uRes: { value: new THREE.Vector2(innerWidth, innerHeight) }, uLumiere: { value: new THREE.Vector2(0.5, 0.5) },
      uInvVP: { value: new THREE.Matrix4() }, uPrevVP: { value: new THREE.Matrix4() }, uCamPos: { value: new THREE.Vector3() },
      tFond: { value: null }, tElle: { value: null }, tReflets: { value: null }, tTrainee: { value: null }, uRai: { value: new THREE.Matrix3() }, uBascule: { value: new THREE.Matrix3() }, uVP: { value: new THREE.Matrix4() }, uMer: { value: 0 }, uHorizon: { value: 0 }, uQuai: { value: 0 }, uAube: { value: new THREE.Vector2(0.5, 0) }, uPied: { value: new THREE.Vector4(0, 0, 0.1, 0) },
    },
    vertexShader: SOMMET, fragmentShader: OBJECTIF,
  });
  const net = new Accumulation(), reflets = new Reflets(objectif.uniforms, net), trainee = new Trainee(objectif.uniforms, net); for (const p of [net, reflets, trainee, objectif]) compo.addPass(p);
  // l'objectif regarde l'image accumulée quand il y en a une
  const voir = objectif.render.bind(objectif); objectif.render = (r, ecrit, lu, ...reste) => voir(r, ecrit, net.actif ? net : lu, ...reste);
  const fixe = new THREE.Matrix4(), dessiner = (foyer, actif, { repere = fixe, rond = null, loin = null, elle = null, ecrans = null, avant = null } = {}) => { net.actif = actif; objectif.uniforms.uFin.value = Number(actif); if (actif) net.viser(camera, foyer, compo.renderTarget1, repere, rond, loin, elle, ecrans); avant?.(); compo.render(); if (actif) net.relacher(camera); };
  // Un effet se fabrique dans la carte graphique, et cela occupe le processeur : jusqu'à une seconde et demie pour le plus lourd à la première visite.
  // Tous demandés d'un coup, ils se gênent, et la première image attend le dernier. On les fabrique donc par vagues, dans l'ordre où le film les montre.
  // objets : pris dans la scène ; optique : des matières de cette chaîne. La promesse se résout quand la vague est prête, ou passé le délai ; « pas » : on ne demande pas sans cesse, chaque question interrompt un instant la carte
  // ensemble : combien d'effets à la fois. Pendant que le film joue, deux au plus : Chrome fabrique lui aussi de quoi dessiner le texte, et derrière toute une vague il attendait une demi-seconde
  const OPTIQUE = {
    image: [lueur.materialHighPassFilter, ...lueur.separableBlurMaterials, lueur.compositeMaterial, lueur.blendMaterial, sortie.material, trainee.recueil.material, trainee.etire.material, objectif.material],
    instrument: [net.quad.material, reflets.quad.material],
  };
  async function vague(objets, optique = [], { pas = 100, delai = 8000, ensemble = Infinity, avec = null } = {}) {
    const cible = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), plan = new THREE.PlaneGeometry(2, 2), fin = performance.now() + delai;
    const unParUn = (o) => { const l = []; o.traverse((x) => { if (x.material) l.push(x); }); return l; };
    const pieces = [...(ensemble < 9 ? objets.flatMap(unParUn) : objets).map((o) => [o, scene, cible]), ...optique.map((m) => [new THREE.Mesh(plan, m), null, m === objectif.material ? null : cible])]; // la dernière passe dessine droit sur l'écran, tout le reste sur un support à part
    const poids = ([o]) => o.material?.fragmentShader?.length ?? 0; pieces.sort((a, b) => poids(b) - poids(a)); // les plus longues à fabriquer d'abord
    let pris = 0; if (avec) { pris = 1; avec.then(() => { pris = 0; }); } // avec : une autre fabrication, déjà lancée, qui compte dans « ensemble »
    for (let attente = []; (pieces.length || attente.length) && performance.now() < fin;) {
      const avant = new Set(rendu.info.programs), support = rendu.getRenderTarget(); let neufs = [];
      while (pieces.length && attente.length + neufs.length + pris < ensemble) { const [o, monde, sur] = pieces.shift(); rendu.setRenderTarget(sur); rendu.compile(o, camera, monde); neufs = rendu.info.programs.filter((p) => !avant.has(p)); }
      rendu.setRenderTarget(support); attente.push(...neufs);
      if (attente.length) { await new Promise((ok) => setTimeout(ok, pas)); attente = attente.filter((p) => !p.isReady()); }
    }
    cible.dispose(); plan.dispose();
  }
  // résolu quand la carte graphique a exécuté tout ce qu'on lui a demandé jusqu'ici, ou passé le délai
  const rattraper = (delai = 1500) => new Promise((ok) => {
    const gl = rendu.getContext(), limite = performance.now() + delai, trace = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
    const voir = () => { if (trace && performance.now() < limite && gl.clientWaitSync(trace, 0, 0) === gl.TIMEOUT_EXPIRED) setTimeout(voir, 12); else { gl.deleteSync(trace); ok(); } }; setTimeout(voir, 12);
  });
  // La répétition : une matière prête n'est pas encore une matière dessinée. Au tout premier dessin, le pilote de la carte graphique finit son propre travail, et l'image s'arrête une demi-seconde.
  // On le joue donc d'avance, hors de vue, sur un support de quatre points de côté ; c'est à l'appelant de choisir un moment où rien ne bouge
  function repeter(objet, optique = []) {
    const cible = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), monde = new THREE.Scene(), plan = new THREE.PlaneGeometry(2, 2), parent = objet.parent, support = rendu.getRenderTarget(), etats = [];
    objet.traverse((o) => { etats.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; });
    monde.add(objet); optique.forEach((m) => { const q = new THREE.Mesh(plan, m); q.frustumCulled = false; monde.add(q); });
    rendu.setRenderTarget(cible); rendu.render(monde, camera); rendu.setRenderTarget(support);
    etats.forEach(([o, vu, tri]) => { o.visible = vu; o.frustumCulled = tri; }); monde.remove(objet); parent?.add(objet);
    return rattraper(3000).then(() => { cible.dispose(); plan.dispose(); });
  }
  return { compo, lueur, halo, net, dessiner, u: objectif.uniforms, vague, repeter, rattraper, OPTIQUE };
}

// une matière à deux faces demande deux programmes, et three.js n'attend que le second : ici, on les attend tous.
// Chaque question interrompt un instant la carte graphique : on ne la pose donc que de temps en temps.
export async function programmesPrets(rendu, delai = 5000) {
  const fin = performance.now() + delai; let reste = [...rendu.info.programs];
  while (reste.length && performance.now() < fin) { await new Promise((ok) => setTimeout(ok, 120)); reste = reste.filter((p) => !p.isReady()); }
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
