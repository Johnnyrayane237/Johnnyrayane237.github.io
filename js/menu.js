// Le menu de toutes les pages : un seul bouton sur téléphone et tablette, un plan du site en plein écran.
// Sans ce script, les liens restent accessibles dans l'en-tête et le pied de page.
import { foyer } from './foyer.js';

const bouton = document.querySelector('.menu-bouton'), menu = document.getElementById('menu');
if (bouton && menu) {
  const clavier = foyer(menu);
  let minuterie;
  const basculer = (ouvrir) => {
    clearTimeout(minuterie);
    bouton.setAttribute('aria-expanded', ouvrir);
    document.documentElement.classList.toggle('menu-ouvert', ouvrir);
    dispatchEvent(new CustomEvent('horizon:menu', { detail: ouvrir })); // le film suspend son défilement
    if (ouvrir) { menu.hidden = false; void menu.offsetWidth; menu.classList.add('vu'); clavier.entrer(menu.querySelector('.menu-fermer')); }
    else { menu.classList.remove('vu'); minuterie = setTimeout(() => { menu.hidden = true; }, 450); clavier.sortir(); }
  };
  bouton.addEventListener('click', () => basculer(true));
  menu.addEventListener('click', (e) => { if (e.target.closest('a, button') || e.target === menu) basculer(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { e.stopImmediatePropagation(); basculer(false); } }, true);
  addEventListener('pageshow', (e) => { if (e.persisted) basculer(false); });
  matchMedia('(min-width: 1041px)').addEventListener('change', (m) => { if (m.matches && !menu.hidden) basculer(false); });
}
