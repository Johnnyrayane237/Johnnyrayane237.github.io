// Les matières des personnages : laque bleu nuit, porcelaine nacrée, acier bleui, verre noir, verre soufflé.
// Un seul programme pour toutes les pièces pleines (chaque sommet porte sa matière et son ombre de contact) :
// plus beau et nettement plus léger que les matières physiques habituelles.
// Le studio de lumière suit le visiteur ; le lieu, lui, se reflète pour de vrai dans la laque (texture « uLieu »,
// peinte en direct par js/decor.js) : quand une onde parcourt l'architecture, son reflet parcourt les robots.
import * as THREE from 'three';

export const C = { bleu: 0x2f80ff, clair: 0x8db8ff, glace: 0xcfe0ff, blanc: 0xeef4ff, menthe: 0x5cf2b8 };
export const vif = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k);

// ce que toutes les matières partagent : l'heure, la lumière du lieu, l'orientation du studio
const noir = new THREE.DataTexture(new Uint8Array([4, 10, 26, 255]), 1, 1); noir.needsUpdate = true;
export const commun = { uTemps: { value: 0 }, uLieu: { value: noir }, uLieuForce: { value: 0 }, uStudio: { value: new THREE.Vector2(0, 1) } };

// ---- le studio : boîtes à lumière calculées (bords nets), ligne d'horizon, sol de nuit, et le lieu autour
export const CIEL = /* glsl */`
  uniform sampler2D uLieu; uniform float uLieuForce; uniform vec2 uStudio;
  float boiteLum(vec3 R, vec3 c, vec3 ux, vec3 uy, vec2 demi, float flou) {
    float q = dot(R, c); if (q < .02) return 0.;
    vec3 p = R * (dot(c, c) / q) - c; vec2 a = abs(vec2(dot(p, ux), dot(p, uy))) - demi;
    return smoothstep(flou, -flou, max(a.x, a.y));
  }
  // R : direction regardée, dans le monde ; flou : 0 = miroir, 1 = mat
  vec3 lieu(vec3 R, float flou) {
    return textureLod(uLieu, vec2(atan(R.x, -R.z) * .1591549 + .5, asin(clamp(R.y, -1., 1.)) * .3183099 + .5), 1. + flou * 6.).rgb * uLieuForce;
  }
  vec3 studio(vec3 R, float flou) {
    vec3 S = vec3(R.x * uStudio.y - R.z * uStudio.x, R.y, R.x * uStudio.x + R.z * uStudio.y); // le studio suit l'azimut du visiteur
    float f = .05 + flou * 2.6, att = 1. / (1. + flou * 1.6);
    vec3 c = mix(vec3(.004, .010, .032), vec3(.012, .034, .100), smoothstep(-.25, 1., S.y));
    // la grande boîte du plafond, plus vive vers le fond, comme une vraie boîte à lumière
    float h = boiteLum(S, vec3(-.1, 6., 2.6), vec3(1., 0., 0.), vec3(0., -.397, .918), vec2(3.1, 1.15), f);
    c += vec3(.56, .79, 1.) * h * (5.2 + 2.4 * S.x) * att;
    // le ruban de gauche, blanc, qui s'éteint vers le bas ; celui de droite, bleu
    c += vec3(.44, .72, 1.) * boiteLum(S, vec3(-5., .9, 2.7), vec3(.475, 0., .88), vec3(0., 1., 0.), vec2(.42, 2.7), f) * 5.4 * smoothstep(-.32, .42, S.y) * att;
    c += vec3(.10, .36, 1.) * boiteLum(S, vec3(5.2, .7, 1.5), vec3(-.277, 0., .961), vec3(0., 1., 0.), vec2(.75, 2.4), f) * 4.2 * smoothstep(-.4, .35, S.y) * att;
    // deux contre-jours derrière, qui dessinent la silhouette
    c += vec3(.16, .46, 1.) * (boiteLum(S, vec3(-4., 1.2, -3.6), vec3(.669, 0., -.743), vec3(0., 1., 0.), vec2(1.3, 3.), f) * 2.2 + boiteLum(S, vec3(4.2, 1., -3.2), vec3(.606, 0., .795), vec3(0., 1., 0.), vec2(1.1, 3.), f) * 2.6) * att;
    // la ligne d'horizon : la signature du lieu, dans chaque reflet
    c += vec3(.20, .48, 1.) * exp(-abs(S.y + .03) * mix(46., 9., min(1., flou * 2.))) * .55 * att;
    c *= mix(1., .35, smoothstep(0., -.5, S.y));
    return c;
  }
  vec3 ciel(vec3 R, float flou) { return studio(R, flou) + lieu(R, flou); }
  // la lumière reçue par une surface mate tournée vers N
  vec3 jour(vec3 N, float ombre) {
    vec3 S = vec3(N.x * uStudio.y - N.z * uStudio.x, N.y, N.x * uStudio.x + N.z * uStudio.y);
    float cle = max(0., dot(S, normalize(vec3(-.25, .85, .62))) * .80 + .20); cle *= cle * .55 + .45;
    float bleu = max(0., dot(S, normalize(vec3(.92, .12, .1)))), dos = max(0., dot(S, normalize(vec3(-.6, .3, -.8))));
    return (vec3(.82, .91, 1.) * cle * 1.15 + vec3(.06, .22, .80) * bleu * .75 + vec3(.07, .26, .9) * dos * .7 + vec3(.030, .060, .150)) * ombre + lieu(N, .85) * .65 * ombre;
  }
`;

