// Le contenu d'un dossier de projet, en HTML. Un seul module pour deux usages :
// - « film » : le dossier qui s'ouvre par-dessus sa salle 3D (js/dossier.js) ;
// - « page » : la vraie page du projet, /projets/<id>/, lisible par Google et sans 3D (outils/generer-pages.mjs).
// Aucun accès au navigateur ici : le même code tourne dans la page et dans Node.
import { DOSSIERS } from './dossiers-donnees.js';
import { PLANS, WORKFLOWS, FILMS, SITES, CONTACT } from './contenu.js';
import { ACTIVITE } from './activite-n8n.js';

export const ORDRE_DOSSIERS = PLANS.filter((p) => DOSSIERS[p.id]).map((p) => p.id);
export const NATURE = { auto: 'Règle écrite en code', ia: 'Assistée par une IA', humain: 'Une personne décide' };
export const NATURE_COURTE = { auto: 'Code', ia: 'IA', humain: 'Humain' };

export const ech = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const deux = (n) => String(n).padStart(2, '0');
export const dateFr = (iso) => (iso ? new Date(`${iso}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '');

// les preuves que la salle montre déjà : workflows n8n, films, liens publics
export function preuvesDeLaSalle(id) {
  const plan = PLANS.find((p) => p.id === id), actions = plan.panneau?.actions ?? [];
  const workflows = id === 'atelier' ? WORKFLOWS.map((w) => w[0]) : actions.filter((a) => a.type === 'preuves').flatMap((a) => a.liste);
  const films = id === 'films' ? FILMS : actions.filter((a) => a.type === 'film').map((a) => FILMS.find((f) => f.f === a.f)).filter(Boolean);
  const liens = [...DOSSIERS[id].liens.map((l) => [l.libelle, l.url]), ...actions.filter((a) => a.type === 'lien').map((a) => [a.t.replace(' ↗', ''), a.href])];
  if (id === 'sites') SITES.forEach(([, nom, url]) => liens.push([nom, `https://${url}`]));
  const vus = new Set();
  return { workflows: [...new Set(workflows)], films, liens: liens.filter(([, u]) => !vus.has(u) && vus.add(u)) };
}

function etapes(d) {
  let moment = null;
  return d.etapes.map((e, i) => {
    const groupe = e.moment !== moment ? `<li class="d-moment mono d-revele">${ech(e.moment)}</li>` : '';
    moment = e.moment;
    return `${groupe}<li class="d-etape d-revele" data-i="${i}" data-nature="${e.nature}">
      <span class="d-noeud" aria-hidden="true"></span>
      <p class="d-etape-tete mono"><span>Étape ${deux(i + 1)}</span><b class="d-nature">${NATURE[e.nature] ?? ''}</b></p>
      <h3>${ech(e.titre)}</h3>
      <p class="d-role">${ech(e.role)}</p>
      ${e.garde ? `<p class="d-garde"><b class="mono">Garde-fou</b>${ech(e.garde)}</p>` : ''}
      ${e.outils.length ? `<p class="d-puces">${e.outils.map((o) => `<span>${ech(o)}</span>`).join('')}</p>` : ''}
    </li>`;
  }).join('');
}

// les chiffres du dossier ; une salle en plein écran n'a plus de panneau : ses chiffres passent ici
// ------------------------------------------------ le pouls réel du serveur (relevé n8n en lecture seule)
// Seulement des comptes : aucun contenu d'exécution, aucun client. Le relevé se refait avec outils/releve-n8n.mjs.
const PARIS = { timeZone: 'Europe/Paris' };
const fmt = (o) => new Intl.DateTimeFormat('fr-FR', { ...PARIS, ...o });
// espace insécable ordinaire : les polices du site n'ont pas l'espace fine que donne toLocaleString
export const nombreFr = (n) => Number(n).toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0');
const virgule = (x) => String(x).replace('.', ',');
const hhmm = (d) => { const p = fmt({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d); return `${p.find((x) => x.type === 'hour').value} h ${p.find((x) => x.type === 'minute').value}`; };
export const dateDuReleve = () => { const d = new Date(ACTIVITE.date); return `${fmt({ day: 'numeric', month: 'long', year: 'numeric' }).format(d)} à ${hhmm(d)}`; };
const FAMILLE_DU_DOSSIER = { radar: 'radar', eclaireur: 'eclaireur', encaisse: 'encaisse', standardiste: 'standardiste', sms: 'sms', devis: 'devis', rapport: 'rapport', aiguilleur: 'aiguilleur', doublons: 'doublons', atelier: '*' };
export function activiteDuDossier(id) {
  const cle = FAMILLE_DU_DOSSIER[id];
  const f = cle === '*' ? { nom: 'Tout le serveur', ...ACTIVITE.total } : ACTIVITE.familles[cle];
  return f && f.fenetre > 0 ? f : null;
}
export const dureeFenetre = () => { const H = ACTIVITE.heuresCouvertes; return H % 24 === 0 ? `${H / 24} jours` : `${H} heures`; };
// le graphique : une barre par heure, des pointillés à chaque minuit (heure de Paris)
export function svgPouls(f, { jours = true, classe = 'd-pouls-graphe' } = {}) {
  const H = ACTIVITE.heuresCouvertes, v = f.heures.slice(-H), max = Math.max(1, ...v), HEURE = 3600000, fin = new Date(ACTIVITE.date).getTime();
  const debut = (i) => fin - (H - i) * HEURE, heureDe = fmt({ hour: '2-digit', hourCycle: 'h23' });
  const minuits = [];
  for (let i = 1; i < H; i++) if (Number(heureDe.formatToParts(debut(i)).find((x) => x.type === 'hour').value) === 0) minuits.push(i);
  const barres = v.map((n, i) => { const h = n ? 3 + 37 * Math.sqrt(n / max) : 0.9; return `<rect style="--i:${i}" x="${(i + 0.16).toFixed(2)}" y="${(40 - h).toFixed(2)}" width=".68" height="${h.toFixed(2)}"${n ? '' : ' class="vide"'}/>`; }).join('');
  const lignes = minuits.map((i) => `<line x1="${i}" x2="${i}" y1="-2" y2="40"/>`).join('');
  const bornes = [0, ...minuits, H], jourDe = fmt({ weekday: 'short', day: 'numeric' });
  const etiquettes = jours ? bornes.slice(0, -1).map((a, k) => (bornes[k + 1] - a >= 9 ? `<span style="left:${(((a + bornes[k + 1]) / 2 / H) * 100).toFixed(2)}%">${jourDe.format(debut(a) + HEURE / 2)}</span>` : '')).join('') : '';
  const total = v.reduce((a, b) => a + b, 0);
  return `<figure class="${classe}"><svg viewBox="0 0 ${H} 40" preserveAspectRatio="none" role="img" aria-label="${nombreFr(total)} exécutions sur ${dureeFenetre()}, heure par heure">${lignes}${barres}</svg>${jours ? `<div class="d-pouls-jours mono" aria-hidden="true">${etiquettes}</div>` : ''}</figure>`;
}
export function htmlPouls(f, { serveur = false } = {}) {
  const s = (n) => (n > 1 ? 's' : ''), derniere = new Date(f.derniere);
  const cases = [
    [nombreFr(f.fenetre), `exécutions en ${dureeFenetre()}`, true],
    [f.reussiteFenetre == null ? '—' : `${virgule(f.reussiteFenetre)} %`, 'réussies', true],
    [`${f.actifs}`, `workflow${s(f.actifs)} actif${s(f.actifs)} sur ${f.workflows}`, true],
    [`<span>${fmt({ day: 'numeric', month: 'short' }).format(derniere)}</span><span>${hhmm(derniere)}</span>`, 'dernière exécution relevée', false],
  ];
  return `<p class="d-petit mono d-revele">${serveur ? 'Tous les projets du serveur' : ech(f.nom)} · relevé du ${dateDuReleve()} · lecture seule</p>
    <div class="d-pouls-chiffres d-revele">${cases.map(([v, l, b]) => `<div><b${b ? ' data-chiffre' : ' class="d-pouls-date"'}>${b ? ech(v) : v}</b><span>${ech(l)}</span></div>`).join('')}</div>
    <div class="d-revele">${svgPouls(f)}</div>
    <p class="d-pouls-note d-revele">Une barre = une heure. Ce relevé ne lit que des comptes, jamais le contenu des exécutions ni les données des clients. n8n ne garde que ses 10 000 dernières exécutions : la fenêtre couvre donc les ${dureeFenetre()} qui précèdent le relevé.</p>`;
}

export function chiffresDuDossier(id) {
  const d = DOSSIERS[id], plan = PLANS.find((p) => p.id === id), salle = plan.panneau?.pleinEcran ? plan.panneau : null;
  return salle ? [...salle.chiffres, ...d.chiffres.filter(([, s]) => !salle.chiffres.some(([, s2]) => s2 === s))] : d.chiffres;
}

export function htmlDossier(id, { mode = 'film' } = {}) {
  const page = mode === 'page';
  const d = DOSSIERS[id], plan = PLANS.find((p) => p.id === id), n = ORDRE_DOSSIERS.indexOf(id);
  const { workflows, films, liens } = preuvesDeLaSalle(id);
  const statuts = [d.maturite, d.deploiement === 'en-service' ? 'En service' : null, d.annee].filter(Boolean);
  const salle = plan.panneau?.pleinEcran ? plan.panneau : null;
  const chiffres = chiffresDuDossier(id);
  const media = page ? '/media' : 'media';
  const colonne = (titre, liste, classe) => (liste?.length ? `<div class="d-col ${classe}"><p class="mono">${titre}</p><ul>${liste.map((x) => `<li>${ech(x)}</li>`).join('')}</ul></div>` : '');

  // les sections présentes dans ce dossier, numérotées dans l'ordre
  const sections = [];
  const ajouter = (nom, contenu, titre = '', classe = '') => sections.push({ nom, contenu, titre, classe });
  ajouter('Le problème', `<p class="d-grand d-revele">${ech(d.probleme)}</p>`);
  ajouter('Comment ça marche', `<p class="d-legende mono d-revele"><span data-nature="auto">${NATURE.auto}</span><span data-nature="ia">${NATURE.ia}</span><span data-nature="humain">${NATURE.humain}</span></p>
    <ol class="d-etapes">${etapes(d)}</ol>`, `La boîte noire, <em>étape par étape.</em>`, 'd-section-etapes');
  if (d.fonctionnalites.length || d.construit.length) ajouter('Ce qui est construit', `
    ${d.fonctionnalites.length ? `<div class="d-cartes">${d.fonctionnalites.map(([t, x]) => `<div class="d-carte d-revele"><h3>${ech(t)}</h3><p>${ech(x)}</p></div>`).join('')}</div>` : ''}
    ${d.construit.length ? `<ul class="d-liste">${d.construit.map((x) => `<li class="d-revele">${ech(x)}</li>`).join('')}</ul>` : ''}`, `Ce qui existe <em>vraiment.</em>`);
  if (d.etat) ajouter('L\'état réel', `<div class="d-etat">${colonne('Terminé', d.etat.termine, 'd-termine d-revele')}${colonne('Testé', d.etat.teste, 'd-teste d-revele')}${colonne('Déployé', d.etat.deploye, 'd-deploye d-revele')}${colonne('Pas encore', d.etat.pasEncore, 'd-pas-encore d-revele')}</div>`,
    `Au ${dateFr(d.etat.date)}, <em>sans arrondir.</em>`);
  const activite = activiteDuDossier(id);
  if (activite) ajouter('Le pouls réel', htmlPouls(activite, { serveur: id === 'atelier' }), `Le serveur, <em>relevé en vrai.</em>`, 'd-section-pouls');
  if (d.incidents.length) ajouter('Ce qui a cassé', `<div class="d-incidents">${d.incidents.map((x) => `<details class="d-incident d-revele">
      <summary><span class="mono">${dateFr(x.date)}</span><b class="mono ${x.statut === 'corrige' ? 'corrige' : 'ouvert'}">${x.statut === 'corrige' ? 'Corrigé' : 'Ouvert'}</b><h3>${ech(x.titre)}</h3></summary>
      <dl>${[['Le problème', x.probleme], ['La cause', x.cause], ['L\'impact', x.impact], ['La correction', x.correction], ['Ce que j\'en ai appris', x.apprentissage], ['Pour que ça ne revienne pas', x.prevention]].filter(([, v]) => v).map(([k, v]) => `<dt class="mono">${k}</dt><dd>${ech(v)}</dd>`).join('')}</dl>
    </details>`).join('')}</div>`, `Ce qui a cassé, <em>et ce que j'en ai appris.</em>`);
  if (d.outils.length) ajouter('Sous le capot', `<ul class="d-outils">${d.outils.map((o) => `<li class="d-revele"><b>${ech(o.nom)}</b><span>${ech(o.role)}</span><i class="mono">${ech(o.statut)}</i></li>`).join('')}</ul>`, `Les outils, <em>et leur rôle.</em>`);
  if (workflows.length || films.length || liens.length) {
    const vignette = (f, j) => {
      const w = WORKFLOWS.find((x) => x[0] === f), img = `<img src="${media}/n8n/${f}.jpg" alt="${ech(w?.[1] ?? f)}" loading="lazy" decoding="async"><span>${ech(w?.[1] ?? f)}</span>`;
      return page ? `<a class="d-revele" href="${media}/n8n-hd/${f}.jpg" data-image="${j}">${img}</a>` : `<button type="button" class="d-revele" data-galerie="${j}">${img}</button>`;
    };
    const film = (f) => (page
      ? `<a class="d-revele" href="${media}/films/${f.f}.mp4" data-video><b>▶ ${ech(f.t)}</b><span>${ech(f.d)}</span></a>`
      : `<button type="button" class="d-revele" data-film-f="${f.f}"><b>▶ ${ech(f.t)}</b><span>${ech(f.d)}</span></button>`);
    ajouter('Les preuves', `
    ${workflows.length ? `<p class="d-petit mono d-revele">${workflows.length} capture${workflows.length > 1 ? 's' : ''} de workflow${workflows.length > 1 ? 's' : ''} n8n réel${workflows.length > 1 ? 's' : ''} · cliquez pour ouvrir en grand</p>
      <div class="d-vignettes">${workflows.map(vignette).join('')}</div>` : ''}
    ${films.length ? `<div class="d-films">${films.map(film).join('')}</div>` : ''}
    ${liens.length ? `<p class="d-liens d-revele">${liens.map(([t, u]) => `<a class="bouton fantome" href="${ech(u)}" target="_blank" rel="noopener">${ech(t)} ↗</a>`).join('')}</p>` : ''}`, `À voir <em>de vos yeux.</em>`);
  }
  if (d.suite.length) ajouter('La suite', `<ol class="d-suite">${d.suite.map((x) => `<li class="d-revele">${ech(x)}</li>`).join('')}</ol>`, `Ce qui <em>vient ensuite.</em>`);

  const idPrec = ORDRE_DOSSIERS[(n - 1 + ORDRE_DOSSIERS.length) % ORDRE_DOSSIERS.length], idSuiv = ORDRE_DOSSIERS[(n + 1) % ORDRE_DOSSIERS.length];
  const voisin = (idV, sens, libelle) => (page
    ? `<a href="/projets/${idV}/"><span class="mono">${libelle}</span><b>${ech(DOSSIERS[idV].titre)}</b></a>`
    : `<button type="button" data-dossier-voisin="${sens}"><span class="mono">${libelle}</span><b>${ech(DOSSIERS[idV].titre)}</b></button>`);
  const sommaire = sections.map((s, k) => (page
    ? `<a href="#d-s${k}"><b>${deux(k + 1)}</b>${s.nom}</a>`
    : `<button type="button" data-section="${k}"><b>${deux(k + 1)}</b>${s.nom}</button>`)).join('');
  return `
  <header class="d-tete">
    <p class="d-sur mono"><span>Dossier ${deux(n + 1)} / ${deux(ORDRE_DOSSIERS.length)}</span><span>${ech(plan.chapitre)}</span></p>
    <h1 class="d-titre">${ech(d.titre)}</h1>
    <p class="d-sous">${ech(d.sousTitre)}</p>
    <p class="d-statuts mono">${statuts.map((s, i) => `<span class="${i === 0 ? 'fort' : ''}">${ech(s)}</span>`).join('')}</p>
    ${salle ? `<p class="d-accroche">${salle.titre}</p>` : ''}
    <p class="d-resume">${ech(d.resume)}${salle ? `<br><br>${salle.texte}` : ''}</p>
    <div class="d-chiffres">${chiffres.map(([v, s]) => `<div><b data-chiffre>${ech(v)}</b><span>${ech(s)}</span></div>`).join('')}</div>
    <nav class="d-sommaire mono" aria-label="Sommaire du dossier">${sommaire}</nav>
  </header>
  ${sections.map((s, k) => `<section class="d-section ${s.classe}" id="d-s${k}">
    <p class="d-num mono d-revele"><b>${deux(k + 1)}</b>${s.nom}</p>
    ${s.titre ? `<h2 class="d-revele">${s.titre}</h2>` : ''}
    ${s.contenu}
  </section>`).join('')}
  <footer class="d-pied">
    <p class="d-note">Chaque fait vient du registre du portfolio en ligne et renvoie à ses preuves. Quand un projet tourne pour une entreprise fictive, le dossier le dit.</p>
    <div class="d-nav">${voisin(idPrec, -1, '← Dossier précédent')}${voisin(idSuiv, 1, 'Dossier suivant →')}</div>
    <div class="actions"><a class="bouton" href="mailto:${CONTACT.email}">Me confier une tâche</a>${page
      ? `<a class="bouton fantome" href="/#dossier/${id}">Voir ce projet dans le film 3D</a>`
      : `<a class="bouton fantome" href="/projets/${id}/">Page du projet · lien à partager</a><button type="button" class="bouton fantome" data-fermer-dossier>Retour au film</button>`}</div>
  </footer>`;
}
