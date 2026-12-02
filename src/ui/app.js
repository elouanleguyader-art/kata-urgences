/**
 * Kata Urgences : prototype jouable des actes 1 à 5.
 *
 * Deux façons de jouer :
 * - à deux appareils : le premier crée un binôme et reçoit un code à 4 chiffres, le second le saisit. Chaque
 *   appareil tient un rôle ; celui qui n'a pas la main suit la partie (ecrans/attente.js). Les appareils sont
 *   reliés par Firebase dès que src/reseau/config-firebase.js est rempli ; sinon, ce sont des onglets du même
 *   navigateur (src/reseau/canal-local.js) ;
 * - sur un seul appareil (mode secours) : on se passe l'appareil quand le rôle change.
 *
 * L'application affiche l'écran qui correspond à la phase de la partie. Chaque geste du joueur devient
 * une action envoyée au magasin d'état ; l'écran est redessiné à chaque changement.
 *
 * Paramètres d'adresse utiles aux tests :
 *   ?variante=B   impose la variante (A, B, C ou D)
 *   ?nouvelle     efface la partie sauvegardée et quitte le binôme rejoint par cet onglet
 *   ?rapide       semaine simulée en 2 s au lieu de 10 s
 *   ?animations   joue l'animation de la semaine même si le système demande de réduire les animations
 *   ?reseau=local mode développement (onglets du même navigateur), même si Firebase est configuré
 */

import { creerMagasin } from '../etat/magasin.js';
import { creerMagasinPartage } from '../etat/magasin-partage.js';
import { reduire, etatInitial, VERSION } from '../etat/regles.js';
import { creerCommandes } from '../etat/commandes.js';
import {
  roleRequis, acteCourant, cycleCourant, scoreCoach, questionCasReel, estimationCourante, deuxAppareils,
  roleDeLAppareil, placeDeLAppareil, roleDeLaPlace, evenementAffiche,
} from '../etat/selecteurs.js';
import { reduireSalle, etatInitialSalle, VERSION_SALLE, suitLaSalle, retardSurLaSalle, DELAI_RATTRAPAGE } from '../etat/salle.js';
import {
  ACTES, ACTE1, ACTE2, ACTE3, ACTE4, ACTE5, INTERFACE, MENTION_FICTIVE, PERSONNAGES, DEUX_APPAREILS, RATTRAPAGE,
  CONNEXION,
} from '../donnees/contenu.js';
import { ouvrirCanal, ouvrirCanalSalle, codeExiste, nouveauCode, NOM_RESEAU } from '../reseau/reseau.js';
import { surveillerConnexion } from './connexion.js';
import { identifiantAppareil, binomeMemorise, memoriserBinome, oublierBinome } from '../reseau/appareil.js';
import { esc, ico, rail, mmss, avatar } from './composants.js';
import { storyboard } from './storyboard.js';
import * as debut from './ecrans/debut.js';
import * as acte1 from './ecrans/acte1.js';
import * as acte2 from './ecrans/acte2.js';
import * as acte3 from './ecrans/acte3.js';
import * as acte4 from './ecrans/acte4.js';
import * as acte5 from './ecrans/acte5.js';
import * as attente from './ecrans/attente.js';
import * as evenement from './ecrans/evenement.js';
import { fin } from './ecrans/fin.js';
import { celebrer, idPartie } from './confettis.js';

const parametres = new URLSearchParams(location.search);
const appareil = identifiantAppareil();

/** La partie sur un seul appareil, sauvegardée dans le navigateur. C'est aussi le magasin de l'accueil. */
const magasinSolo = creerMagasin({ reducteur: reduire, etatInitial, cle: 'kata-urgences.partie', version: VERSION });
if (parametres.has('nouvelle')) {
  magasinSolo.envoyer({ type: 'RECOMMENCER' });
  oublierBinome();
  // On retire le paramètre : recharger la page ne doit pas effacer la partie
  parametres.delete('nouvelle');
  const reste = parametres.toString();
  history.replaceState(null, '', `${location.pathname}${reste ? `?${reste}` : ''}`);
}
/**
 * La salle pilotée par l'écran animateur (session, actes lancés, événements, bilan). Ce joueur la lit
 * seulement ; elle est ouverte au démarrage (demarrer).
 */
let salle = null;
const etatSalle = () => salle?.lire() ?? etatInitialSalle();

const optionsCommandes = {
  varianteForcee: parametres.get('variante')?.toUpperCase() ?? null,
  session: () => etatSalle().session,
};

/** Le magasin branché : magasinSolo, ou celui du binôme rejoint (partagé entre deux appareils). */
let magasin = magasinSolo;
let commandes = creerCommandes(magasin, optionsCommandes);
let desabonner = null;

const ouvrirBinome = (code) => creerMagasinPartage({
  reducteur: reduire, etatInitial, version: VERSION, canal: ouvrirCanal(code), appareil,
});