// ---- les pièces pleines
const SOMMET = /* glsl */`
  attribute float aMat, aOmbre; uniform float uPli; uniform vec3 uGenou;
  varying vec3 vN, vP, vL; centroid varying float vMat, vOmbre;
  void main() {
    vec3 p = position, n = normal;
    // les doigts se plient d'un geste souple, au-delà de la ligne des phalanges
    if (uPli != 0. && p.y < uGenou.x) {
      float a = uPli * smoothstep(0., uGenou.z, uGenou.x - p.y), c = cos(a), s = sin(a); vec2 q = vec2(p.y - uGenou.x, p.z - uGenou.y);
      p.yz = vec2(c * q.x + s * q.y, -s * q.x + c * q.y) + uGenou.xy; n.yz = vec2(c * n.y + s * n.z, -s * n.y + c * n.z);
    }
    vL = position; vMat = aMat; vOmbre = aOmbre;
    vec4 w = modelMatrix * vec4(p, 1.); vP = w.xyz; vN = mat3(modelMatrix) * n;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

const SOLIDE = /* glsl */`
  uniform float uTemps, uEclat, uPouls; uniform vec3 uAccent; uniform int uGravure; uniform mat4 modelMatrix;
  varying vec3 vN, vP, vL; centroid varying float vMat, vOmbre;
  ${CIEL}
  // un trait gravé : sombre au fond, une arête claire sur le bord
  vec2 rainure(float d, float l) { float px = fwidth(d) + 1e-5; return vec2(smoothstep(l + px, l - px * .5, abs(d)), smoothstep(px * 1.6 + l * .5, 0., abs(d - l * 1.5 - px * .5)) * step(0., d)) * smoothstep(.02, .004, px); }
  float cadre(vec2 p, vec2 demi, float r) { vec2 q = abs(p) - demi + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
  // le brossé : les micro-rayures suivent le cercle, la lumière s'y étire en éventail
  float eventail(vec3 T, vec3 N, vec3 V, vec3 S, float net) {
    vec3 L = normalize(vec3(S.x * uStudio.y + S.z * uStudio.x, S.y, S.z * uStudio.y - S.x * uStudio.x)), H = normalize(L + V); float t = dot(T, H);
    return pow(max(0., 1. - t * t), net) * smoothstep(-.1, .5, dot(N, L));
  }
  void main() {
    int id = int(vMat + .03); float part = max(0., fract(vMat + .03) - .03);
    vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (!gl_FrontFacing) N = -N; float nv = max(dot(N, V), 0.); vec3 R = reflect(-V, N);
    float ombre = vOmbre, fr = pow(1. - nv, 5.), bord = pow(1. - nv, 2.6);
    float so = clamp(pow(nv + ombre, 1. + ombre * 2.) - 1. + ombre, 0., 1.); // un creux ne reflète pas le ciel
    vec3 c = vec3(0.); vec2 g = vec2(0.); vec3 lueur = vec3(0.);

    // ---- les gravures : jamais modélisées, donc toujours nettes
    if (uGravure == 1 && id == 0) { // le casque : la couture du crâne et deux fentes à l'arrière
      g += rainure(vL.z + .052 + .10 * max(0., .70 - vL.y), .0016);
      if (vL.z < -.06) { vec2 q = vec2(abs(vL.x), vL.y - .70); for (float i = 0.; i < 3.; i++) g += rainure(cadre(q - vec2(0., i * .022), vec2(.062 - i * .010, .0035), .0035), .0012); }
    } else if (uGravure == 2 && id == 0 && vL.z > 0.) { // le torse : l'emblème d'HORIZON, un cercle et sa ligne
      vec2 q = vL.xy - vec2(0., .388); float r = length(q), px = fwidth(r) + 1e-5;
      g += rainure(r - .0315, .0012);
      float anneau = smoothstep(.0026 + px, .0026 - px, abs(r - .0225)), ligne = smoothstep(.0016 + px, .0016 - px, abs(q.y + .003)) * smoothstep(.0225, .0205, abs(q.x));
      lueur += uAccent * max(anneau, ligne) * (.55 + .75 * uPouls);
    } else if (uGravure == 2 && id == 5 && vL.z > 0.) { // la trappe du ventre et ses vis
      vec2 q = vL.xy - vec2(0., .128); g += rainure(cadre(q, vec2(.050, .036), .014), .0013);
      vec2 v = abs(q) - vec2(.038, .024); float r = length(v), px = fwidth(r); g += vec2(smoothstep(.0034 + px, .0034 - px, r) * .7, smoothstep(px * 1.5, 0., abs(r - .0040)) * .6) * smoothstep(.006, .002, px);
    } else if (uGravure == 3 && id == 1) { // le buste de Rhonda : l'emblème et deux coutures
      vec2 q = vL.xy - vec2(0., .704); float r = length(q), px = fwidth(r) + 1e-5;
      if (vL.z > 0.) { float anneau = smoothstep(.0013 + px, .0013 - px, abs(r - .0128)), ligne = smoothstep(.0009 + px, .0009 - px, abs(q.y + .0016)) * smoothstep(.0128, .0115, abs(q.x)); lueur += uAccent * max(anneau, ligne) * (.6 + .9 * uPouls); }
      g += rainure(abs(vL.x) - .020 - .42 * max(0., .690 - vL.y) * step(0., vL.z) , .0007) * smoothstep(.700, .672, vL.y) * step(0., vL.z) * .8;
    }
    else if (uGravure == 5 && id == 1) { float z = vL.y < .872 ? -.012 + (.872 - vL.y) * .95 : -.012 - max(0., vL.y - .905) * .30; g += rainure(vL.z - z, .0005) * .85; }
    g = min(g, 1.);

    if (id == 0 || id == 5) { // la laque : un bleu profond sous un vernis miroir
      vec3 base = id == 0 ? vec3(.0034, .0180, .0980) : vec3(.0014, .0062, .0340);
      c = base * jour(N, ombre) * 1.1;
      c += base * studio(R, .42) * 1.5 * so;                                   // la base métallisée, satinée
      c += ciel(R, .010) * (.075 + .925 * fr) * so;                            // le vernis
      c += vec3(.040, .20, .90) * pow(1. - nv, 3.4) * .95 * ombre;             // le liseré
    } else if (id == 1 || id == 6) { // la porcelaine : lumineuse, un reflet net, un voile de nacre glacée
      vec3 j = jour(N, mix(1., ombre, .92)); float e = dot(j, vec3(.34, .50, .16));
      c = mix(vec3(.006, .026, .130), vec3(.070, .235, .800), smoothstep(.0, .34, e));
      c = mix(c, vec3(.215, .420, .880), smoothstep(.20, .60, e)); c = mix(c, vec3(.620, .770, .950), smoothstep(.48, 1.14, e));
      c += vec3(.03, .22, .80) * pow(1. - nv, 2.6) * ombre * 1.25;             // le liseré : la lumière traverse les bords
      float nacre = .5 + .5 * cos(6.2832 * (nv * 1.15 + N.y * .35 + .1));
      c = mix(c, c * vec3(.62, 1.02, 1.14) + vec3(0., .03, .05), nacre * .38);
      c += ciel(R, .008) * (.070 + .930 * fr) * so * .85 + studio(R, .5) * .03 * so;
      // les plis de la robe : la lumière intérieure filtre au fond de chaque pli
      if (id == 6) { float fond = gl_FrontFacing ? part / .9 : .62; // l'envers d'un pan reçoit la lumière de la doublure
        float onde = .72 + .28 * sin(vL.y * 26. + uTemps * 1.6); lueur += uAccent * (pow(fond, 2.6) * 1.25 + fond * .30) * onde * smoothstep(.0, .08, vL.y) * (.70 + .9 * uPouls); c *= 1. - .70 * fond; }
    } else if (id == 2) { // l'acier bleui
      vec3 teinte = vec3(.36, .60, .98);
      c = teinte * (ciel(R, .10) * .66 + studio(R, .5) * .30) * so + teinte * jour(N, ombre) * .11;
      c += vec3(.30, .60, 1.) * fr * ciel(R, .05) * so;
      if (uGravure == 4) {
        vec3 T = normalize(mat3(modelMatrix) * vec3(-vL.y, vL.x, 0.)); float rayon = length(vL.xy), grain = .86 + .14 * sin(rayon * 5200.) * smoothstep(.0012, .0003, fwidth(rayon));
        c += teinte * (eventail(T, N, V, vec3(-.35, .62, .70), 46.) * vec3(.95, 1.15, 1.25) + eventail(T, N, V, vec3(.80, .10, .60), 30.) * vec3(.10, .42, 1.10) + eventail(T, N, V, vec3(-.2, -.75, .62), 60.) * vec3(.10, .30, .80)) * .62 * grain * mix(.35, 1., ombre);
      }
      if (part > .01) { // les graduations : un trait par degré, un grand tous les dix
        float a = (uGravure == 4 ? atan(vL.y, vL.x) : atan(vL.x, vL.z)) * .1591549 * (part > .5 ? 180. : 120.), l = abs(fract(a) - .5), grand = step(abs(mod(floor(a), 10.)), .5), larg = fwidth(a);
        float trait = smoothstep(.10 + larg * 1.4, .10, .5 - l) * smoothstep(.9, .3, larg);
        c = mix(c, vec3(.0, .004, .016), trait * (.35 + .5 * grand)); lueur += uAccent * trait * grand * .55;
      }
    } else if (id == 3) { // le caoutchouc des joints
      c = vec3(.006, .012, .030) * jour(N, ombre) * 1.6 + studio(R, .55) * (.030 + .35 * fr) * so;
    } else if (id == 4) { // les filets de lumière
      lueur += uAccent * (1.15 + .85 * uPouls) * mix(.45, 1., ombre);
    }
    c *= 1. - .82 * g.x; c += (id == 1 ? vec3(.5, .7, 1.) : vec3(.10, .26, .75)) * g.y * .35 * so;
    c = c * uEclat + lueur * mix(1., uEclat, .6);
    gl_FragColor = vec4(min(c, vec3(id == 4 ? 4. : 2.4)), 1.);
  }`;

export const solide = (gravure = 0, envers = false) => new THREE.ShaderMaterial({
  side: envers ? THREE.DoubleSide : THREE.FrontSide,
  uniforms: { ...commun, uEclat: { value: 1 }, uPouls: { value: 0 }, uAccent: { value: vif(0x5aa2ff, 1.2) }, uGravure: { value: gravure }, uPli: { value: 0 }, uGenou: { value: new THREE.Vector3(-1, 0, 0.03) } },
  vertexShader: SOMMET, fragmentShader: SOLIDE,
});

// ---- la visière de l'agent : un verre noir, et derrière lui un écran qui est son visage
// uYeux : ouverture gauche, ouverture droite, regard x, regard y ; uHumeur : content, concentré, surpris, voix
export const visiereMat = (icones) => new THREE.ShaderMaterial({
  uniforms: {
    ...commun, uEclat: { value: 1 }, uYeux: { value: new THREE.Vector4(1, 1, 0, 0) }, uHumeur: { value: new THREE.Vector4(0, 0, 0, 0) },
    uIcones: { value: icones }, uIcone: { value: new THREE.Vector3(0, 0, 0) }, uProgres: { value: new THREE.Vector2(0, 0) }, uTeinte: { value: vif(0x6fc0ff, 1) }, uRuban: { value: 0 }, uBoite: { value: new THREE.Vector4(0, 0.744, 0.214, 0.146) },
  },
  vertexShader: /* glsl */`varying vec3 vN, vP, vL, vVue;
    void main() { vL = position; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; vVue = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz - position; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: /* glsl */`
    uniform float uTemps, uEclat, uRuban; uniform vec4 uYeux, uHumeur, uBoite; uniform vec3 uIcone, uTeinte; uniform vec2 uProgres; uniform sampler2D uIcones;
    varying vec3 vN, vP, vL, vVue;
    ${CIEL}
    float rond(vec2 p, vec2 demi, float r) { vec2 q = abs(p) - demi + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
    float oeil(vec2 p, float ouvert, float cote) {
      vec2 demi = vec2(.112, .185) * (1. + .20 * uHumeur.z); demi.y = max(.020, demi.y * ouvert * (1. - .34 * uHumeur.y));
      float d = rond(p, demi, min(demi.x, demi.y));
      d = max(d, p.y - demi.y + uHumeur.y * (.05 + cote * p.x * .55));          // concentré : la paupière descend vers l'intérieur
      float arc = max(abs(length(p + vec2(0., .075)) - .135) - .036, -p.y - .060); // content : deux arcs
      return mix(d, arc, smoothstep(0., 1., uHumeur.x));
    }
    // Rhonda : le bandeau fait le tour du visage, on le déroule ; une ligne d'horizon y court et s'ouvre en deux yeux
    vec3 bandeau(vec3 vue) {
      vec2 q = vec2(atan(vL.x, vL.z + .012) * .8, (vL.y + .9 * min(vL.x * vL.x, .004) - uBoite.y) / uBoite.z);
      vec2 bord = q; q -= vue.xy / max(vue.z, .35) * vec2(.030, .018);
      float px = fwidth(q.y) + 1e-5; vec2 p = q - vec2(uYeux.z * .07, uYeux.w * .03), e = vec2(abs(p.x) - .265, p.y);
      vec2 demi = vec2(.118 * (1. + .12 * uHumeur.z), max(.006, .062 * uYeux.x * (1. - .30 * uHumeur.y) * (1. + .25 * uHumeur.z)));
      float amande = length(e / demi) - 1.; amande *= demi.y * .9;                                   // deux amandes fines
      float arc = max(abs(length(e + vec2(0., .105)) - .135) - .020, -e.y - .030);                    // contente : deux arcs
      float d = mix(amande, arc, smoothstep(0., 1., uHumeur.x));
      float onde = uHumeur.w * .035 * sin(q.x * 34. - uTemps * 9.) * smoothstep(.9, .1, abs(q.x));    // elle parle : la ligne vibre
      float ligne = abs(q.y - onde) - .0055, fil = smoothstep(px, -px, ligne) + .30 * exp(-max(ligne, 0.) * 55.);
      vec3 c = vec3(.0030, .0090, .0280) + vec3(.004, .016, .052) * smoothstep(.19, -.19, q.y);
      c += uTeinte * fil * (.55 + .45 * sin(q.x * 5. - uTemps * 1.4)) * .62 * smoothstep(.98, .45, abs(bord.x));
      c += uTeinte * (smoothstep(px, -px, d) * 2.3 + .42 * exp(-max(d, 0.) * 26.));
      c += vec3(.5, .8, 1.) * smoothstep(px * 1.5, -px, length(e / vec2(.030, .030 * uYeux.x + .004)) * .03 - .03) * 1.3 * (1. - uHumeur.x); // la pupille
      return c * uEclat * smoothstep(1.03, .86, abs(bord.x)) * smoothstep(.195, .150, abs(bord.y));
    }
    void main() {
      vec3 N = normalize(vN), V = normalize(cameraPosition - vP); float nv = max(dot(N, V), 0.), fr = pow(1. - nv, 5.); vec3 R = reflect(-V, N);
      if (uRuban > .5) {
        vec3 c = bandeau(normalize(vVue)) + ciel(R, .008) * (.045 + .955 * fr) * mix(1., uEclat, .5) + vec3(.02, .09, .36) * pow(1. - nv, 2.4) * .55;
        gl_FragColor = vec4(min(c, vec3(3.2)), 1.); return;
      }
      vec2 q = (vL.xy - uBoite.xy) / uBoite.z, b = q;
      vec3 vue = normalize(vVue); q -= vue.xy / max(vue.z, .35) * .085; // l'écran est en retrait derrière le verre
      // le visage
      vec2 p = q - vec2(uYeux.z * .10, .015 + uYeux.w * .08);
      float montre = uIcone.z, k = 1. - smoothstep(0., .6, montre);
      float d = min(oeil(p - vec2(-.365, 0.), uYeux.x * k, 1.), oeil(p - vec2(.365, 0.), uYeux.y * k, -1.));
      float px = fwidth(q.x) + 1e-5, plein = smoothstep(px, -px, d) * smoothstep(0., .25, k), halo = exp(-max(d, 0.) * 13.) * .30 * k;
      float trame = mix(1., .74 + .26 * cos(q.y * 210.), smoothstep(.016, .006, px)); // les lignes de l'écran, vues de près seulement
      vec3 c = vec3(.0030, .0085, .0260) + vec3(.004, .014, .046) * smoothstep(.75, -.7, q.y) * (1. - .6 * dot(b, b));
      c += uTeinte * (plein * trame * 2.5 + halo * .62);
      // le pictogramme du métier
      if (montre > .01) {
        vec2 i = q / mix(.62, .86, montre) + .5; vec2 cell = vec2(mod(uIcone.x, 8.), 3. - floor(uIcone.x / 8.));
        if (i.x > 0. && i.x < 1. && i.y > 0. && i.y < 1.) { vec4 t = texture2D(uIcones, (cell + i) / vec2(8., 4.)); c += uTeinte * (t.r * trame * 2.3 + t.g * .55) * smoothstep(.25, 1., montre); }
      }
      // la jauge du travail, sous le visage
      if (uProgres.y > .01) { vec2 j = q - vec2(0., -.455); float r = rond(j, vec2(.30, .013), .013), px2 = px; c += uTeinte * uProgres.y * smoothstep(px2, -px2, r) * (j.x < -.30 + .60 * uProgres.x ? 1.9 : .16); }
      // la voix : une onde à la place de la bouche
      if (uHumeur.w > .01) { vec2 j = q - vec2(0., -.40); float col = floor(j.x * 26.), amp = (.016 + .085 * uHumeur.w * abs(sin(uTemps * 9. + col * 1.7) * sin(uTemps * 5.3 + col * .9))) * smoothstep(9.5, 3., abs(col + .5)); float r = max(abs(fract(j.x * 26.) - .5) / 26. - .010, abs(j.y) - amp); c += uTeinte * smoothstep(px, -px, r) * step(abs(j.x), .36) * 1.7; }
      c *= uEclat;
      c *= smoothstep(1.02, .80, length(b / vec2(1., uBoite.w / uBoite.z)) * .92);  // le bord de l'écran se perd dans le noir
      // le verre
      c += ciel(R, .008) * (.042 + .958 * fr) * mix(1., uEclat, .5) + vec3(.02, .09, .36) * pow(1. - nv, 2.4) * .55;
      gl_FragColor = vec4(min(c, vec3(3.2)), 1.);
    }`,
});

