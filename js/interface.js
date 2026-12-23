// L'interface autour du film : panneaux de texte de chaque salle, fil en direct, frise des chapitres,
// habillage caméra, cartons, visionneuse (workflows, films), lecture recruteur et curseur.
import { PLANS, CONTACT, WORKFLOWS, FILMS, SITES, RECRUTEUR, CAPTURE } from './contenu.js';
import { DOSSIERS } from './dossiers-donnees.js';
import { activiteDuDossier, svgPouls, nombreFr, dureeFenetre } from './dossier-html.js';
import { ACTIVITE } from './activite-n8n.js';
import { LOCALE, tr, adresse, decimale } from './langue.js';
import { foyer } from './foyer.js';
import { htmlAccueil } from './accueil.js';

const $ = (s) => document.querySelector(s);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const lisse = (x) => x * x * (3 - 2 * x);
const CIBLES_RECRUTEUR = ['encaisse', 'radar', 'eclaireur', 'guichet', 'aiguilleur', 'doublons', 'rapport', 'standardiste', 'doublage'];

function htmlAction(a) {
  const c = `bouton${a.fantome ? ' fantome' : ''}`;
  if (a.type === 'lien') return `<a class="${c}" href="${a.href}" target="_blank" rel="noopener">${a.t}</a>`;
  if (a.type === 'preuves') return `<button class="${c}" data-preuves="${a.liste.join(',')}">${a.t}</button>`;
  if (a.type === 'film') return `<button class="${c}" data-film-f="${a.f}">${a.t}</button>`;
  if (a.type === 'filmAuto') return `<button class="${c}" data-film-auto>${a.t}</button>`;
  if (a.type === 'recruteur') return `<button class="${c}" data-recruteur>${a.t}</button>`;
  return '';
}
const htmlPied = () => `<p class="liens-pied mono"><a href="${adresse('/projets/')}">${tr('Tous les projets, sans 3D', 'All projects, without 3D')}</a><span aria-hidden="true">·</span><a href="${adresse('/a-propos/')}">${tr('Qui suis-je', 'About me')}</a><span aria-hidden="true">·</span><a href="${adresse('/mentions-legales/')}">${tr('Mentions légales', 'Legal notice')}</a></p>`;
const htmlContact = () => `<div class="actions contact">
  <a class="bouton" href="${adresse('/contact/')}">${tr('Me confier une tâche', 'Give me a task')}</a>
  <a class="bouton fantome" href="mailto:${CONTACT.email}">${tr('Écrire un e-mail', 'Send an e-mail')}</a>
  <a class="bouton fantome" href="tel:${CONTACT.telephone}">${CONTACT.telephoneLisible}</a>
  <a class="bouton fantome" href="${CONTACT.linkedin}" target="_blank" rel="noopener">LinkedIn ↗</a>
  <a class="bouton fantome" href="${CONTACT.github}" target="_blank" rel="noopener">GitHub ↗</a>
  <a class="bouton fantome" href="${CONTACT.cv}" download>${tr('Télécharger le CV', 'Download my CV (in French)')}</a>
</div>
${htmlPied()}`;