const ECRANS = {
  accueil: debut.accueil,
  binome: debut.binome,
  tutoriel: debut.tutoriel,
  rideau: debut.rideau,
  'defi-dialogue': acte1.dialogue,
  'defi-blocs': acte1.blocs,
  'defi-coach': acte1.coach,
  terrain: acte2.terrain,
  'terrain-bilan': acte2.bilan,
  cible: acte3.cible,
  'cible-coach': acte3.coach,
  parking: acte4.parkingEcran,
  preparation: acte4.preparation,
  coach: acte4.coach,
  simulation: acte4.simulation,
  resultat: acte4.resultat,
  conclusion: acte4.conclusion,
  echange: debut.echange,
  crise: acte4.crise,
  'cas-reel': acte5.casReel,
  fin,
};

/** Dernier acte du rail, du chrono et des coups de pouce (le bilan n'a ni chrono ni rail). */
const DERNIER_ACTE = 5;

/** État propre à cet appareil, jamais partagé : rôle affiché, choix en cours de saisie, sous-écran d'accueil. */
const ui = {
  roleAffiche: roleRequis(magasin.lire()),
  questionsPoste: null,
  relance: null,
  criteres: new Set(),
  cleEcran: null,
  accueil: null, // { ecran: 'rejoindre' | 'complet', code, erreur, roles, partage }
  occupe: false,
  retard: null, // binôme en retard sur la salle : { vers, depuis, annonce, envoye }
};
const mouvementReduit = matchMedia('(prefers-reduced-motion: reduce)');
const outils = {
  commandes,
  ui,
  dureeSimulation: parametres.has('rapide') ? 2000 : 10000,
  reduit: () => mouvementReduit.matches && !parametres.has('animations'),
};

const racine = document.getElementById('app');
const zoneAnnonce = document.getElementById('annonce');
const zoneToast = document.getElementById('toast-zone');
const fenetreStoryboard = document.getElementById('storyboard');

// ---------------------------------------------------------------------------
// Affichage
// ---------------------------------------------------------------------------

function cleEcran(etat, ecran, contexte = {}) {
  if (ecran?.cle) return ecran.cle(etat, ui, contexte);
  return [etat.phase, etat.rideau, cycleCourant(etat)?.numero].join('|');
}

/** Les rôles que tiennent maintenant les deux places d'un binôme (écran « binôme complet »). */
const rolesDesPlaces = (etat) => ({ apprenant: roleDeLaPlace(etat, 'apprenant'), coach: roleDeLaPlace(etat, 'coach') });

/**
 * Ce que montre cet appareil :
 * - 'normal' : l'écran de la phase ;
 * - 'relais' : un seul appareil, c'est au tour de l'autre rôle (on se passe l'appareil) ;
 * - 'spectateur' : deux appareils, c'est à l'autre de jouer (ecrans/attente.js) ;
 * - 'hors-binome' : deux appareils, mais la place de cet appareil a été reprise par un autre.
 */
function situationAppareil(etat) {
  const role = roleRequis(etat);
  if (deuxAppareils(etat)) {
    const monRole = roleDeLAppareil(etat, appareil);
    if (!monRole) return { mode: 'hors-binome', role, monRole };
    return { mode: role && role !== monRole ? 'spectateur' : 'normal', role, monRole };
  }
  if (role && !ui.roleAffiche) ui.roleAffiche = role;
  return { mode: role && role !== ui.roleAffiche ? 'relais' : 'normal', role, monRole: null };
}

function entete(etat, role) {
  const acte = acteCourant(etat);
  const pastille = role
    ? `<span class="role">${ico(role === 'coach' ? 'bulle' : 'loupe')}${esc(INTERFACE.role[role])}</span>`
    : `<span class="role role-neutre">${ico('personnes')}${esc(INTERFACE.role.binome)}</span>`;
  let jauges;
  if (acte === 5) jauges = ''; // le cas réel ne touche ni au moral ni au budget du service
  else if (role === 'coach') jauges = `<span class="jauge">${esc(ACTE4.coach.score)} <strong>${scoreCoach(etat).score}</strong></span>`;
  else {
    jauges = `<span class="jauge" title="${esc(INTERFACE.moral)}">${ico('coeur')}<span class="visuellement-cache">${esc(INTERFACE.moral)}</span>
        <span class="niveau ${etat.moral < 30 ? 'bas' : ''}" aria-hidden="true"><span style="width:${etat.moral}%"></span></span><strong>${etat.moral}</strong></span>
      <span class="jauge" title="${esc(INTERFACE.budget)}">${ico('euro')}<span class="visuellement-cache">${esc(INTERFACE.budget)}</span><strong>${etat.budget} k€</strong></span>`;
  }
  const chrono = acte >= 1 && acte <= DERNIER_ACTE
    ? `<span class="jauge chrono" title="${esc(INTERFACE.chrono)}">${ico('horloge')}<span class="visuellement-cache">${esc(INTERFACE.chrono)}</span><strong data-chrono>${texteChrono(etat)}</strong></span>`
    : '';
  // Pas de storyboard pendant la semaine simulée : il dévoilerait le résultat avant la fin de l'animation
  const tableau = ((acte >= 2 && etat.phase !== 'simulation') || etat.phase === 'fin')
    ? `<button type="button" class="bouton-storyboard" data-cmd="ouvrirStoryboard" aria-label="${esc(INTERFACE.storyboard)}" title="${esc(INTERFACE.storyboard)}">${ico('tableau')}</button>`
    : '';
  return `<header class="tete">
    <div class="barre">${pastille}<span class="binome">${esc(etat.nom)}</span></div>
    ${acte >= 1 && acte <= DERNIER_ACTE ? rail(acte) : ''}
    <div class="jauges">${jauges}${chrono}${tableau}</div>
  </header>`;
}

