/**
 * Sélecteurs : tout ce qui se déduit de l'état de la partie, sans le modifier.
 * Fonctions pures, partagées par le réducteur, les commandes et l'interface.
 */

import {
  POSTES, VARIANTES_POSTES, ACTE3, OBSTACLES_TEXTES, CARTES_TEXTES, REORGANISER, BAREME, ETAPES, REACTIONS, ACTE5,
} from '../donnees/contenu.js';
import {
  CARTES, CARTES_PAR_ID, OBSTACLES, TOUT_REORGANISER, BONUS_IDEE, SEUIL_ARRET_MALADIE, EVENEMENTS,
  GAIN_POSSIBLE, CARTES_CHARGE_TRI, EVENEMENTS_SIMULES,
} from '../donnees/scenario.js';

export const ID_REORGANISER = TOUT_REORGANISER.id;
const borner = (v, min, max) => Math.min(max, Math.max(min, v));

// ---------------------------------------------------------------------------
// Rôles
// ---------------------------------------------------------------------------

const ROLE_PAR_PHASE = {
  'defi-dialogue': 'apprenant',
  'defi-blocs': 'apprenant',
  'defi-coach': 'coach',
  terrain: 'apprenant',
  'terrain-bilan': 'apprenant',
  cible: 'apprenant',
  'cible-coach': 'coach',
  parking: 'apprenant',
  preparation: 'apprenant',
  coach: 'coach',
  simulation: 'apprenant',
  resultat: 'apprenant',
  conclusion: 'apprenant',
  // L'acte 5 (cas-reel) se joue à deux, sans rôle
};

/** Le rôle qui doit agir maintenant (null pour les écrans communs : accueil, rideaux, acte 5, fin). */
export const roleRequis = (etat) => ROLE_PAR_PHASE[etat.phase] ?? null;

export const deuxAppareils = (etat) => etat.mode === 'deux-appareils';
export const autreRole = (role) => (role === 'coach' ? 'apprenant' : 'coach');

/** La place (rôle de départ) d'un appareil dans le binôme, ou null s'il n'y est pas assis. */
export function placeDeLAppareil(etat, appareil) {
  if (!appareil || !etat.appareils) return null;
  if (etat.appareils.apprenant === appareil) return 'apprenant';
  if (etat.appareils.coach === appareil) return 'coach';
  return null;
}

/** Le rôle que tient un appareil maintenant : celui de sa place, inversé après l'échange des rôles. */
export function roleDeLAppareil(etat, appareil) {
  const place = placeDeLAppareil(etat, appareil);
  return place && etat.rolesEchanges ? autreRole(place) : place;
}

/** Le rôle que tient maintenant l'appareil assis à une place (pour proposer une reprise de place). */
export const roleDeLaPlace = (etat, place) => (etat.rolesEchanges ? autreRole(place) : place);

export const binomeComplet = (etat) => Boolean(etat.appareils?.apprenant && etat.appareils?.coach);

/** L'acte affiché sur le rail de progression. */
export function acteCourant(etat) {
  if (etat.phase === 'rideau') return etat.rideau;
  return etat.chrono.acte;
}

// ---------------------------------------------------------------------------
// Acte 2 : postes et cartes fait/opinion
// ---------------------------------------------------------------------------

/** Le contenu d'un poste dans la variante jouée. */
export function poste(variante, id) {
  const base = POSTES[id];
  const surcharge = VARIANTES_POSTES[variante]?.[id];
  if (!surcharge?.observer) return base;
  return { ...base, observer: { ...base.observer, ...surcharge.observer } };
}

/** Ce que rapporte une action de terrain : la carte à trier, la mesure, les obstacles et l'idée. */
export function infoAction(variante, { poste: idPoste, type, question }) {
  const p = poste(variante, idPoste);
  if (type === 'observer') {
    const o = p.observer;
    return { ...o.carte, mesure: o.mesure, texte: o.texte, revele: o.revele ?? [], idee: o.idee ?? null };
  }
  const q = p.interviews[question];
  return { ...q, revele: q.revele ?? [], idee: q.idee ?? null };
}

export const trisJustes = (etat) => etat.terrain.tris.filter((t) => t.juste).length;

// ---------------------------------------------------------------------------
// Obstacles et cartes d'expérience
// ---------------------------------------------------------------------------

