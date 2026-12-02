/**
 * Règles du jeu : le réducteur de la partie.
 *
 * reduire(etat, action) renvoie l'état suivant, ou le même objet si l'action n'est pas permise à ce moment.
 * Fonction pure : le hasard (variante, nom du binôme), l'heure (instant) et les résultats du moteur
 * (resultat, depart, crise) sont fournis par l'action. Les mêmes actions rejouées donnent la même partie.
 */

import { ACTE1, ACTE2, ACTE3, ACTE5, TUTORIEL, ORDRE_POSTES, EVENEMENTS_TEXTES, BAREME } from '../donnees/contenu.js';
import { VARIANTES, OBSTACLES, DEPART, EVENEMENTS } from '../donnees/scenario.js';
import {
  ID_REORGANISER, infoAction, cycleCourant, decrireCarte, cartesPourObstacle, preparerSemaine, erreurExperience,
  analyserCible, cibleAtteinte, peutRevenir, bornesPrediction, questionCasReel, casReelRevele, bornerEstimation,
  estimationCourante, reponseJuste,
} from './selecteurs.js';

export const VERSION = 3;

/** Code de binôme : 4 chiffres (bible, section 3). */
const CODE_BINOME = /^\d{4}$/;
const PLACES = ['apprenant', 'coach'];

/** Acte 5 : étape (intro, question, fin), question affichée, curseur en cours, réponses données. */
const casReelInitial = () => ({ etape: 'intro', question: 0, estimation: null, reponses: [] });

export function etatInitial() {
  return {
    version: VERSION,
    mode: 'un-appareil',
    phase: 'accueil',
    nom: null,
    // Mode deux appareils : code du binôme et appareil assis à chaque place. Une place est le rôle de départ :
    // après l'échange des rôles, l'appareil de la place « apprenant » devient coach (selecteurs.roleDeLAppareil).
    code: null,
    appareils: { apprenant: null, coach: null },
    // Session de l'écran animateur ouverte à la création de la partie (null : le binôme avance seul)
    session: null,
    // Événements surprise reçus de l'animateur : numéros déjà traités, et ceux qui touchent la partie (acte 4)
    evenementsRecus: [],
    evenements: [],
    variante: null,
    tutoriel: 0,
    rideau: null,
    chrono: { acte: null, debut: null, journal: [], coupsDePouce: [] },
    depart: null,
    situation: null,
    moral: DEPART.moral,
    budget: DEPART.budget,
    defi: { bulle: 0, tentatives: 0, dernier: null, erreurs: [], reussi: false },
    terrain: { jetons: ACTE2.jetons, poste: null, faits: {}, carte: null, tris: [], idees: [] },
    obstacles: {},
    cible: { choix: null, tentatives: 0, renvoi: null, validee: false, atteinte: null },
    journalCoach: [],
    cartesActives: [],
    cycles: [],
    rolesEchanges: false,
    arretMaladie: null,
    crise: null,
    casReel: casReelInitial(),
    // Actes terminés par le jeu parce que le binôme était en retard sur la salle : { acte, vers, instant }
    rattrapages: [],
  };
}

const cloner = (objet) => JSON.parse(JSON.stringify(objet));

function fermerActe(e, instant) {
  if (e.chrono.acte !== null && e.chrono.debut !== null) {
    e.chrono.journal.push({ acte: e.chrono.acte, debut: e.chrono.debut, fin: instant });
  }
}

function ouvrirRideau(e, acte, instant) {
  fermerActe(e, instant);
  e.phase = 'rideau';
  e.rideau = acte;
  e.chrono.acte = acte;
  e.chrono.debut = instant;
}

const existeDansVariante = (variante, id) => !OBSTACLES[id].variantes || OBSTACLES[id].variantes.includes(variante);

function reveler(e, id, source, cycle = null) {
  if (e.obstacles[id] || !existeDansVariante(e.variante, id)) return false;
  e.obstacles[id] = { source, cycle };
  return true;
}

