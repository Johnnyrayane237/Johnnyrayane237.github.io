// La traduction des contenus : js/contenu.js, les dossiers et les équipes de robots sont écrits une seule fois, en français.
// Sur les pages /en/, chaque texte est remplacé par sa version anglaise, rangée dans js/en/dico.js par empreinte du texte français.
// Un texte français modifié perd donc sa traduction (il reste en français) : outils/traduire.mjs dresse alors la liste de ce qui manque.
import { EN } from './langue.js';

export function empreinte(s) {
  let a = 0x811c9dc5, b = 0x1b873593;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ c, 0x85ebca6b); b ^= b >>> 13; }
  return (a >>> 0).toString(36) + ((b >>> 0) % 46656).toString(36);
}
const DICO = EN ? (await import('./en/dico.js')).DICO : null;
// les champs qui ne se lisent pas à l'écran : noms internes, adresses, dates
const TELS_QUELS = new Set(['id', 'n', 'forme', 'f', 'url', 'href', 'type', 'nature', 'registre', 'deploiement', 'date', 'annee', 'email', 'telephone', 'telephoneLisible', 'linkedin', 'github', 'cv', 'flux', 'lumiere', 'entree', 'cote', 'role', 'alias']);
const estUnTexte = (s) => /[A-Za-zÀ-ÿ]/.test(s) && !/^[a-z][\w-]*$/.test(s) && !/^\d\w*-[\w:.+-]*$/.test(s); // ni identifiant de capture (14-encaisse-2…), ni date (2026-12-16T…)

// parcourt une structure et remplace chaque texte lisible ; « voir » sert à l'outil de traduction, pour en dresser la liste
export function parcourir(o, changer, cle = '', chiffrer = null) {
  if (typeof o === 'string') return estUnTexte(o) ? changer(o, cle) : chiffrer && !/[A-Za-zÀ-ÿ]/.test(o) ? chiffrer(o) : o;
  if (Array.isArray(o)) { for (let i = 0; i < o.length; i++) o[i] = parcourir(o[i], changer, cle, chiffrer); return o; }
  if (o && typeof o === 'object' && Object.getPrototypeOf(o) === Object.prototype) for (const k in o) if (!TELS_QUELS.has(k) || (k === 'role' && /[\sÀ-ÿA-Z]/.test(String(o[k])))) o[k] = parcourir(o[k], changer, k, chiffrer);
  return o;
}
// les nombres seuls n'ont pas de traduction, mais leur écriture change : « 42 239 € » devient « €42,239 », « 99,6 % » devient « 99.6% »
const nombreAnglais = (s) => {
  const t = s.replace(/(\d),(\d)/g, '$1.$2').replace(/(\d)[ \u00a0\u202f](?=\d{3}(?!\d))/g, '$1,').replace(/[ \u00a0\u202f]%/g, '%');
  return t.replace(/^([−-]?)([\d.,]+)[ \u00a0\u202f]([€$])$/, '$1$3$2');
};
export const trad = (o) => (DICO ? parcourir(o, (s) => DICO[empreinte(s)] ?? s, '', nombreAnglais) : o);
