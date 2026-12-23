// L'accueil par Rhonda, dans la dernière scène : elle demande au visiteur ce qu'il attend de Johanne, puis lui tend un message déjà écrit.
// Ce n'est pas une IA : ses phrases sont écrites d'avance. Donc aucune clé, aucun coût, et jamais de réponse inventée.
// Le message part par e-mail, WhatsApp ou SMS, depuis l'application du visiteur, qui le relit avant de l'envoyer. Ce site ne garde rien.
// Si CONTACT.reception contient une adresse (le n8n de Johanne), un bouton l'envoie directement, et les autres voies restent en second.
import { CONTACT } from './contenu.js';
import { tr } from './langue.js';

const BESOINS = {
  entretien: {
    bouton: tr('Un entretien', 'An interview'), sujet: tr('Entretien', 'Interview'),
    phrase: tr('Avec plaisir. Qui souhaite le rencontrer ?', 'With pleasure. Who would like to meet him?'),
    message: tr('Nous cherchons un alternant et nous aimerions vous rencontrer. Quand êtes-vous disponible ?', 'We are looking for a work-study developer and would like to meet you. When are you available?'),
  },
  projet: {
    bouton: tr('Un projet<span class="long">&nbsp;à lui confier</span>', 'A project<span class="long">&nbsp;for him</span>'), sujet: tr('Projet', 'Project'),
    phrase: tr('Très bien. Quelle tâche aimeriez-vous ne plus faire ?', 'Very well. Which task would you like to stop doing?'),
    exemple: tr('Exemple : chaque lundi, je recopie les ventes de trois logiciels dans un tableau.', 'Example: every Monday, I copy sales from three tools into a spreadsheet.'),
  },
  question: {
    bouton: tr('Une question', 'A question'), sujet: tr('Question', 'Question'),
    phrase: tr('Je vous écoute. Que voulez-vous savoir ?', 'I am listening. What would you like to know?'),
    exemple: tr('Exemple : quel rythme d\'alternance vous conviendrait ?', 'Example: which work-study schedule would suit you?'),
  },
};
const SALUT = tr('Bonjour, je suis Rhonda. Qu\'attendez-vous de Johanne ?', 'Hello, I am Rhonda. What can Johanne do for you?');
const MANQUE = tr('Écrivez-moi une phrase, et je la transmets.', 'Write me one sentence, and I will pass it on.');
const PRET = {
  courriel: (n) => tr(`C'est prêt${n}. Il ne reste qu'à l'envoyer depuis votre messagerie.`, `It is ready${n}. Just send it from your mail app.`),
  whatsapp: (n) => tr(`C'est prêt${n}. Appuyez sur Envoyer dans WhatsApp, et Johanne le reçoit.`, `It is ready${n}. Press Send in WhatsApp, and Johanne receives it.`),
  sms: (n) => tr(`C'est prêt${n}. Il ne reste qu'à envoyer le SMS.`, `It is ready${n}. Just send the text message.`),
  direct: (n) => tr(`C'est transmis${n}. Johanne vous répond personnellement.`, `It has been sent${n}. Johanne will answer you personally.`),
};
const RATE = tr('L\'envoi n\'est pas passé. Votre message est toujours là : essayez par e-mail ou par WhatsApp.', 'It did not go through. Your message is still here: try e-mail or WhatsApp.');

