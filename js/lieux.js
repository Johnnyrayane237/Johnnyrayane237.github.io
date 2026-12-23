// Les lieux de la Station Horizon : dix-huit photographies d'un observatoire imaginaire, remises en relief.
// Une photographie suffit, parce que sa perspective dit tout : le point où fuient ses lignes, et la place du mur du fond,
// donnent la distance de chaque pierre. Quand le visiteur se déplace, les premiers plans glissent donc plus vite que le fond,
// et les reflets dans l'eau suivent l'objet qu'ils reflètent, comme dans une vraie salle.
//   force : sa lumière (1 : telle que la photographie)
//   eau   : la ligne d'eau au fond de la salle (0 en bas de l'image, 1 en haut)
//   fuite : le point de fuite, puis « loin » (0 : salle fermée, 1 : ouverte sur l'infini), puis le sol (0 eau, 1 sec, 2 salle ronde)
//   fond  : le mur du fond vu de ce point : demi-largeur, hauteur au-dessus, hauteur au-dessous, et l'avancée des premiers plans
//   vie   : ce qui bouge en accord avec la scène — filets (énergie qui monte le long des arêtes), voix (vibre comme la voix en particules),
//           etoiles (scintillement), eau (rides), balai (le faisceau du radar), flux (courant d'e-mails),
//           scan (ligne de lecture), cases (des créneaux qui s'allument et s'éteignent)
//   film  : le lieu a son film en boucle (media/lieux) ; un nombre plus petit que 1 l'adoucit. Il ne contient QUE le mouvement — la brume, les rides, les poussières —,
//           rangé autour du gris moyen ; c'est la photographie qui donne le détail (préparé par horizon-univers/outils/mouvement.py)
export const LIEUX_PHOTO = {
  observatoire: { nom: 'La grande nef', force: 1, eau: 0.272, fuite: [0.5, 0.33, 0, 0], fond: [0.30, 0.60, 0.055, 1.9], film: true, vie: { filets: 0.8, eau: 1 } },
  veille: { nom: 'La salle de veille', force: 1, eau: 0.325, fuite: [0.5, 0.38, 0.3, 0], fond: [0.24, 0.42, 0.055, 2.1], film: true, vie: { filets: 0.4, eau: 1, balai: 1 } },
  lentilles: { nom: 'La galerie des lentilles', force: 0.8, eau: 0.333, fuite: [0.5, 0.375, 0, 0], fond: [0.13, 0.50, 0.042, 3], film: true, vie: { filets: 0.4, eau: 1, scan: 0.7 } },
  lanternes: { nom: 'Le hall des lanternes', force: 0.9, eau: 0.333, fuite: [0.5, 0.405, 0, 0], fond: [0.13, 0.45, 0.072, 2.8], film: true, vie: { filets: 0.3, eau: 1, scan: 0.3 } },
  ondes: { nom: 'La chambre des ondes', force: 0.9, eau: 0.39, fuite: [0.5, 0.44, 0, 0], fond: [0.15, 0.45, 0.05, 2.8], film: true, vie: { voix: 0.8, eau: 1 } },
  standard: { nom: 'Le grand standard', force: 0.95, eau: 0.285, fuite: [0.5, 0.315, 0, 0], fond: [0.20, 0.60, 0.03, 2.4], film: true, vie: { voix: 0.6, filets: 0.5, eau: 1 } },
  heures: { nom: 'La salle des heures', force: 0.9, eau: 0.306, fuite: [0.5, 0.36, 0, 0], fond: [0.11, 0.60, 0.054, 3], film: true, vie: { cases: 1, eau: 1 } },
  plans: { nom: 'La salle des plans', force: 0.9, eau: 0.335, fuite: [0.5, 0.41, 0, 0], fond: [0.18, 0.45, 0.075, 2.6], film: true, vie: { scan: 0.8, filets: 0.3, eau: 1 } },
  aiguillage: { nom: "L'aiguillage", force: 0.75, eau: 0.365, fuite: [0.5, 0.41, 0, 0], fond: [0.12, 0.40, 0.045, 3], film: true, vie: { flux: 0.8, eau: 1 } },
  colonnes: { nom: 'La salle des colonnes', force: 0.9, eau: 0.315, fuite: [0.5, 0.36, 0, 0], fond: [0.12, 0.50, 0.045, 3], film: true, vie: { filets: 0.8, eau: 1 } },
  mecanismes: { nom: 'La salle des mécanismes', force: 0.85, eau: 0.29, fuite: [0.5, 0.36, 0, 0], fond: [0.17, 0.55, 0.07, 2.6], film: true, vie: { filets: 0.4, eau: 1 } },
  planetarium: { nom: 'Le planétarium', force: 1.05, eau: 0.336, fuite: [0.5, 0.36, 0.9, 0], fond: [0.20, 0.60, 0.024, 2.4], film: true, vie: { etoiles: 0.8, eau: 1 } },
  fenetres: { nom: 'La galerie des fenêtres', force: 0.8, eau: 0.348, fuite: [0.5, 0.40, 0, 0], fond: [0.10, 0.45, 0.052, 3], film: true, vie: { filets: 0.6, eau: 1 } },
  projection: { nom: 'La salle de projection', force: 0.8, eau: 0.333, fuite: [0.5, 0.40, 0, 0], fond: [0.20, 0.50, 0.067, 2.4], film: true, vie: { scan: 0.4, filets: 0.3, eau: 1 } },
  terrasse: { nom: 'La grande terrasse', force: 1.05, eau: 0.292, fuite: [0.5, 0.367, 1, 1], fond: [0.30, 0.90, 0.075, 2.2], film: true, vie: { etoiles: 0.4, eau: 0 } },
  rotonde: { nom: 'La rotonde aux treize portes', force: 1.05, eau: 0.364, fuite: [0.5, 0.395, 0, 2], fond: [0.4385, 0.62, 0.031, 2.3], film: 0.55, vie: { eau: 1 } },
  machines: { nom: 'La salle des machines', force: 0.95, eau: 0.335, fuite: [0.5, 0.355, 0, 0], fond: [0.20, 0.55, 0.02, 2.4], film: true, vie: { filets: 0.5, eau: 1 } },
  passerelle: { nom: 'La passerelle', force: 1.2, eau: 0.494, fuite: [0.5, 0.494, 1, 1], fond: [0.30, 0.90, 0.10, 3], film: true, vie: { etoiles: 0.9, eau: 1 } },
};

