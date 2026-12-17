// Le dossier complet d'un projet. Il s'ouvre par-dessus sa salle, qui continue de vivre à droite :
// chaque étape lue à gauche s'allume dans la scène. Tout le texte vient de js/dossiers-donnees.js
// (le registre du site en ligne) : rien n'est réécrit ici, l'interface ne fait que le mettre en scène.
import Lenis from 'lenis';
import { DOSSIERS } from './dossiers-donnees.js';
import { FILMS } from './contenu.js';
import { tr } from './langue.js';
import { foyer } from './foyer.js';
import { ORDRE_DOSSIERS, NATURE_COURTE, ech, deux, preuvesDeLaSalle, htmlDossier } from './dossier-html.js';

export { ORDRE_DOSSIERS };
const $ = (s, r = document) => r.querySelector(s);

function brouiller(el) {
  const final = el.dataset.final || (el.dataset.final = el.textContent), t0 = performance.now();
  const pas = () => {
    const p = Math.min(1, (performance.now() - t0) / 1000), n = Math.floor(p * final.length);
    el.textContent = [...final].map((c, i) => (i < n || !/[0-9]/.test(c) ? c : String(Math.floor(Math.random() * 10)))).join('');
    if (p < 1) requestAnimationFrame(pas);
  };
  pas();
}

