// Une fenêtre qui s'ouvre par-dessus la page garde le clavier chez elle : la touche Tab tourne à l'intérieur,
// et à la fermeture on revient exactement là où l'on était.
const ATTEIGNABLES = 'a[href], button:not([disabled]), input:not([type="hidden"]), textarea, select, video[controls], [tabindex]:not([tabindex="-1"])';
export function foyer(boite) {
  let retour = null, tour = 0;
  const liste = () => [...boite.querySelectorAll(ATTEIGNABLES)].filter((el) => el.getClientRects().length);
  boite.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const l = liste(); if (!l.length) return;
    const a = document.activeElement, i = l.indexOf(a);
    if (!boite.contains(a) || (e.shiftKey ? i <= 0 : i === l.length - 1)) { e.preventDefault(); (e.shiftKey ? l[l.length - 1] : l[0]).focus(); }
  });
  return {
    entrer(cible) { if (!boite.contains(document.activeElement)) retour = document.activeElement; 
      // une fenêtre qui apparaît en fondu n'accepte le clavier qu'une fois visible : on réessaie quelques images de suite
      const n = ++tour; let essais = 0;
      const aller = () => { const c = cible ?? liste()[0]; if (n !== tour) return; c?.focus({ preventScroll: true }); if (document.activeElement !== c && essais++ < 60) requestAnimationFrame(aller); };
      requestAnimationFrame(aller); },
    sortir() { tour++; const r = retour; retour = null; if (r?.isConnected) r.focus({ preventScroll: true }); },
  };
}