export const cycleCourant = (etat) => etat.cycles[etat.cycles.length - 1] ?? null;

/** Les post-its du parking, dans l'ordre de leur découverte. */
export function parking(etat) {
  const cycle = cycleCourant(etat);
  return Object.entries(etat.obstacles).map(([id, info]) => {
    const traite = etat.cycles.find((c) => c.obstacle === id && c.semaine && c !== cycle);
    return {
      id,
      ...OBSTACLES_TEXTES[id],
      source: info.source,
      // Au cycle 4, la crise des lits met l'obstacle O6 en avant, même s'il était déjà repéré
      nouveau: Boolean(cycle) && (info.cycle === cycle.numero || (cycle.numero === 4 && id === 'O6')),
      traiteAuCycle: traite?.numero ?? null,
      horsPerimetre: Boolean(OBSTACLES[id].horsPerimetre),
    };
  });
}

const ideeUtilisable = (etat, carte) => (carte.idee && etat.terrain.idees.includes(carte.idee) ? carte.idee : null);

/** Une carte telle qu'elle s'affiche : textes, coût, idée du terrain, jouable ou non. */
export function decrireCarte(etat, id) {
  if (id === ID_REORGANISER) {
    const toutesEnPlace = TOUT_REORGANISER.cartes.every((c) => etat.cartesActives.includes(c));
    const trop = TOUT_REORGANISER.cout > etat.budget;
    return {
      id, titre: REORGANISER.titre, detail: REORGANISER.detail, charge: REORGANISER.charge, poste: REORGANISER.poste,
      cout: TOUT_REORGANISER.cout, piege: true, idee: null,
      jouable: !toutesEnPlace && !trop, raison: toutesEnPlace ? 'dejaEnPlace' : trop ? 'budgetInsuffisant' : null,
    };
  }
  const c = CARTES_PAR_ID[id];
  const active = etat.cartesActives.includes(id);
  const trop = c.cout > etat.budget;
  return {
    id, ...CARTES_TEXTES[id], cout: c.cout, piege: Boolean(c.piege), idee: ideeUtilisable(etat, c),
    jouable: !active && !trop, raison: active ? 'dejaEnPlace' : trop ? 'budgetInsuffisant' : null,
  };
}

/** Les cartes proposées pour un obstacle, plus le piège transversal « Tout réorganiser d'un coup ». */
export function cartesPourObstacle(etat, obstacle) {
  const ids = CARTES.filter((c) => c.obstacles.includes(obstacle)).map((c) => c.id);
  return [...ids, ID_REORGANISER].map((id) => decrireCarte(etat, id));
}

export const estPiege = (id) => id === ID_REORGANISER || Boolean(CARTES_PAR_ID[id]?.piege);

/** Erreur que le coach devrait détecter : carte piège, carte sans lien avec l'obstacle ou plusieurs obstacles. */
export function erreurExperience(cycle) {
  if (!cycle?.carte) return false;
  if (estPiege(cycle.carte)) return true;
  return !CARTES_PAR_ID[cycle.carte].obstacles.includes(cycle.obstacle);
}

/**
 * Ce que la semaine va appliquer : cartes en vigueur, moral, événement, coût.
 * Partagé par la commande qui lance la simulation et par le réducteur, pour rester cohérents.
 */