// au doigt, on touche : on ne clique pas
const geste = (t) => (matchMedia('(pointer: coarse)').matches ? t.replaceAll('Cliquez sur', 'Touchez').replace(/\bClick (?=an? )/g, 'Tap ') : t);
function htmlPanneau({ id, panneau: p }) {
  const dossier = DOSSIERS[id] ? `<button class="bouton bouton-dossier" data-dossier="${id}">${tr('Ouvrir le dossier complet', 'Open the full case study')} <i aria-hidden="true">→</i></button>` : '';
  // salle en plein écran : un simple bandeau en bas, le texte complet est dans le dossier
  if (p.pleinEcran) {
    return `<p class="sur mono"><span class="pastille"></span>${p.sur}</p><p class="consigne">${geste(p.consigne)}</p>
      <div class="actions">${dossier}${id === 'atelier' ? `<button class="bouton fantome" data-preuves="${WORKFLOWS.map((w) => w[0]).join(',')}">${tr('Voir les 21 workflows en grand', 'See all 21 workflows full size')}</button>` : ''}</div>`;
  }
  let h = `<p class="sur mono">${p.sur}</p>`;
  h += p.h1 ? `<h1 class="titre">${p.titre}</h1>` : `<h2 class="titre-2${p.grand ? ' grand' : ''}">${p.titre}</h2>`;
  if (p.texte) h += `<p class="${p.h1 ? 'chapeau' : 'texte'}">${p.texte}</p>`;
  if (p.trois) h += `<div class="trois mono"><button data-aller="encaisse"><b>01</b> ${tr('Automatisation & IA', 'Automation & AI')}</button><button data-aller="sites"><b>02</b> ${tr('Sites web', 'Websites')}</button><button data-aller="films"><b>03</b> ${tr('Films publicitaires', 'Commercials')}</button></div>`;
  if (p.chiffres) h += `<div class="chiffres">${p.chiffres.map(([b, s]) => `<div><b data-chiffre>${b}</b><span>${s}</span></div>`).join('')}</div>`;
  if (p.sites) h += `<ul class="projets">${SITES.map(([, nom, url]) => `<li><a href="https://${url}" target="_blank" rel="noopener"><span class="mono">${tr('En ligne', 'Online')}</span><b>${nom}</b><i>${url} ↗</i></a></li>`).join('')}</ul>`;
  if (id === 'films') h += `<div class="films">${FILMS.map((f, i) => `<button data-film="${i}">▶ ${f.t}</button>`).join('')}</div>`;
  if (p.liste) h += `<p class="liste mono">${geste(p.liste)}</p>`;
  if (p.note) h += `<p class="note">${p.note}</p>`;
  // chaque projet a son dossier complet : c'est l'action principale, les autres passent en second
  const autres = [...(id === 'atelier' ? [{ type: 'preuves', t: tr('Voir les 21 workflows en grand', 'See all 21 workflows full size'), liste: WORKFLOWS.map((w) => w[0]) }] : []), ...(p.actions ?? [])];
  if (dossier || autres.length) h += `<div class="actions">${dossier}${autres.map((a) => htmlAction(dossier ? { ...a, fantome: true } : a)).join('')}</div>`;
  if (p.contact) h += htmlAccueil() + htmlPied(); // à la fin, c'est Rhonda qui reçoit
  if (p.defiler) h += `<p class="defiler mono">${tr('Faites défiler', 'Scroll')} <i></i></p>`;
  return h;
}

function brouiller(el) {
  const final = el.dataset.final || (el.dataset.final = el.textContent);
  const t0 = performance.now();
  el.style.width = `${el.getBoundingClientRect().width}px`; // la largeur finale est tenue : les colonnes voisines ne bougent pas
  const pas = () => {
    const p = Math.min(1, (performance.now() - t0) / 900), n = Math.floor(p * final.length);
    el.textContent = [...final].map((ch, i) => (i < n || !/[0-9]/.test(ch) ? ch : String(Math.floor(Math.random() * 10)))).join('');
    if (p < 1) requestAnimationFrame(pas); else el.style.width = '';
  };
  pas();
}

const hhmmss = (s) => [s / 3600, (s / 60) % 60, s % 60].map((x) => String(Math.floor(x)).padStart(2, '0')).join(':');