// le lieu de chaque projet, pour les pages de lecture (dans la Salle 3D et le film, c'est js/decor.js qui distribue les pièces)
export const LIEU_DU_PROJET = {
  encaisse: 'observatoire', radar: 'veille', eclaireur: 'lentilles', guichet: 'lanternes', doublage: 'ondes', standardiste: 'standard', sms: 'heures', devis: 'plans',
  aiguilleur: 'aiguillage', rapport: 'colonnes', doublons: 'mecanismes', atelier: 'planetarium', sites: 'fenetres', films: 'projection',
};

export const CLES_VIE = [['filets', 'voix', 'etoiles', 'eau'], ['balai', 'flux', 'scan', 'cases']];

// ---- le même calcul pour la Salle 3D, le film et les pages : la proximité d'un point de l'image
// 1 au mur du fond, davantage en venant vers nous, 0 à l'infini
export const RELIEF = /* glsl */`
  float proche(vec2 uv, vec4 fuite, vec4 fond) {
    vec2 q = uv - fuite.xy; float cote = abs(q.x) / fond.x, large = min(fuite.w > 1.5 ? 1. + cote * cote : max(1., cote), fond.w);
    float berge = -fond.z * large, y = q.y, sol = 0.;
    if (q.y < berge) { if (fuite.w > .5 && fuite.w < 1.5) sol = -q.y / fond.z; else y = 2. * berge - q.y; } // l'eau : la distance de ce qu'elle reflète
    return min(max(large, max(y / fond.y, sol)), fond.w) - fuite.z;
  }
  // l'étalonnage du site : des clairs d'un bleu franc, des ombres de nuit ; jamais de gris ni de violet
  vec3 etalonner(vec3 c) {
    c = max(vec3(0.), mix(vec3(dot(c, vec3(.2, .6, .2))), c, 1.45)) * vec3(.8, .98, 1.16); c.r = min(c.r, c.g * .72);
    return mix(c, vec3(.3, .6, 1.) * c.b, .8 * smoothstep(.25, .8, c.b));
  }
  // la photographie, et par-dessus elle le mouvement de son film : l'image reste nette, le lieu respire.
  // « doux » : la même photographie, floue ; elle prend la place du détail là où quelque chose passe devant
  vec3 filmer(vec3 c, vec3 doux, vec3 film, float k) {
    vec3 q = film * 2. - 1.004, d = sign(q) * max(q * q - .0012, 0.); float f = max(abs(d.r), max(abs(d.g), abs(d.b)));
    d *= mix(vec3(1.), vec3(.74, .92, 1.10), step(0., d.g)); // ce qui s'éclaire en bougeant (la brume) reste dans les bleus du site
    return mix(c, doux, smoothstep(.07, .24, f) * k * .9) + d * k;
  }
  // la vie du lieu ne lit que la photographie (sa clarté après étalonnage) : la brume du film est claire elle aussi, et y dessinerait des carrés
  float clarte(vec3 photo) { return max(dot(pow(photo, vec3(2.2)), vec3(-.104, -.313, 1.578)), 0.); }
  // l'énergie qui monte le long des arêtes : treize filets, chacun à son heure, qui s'éteignent en douceur sur leurs bords
  float filets(float x, float y, float t) { float n = x * 13., f = fract(n); return pow(.5 + .5 * sin(y * 8. - t * 1.15 + floor(n) * 2.4), 9.) * smoothstep(0., .24, f) * smoothstep(1., .76, f); }
  float hasard(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float bruit(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hasard(i), hasard(i + vec2(1., 0.)), f.x), mix(hasard(i + vec2(0., 1.)), hasard(i + 1.), f.x), f.y); }
  float brume(vec2 p) { return bruit(p) * .55 + bruit(p * 2.1 + 7.3) * .30 + bruit(p * 4.3 + 1.9) * .15; }
`;