export const htmlAccueil = () => `<div class="hotesse" data-etape="choix">
  <div class="rhonda-dit"><img src="/media/rhonda-portrait.webp" alt="" width="60" height="60" decoding="async"><p aria-live="polite">${SALUT}</p></div>
  <div class="actions accueil-choix" role="group" aria-label="${tr('Votre demande', 'Your request')}">${Object.entries(BESOINS).map(([n, b], i) => `<button class="bouton${i ? ' fantome' : ''}" data-besoin="${n}">${b.bouton}</button>`).join('')}</div>
  <form class="accueil-message" novalidate hidden data-lenis-prevent>
    <label><span>${tr('Votre nom ou votre entreprise', 'Your name or your company')}</span><input name="nom" type="text" maxlength="40" autocomplete="organization" enterkeyhint="next"></label>
    <label><span>${tr('Votre message', 'Your message')}</span><textarea name="message" rows="2" maxlength="900"></textarea></label>
    ${CONTACT.reception ? `<label><span>${tr('Où vous répondre : e-mail ou téléphone', 'Where to reply: e-mail or phone')}</span><input name="retour" type="text" maxlength="120" autocomplete="email"></label><input name="site_web" type="text" tabindex="-1" autocomplete="off" aria-hidden="true" class="accueil-piege">` : ''}
    <div class="actions">
      ${CONTACT.reception ? `<button type="submit" class="bouton voie-directe">${tr('Envoyer à Johanne', 'Send to Johanne')}</button>` : ''}
      <a class="bouton voie-courriel" data-voie="courriel">${tr('Envoyer par e-mail', 'Send by e-mail')}</a>
      <a class="bouton voie-whatsapp" data-voie="whatsapp" target="_blank" rel="noopener">${tr('Par WhatsApp', 'By WhatsApp')}</a>
      <a class="bouton voie-sms" data-voie="sms">${tr('Par SMS', 'By text')}</a>
      <button type="button" class="accueil-retour" data-retour>${tr('Revenir', 'Back')}</button>
    </div>
    <p class="accueil-note"><span>${tr('Votre message s\'ouvre tout écrit dans votre application : vous le relisez, vous l\'envoyez. Ce site ne garde rien.', 'Your message opens ready-written in your app: you read it, you send it. This site keeps nothing.')}</span><span hidden>${tr('Rien ne s\'est ouvert ?', 'Nothing opened?')} <button type="button" data-copier>${tr('Copier le message', 'Copy the message')}</button> ${tr('et envoyez-le à', 'and send it to')} <b>${CONTACT.email}</b></span></p>
  </form>
  <p class="accueil-directs"><a href="tel:${CONTACT.telephone}">${CONTACT.telephoneLisible}</a><a href="mailto:${CONTACT.email}">E-mail</a><a href="${CONTACT.linkedin}" target="_blank" rel="noopener">LinkedIn ↗</a><a href="${CONTACT.github}" target="_blank" rel="noopener">GitHub ↗</a><a href="${CONTACT.cv}" download>${tr('<span class="long">Télécharger le&nbsp;</span>CV', '<span class="long">Download my&nbsp;</span>CV<span class="long">&nbsp;(in French)</span>')}</a></p>
</div>`;