function demarrerCycle(e, numero) {
  const cycle = {
    numero,
    avant: e.situation,
    cartesAvant: [...e.cartesActives],
    obstacle: null,
    carte: null,
    prediction: null,
    coach: { question: 0, feuVert: false, renvoi: null, solution: null },
    revelations: [],
    semaine: null,
    conclusion: null,
    note: '',
    retour: false,
  };
  e.cycles.push(cycle);

  if (numero === 4) {
    // La crise des lits s'impose à tous, qu'on ait repéré l'obstacle ou non
    if (reveler(e, 'O6', 'crise', 4)) cycle.revelations.push('O6');
  } else if (numero >= 2 || Object.keys(e.obstacles).length === 0) {
    // Un obstacle marquant non repéré se révèle de lui-même quand il devient le goulot
    const prochain = VARIANTES[e.variante].visibles.find((id) => !e.obstacles[id]);
    if (prochain && reveler(e, prochain, 'auto', numero)) cycle.revelations.push(prochain);
  }
  e.phase = 'parking';
}

/**
 * Termine un acte à la place d'un binôme en retard (cahier des charges, section 7), sans lui donner de points :
 * - acte 1 : le défi est tenu pour reformulé (rien n'est noté) ;
 * - acte 2 : la visite s'arrête, une carte ouverte mais pas triée est reposée sans tri ;
 * - acte 3 : une cible proposée au coach et sans erreur est gardée ; sinon le jeu retient celle de l'exemple, qui ne
 *   rapporte aucun point de critère ;
 * - acte 4 : un cycle dont la semaine n'est pas encore simulée est abandonné, les événements en suspens sont
 *   refermés sans décision ;
 * - acte 5 : les questions sans réponse ne rapportent rien.
 * Le coach ne valide rien à la place de personne : aucune décision n'entre dans son journal.
 */
function terminerParDefaut(e, etatAvant, acte) {
  if (acte === 1 && !e.defi.reussi) {
    e.defi.dernier = Object.fromEntries(ACTE1.colonnes.map((col) => [col.id, col.blocs.find((b) => b.juste).id]));
    e.defi.erreurs = [];
    e.defi.reussi = true;
    e.defi.parDefaut = true;
  }
  if (acte === 2) {
    e.terrain.carte = null;
    e.terrain.poste = null;
  }
  if (acte === 3 && !e.cible.validee) {
    const proposee = etatAvant.phase === 'cible-coach' ? analyserCible(e.cible.choix) : null;
    if (!proposee?.complet || proposee.incoherent || proposee.erreur) {
      e.cible.choix = { ...ACTE3.parDefaut };
      e.cible.parDefaut = true;
    }
    e.cible.renvoi = null;
    e.cible.validee = true;
  }
  if (acte === 4) {
    const cycle = cycleCourant(e);
    if (cycle && !cycle.semaine) e.cycles.pop();
    e.evenements.forEach((ev) => { ev.vu = true; });
  }
}

