// Le formulaire « Me confier une tâche ».
// Deux façons de partir, selon l'attribut data-reception du formulaire :
//   une adresse (le n8n de Johanne)  : le message est envoyé directement, et la page confirme ;
//   rien                             : le message est préparé dans la messagerie du visiteur, qui n'a plus qu'à l'envoyer.
// Dans les deux cas, rien n'est enregistré dans la page et aucun champ n'est perdu si l'envoi échoue.
import { tr } from './langue.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const f = $('.p-formulaire');
if (f) {
  const reception = f.dataset.reception, courriel = f.dataset.courriel, fin = $('.p-envoye', f.parentElement), bouton = $('[type="submit"]', f), etat = $('.p-form-etat', f);
  const ouverture = Date.now();
  f.noValidate = true; // les messages d'erreur du site, à côté de chaque champ, plutôt que les bulles du navigateur

  const MESSAGES = {
    nom: tr('Dites-moi votre nom, pour que je sache à qui répondre.', 'Tell me your name, so I know who I am replying to.'),
    email: tr('Il me faut une adresse e-mail valide pour vous répondre (exemple : prenom@entreprise.fr).', 'I need a valid e-mail address to reply to you (example: name@company.com).'),
    message: tr('Décrivez votre besoin en une phrase ou deux (au moins 10 caractères).', 'Describe what you need in a sentence or two (at least 10 characters).'),
  };
  const juste = (c) => { const v = c.value.trim(); return c.name === 'email' ? /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) : c.name === 'message' ? v.length >= 10 : v.length >= 2; };
  function verifier(c) {
    const ok = juste(c), bulle = $(`#erreur-${c.name}`);
    c.setAttribute('aria-invalid', String(!ok)); bulle.textContent = ok ? '' : MESSAGES[c.name];
    return ok;
  }
  const obligatoires = $$('input[required], textarea[required]', f);
  // on corrige en quittant le champ, jamais pendant la frappe ; une erreur affichée s'efface dès qu'elle est réparée
  obligatoires.forEach((c) => {
    c.addEventListener('blur', () => { if (c.value.trim()) verifier(c); });
    c.addEventListener('input', () => { if (c.getAttribute('aria-invalid') === 'true' && juste(c)) verifier(c); });
  });
  const zone = $('textarea', f), compte = $('.p-compte', f);
  const compter = () => { compte.textContent = `${zone.value.length} / ${zone.maxLength}`; };
  zone.addEventListener('input', compter); compter();

  // l'adresse peut préremplir le besoin : /contact/?besoin=site
  const voulu = new URLSearchParams(location.search).get('besoin');
  if (voulu) { const r = $$('[name="besoin"]', f).find((x) => x.id === `besoin-${voulu}`); if (r) r.checked = true; }

  const lire = () => Object.fromEntries(['besoin', 'nom', 'email', 'entreprise', 'message'].map((n) => [n, String(new FormData(f).get(n) ?? '').trim()]));
  const sujet = (d) => `${d.besoin} — ${d.nom}${d.entreprise ? ` (${d.entreprise})` : ''}`;
  const corps = (d) => [d.message, '', '—', d.nom, d.entreprise, d.email, tr('Écrit depuis johanne.vorchex.tech', 'Written on johanne.vorchex.tech')].filter((x, i) => x || i === 1).join('\n');

  function terminer(d, mode) {
    const envoye = mode === 'envoye';
    $('.p-envoye-titre', fin).innerHTML = envoye ? tr('Message <em>bien reçu.</em>', 'Message <em>received.</em>') : tr('Votre message <em>est prêt.</em>', 'Your message <em>is ready.</em>');
    $('.p-envoye-texte', fin).textContent = envoye
      ? tr(`Merci ${d.nom}. Je vous réponds à l'adresse ${d.email}.`, `Thank you ${d.nom}. I will reply to ${d.email}.`)
      : tr('Votre messagerie s\'ouvre avec le message déjà écrit : il ne reste qu\'à l\'envoyer.', 'Your mail app is opening with the message already written: all that is left is to send it.');
    $('.p-secours', fin).hidden = envoye;
    f.hidden = true; fin.hidden = false; fin.focus();
  }
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); etat.textContent = '';
    const fautes = obligatoires.filter((c) => !verifier(c));
    if (fautes.length) {
      etat.textContent = fautes.length > 1
        ? tr(`Il manque ${fautes.length} informations avant l'envoi.`, `${fautes.length} details are missing before sending.`)
        : tr('Il manque une information avant l\'envoi.', 'One detail is missing before sending.');
      fautes[0].focus(); return;
    }
    const d = lire();
    if (!reception) {
      location.href = `mailto:${courriel}?subject=${encodeURIComponent(sujet(d))}&body=${encodeURIComponent(corps(d))}`;
      terminer(d, 'messagerie'); return;
    }
    if (f.elements.site_web.value || Date.now() - ouverture < 2500) { terminer(d, 'envoye'); return; } // un robot : on n'envoie rien
    bouton.disabled = true; bouton.setAttribute('aria-busy', 'true'); etat.textContent = tr('Envoi en cours…', 'Sending…');
    try {
      const r = await fetch(reception, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...d, langue: document.documentElement.lang }), signal: AbortSignal.timeout(15000) });
      if (!r.ok) throw new Error(r.status);
      terminer(d, 'envoye');
    } catch {
      etat.textContent = tr('L\'envoi n\'a pas abouti. Votre message est toujours là : réessayez, ou écrivez-moi directement par e-mail.', 'The message did not go through. It is still here: try again, or write to me directly by e-mail.');
    } finally { bouton.disabled = false; bouton.removeAttribute('aria-busy'); }
  });
  $('.p-copier', fin).addEventListener('click', async (e) => {
    const b = e.currentTarget, d = lire();
    try { await navigator.clipboard.writeText(`${sujet(d)}\n\n${corps(d)}`); b.textContent = tr('Message copié ✓', 'Message copied ✓'); } catch { b.textContent = tr('Copie impossible ici', 'Copy not available here'); }
  });
  $('.p-reprendre', fin).addEventListener('click', () => { fin.hidden = true; f.hidden = false; zone.focus(); });
}