// jouer(quoi, durée) : ce que fait Rhonda en 3D ; ecrire(nom) : le nom s'inscrit sur la place libre ; signal() : un son de voix, si le son est allumé
export function creerAccueil({ jouer = () => {}, ecrire = () => {}, signal = () => {} } = {}) {
  const boite = document.querySelector('#panneaux .hotesse'); if (!boite) return { saluer() {}, ouvrir() {}, repeter() {} };
  const $ = (s) => boite.querySelector(s), panneau = boite.closest('.panneau'), phrase = $('.rhonda-dit p'), choix = $('.accueil-choix'), formulaire = $('.accueil-message'), { nom, message, retour, site_web: piege } = formulaire.elements;
  const [note, secours] = boite.querySelectorAll('.accueil-note > span'), doigt = matchMedia('(pointer: coarse)').matches;
  let besoin = null, propose = '', minuterie, ouverture = 0, salue = false;
  boite.classList.add('attend'); // sa première phrase attend qu'elle soit là

  // elle parle : les mots arrivent l'un après l'autre, et son visage vibre le temps de la phrase
  function dire(texte, geste = 'parler') {
    const mots = texte.split(' '); boite.classList.remove('attend');
    phrase.replaceChildren(...mots.flatMap((m, i) => { const s = document.createElement('span'); s.textContent = m; s.style.setProperty('--i', i); return i ? [' ', s] : [s]; }));
    boite.classList.add('parle'); clearTimeout(dire.fin); dire.fin = setTimeout(() => boite.classList.remove('parle'), 500 + mots.length * 140);
    jouer(geste, 0.5 + mots.length * 0.14); for (let i = 0; i < Math.min(4, mots.length / 3); i++) setTimeout(signal, 60 + i * 260, 1.5 + (i % 2) * 0.22);
  }
  // la première fois, le navigateur doit fabriquer le flou d'où sortent ses mots, et l'image s'arrête : on le lui fait fabriquer dans le noir, avant qu'elle parle
  function repeter() {
    const p = document.createElement('p'); p.className = 'mots-en-coulisses'; p.setAttribute('aria-hidden', 'true');
    p.append(...[5, 4, 3, 2.2, 1.5, 1, 0.5].map((f) => { const s = document.createElement('span'); s.textContent = 'mot'; s.style.filter = `blur(${f}px)`; return s; })); document.body.append(p); setTimeout(() => p.remove(), 700);
  }
  const lire = () => ({ besoin: BESOINS[besoin].sujet, nom: nom.value.trim(), message: message.value.trim() });
  const lettre = (d) => [tr('Bonjour Johanne,', 'Hello Johanne,'), d.message, d.nom && `— ${d.nom}`].filter(Boolean).join('\n\n');
  const sujet = (d) => (d.nom ? `${d.besoin} · ${d.nom}` : d.besoin);
  // les boutons d'envoi sont de vrais liens, toujours à jour : aucun navigateur ne les bloque
  function relier() {
    const d = lire(), texte = encodeURIComponent(lettre(d));
    $('[data-voie="courriel"]').href = `mailto:${CONTACT.email}?subject=${encodeURIComponent(sujet(d))}&body=${texte}`;
    $('[data-voie="whatsapp"]').href = `https://wa.me/${CONTACT.whatsapp}?text=${texte}`;
    $('[data-voie="sms"]').href = `sms:${CONTACT.telephone}?&body=${texte}`;
  }

  function ouvrir(n = 'projet', { viser = !doigt } = {}) { // sur un téléphone, le clavier ne s'ouvre que si on touche un champ
    besoin = n; const b = BESOINS[n]; ouverture = Date.now(); boite.dataset.etape = 'message'; panneau?.classList.add('en-dialogue'); choix.hidden = true; formulaire.hidden = false; note.hidden = false; secours.hidden = true;
    // la phrase proposée s'efface d'elle-même si l'on change d'avis ; ce que le visiteur a écrit reste toujours
    if (!message.value.trim() || message.value === propose) message.value = b.message ?? ''; propose = b.message ?? ''; message.placeholder = b.exemple ?? '';
    relier(); dire(b.phrase); if (viser) (n === 'entretien' ? nom : message).focus({ preventScroll: true });
  }
  function revenir() { boite.dataset.etape = 'choix'; panneau?.classList.remove('en-dialogue'); formulaire.hidden = true; choix.hidden = false; dire(SALUT); choix.querySelector(`[data-besoin="${besoin}"]`)?.focus({ preventScroll: true }); }
  const merci = (voie, d) => { dire(PRET[voie](d.nom ? `, ${d.nom}` : ''), 'envoyer'); boite.dataset.etape = 'parti'; note.hidden = true; secours.hidden = voie === 'direct'; };

  boite.addEventListener('click', async (e) => {
    const c = e.target.closest('[data-besoin],[data-voie],[data-retour],[data-copier]'); if (!c) return;
    if (c.dataset.besoin) return ouvrir(c.dataset.besoin);
    if (c.dataset.retour !== undefined) return revenir();
    const d = lire();
    if (c.dataset.copier !== undefined) {
      try { await navigator.clipboard.writeText(lettre(d)); c.textContent = tr('Message copié ✓', 'Message copied ✓'); } catch { c.textContent = tr('Copie impossible ici', 'Copy not available here'); }
      return;
    }
    if (!d.message) { e.preventDefault(); dire(MANQUE); message.focus({ preventScroll: true }); return; }
    relier(); merci(c.dataset.voie, d);
  });
  formulaire.addEventListener('submit', async (e) => {
    e.preventDefault(); const d = lire(); if (!d.message) { dire(MANQUE); message.focus({ preventScroll: true }); return; }
    if (!CONTACT.reception) return;
    const bouton = $('.voie-directe'); bouton.disabled = true;
    try {
      if (!piege.value && Date.now() - ouverture > 2500) { // un robot remplit tout, tout de suite : on n'envoie rien
        const r = await fetch(CONTACT.reception, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...d, retour: retour.value.trim(), langue: document.documentElement.lang, origine: 'rhonda' }), signal: AbortSignal.timeout(15000) });
        if (!r.ok) throw new Error(r.status);
      }
      merci('direct', d);
    } catch { dire(RATE); } finally { bouton.disabled = false; }
  });
  formulaire.addEventListener('input', relier);
  // son nom s'inscrit sur la place libre pendant qu'il l'écrit, et Rhonda le montre
  nom.addEventListener('input', () => { ecrire(nom.value); clearTimeout(minuterie); minuterie = setTimeout(() => { if (nom.value.trim()) jouer('montrer'); }, 380); });
  formulaire.addEventListener('focusin', (e) => { if (e.target.matches('input, textarea')) jouer('ecouter'); });
  // Entrée passe au champ suivant ; dans le message, elle va à la ligne comme partout ; Échap revient aux trois demandes
  nom.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); message.focus({ preventScroll: true }); } });
  formulaire.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); revenir(); } });
  // sur un téléphone, le clavier recouvre le bas de l'écran : le dialogue remonte juste au-dessus
  const vue = window.visualViewport, clavier = () => panneau?.style.setProperty('--clavier', `${formulaire.contains(document.activeElement) && vue.scale < 1.05 ? Math.max(0, Math.round(innerHeight - vue.height - vue.offsetTop)) : 0}px`);
  if (vue && doigt) { vue.addEventListener('resize', clavier); formulaire.addEventListener('focusout', () => setTimeout(clavier, 120)); }

  return {
    repeter,
    // la scène commence : elle salue, une fois par visite de la scène
    saluer(la) { if (la === salue) return; salue = la; if (la && !besoin) dire(SALUT, 'saluer'); else if (la) jouer('saluer', 0); },
    ouvrir,
  };
}