export function reduire(etat, action) {
  const e = cloner(etat);
  const cycle = cycleCourant(e);

  switch (action.type) {
    // --- Connexion ---------------------------------------------------------
    case 'PARTIE_CREEE': {
      const neuf = etatInitial();
      neuf.phase = 'binome';
      neuf.nom = action.nom;
      neuf.session = action.session ?? null;
      neuf.chrono.acte = 0;
      neuf.chrono.debut = action.instant;
      return neuf;
    }
    case 'BINOME_CREE': {
      // Seulement sur un document neuf : on ne crée jamais un binôme par-dessus une partie existante
      if (etat.mode !== 'un-appareil' || etat.phase !== 'accueil') return etat;
      if (!CODE_BINOME.test(action.code ?? '') || !action.appareil) return etat;
      const neuf = etatInitial();
      neuf.mode = 'deux-appareils';
      neuf.code = action.code;
      neuf.appareils.apprenant = action.appareil;
      neuf.phase = 'binome';
      neuf.nom = action.nom;
      neuf.session = action.session ?? null;
      neuf.chrono.acte = 0;
      neuf.chrono.debut = action.instant;
      return neuf;
    }
    case 'APPAREIL_REJOINT': {
      // Sans place précisée, on prend la place libre. Avec une place, on la reprend même occupée :
      // c'est la reprise après une page fermée (le téléphone a perdu son identifiant d'appareil).
      if (etat.mode !== 'deux-appareils' || !action.appareil) return etat;
      const { apprenant, coach } = etat.appareils;
      if (apprenant === action.appareil || coach === action.appareil) return etat;
      const place = action.place ?? (!apprenant ? 'apprenant' : !coach ? 'coach' : null);
      if (!PLACES.includes(place)) return etat;
      e.appareils[place] = action.appareil;
      return e;
    }
    case 'ROLES_INVERSES':
      if (etat.mode !== 'deux-appareils' || etat.phase !== 'binome') return etat;
      e.appareils = { apprenant: etat.appareils.coach, coach: etat.appareils.apprenant };
      return e;
    case 'NOM_CHANGE':
      if (etat.phase !== 'binome') return etat;
      e.nom = action.nom;
      return e;
    case 'BINOME_VALIDE':
      if (etat.phase !== 'binome') return etat;
      if (etat.mode === 'deux-appareils' && !(etat.appareils.apprenant && etat.appareils.coach)) return etat;
      e.phase = 'tutoriel';
      e.tutoriel = 0;
      return e;
    case 'TUTORIEL_SUIVANT':
      if (etat.phase !== 'tutoriel' || etat.tutoriel >= TUTORIEL.length - 1) return etat;
      // À deux appareils, deux appuis simultanés ne doivent pas sauter une bulle
      if (action.depuis !== undefined && action.depuis !== etat.tutoriel) return etat;
      e.tutoriel += 1;
      return e;
    case 'PARTIE_COMMENCEE':
      if (etat.phase !== 'tutoriel' || !VARIANTES[action.variante]) return etat;
      e.variante = action.variante;
      e.depart = action.depart;
      e.situation = action.depart;
      ouvrirRideau(e, 1, action.instant);
      return e;
    case 'RIDEAU_FINI':
      if (etat.phase !== 'rideau') return etat;
      if (e.rideau === 1) e.phase = 'defi-dialogue';
      else if (e.rideau === 2) e.phase = 'terrain';
      else if (e.rideau === 3) e.phase = 'cible';
      else if (e.rideau === 4) demarrerCycle(e, 1);
      else if (e.rideau === 5) {
        e.phase = 'cas-reel';
        e.casReel = casReelInitial();
      }
      return e;
    case 'COUP_DE_POUCE':
      if (etat.chrono.coupsDePouce.includes(action.acte)) return etat;
      e.chrono.coupsDePouce.push(action.acte);
      return e;
    case 'RATTRAPAGE': {
      // L'animateur a lancé l'acte « jusqua » (6 : le bilan) : le jeu termine les actes en retard. Les deux appareils
      // peuvent l'envoyer : le second ne change plus rien.
      const vers = action.jusqua;
      const acte = etat.chrono.acte;
      if (!Number.isInteger(vers) || vers < 2 || vers > 6 || !etat.variante || etat.phase === 'fin') return etat;
      if (acte === null || acte < 1 || acte >= vers) return etat;
      e.rattrapages = [...(e.rattrapages ?? [])];
      for (let a = acte; a < vers; a++) {
        terminerParDefaut(e, etat, a);
        e.rattrapages.push({ acte: a, vers, instant: action.instant });
      }
      if (vers === 6) {
        fermerActe(e, action.instant);
        e.chrono.acte = null;
        e.chrono.debut = null;
        e.phase = 'fin';
      } else {
        ouvrirRideau(e, vers, action.instant);
      }
      return e;
    }

    // --- Acte 1 : le défi --------------------------------------------------
    case 'DIALOGUE_SUIVANT':
      if (etat.phase !== 'defi-dialogue') return etat;
      if (e.defi.bulle < ACTE1.bulles.length - 1) e.defi.bulle += 1;
      else e.phase = 'defi-blocs';
      return e;
    case 'DEFI_PROPOSE': {
      if (etat.phase !== 'defi-blocs' || etat.defi.reussi) return etat;
      const choix = action.choix ?? {};
      e.defi.erreurs = ACTE1.colonnes
        .filter((col) => !col.blocs.find((b) => b.id === choix[col.id])?.juste)
        .map((col) => col.id);
      e.defi.tentatives += 1;
      e.defi.dernier = choix;
      e.defi.reussi = e.defi.erreurs.length === 0;
      return e;
    }
    case 'DEFI_VERS_COACH':
      if (etat.phase !== 'defi-blocs' || !etat.defi.reussi) return etat;
      e.phase = 'defi-coach';
      return e;
    case 'DEFI_REFORMULE':
      if (etat.phase !== 'defi-coach') return etat;
      e.journalCoach.push({ contexte: 'defi', decision: 'valider', erreur: false });
      ouvrirRideau(e, 2, action.instant);
      return e;

    // --- Acte 2 : aller voir -----------------------------------------------
    case 'POSTE_CHOISI':
      if (etat.phase !== 'terrain' || etat.terrain.carte) return etat;
      if (action.poste && !ORDRE_POSTES.includes(action.poste)) return etat;
      if ((action.poste ?? null) === etat.terrain.poste) return etat;
      e.terrain.poste = action.poste ?? null;
      return e;
    case 'ACTION_TERRAIN': {
      if (etat.phase !== 'terrain' || etat.terrain.carte || etat.terrain.jetons <= 0) return etat;
      const { poste, nature: type } = action;
      if (!ORDRE_POSTES.includes(poste) || !['observer', 'interview'].includes(type)) return etat;
      const faits = e.terrain.faits[poste] ?? { observer: false, interview: null };
      if (type === 'observer' && faits.observer) return etat;
      if (type === 'interview' && (faits.interview !== null || ![0, 1].includes(action.question))) return etat;
      if (type === 'observer') faits.observer = true;
      else faits.interview = action.question;
      e.terrain.faits[poste] = faits;
      e.terrain.jetons -= 1;
      e.terrain.poste = poste;
      e.terrain.carte = { poste, type, question: type === 'interview' ? action.question : null, reponse: null };
      const info = infoAction(e.variante, e.terrain.carte);
      info.revele.forEach((id) => reveler(e, id, 'terrain'));
      if (info.idee && !e.terrain.idees.includes(info.idee)) e.terrain.idees.push(info.idee);
      return e;
    }
    case 'CARTE_TRIEE': {
      const carte = e.terrain.carte;
      if (etat.phase !== 'terrain' || !carte || carte.reponse || !['fait', 'opinion'].includes(action.reponse)) return etat;
      const info = infoAction(e.variante, carte);
      carte.reponse = action.reponse;
      e.terrain.tris.push({ poste: carte.poste, type: carte.type, question: carte.question, reponse: action.reponse, juste: action.reponse === info.reponse });
      return e;
    }
    case 'CARTE_RANGEE':
      if (etat.phase !== 'terrain' || !etat.terrain.carte?.reponse) return etat;
      e.terrain.carte = null;
      return e;
    case 'VISITE_TERMINEE':
      if (etat.phase !== 'terrain' || etat.terrain.carte) return etat;
      e.terrain.poste = null;
      e.phase = 'terrain-bilan';
      return e;
    case 'TERRAIN_BILAN_VU':
      if (etat.phase !== 'terrain-bilan') return etat;
      ouvrirRideau(e, 3, action.instant);
      return e;

    // --- Acte 3 : condition cible ------------------------------------------
    case 'CIBLE_PROPOSEE': {
      if (etat.phase !== 'cible') return etat;
      const analyse = analyserCible(action.choix);
      if (!analyse?.complet || analyse.incoherent) return etat;
      e.cible.choix = action.choix;
      e.cible.tentatives += 1;
      e.cible.renvoi = null;
      e.phase = 'cible-coach';
      return e;
    }
    case 'CIBLE_JUGEE': {
      if (etat.phase !== 'cible-coach') return etat;
      const { choix } = e.cible;
      const analyse = analyserCible(choix);
      e.journalCoach.push({
        contexte: `cible-${choix.indicateur}-${choix.valeur}-${choix.echeance}`,
        decision: action.decision === 'valider' ? 'valider' : 'renvoyer',
        erreur: analyse.erreur,
      });
      if (action.decision === 'valider') {
        e.cible.validee = true;
        ouvrirRideau(e, 4, action.instant);
      } else {
        e.cible.renvoi = action.question;
        e.phase = 'cible';
      }
      return e;
    }

    // --- Acte 4 : expérimenter ---------------------------------------------
    case 'OBSTACLE_CHOISI': {
      if (!['parking', 'preparation'].includes(etat.phase) || !e.obstacles[action.obstacle]) return etat;
      if (cycle.obstacle !== action.obstacle) {
        cycle.obstacle = action.obstacle;
        cycle.coach.feuVert = false;
        const proposees = cartesPourObstacle(e, action.obstacle).map((c) => c.id);
        if (cycle.carte && !proposees.includes(cycle.carte)) cycle.carte = null;
      }
      e.phase = 'preparation';
      return e;
    }
    case 'PARKING_OUVERT':
      if (etat.phase !== 'preparation') return etat;
      e.phase = 'parking';
      return e;
    case 'CARTE_CHOISIE': {
      if (etat.phase !== 'preparation' || !cycle.obstacle) return etat;
      const proposees = cartesPourObstacle(e, cycle.obstacle);
      const carte = proposees.find((c) => c.id === action.carte);
      if (!carte?.jouable || cycle.carte === action.carte) return etat;
      cycle.carte = action.carte;
      cycle.coach.feuVert = false;
      if (cycle.prediction === null) cycle.prediction = bornesPrediction(cycle).actuel;
      return e;
    }
    case 'PREDICTION_REGLEE': {
      if (etat.phase !== 'preparation') return etat;
      const { min, max } = bornesPrediction(cycle);
      const minutes = Math.min(max, Math.max(min, Math.round(Number(action.minutes) / 5) * 5));
      if (!Number.isFinite(minutes) || minutes === cycle.prediction) return etat;
      cycle.prediction = minutes;
      cycle.coach.feuVert = false;
      return e;
    }
    case 'COACH_SOLLICITE':
      if (etat.phase !== 'preparation' || !cycle.obstacle || !cycle.carte || cycle.prediction === null || cycle.coach.feuVert) return etat;
      cycle.coach.question = 0;
      cycle.coach.renvoi = null;
      e.phase = 'coach';
      return e;
    case 'QUESTION_SUIVANTE':
      if (etat.phase !== 'coach' || cycle.coach.question >= 4) return etat;
      cycle.coach.question += 1;
      return e;
    case 'SOLUTION_DONNEE':
      if (etat.phase !== 'coach' || cycle.coach.solution) return etat;
      cycle.coach.solution = action.carte ?? 'aucune';
      e.journalCoach.push({ contexte: `cycle-${cycle.numero}`, decision: 'solution', erreur: false });
      return e;
    case 'COACH_DECIDE': {
      if (etat.phase !== 'coach') return etat;
      const valider = action.decision === 'valider';
      if (valider && cycle.coach.question < 4) return etat;
      e.journalCoach.push({ contexte: `cycle-${cycle.numero}-${cycle.carte}`, decision: valider ? 'valider' : 'renvoyer', erreur: erreurExperience(cycle) });
      if (valider) cycle.coach.feuVert = true;
      else cycle.coach.renvoi = action.question ?? null;
      e.phase = 'preparation';
      return e;
    }
    case 'SEMAINE_LANCEE': {
      if (etat.phase !== 'preparation' || !cycle.coach.feuVert || !action.resultat) return etat;
      const prep = preparerSemaine(e);
      const moralAvant = e.moral;
      const budgetAvant = e.budget;
      e.budget -= prep.cout;
      e.moral = prep.moral;
      if (prep.evenement) e.arretMaladie = cycle.numero;
      e.cartesActives = prep.cartes;
      if (prep.o3) reveler(e, 'O3', 'emergent', cycle.numero + 1);
      // Une semaine perturbée par un événement ne sert pas de point de départ au cycle suivant : l'événement
      // dure un cycle, la situation retrouve ensuite son niveau normal (mesuré sans l'événement)
      e.situation = action.resultatNormal ?? action.resultat;
      e.evenements.filter((ev) => ev.semaine === null).forEach((ev) => { ev.semaine = cycle.numero; });
      const atteinte = e.cible.validee && !e.cible.atteinte && cibleAtteinte(e.cible.choix, action.resultat, cycle.numero);
      if (atteinte) e.cible.atteinte = { cycle: cycle.numero, budgetDepense: DEPART.budget - e.budget };
      cycle.semaine = {
        resultat: action.resultat,
        resultatNormal: action.resultatNormal ?? null,
        evenements: prep.declenches,
        evenementsSimules: prep.contexte.evenement,
        perturbee: prep.perturbee,
        cout: prep.cout,
        budgetAvant,
        budgetApres: e.budget,
        moralAvant,
        moralApres: prep.moral,
        moralDetails: prep.moralDetails,
        ideeUtilisee: prep.ideeUtilisee,
        evenement: prep.evenement,
        o3: prep.o3,
        cibleAtteinte: Boolean(atteinte),
      };
      e.phase = 'simulation';
      return e;
    }
    case 'SIMULATION_VUE':
      if (etat.phase !== 'simulation') return etat;
      e.phase = 'resultat';
      return e;
    case 'RESULTAT_VU':
      if (etat.phase !== 'resultat') return etat;
      e.phase = 'conclusion';
      return e;
    case 'CONCLUSION_CHOISIE':
      if (etat.phase !== 'conclusion' || cycle.conclusion || !['juste', 'generalisation', 'coupable'].includes(action.choix)) return etat;
      cycle.conclusion = { choix: action.choix, juste: action.choix === 'juste' };
      return e;
    case 'NOTE_ECRITE': {
      const note = String(action.texte ?? '').slice(0, 280);
      if (etat.phase !== 'conclusion' || note === cycle.note) return etat;
      cycle.note = note;
      return e;
    }
    case 'RETOUR_ARRIERE':
      if (etat.phase !== 'conclusion' || !peutRevenir(cycle)) return etat;
      e.cartesActives = [...cycle.cartesAvant];
      e.situation = cycle.avant;
      cycle.retour = true;
      return e;
    case 'CYCLE_TERMINE':
      if (etat.phase !== 'conclusion' || !cycle.conclusion) return etat;
      if (cycle.numero === 2) {
        e.phase = 'echange';
      } else if (cycle.numero === 3) {
        if (!action.crise) return etat;
        e.crise = { avant: e.situation, apres: action.crise };
        e.situation = action.crise;
        e.phase = 'crise';
      } else if (cycle.numero === 4) {
        ouvrirRideau(e, 5, action.instant);
      } else {
        demarrerCycle(e, cycle.numero + 1);
      }
      return e;
    case 'ECHANGE_VU':
      if (etat.phase !== 'echange') return etat;
      e.rolesEchanges = true;
      demarrerCycle(e, 3);
      return e;
    case 'CRISE_VUE':
      if (etat.phase !== 'crise') return etat;
      demarrerCycle(e, 4);
      return e;

    // --- Événements surprise (bible, section 9) ------------------------------
    case 'EVENEMENT_RECU': {
      if (!EVENEMENTS_TEXTES[action.evenement] || !Number.isInteger(action.numero)) return etat;
      if (etat.evenementsRecus.includes(action.numero)) return etat;
      e.evenementsRecus.push(action.numero);
      // Un événement dure un cycle : il ne touche que les binômes en train d'expérimenter
      if (etat.chrono.acte !== 4) return e;
      e.evenements.push({
        id: action.evenement, numero: action.numero, recuAuCycle: cycle?.numero ?? 1,
        decision: null, juste: null, vu: false, semaine: null,
      });
      if (EVENEMENTS[action.evenement].moral) e.moral = Math.max(0, Math.min(100, e.moral + EVENEMENTS[action.evenement].moral));
      return e;
    }
    case 'EVENEMENT_DECIDE': {
      const ev = e.evenements.find((x) => x.numero === action.numero);
      const textes = ev && EVENEMENTS_TEXTES[ev.id];
      if (!ev || ev.decision !== null || !textes.options?.[action.decision]) return etat;
      ev.decision = action.decision;
      ev.juste = action.decision === textes.bonne;
      if (ev.juste && ev.id === 'ars') e.moral = Math.min(100, e.moral + BAREME.moralArs);
      return e;
    }
    case 'EVENEMENT_VU': {
      const ev = e.evenements.find((x) => x.numero === action.numero);
      if (!ev || ev.vu || (EVENEMENTS_TEXTES[ev.id].options && ev.decision === null)) return etat;
      ev.vu = true;
      return e;
    }

    // --- Acte 5 : le cas réel ----------------------------------------------
    case 'CAS_COMMENCE':
      if (etat.phase !== 'cas-reel' || etat.casReel.etape !== 'intro') return etat;
      e.casReel.etape = 'question';
      return e;
    case 'ESTIMATION_REGLEE': {
      const question = questionCasReel(e);
      if (question?.type !== 'curseur' || casReelRevele(e)) return etat;
      const valeur = bornerEstimation(question, action.valeur);
      if (valeur === null || valeur === estimationCourante(e, question)) return etat;
      e.casReel.estimation = valeur;
      return e;
    }
    case 'CAS_REPONDU': {
      const question = questionCasReel(e);
      if (!question || casReelRevele(e)) return etat;
      let valeur;
      if (question.type === 'curseur') {
        valeur = bornerEstimation(question, action.valeur ?? estimationCourante(e, question));
        if (valeur === null) return etat;
        e.casReel.estimation = valeur;
      } else {
        if (!['vrai', 'faux'].includes(action.valeur)) return etat;
        valeur = action.valeur;
      }
      e.casReel.reponses.push({ valeur, juste: reponseJuste(question, valeur) });
      return e;
    }
    case 'CAS_SUIVANT':
      if (!questionCasReel(e) || !casReelRevele(e)) return etat;
      if (e.casReel.question < ACTE5.questions.length - 1) {
        e.casReel.question += 1;
        e.casReel.estimation = null;
      } else {
        e.casReel.etape = 'fin';
      }
      return e;
    case 'CAS_TERMINE':
      if (etat.phase !== 'cas-reel' || etat.casReel.etape !== 'fin') return etat;
      fermerActe(e, action.instant);
      e.chrono.acte = null;
      e.chrono.debut = null;
      e.phase = 'fin';
      return e;

    case 'RECOMMENCER':
      // Une partie à deux appareils n'est jamais effacée pour les deux : chaque appareil quitte le binôme de son côté
      if (etat.mode === 'deux-appareils') return etat;
      return etatInitial();
    default:
      return etat;
  }
}

/** Utilisé par l'interface : une carte est-elle proposée et jouable pour l'obstacle du cycle ? */
export function carteJouable(etat, id) {
  const cycle = cycleCourant(etat);
  if (!cycle?.obstacle) return false;
  if (id === ID_REORGANISER) return decrireCarte(etat, id).jouable;
  return cartesPourObstacle(etat, cycle.obstacle).some((c) => c.id === id && c.jouable);
}