export function preparerSemaine(etat) {
  const cycle = cycleCourant(etat);
  const reorganiser = cycle.carte === ID_REORGANISER;
  const nouvelles = reorganiser
    ? TOUT_REORGANISER.cartes.filter((id) => !etat.cartesActives.includes(id))
    : [cycle.carte];
  const details = [];
  let ideeUtilisee = null;
  if (reorganiser) {
    details.push({ cle: 'reorganiser', valeur: TOUT_REORGANISER.moral });
  } else {
    const carte = CARTES_PAR_ID[cycle.carte];
    if (carte.moral) details.push({ cle: 'carte', valeur: carte.moral });
    ideeUtilisee = ideeUtilisable(etat, carte);
    if (ideeUtilisee) details.push({ cle: 'idee', personnage: ideeUtilisee, valeur: BONUS_IDEE });
  }
  let moral = borner(etat.moral + details.reduce((s, d) => s + d.valeur, 0), 0, 100);
  let evenement = null;
  if (moral < SEUIL_ARRET_MALADIE && !etat.arretMaladie) {
    evenement = 'absente';
    details.push({ cle: 'arret', valeur: EVENEMENTS.absente.moral });
    moral = borner(moral + EVENEMENTS.absente.moral, 0, 100);
  }
  const cartes = [...etat.cartesActives, ...nouvelles];
  // Événements surprise reçus et pas encore passés par une semaine : ils durent ce cycle
  const declenches = evenementsEnAttente(etat).map((ev) => ev.id);
  const simules = declenches.filter((id) => EVENEMENTS_SIMULES.includes(id));
  const tous = [...simules, ...(evenement ? [evenement] : [])];
  return {
    cartes,
    nouvelles,
    moral,
    moralDetails: details,
    ideeUtilisee,
    evenement,
    declenches,
    perturbee: simules.length > 0,
    cout: reorganiser ? TOUT_REORGANISER.cout : CARTES_PAR_ID[cycle.carte].cout,
    o3: !etat.obstacles.O3 && nouvelles.some((id) => CARTES_CHARGE_TRI.includes(id)),
    contexte: { moral, cycle: cycle.numero, evenement: tous.length ? tous : null },
    // La même semaine sans les événements surprise : la situation à laquelle le service revient ensuite
    contexteNormal: { moral, cycle: cycle.numero, evenement },
  };
}

// ---------------------------------------------------------------------------
// Événements surprise
// ---------------------------------------------------------------------------

/** Les événements reçus qui n'ont pas encore pesé sur une semaine simulée. */
export const evenementsEnAttente = (etat) => (etat.evenements ?? []).filter((ev) => ev.semaine === null);

/** L'événement à afficher en plein écran : le premier pas encore lu (ou dont la décision attend). */
export const evenementAffiche = (etat) => (etat.evenements ?? []).find((ev) => !ev.vu) ?? null;

// ---------------------------------------------------------------------------
// Acte 3 : condition cible
// ---------------------------------------------------------------------------

const bloc = (colonne, id) => ACTE3.colonnes.find((c) => c.id === colonne).blocs.find((b) => b.id === id);

/** Analyse une condition cible : complète, cohérente, critères remplis, erreur détectable. */
export function analyserCible(choix) {
  if (!choix) return null;
  const ind = bloc('indicateur', choix.indicateur);
  const val = bloc('valeur', choix.valeur);
  const ech = bloc('echeance', choix.echeance);
  const per = bloc('perimetre', choix.perimetre);
  const complet = Boolean(ind && val && ech && per);
  if (!complet) return { complet, ind, val, ech, per };
  const incoherent = !ind.piege && !val.irrealiste && val.indicateur !== ind.id;
  const criteres = {
    mesurable: !ind.piege,
    etat: !ind.piege,
    horizon: !ech.tropLoin,
    ambitieuse: !ind.piege && !val.irrealiste,
    direction: !ind.piege,
  };
  const sujet = ind.piege ? ind.texte.toLowerCase() : ind.phrase;
  const phrase = `${ech.texte}, ${sujet} ${val.texte}, ${per.texte.charAt(0).toLowerCase()}${per.texte.slice(1)}.`;
  return { complet, incoherent, criteres, erreur: Boolean(ind.piege || val.irrealiste || ech.tropLoin), phrase, ind, val, ech, per };
}

/** La condition cible est-elle atteinte par ce résultat, au cycle donné ? */
export function cibleAtteinte(choix, resultat, numeroCycle) {
  const a = analyserCible(choix);
  if (!a?.complet || a.ind.piege || a.val.irrealiste || a.incoherent) return false;
  if (numeroCycle > a.ech.semaines) return false;
  return resultat[a.ind.mesure] <= a.val.minutes;
}

// ---------------------------------------------------------------------------
// Acte 4 : résultat d'une expérience
// ---------------------------------------------------------------------------

/** Curseur de prédiction : de 2 h 00 à la valeur actuelle + 30 min, par pas de 5 min. */
export function bornesPrediction(cycle) {
  const actuel = Math.round(cycle.avant.mediane / 5) * 5;
  const max = actuel + 30;
  const min = Math.min(120, max - 60);
  return { min, max, actuel, pas: 5 };
}

