/**
 * La salle : ce que pilote l'animateur pour toute la session (cahier des charges, sections 4, 7 et 8).
 *
 * Un document partagé de plus, à côté de ceux des binômes, avec son propre réducteur :
 * - la session ouverte : les binômes créés pendant cette session lui sont rattachés ;
 * - l'étape de la salle (acte) : 0 pendant la connexion, 1 une fois la partie lancée, 6 (ACTE_BILAN) quand le podium
 *   est affiché. MODIFIÉ le 04/12/2026 (cahier des charges, section 24.5) : l'animateur ne lance plus chaque acte.
 *   Il lance la partie une fois, puis chaque binôme avance à son rythme et finit chaque acte ;
 * - les événements surprise déclenchés (un seul de chaque) : ils touchent chaque binôme à son acte 4 ;
 * - le bilan (classement et défi collectif), écrit par l'écran animateur dès que la partie est lancée ;
 * - les noms d'équipe de la session, écrits par l'écran animateur dès la connexion (AJOUT du 06/12/2026).
 *
 * Ce fichier contient aussi les calculs sur l'ensemble des binômes : classement, défi collectif, chiffres de la salle.
 */

import { EVENEMENTS_TEXTES, BAREME, EQUIPE } from '../donnees/contenu.js';
import { calculerScore, analyserCible, estPiege, equipe, binomeComplet } from './selecteurs.js';

export const VERSION_SALLE = 1;
/** Étape 1 de la salle : la partie est lancée, les binômes jouent les actes 1 à 5 à leur rythme. */
export const PARTIE_EN_COURS = 1;
/** Étape 6 de la salle : le podium et le bilan collectif, après le cas réel. */
export const ACTE_BILAN = 6;
/** Les événements surprise ne touchent un binôme que pendant son acte 4. */
export const ACTE_EVENEMENTS = 4;

/** La partie a-t-elle été lancée par l'animateur ? (Une salle enregistrée avant le 04/12/2026 peut valoir 2 à 5.) */
export const partieLancee = (salle) => Number.isInteger(salle?.acte) && salle.acte >= PARTIE_EN_COURS;
/** Partie lancée, podium pas encore affiché. */
export const partieEnCours = (salle) => partieLancee(salle) && salle.acte < ACTE_BILAN;

/**
 * evenementsAuto : chaque binôme tire lui-même un événement au début des cycles 2 et 3 (section 23.4). L'animateur
 * peut couper ce tirage ; ses propres boutons restent actifs. Une salle enregistrée avant ce champ le lit comme vrai.
 */
export function etatInitialSalle() {
  return {
    version: VERSION_SALLE, session: null, ouverte: null, acte: null, lancements: {}, evenements: [], evenementsAuto: true,
    masques: {}, bilan: null, noms: {},
  };
}

/**
 * Noms d'équipe de la session, par code (AJOUT du 06/12/2026, section 25.3). L'écran animateur les écrit dès la
 * connexion : un nouveau binôme tire un nom libre, et un nom déjà pris est signalé sur l'écran du binôme.
 * cleNom compare deux noms sans tenir compte des majuscules, des accents ni des espaces.
 */