/**
 * Début du chrono de l'acte en cours. Avec un écran animateur, l'acte ne commence vraiment qu'à son lancement :
 * l'attente devant le rideau ne doit pas manger le temps de l'acte.
 */
function debutActe(etat) {
  const s = etatSalle();
  const lancement = suitLaSalle(s, etat) ? s.lancements[etat.chrono.acte] ?? null : null;
  return lancement ? Math.max(etat.chrono.debut, lancement) : etat.chrono.debut;
}

function texteChrono(etat) {
  const acte = etat.chrono.acte;
  if (acte === null || !ACTES[acte]?.duree || etat.chrono.debut === null) return '';
  const reste = ACTES[acte].duree * 60000 - (Date.now() - debutActe(etat));
  return reste >= 0 ? mmss(reste) : `+${mmss(-reste)}`;
}

/**
 * Binôme en retard sur la salle (cahier des charges, section 7) : l'acte lancé par l'animateur, les actes que le jeu
 * terminera et le temps qui reste pour finir son geste. Le délai part du moment où cet appareil voit le retard.
 */
function retardEnCours(etat) {
  const r = retardSurLaSalle(etatSalle(), etat);
  if (!r) {
    ui.retard = null;
    return null;
  }
  if (ui.retard?.vers !== r.vers) ui.retard = { vers: r.vers, depuis: Date.now(), annonce: false, envoye: null };
  return { ...r, reste: Math.max(0, DELAI_RATTRAPAGE - (Date.now() - ui.retard.depuis)) };
}

const titreActeLance = (vers) => (vers === 6 ? '' : ACTES[vers].titre);

function bandeauRetard(r) {
  return `<div class="retard">
    <p><strong>${esc(RATTRAPAGE.lance(r.vers, titreActeLance(r.vers)))}</strong>
      ${esc(RATTRAPAGE.finissez)} <span class="decompte" data-rattrapage>${mmss(r.reste)}</span>${esc(RATTRAPAGE.ensuite(r.actes))}</p>
    <button type="button" class="btn" data-cmd="rattraper">${esc(RATTRAPAGE.passer)}${ico('fleche')}</button>
  </div>`;
}

/** Fin du délai : le jeu termine les actes en retard. Renvoyé après 5 s si rien n'a bougé (réseau lent). */
function rattraperSiEchu(etat) {
  const r = retardEnCours(etat);
  if (!r || r.reste > 0 || (ui.retard.envoye && Date.now() - ui.retard.envoye < 5000)) return;
  ui.retard.envoye = Date.now();
  executer(() => commandes.horodater('RATTRAPAGE', { jusqua: r.vers }));
}

let nettoyer = null;