/**
 * La situation laissée par un cycle : après un éventuel retour en arrière, et sans l'événement surprise qui a
 * perturbé la semaine (il ne dure qu'un cycle).
 */
export const situationApres = (cycle) => {
  if (cycle.retour || !cycle.semaine) return cycle.avant;
  return cycle.semaine.resultatNormal ?? cycle.semaine.resultat;
};

export const ecartPrediction = (cycle) => Math.abs(Math.round(cycle.semaine.resultat.mediane) - cycle.prediction);

export function pointsPrediction(ecart) {
  return BAREME.prediction.find((p) => ecart <= p.ecartMax)?.points ?? 0;
}

/** Type de résultat, qui détermine les 3 conclusions proposées. */
export function typeResultat(cycle) {
  if (!cycle?.semaine) return null;
  if (cycle.obstacle === 'O6') return 'horsPerimetre';
  if (cycle.semaine.perturbee) return 'perturbee';
  const delta = cycle.semaine.resultat.mediane - cycle.avant.mediane;
  if (delta >= 5) return 'pire';
  if (delta > -5) return 'aucun';
  if (cycle.semaine.o3) return 'effetSecondaire';
  if (cycle.semaine.resultat.mediane > cycle.prediction + 10) return 'moinsBien';
  return 'conforme';
}

/** Ordre d'affichage des 3 conclusions (il tourne d'un cycle à l'autre). */
export function ordreConclusions(numero) {
  const ordre = ['juste', 'generalisation', 'coupable'];
  const decalage = numero % 3;
  return [...ordre.slice(decalage), ...ordre.slice(0, decalage)];
}

export const peutRevenir = (cycle) => Boolean(cycle?.semaine) && !cycle.retour && (typeResultat(cycle) === 'pire' || estPiege(cycle.carte));

/** Effets cachés révélés après la simulation, avec le poste où les afficher sur le plan. */
export function effetsCaches(variante, cycle) {
  const effets = [];
  if (cycle.carte === ID_REORGANISER) {
    effets.push({ poste: REORGANISER.poste, texte: REORGANISER.effet });
  } else {
    const textes = CARTES_TEXTES[cycle.carte];
    const effet = textes.effets.find((e) => (!e.variantes || e.variantes.includes(variante)) && (!e.sauf || !cycle.cartesAvant.includes(e.sauf)));
    effets.push({ poste: textes.poste, texte: effet.texte });
  }
  if (cycle.semaine.o3) effets.push({ poste: 'tri', texte: OBSTACLES_TEXTES.O3.alerte });
  return effets;
}

/**
 * Valeur d'une étape, comme la mesure l'apprenant sur le terrain (bible, acte 2) : des moyennes,
 * sauf l'attente avant le médecin, donnée en médiane depuis l'arrivée.
 */
export const valeurEtape = (situation, cle) => (cle === 'medecin' ? situation.attenteMedecin : situation.etapes[cle]);

/** Les étapes dont l'attente a le plus changé (au moins 3 min). */
export function changementsMesures(avant, apres) {
  return Object.keys(ETAPES)
    .map((cle) => ({ cle, avant: valeurEtape(avant, cle), apres: valeurEtape(apres, cle) }))
    .map((m) => ({ ...m, delta: m.apres - m.avant }))
    .filter((m) => Math.abs(m.delta) >= 3)
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
    .slice(0, 3);
}

/** Les attentes les plus longues de la situation (pour le résumé de la situation actuelle). */
export function attentesPrincipales(situation, nombre = 3) {
  return Object.keys(ETAPES)
    .map((cle) => ({ cle, valeur: valeurEtape(situation, cle) }))
    .sort((a, b) => b.valeur - a.valeur)
    .slice(0, nombre);
}

const ACHATS = ['automate-bio', 'scanner-2', 'logiciel'];
const PRISE_DE_SANG = ['prelever-tri'];

/** La réaction de patient affichée après la simulation. */
export function reactionPatient(cycle) {
  const delta = cycle.semaine.resultat.mediane - cycle.avant.mediane;
  if (cycle.obstacle === 'O6') return REACTIONS.lits[0];
  const textes = cycle.carte === ID_REORGANISER ? REORGANISER : CARTES_TEXTES[cycle.carte];
  if (delta <= -20) return PRISE_DE_SANG.includes(cycle.carte) ? REACTIONS.grosGain[1] : REACTIONS.grosGain[0];
  if (delta <= -5) return REACTIONS.petitGain[cycle.numero % 2];
  if (delta < 5) return ACHATS.includes(cycle.carte) ? REACTIONS.aucun[1] : REACTIONS.aucun[0];
  return textes.poste === 'tri' ? REACTIONS.pire[1] : REACTIONS.pire[0];
}

