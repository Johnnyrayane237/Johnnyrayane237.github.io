// L'orfèvrerie de l'Astre. Un studio de joaillerie est peint une seule fois, dans un cube de lumière ;
// l'acier, la laque soleillée, l'émail guilloché et le saphir taillé ne font ensuite que le refléter.
// Plus riche qu'une lumière recalculée à chaque pixel, et trois fois plus léger.
import * as THREE from 'three';
import { commun, vif } from './matieres.js';

const TAU = Math.PI * 2;

// ---------------------------------------------------------------- le studio : grandes boîtes à lumière, rubans fins, contre-jours, éclats
const PEINTURE = /* glsl */`
  uniform int uEclats; varying vec3 vD; // le nombre d'éclats est un réglage : écrit en dur, la carte graphique recopierait seize fois la boucle
  float boite(vec3 R, vec3 c, vec3 ux, vec3 uy, vec2 demi, float flou, out vec2 p2) {
    float q = dot(R, c); p2 = vec2(0.); if (q < .02) return 0.;
    vec3 p = R * (dot(c, c) / q) - c; p2 = vec2(dot(p, ux), dot(p, uy)) / demi; vec2 a = abs(p2 * demi) - demi;
    return smoothstep(flou, -flou, max(a.x, a.y));
  }
  void main() {
    vec3 S = normalize(vD); vec2 q; float b; const vec3 GLACE = vec3(.76, .885, 1.), BLEU = vec3(.055, .27, 1.);
    vec3 c = mix(vec3(.0012, .0040, .0150), vec3(.0050, .0170, .0600), smoothstep(-.35, 1., S.y));
    // le plafond : une grande boîte qui s'éteint d'un bord à l'autre, doublée d'un ruban très fin
    b = boite(S, vec3(-.2, 6., 2.5), vec3(1., 0., 0.), vec3(0., -.385, .923), vec2(3.3, .95), .05, q); c += GLACE * b * mix(1.6, 7.4, smoothstep(-1., 1., q.x * .7 + q.y * .5));
    b = boite(S, vec3(0., 5.0, 4.9), vec3(1., 0., 0.), vec3(0., -.70, .714), vec2(2.7, .13), .03, q); c += GLACE * b * 5. * smoothstep(1.02, .3, abs(q.x));
    // à gauche, un ruban blanc et sa ligne jumelle ; à droite, une grande nappe bleue
    b = boite(S, vec3(-5., .8, 2.7), vec3(.475, 0., .88), vec3(0., 1., 0.), vec2(.34, 2.9), .04, q); c += GLACE * b * 7.2 * smoothstep(-1., .3, q.y);
    b = boite(S, vec3(-4.6, .8, 3.7), vec3(.627, 0., .779), vec3(0., 1., 0.), vec2(.07, 2.5), .025, q); c += GLACE * b * 5.2 * smoothstep(-1., .2, q.y);
    b = boite(S, vec3(5.2, .6, 1.5), vec3(-.277, 0., .961), vec3(0., 1., 0.), vec2(.95, 2.5), .10, q); c += BLEU * b * 4.4 * smoothstep(-1.1, .6, q.y);
    // deux contre-jours : ils dessinent la silhouette, glace à gauche, électrique à droite
    b = boite(S, vec3(-4., 1.1, -3.6), vec3(.669, 0., -.743), vec3(0., 1., 0.), vec2(.95, 3.2), .10, q); c += vec3(.42, .70, 1.) * b * 3.2;
    b = boite(S, vec3(4.2, 1., -3.2), vec3(.606, 0., .795), vec3(0., 1., 0.), vec2(.9, 3.2), .10, q); c += vec3(.10, .42, 1.) * b * 4.2;
    // le sol renvoie un peu de nuit bleue ; l'horizon signe chaque reflet
    c += vec3(.006, .034, .130) * smoothstep(-.05, -1., S.y);
    c += vec3(.26, .56, 1.) * exp(-abs(S.y + .03) * 60.) * .7;
    // des éclats : ce sont eux qui font scintiller les facettes et les dents
    for (int i = 0; i < uEclats; i++) { float k = float(i), a = k * 2.399963 + .4, y = -.55 + 1.45 * fract(k * .6180340 + .17), r = sqrt(max(0., 1. - y * y)); vec3 e = vec3(cos(a) * r, y, sin(a) * r); c += mix(GLACE, vec3(.25, .55, 1.), fract(k * .37)) * smoothstep(.99945, .99985, dot(S, e)) * 15.; }
    gl_FragColor = vec4(c, 1.);
  }`;