export function creerInterface({ allerA, lancerFilm, arreterFilm, ouvrirDossier, son, pause, reprise, mobile }) {
  // ---------------------------------------------------------------- panneaux (le vol dans la pellicule n'en a pas : les films passent devant)
  const elements = [];
  PLANS.forEach((plan, k) => {
    if (plan.panneauDe) { elements[k] = null; return; }
    const el = document.createElement('section');
    el.className = 'panneau' + (plan.panneau.h1 ? ' panneau-titre' : '') + (plan.panneau.grand ? ' panneau-final' : '') + (plan.panneau.pleinEcran ? ' panneau-salle' : '');
    el.dataset.id = plan.id;
    el.innerHTML = htmlPanneau(plan);
    $('#panneaux').appendChild(el);
    elements[k] = el;
  });
  const uniques = [...new Set(elements)].filter(Boolean);

  function majPanneaux({ k, enPose, v }) {
    const etat = new Map();
    const mettre = (i, o, d) => { const el = elements[i]; if (!el) return; const a = etat.get(el); if (!a || o > a.o) etat.set(el, { o, d }); };
    if (enPose || elements[k] === elements[k + 1]) mettre(k, 1, 0);
    else { mettre(k, 1 - lisse(clamp01(v / 0.35)), -v); mettre(k + 1, lisse(clamp01((v - 0.65) / 0.35)), 1 - v); }
    for (const el of uniques) {
      const { o, d } = etat.get(el) || { o: 0, d: 0 };
      const oo = Math.round(o * 100) / 100;
      if (el._o !== oo) { el._o = oo; el.style.opacity = oo; el.style.visibility = oo > 0 ? 'visible' : 'hidden'; }
      if (el._d !== d) {
        el._d = d;
        [...el.children].forEach((ch, j) => { ch.style.transform = `translate3d(0, ${(-d * (34 + Math.min(j, 6) * 20)).toFixed(1)}px, 0)`; });
      }
      const actif = o > 0.6;
      if (actif && !el.classList.contains('actif')) el.querySelectorAll('[data-chiffre]').forEach(brouiller);
      el.classList.toggle('actif', actif);
    }
  }
  const panneauActif = () => uniques.find((el) => el.classList.contains('actif'));

  // ---------------------------------------------------------------- le fil en direct
  const LIGNES_FIL = 3, fil = { el: $('#fil'), liste: $('#fil-liste'), plan: null, i: 0, prochain: 0, horloge: 0 };
  function filActiver(plan, t) {
    if (fil.plan === plan) return;
    fil.plan = plan; fil.i = 0; fil.prochain = t + 0.5;
    fil.horloge = plan.id === 'encaisse' ? 8 * 3600 : 9 * 3600 + Math.floor(Math.random() * 7200);
    fil.liste.innerHTML = '';
    $('#fil-titre').textContent = plan.fil.titre;
    $('#fil-note').textContent = plan.fil.note;
    // sous la reconstitution, le vrai relevé du serveur quand ce projet tourne sur n8n
    const reel = $('#fil-reel'), act = activiteDuDossier(plan.id);
    reel.hidden = !act; reel.classList.remove('vu');
    if (act) {
      const jour = new Date(ACTIVITE.date).toLocaleDateString(LOCALE, { timeZone: 'Europe/Paris', day: '2-digit', month: tr('2-digit', 'short') });
      reel.innerHTML = `<p>${tr('Relevé réel', 'Real reading')} · n8n · ${jour}</p><b>${nombreFr(act.fenetre)} ${tr('exécutions en', 'runs in')} ${dureeFenetre()}${act.reussiteFenetre != null ? ` · ${decimale(act.reussiteFenetre)}${tr(' % réussies', '% succeeded')}` : ''}</b>${svgPouls(act, { jours: false })}`;
      setTimeout(() => reel.classList.add('vu'), 400);
    }
    fil.el.classList.add('vu');
  }
  function filArreter() { if (!fil.plan) return; fil.plan = null; fil.el.classList.remove('vu'); }
  function filMaj(t, surEvenement) {
    if (!fil.plan || t < fil.prochain) return;
    const evs = fil.plan.fil.evenements, ev = evs[fil.i % evs.length];
    if (fil.i > 0) fil.horloge += 4 + Math.floor(Math.random() * 38);
    fil.i++; fil.prochain = t + 2.7;
    const li = document.createElement('li');
    li.innerHTML = `<time>${hhmmss(fil.horloge)}</time><span>${ev[2]}</span>`;
    fil.liste.prepend(li);
    while (fil.liste.children.length > LIGNES_FIL) fil.liste.lastChild.remove();
    surEvenement(ev);
  }

  // ---------------------------------------------------------------- frise des chapitres et habillage
  const frise = $('#frise');
  PLANS.forEach((p) => {
    if (p.panneauDe) return;
    const b = document.createElement('button');
    b.dataset.aller = p.id; b.innerHTML = `<i></i><span>${p.chapitre}</span>`;
    frise.appendChild(b);
  });
  const boutonsFrise = [...frise.children];
  let affiche = -1, minuterieCarton;
  let horodatage = -1, barre = '';
  function majHabillage(kAff, progression, t) {
    if (kAff !== affiche) {
      const ancien = affiche >= 0 ? PLANS[affiche].carton : null;
      affiche = kAff;
      const plan = PLANS[kAff], idFrise = plan.panneauDe || plan.id;
      $('#cam').textContent = `CAM ${String(kAff + 1).padStart(2, '0')} · ${plan.mouvement}`;
      $('#num').textContent = `${tr('Plan', 'Shot')} ${String(kAff + 1).padStart(2, '0')} / ${PLANS.length}`;
      boutonsFrise.forEach((b) => b.classList.toggle('actif', b.dataset.aller === idFrise));
      document.querySelectorAll('.entete nav [data-aller]').forEach((a) => a.classList.toggle('actif', (a.dataset.groupe || a.dataset.aller).split(',').includes(idFrise)));
      // l'onglet « Salle 3D » ouvre la page des dix-sept salles sur la salle qu'on regarde
      const lienSalle = $('#lien-salle');
      if (lienSalle) lienSalle.href = `${adresse('/salle-3d.html')}#${plan.id}`;
      clearTimeout(minuterieCarton);
      if (ancien !== null && plan.carton !== ancien) {
        // un nouvel acte a droit à son intermède plein écran ; les autres salles, au simple carton
        const acte = plan.carton.match(/^ACTE? ([IVX]+) — (.+)$/), avant = ancien.match(/^ACTE? ([IVX]+)/);
        if (acte && acte[1] !== avant?.[1] && !matchMedia('(prefers-reduced-motion: reduce)').matches) minuterieCarton = setTimeout(() => intermede(acte[1], acte[2]), 120);
        else minuterieCarton = setTimeout(() => carton(plan.carton, plan.id === 'atelier'), 250);
      }
    }
    const avance = `scaleX(${progression.toFixed(4)})`; if (avance !== barre) $('#barre').style.transform = barre = avance;
    // le code temporel : douze lectures par seconde suffisent à l'œil, et la page n'est pas remise en forme à chaque image
    if (t >= horodatage && t - horodatage < 0.08) return; horodatage = t;
    const tc = t * 25;
    $('#tc').firstChild.nodeValue = [tc / 90000, (tc / 1500) % 60, (tc / 25) % 60, tc % 25].map((x) => String(Math.floor(x)).padStart(2, '0')).join(':');
  }
  function carton(texte, centre = false) { const el = $('#carton'); el.textContent = texte; el.classList.toggle('centre', centre); el.classList.remove('vu'); void el.offsetWidth; el.classList.add('vu'); }
  let entracte = 0;
  function intermede(numero, titre) {
    const el = $('#intermede');
    document.body.classList.add('en-intermede');
    const num = el.querySelector('.intermede-num'); num.textContent = num.dataset.n = numero;
    el.querySelector('.intermede-titre').textContent = `${tr('Acte', 'Act')} ${numero} · ${titre.toLowerCase()}`;
    el.classList.remove('vu'); void el.offsetWidth; el.classList.add('vu');
    // le texte revient quand le titre de l'acte a fini de s'effacer. On lit l'avancement du titre lui-même : une minuterie n'attend pas une image en retard, et les deux textes se croisaient
    const titreAnime = el.getAnimations().find((a) => a.animationName === 'intermede'), ici = ++entracte, limite = performance.now() + 7000;
    const voir = () => { if (ici !== entracte) return; if ((titreAnime?.currentTime ?? 2800) >= 2800 || performance.now() > limite) document.body.classList.remove('en-intermede'); else requestAnimationFrame(voir); };
    requestAnimationFrame(voir);
  }
  // une fois joués, l'intermède et le carton quittent vraiment l'écran : un calque invisible coûterait encore du temps à chaque image
  for (const id of ['#intermede', '#carton']) $(id).addEventListener('animationend', (e) => { if (e.target.id === id.slice(1)) e.target.classList.remove('vu'); });

  // ---------------------------------------------------------------- visionneuse : workflows en grand, films avec le son
  const boite = $('#visionneuse'), corps = $('#visionneuse-corps'), foyerBoite = foyer(boite);
  let galerieListe = [], galerieIndex = 0, sonAvant = false;
  function ouvrir(html, classe = '') {
    corps.innerHTML = html; corps.className = `visionneuse-corps ${classe}`;
    if (!boite.classList.contains('ouverte')) { sonAvant = son.actif; pause(); foyerBoite.entrer(); }
    boite.classList.add('ouverte');
  }
  function fermer() {
    if (!boite.classList.contains('ouverte')) return;
    boite.classList.remove('ouverte'); corps.innerHTML = ''; galerieListe = []; foyerBoite.sortir();
    if (sonAvant && !son.actif) son.activer();
    reprise();
  }
  function afficherGalerie(j) {
    galerieIndex = (j + galerieListe.length) % galerieListe.length;
    const [f, titre, famille] = galerieListe[galerieIndex], n = galerieListe.length;
    ouvrir(`<p class="mono">${f.startsWith('lumen-') ? 'Microsoft Power Platform' : 'Workflow n8n'} · ${famille}${n > 1 ? ` · ${galerieIndex + 1} / ${n}` : ''}</p><h3>${titre}</h3>
      <img src="/media/n8n-hd/${f}.jpg" alt="${f.startsWith('lumen-') ? tr(`Capture d’écran : ${titre}`, `Screenshot: ${titre}`) : tr(`Capture du workflow n8n « ${titre} »`, `Screenshot of the n8n workflow “${titre}”`)}">
      ${n > 1 ? `<div class="galerie-nav"><button class="mono" data-g="-1">${tr('← Précédent', '← Previous')}</button>
      <div class="vignettes">${galerieListe.map(([ff], jj) => `<button data-gi="${jj}" class="${jj === galerieIndex ? 'actif' : ''}" aria-label="Workflow ${jj + 1}"><img src="/media/n8n/${ff}.jpg" alt=""></button>`).join('')}</div>
      <button class="mono" data-g="1">${tr('Suivant →', 'Next →')}</button></div>` : ''}`, 'galerie');
  }
  function galerie(fichiers, j = 0) {
    galerieListe = fichiers.map(CAPTURE).filter(Boolean);
    if (galerieListe.length) afficherGalerie(j);
  }
  function ouvrirWorkflow({ fichier }) { galerie([fichier]); }
  function ouvrirFilm(film) {
    if (son.actif) son.couper();
    ouvrir(`<p class="mono">Film · ${film.d}</p><h3>${film.t}</h3><video src="/media/films/${film.f}.mp4" controls autoplay playsinline></video>`, 'film');
  }

  // ---------------------------------------------------------------- lecture recruteur (30 secondes)
  $('#recruteur-corps').innerHTML = `
    <p class="mono">${tr('Lecture recruteur · 30 secondes', 'Recruiter summary · 30 seconds')}</p>
    <h2>${RECRUTEUR.titre}</h2>
    <p class="recherche">${RECRUTEUR.recherche}</p>
    <div class="savoir">${RECRUTEUR.savoir.map((s) => `<span>${s}</span>`).join('')}</div>
    <ol class="preuves">${RECRUTEUR.preuves.map(([t, d, m], i) => `<li><button data-dossier="${CIBLES_RECRUTEUR[i]}" data-fermer-recruteur><b>${t}</b><span>${d}</span><i class="mono">${m}</i></button></li>`).join('')}</ol>
    <p class="infra">${RECRUTEUR.infra}</p>
    ${htmlContact()}`;
  const recruteur = $('#recruteur'), foyerRecruteur = foyer(recruteur);
  function ouvrirRecruteur() { recruteur.classList.add('ouverte'); pause(); foyerRecruteur.entrer(); }
  function fermerRecruteur() { if (!recruteur.classList.contains('ouverte')) return; recruteur.classList.remove('ouverte'); reprise(); foyerRecruteur.sortir(); }

  // ---------------------------------------------------------------- un seul écouteur pour tous les boutons
  document.addEventListener('click', (e) => {
    const c = e.target.closest('[data-aller],[data-dossier],[data-preuves],[data-film],[data-film-f],[data-film-auto],[data-recruteur],[data-g],[data-gi],[data-son],[data-fermer],[data-arreter-film]');
    if (!c) return;
    if (c.dataset.fermerRecruteur !== undefined) fermerRecruteur();
    if (c.dataset.dossier) { e.preventDefault(); fermer(); ouvrirDossier(c.dataset.dossier); }
    else if (c.dataset.aller) { e.preventDefault(); fermer(); allerA(c.dataset.aller); }
    else if (c.dataset.preuves) galerie(c.dataset.preuves.split(','));
    else if (c.dataset.film !== undefined) ouvrirFilm(FILMS[Number(c.dataset.film)]);
    else if (c.dataset.filmF) ouvrirFilm(FILMS.find((f) => f.f === c.dataset.filmF));
    else if (c.dataset.filmAuto !== undefined) lancerFilm();
    else if (c.dataset.recruteur !== undefined) ouvrirRecruteur();
    else if (c.dataset.g) afficherGalerie(galerieIndex + Number(c.dataset.g));
    else if (c.dataset.gi) afficherGalerie(Number(c.dataset.gi));
    else if (c.dataset.son !== undefined) majBoutonSon(son.basculer());
    else if (c.dataset.fermer !== undefined) { fermer(); fermerRecruteur(); }
    else if (c.dataset.arreterFilm !== undefined) arreterFilm();
  });
  boite.addEventListener('click', (e) => { if (e.target === boite) fermer(); });
  recruteur.addEventListener('click', (e) => { if (e.target === recruteur) fermerRecruteur(); });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { fermer(); fermerRecruteur(); }
    if (galerieListe.length > 1 && boite.classList.contains('ouverte')) {
      if (e.key === 'ArrowRight') afficherGalerie(galerieIndex + 1);
      if (e.key === 'ArrowLeft') afficherGalerie(galerieIndex - 1);
    }
  });
  function majBoutonSon(actif) { document.querySelectorAll('[data-son]').forEach((b) => { b.classList.toggle('actif', actif); b.querySelector('span').textContent = b.closest('.menu') ? (actif ? tr('Couper le son', 'Turn sound off') : tr('Mettre le son', 'Turn sound on')) : actif ? tr('Son activé', 'Sound on') : tr('Son', 'Sound'); b.setAttribute('aria-pressed', actif); }); }

  // ---------------------------------------------------------------- curseur
  const curseur = $('#curseur'), position = { x: -100, y: -100, cx: -100, cy: -100 };
  if (!mobile) addEventListener('pointermove', (e) => { position.x = e.clientX; position.y = e.clientY; });
  function majCurseur(survole) {
    if (mobile) return;
    position.cx += (position.x - position.cx) * 0.22; position.cy += (position.y - position.cy) * 0.22;
    const ici = `translate(${position.cx.toFixed(1)}px, ${position.cy.toFixed(1)}px)`; if (ici !== position.ici) curseur.style.transform = position.ici = ici;
    const texte = survole ? (survole.userData.type === 'film' ? `▶ ${survole.userData.film.t}` : survole.userData.titre) : '';
    if (curseur.dataset.texte !== texte) { curseur.dataset.texte = texte; curseur.querySelector('span').textContent = texte; curseur.classList.toggle('actif', Boolean(texte)); }
  }

  const ouvert = () => boite.classList.contains('ouverte') || recruteur.classList.contains('ouverte');
  return { majPanneaux, panneauActif, filActiver, filArreter, filMaj, majHabillage, carton, ouvrirWorkflow, ouvrirFilm, galerie, majCurseur, majBoutonSon, ouvert, fermer, fermerRecruteur };
}