function rendre() {
  const etat = magasin.lire();
  const { mode, role, monRole } = situationAppareil(etat);
  const ecran = ECRANS[etat.phase];
  const salleSuivie = suitLaSalle(etatSalle(), etat) ? etatSalle() : null;
  const contexte = { duo: deuxAppareils(etat), appareil, monRole, salle: salleSuivie };
  // Un événement surprise passe devant tout, sur les deux appareils (bible : « en plein écran sur tous les téléphones »)
  const ev = mode === 'hors-binome' ? null : evenementAffiche(etat);
  let cle = cleEcran(etat, ecran, contexte);
  if (ev) cle = `evenement|${ev.numero}|${ev.decision}`;
  else if (mode === 'relais') cle = `relais|${role}`;
  else if (mode === 'spectateur') cle = `spectateur|${cle}`;
  else if (mode === 'hors-binome') cle = 'hors-binome';
  const nouvelEcran = cle !== ui.cleEcran;
  if (nouvelEcran) {
    ui.relance = null;
    ui.relancesOuvertes = false;
  }

  // Mémoriser le focus et les défilements horizontaux avant de redessiner
  const actif = document.activeElement;
  const cleFocus = actif && racine.contains(actif) ? actif.dataset.focus || actif.id || null : null;
  const defilements = {};
  racine.querySelectorAll('[data-garder-defilement]').forEach((el) => { defilements[el.dataset.garderDefilement] = el.scrollLeft; });

  if (nettoyer) nettoyer();
  nettoyer = null;

  let html;
  let theme = role ?? monRole ?? 'apprenant';
  if (ev) {
    theme = monRole ?? role ?? 'apprenant';
    html = evenement.vue(etat, ev);
  } else if (mode === 'relais') html = debut.relais(role);
  else if (mode === 'hors-binome') html = debut.complet({ code: etat.code, roles: rolesDesPlaces(etat), dansLeBinome: true });
  else if (mode === 'spectateur') {
    theme = monRole;
    html = `${entete(etat, monRole)}<main class="contenu" id="contenu">${attente.vue(etat, ui, { ecran, monRole })}</main>`;
  } else if (ecran.plein) html = ecran.vue(etat, ui, contexte);
  else html = `${entete(etat, role)}<main class="contenu" id="contenu">${ecran.vue(etat, ui, contexte)}</main>`;
  racine.className = `app role-${theme}`;
  const mention = (!ev && mode === 'normal' && ecran.mention) || MENTION_FICTIVE;
  // Binôme en retard sur la salle : un bandeau en haut de l'écran, sur les deux appareils
  const retard = mode === 'hors-binome' ? null : retardEnCours(etat);
  if (mode === 'hors-binome') ui.retard = null;
  racine.innerHTML = `${retard ? bandeauRetard(retard) : ''}${html}<p class="mention">${esc(mention)}</p>`;
  if (retard && !ui.retard.annonce) {
    ui.retard.annonce = true;
    annoncer(`${RATTRAPAGE.lance(retard.vers, titreActeLance(retard.vers))} ${RATTRAPAGE.finissez} ${Math.ceil(retard.reste / 1000)} s${RATTRAPAGE.ensuite(retard.actes)}`);
  }

  ui.cleEcran = cle;
  if (!nouvelEcran) {
    racine.querySelectorAll('[data-garder-defilement]').forEach((el) => {
      const valeur = defilements[el.dataset.garderDefilement];
      if (valeur !== undefined) {
        el.scrollLeft = valeur;
        el.dataset.defilementRestaure = '1';
      }
    });
  }
  // En spectateur, seuls les écrans purement animés s'exécutent (la semaine simulée) : les autres enverraient
  // des actions depuis un écran que ce joueur ne pilote pas
  const lancerApres = !ev && (mode === 'normal' || (mode === 'spectateur' && ecran.animeEnSpectateur));
  if (lancerApres && ecran.apres) nettoyer = ecran.apres(racine, etat, outils) ?? null;
  // Badge « Sang-froid » gagné pendant un événement surprise : confettis sur les deux appareils
  if (ev && evenement.gagneLeBadge(etat, ev)) celebrer(`${idPartie(etat)}|sang-froid`, { reduit: outils.reduit() });

  if (nouvelEcran) {
    window.scrollTo(0, 0);
    racine.querySelector('[data-titre]')?.focus({ preventScroll: true });
  } else {
    const cible = cleFocus && (racine.querySelector(`[data-focus="${cleFocus}"]`) || document.getElementById(cleFocus));
    if (cible && !cible.disabled) cible.focus({ preventScroll: true });
    else racine.querySelector('[data-autofocus]')?.focus({ preventScroll: true });
  }
}

function annoncer(texte) {
  zoneAnnonce.textContent = '';
  setTimeout(() => { zoneAnnonce.textContent = texte; }, 60);
}

/** Annonces pour les lecteurs d'écran, sur les retours importants. */
function annoncerAction(etat, action) {
  if (action.type === 'DEFI_PROPOSE') annoncer(etat.defi.reussi ? ACTE1.reussite : ACTE1.echec.texte);
  if (action.type === 'CARTE_TRIEE') {
    const t = etat.terrain.tris[etat.terrain.tris.length - 1];
    annoncer(t.juste ? ACTE2.bienVu : ACTE2.rate);
  }
  if (action.type === 'COACH_DECIDE' || action.type === 'CIBLE_JUGEE') {
    const cycle = cycleCourant(etat);
    const renvoi = action.type === 'CIBLE_JUGEE' ? etat.cible.renvoi : cycle?.coach.renvoi;
    if (action.decision !== 'valider' && renvoi) annoncer(`${ACTE4.renvoi} ${renvoi}`);
  }
  if (action.type === 'RATTRAPAGE') {
    const actes = (etat.rattrapages ?? []).filter((r) => r.vers === action.jusqua).map((r) => r.acte);
    if (actes.length) annoncer(`${RATTRAPAGE.termine(actes)} ${RATTRAPAGE.sansPoints}`);
  }
  if (action.type === 'CAS_REPONDU') {
    const question = questionCasReel(etat);
    const reponse = etat.casReel.reponses[etat.casReel.question];
    annoncer(`${question.revelation} ${acte5.verdictCasReel(question, reponse)}`);
  }
}

// ---------------------------------------------------------------------------
// Coup de pouce de Nadia et chrono indicatif
// ---------------------------------------------------------------------------

function afficherCoupDePouce(texte) {
  zoneToast.innerHTML = `<div class="toast" role="status">${avatar('nadia')}<div><strong>${esc(INTERFACE.coupDePouce)}</strong><p>${esc(texte)}</p></div>
    <button type="button" class="fermer" data-fermer-toast aria-label="${esc(INTERFACE.fermer)}">${ico('croix')}</button></div>`;
  clearTimeout(afficherCoupDePouce.minuterie);
  afficherCoupDePouce.minuterie = setTimeout(() => { zoneToast.innerHTML = ''; }, 25000);
}
zoneToast.addEventListener('click', (ev) => {
  if (ev.target.closest('[data-fermer-toast]')) zoneToast.innerHTML = '';
});