// ---------------------------------------------------------------------------
// Acte 5 : le cas réel
// ---------------------------------------------------------------------------

/** La question affichée, ou null hors des questions. */
export function questionCasReel(etat) {
  if (etat.phase !== 'cas-reel' || etat.casReel?.etape !== 'question') return null;
  return ACTE5.questions[etat.casReel.question] ?? null;
}

/** La question affichée a-t-elle déjà reçu sa réponse (vrai chiffre révélé) ? */
export const casReelRevele = (etat) => Boolean(etat.casReel) && etat.casReel.reponses.length > etat.casReel.question;

/** Ramène une estimation dans les bornes du curseur, au pas près (null si ce n'est pas un nombre). */
export function bornerEstimation(question, valeur) {
  const v = Number(valeur);
  if (valeur === null || valeur === '' || !Number.isFinite(v)) return null;
  const arrondi = question.min + Math.round((v - question.min) / question.pas) * question.pas;
  return borner(arrondi, question.min, question.max);
}

/** La valeur du curseur : l'estimation en cours, sinon la valeur de départ. */
export const estimationCourante = (etat, question) => etat.casReel?.estimation ?? question.depart;

/** Les estimations qui rapportent des points : à moins de 20 % du vrai chiffre (bornes entières comprises). */
export function zonePoints(question) {
  const marge = BAREME.casReel.tolerance * question.reponse;
  const pas = question.pas;
  const de = Math.ceil((question.reponse - marge) / pas) * pas;
  const a = Math.floor((question.reponse + marge) / pas) * pas;
  // « à moins de 20 % » : une valeur pile à 20 % ne compte pas
  return {
    de: question.reponse - de === marge ? de + pas : de,
    a: a - question.reponse === marge ? a - pas : a,
  };
}

export function reponseJuste(question, valeur) {
  if (question.type === 'vraiFaux') return valeur === question.reponse;
  return Math.abs(valeur - question.reponse) < BAREME.casReel.tolerance * question.reponse;
}

export function scoreCasReel(etat) {
  const reponses = etat.casReel?.reponses ?? [];
  const justes = reponses.filter((r) => r.juste).length;
  return { justes, repondues: reponses.length, total: ACTE5.questions.length, points: justes * BAREME.casReel.points };
}

// ---------------------------------------------------------------------------
// Score, badges et profil (bible, section 11)
// ---------------------------------------------------------------------------

export function scoreCoach(etat) {
  let score = 0;
  const justifies = new Set();
  for (const d of etat.journalCoach) {
    if (d.decision === 'solution') score += BAREME.coach.solution;
    else if (d.decision === 'valider') score += d.erreur ? BAREME.coach.validerErreur : BAREME.coach.validerCorrect;
    else if (d.decision === 'renvoyer' && d.erreur && !justifies.has(d.contexte)) {
      score += BAREME.coach.renvoiJustifie;
      justifies.add(d.contexte);
    }
  }
  return { score, renvoisJustifies: justifies.size };
}