// l'éclairage suit le visiteur : trois directions de lampe, pour les surfaces brossées
// quand l'image se reconstruit au fil du temps, les gravures se dessinent d'emblée à la finesse finale : (petit / grand, son logarithme)
export const maille = { uMaille: { value: new THREE.Vector2(1, 0) } };
export const lampes = { uLampes: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] } };
const LAMPES = [[-0.35, 0.62, 0.70], [0.80, 0.10, 0.60], [-0.20, -0.75, 0.62]].map((a) => new THREE.Vector3(...a).normalize());
export function orienterLampes(sx, sz) {
  commun.uStudio.value.set(sx, sz);
  LAMPES.forEach((s, i) => lampes.uLampes.value[i].set(s.x * sz + s.z * sx, s.y, s.z * sz - s.x * sx));
}

const cube = { uStudioCube: { value: null }, uFace: { value: 256 } };
// Sa peinture se prépare d'abord en silence, sur le support même où elle servira : demandée d'un coup, elle arrêtait toute la page près de trois secondes à la première visite
export async function peindreStudio(rendu, cote = 256) {
  if (cube.uStudioCube.value) return;
  const cible = new THREE.WebGLCubeRenderTarget(cote, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  const mat = new THREE.ShaderMaterial({ uniforms: { uEclats: { value: 16 } }, side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: PEINTURE });
  const geo = new THREE.BoxGeometry(4, 4, 4), scene = new THREE.Scene(); scene.add(new THREE.Mesh(geo, mat));
  const oeil = new THREE.CubeCamera(0.1, 10, cible), nue = (faire) => { const avant = rendu.toneMapping; rendu.toneMapping = THREE.NoToneMapping; try { return faire(); } finally { rendu.toneMapping = avant; } }; // une lumière brute, sans développement
  const support = rendu.getRenderTarget(); rendu.setRenderTarget(cible); const pret = nue(() => rendu.compileAsync(scene, oeil.children[0])); rendu.setRenderTarget(support); await pret.catch(() => {});
  nue(() => oeil.update(rendu, scene)); geo.dispose(); mat.dispose(); cube.uStudioCube.value = cible.texture; cube.uFace.value = cote;
}

// ---------------------------------------------------------------- ce que toutes les matières savent faire : refléter, et retenir leurs hautes lumières
const VOIR = /* glsl */`
  uniform samplerCube uStudioCube; uniform vec2 uStudio; uniform sampler2D uLieu; uniform float uLieuForce;
  vec3 versStudio(vec3 R) { return vec3(R.x * uStudio.y - R.z * uStudio.x, R.y, R.x * uStudio.x + R.z * uStudio.y); }
  vec3 miroir(vec3 R) { return textureCube(uStudioCube, versStudio(R)).rgb; }
  vec3 satin(vec3 R, float niveau) { return textureLod(uStudioCube, versStudio(R), niveau).rgb; }
  vec3 lieu(vec3 R, float flou) { return textureLod(uLieu, vec2(atan(R.x, -R.z) * .1591549 + .5, asin(clamp(R.y, -1., 1.)) * .3183099 + .5), 1. + flou * 6.).rgb * uLieuForce; }
  // les hautes lumières sont retenues : la matière garde son relief, rien ne brûle, et le blanc reste un blanc de glace
  vec3 retenir(vec3 c) { float p = max(c.r, max(c.g, c.b)); if (p < .60) return c; float n = 1. - .16 / (p - .20); c *= n / p; return mix(vec3(n) * vec3(.86, .94, 1.), c, 1. / (.16 * (p - n) + 1.)); }`;

const SOMMET = /* glsl */`
  attribute float aMat, aOmbre; varying vec3 vN, vNl, vP, vL; centroid varying float vMat, vOmbre;
  void main() { vL = position; vNl = normal; vMat = aMat; vOmbre = aOmbre; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`;

// 0 laque soleillée · 2 acier glacé · 3 lentille · 4 filet de lumière · 6 doublure · 7 émail guilloché
const METAL = /* glsl */`
  uniform float uTemps, uEclat, uTrace, uDepart, uSens, uForce, uLoin, uPlonge; uniform vec3 uAccent, uCentre, uLampes[3]; uniform vec2 uMaille; uniform int uPiece; uniform mat4 modelMatrix; uniform sampler2D uSigne; uniform float uSigner, uFace;
  varying vec3 vN, vNl, vP, vL; centroid varying float vMat, vOmbre;
  ${VOIR}
  // la lumière s'étire en travers des micro-rayures d'une surface brossée
  float eventail(vec3 T, vec3 N, vec3 V, vec3 L, float fin) { float t = dot(T, normalize(L + V)); return pow(max(0., 1. - t * t), fin) * smoothstep(-.1, .5, dot(N, L)); }
  void main() {
    // Toutes les pentes se mesurent ici, une fois pour toutes : prises à l'intérieur d'une matière, elles obligeraient la carte graphique à calculer les six matières pour chaque pixel
    vec3 N = normalize(vN), V = cameraPosition - vP; float loin = length(V); V /= loin; if (!gl_FrontFacing) N = -N; vec3 R = reflect(-V, N);
    vec3 gx = dFdx(vL), gy = dFdy(vL), rx = dFdx(R), ry = dFdy(R); float flou = .5 * log2(max(dot(rx, rx), dot(ry, ry)) * uFace * uFace * .25 + 1e-6);
    float ray = length(vL.xy), inv = 1. / max(ray, 1e-4); vec2 er = vL.xy * inv, dr = vec2(dot(er, gx.xy), dot(er, gy.xy)), da = vec2(er.x * gx.y - er.y * gx.x, er.x * gy.y - er.y * gy.x) * inv; // ce qui change d'un pixel à l'autre : le long du rayon, puis autour du cercle
    float pr = abs(dr.x) + abs(dr.y), pt = (abs(da.x) + abs(da.y)) * .1591549;
    int id = int(vMat + .03); float part = max(0., fract(vMat + .03) - .03), tour = atan(vL.y, vL.x) * .1591549, nait = 0.;
    if (uTrace < 1.) { // la naissance : un trait de lumière dessine la pièce, la matière se referme derrière lui
      float a = uPiece == 1 ? smoothstep(-.14, .14, vL.z) : uPiece == 2 ? 0. : abs(fract(tour + uDepart) - .5) * 2.;
      float reste = uTrace * 1.03 - a; if (reste < 0.) discard; nait = exp(-reste * (uPiece == 1 ? 30. : 90.)) * smoothstep(1., .90, uTrace);
    }
    float nv = clamp(dot(N, V), 0., 1.), fr = pow(1. - nv, 5.), ombre = vOmbre, so = clamp(pow(nv + ombre, 1. + ombre * 2.) - 1. + ombre, 0., 1.); vec3 c = vec3(0.), lueur = vec3(0.);
    // la gemme éclaire tout ce qui la regarde
    vec3 Lc = uCentre - vP; float dc = length(Lc) + 1e-4, gemme = max(dot(N, Lc / dc) * .92 + .08, 0.) / (.30 + dc * dc) * uForce;

    if (id == 2) { // l'acier : poli sur les arêtes, brossé en cercle sur les plats
      vec3 F0 = vec3(.56, .72, .97), M = satin(R, flou);
      c = (M * .92 + satin(R, 4.6) * .20) * mix(F0, vec3(1.), fr) * so + vec3(.0012, .0046, .0170) * ombre;
      float plat = uPiece == 0 ? smoothstep(.96, .995, abs(vNl.z)) : 0.;
      if (plat > .01) {
        vec3 T = normalize(mat3(modelMatrix) * vec3(-vL.y, vL.x, 0.)); float grain = .82 + .18 * sin(ray * 5200.) * smoothstep(.0012, .0003, pr * uMaille.x);
        vec3 b = eventail(T, N, V, uLampes[0], 150.) * vec3(.46, .78, 1.22) + eventail(T, N, V, uLampes[1], 130.) * vec3(.05, .26, .86) + eventail(T, N, V, uLampes[2], 220.) * vec3(.10, .24, .60) + vec3(.0016, .0056, .0190);
        c = mix(c, (b * grain * ombre + M * .22) * vec3(.80, .90, 1.), plat * .94);
      }
      if (part > .01) { // les graduations : un trait par degré, un grand tous les dix
        float n = part > .5 ? 180. : 120., a = tour * n, l = abs(fract(a) - .5), grand = step(abs(mod(floor(a), 10.)), .5), larg = pt * n * uMaille.x, trait = smoothstep(.10 + larg * 1.4, .10, .5 - l) * smoothstep(.9, .3, larg);
        c = mix(c, vec3(.0, .003, .012), trait * (.45 + .45 * grand)); lueur += uAccent * trait * grand * .75;
      }
      c += vec3(.020, .120, .520) * gemme * .085 * ombre;
    } else if (id == 0) { // la laque : presque noire, et un éclat de cadran « soleillé » qui tourne avec la lumière
      c = vec3(.0004, .0017, .0074) * (1. + ombre);
      if (uPiece == 0) {
        vec3 T = mat3(modelMatrix) * vec3(vL.xy, 0.); T = normalize(T - N * dot(T, N)); float rayures = .80 + .20 * sin(tour * 6.2831853 * 540.) * smoothstep(.006, .0015, pt * uMaille.x * 4.);
        c += (eventail(T, N, V, uLampes[0], 70.) * vec3(.014, .080, .340) + eventail(T, N, V, uLampes[1], 150.) * vec3(.002, .034, .260) + eventail(T, N, V, uLampes[2], 200.) * vec3(.002, .016, .120)) * rayures * ombre;
      }
      float F = .055 + .945 * fr; c += (satin(R, flou) * F + lieu(R, .02) * (F + .05)) * so + vec3(.004, .045, .280) * gemme * .07 * ombre;
      float ligne = (ray - .3118) / .0148; if (uSigner > .5 && ligne > 0. && ligne < 1. && abs(vNl.z) > .9) { // le cadran est signé : les métiers, imprimés en blanc de glace sur la laque
        float s = sign(vNl.z); vec2 k = vec2(-s * .1591549, 1. / .0148) * uMaille.x; c = mix(c, vec3(.50, .66, .92) * (.55 + .45 * smoothstep(.0, .5, nv)), textureGrad(uSigne, vec2(.5 - tour * s, ligne), vec2(da.x, dr.x) * k, vec2(da.y, dr.y) * k).r * .9);
      }
    } else if (id == 7) { // l'émail : un métal guilloché, vu à travers une couche de verre bleu
      vec3 d = normalize(vL); float th = acos(clamp(-d.z, -1., 1.)), ph = atan(vL.y, vL.x) + 1.15 * vL.z / .13; ph = mod(ph + 3.1415927, 6.2831853) - 3.1415927;
      vec2 dz = vec2(gx.z, gy.z), pente = 72. * (da + dz * 8.8462) + 45. * cos(th * 30.) * dz * inv; float onde = ph * 72. + 1.5 * sin(th * 30.), vu = smoothstep(1.7, .5, (abs(pente.x) + abs(pente.y)) * uMaille.x);
      vec3 tp = normalize(vec3(-d.y, d.x, 0.)), tt = cross(tp, d); vec2 pli = vec2(1., .62 * cos(th * 30.)) * cos(onde) * .26 * vu;
      vec3 N2 = normalize(N + mat3(modelMatrix) * (tp * pli.x + tt * pli.y) / length(modelMatrix[0].xyz)), R2 = reflect(-normalize(V + N * .7), N2);
      vec3 verre = exp(-vec3(5.8, 1.78, .46) * .86 / (.26 + .74 * nv));
      c = (satin(R2, mix(3.6, 2.2, vu)) * 1.05 + vec3(.012, .028, .055)) * verre * (.30 + .70 * ombre);
      c += vec3(.001, .018, .120) * uForce * (.12 + .88 * smoothstep(.16, .0, .35 - abs(ph))); // la lumière intérieure traverse les bords
      float F = .045 + .955 * fr; c += (satin(R, flou) * F + lieu(R, .02) * (F + .03)) * so;
    } else if (id == 6) { // la doublure : la gemme y projette ses éclats, qui dansent
      vec3 q = normalize(vL) * 4.6; float e = 0.; q += vec3(0., 0., uTemps * .10);
      for (int i = 0; i < 3; i++) { q += .85 * sin(q.yzx * 1.45 + vec3(uTemps * .32, 1.7, 4.1) + float(i) * 1.9); float f = 1. - abs(sin(q.x + q.y * .6)); e += f * f * f * f * f * f * .62; }
      c = (vec3(.0030, .030, .200) + vec3(.045, .34, 1.) * e * .78 + vec3(.35, .62, 1.) * e * e * .22) * uForce * mix(.55, 1., ombre) + satin(R, flou) * (.05 + .95 * fr) * .7;
    } else if (id == 3) { // la lentille du pôle : un œil de verre, traité contre les reflets
      float r = ray / .0214; c = vec3(.0006, .0026, .0120) + satin(R, flou) * (.05 + .95 * fr) * mix(vec3(.45, .55, 1.), vec3(.30, .85, 1.), nv);
      lueur += uAccent * (smoothstep(.09, .0, abs(r - .52)) * 1.1 + .30 * smoothstep(.5, 0., r)) * uForce;
    } else if (id == 4) { // les filets : la lumière y circule
      float a = fract(tour * uSens - uTemps * .055 + uDepart); lueur += uAccent * (.34 + 2.3 * pow(a, 16.) + .5 * pow(fract(a + .5), 26.)) * mix(.5, 1., ombre);
    }
    // ce qui s'éloigne s'enfonce dans la nuit
    c *= mix(mix(1.10, .34, smoothstep(-1.5, 1.7, loin - uLoin)), 1., uPlonge); lueur *= mix(mix(1.05, .55, smoothstep(-1.5, 1.7, loin - uLoin)), 1., uPlonge);
    c = c * uEclat + lueur + vec3(.26, .60, 1.) * nait * 2.4;
    gl_FragColor = vec4(retenir(c), 1.);
  }`;

// piece : 0 anneau ou rail · 1 cœur · 2 petite pièce (cadre, chariot)
export function orfevre({ partage, piece = 0, accent = 0x4a94ff, eclat = 1, depart = 0, sens = 1, signe = null }) {
  return new THREE.ShaderMaterial({
    uniforms: { ...commun, ...lampes, ...maille, ...partage, ...cube, uTrace: { value: 1 }, uDepart: { value: depart }, uSens: { value: sens }, uEclat: { value: eclat }, uAccent: { value: vif(accent, 1) }, uPiece: { value: piece }, uSigne: { value: signe }, uSigner: { value: signe ? 1 : 0 } },
    vertexShader: SOMMET, fragmentShader: METAL,
  });
}

// ---------------------------------------------------------------- le saphir : une vraie taille brillant, où chaque rayon rebondit de facette en facette
// une table et quatre couronnes de huit facettes. Deux facettes opposées ne diffèrent que d'un signe : on en essaie quatre à la fois, au lieu d'interroger trente-trois plans un par un
const TAILLE = (() => {
  const rad = Math.PI / 180, f = (x) => x.toFixed(9), bord = (a) => Math.sin(a) + Math.cos(a) * 0.035;
  return [[36 * rad, 1, bord(36 * rad)], [21 * rad, 1, 0.36 * Math.cos(21 * rad) + 0.585 * Math.sin(21 * rad)], [42 * rad, -1, bord(42 * rad)], [46 * rad, -1, bord(46 * rad) * 0.985]] // la couronne, ses étoiles, puis la culasse
    .map(([a, sens, d], i) => `const vec3 K${i} = vec3(${f(Math.sin(a))}, ${f(Math.cos(a) * sens)}, ${f(d)});`).join(' ');
})();
const SAPHIR = /* glsl */`
  uniform float uTemps, uForce, uVoile, uPlonge; uniform int uRebonds; uniform mat4 uInverse, modelMatrix, projectionMatrix; varying vec3 vP;
  ${VOIR}
  const float IND = 1.86;
  vec3 monde(vec3 d) { return satin(mat3(modelMatrix) * d, .8 + 2.6 * uPlonge) * 1.15 + vec3(.002, .010, .042); } // vues de l'intérieur, les lampes s'adoucissent : de près, on compterait leurs points
  ${TAILLE}
  const vec4 C0 = vec4(1., .707106781, 0., -.707106781), S0 = vec4(0., .707106781, 1., .707106781), C1 = vec4(.923879533, .382683432, -.382683432, -.923879533), S1 = vec4(.382683432, .923879533, .923879533, .382683432);
  float mini(vec4 v) { return min(min(v.x, v.y), min(v.z, v.w)); } float maxi(vec4 v) { return max(max(v.x, v.y), max(v.z, v.w)); }
  vec3 facette(vec4 e, vec4 C, vec4 S, float s, float c) { return normalize(vec3(s * dot(C, e), s * dot(S, e), c * dot(e, vec4(1.)))); }
  // par où l'on entre dans la pierre (0), et par où l'on en sortirait tout droit (1)
  void entrer(vec4 q, vec4 r, vec4 C, vec4 S, vec3 f, float dz, float pz, inout float t0, inout vec3 n0, inout float t1, inout vec3 n1) {
    float k = f.y * dz, h = f.z - f.y * pz, m; vec4 u = f.x * q, w = f.x * r, a = k + u, b = k - u, A = (h - w) / a, B = (h + w) / b; bvec4 i = lessThan(a, vec4(0.)), j = lessThan(b, vec4(0.));
    vec4 E = mix(vec4(-1e3), A, i), G = mix(A, vec4(1e3), i); m = maxi(E); if (m > t0) { t0 = m; n0 = facette(vec4(greaterThanEqual(E, vec4(m))), C, S, f.x, f.y); } m = mini(G); if (m < t1) { t1 = m; n1 = facette(vec4(lessThanEqual(G, vec4(m))), C, S, f.x, f.y); }
    E = mix(vec4(-1e3), B, j); G = mix(B, vec4(1e3), j); m = maxi(E); if (m > t0) { t0 = m; n0 = facette(vec4(greaterThanEqual(E, vec4(m))), C, S, -f.x, f.y); } m = mini(G); if (m < t1) { t1 = m; n1 = facette(vec4(lessThanEqual(G, vec4(m))), C, S, -f.x, f.y); }
  }
  // la facette que rencontre un rayon parti de l'intérieur
  void sortir(vec4 q, vec4 r, vec4 C, vec4 S, vec3 f, float dz, float pz, inout float t, inout vec3 n) {
    float k = f.y * dz, h = f.z - f.y * pz, m; vec4 u = f.x * q, w = f.x * r, a = k + u, b = k - u, A = mix(vec4(1e3), (h - w) / a, greaterThan(a, vec4(1e-4))), B = mix(vec4(1e3), (h + w) / b, greaterThan(b, vec4(1e-4)));
    m = mini(A); if (m < t) { t = m; n = facette(vec4(lessThanEqual(A, vec4(m))), C, S, f.x, f.y); } m = mini(B); if (m < t) { t = m; n = facette(vec4(lessThanEqual(B, vec4(m))), C, S, -f.x, f.y); }
  }
  void main() {
    vec3 ro = (uInverse * vec4(cameraPosition, 1.)).xyz, rd = normalize(mat3(uInverse) * (vP - cameraPosition)), n0 = vec3(0.), n1 = vec3(0., 0., 1.); float t0 = -1e3, t1 = 1e3;
    { float t = (.36 - ro.z) / rd.z; if (rd.z < 0.) { t0 = t; n0 = vec3(0., 0., 1.); } else t1 = t; } // la table
    vec4 q0 = C0 * rd.x + S0 * rd.y, r0 = C0 * ro.x + S0 * ro.y, q1 = C1 * rd.x + S1 * rd.y, r1 = C1 * ro.x + S1 * ro.y;
    entrer(q0, r0, C0, S0, K0, rd.z, ro.z, t0, n0, t1, n1); entrer(q1, r1, C1, S1, K1, rd.z, ro.z, t0, n0, t1, n1); entrer(q0, r0, C0, S0, K2, rd.z, ro.z, t0, n0, t1, n1); entrer(q1, r1, C1, S1, K3, rd.z, ro.z, t0, n0, t1, n1);
    if (t0 > t1 || t1 < 0.) discard;
    vec3 c = vec3(0.), p = ro, d = rd, teinte = vec3(1.); float poids = 1.;
    if (t0 > 0.) { float a = -dot(n0, rd), F = .09 + .91 * pow(1. - a, 5.); p = ro + rd * t0; c += monde(reflect(rd, n0)) * F; d = refract(rd, n0, 1. / IND); poids = 1. - F; }
    vec4 e = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.); gl_FragDepth = t0 > 0. ? clamp(e.z / e.w * .5 + .5, 0., 1.) : 0.; // les pétales ne traversent pas la pierre
    for (int k = 0; k < uRebonds; k++) { // un réglage, et non un nombre écrit en dur : le trajet n'est pas recopié à chaque rebond, et le premier dessin arrive trois fois plus vite
      if (k == 3 && uPlonge > .5) break;
      float t = 1e3; vec3 n = vec3(0., 0., 1.);
      if (k == 0 && t0 <= 0.) { t = t1; n = n1; } // déjà dans la pierre : la première facette traversée est connue
      else {
        if (d.z > 1e-4) t = (.36 - p.z) / d.z; q0 = C0 * d.x + S0 * d.y; r0 = C0 * p.x + S0 * p.y; q1 = C1 * d.x + S1 * d.y; r1 = C1 * p.x + S1 * p.y;
        sortir(q0, r0, C0, S0, K0, d.z, p.z, t, n); sortir(q1, r1, C1, S1, K1, d.z, p.z, t, n); sortir(q0, r0, C0, S0, K2, d.z, p.z, t, n); sortir(q1, r1, C1, S1, K3, d.z, p.z, t, n);
      }
      t = max(t, 0.);
      // la flamme au centre : chaque facette en montre un morceau
      vec3 q = p + d * clamp(-dot(p, d), 0., t); q.z += .10; c += poids * teinte * (vec3(.06, .34, 1.) * exp(-dot(q, q) * 15.) * .62 + vec3(.62, .85, 1.) * exp(-dot(q, q) * 90.) * (1.7 - 1.25 * uPlonge)) * uForce * (1. - .45 * uPlonge);
      teinte *= exp(-vec3(1.90, .74, .06) * t); p += d * t;
      vec3 o = refract(d, -n, IND);
      if (dot(o, o) > 0.) { float F = .09 + .91 * pow(1. - max(dot(o, n), 0.), 5.); vec3 e = monde(o); if (k < 2) { float ecart = .05 * (1. - .85 * uPlonge); e.r = monde(o - n * ecart).r; e.b = monde(o + n * ecart).b; } e.b = max(e.b, max(e.r, e.g)); e.g = max(e.g, e.r * .62); c += poids * teinte * e * (1. - F) * 1.25; poids *= F; } // l'arc-en-ciel de la pierre reste froid : glace, cyan, lavande
      if (poids < .03) break;
      d = reflect(d, n);
    }
    c += poids * teinte * vec3(.004, .050, .300) * uForce; c.b = max(c.b, max(c.r, c.g) * .98); c.r = min(c.r, mix(c.g, c.b, .1)); // un gris neutre paraîtrait brun au milieu du bleu
    gl_FragColor = vec4(retenir(c) * uVoile, uVoile);
  }`;
export function saphir(partage, rebonds = 4) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { ...commun, ...partage, uStudioCube: cube.uStudioCube, uInverse: { value: new THREE.Matrix4() }, uVoile: { value: 1 }, uRebonds: { value: rebonds } },
    vertexShader: 'varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: SAPHIR,
  });
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1.16, 1), mat);
  m.onBeforeRender = () => mat.uniforms.uInverse.value.copy(m.matrixWorld).invert();
  return m;
}

