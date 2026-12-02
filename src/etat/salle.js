/**
 * La salle : ce que pilote l'animateur pour toute la session (cahier des charges, sections 4, 7 et 8).
 *
 * Un document partagé de plus, à côté de ceux des binômes, avec son propre réducteur :
 * - la session ouverte : les binômes créés pendant cette session lui sont rattachés ;
 * - le dernier acte lancé : un binôme ne commence un acte que lorsque l'animateur l'a lancé ;
 * - les événements surprise déclenchés (un seul de chaque, pendant l'acte 4) ;
 * - le bilan (classement et défi collectif), écrit par l'écran animateur une fois le bilan lancé.
 *
 * Ce fichier contient aussi les calculs sur l'ensemble des binômes : classement, défi collectif, chiffres de la salle.
 */

import { EVENEMENTS_TEXTES, BAREME } from '../donnees/contenu.js';
import { calculerScore, analyserCible, estPiege } from './selecteurs.js';

export const VERSION_SALLE = 1;
/** Acte 6 : le bilan collectif, après le cas réel. */
export const ACTE_BILAN = 6;
/** Les événements surprise ne se déclenchent que pendant l'acte 4. */
export const ACTE_EVENEMENTS = 4;

export function etatInitialSalle() {
  return { version: VERSION_SALLE, session: null, ouverte: null, acte: null, lancements: {}, evenements: [], bilan: null };
}

export function reduireSalle(etat, action) {
  switch (action.type) {
    case 'SESSION_OUVERTE':
      if (!action.session) return etat;
      return { ...etatInitialSalle(), session: action.session, ouverte: action.instant, acte: 0, lancements: { 0: action.instant } };
    case 'ACTE_LANCE':
      // Un acte après l'autre : deux clics rapides de l'animateur ne sautent pas un acte
      if (!etat.session || action.acte !== etat.acte + 1 || action.acte > ACTE_BILAN) return etat;
      return { ...etat, acte: action.acte, lancements: { ...etat.lancements, [action.acte]: action.instant } };
    case 'EVENEMENT_DECLENCHE':
      if (!etat.session || etat.acte !== ACTE_EVENEMENTS || !EVENEMENTS_TEXTES[action.evenement]) return etat;
      if (etat.evenements.some((ev) => ev.id === action.evenement)) return etat;
      return {
        ...etat,
        evenements: [...etat.evenements, { id: action.evenement, numero: etat.evenements.length + 1, instant: action.instant }],
      };
    case 'BILAN_MIS_A_JOUR':
      if (etat.acte !== ACTE_BILAN || JSON.stringify(action.bilan) === JSON.stringify(etat.bilan)) return etat;
      return { ...etat, bilan: action.bilan };
    case 'SESSION_FERMEE':
      return etat.session ? etatInitialSalle() : etat;
    default:
      return etat;
  }
}

/** Le binôme suit-il la session ouverte (actes lancés par l'animateur, événements) ? */
export const suitLaSalle = (salle, etat) => Boolean(salle?.session) && etat?.session === salle.session;

/**
 * Délai laissé à un binôme en retard pour finir son geste, une fois qu'il voit l'acte suivant lancé (section 7).
 * Compté par chaque appareil à partir du moment où il le voit : un téléphone à l'heure mal réglée n'est pas pénalisé.
 * À calibrer lors des tests.
 */
export const DELAI_RATTRAPAGE = 30000;

/**
 * Binôme en retard : l'animateur a lancé un acte (ou le bilan) que le binôme n'a pas encore atteint.
 * Renvoie l'acte visé et les actes que le jeu terminera pour lui, ou null. L'acte 0 (connexion, tutoriel) n'est
 * jamais terminé à la place du binôme : il faut un binôme au complet pour jouer.
 */
