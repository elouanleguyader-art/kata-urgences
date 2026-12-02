/**
 * Le plan du service vu de dessus (repris de la maquette), en trois usages :
 * - « terrain » : les 6 postes sont des boutons (acte 2) ;
 * - « simulation » : les patients occupent les salles selon le moteur, heure par heure ;
 * - « decor » : plan fixe, avec des marqueurs numérotés (effets cachés révélés).
 */

import { POSTES, ORDRE_POSTES, PERSONNAGES, ACTE2 } from '../donnees/contenu.js';
import { esc } from './composants.js';

/** Salles du plan (viewBox 340 × 236). */
const SALLES = {
  accueil: [10, 10, 70, 90],
  tri: [84, 10, 70, 90],
  box1: [158, 10, 44, 90],
  box2: [206, 10, 44, 90],
  biologie: [254, 10, 76, 90],
  attente: [10, 136, 144, 90],
  box3: [158, 136, 44, 90],
  box4: [206, 136, 44, 90],
  imagerie: [254, 136, 76, 90],
};
const ZONES_POSTE = { accueil: ['accueil'], tri: ['tri'], attente: ['attente'], box: ['box1', 'box2', 'box3', 'box4'], biologie: ['biologie'], imagerie: ['imagerie'] };
/** Coin de chaque poste, pour les pastilles d'état et les marqueurs numérotés. */
export const ANCRES = { accueil: [70, 20], tri: [144, 20], attente: [144, 146], box: [240, 104], biologie: [320, 20], imagerie: [320, 146] };

