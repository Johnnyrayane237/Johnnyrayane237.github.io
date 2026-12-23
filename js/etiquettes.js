// Les étiquettes des salles : projetées depuis la 3D à chaque image,
// jamais l'une sur l'autre, jamais sur les textes, le fil ou l'en-tête.
import * as THREE from 'three';

const ESSAIS = [0, -1, 1, -2, 2];
const COINS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const q = new THREE.Vector3();

// les textes dessinés en particules (« 74 → 34 »…) : leur boîte projetée à l'écran devient une zone interdite
export function boitesObstacles(lieu, obstacles = []) {
  return obstacles.filter((o) => lieu?.[o.n]).map((o) => COINS.map(([a, b]) => lieu[o.n].clone().add(new THREE.Vector3(a * o.dx, b * o.dy, 0))));
}
export function rectsObstacles(boites, camera, W, H, marge = 8) {
  const rects = [];
  for (const coins of boites) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, devant = true;
    for (const c of coins) {
      q.copy(c).project(camera);
      if (q.z >= 1) { devant = false; break; }
      const sx = (q.x + 1) / 2 * W, sy = (1 - q.y) / 2 * H;
      x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
    }
    if (devant) rects.push({ x0: x0 - marge, y0: y0 - marge, x1: x1 + marge, y1: y1 + marge });
  }
  return rects;
}

export function creerEtiquettes(conteneur, { seulementFortes = false } = {}) {
  const liste = [];
  let zones = [], cle = null, boites = [];
  const pt = new THREE.Vector3();

  function vider() { liste.forEach((e) => e.el.remove()); liste.length = 0; cle = null; boites = []; }

  function montrer(nouvelleCle, lieu, etiquettes, obstacles) {
    if (cle === nouvelleCle) return;
    vider();
    cle = nouvelleCle;
    boites = boitesObstacles(lieu, obstacles);
    if (!lieu || !etiquettes) return;
    const tri = [...etiquettes].filter((e) => lieu[e.n] && (!seulementFortes || e.fort)).sort((a, b) => (b.fort ? 1 : 0) - (a.fort ? 1 : 0));
    for (const e of tri) {
      const el = document.createElement('div');
      el.className = 'eti' + (e.fort ? ' fort' : '') + (e.cote ? ` ${e.cote}` : '');
      el.innerHTML = `<b>${e.t}</b>${e.s ? `<span>${e.s}</span>` : ''}`;
      conteneur.appendChild(el);
      const ecart = e.cote === 'droite' ? new THREE.Vector3(0.36, e.dy ?? 0, 0) : e.cote === 'gauche' ? new THREE.Vector3(-0.36, e.dy ?? 0, 0) : new THREE.Vector3(0, e.dy ?? 0.32, 0);
      liste.push({ el, p: lieu[e.n].clone().add(ecart), cote: e.cote, w: el.offsetWidth, h: el.offsetHeight, d: 0, o: -1 });
    }
  }

  function mesurer() { liste.forEach((e) => { e.w = e.el.offsetWidth; e.h = e.el.offsetHeight; }); }
  function fixerZones(rects) { zones = rects.filter(Boolean).map((r) => ({ x0: r.left - 10, y0: r.top - 10, x1: r.right + 10, y1: r.bottom + 10 })); }

  function placer(camera, visibilite) {
    const W = innerWidth, H = innerHeight, occupe = zones.concat(visibilite > 0.02 ? rectsObstacles(boites, camera, W, H) : []);
    for (const e of liste) {
      let place = null;
      if (visibilite > 0.02) {
        pt.copy(e.p).project(camera);
        const sx = (pt.x + 1) / 2 * W, sy = (1 - pt.y) / 2 * H;
        if (pt.z < 1 && sx > -30 && sx < W + 30 && sy > 0 && sy < H) {
          let x = e.cote === 'droite' ? sx + 4 : e.cote === 'gauche' ? sx - 4 - e.w : sx - e.w / 2;
          x = Math.min(Math.max(x, 8), W - e.w - 8);
          const y0 = e.cote ? sy - e.h / 2 : sy - e.h - 2;
          for (const d of [0, e.d, ...ESSAIS]) {
            const y = y0 + d * (e.h + 4);
            if (y < 4 || y + e.h > H - 4) continue;
            if (occupe.every((o) => x + e.w + 3 <= o.x0 || x - 3 >= o.x1 || y + e.h + 3 <= o.y0 || y - 3 >= o.y1)) { place = { x0: x, y0: y, x1: x + e.w, y1: y + e.h }; e.d = d; break; }
          }
        }
      }
      if (place) { occupe.push(place); e.el.style.transform = `translate(${place.x0.toFixed(1)}px, ${place.y0.toFixed(1)}px)`; }
      const o = place ? Math.round(visibilite * 20) / 20 : 0;
      if (o !== e.o) { e.o = o; e.el.style.opacity = o; e.el.style.visibility = o ? 'visible' : 'hidden'; }
    }
  }

  return { montrer, vider, placer, fixerZones, mesurer };
}