export function retardSurLaSalle(salle, etat) {
  if (!suitLaSalle(salle, etat) || !etat.variante || etat.phase === 'fin') return null;
  const acte = etat.chrono.acte;
  if (acte === null || acte < 1 || !(salle.acte > acte)) return null;
  const actes = [];
  for (let a = acte; a < salle.acte; a++) actes.push(a);
  return { vers: salle.acte, actes };
}

// ---------------------------------------------------------------------------
// Calculs sur tous les binômes de la session
// ---------------------------------------------------------------------------

/** Minutes gagnées par un binôme sur le temps de passage médian (jamais négatif). */
export function minutesGagnees(etat) {
  if (!etat.depart || !etat.situation) return 0;
  return Math.max(0, Math.round(etat.depart.mediane - etat.situation.mediane));
}

/** Défi collectif : la somme des minutes gagnées, et l'objectif qui dépend du nombre de binômes. */
export function defiCollectif(etats) {
  const gagne = etats.reduce((s, e) => s + minutesGagnees(e), 0);
  const objectif = Math.max(1, etats.length) * BAREME.defiCollectifParBinome;
  return { gagne, objectif, part: Math.min(1, gagne / objectif), reussi: etats.length > 0 && gagne >= objectif };
}

/** Classement des binômes par score total (provisoire tant que la partie n'est pas finie). */
export function classement(binomes) {
  return binomes
    .filter(({ etat }) => etat.variante)
    .map(({ code, etat }) => ({ code, nom: etat.nom, total: calculerScore(etat).total, fini: etat.phase === 'fin' }))
    .sort((a, b) => b.total - a.total || a.nom.localeCompare(b.nom, 'fr'));
}

/** Le bilan écrit dans la salle : ce que les joueurs affichent sur leur écran de fin. */
export function calculerBilan(binomes) {
  return { classement: classement(binomes), collectif: defiCollectif(binomes.map((b) => b.etat)) };
}

/**
 * Les chiffres de la salle (« Ce que fait la salle »), du plus récent au plus ancien acte.
 * Renvoie des objets { cle, valeurs } : l'écran animateur les met en phrases avec contenu.js.
 */
export function chiffresDeLaSalle(etats) {
  const chiffres = [];
  const avecCas = etats.filter((e) => e.casReel?.reponses.length);
  if (avecCas.length) {
    const reponses = avecCas.flatMap((e) => e.casReel.reponses);
    chiffres.push({ cle: 'casReel', valeurs: [Math.round((100 * reponses.filter((r) => r.juste).length) / reponses.length)], part: null });
  }
  const avecCycle = etats.filter((e) => e.cycles?.[0]?.semaine);
  if (avecCycle.length) {
    const compte = {};
    avecCycle.forEach((e) => { compte[e.cycles[0].obstacle] = (compte[e.cycles[0].obstacle] ?? 0) + 1; });
    const [obstacle, n] = Object.entries(compte).sort((a, b) => b[1] - a[1])[0];
    chiffres.push({ cle: 'premierObstacle', valeurs: [n, avecCycle.length, obstacle], part: n / avecCycle.length });
    const pieges = avecCycle.filter((e) => e.cycles.some((c) => c.semaine && estPiege(c.carte))).length;
    chiffres.push({ cle: 'pieges', valeurs: [pieges], part: pieges / avecCycle.length });
  }
  // Une cible retenue par le jeu pour un binôme en retard ne dit rien des choix de la salle
  const avecCible = etats.filter((e) => e.cible?.validee && !e.cible.parDefaut);
  if (avecCible.length) {
    const passage = avecCible.filter((e) => analyserCible(e.cible.choix)?.ind.id === 'passage').length;
    chiffres.push({ cle: 'cible', valeurs: [passage, avecCible.length], part: passage / avecCible.length });
  }
  const tris = etats.flatMap((e) => e.terrain?.tris ?? []);
  if (tris.length) {
    const pc = Math.round((100 * tris.filter((t) => t.juste).length) / tris.length);
    chiffres.push({ cle: 'tris', valeurs: [pc], part: pc / 100 });
  }
  return chiffres;
}