export function creerDossier({ surOuverture, surFermeture, surEtape, ouvrirGalerie, ouvrirFilm }) {
  const boite = $('#dossier'), defile = $('#dossier-defile'), corps = $('#dossier-corps'), legende = $('#legende-etape'), progression = $('#dossier-progression i'), clavier = foyer(boite);
  const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let courant = null, etapeActive = -1, observateur = null, lenis = null;
  // un défilement doux propre au dossier, créé à l'ouverture : la molette agit sur le texte
  // même quand la souris est sur la salle 3D, puis il disparaît à la fermeture
  window.gsap.ticker.add((t) => lenis?.raf(t * 1000));
  function demarrerDefilement() {
    lenis?.destroy();
    defile.scrollTop = 0;
    lenis = new Lenis({ wrapper: defile, content: corps, eventsTarget: window, duration: 1.15, easing: (t) => 1 - Math.pow(1 - t, 4), smoothWheel: !reduit });
    lenis.on('scroll', suivreEtapes);
  }

  function revelations() {
    observateur?.disconnect();
    observateur = new IntersectionObserver((entrees) => entrees.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('vu');
      observateur.unobserve(e.target);
    }), { root: defile, threshold: 0.08 });
    corps.querySelectorAll('.d-revele').forEach((el) => observateur.observe(el));
    setTimeout(() => corps.querySelectorAll('[data-chiffre]').forEach(brouiller), reduit ? 0 : 900);
  }

  // l'étape lue est celle qui passe la ligne de lecture (un peu au-dessus du milieu de l'écran)
  function suivreEtapes() {
    if (!courant) return;
    const etapes = [...corps.querySelectorAll('.d-etape')], ligne = innerHeight * 0.55;
    let actif = -1;
    for (const el of etapes) if (el.getBoundingClientRect().top < ligne) actif = Number(el.dataset.i);
    const zone = corps.querySelector('.d-section-etapes')?.getBoundingClientRect();
    if (zone && (zone.bottom < innerHeight * 0.3 || zone.top > innerHeight * 0.75)) actif = -1;
    if (actif !== etapeActive) {
      etapeActive = actif;
      etapes.forEach((el) => el.classList.toggle('actif', Number(el.dataset.i) === actif));
      if (actif >= 0) {
        const e = DOSSIERS[courant].etapes[actif];
        legende.innerHTML = `<span class="mono" data-nature="${e.nature}"><i></i>${tr('Étape', 'Step')} ${deux(actif + 1)} / ${deux(DOSSIERS[courant].etapes.length)} · ${NATURE_COURTE[e.nature] ?? ''}</span><b>${ech(e.titre)}</b>`;
        surEtape(actif, e);
      }
      legende.classList.toggle('vu', actif >= 0);
    }
    progression.style.transform = `scaleY(${(lenis?.progress || 0).toFixed(4)})`;
  }

  function ouvrir(id, { historique = 'pousser' } = {}) {
    if (!DOSSIERS[id]) return;
    const deja = Boolean(courant);
    courant = id; etapeActive = -1;
    if (historique === 'pousser') history.pushState({ dossier: id }, '', `#dossier/${id}`);
    else if (historique === 'remplacer') history.replaceState({ dossier: id }, '', `#dossier/${id}`);
    const remplir = () => {
      corps.innerHTML = htmlDossier(id);
      if (lenis) { lenis.resize(); lenis.scrollTo(0, { immediate: true, force: true }); } else demarrerDefilement();
      legende.classList.remove('vu');
      revelations(); suivreEtapes();
      corps.classList.remove('change');
      defile.focus({ preventScroll: true });
    };
    if (deja) { corps.classList.add('change'); setTimeout(remplir, 450); } else remplir();
    boite.classList.add('ouvert'); boite.setAttribute('aria-hidden', 'false'); if (!deja) clavier.entrer(defile);
    document.body.classList.add('dossier-ouvert');
    surOuverture(id);
  }

  function fermer({ historique = true } = {}) {
    if (!courant) return;
    if (historique && history.state?.dossier) { history.back(); return; } // le retour arrière appelle fermer() à son tour
    if (location.hash.startsWith('#dossier/')) history.replaceState(null, '', location.pathname + location.search);
    courant = null; etapeActive = -1;
    lenis?.destroy(); lenis = null; observateur?.disconnect();
    clavier.sortir(); boite.classList.remove('ouvert'); boite.setAttribute('aria-hidden', 'true');
    legende.classList.remove('vu');
    document.body.classList.remove('dossier-ouvert');
    surFermeture();
  }

  function voisin(sens) {
    const i = ORDRE_DOSSIERS.indexOf(courant), id = ORDRE_DOSSIERS[(i + sens + ORDRE_DOSSIERS.length) % ORDRE_DOSSIERS.length];
    ouvrir(id, { historique: 'remplacer' });
  }

  // l'adresse #dossier/radar ouvre le dossier ; le bouton « retour » du navigateur le referme
  addEventListener('popstate', () => {
    const id = location.hash.startsWith('#dossier/') ? location.hash.slice(9) : null;
    if (id && DOSSIERS[id]) { if (id !== courant) ouvrir(id, { historique: 'aucun' }); } else if (courant) fermer({ historique: false });
  });
  boite.addEventListener('click', (e) => {
    const c = e.target.closest('[data-section],[data-galerie],[data-dossier-voisin],[data-fermer-dossier],[data-film-f]');
    if (!c) return;
    if (c.dataset.section) { const cible = $(`#d-s${c.dataset.section}`, corps); if (cible) lenis?.scrollTo(cible, { offset: -40, duration: 1.4 }); }
    else if (c.dataset.galerie) ouvrirGalerie(preuvesDeLaSalle(courant).workflows, Number(c.dataset.galerie));
    else if (c.dataset.dossierVoisin) voisin(Number(c.dataset.dossierVoisin));
    else if (c.dataset.fermerDossier !== undefined) fermer();
    else if (c.dataset.filmF) { e.stopPropagation(); ouvrirFilm(FILMS.find((f) => f.f === c.dataset.filmF)); }
  });
  // en phase de capture : si la visionneuse est ouverte par-dessus, Échap ne ferme qu'elle
  addEventListener('keydown', (e) => {
    if (!courant || e.key !== 'Escape' || document.querySelector('.visionneuse.ouverte, .recruteur.ouverte')) return;
    fermer();
  }, true);

  const idDemande = () => (location.hash.startsWith('#dossier/') && DOSSIERS[location.hash.slice(9)] ? location.hash.slice(9) : null);
  return { ouvrir, fermer, voisin, idDemande, get courant() { return courant; } };
}
