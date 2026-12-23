// Un lieu de la Station Horizon, vivant dans une page ordinaire : la même photographie en relief que dans la Salle 3D
// (mêmes calculs, js/lieux.js), mais sans le moteur du film ni aucune bibliothèque : un triangle, une image, un petit film.
// La page reste une page : si la carte graphique refuse, l'image fixe posée dans le HTML suffit, et rien ne manque au texte.
//
//   creerRelief(hote, { lieu, mode, cadrer, acteurs, portes }) → api
//     hote    : le bloc qui porte l'image fixe ; la toile vivante vient se poser dedans, par-dessus elle
//     mode    : 'lieu' (une page projet), 'rotonde' (tous les projets), 'machines' (le pouls du serveur), 'passerelle' (404)
//     cadrer  : (largeur, hauteur) → { x, haut } : où se place le cœur du lieu dans la largeur, et quelle part de ce qui dépasse
//               est coupée en haut (mêmes règles que « object-fit: cover » et « object-position » : l'image fixe et le lieu se superposent)
//     deja    : le visiteur arrive de la rotonde, la salle est déjà sous ses yeux : pas de fondu d'entrée
//     acteurs : les personnages du projet, détourés depuis la Salle 3D, qui se tiennent dans le lieu
//     projection : { film, image } : ce que montre l'écran de la salle de projection (l'image seule sur un téléphone)
import { LIEUX_PHOTO, CLES_VIE, RELIEF } from './lieux.js';