setInterval(() => {
  const etat = magasin.lire();
  const acte = etat.chrono.acte;
  const boite = racine.querySelector('[data-chrono]');
  if (boite) {
    boite.textContent = texteChrono(etat);
    boite.closest('.chrono')?.classList.toggle('depasse', boite.textContent.startsWith('+'));
  }
  // Binôme en retard : décompte du bandeau, puis le jeu termine l'acte à sa place
  if (ui.retard) {
    const r = retardEnCours(etat);
    const decompte = racine.querySelector('[data-rattrapage]');
    if (r && decompte) decompte.textContent = mmss(r.reste);
    rattraperSiEchu(etat);
  }
  if (acte >= 1 && acte <= DERNIER_ACTE && etat.phase !== 'rideau' && !etat.chrono.coupsDePouce.includes(acte)) {
    const ecoule = Date.now() - debutActe(etat);
    // Le toast s'affiche à la réception de l'action (surChangement) : à deux appareils, sur les deux à la fois
    if (ecoule >= 0.8 * ACTES[acte].duree * 60000) executer(() => magasin.envoyer({ type: 'COUP_DE_POUCE', acte }));
  }
}, 1000);

// ---------------------------------------------------------------------------
// Storyboard
// ---------------------------------------------------------------------------

function ouvrirStoryboard() {
  const etat = magasin.lire();
  const libelle = deuxAppareils(etat) ? DEUX_APPAREILS.quitter : INTERFACE.recommencer;
  fenetreStoryboard.innerHTML = `<div class="sb-tete"><h2 id="sb-titre">${esc(INTERFACE.storyboard)}</h2>
      <button type="button" class="btn btn-discret" data-fermer aria-label="${esc(INTERFACE.fermer)}">${ico('croix')}</button></div>
    <div class="sb-corps">${storyboard(etat)}
      <button type="button" class="btn btn-discret" data-recommencer>${ico('retour')}${esc(libelle)}</button></div>`;
  if (typeof fenetreStoryboard.showModal === 'function') fenetreStoryboard.showModal();
  else {
    // Navigateur sans <dialog> (Safari avant 15.4) : simple panneau par-dessus le jeu
    fenetreStoryboard.classList.add('sans-modal');
    fenetreStoryboard.setAttribute('open', '');
  }
}
function fermerStoryboard() {
  if (typeof fenetreStoryboard.close === 'function') fenetreStoryboard.close();
  else fenetreStoryboard.removeAttribute('open');
}
fenetreStoryboard.addEventListener('click', (ev) => {
  if (ev.target === fenetreStoryboard || ev.target.closest('[data-fermer]')) fermerStoryboard();
  if (ev.target.closest('[data-recommencer]')) COMMANDES.recommencer();
});

// ---------------------------------------------------------------------------
// Commandes de l'interface
// ---------------------------------------------------------------------------

const envoyer = (type, donnees = {}) => commandes.envoyer({ type, ...donnees });

function questionDeRenvoiCible() {
  const manquant = ACTE3.coach.criteres.find((c) => !ui.criteres.has(c.id));
  return (manquant ?? ACTE3.coach.criteres[0]).texte.replace(/\*\*/g, '');
}

// ---------------------------------------------------------------------------
// Binôme sur deux appareils : créer, rejoindre, reprendre sa place, quitter
// ---------------------------------------------------------------------------

/** Branche l'application sur un magasin (solo ou partagé) et redessine. */
function brancher(nouveau) {
  if (desabonner) desabonner();
  if (magasin !== nouveau && magasin !== magasinSolo) magasin.fermer();
  magasin = nouveau;
  commandes = creerCommandes(magasin, optionsCommandes);
  outils.commandes = commandes;
  ui.roleAffiche = roleRequis(magasin.lire());
  ui.cleEcran = null;
  desabonner = magasin.abonner(surChangement);
  rendre();
  synchroniserEvenements();
}

/** Ferme le binôme ouvert pour l'écran « complet » sans y être entré. */
function fermerBinomeEnAttente() {
  if (ui.accueil?.partage && ui.accueil.partage !== magasin) ui.accueil.partage.fermer();
}

/** Un seul traitement à la fois : un double appui ne crée pas deux binômes. */
async function enSerie(tache) {
  if (ui.occupe) return;
  ui.occupe = true;
  try {
    await tache();
  } finally {
    ui.occupe = false;
  }
}

async function creerBinome() {
  const code = await nouveauCode();
  const partage = await ouvrirBinome(code);
  const cree = await creerCommandes(partage, optionsCommandes).creerBinome(code, appareil);
  if (!cree) {
    partage.fermer();
    return;
  }
  memoriserBinome(code);
  ui.accueil = null;
  brancher(partage);
}