// ---------------------------------------------------------------- les lames de lumière qui s'échappent entre les pétales
export function lames(n, partage) {
  const P = [], A = [], I = [], NT = 26, NR = 4;
  for (let i = 0; i < n; i++) for (let a = 0; a <= NT; a++) for (let b = 0; b <= NR; b++) {
    const th = 0.40 + 2.25 * (a / NT), r = 0.1300 * (0.93 + 1.55 * (b / NR)), ph = ((i + 0.5) / n) * TAU + 1.15 * Math.cos(th), k = P.length / 3;
    P.push(Math.sin(th) * Math.cos(ph) * r, Math.sin(th) * Math.sin(ph) * r, -Math.cos(th) * r); A.push(a / NT, b / NR, i);
    if (a < NT && b < NR) I.push(k, k + 1, k + NR + 1, k + 1, k + NR + 2, k + NR + 1);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('aLame', new THREE.Float32BufferAttribute(A, 3)); geo.setIndex(I);
  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTemps: commun.uTemps, ...partage, uLames: { value: 0 } },
    vertexShader: 'attribute vec3 aLame; varying vec3 vA, vP; void main(){ vA = aLame; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */`uniform float uTemps, uForce, uLames; varying vec3 vA, vP;
      void main() {
        vec3 N = normalize(cross(dFdx(vP), dFdy(vP))), V = normalize(cameraPosition - vP); float epais = min(2.6, .42 / (abs(dot(N, V)) + .12));
        float raie = .55 + .45 * sin(vA.x * 41. + vA.z * 5.3 + uTemps * .55) * sin(vA.x * 19. - vA.z * 2.1 - uTemps * .37);
        float a = pow(1. - vA.y, 2.4) * pow(sin(3.1415927 * vA.x), .7) * raie * epais * uLames;
        gl_FragColor = vec4(vec3(.030, .170, .760) * a * uForce, 1.);
      }`,
  });
  return new THREE.Mesh(geo, mat);
}

// le halo du cœur : une lueur ronde, toujours face au visiteur
export const halo = (partage) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...partage, uAmpleur: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; vec4 o = modelViewMatrix * vec4(0., 0., 0., 1.); float e = length(modelMatrix[0].xyz); gl_Position = projectionMatrix * vec4(o.xy + position.xy * e, o.z, 1.); }',
  fragmentShader: 'uniform float uForce, uAmpleur; varying vec2 vUv; void main(){ float d = length(vUv - .5) * 2., a = pow(max(0., 1. - d), 4.2); gl_FragColor = vec4(vec3(.030, .190, .860) * a * uForce * uAmpleur, 1.); }',
});

// ---------------------------------------------------------------- un écran : l'image vraie, derrière un verre qui reflète le studio
// uGenre 0 : film ou photo · 1 : workflow n8n · 2 : page de site au fond clair (toutes deux passées en nuit : un grand blanc éteindrait l'objet)
const ECRAN = /* glsl */`
  uniform sampler2D uImage; uniform float uGenre, uVideo, uAllume, uSurvol, uTemps, uFond; uniform vec2 uCadre, uPan, uMaille; varying vec2 vUv; varying vec3 vN, vP;
  ${VOIR}
  void main() {
    vec2 q = (vUv - .5) * uCadre + .5 + uPan * sin(uTemps * .17); float dedans = step(0., q.x) * step(q.x, 1.) * step(0., q.y) * step(q.y, 1.);
    vec3 c = texture2D(uImage, clamp(q, 0., 1.), uMaille.y).rgb; if (uVideo > .5) c = pow(c, vec3(2.2));
    if (uGenre > .5) {
      vec3 brut = c; float clair = dot(c, vec3(.299, .587, .114)), encre = 1. - clair, sat = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
      vec3 nuit = vec3(.004, .014, .052), trait = mix(nuit, vec3(.40, .62, 1.), smoothstep(.06, .62, encre));
      c = mix(nuit, mix(trait, vec3(min(c.r, c.b), c.g, max(c.r, c.b)) * vec3(.46, .70, .96) * mix(vec3(1.), vec3(.16, .24, .42), smoothstep(.42, .72, clair)), smoothstep(.12, .45, sat)), dedans); // les grands aplats pastel deviennent des vitres bleu nuit, les icônes gardent leur éclat
      if (uGenre > 1.5) { vec3 large = textureLod(uImage, clamp(q, 0., 1.), 5.).rgb; c = mix(c, brut * 1.9 + vec3(.0, .006, .022), smoothstep(.48, .80, 1. - dot(large, vec3(.299, .587, .114))) * dedans); } // une grande surface déjà sombre (un radar) reste comme elle est ; seuls le papier et ses textes s'inversent
      float balai = fract(uTemps * .16) * 1.5 - .25; if (uGenre < 1.5) c += vec3(.08, .30, 1.) * exp(-abs(vUv.x - balai) * 16.) * .20;
    } else c = c / (1. + .50 * max(c.r, max(c.g, c.b)));
    // l'allumage : une ligne au milieu, puis l'image s'ouvre
    float k = uAllume, bande = smoothstep(.0, .02, k * .52 - abs(vUv.y - .5)); c = c * bande + vec3(.5, .75, 1.) * (1. - smoothstep(0., .012, abs(abs(vUv.y - .5) - k * .52))) * (1. - k) * 1.4;
    c *= 1. + .30 * uSurvol;
    vec3 V = normalize(cameraPosition - vP), N = normalize(vN); float fr = pow(1. - max(dot(N, V), 0.), 5.);
    c += miroir(reflect(-V, N)) * (.012 + .5 * fr);
    vec2 b = min(vUv, 1. - vUv); c += vec3(.25, .52, 1.) * smoothstep(.012, 0., min(b.x, b.y)) * .6 * uSurvol;
    gl_FragColor = vec4(retenir(c) * uFond, 1.);
  }`;
export const ecran = (genre, vide) => new THREE.ShaderMaterial({
  vertexShader: 'varying vec2 vUv; varying vec3 vN, vP; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: ECRAN,
  uniforms: { ...commun, ...maille, uStudioCube: cube.uStudioCube, uImage: { value: vide }, uGenre: { value: genre }, uVideo: { value: 0 }, uAllume: { value: 0 }, uSurvol: { value: 0 }, uFond: { value: 1 }, uCadre: { value: new THREE.Vector2(1, 1) }, uPan: { value: new THREE.Vector2(0, 0) } },
});

// ---------------------------------------------------------------- la signature du cadran : un mot entre chaque index, dans le sens des aiguilles
export function signature(mots, fin = 1) {
  const L = 4096 * fin, H = 60 * fin, toile = Object.assign(document.createElement('canvas'), { width: L, height: H }), x = toile.getContext('2d');
  const texture = new THREE.CanvasTexture(toile); texture.wrapS = THREE.RepeatWrapping; texture.anisotropy = 8; texture.colorSpace = THREE.NoColorSpace;
  const ecrire = () => {
    x.fillStyle = '#000'; x.fillRect(0, 0, L, H); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `600 ${Math.round(H * 0.78)}px Clash, sans-serif`; x.letterSpacing = `${Math.round(H * 0.10)}px`;
    mots.forEach((m, i) => { const place = L / mots.length, l = x.measureText(m).width, k = Math.min(1, (place * 0.78) / l); x.save(); x.translate((i + 0.5) * place, H * 0.53); x.scale(k, Math.min(1, k * 1.25)); x.fillText(m, 0, 0); x.restore(); });
    texture.needsUpdate = true;
  };
  ecrire(); document.fonts?.load('600 40px Clash').then(ecrire).catch(() => {});
  return texture;
}