const rect = ([x, y, w, h], attrs = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" ${attrs}/>`;
const patient = (gravite, x, y, attrs = '') => `<use href="#p-${gravite}" x="${x - 6}" y="${y - 6}" width="12" height="12" ${attrs}/>`;

function fond() {
  return `<rect x="2" y="2" width="336" height="232" rx="12" fill="url(#lino)" stroke="#1B2340" stroke-width="2.5"/>
    <rect x="3.3" y="106" width="333.4" height="24" fill="#D3DED6"/>
    <path d="M14 115H326" stroke="#2D6FD6" stroke-width="5" stroke-linecap="round"/>
    <path d="M150 122H270V150" stroke="#F2B705" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    <g fill="#fff" stroke="#AEBBB2" stroke-width="1.5">${Object.values(SALLES).map((s) => rect(s)).join('')}</g>
    <g stroke="#fff" stroke-width="3">
      <path d="M33 100h24M107 100h24M170 100h20M218 100h20M280 100h24"/>
      <path d="M60 136h40M170 136h20M218 136h20M260 136h20"/>
    </g>
    <g font-size="11.5" font-weight="700" fill="#1B2340">
      <text x="16" y="24">Accueil</text><text x="90" y="24">Tri</text><text x="163" y="24">Box 1</text><text x="211" y="24">Box 2</text><text x="260" y="24">Biologie</text>
      <text x="16" y="150">Salle d'attente</text><text x="163" y="150">Box 3</text><text x="211" y="150">Box 4</text><text x="260" y="150">Imagerie</text>
    </g>
    <g font-size="10" font-weight="700" fill="#fff" text-anchor="middle">
      <rect x="8" y="108" width="40" height="15" rx="7.5" fill="#2D6FD6"/><text x="28" y="119">Entrée</text>
      <rect x="292" y="108" width="40" height="15" rx="7.5" fill="#2D6FD6"/><text x="312" y="119">Sortie</text>
    </g>`;
}

function mobilier() {
  const avatarPlan = (x, y, lettre, r = 8) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#1B2340"/><text x="${x}" y="${y + 3.5}" font-size="10" font-weight="700" fill="#fff" text-anchor="middle">${lettre}</text>`;
  return `<rect x="18" y="62" width="54" height="10" rx="3" fill="#E2C39A"/>${avatarPlan(45, 50, 'J')}
    <rect x="106" y="40" width="26" height="9" rx="3" fill="#E2C39A"/>${avatarPlan(119, 58, 'K')}
    <g fill="#EEF3EF" stroke="#AEBBB2" stroke-width="1.2"><rect x="166" y="34" width="28" height="50" rx="4"/><rect x="214" y="34" width="28" height="50" rx="4"/><rect x="166" y="160" width="28" height="50" rx="4"/><rect x="214" y="160" width="28" height="50" rx="4"/></g>
    <g fill="#fff"><rect x="170" y="37" width="20" height="7" rx="2"/><rect x="218" y="37" width="20" height="7" rx="2"/><rect x="170" y="163" width="20" height="7" rx="2"/><rect x="218" y="163" width="20" height="7" rx="2"/></g>
    ${avatarPlan(226, 92, 'L', 7)}
    <rect x="262" y="36" width="60" height="11" rx="3" fill="#E2C39A"/>
    <g stroke="#1B2340" stroke-width="1.2"><rect x="270" y="52" width="5" height="14" rx="2.5" fill="#C8331F"/><rect x="279" y="52" width="5" height="14" rx="2.5" fill="#2D6FD6"/><rect x="288" y="52" width="5" height="14" rx="2.5" fill="#FFD447"/><rect x="297" y="52" width="5" height="14" rx="2.5" fill="#1F8A56"/></g>
    <circle cx="300" cy="188" r="20" fill="none" stroke="#1B2340" stroke-width="6"/>
    <rect x="266" y="184" width="50" height="8" rx="3" fill="#fff" stroke="#AEBBB2" stroke-width="1.2"/>
    <rect x="224" y="110" width="22" height="10" rx="3" fill="#fff" stroke="#AEBBB2" stroke-width="1.2"/>${avatarPlan(254, 118, 'T', 7)}
    <g fill="#E2C39A"><rect x="20" y="164" width="124" height="7" rx="3"/><rect x="20" y="187" width="124" height="7" rx="3"/><rect x="20" y="210" width="124" height="7" rx="3"/></g>`;
}

/** Patients fixes, pour le plan de l'acte 2 et le décor. */
function patientsDecor() {
  const liste = [
    ['standard', 45, 86], ['leger', 102, 86], ['standard', 119, 86], ['urgent', 180, 62], ['standard', 228, 62],
    ['standard', 180, 188], ['leger', 228, 188],
    ['standard', 28, 161], ['leger', 44, 161], ['standard', 60, 161], ['leger', 92, 161], ['standard', 108, 161], ['leger', 132, 161],
    ['leger', 32, 184], ['standard', 64, 184], ['leger', 80, 184], ['standard', 112, 184], ['leger', 40, 207], ['standard', 72, 207],
  ];
  return liste.map(([g, x, y]) => patient(g, x, y)).join('');
}

function badgeEtat(x, y, type) {
  const forme = type === 'observer'
    ? '<path d="M-4.2 0s1.7-2.9 4.2-2.9 4.2 2.9 4.2 2.9-1.7 2.9-4.2 2.9S-4.2 0-4.2 0Z" fill="none" stroke="#fff" stroke-width="1.3"/><circle r="1.2" fill="#fff"/>'
    : '<path d="M-4 -3h8v5H-1l-2.5 2v-2H-4Z" fill="none" stroke="#fff" stroke-width="1.3" stroke-linejoin="round"/>';
  return `<g transform="translate(${x} ${y})"><circle r="7.5" fill="#0E7C7B" stroke="#fff" stroke-width="1.5"/>${forme}</g>`;
}

/** Les 6 postes cliquables de l'acte 2. */
function postesInteractifs(faits, actif) {
  return ORDRE_POSTES.map((id) => {
    const p = POSTES[id];
    const f = faits[id] ?? {};
    const etats = [f.observer ? ACTE2.dejaObserve : '', f.interview !== null && f.interview !== undefined ? ACTE2.dejaInterviewe : ''].filter(Boolean);
    const libelle = `${p.nom}, ${PERSONNAGES[p.personnage].nom}${etats.length ? ` : ${etats.join(', ').toLowerCase()}` : ''}`;
    const zones = ZONES_POSTE[id].map((s) => SALLES[s]);
    const englobe = id === 'box' ? [[158, 10, 92, 90], [158, 136, 92, 90]] : zones;
    const [ax, ay] = ANCRES[id];
    const badges = [f.observer ? badgeEtat(ax, ay, 'observer') : '', f.interview !== null && f.interview !== undefined ? badgeEtat(ax - (f.observer ? 17 : 0), ay, 'interview') : ''].join('');
    return `<g class="poste ${actif === id ? 'actif' : ''}" role="button" tabindex="0" aria-pressed="${actif === id}" aria-label="${esc(libelle)}" data-cmd="choisirPoste" data-poste="${id}">
      ${englobe.map((z) => rect(z, 'class="zone-clic"')).join('')}
      ${englobe.map((z) => rect(z, 'class="contour"')).join('')}
      ${badges}
    </g>`;
  }).join('');
}

// ---------------------------------------------------------------------------
// Emplacements des patients pendant la simulation
// ---------------------------------------------------------------------------

const grille = (x0, y0, colonnes, lignes, pasX = 9, pasY = 10) => {
  const places = [];
  for (let l = 0; l < lignes; l += 1) for (let c = 0; c < colonnes; c += 1) places.push([x0 + c * pasX, y0 + l * pasY]);
  return places;
};

const PLACES = {
  accueil: grille(20, 82, 7, 2),
  tri: grille(92, 76, 7, 2),
  attente: [...grille(26, 160, 10, 1, 13), ...grille(26, 183, 10, 1, 13), ...grille(26, 206, 10, 1, 13)],
  box: [[180, 58], [228, 58], [180, 184], [228, 184], [180, 74], [228, 74], [180, 200], [228, 200]],
  resultats: grille(62, 118, 18, 1, 9),
  imagerie: [...grille(262, 216, 7, 1), ...grille(286, 160, 4, 1)],
};
/** Au-delà de ce nombre de patients, la zone « chauffe ». */
const SEUILS = { accueil: 4, tri: 5, attente: 10, resultats: 10, imagerie: 5 };
const CADRES = { accueil: SALLES.accueil, tri: SALLES.tri, attente: SALLES.attente, resultats: [4, 106, 332, 24], imagerie: SALLES.imagerie };
const DEBORDE = { accueil: [74, 96], tri: [148, 96], attente: [148, 222], box: [248, 128], resultats: [252, 126], imagerie: [324, 222] };

function emplacementsSimulation() {
  const zones = Object.entries(PLACES).map(([zone, places]) => `<g data-zone="${zone}">${places.map(([x, y]) => patient('standard', x, y, 'style="display:none"')).join('')}
    <text data-deborde="${zone}" x="${DEBORDE[zone][0]}" y="${DEBORDE[zone][1]}" font-size="10" font-weight="700" fill="#1B2340" text-anchor="end"></text></g>`).join('');
  const halos = Object.entries(CADRES).map(([zone, cadre]) => `${rect(cadre, `class="halo" data-halo="${zone}"`)}
    <g class="alerte-zone" data-alerte="${zone}" transform="translate(${cadre[0] + cadre[2] - 12} ${cadre[1] + (zone === 'resultats' ? 12 : 14)})"><circle r="8" fill="#C8331F"/><path d="M0-4v4.2M0 3.2h.01" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g>`).join('');
  const arrivee = `<g class="arrivee">${patient('standard', 0, 0)}<animateMotion dur="3.2s" repeatCount="indefinite" path="M45 130V96" keyPoints="0;1;1" keyTimes="0;.7;1" calcMode="linear"/><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.1;.85;1" dur="3.2s" repeatCount="indefinite"/></g>`;
  return halos + zones + arrivee;
}

function marqueur(poste, numero, decalage = 0) {
  const [x0, y] = ANCRES[poste];
  const x = x0 - decalage * 22;
  const zones = poste === 'box' ? [[158, 10, 92, 90], [158, 136, 92, 90]] : ZONES_POSTE[poste].map((s) => SALLES[s]);
  return `${zones.map((z) => rect(z, 'fill="none" stroke="#F2B705" stroke-width="3"')).join('')}
    <g transform="translate(${x} ${y})"><circle r="9" fill="#FFD447" stroke="#1B2340" stroke-width="2"/><text y="3.8" font-size="11" font-weight="700" text-anchor="middle" fill="#1B2340">${numero}</text></g>`;
}

/**
 * @param {object} options
 *   mode : 'terrain' | 'simulation' | 'decor'
 *   faits, posteActif : état de l'acte 2
 *   marqueurs : [{ poste, numero }]
 *   description : texte alternatif du plan
 */
export function planSVG({ mode = 'decor', faits = {}, posteActif = null, marqueurs = [], description = '' } = {}) {
  const role = mode === 'terrain' ? 'group' : 'img';
  return `<svg class="plan" viewBox="0 0 340 236" role="${role}" aria-label="${esc(description)}">
    ${fond()}${mobilier()}
    ${mode === 'simulation' ? emplacementsSimulation() : patientsDecor()}
    ${marqueurs.map((m, i) => marqueur(m.poste, m.numero, marqueurs.slice(0, i).filter((n) => n.poste === m.poste).length)).join('')}
    ${mode === 'terrain' ? postesInteractifs(faits, posteActif) : ''}
  </svg>`;
}

// ---------------------------------------------------------------------------
// Animation d'une journée simulée
// ---------------------------------------------------------------------------

function remplir(svg, zone, gravites, total) {
  const groupe = svg.querySelector(`[data-zone="${zone}"]`);
  const places = groupe.querySelectorAll('use');
  const ordre = [];
  for (const g of ['urgent', 'standard', 'leger']) for (let k = 0; k < (gravites[g] ?? 0); k += 1) ordre.push(g);
  while (ordre.length < total) ordre.push('urgent');
  places.forEach((place, i) => {
    if (i < ordre.length) {
      place.setAttribute('href', `#p-${ordre[i]}`);
      place.style.display = '';
    } else {
      place.style.display = 'none';
    }
  });
  const reste = ordre.length - places.length;
  groupe.querySelector('[data-deborde]').textContent = reste > 0 ? `+${reste}` : '';
}

/** Affiche un échantillon (un quart d'heure) sur le plan. Renvoie la zone qui chauffe. */
export function afficherEchantillon(svg, e) {
  remplir(svg, 'accueil', e.gravites.accueil, e.accueil);
  remplir(svg, 'tri', e.gravites.tri, e.tri);
  remplir(svg, 'attente', e.gravites.attente, e.attente);
  remplir(svg, 'resultats', e.gravites.resultats, e.resultats);
  remplir(svg, 'imagerie', e.gravites.imagerie, e.imagerie);
  // Box : les patients en consultation, puis ceux qui y attendent un lit, puis le circuit court
  const box = { urgent: e.gravites.box.urgent, standard: e.gravites.box.standard, leger: e.gravites.box.leger + e.soins };
  remplir(svg, 'box', box, Math.max(e.boxOccupes, e.box) + e.soins);

  let chaude = null;
  let ratioMax = 1;
  for (const [zone, seuil] of Object.entries(SEUILS)) {
    const ratio = e[zone] / seuil;
    if (ratio >= ratioMax) {
      ratioMax = ratio;
      chaude = zone;
    }
  }
  for (const zone of Object.keys(SEUILS)) {
    svg.querySelector(`[data-halo="${zone}"]`).classList.toggle('visible', zone === chaude);
    svg.querySelector(`[data-alerte="${zone}"]`).classList.toggle('visible', zone === chaude);
  }
  return chaude;
}

/**
 * Joue la journée de 6 h à minuit en `duree` millisecondes.
 * @returns {{ finir: () => void, arreter: () => void }}
 */
export function animerJournee(svg, echantillons, { duree = 10000, reduit = false, surEchantillon, surFin }) {
  const debutJournee = echantillons.findIndex((e) => e.minute >= 6 * 60);
  const sequence = echantillons.slice(Math.max(0, debutJournee));
  let raf = null;
  let fini = false;
  const terminer = () => {
    if (fini) return;
    fini = true;
    if (raf) cancelAnimationFrame(raf);
    const e = sequence[sequence.length - 1];
    surEchantillon?.(e, afficherEchantillon(svg, e));
    surFin?.();
  };
  if (reduit) {
    // Pas d'animation : on montre l'heure de pointe, puis la fin de journée
    const pointe = sequence.reduce((m, e) => (e.attente + e.resultats > m.attente + m.resultats ? e : m), sequence[0]);
    surEchantillon?.(pointe, afficherEchantillon(svg, pointe));
    fini = true;
    surFin?.();
    return { finir: () => {}, arreter: () => {} };
  }
  let debut = null;
  let dernier = -1;
  const pas = (t) => {
    if (fini) return;
    if (debut === null) debut = t;
    const progression = Math.min(1, (t - debut) / duree);
    const i = Math.min(sequence.length - 1, Math.floor(progression * sequence.length));
    if (i !== dernier) {
      dernier = i;
      surEchantillon?.(sequence[i], afficherEchantillon(svg, sequence[i]));
    }
    if (progression < 1) raf = requestAnimationFrame(pas);
    else terminer();
  };
  raf = requestAnimationFrame(pas);
  return {
    finir: terminer,
    arreter: () => {
      fini = true;
      if (raf) cancelAnimationFrame(raf);
    },
  };
}
