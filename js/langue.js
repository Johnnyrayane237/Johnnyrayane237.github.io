// Les deux langues du site. Le français est la langue d'écriture ; l'anglais vit sous /en/.
//   tr('texte français', 'English text') : le bon des deux, là où l'interface écrit quelque chose ;
//   adresse('/projets/radar/')           : la même page, dans la langue du visiteur.
// Les contenus (plans du film, dossiers, équipes) sont traduits par js/traduction.js.
export const LANGUE = globalThis.document ? (document.documentElement.lang || 'fr') : (globalThis.process?.env.HORIZON_LANGUE ?? 'fr');
export const EN = LANGUE === 'en';
export const LOCALE = EN ? 'en-GB' : 'fr-FR';
export const tr = EN ? (fr, en) => en : (fr) => fr;

const PAGES = { '/': '/en/', '/projets/': '/en/projects/', '/a-propos/': '/en/about/', '/contact/': '/en/contact/', '/mentions-legales/': '/en/legal/', '/salle-3d.html': '/en/3d-room.html' };
export function adresseEn(chemin) {
  const [, page, reste] = /^([^?#]*)(.*)$/.exec(chemin);
  if (PAGES[page]) return PAGES[page] + reste;
  return page.startsWith('/projets/') ? `/en/projects/${page.slice(9)}${reste}` : chemin;
}
export const adresse = EN ? adresseEn : (chemin) => chemin;
// les nombres : « 8 426 » et « 96,5 » en français, « 8,426 » et « 96.5 » en anglais
// (espace insécable ordinaire : les polices du site n'ont pas l'espace fine que donne toLocaleString)
export const nombre = (n) => Number(n).toLocaleString(LOCALE).replace(/ /g, ' ');
export const decimale = (x) => (EN ? String(x) : String(x).replace('.', ','));