async function rejoindreBinome(saisie) {
  const code = String(saisie ?? '').replace(/\D/g, '');
  fermerBinomeEnAttente();
  ui.accueil = { ecran: 'rejoindre', code, erreur: null };
  if (code.length !== 4) ui.accueil.erreur = 'invalide';
  else if (!(await codeExiste(code))) ui.accueil.erreur = 'inconnu';
  if (ui.accueil.erreur) {
    rendre();
    return;
  }
  const partage = await ouvrirBinome(code);
  if (!partage.existe()) {
    partage.fermer();
    ui.accueil.erreur = 'inconnu';
    rendre();
    return;
  }
  await partage.envoyer({ type: 'APPAREIL_REJOINT', appareil });
  if (placeDeLAppareil(partage.lire(), appareil)) {
    memoriserBinome(code);
    ui.accueil = null;
    brancher(partage);
    return;
  }
  // Les deux places sont prises : on propose de reprendre l'une d'elles
  ui.accueil = { ecran: 'complet', code, roles: rolesDesPlaces(partage.lire()), partage };
  rendre();
}

async function reprendrePlace(place) {
  const partage = magasin !== magasinSolo ? magasin : ui.accueil?.partage;
  if (!partage) return;
  await partage.envoyer({ type: 'APPAREIL_REJOINT', appareil, place });
  if (!placeDeLAppareil(partage.lire(), appareil)) return;
  memoriserBinome(partage.lire().code);
  ui.accueil = null;
  if (partage === magasin) rendre();
  else brancher(partage);
}

function quitterBinome() {
  const etat = magasin.lire();
  if (magasin === magasinSolo) return;
  // eslint-disable-next-line no-alert
  if (etat.phase !== 'fin' && placeDeLAppareil(etat, appareil) && !window.confirm(DEUX_APPAREILS.confirmerQuitter)) return;
  if (fenetreStoryboard.hasAttribute('open')) fermerStoryboard();
  oublierBinome();
  ui.accueil = null;
  brancher(magasinSolo);
}

// ---------------------------------------------------------------------------
// La salle de l'écran animateur : actes lancés et événements surprise
// ---------------------------------------------------------------------------

/** Les événements déjà transmis à la partie par cet appareil (évite de renvoyer l'action à chaque geste). */
const evenementsTransmis = new Set();

/**
 * Transmet à la partie les événements déclenchés par l'animateur. Un binôme qui n'est pas encore à l'acte 4
 * les recevra en y arrivant ; au-delà, la partie les note sans effet. Les deux appareils peuvent les transmettre :
 * la partie n'en garde qu'un exemplaire.
 */
function synchroniserEvenements() {
  const s = etatSalle();
  const etat = magasin.lire();
  if (!suitLaSalle(s, etat)) return;
  const avantActe4 = etat.phase !== 'fin' && (etat.chrono.acte === null || etat.chrono.acte < 4);
  if (avantActe4) return;
  for (const ev of s.evenements) {
    const cle = `${s.session}|${etat.code ?? 'solo'}|${ev.numero}`;
    if (etat.evenementsRecus.includes(ev.numero) || evenementsTransmis.has(cle)) continue;
    evenementsTransmis.add(cle);
    executer(() => magasin.envoyer({ type: 'EVENEMENT_RECU', evenement: ev.id, numero: ev.numero }));
  }
}

async function ouvrirSalle() {
  try {
    salle = await creerMagasinPartage({
      reducteur: reduireSalle, etatInitial: etatInitialSalle, version: VERSION_SALLE, canal: ouvrirCanalSalle(), appareil,
    });
    salle.abonner(() => {
      synchroniserEvenements();
      rendre();
    });
  } catch (erreur) {
    console.error(erreur); // sans salle, le binôme avance seul, comme avant l'écran animateur
    // En ligne, une coupure passagère ne doit pas détacher le binôme de l'animateur : on réessaie
    if (NOM_RESEAU === 'firebase') {
      setTimeout(() => ouvrirSalle().then(() => {
        if (!salle) return;
        synchroniserEvenements();
        rendre();
      }), 5000);
    }
  }
}

/** Au chargement : si cet onglet avait rejoint un binôme, on y revient. */
async function demarrer() {
  await ouvrirSalle();
  const code = binomeMemorise();
  if (code) {
    try {
      const partage = await ouvrirBinome(code);
      if (partage.existe() && placeDeLAppareil(partage.lire(), appareil)) {
        brancher(partage);
        return;
      }
      if (partage.existe()) {
        // Un autre appareil a pris notre place pendant notre absence : on propose de la reprendre
        ui.accueil = { ecran: 'complet', code, roles: rolesDesPlaces(partage.lire()), partage };
      } else {
        partage.fermer();
      }
    } catch (erreur) {
      // Réseau injoignable au rechargement : on garde le binôme en mémoire et on propose de le rejoindre, code
      // déjà saisi (l'appareil retrouve sa place)
      console.error(erreur);
      ui.accueil = { ecran: 'rejoindre', code, erreur: 'erreur' };
      brancher(magasinSolo);
      return;
    }
    oublierBinome();
  }
  brancher(magasinSolo);
}