export const cleNom = (nom) => String(nom ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
export const nomsPris = (salle, code = null) => Object.entries(salle?.noms ?? {}).filter(([c]) => c !== code).map(([, nom]) => nom);

/**
 * Nom d'équipe tel que la salle le voit (section 23.5) : l'animateur peut masquer un nom déplacé, l'équipe est
 * alors affichée par son code.
 */
export const nomPourLaSalle = (salle, code, etat) => (salle?.masques?.[code] ? EQUIPE.nomMasque(code) : etat.nom);

/** Le tirage automatique des événements est-il actif pour cette salle ? */
export const evenementsAutoActifs = (salle) => salle?.evenementsAuto !== false;

export function reduireSalle(etat, action) {
  switch (action.type) {
    case 'SESSION_OUVERTE':
      if (!action.session) return etat;
      return { ...etatInitialSalle(), session: action.session, ouverte: action.instant, acte: 0, lancements: { 0: action.instant } };
    // MODIFIÉ le 04/12/2026 (section 24.5) : avant, ACTE_LANCE lançait chaque acte pour toute la salle
    case 'PARTIE_LANCEE':
      // Une seule fois : un second clic (ou un second écran animateur) ne change rien
      if (!etat.session || etat.acte !== 0) return etat;
      return { ...etat, acte: PARTIE_EN_COURS, lancements: { ...etat.lancements, [PARTIE_EN_COURS]: action.instant } };
    case 'BILAN_AFFICHE':
      // Le podium s'affiche sur l'écran projeté ; les binômes qui jouent encore continuent leur partie
      if (!partieEnCours(etat)) return etat;
      return { ...etat, acte: ACTE_BILAN, lancements: { ...etat.lancements, [ACTE_BILAN]: action.instant } };
    case 'EVENEMENT_DECLENCHE':
      if (!etat.session || !partieEnCours(etat) || !EVENEMENTS_TEXTES[action.evenement]) return etat;
      if (etat.evenements.some((ev) => ev.id === action.evenement)) return etat;
      return {
        ...etat,
        evenements: [...etat.evenements, { id: action.evenement, numero: etat.evenements.length + 1, instant: action.instant }],
      };
    case 'NOM_MASQUE': {
      if (!etat.session || typeof action.code !== 'string' || typeof action.masque !== 'boolean') return etat;
      if (Boolean(etat.masques?.[action.code]) === action.masque) return etat;
      const masques = { ...(etat.masques ?? {}) };
      if (action.masque) masques[action.code] = true;
      else delete masques[action.code];
      return { ...etat, masques };
    }
    case 'EVENEMENTS_AUTO_REGLES':
      if (!etat.session || typeof action.actif !== 'boolean' || evenementsAutoActifs(etat) === action.actif) return etat;
      return { ...etat, evenementsAuto: action.actif };
    case 'BILAN_MIS_A_JOUR':
      // Écrit dès le lancement de la partie : un binôme qui finit avant les autres voit son rang provisoire
      if (!partieLancee(etat) || JSON.stringify(action.bilan) === JSON.stringify(etat.bilan)) return etat;
      return { ...etat, bilan: action.bilan };
    // AJOUT du 06/12/2026 (section 25.3) : noms d'équipe de la session, écrits par l'écran animateur dès la connexion
    case 'NOMS_MIS_A_JOUR': {
      const { noms } = action;
      if (!etat.session || !noms || typeof noms !== 'object' || Array.isArray(noms)) return etat;
      if (!Object.entries(noms).every(([code, nom]) => /^\d{4}$/.test(code) && typeof nom === 'string' && nom.length <= 40)) return etat;
      if (JSON.stringify(noms) === JSON.stringify(etat.noms ?? {})) return etat;
      return { ...etat, noms };
    }
    case 'SESSION_FERMEE':
      return etat.session ? etatInitialSalle() : etat;
    default:
      return etat;
  }
}

/** Le binôme suit-il la session ouverte (lancement de la partie, événements, bilan) ? */
export const suitLaSalle = (salle, etat) => Boolean(salle?.session) && etat?.session === salle.session;

// SUPPRIMÉ le 04/12/2026 (section 24.5) : retardSurLaSalle et DELAI_RATTRAPAGE. Quand l'animateur lançait un acte
// qu'un binôme n'avait pas atteint, le jeu terminait ses actes en retard avec des choix par défaut (section 21). Un
// binôme finit désormais chaque acte lui-même.

/** L'acte où en est un binôme : 0 avant de commencer, 1 à 5 pendant la partie, 6 une fois fini. */
export function acteDuBinome(etat) {
  if (etat.phase === 'fin') return ACTE_BILAN;
  return etat.variante && Number.isInteger(etat.chrono?.acte) ? etat.chrono.acte : 0;
}

/**
 * Tous les binômes ont-ils fini ? Au moins un binôme ; un binôme qui attend encore son partenaire ne compte pas. Un
 * binôme complet qui choisit encore son nom, ou au tutoriel, compte (il n'a pas fini).
 */
export function tousFinis(etats) {
  const partis = etats.filter((e) => e.variante || e.phase !== 'binome' || binomeComplet(e));
  return partis.length > 0 && partis.every((e) => e.phase === 'fin');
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

/**
 * Classement des binômes par score total (provisoire tant que la partie n'est pas finie), avec le blason de chaque
 * équipe. Les noms masqués par l'animateur y sont remplacés par le code de l'équipe.
 */
export function classement(binomes, salle = null) {
  return binomes
    .filter(({ etat }) => etat.variante)
    .map(({ code, etat }) => {
      const eq = equipe(etat);
      return {
        code, nom: nomPourLaSalle(salle, code, etat), embleme: eq.embleme.signe, couleur: eq.couleur.valeur,
        total: calculerScore(etat).total, fini: etat.phase === 'fin',
      };
    })
    .sort((a, b) => b.total - a.total || a.nom.localeCompare(b.nom, 'fr'));
}

/** Le bilan écrit dans la salle : ce que les joueurs affichent sur leur écran de fin. */
export function calculerBilan(binomes, salle = null) {
  return { classement: classement(binomes, salle), collectif: defiCollectif(binomes.map((b) => b.etat)) };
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