export function calculerScore(etat) {
  const simules = etat.cycles.filter((c) => c.semaine);

  // Apprentissage : prédictions, conclusions, notes (rien pour un cycle « tout réorganiser »)
  let apprentissage = 0;
  const ecarts = [];
  for (const c of simules) {
    const ecart = ecartPrediction(c);
    ecarts.push(ecart);
    if (c.carte === ID_REORGANISER) continue;
    apprentissage += pointsPrediction(ecart);
    if (c.conclusion?.juste) apprentissage += BAREME.conclusionJuste;
    if (c.note?.trim()) apprentissage += BAREME.noteLibre;
  }
  // Acte 5 : 10 points par réponse juste ou estimation à moins de 20 %
  const casReel = scoreCasReel(etat);
  apprentissage += casReel.points;

  // Rigueur
  const coach = scoreCoach(etat);
  // Une cible retenue par le jeu pour un binôme en retard (regles.js, RATTRAPAGE) ne rapporte aucun critère
  const cible = etat.cible.validee && !etat.cible.parDefaut ? analyserCible(etat.cible.choix) : null;
  const criteres = cible ? Object.values(cible.criteres).filter(Boolean).length : 0;
  const sansPiege = simules.filter((c) => !estPiege(c.carte)).length;
  const retours = etat.cycles.filter((c) => c.retour).length;
  const remonte = simules.some((c) => c.carte === 'remonter-direction');
  // Bonnes décisions lors des événements surprise (bible, section 9)
  const decisions = (etat.evenements ?? []).filter((ev) => ev.juste).reduce((s, ev) => s + (BAREME.evenementJuste[ev.id] ?? 0), 0);
  const b = BAREME.rigueur;
  const pointsRigueur = trisJustes(etat) * b.triJuste + criteres * b.critereCible + sansPiege * b.cycleSansPiege
    + coach.score + retours * BAREME.retourArriere + (remonte ? BAREME.remonterDirection : 0) + decisions;

  // Résultat : gain des cycles 1 à 3 rapporté au gain possible, puis part de la crise des lits compensée
  const c13 = simules.filter((c) => c.numero <= 3);
  const gain = c13.length ? etat.depart.mediane - situationApres(c13[c13.length - 1]).mediane : 0;
  const partCycles = borner(gain / GAIN_POSSIBLE[etat.variante], 0, 1);
  const c4 = simules.find((c) => c.numero === 4);
  let partCrise = 0;
  if (c4) {
    const hausse = etat.crise ? etat.crise.apres.mediane - etat.crise.avant.mediane : 0;
    const recupere = c4.avant.mediane - situationApres(c4).mediane;
    partCrise = hausse > 0 ? borner(recupere / hausse, 0, 1) : 1;
  }

  const axes = {
    resultat: Math.round(100 * (BAREME.resultat.partCycles * partCycles + BAREME.resultat.partCrise * partCrise)),
    apprentissage: borner(Math.round((100 * apprentissage) / BAREME.apprentissageMax), 0, 100),
    rigueur: borner(Math.round((100 * pointsRigueur) / b.reference), 0, 100),
  };
  const total = Math.round(axes.resultat * BAREME.poids.resultat + axes.apprentissage * BAREME.poids.apprentissage + axes.rigueur * BAREME.poids.rigueur);
  return {
    axes,
    total,
    gain: Math.round(gain),
    ecartMoyen: ecarts.length ? ecarts.reduce((s, e) => s + e, 0) / ecarts.length : null,
    coach,
    casReel,
    pieges: simules.filter((c) => estPiege(c.carte)).length,
  };
}

export function badges(etat, score = calculerScore(etat)) {
  const simules = etat.cycles.filter((c) => c.semaine);
  const tris = etat.terrain.tris;
  const ideesUtilisees = simules.filter((c) => c.semaine.ideeUtilisee).length;
  return {
    gemba: Object.values(etat.obstacles).filter((o) => o.source === 'terrain').length >= 3,
    opinions: tris.length > 0 && trisJustes(etat) / tris.length >= 0.9,
    unObstacle: simules.length > 0 && !simules.some((c) => c.carte === ID_REORGANISER),
    predicteur: score.ecartMoyen !== null && score.ecartMoyen <= 15,
    coachPatient: !etat.journalCoach.some((d) => d.decision === 'solution'),
    coachExigeant: score.coach.renvoisJustifies >= 2,
    ecoute: ideesUtilisees >= 2,
    econome: Boolean(etat.cible.atteinte) && etat.cible.atteinte.budgetDepense < 30,
    sangFroid: (etat.evenements ?? []).some((ev) => ev.juste),
    cible: Boolean(etat.cible.atteinte),
  };
}

export function profil(score) {
  const { resultat, apprentissage, rigueur } = score.axes;
  if (rigueur < 40 && score.pieges >= 2) return 'pompiers';
  const valeurs = [resultat, apprentissage, rigueur];
  if (Math.max(...valeurs) - Math.min(...valeurs) <= 10) return 'equilibre';
  if (rigueur >= resultat && rigueur >= apprentissage) return 'rigueur';
  if (apprentissage >= resultat) return 'apprentissage';
  return 'resultat';
}