const COMMANDES = {
  creerPartie: () => commandes.creerPartie(),
  creerBinome: () => enSerie(async () => {
    try {
      await creerBinome();
    } catch (erreur) {
      // Jeu en ligne sans réseau : on le dit, plutôt qu'un bouton qui ne fait rien
      console.error(erreur);
      ui.accueil = { ecran: 'depart', erreur: 'erreur' };
      rendre();
    }
  }),
  montrerRejoindre: () => {
    ui.accueil = { ecran: 'rejoindre', code: '', erreur: null };
    rendre();
  },
  retourAccueil: () => {
    fermerBinomeEnAttente();
    ui.accueil = null;
    rendre();
  },
  reprendrePlace: (d) => enSerie(() => reprendrePlace(d.place)),
  quitterBinome: () => quitterBinome(),
  inverserRoles: () => envoyer('ROLES_INVERSES'),
  autreNom: () => commandes.autreNom(),
  validerBinome: () => envoyer('BINOME_VALIDE'),
  tutorielSuivant: () => commandes.tutorielSuivant(),
  commencer: () => commandes.commencer(),
  rideauFini: () => envoyer('RIDEAU_FINI'),
  prendreLaMain: () => {
    ui.roleAffiche = roleRequis(magasin.lire());
    rendre();
  },
  // Acte 1
  dialogueSuivant: () => envoyer('DIALOGUE_SUIVANT'),
  defiVersCoach: () => envoyer('DEFI_VERS_COACH'),
  defiReformule: () => commandes.horodater('DEFI_REFORMULE'),
  // Acte 2
  choisirPoste: (d) => {
    const { terrain } = magasin.lire();
    if (terrain.carte) return;
    ui.questionsPoste = null;
    if (terrain.poste === d.poste) rendre();
    else envoyer('POSTE_CHOISI', { poste: d.poste });
  },
  fermerPoste: () => {
    ui.questionsPoste = null;
    envoyer('POSTE_CHOISI', { poste: null });
  },
  observer: (d) => envoyer('ACTION_TERRAIN', { nature: 'observer', poste: d.poste }),
  interviewer: (d) => {
    ui.questionsPoste = ui.questionsPoste === d.poste ? null : d.poste;
    rendre();
  },
  poserQuestion: (d) => {
    ui.questionsPoste = null;
    envoyer('ACTION_TERRAIN', { nature: 'interview', poste: d.poste, question: Number(d.question) });
  },
  trier: (d) => envoyer('CARTE_TRIEE', { reponse: d.reponse }),
  ranger: () => envoyer('CARTE_RANGEE'),
  terminerVisite: () => envoyer('VISITE_TERMINEE'),
  bilanVu: () => commandes.horodater('TERRAIN_BILAN_VU'),
  // Acte 3
  validerCible: () => {
    commandes.horodater('CIBLE_JUGEE', { decision: 'valider' });
    ui.criteres = new Set();
  },
  renvoyerCible: () => {
    const question = questionDeRenvoiCible();
    ui.criteres = new Set();
    commandes.horodater('CIBLE_JUGEE', { decision: 'renvoyer', question });
  },
  // Acte 4
  choisirObstacle: (d) => envoyer('OBSTACLE_CHOISI', { obstacle: d.obstacle }),
  ouvrirParking: () => envoyer('PARKING_OUVERT'),
  choisirCarte: (d) => envoyer('CARTE_CHOISIE', { carte: d.carte }),
  solliciterCoach: () => envoyer('COACH_SOLLICITE'),
  questionSuivante: () => envoyer('QUESTION_SUIVANTE'),
  choisirRelance: (d) => {
    const i = Number(d.relance);
    ui.relance = ui.relance === i ? null : i;
    rendre();
  },
  renvoyer: () => {
    if (ui.relance === null) {
      // Il faut d'abord choisir la question à poser : on ouvre la liste des relances
      ui.relancesOuvertes = true;
      rendre();
      racine.querySelector('[data-cmd="choisirRelance"]')?.focus();
      return;
    }
    const question = ACTE4.relances[ui.relance];
    ui.relance = null;
    ui.relancesOuvertes = false;
    envoyer('COACH_DECIDE', { decision: 'renvoyer', question });
  },
  deverrouiller: () => envoyer('COACH_DECIDE', { decision: 'valider' }),
  solution: () => commandes.donnerSolution(),
  lancer: () => commandes.lancerSemaine(),
  resultatVu: () => envoyer('SIMULATION_VUE'),
  conclure: () => envoyer('RESULTAT_VU'),
  choisirConclusion: (d) => envoyer('CONCLUSION_CHOISIE', { choix: d.choix }),
  revenir: () => envoyer('RETOUR_ARRIERE'),
  cycleSuivant: () => {
    const note = racine.querySelector('[data-note]');
    if (note) envoyer('NOTE_ECRITE', { texte: note.value });
    commandes.terminerCycle();
  },
  echangeVu: () => envoyer('ECHANGE_VU'),
  criseVue: () => envoyer('CRISE_VUE'),
  // Acte 5
  casCommencer: () => envoyer('CAS_COMMENCE'),
  ajusterEstimation: (d) => {
    const question = questionCasReel(magasin.lire());
    if (!question) return;
    const curseur = racine.querySelector('#curseur-cas');
    const actuelle = curseur ? Number(curseur.value) : estimationCourante(magasin.lire(), question);
    envoyer('ESTIMATION_REGLEE', { valeur: actuelle + Number(d.sens) * question.pas });
  },
  repondreCurseur: () => {
    const curseur = racine.querySelector('#curseur-cas');
    envoyer('CAS_REPONDU', { valeur: curseur ? Number(curseur.value) : null });
  },
  repondreVraiFaux: (d) => envoyer('CAS_REPONDU', { valeur: d.reponse }),
  casSuivant: () => envoyer('CAS_SUIVANT'),
  casTerminer: () => commandes.horodater('CAS_TERMINE'),
  // Événements surprise
  deciderEvenement: (d) => envoyer('EVENEMENT_DECIDE', { numero: Number(d.numero), decision: d.decision }),
  evenementVu: (d) => envoyer('EVENEMENT_VU', { numero: Number(d.numero) }),
  // Binôme en retard sur la salle : passer tout de suite à l'acte lancé par l'animateur
  rattraper: () => {
    const r = retardSurLaSalle(etatSalle(), magasin.lire());
    if (r) commandes.horodater('RATTRAPAGE', { jusqua: r.vers });
  },
  // Partout
  ouvrirStoryboard: () => ouvrirStoryboard(),
  recommencer: () => {
    const etat = magasin.lire();
    // À deux appareils, recommencer revient à quitter le binôme sur cet appareil
    if (deuxAppareils(etat)) {
      quitterBinome();
      return;
    }
    // eslint-disable-next-line no-alert
    if (etat.phase !== 'fin' && !window.confirm(INTERFACE.confirmerRecommencer)) return;
    if (fenetreStoryboard.hasAttribute('open')) fermerStoryboard();
    ui.roleAffiche = null;
    envoyer('RECOMMENCER');
  },
};

