// Le son du film, entièrement génératif (aucun fichier audio) :
// - une nappe grave qui change d'accord à chaque salle, et un « éther » aigu qui respire en stéréo ;
// - des cloches rares, tirées dans la gamme de la salle, renvoyées par un écho gauche-droite ;
// - un souffle qui suit la vitesse de la caméra, une montée à chaque changement de salle, plus ample à chaque acte ;
// - un petit signal quand un message arrive. Rien ne joue avant un geste du visiteur.
const GAMME = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 9 / 4, 5 / 2]; // pentatonique majeure, intervalles justes
export function creerSon() {
  let ctx = null, maitre, nappe = [], souffleGain, souffleFiltre, actif = false;
  let reverb, bruit2, entreeEcho, base = 55, minuterieCloches = null, derniereMontee = -9;

  function initialiser() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    maitre = ctx.createGain(); maitre.gain.value = 0; maitre.connect(ctx.destination);
    reverb = ctx.createConvolver(); reverb.buffer = impulsion(ctx, 3.2, 2.4);
    const reverbGain = ctx.createGain(); reverbGain.gain.value = 0.35; reverb.connect(reverbGain); reverbGain.connect(maitre);
    const filtre = ctx.createBiquadFilter(); filtre.type = 'lowpass'; filtre.frequency.value = 420; filtre.Q.value = 0.7;
    filtre.connect(maitre); filtre.connect(reverb);
    nappe = [1, 1.5, 2, 2.997].map((r, i) => {
      const o = ctx.createOscillator(); o.type = i % 2 ? 'triangle' : 'sine'; o.frequency.value = 55 * r; o.detune.value = (i - 1.5) * 4;
      const g = ctx.createGain(); g.gain.value = [0.22, 0.12, 0.08, 0.035][i];
      o.connect(g); g.connect(filtre); o.start();
      return { o, r };
    });
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 160; lfo.connect(lfoGain); lfoGain.connect(filtre.frequency); lfo.start();
    const bruit = ctx.createBufferSource(); bruit.buffer = bufferBruit(ctx, 2); bruit.loop = true;
    souffleFiltre = ctx.createBiquadFilter(); souffleFiltre.type = 'bandpass'; souffleFiltre.frequency.value = 600; souffleFiltre.Q.value = 0.8;
    souffleGain = ctx.createGain(); souffleGain.gain.value = 0.012;
    bruit.connect(souffleFiltre); souffleFiltre.connect(souffleGain); souffleGain.connect(maitre); souffleGain.connect(reverb); bruit.start();
    bruit2 = bufferBruit(ctx, 3);

    // l'éther : deux scies très filtrées, écartées à gauche et à droite, dont le volume respire lentement
    const filtreEther = ctx.createBiquadFilter(); filtreEther.type = 'lowpass'; filtreEther.frequency.value = 950; filtreEther.Q.value = 1.6;
    const gainEther = ctx.createGain(); gainEther.gain.value = 0.011;
    filtreEther.connect(gainEther); gainEther.connect(maitre); gainEther.connect(reverb);
    const souffleEther = ctx.createOscillator(); souffleEther.frequency.value = 0.045;
    const ampleur = ctx.createGain(); ampleur.gain.value = 0.007; souffleEther.connect(ampleur); ampleur.connect(gainEther.gain); souffleEther.start();
    [[4, -0.6, -7], [6, 0.6, 6]].forEach(([r, cote, desacc]) => {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 55 * r; o.detune.value = desacc;
      const p = ctx.createStereoPanner(); p.pan.value = cote;
      o.connect(p); p.connect(filtreEther); o.start();
      nappe.push({ o, r });
    });

    // l'écho gauche-droite des cloches, adouci à chaque retour
    entreeEcho = ctx.createGain(); entreeEcho.gain.value = 0.55;
    const echoG = ctx.createDelay(2), echoD = ctx.createDelay(2), retour = ctx.createGain(), douceur = ctx.createBiquadFilter();
    echoG.delayTime.value = 0.43; echoD.delayTime.value = 0.65; retour.gain.value = 0.36; douceur.type = 'lowpass'; douceur.frequency.value = 2400;
    const panG = ctx.createStereoPanner(), panD = ctx.createStereoPanner(); panG.pan.value = -0.75; panD.pan.value = 0.75;
    entreeEcho.connect(echoG); echoG.connect(panG); panG.connect(maitre); echoG.connect(echoD); echoD.connect(panD); panD.connect(maitre);
    echoD.connect(douceur); douceur.connect(retour); retour.connect(echoG);
  }

  // une cloche : une sinusoïde modulée en fréquence (timbre de verre), dans la gamme de la salle
  function cloche() {
    if (!ctx || !actif) return;
    const t = ctx.currentTime + 0.03, f = base * 4 * GAMME[Math.floor(Math.random() * GAMME.length)];
    const porteuse = ctx.createOscillator(), mod = ctx.createOscillator(), indice = ctx.createGain(), g = ctx.createGain(), pan = ctx.createStereoPanner();
    porteuse.frequency.value = f; mod.frequency.value = f * 3.5;
    indice.gain.setValueAtTime(f * 1.1, t); indice.gain.exponentialRampToValueAtTime(f * 0.04, t + 1.6);
    mod.connect(indice); indice.connect(porteuse.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.02, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.4);
    pan.pan.value = Math.random() * 1.3 - 0.65;
    porteuse.connect(g); g.connect(pan); pan.connect(maitre); pan.connect(entreeEcho); pan.connect(reverb);
    porteuse.start(t); mod.start(t); porteuse.stop(t + 3.6); mod.stop(t + 3.6);
  }
  function boucleCloches() {
    clearTimeout(minuterieCloches);
    if (!actif) return;
    cloche();
    if (Math.random() < 0.3) setTimeout(cloche, 180 + Math.random() * 260); // parfois deux notes, comme une réponse
    minuterieCloches = setTimeout(boucleCloches, 2600 + Math.random() * 4800);
  }

  function activer() { if (!ctx) initialiser(); ctx.resume(); actif = true; maitre.gain.setTargetAtTime(0.32, ctx.currentTime, 1.2); minuterieCloches = setTimeout(boucleCloches, 1800); }
  function couper() { if (!ctx) return; actif = false; clearTimeout(minuterieCloches); maitre.gain.setTargetAtTime(0, ctx.currentTime, 0.4); }
  function basculer() { if (actif) couper(); else activer(); return actif; }
  function accord(frequence) { if (!(frequence > 0)) return; base = frequence; if (ctx) nappe.forEach(({ o, r }) => o.frequency.setTargetAtTime(frequence * r, ctx.currentTime, 1.4)); }
  // la montée d'une transition : un bruit qui s'ouvre vers l'aigu ; à un changement d'acte, plus longue, avec un impact au sommet
  function transition(acte = false) {
    if (!ctx || !actif) return;
    const t = ctx.currentTime;
    if (!acte && t - derniereMontee < 2.4) return;
    derniereMontee = t;
    const d = acte ? 2.3 : 1.3, src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = bruit2; f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(200, t); f.frequency.exponentialRampToValueAtTime(acte ? 4600 : 2400, t + d * 0.82);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(acte ? 0.15 : 0.06, t + d * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    src.connect(f); f.connect(g); g.connect(maitre); g.connect(reverb);
    src.start(t); src.stop(t + d + 0.05);
    if (acte) setTimeout(() => { impact(); cloche(); }, d * 800);
  }
  function vitesse(v) {
    if (!ctx || !actif) return;
    const x = Math.min(1, v);
    souffleGain.gain.setTargetAtTime(0.012 + x * 0.2, ctx.currentTime, 0.12);
    souffleFiltre.frequency.setTargetAtTime(500 + x * 2600, ctx.currentTime, 0.15);
  }
  function signal(aigu = 1) {
    if (!ctx || !actif) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(880 * aigu, t); o.frequency.exponentialRampToValueAtTime(1320 * aigu, t + 0.06);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    o.connect(g); g.connect(maitre); o.start(t); o.stop(t + 0.4);
  }
  function impact() {
    if (!ctx || !actif) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.3);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    o.connect(g); g.connect(maitre); o.start(t); o.stop(t + 0.55);
  }
  return { activer, couper, basculer, accord, transition, vitesse, signal, impact, get actif() { return actif; } };
}

function bufferBruit(ctx, s) {
  const b = ctx.createBuffer(1, ctx.sampleRate * s, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
function impulsion(ctx, s, decroissance) {
  const n = Math.floor(ctx.sampleRate * s), b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decroissance); }
  return b;
}