const SOMMET = `#version 300 es
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;

// de la scène à l'écran : la même pellicule que la Salle 3D (hautes lumières comprimées sans changer de couleur)
const PELLICULE = /* glsl */`
  vec3 pellicule(vec3 c) {
    float x = min(c.r, min(c.g, c.b)); c -= x < .08 ? x - 6.25 * x * x : .04;
    float p = max(c.r, max(c.g, c.b)); if (p >= .76) { float n = 1. - .0576 / (p - .52); c *= n / p; c = mix(c, vec3(n), 1. - 1. / (.15 * (p - n) + 1.)); }
    return mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c));
  }`;

const IMAGE = (mode) => /* glsl */`#version 300 es
  #define ${mode.toUpperCase()}
  precision highp float;
  uniform sampler2D tLieu, tFilm, tActeurs, tPieces, tPassage;
  uniform vec4 uFuite, uFond, uVie, uVie2, uCadre, uOnde[3], uActeurs; uniform vec3 uTeinte[3];
  uniform vec2 uTaille, uPas; uniform float uAvance, uTemps, uFilm, uLod, uForce, uBrume, uEau, uArrivee, uActeursDose, uProf;
  #ifdef ROTONDE
  uniform vec4 uPorte[13], uPassage, uPage, uSeuil; uniform vec2 uBaie[13]; uniform float uAllume[13], uClarte;
  #endif
  #ifdef MACHINES
  uniform vec2 uPouls[6]; uniform float uCoeur;
  #endif
  out vec4 sortie;
  ${RELIEF}
  ${PELLICULE}
  // au-delà des bords, la photographie se prolonge en miroir : c'est toujours sous l'ombre du texte
  vec2 miroir(vec2 v) { float k = mod(v.x, 2.); return vec2(k > 1. ? 2. - k : k, v.y); }
  #ifdef PROJECTION
  float projete(vec2 e) { return 1.12 * pow(dot(textureLod(tActeurs, clamp(e, .004, .996), 0.).rgb, vec3(.3333)), 1.75); }
  #endif
  vec3 voir(sampler2D t, vec2 v, float lod) { return etalonner(pow(textureLod(t, vec2(clamp(v.x, .002, .998), clamp(v.y < .004 ? abs(.008 - v.y) * .6 + .0016 : v.y, .004, .996)), lod).rgb, vec3(2.2))); }

  void main() {
    vec2 s = gl_FragCoord.xy / uTaille, uv0 = uCadre.xy + (s - .5) * uCadre.zw, q0 = uv0 - uFuite.xy, uv = uv0; float m = 1.;
    // ce point de l'image est-il près ou loin ? on le devine, on corrige, on vérifie ; « avance » : le visiteur marche vers le fond
    for (int j = 0; j < 4; j++) { m = proche(miroir(uv), uFuite, uFond); uv = uFuite.xy + q0 * (1. - uAvance * m) + uPas * m; }
    uv = miroir(uv);
    float fond = max(0., uEau - uv.y) * .7, eau = smoothstep(0., .02, fond) * uVie.w, px = (uv.x - .5) * 13., py = (uv.y - uEau) * 9.;
    #ifdef PASSERELLE
    eau *= smoothstep(0., .03, abs(uv.x - .5) - .015 - .82 * (uEau - uv.y)); // la passerelle et ses rambardes ne tremblent pas : l'eau passe dessous
    #endif
    vec2 v = uv; v.x += (sin(fond * 90. + uTemps * .7) * .0007 + sin(fond * 37. - uTemps * .45 + uv.x * 20.) * .0010) * eau * (1. + fond * 2.);
    // la voix : des ondes partent du cœur de la salle au rythme d'une phrase (dans la Salle 3D, elles suivent les barres de particules)
    float voix = 0.; if (uVie.y > .001) { vec2 cv = (uv - uFuite.xy - vec2(0., .10)) * vec2(1.78, 1.); float ray = length(cv), phrase = .55 + .45 * sin(uTemps * 1.3 + sin(uTemps * .53) * 2.5); voix = uVie.y * phrase * pow(.5 + .5 * sin(ray * 34. - uTemps * 3.2), 5.) * exp(-ray * 1.7); v += cv / max(ray, .02) * voix * .0016; }
    v.x += uVie.y * sin(uv.y * 46. + uTemps * 3.) * .0005;
    v = vec2(clamp(v.x, .002, .998), clamp(v.y < .004 ? abs(.008 - v.y) * .6 + .0016 : v.y, .004, .996));
    vec3 brut = textureLod(tLieu, v, uLod).rgb, c = brut;
    if (uFilm > .002) c = filmer(c, textureLod(tLieu, v, uLod + 1.6).rgb, texture(tFilm, v).rgb, uFilm);
    float ombre = mix(1., 1. - .6 * smoothstep(.10, .34, fond), eau), nu = clarte(brut) * ombre;
    c = etalonner(pow(max(c, 0.), vec3(2.2))) * ombre;

    // ---- la vie du lieu : la même que dans la Salle 3D
    float clair = smoothstep(.04, .34, nu), k = 1.;
    if (uBrume > .001) k += uBrume * (brume(vec2(uv.x * 5. + uTemps * .022, uv.y * 4.5 - uTemps * .010)) - .5) * 1.5 / max(m, .6);
    if (uVie.x > .001) k += uVie.x * clair * 1.7 * filets(uv.x, uv.y, uTemps);
    k += voix * 1.5;
    if (uVie.z > .001) { vec2 g = uv * vec2(420., 236.), ca = floor(g), ec = fract(g) - .5 - (vec2(hasard(ca + 3.), hasard(ca + 11.)) - .5) * .5; k += uVie.z * smoothstep(.1, .36, nu) * 1.3 * smoothstep(.5, .04, length(ec)) * sin(uTemps * (1.2 + 2. * hasard(ca)) + hasard(ca + 7.) * 40.); } // des points ronds, jamais posés en quadrillage
    if (uVie2.x > .001) { float ba = mod(uTemps * 1.25 - atan((uv.x - .5) * 2.1), 6.28318), fa = exp(-ba * 1.5) * smoothstep(0., .18, ba); k += uVie2.x * (1.3 * fa - .2); c += uVie2.x * vec3(.002, .012, .036) * fa * smoothstep(.5, 0., abs(uv.y - uEau)); }
    if (uVie2.y > .001) k += uVie2.y * clair * 2. * pow(.5 + .5 * sin((px - uTemps * .9) * 2.6), 8.);
    if (uVie2.z > .001) k += uVie2.z * 1.5 * smoothstep(.07, 0., abs(fract(py * .22 - uTemps * .18) - .5)) * (.25 + clair);
    if (uVie2.w > .001) { vec2 casier = floor(vec2(uv.x * 34., uv.y * 19.)); k += uVie2.w * smoothstep(.13, .16, abs(uv.x - .5)) * smoothstep(.16, .42, nu) * (1.4 * smoothstep(.1, .8, sin(uTemps * (.35 + .5 * hasard(casier)) + hasard(casier + 3.) * 40.)) - .55); }

    #ifdef ROTONDE
    // treize portes : chacune laisse entrevoir la pièce de son projet ; celle qu'on regarde s'éclaire, et sa lumière coule sur l'eau
    for (int i = 0; i < 13; i++) {
      vec4 P = uPorte[i]; float dx = (uv.x - P.x) / P.z, a = uAllume[i];
      // l'ouverture : la partie claire de la baie, jamais le battant ; dans l'eau, son reflet
      float sousEau = step(uv.y, P.y), ouverte = smoothstep(uBaie[i].y + .0045, uBaie[i].y + .0015, abs(uv.x - uBaie[i].x)) * mix(smoothstep(.56, .74, brut.b), smoothstep(.30, .56, brut.b), sousEau);
      if (a > .004) { float bas = P.y - uv.y; k += a * 1.5 * exp(-dx * dx * .16) * (bas > 0. ? exp(-bas * 5.) : smoothstep(.30, 0., uv.y - P.w)) * (1. - ouverte); }
      if (ouverte < .004) continue;
      float y = mix(uv.y, 2. * P.y - uv.y, sousEau), h = P.w - P.y; if (y > P.w + .012) continue;
      // la pièce derrière la porte : plus loin que le seuil, elle glisse donc moins vite que lui
      vec2 r = vec2(.5 + (v.x - uBaie[i].x - uPas.x * (m - .4)) / h * .86, .10 + (y - P.y) / h * .86); float n = float(i);
      vec2 cel = (vec2(mod(n, 4.), 3. - floor(n / 4.)) + clamp(r, .01, .99)) / 4.;
      vec3 piece = etalonner(pow(textureLod(tPieces, cel, max(uLod - .6, 0.)).rgb, vec3(2.2))) * mix(1., .6, sousEau);
      c = mix(c, piece * (2.4 + 1.5 * a) + vec3(.006, .026, .082) * (1. - a * .5), ouverte * mix(.93, .99, a));
    }
    #endif
    #ifdef MACHINES
    // chaque heure relevée sur le serveur est un battement : des impulsions courent le long des câbles jusqu'au cœur, qui s'allume
    float r = abs(uv.x - .5), cables = smoothstep(.215, .20, r) * smoothstep(.018, .03, r) * smoothstep(.36, .40, uv.y) * smoothstep(.82, .74, uv.y), impulsion = 0.;
    for (int i = 0; i < 6; i++) if (uPouls[i].y > .001) { float e = (r - mix(.225, .012, uPouls[i].x)) * 34.; impulsion += uPouls[i].y * exp(-e * e * (e > 0. ? .25 : 2.)); }
    k = mix(k, .24 + impulsion * 4.8, cables * smoothstep(.02, .2, nu));
    float coeur = exp(-pow(r / .030, 2.)) * (smoothstep(.34, .40, uv.y) * smoothstep(.62, .56, uv.y) + .7 * smoothstep(.02, .08, uv.y) * smoothstep(.33, .28, uv.y));
    k += coeur * (uCoeur * 2.1 - .62); c += vec3(.010, .050, .19) * uCoeur * (exp(-length((uv - vec2(.5, .48)) * vec2(1.78, 1.)) * 5.5) + .5 * exp(-length((uv - vec2(.5, .2)) * vec2(1.78, 1.)) * 7.));
    #endif
    #ifdef PASSERELLE
    // les deux rampes lumineuses envoient leurs impulsions jusqu'au bout de la passerelle, et la porte lointaine répond
    float z = .12 / max(uEau - uv.y, .02), rampe = smoothstep(.39, .37, uv.y) * smoothstep(.2, .45, nu);
    k += rampe * (.35 + 3. * pow(.5 + .5 * sin(z * 10. - uTemps * 2.2), 10.)); c *= mix(vec3(1.), vec3(.55, .85, 1.25), rampe);
    vec2 pl = (uv - vec2(.5, .512)) * vec2(1.78, 1.); float appel = .5 + .5 * sin(uTemps * .9);
    k += exp(-dot(pl, pl) * 2600.) * appel * 1.6; c += vec3(.010, .055, .19) * exp(-length(pl * vec2(1., 1.5)) * 13.) * (.25 + .55 * appel);
    #endif
    c *= max(k, .2) * uForce;

    #ifdef PROJECTION
    // la salle de projection projette : un vrai film sur la toile, en lumière bleue ; l'eau le reflète, et toute la salle vit de sa clarté
    if (uActeursDose > .002) {
      float dessous = step(v.y, uEau), ey = (mix(v.y, 2. * uEau - v.y, dessous) - .3667) / .2363, ex = (v.x - .5) / mix(.2532, .2480, ey) + .5;
      vec2 bords = smoothstep(vec2(-.002), vec2(.006), vec2(ex, ey)) * smoothstep(vec2(1.002), vec2(.994), vec2(ex, ey));
      float clarteFilm = (projete(vec2(.25, .3)) + projete(vec2(.75, .3)) + projete(vec2(.25, .7)) + projete(vec2(.75, .7)) + projete(vec2(.5))) * .2;
      float toile = bords.x * bords.y, l = projete(vec2(ex, ey)); vec2 loin = max(abs(vec2(ex, ey) - .5) - .5, 0.) * vec2(.45, .236);
      vec3 lumiere = l * mix(vec3(.10, .38, 1.), vec3(.72, .89, 1.), smoothstep(.06, .7, l)) * .95 + vec3(.0015, .008, .030);
      c = mix(c, c * .22 + lumiere, toile * uActeursDose * mix(1., .40 * exp(-(uEau - v.y) * 3.2), dessous));
      c += (vec3(.006, .030, .110) * exp(-length(loin) * 13.) + vec3(.0006, .003, .012)) * clarteFilm * 4. * (1. - toile) * uActeursDose * mix(1., .5, dessous);
    }
    #endif

    // un halo : les vraies lumières débordent, toujours en bleu
    vec3 h = vec3(0.); float L = uLod + 4.6; vec2 o = vec2(.011, .02);
    h += textureLod(tLieu, v, L).rgb * 2. + textureLod(tLieu, v + o, L).rgb + textureLod(tLieu, v - o, L).rgb + textureLod(tLieu, v + o * vec2(-1., 1.), L).rgb + textureLod(tLieu, v + o * vec2(1., -1.), L).rgb;
    h = etalonner(pow(h / 6., vec3(2.2))); c += max(h - .012, 0.) * vec3(.22, .6, 1.) * .5 * uForce;

    // une onde part d'un point et court sur l'architecture
    float lum = smoothstep(0., .3, c.b);
    for (int i = 0; i < 3; i++) if (uOnde[i].z < 1.) {
      float age = uOnde[i].z, d = length((uv - uOnde[i].xy) * vec2(1.78, 1.)) - age * 1.25, e = d * (d > 0. ? 13. : 4.5), w = exp(-e * e) * pow(1. - age, 1.5) * uOnde[i].w;
      c = c * (1. + 1.5 * w) + uTeinte[i] * w * (.006 + .22 * lum);
    }
    vec3 image = pellicule(c + vec3(.00063, .00126, .00336));

    #ifndef PROJECTION
    // ---- les personnages du projet, détourés, debout dans le lieu : plus près de nous que les murs, ils glissent donc davantage
    if (uActeursDose > .002) {
      vec2 a = (uFuite.xy + q0 * (1. - uAvance * uProf) + uPas * uProf - uActeurs.xy) / uActeurs.zw;
      if (a.x > 0. && a.x < 1. && a.y > 0. && a.y < 1.) {
        vec2 b = clamp(a, .004, .996); // l'image du haut porte les couleurs, celle du bas la silhouette
        vec3 col = texture(tActeurs, vec2(b.x, .5 + b.y * .5)).rgb; float masque = texture(tActeurs, vec2(b.x, b.y * .5)).r;
        float bord = smoothstep(0., .05, a.x) * smoothstep(1., .95, a.x) * smoothstep(0., .05, a.y) * smoothstep(1., .95, a.y) * uActeursDose;
        image = image * (1. - masque * bord) + max(col - .008, 0.) * bord;
      }
    }
    #endif
    #ifdef ROTONDE
    // franchir une porte : le battant s'efface, on avance, et l'arche grandit avec la salle qu'elle contient jusqu'à devenir la page qui suit
    //   uPage : où se trouve la salle à l'écran (milieu, largeur, hauteur) ; uSeuil : les bords de l'ouverture, puis ceux de l'arche, dans la salle
    //   uPassage : la porte, le battant (0 entrouvert, 1 effacé), l'arche (0 une arche, 1 tout l'écran), la finesse
    if (uPassage.x > .5) {
      vec2 r = (s - uPage.xy) / uPage.zw + .5; float z = uPassage.z, g = mix(uSeuil.z, -.03, z), d0 = mix(uSeuil.w, 1.03, z), haut = mix(.96, 1.03, z), bas = mix(.10, -.03, z);
      float l = (d0 - g) * .8889, rayon = mix(l, 0., z), x = (r.x - (g + d0) * .5) * 1.7778; vec2 b = vec2(abs(x) - (l - rayon), r.y - (haut - rayon));
      float d = max(length(max(b, 0.)) + min(max(b.x, b.y), 0.) - rayon, bas - r.y);
      d = max(d, max(mix(uSeuil.x, g - .1, uPassage.y) - r.x, r.x - mix(uSeuil.y, d0 + .1, uPassage.y)) * 1.7778);
      float px = d * uPage.w * uTaille.y;
      vec3 piece = pellicule((voir(tPassage, r, uPassage.w) + max(voir(tPassage, r, uPassage.w + 4.6) - .012, 0.) * vec3(.22, .6, 1.) * .5) * uClarte);
      image = mix(image * (1. - .45 * z), piece, smoothstep(1., -1., px)) + vec3(.10, .32, .85) * exp(-abs(px) / 9.) * .55 * (1. - z) * smoothstep(0., .15, uPassage.y);
    }
    #endif
    vec2 vg = (s - .5) * vec2(1.1, 1.); image *= smoothstep(1.02, .28, length(vg));
    image += (hasard(gl_FragCoord.xy + fract(uTemps) * 91.7) - .5) * .020;
    sortie = vec4(image, 1.) * uArrivee;
  }`;

// la poussière en suspension : des points à toutes les distances, qui dérivent et glissent avec le relief
const POUSSIERE = [`#version 300 es
  uniform vec4 uCadre, uFuite; uniform vec2 uPas, uTaille; uniform float uAvance, uTemps, uDoux; out float vA;
  float h(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
  void main() {
    float i = float(gl_VertexID) + 1., m = mix(.9, 3.6, h(i + .3) * h(i + 2.3));
    vec2 q = vec2(h(i + 1.7), h(i + 4.1)) + vec2((h(i + 5.) - .4) * .0045, h(i + 8.) * .0032) * uTemps + vec2(sin(uTemps * .21 * (.5 + h(i + 9.)) + i), cos(uTemps * .17 * (.5 + h(i + 3.)) + i * 2.)) * .012;
    q = (fract(q) - .5) * vec2(1.7, 1.25); vec2 e = (q - uPas * m) / max(1. - uAvance * m * .6, .3);
    vec2 s = (uFuite.xy + e - uCadre.xy) / uCadre.zw; gl_Position = vec4(s * 2., 0., 1.);
    float r = mix(1.1, 3.2, h(i + 6.)) * m * .8; gl_PointSize = r * uTaille.y / 700.;
    vA = uDoux * (.05 + .34 * pow(h(i + 11.), 4.)) * (.55 + .45 * sin(uTemps * (.4 + h(i + 12.)) + i * 3.)) / (1. + r * .16) * smoothstep(0., .12, abs(q.x) < .8 ? .8 - abs(q.x) : 0.);
  }`, `#version 300 es
  precision mediump float; in float vA; out vec4 sortie;
  void main() { float a = smoothstep(.5, .0, length(gl_PointCoord - .5)); sortie = vec4(vec3(.42, .72, 1.) * vA * a * a, 0.); }`];

const BLEU = [0.18, 0.5, 1]; // la couleur d'une onde, sauf demande contraire
const amortir = (dt, v) => 1 - Math.exp(-dt * v);

// le rectangle de la photographie (milieu, largeur, hauteur) qui remplit un bloc de W sur H
export function cadreDe({ x = 0.5, haut = 0.5 }, L, W, H, ratio = 16 / 9) {
  const r = W / H, w = r > ratio ? 1 : r / ratio, h = r > ratio ? ratio / r : 1;
  return { x: L.fuite[0] - (x - 0.5) * w, y: 1 - h / 2 - haut * (1 - h), w, h };
}

export async function creerRelief(hote, { lieu, mode = 'lieu', cadrer = () => ({}), force = LIEUX_PHOTO[lieu].force ?? 1, marche = 0.16, glisse = 1, deja = false, portes = null, baies = null, acteurs = null, projection = null, poussieres = 110, dossier = '/media' } = {}) {
  const L = LIEUX_PHOTO[lieu], toile = Object.assign(document.createElement('canvas'), { className: 'p-relief' });
  toile.setAttribute('aria-hidden', 'true');
  const gl = toile.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const etroit = innerWidth < 820, econome = Boolean(navigator.connection?.saveData);

  // ---- la photographie d'abord : sans elle, inutile de compiler quoi que ce soit
  const lire = async (url) => {
    const r = await fetch(url); if (!r.ok) throw new Error(url);
    return createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  };
  const texture = (unite, source, mips = true) => {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unite); gl.bindTexture(gl.TEXTURE_2D, t);
    if (source) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    if (mips) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    for (const c of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, c, gl.CLAMP_TO_EDGE);
    return t;
  };
  // les deux dessins se préparent dans la carte graphique pendant que la page reste libre ; on ne les interroge qu'une fois prêts
  const enParallele = gl.getExtension('KHR_parallel_shader_compile');
  const prets = async (p) => { if (enParallele) while (!gl.isContextLost() && !gl.getProgramParameter(p, enParallele.COMPLETION_STATUS_KHR)) await new Promise((r) => setTimeout(r, 30)); };
  const photo = await lire(`${dossier}/decors/${lieu}${etroit ? '-petit' : ''}.webp`);
  const atelier = async (sommet, fragment) => {
    const p = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, sommet], [gl.FRAGMENT_SHADER, fragment]]) { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(p, s); }
    gl.linkProgram(p); await prets(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s)).join('\n') || gl.getProgramInfoLog(p));
    const places = new Map();
    return { p, u: (nom) => { if (!places.has(nom)) places.set(nom, gl.getUniformLocation(p, nom)); return places.get(nom); } };
  };
  const [image, grains] = await Promise.all([atelier(SOMMET, IMAGE(mode)), poussieres ? atelier(...POUSSIERE) : null]);
  texture(0, photo); texture(1, null, false); texture(2, null, false); texture(3, null); texture(4, null);
  gl.useProgram(image.p);
  ['tLieu', 'tFilm', 'tActeurs', 'tPieces', 'tPassage'].forEach((n, i) => gl.uniform1i(image.u(n), i));
  gl.uniform4f(image.u('uFuite'), ...L.fuite); gl.uniform4f(image.u('uFond'), ...L.fond); gl.uniform1f(image.u('uEau'), L.eau);
  CLES_VIE.forEach((cles, i) => gl.uniform4f(image.u(i ? 'uVie2' : 'uVie'), ...cles.map((c) => L.vie?.[c] || 0)));
  if (portes) { gl.uniform4fv(image.u('uPorte'), portes.flat()); gl.uniform2fv(image.u('uBaie'), baies.flat()); }
  gl.bindVertexArray(gl.createVertexArray());

  // ---- le cadre : la photographie couvre le bloc, son cœur à la place demandée ; jamais sous le bas de l'image
  const cadre = { x: 0.5, y: 0.5, w: 1, h: 1 };
  let W = 1, H = 1, finesse = Math.min(devicePixelRatio, etroit ? 1.5 : 1.35);
  const puce = (() => { const e = gl.getExtension('WEBGL_debug_renderer_info'); return String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); })();
  if (/Intel.*(HD|UHD) Graphics|SwiftShader|Basic Render/i.test(puce)) finesse = Math.min(finesse, 1);
  function mesurer() {
    W = Math.max(1, hote.clientWidth); H = Math.max(1, hote.clientHeight);
    toile.width = Math.round(W * finesse); toile.height = Math.round(H * finesse);
    Object.assign(cadre, cadreDe(cadrer(W, H), L, W, H));
  }

  // ---- le film du lieu, et les personnages : des vidéos muettes, chargées après le reste de la page
  const ecran = (unite, url) => {
    const v = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'auto', src: url }), e = { v, pret: false, dose: 0, vu: -1 };
    v.addEventListener('playing', () => { e.pret = true; }, { once: true });
    v.play().catch(() => {});
    e.peindre = () => {
      if (!e.pret || v.readyState < 2 || v.currentTime === e.vu) return;
      e.vu = v.currentTime; gl.activeTexture(gl.TEXTURE0 + unite); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    };
    return e;
  };
  const montre = acteurs ?? projection, films = []; let film = null, scene = null, leger = econome;
  const lancerFilms = () => {
    if (leger || etroit) return;
    if (L.film) films.push(film = ecran(1, `${dossier}/lieux/${lieu}.mp4`));
    if (montre?.film) films.push(scene = ecran(2, montre.film));
  };
  let acteursPrets = false;
  if (montre && (acteurs || etroit || econome)) lire(montre.image).then((i) => { if (scene?.pret) return; gl.activeTexture(gl.TEXTURE2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); acteursPrets = true; }).catch(() => {});

  // ---- le visiteur : sa souris, son défilement, et un léger balancement quand il ne bouge plus
  const vise = { x: 0, y: 0, avance: 0 }, oeil = { x: 0, y: 0, avance: 0 }; let fige = false;
  let derniereVie = performance.now(), visible = true, arrivee = deja ? 1 : 0, doseActeurs = 0, t = Math.random() * 40, avant = 0, image_ = 0, vivant = true;
  const ondes = [0, 1, 2].map(() => [0.5, 0.5, 9, 0]), teintes = [0, 1, 2].map(() => BLEU); let prochaineOnde = 0;
  addEventListener('pointermove', (e) => { if (e.pointerType === 'touch' || fige) return; vise.x = (e.clientX / innerWidth - 0.5) * 2; vise.y = (0.5 - e.clientY / innerHeight) * 2; derniereVie = performance.now(); }, { passive: true });
  addEventListener('scroll', () => { derniereVie = performance.now(); }, { passive: true });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; films.forEach((f) => (visible ? f.v.play().catch(() => {}) : f.v.pause())); }, { rootMargin: '80px' }).observe(hote);
  new ResizeObserver(mesurer).observe(hote);
  document.addEventListener('visibilitychange', () => films.forEach((f) => (document.hidden ? f.v.pause() : f.v.play().catch(() => {}))));
  toile.addEventListener('webglcontextlost', (e) => { e.preventDefault(); vivant = false; toile.remove(); });

  // ---- si l'image saccade, on allège : d'abord la finesse, puis le film et la brume ; jamais le contenu
  let mesureTemps = 0, mesureImages = 0, repos = 2;
  function surveiller(dt) {
    if (dt > 0.2) return;
    if (repos > 0) { repos -= dt; mesureTemps = mesureImages = 0; return; }
    mesureTemps += dt; mesureImages++;
    if (mesureTemps < 2.2) return;
    const ips = mesureImages / mesureTemps; mesureTemps = mesureImages = 0;
    if (ips > 24 || (finesse <= 0.6 && leger)) return;
    if (finesse > 0.6) { finesse = Math.max(0.6, finesse * 0.8); mesurer(); } else { leger = true; films.forEach((f) => { f.v.pause(); f.v.removeAttribute('src'); }); films.length = 0; film = null; }
    repos = 1.5;
  }

  // où se trouve à l'écran un point de la photographie, compte tenu du relief (en pixels du bloc)
  function proche(x, y) {
    const [fx, fy, loin, sol] = L.fuite, [a, b, c, max] = L.fond, cote = Math.abs(x - fx) / a, large = Math.min(sol > 1.5 ? 1 + cote * cote : Math.max(1, cote), max), berge = -c * large;
    let q = y - fy, s = 0;
    if (q < berge) { if (sol > 0.5 && sol < 1.5) s = -q / c; else q = 2 * berge - q; }
    return Math.min(Math.max(large, q / b, s), max) - loin;
  }
  function versEcran(x, y) {
    const m = proche(x, y), k = Math.max(1 - etat.avance * m, 0.05), [fx, fy] = L.fuite;
    return { x: ((fx + (x - fx - etat.px * m) / k - cadre.x) / cadre.w + 0.5) * W, y: (0.5 - (fy + (y - fy - etat.py * m) / k - cadre.y) / cadre.h) * H, k: 1 / k / cadre.h * H };
  }

  const etat = { px: 0, py: 0, avance: 0 };
  const api = {
    hote, toile, cadre, vise, etat, proche, versEcran, mesurer,
    surImage: null, // appelé à chaque image : (dt, t, poser) ; poser(nom, ...valeurs) règle une valeur du dessin
    // une onde part du point (x, y) de la photographie
    frapper(x = 0.5, y = L.eau + 0.08, dose = 1, teinte = BLEU) { const i = prochaineOnde++ % 3; ondes[i] = [x, y, 0, dose]; teintes[i] = teinte; derniereVie = performance.now(); },
    // la salle s'immobilise sous la souris, le temps de viser quelque chose
    figer(oui) { fige = oui; if (oui) { vise.x = oeil.x; vise.y = oeil.y; } },
    async charger(unite, url) { const i = await lire(url); texture(unite, i); return i; },
    arreter() { vivant = false; films.forEach((f) => f.v.pause()); toile.remove(); },
  };
  const poser = (nom, ...v) => (v[0] instanceof Float32Array ? gl[`uniform${v[1] || 1}fv`](image.u(nom), v[0]) : gl[`uniform${v.length}f`](image.u(nom), ...v));

  function dessiner(maintenant) {
    if (!vivant) return;
    requestAnimationFrame(dessiner);
    const ecoule = Math.min((maintenant - avant) / 1000, 0.5);
    if (!visible || document.hidden) { avant = maintenant; return; }
    // au repos, trente images par seconde suffisent : la machine souffle
    if (maintenant - derniereVie > 2500 && ecoule < 0.030 && !api.vif) return;
    avant = maintenant; const dt = Math.min(ecoule, 0.05); t += dt;
    surveiller(ecoule);
    const a = amortir(dt, 2.6);
    oeil.x += (vise.x - oeil.x) * a; oeil.y += (vise.y - oeil.y) * a; oeil.avance += (vise.avance - oeil.avance) * amortir(dt, 3.2);
    etat.px = oeil.x * 0.020 * glisse + Math.sin(t * 0.23) * 0.0045 * glisse; etat.py = oeil.y * 0.007 + Math.cos(t * 0.19) * 0.0016; etat.avance = oeil.avance * marche + (1 - Math.cos(t * 0.11)) * 0.006;
    arrivee = Math.min(1, arrivee + dt / 1.5);
    gl.viewport(0, 0, toile.width, toile.height); gl.disable(gl.BLEND); gl.useProgram(image.p);
    film?.peindre(); scene?.peindre();
    if (film) film.dose = film.pret ? Math.min(1, film.dose + dt / 1.8) : 0;
    if (acteursPrets || scene?.pret) doseActeurs = Math.min(1, doseActeurs + dt / 1.2);
    poser('uTaille', toile.width, toile.height); poser('uCadre', cadre.x, cadre.y, cadre.w, cadre.h); poser('uPas', etat.px, etat.py); poser('uAvance', etat.avance);
    poser('uTemps', t); poser('uFilm', film ? film.dose * Number(L.film) : 0); poser('uForce', force); poser('uBrume', leger ? 0 : 1); poser('uArrivee', arrivee * arrivee * (3 - 2 * arrivee));
    poser('uLod', Math.max(0, Math.log2(photo.width * cadre.w / toile.width) - 0.35));
    poser('uActeursDose', montre ? doseActeurs : 0);
    if (acteurs) { const p = acteurs.placer(W, H, cadre, L); poser('uActeurs', p.x, p.y, p.w, p.h); poser('uProf', p.m ?? 1.5); }
    ondes.forEach((o, i) => { if (o[2] < 1) o[2] += dt / 1.9; poser(`uOnde[${i}]`, ...o); poser(`uTeinte[${i}]`, ...teintes[i]); });
    api.surImage?.(dt, t, poser);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (grains && !(leger && etroit)) {
      gl.useProgram(grains.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      gl.uniform4f(grains.u('uCadre'), cadre.x, cadre.y, cadre.w, cadre.h); gl.uniform4f(grains.u('uFuite'), ...L.fuite); gl.uniform2f(grains.u('uPas'), etat.px, etat.py);
      gl.uniform2f(grains.u('uTaille'), toile.width, toile.height); gl.uniform1f(grains.u('uAvance'), etat.avance); gl.uniform1f(grains.u('uTemps'), t); gl.uniform1f(grains.u('uDoux'), arrivee);
      gl.drawArrays(gl.POINTS, 0, etroit ? poussieres >> 1 : poussieres);
    }
    if (image_++ === 0) { hote.append(toile); hote.classList.add('vivant'); (window.requestIdleCallback ?? setTimeout)(lancerFilms, { timeout: 1500 }); }
  }
  mesurer(); requestAnimationFrame((m) => { avant = m; dessiner(m); });
  return api;
}