// ---- le chargement des modèles (fabriqués dans Blender, voir horizon-univers/blender)
const reserve = new Map();
export function chargerModele(nom, racine = '/media/modeles/') {
  if (!reserve.has(nom)) reserve.set(nom, (async () => {
    const r = await fetch(`${racine}${nom}.bin`);
    if (!r.ok) throw new Error(`modèle ${nom} : ${r.status}`);
    const b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const n = new DataView(b).getUint32(0, true), tete = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), base = 4 + n;
    const groupes = {};
    for (const [g, d] of Object.entries(tete.groupes)) {
      const pos = new Int16Array(b, base + d.pos, d.n * 4), nor = new Int16Array(b, base + d.nor, d.n * 4).slice();
      const P = new Float32Array(d.n * 3), M = new Float32Array(d.n), k = d.demi / 32767;
      for (let i = 0; i < d.n; i++) { P[i * 3] = pos[i * 4] * k + d.centre[0]; P[i * 3 + 1] = pos[i * 4 + 1] * k + d.centre[1]; P[i * 3 + 2] = pos[i * 4 + 2] * k + d.centre[2]; M[i] = pos[i * 4 + 3] / 100; }
      const geo = new THREE.BufferGeometry(), ent = new THREE.InterleavedBuffer(nor, 4);
      geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
      geo.setAttribute('normal', new THREE.InterleavedBufferAttribute(ent, 3, 0, true));
      geo.setAttribute('aOmbre', new THREE.InterleavedBufferAttribute(ent, 1, 3, true));
      geo.setAttribute('aMat', new THREE.BufferAttribute(M, 1));
      geo.setIndex(new THREE.BufferAttribute(new (d.long ? Uint32Array : Uint16Array)(b, base + d.idx, d.t).slice(), 1));
      groupes[g] = geo;
    }
    return { groupes, infos: tete.infos };
  })());
  return reserve.get(nom);
}