const FORMULAIRES = {
  defi: (choix, formulaire) => {
    const complet = ACTE1.colonnes.every((col) => choix[col.id]);
    if (!complet) {
      formulaire.querySelector('[data-incomplet]')?.removeAttribute('hidden');
      return;
    }
    envoyer('DEFI_PROPOSE', { choix });
  },
  cible: (choix) => envoyer('CIBLE_PROPOSEE', { choix }),
  rejoindre: ({ code }) => enSerie(async () => {
    try {
      await rejoindreBinome(code);
    } catch (erreur) {
      console.error(erreur);
      ui.accueil = { ecran: 'rejoindre', code: String(code ?? ''), erreur: 'erreur' };
      rendre();
    }
  }),
};

/** Les commandes peuvent être asynchrones (deux appareils) : une erreur est signalée, jamais avalée. */
const executer = (tache) => Promise.resolve().then(tache).catch((erreur) => console.error(erreur));

racine.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-cmd]');
  if (!el || !racine.contains(el) || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
  if (el.closest('[inert]')) return;
  const commande = COMMANDES[el.dataset.cmd];
  if (!commande) return;
  ev.preventDefault();
  executer(() => commande(el.dataset, el));
});

// Les postes du plan sont des éléments SVG avec role="button" : Entrée et Espace les activent
racine.addEventListener('keydown', (ev) => {
  const el = ev.target;
  if ((ev.key === 'Enter' || ev.key === ' ') && el.matches?.('[role="button"][data-cmd]') && el.tagName.toLowerCase() !== 'button') {
    ev.preventDefault();
    el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  }
});

racine.addEventListener('submit', (ev) => {
  const formulaire = ev.target;
  ev.preventDefault();
  if (formulaire.closest('[inert]')) return;
  const traiter = FORMULAIRES[formulaire.dataset.form];
  if (traiter) executer(() => traiter(Object.fromEntries(new FormData(formulaire)), formulaire));
});

/**
 * À chaque nouvel état (geste de ce joueur ou de son partenaire).
 * Le coup de pouce ne redessine pas : à deux appareils, il arrive aussi pendant que l'autre écrit sa note.
 * La note libre ne redessine que chez le partenaire (pour ne pas gêner celui qui écrit).
 */
function surChangement(etat, action, { distant = false } = {}) {
  const redessiner = action.type === 'COUP_DE_POUCE' ? false : action.type === 'NOTE_ECRITE' ? distant : true;
  if (redessiner) rendre();
  if (action.type === 'COUP_DE_POUCE' && ACTES[action.acte]?.coupDePouce) afficherCoupDePouce(ACTES[action.acte].coupDePouce);
  annoncerAction(etat, action);
  // En arrivant à l'acte 4, le binôme reçoit les événements déjà déclenchés
  if (['RIDEAU_FINI', 'CIBLE_JUGEE', 'RATTRAPAGE'].includes(action.type)) synchroniserEvenements();
}

// En ligne, la première connexion prend une à deux secondes : on le dit plutôt qu'un écran vide
if (NOM_RESEAU === 'firebase') {
  racine.innerHTML = `<div class="plein"><p class="accroche" role="status">${esc(CONNEXION.chargement)}</p></div>`;
}
surveillerConnexion();
demarrer();

// Accès de débogage depuis la console du navigateur
window.kataUrgences = {
  get magasin() { return magasin; },
  get commandes() { return commandes; },
  appareil,
  PERSONNAGES,
};
