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
  roleRequis, acteCourant, cycleCourant, scoreCoach, questionCasReel, deuxAppareils,
  roleDeLAppareil, placeDeLAppareil, roleDeLaPlace, evenementAffiche, equipe, nettoyerNom, defisEclair, defiEnCours,
} from '../etat/selecteurs.js';
import {
  reduireSalle, etatInitialSalle, VERSION_SALLE, suitLaSalle, evenementsAutoActifs, PARTIE_EN_COURS, nomsPris,
} from '../etat/salle.js';
import {
  ACTES, ACTE1, ACTE2, ACTE3, ACTE4, ACTE5, INTERFACE, MENTION_FICTIVE, PERSONNAGES, DEUX_APPAREILS,
  CONNEXION, DEFIS_ECLAIR, BAREME,
} from '../donnees/contenu.js';
import { ouvrirCanal, ouvrirCanalSalle, codeExiste, nouveauCode, NOM_RESEAU } from '../reseau/reseau.js';
import { surveillerConnexion } from './connexion.js';
import { identifiantAppareil, binomeMemorise, memoriserBinome, oublierBinome } from '../reseau/appareil.js';
import { esc, ico, rail, mmss, avatar, blason, insecable } from './composants.js';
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
import { mascotte } from './mascotte.js';
import { envolerPoints, envolerPostIt } from './effets.js';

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
 * La salle pilotée par l'écran animateur (session, lancement de la partie, événements, bilan). Ce joueur la lit
 * seulement ; elle est ouverte au démarrage (demarrer).
 */
let salle = null;
const etatSalle = () => salle?.lire() ?? etatInitialSalle();

const optionsCommandes = {
  varianteForcee: parametres.get('variante')?.toUpperCase() ?? null,
  session: () => etatSalle().session,
  // L'animateur peut couper le tirage automatique des événements pour les binômes de sa session (section 23.4)
  evenementsAuto: () => !suitLaSalle(etatSalle(), magasin.lire()) || evenementsAutoActifs(etatSalle()),
  // Noms des autres équipes de la session : un nouveau binôme en tire un libre (section 25.3). En créant un binôme,
  // le magasin branché est encore celui de l'accueil, sans code : tous les noms de la session comptent
  nomsPris: () => nomsPris(etatSalle(), magasin.lire().code ?? null),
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
  criteres: new Set(),
  cleEcran: null,
  accueil: null, // { ecran: 'rejoindre' | 'complet', code, erreur, roles, partage }
  occupe: false,
  attentes: {}, // écrans à lire : instant où leur bouton s'active, par clé d'écran
  nomSaisi: null, // nom d'équipe en cours de frappe, pas encore envoyé (section 23.5)
  defis: new Map(), // dernier résultat vu de chaque défi éclair : un défi qui vient d'être réussi est fêté (23.10)
  scoreCoach: null, // dernier score de coach affiché : son évolution s'envole au-dessus de la jauge (23.11)
  obstacles: null, // nombre d'obstacles déjà au storyboard : les nouveaux y filent en post-it (23.11)
  evenementVu: null, // numéro de l'événement surprise affiché : Pinpon sursaute quand un nouveau arrive (23.9)
  poucesFermes: new Set(), // coups de pouce de Nadia fermés par ce joueur, par partie et par acte (section 24.1)
  ecranDepuis: 0, // instant où l'écran affiché est apparu : les touches trop rapides sont ignorées (section 24.3)
  etapeAffichee: null, // écran et bulle affichés, pour savoir quand repartir le gel des touches
  signatureSalle: null, // ce que l'écran affiché montre de la salle : il n'est redessiné que si elle change (section 25.3)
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
  else if (role === 'coach') jauges = `<span class="jauge" data-jauge-coach>${esc(ACTE4.coach.score)} <strong>${scoreCoach(etat).score}</strong></span>`;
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
  const defi = acte >= 1 && acte <= DERNIER_ACTE && etat.phase !== 'fin' ? defiEnCours(etat) : null;
  return `<header class="tete">
    <div class="barre">${pastille}<span class="binome">${blason(equipe(etat), 'petit')}<span>${esc(etat.nom)}</span></span></div>
    ${acte >= 1 && acte <= DERNIER_ACTE ? rail(acte) : ''}
    ${defi ? puceDefi(defi) : ''}
    <div class="jauges">${jauges}${chrono}${tableau}</div>
  </header>`;
}

/** Le défi éclair de l'acte ou du cycle en cours, sous le rail (section 23.10). */
function puceDefi(d) {
  const D = DEFIS_ECLAIR;
  const [classe, icone, statut] = {
    true: ['reussi', 'coche', D.reussi],
    false: ['rate', 'croix', D.rate],
    null: ['en-jeu', 'eclair', D.titre],
  }[String(d.resultat)];
  const points = d.resultat === null ? `<em>${esc(D.points(BAREME.defiEclair))}</em>` : '';
  return `<p class="defi-eclair ${classe}" data-defi="${esc(d.id)}">${ico(icone)}<span><strong>${esc(statut)}</strong> ${esc(insecable(D.liste[d.id]))}</span>${points}</p>`;
}

/**
 * Début du chrono de l'acte en cours. Avec un écran animateur, l'acte 1 ne commence vraiment qu'au lancement de la
 * partie : l'attente devant son rideau ne doit pas manger son temps. Les actes suivants s'enchaînent au rythme du
 * binôme (section 24.5).
 */
function debutActe(etat) {
  const s = etatSalle();
  const lancement = suitLaSalle(s, etat) && etat.chrono.acte === PARTIE_EN_COURS ? s.lancements?.[PARTIE_EN_COURS] ?? null : null;
  return lancement ? Math.max(etat.chrono.debut, lancement) : etat.chrono.debut;
}

function texteChrono(etat) {
  const acte = etat.chrono.acte;
  if (acte === null || !ACTES[acte]?.duree || etat.chrono.debut === null) return '';
  const reste = ACTES[acte].duree * 60000 - (Date.now() - debutActe(etat));
  return reste >= 0 ? mmss(reste) : `+${mmss(-reste)}`;
}

// SUPPRIMÉ le 04/12/2026 (section 24.5) : bandeau « L'animateur a lancé l'acte n » et rattrapage automatique des
// binômes en retard (section 21). L'animateur ne lance plus que la partie : chaque binôme finit chaque acte lui-même.

let nettoyer = null;

/**
 * Ce que l'écran affiché tire de la salle (AJOUT du 06/12/2026, section 25.3) : la session suivie, le lancement de la
 * partie (rideau de l'acte 1, chrono), les noms des autres équipes pendant la formation du binôme, le bilan sur
 * l'écran de fin. Le reste de la salle (classement provisoire pendant la partie) ne redessine pas l'écran.
 */
function signatureSalle() {
  const s = etatSalle();
  const etat = magasin.lire();
  const suivie = suitLaSalle(s, etat);
  return JSON.stringify([
    suivie, s.session, s.acte, s.lancements,
    suivie && etat.phase === 'binome' ? s.noms ?? null : null,
    suivie && etat.phase === 'fin' ? s.bilan : null,
  ]);
}

/**
 * Choix pas encore envoyés d'un écran redessiné sans changer (geste du partenaire, coup de pouce de Nadia) : blocs
 * cochés du défi ou de la condition cible, et encadrés dépliés. AJOUT du 06/12/2026 (section 25.3).
 */
function noterSaisie() {
  const blocs = [...racine.querySelectorAll('#contenu form[data-form] input[type="radio"]:checked')]
    .map((r) => [r.form.dataset.form, r.name, r.value]);
  const deplies = [...racine.querySelectorAll('#contenu details')].map((d) => d.open);
  return { blocs, deplies };
}

function restaurerSaisie({ blocs, deplies }) {
  const remis = [];
  for (const [form, nom, valeur] of blocs) {
    const champ = racine.querySelector(`#contenu form[data-form="${CSS.escape(form)}"] input[type="radio"][name="${CSS.escape(nom)}"][value="${CSS.escape(valeur)}"]`);
    if (!champ || champ.disabled || champ.checked) continue;
    champ.checked = true;
    remis.push(champ);
  }
  racine.querySelectorAll('#contenu details').forEach((d, i) => {
    if (deplies[i]) d.open = true;
  });
  // Le bouton de validation, l'aperçu et les marques d'erreur se mettent à jour comme après un choix du joueur
  remis.forEach((champ) => champ.dispatchEvent(new Event('change', { bubbles: true })));
}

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
  // Mémoriser le focus et les défilements horizontaux avant de redessiner
  const actif = document.activeElement;
  const cleFocus = actif && racine.contains(actif) ? actif.dataset.focus || actif.id || null : null;
  const defilements = {};
  racine.querySelectorAll('[data-garder-defilement]').forEach((el) => { defilements[el.dataset.garderDefilement] = el.scrollLeft; });
  const saisie = nouvelEcran ? null : noterSaisie();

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
  racine.innerHTML = `${html}<p class="mention">${esc(mention)}</p>`;
  // Coup de pouce de Nadia : dans l'écran du joueur qui a la main, juste avant ses boutons (section 24.1)
  const pouce = mode === 'normal' && !ev && !ecran.plein ? coupDePouce(etat) : '';
  if (pouce) {
    const contenu = racine.querySelector('#contenu');
    const pied = contenu?.querySelector(':scope > .pied');
    if (pied) pied.insertAdjacentHTML('beforebegin', pouce);
    else contenu?.insertAdjacentHTML('beforeend', pouce);
  }

  ui.cleEcran = cle;
  // Gel des touches (section 24.3) : à chaque nouvel écran, mais aussi à chaque nouvelle bulle du tutoriel ou du
  // dialogue de l'acte 1, qui gardent le même écran
  const etape = `${cle}|${etat.tutoriel ?? ''}|${etat.defi?.bulle ?? ''}`;
  if (etape !== ui.etapeAffichee) {
    ui.etapeAffichee = etape;
    ui.ecranDepuis = performance.now();
  }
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
  if (saisie) restaurerSaisie(saisie);
  ui.signatureSalle = signatureSalle();
  armerAttentes();
  // Badge « Sang-froid » gagné pendant un événement surprise : confettis sur les deux appareils
  if (ev && evenement.gagneLeBadge(etat, ev)) celebrer(`${idPartie(etat)}|sang-froid`, { reduit: outils.reduit() });

  if (nouvelEcran) {
    window.scrollTo(0, 0);
    // Nouvel écran : le contenu monte doucement (section 23.11), sauf si le système demande de réduire les animations
    if (!outils.reduit()) racine.querySelector('#contenu')?.classList.add('entree');
    racine.querySelector('[data-titre]')?.focus({ preventScroll: true });
  } else {
    const cible = cleFocus && (racine.querySelector(`[data-focus="${cleFocus}"]`) || document.getElementById(cleFocus));
    if (cible && !cible.disabled) {
      cible.focus({ preventScroll: true });
      // Champ de texte redessiné pendant la frappe (geste du partenaire) : le curseur revient en fin de texte
      if (cible.matches('input[type="text"]')) cible.setSelectionRange(cible.value.length, cible.value.length);
    } else racine.querySelector('[data-autofocus]')?.focus({ preventScroll: true });
  }
}

function annoncer(texte) {
  zoneAnnonce.textContent = '';
  setTimeout(() => { zoneAnnonce.textContent = texte; }, 60);
}

/**
 * Annonces pour les lecteurs d'écran, sur les retours importants. Pinpon ne réagit plus qu'aux grands moments
 * (section 24.1) : la fin d'une semaine simulée ici, un défi éclair réussi et un événement surprise (suivreEffets).
 * Avant le 04/12/2026, il réagissait aussi à chaque carte triée, chaque réponse et chaque bouton verrouillé.
 */
function annoncerAction(etat, action) {
  if (action.type === 'DEFI_PROPOSE') annoncer(etat.defi.reussi ? ACTE1.reussite : ACTE1.echec.texte);
  if (action.type === 'CARTE_TRIEE') {
    const t = etat.terrain.tris[etat.terrain.tris.length - 1];
    annoncer(t.juste ? ACTE2.bienVu : ACTE2.rate);
  }
  if (action.type === 'CIBLE_JUGEE' && action.decision !== 'valider' && etat.cible.renvoi) annoncer(`${ACTE4.renvoi} ${etat.cible.renvoi}`);
  // Fin de la semaine simulée : Pinpon se réjouit d'une attente raccourcie, s'inquiète sinon
  if (action.type === 'SIMULATION_VUE') {
    const c = cycleCourant(etat);
    if (c?.semaine) reagir(c.semaine.resultat.mediane < c.avant.mediane ? 'joie' : 'inquiet');
  }
  // Coaching de l'acte 4 : les relances sont annoncées quand l'apprenant reprend la main
  if (action.type === 'COACH_VERDICT_VU') {
    const renvoi = cycleCourant(etat)?.coach.renvoi;
    if (renvoi?.length) annoncer(`${ACTE4.renvoi} ${renvoi.join(' ')}`);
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

/**
 * Coup de pouce de Nadia (cahier des charges, section 24.1). Il ne couvre plus l'écran : c'est un encadré dans la
 * page, au-dessus des boutons, chez le joueur qui a la main. Une fois par acte, quand le chrono indicatif est écoulé,
 * jusqu'à ce que le joueur le ferme ou que l'acte se termine.
 */
const clePouce = (etat, acte) => `${idPartie(etat)}|${acte}`;
function coupDePouce(etat) {
  const acte = etat.chrono.acte;
  const texte = ACTES[acte]?.coupDePouce;
  if (!texte || ['rideau', 'fin'].includes(etat.phase) || !etat.chrono.coupsDePouce.includes(acte)) return '';
  if (ui.poucesFermes.has(clePouce(etat, acte))) return '';
  return `<aside class="coup-de-pouce" aria-label="${esc(INTERFACE.coupDePouce)}">${avatar('nadia')}
    <div><strong>${esc(INTERFACE.coupDePouce)}</strong><p>${esc(texte)}</p></div>
    <button type="button" class="fermer" data-fermer-pouce="${acte}" aria-label="${esc(INTERFACE.fermer)}">${ico('croix')}</button></aside>`;
}

setInterval(() => {
  const etat = magasin.lire();
  const acte = etat.chrono.acte;
  const boite = racine.querySelector('[data-chrono]');
  if (boite) {
    boite.textContent = texteChrono(etat);
    boite.closest('.chrono')?.classList.toggle('depasse', boite.textContent.startsWith('+'));
  }
  if (acte >= 1 && acte <= DERNIER_ACTE && etat.phase !== 'rideau' && !etat.chrono.coupsDePouce.includes(acte)) {
    const ecoule = Date.now() - debutActe(etat);
    // Seulement quand le chrono indicatif est écoulé (avant le 04/12/2026 : à 80 %, soit à chaque acte ou presque)
    if (ecoule >= ACTES[acte].duree * 60000) executer(() => magasin.envoyer({ type: 'COUP_DE_POUCE', acte }));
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
  // Ce qui est déjà acquis en arrivant sur une partie (rechargement, binôme rejoint) n'est pas fêté une deuxième fois
  noterAcquis(magasin.lire());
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
  // Le code d'un binôme d'une autre session (code mal saisi, ou ancien binôme) : on n'y entre pas (section 26)
  if (sessionPerimee(partage.lire())) {
    partage.fermer();
    ui.accueil.erreur = 'autreSession';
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
// La salle de l'écran animateur : lancement de la partie et événements surprise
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

// ---------------------------------------------------------------------------
// Partie d'une autre session (AJOUT du 07/12/2026, cahier des charges, section 26)
// ---------------------------------------------------------------------------

/**
 * Le code du binôme (sessionStorage) et la partie sur un seul appareil (localStorage) restent dans le navigateur du
 * joueur. Avant le 07/12/2026, rouvrir le lien le ramenait donc dans sa partie précédente, même quand l'animateur avait
 * fermé la session et en avait ouvert une nouvelle : il s'y retrouvait seul, hors de la salle.
 *
 * Une partie n'est à sa place que si elle appartient à la session ouverte par l'animateur, ou si ni elle ni la salle
 * n'ont de session (partie sans écran animateur). Renvoie null si la partie est à sa place, sinon la raison, qui est
 * aussi la clé du message de l'accueil : 'nouvelleSession' (une autre session est ouverte) ou 'sessionFermee' (sa
 * session est fermée et aucune autre n'est ouverte). Sans salle lue (réseau injoignable), on ne sait rien : null.
 */
function sessionPerimee(etat) {
  if (!salle || !etat || etat.phase === 'accueil') return null;
  const ouverte = etatSalle().session ?? null;
  if ((etat.session ?? null) === ouverte) return null;
  return ouverte ? 'nouvelleSession' : 'sessionFermee';
}

/**
 * Cet appareil laisse la partie branchée et revient à l'accueil, avec un message. La partie reste intacte dans la base
 * (l'écran animateur ne montre que les binômes de sa session) ; seul cet appareil l'oublie.
 */
function laisserPartie(raison) {
  if (fenetreStoryboard.hasAttribute('open')) fermerStoryboard();
  fermerBinomeEnAttente();
  if (magasin !== magasinSolo) oublierBinome();
  if (sessionPerimee(magasinSolo.lire())) magasinSolo.envoyer({ type: 'RECOMMENCER' });
  ui.accueil = { ecran: 'depart', info: raison };
  brancher(magasinSolo);
  annoncer(DEUX_APPAREILS.partieLaissee[raison]);
}

/**
 * Pendant la partie, l'animateur ouvre une nouvelle session : un joueur dont la partie n'en fait pas partie revient à
 * l'accueil pour former un binôme dans la nouvelle session. Une session seulement fermée ne fait sortir personne :
 * chacun garde son écran de fin (mais sa partie ne sera pas reprise s'il recharge la page). Vrai si la partie est laissée.
 */
function suivreNouvelleSession() {
  if (sessionPerimee(magasin.lire()) !== 'nouvelleSession') return false;
  laisserPartie('nouvelleSession');
  return true;
}

async function ouvrirSalle() {
  try {
    salle = await creerMagasinPartage({
      reducteur: reduireSalle, etatInitial: etatInitialSalle, version: VERSION_SALLE, canal: ouvrirCanalSalle(), appareil,
    });
    salle.abonner(() => {
      if (suivreNouvelleSession()) return;
      synchroniserEvenements();
      // MODIFIÉ le 06/12/2026 (section 25.3) : la salle change à chaque geste d'un binôme (classement provisoire).
      // Redessiner l'écran à chaque fois effaçait les choix pas encore envoyés : seulement si ce qu'il en montre change
      if (signatureSalle() !== ui.signatureSalle) rendre();
    });
  } catch (erreur) {
    console.error(erreur); // sans salle, le binôme avance seul, comme avant l'écran animateur
    // En ligne, une coupure passagère ne doit pas détacher le binôme de l'animateur : on réessaie
    if (NOM_RESEAU === 'firebase') {
      setTimeout(() => ouvrirSalle().then(() => {
        if (!salle || suivreNouvelleSession()) return;
        synchroniserEvenements();
        rendre();
      }), 5000);
    }
  }
}

/**
 * Au chargement : si cet onglet avait rejoint un binôme, on y revient. MODIFIÉ le 07/12/2026 (section 26) : seulement
 * si ce binôme, ou la partie sur un seul appareil, appartient à la session ouverte ; sinon, accueil avec un message.
 */
async function demarrer() {
  await ouvrirSalle();
  let laissee = null;
  const code = binomeMemorise();
  if (code) {
    try {
      const partage = await ouvrirBinome(code);
      laissee = partage.existe() ? sessionPerimee(partage.lire()) : null;
      if (laissee) {
        partage.fermer();
      } else if (partage.existe() && placeDeLAppareil(partage.lire(), appareil)) {
        brancher(partage);
        return;
      } else if (partage.existe()) {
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
  // La partie sur un seul appareil est gardée dans localStorage, commune à tous les onglets : même règle
  const soloLaissee = sessionPerimee(magasinSolo.lire());
  if (soloLaissee) {
    magasinSolo.envoyer({ type: 'RECOMMENCER' });
    laissee ??= soloLaissee;
  }
  if (laissee && !ui.accueil) ui.accueil = { ecran: 'depart', info: laissee };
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
  autreNom: () => {
    ui.nomSaisi = null;
    return commandes.autreNom();
  },
  choisirEmbleme: (d) => envoyer('EMBLEME_CHOISI', { embleme: d.embleme }),
  choisirCouleur: (d) => envoyer('COULEUR_CHOISIE', { couleur: d.couleur }),
  validerBinome: () => envoyer('BINOME_VALIDE'),
  tutorielSuivant: () => commandes.tutorielSuivant(),
  commencer: () => commandes.commencer(),
  rideauFini: () => envoyer('RIDEAU_FINI'),
  prendreLaMain: () => {
    ui.roleAffiche = roleRequis(magasin.lire());
    rendre();
  },
  // Acte 1
  // La bulle affichée part avec l'action : deux appuis simultanés n'en sautent pas une (section 24.3)
  dialogueSuivant: () => envoyer('DIALOGUE_SUIVANT', { depuis: magasin.lire().defi.bulle }),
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
  // Coaching « Trouvez la faille » (section 23.6)
  marquerFaille: (d) => envoyer('FAILLE_MARQUEE', { question: Number(d.question) }),
  coachValider: () => envoyer('COACH_DECIDE', { decision: 'valider' }),
  coachRenvoyer: () => envoyer('COACH_DECIDE', { decision: 'renvoyer' }),
  verdictVu: () => envoyer('COACH_VERDICT_VU'),
  solution: () => commandes.donnerSolution(),
  lancer: () => commandes.lancerSemaine(),
  resultatVu: () => envoyer('SIMULATION_VUE'),
  conclure: () => envoyer('RESULTAT_VU'),
  // Conclusion tirée des données (section 23.7 ; la question du goulot est retirée le 04/12/2026, section 24.4)
  choisirDecision: (d) => envoyer('DECISION_CHOISIE', { decision: d.decision }),
  revenir: () => envoyer('RETOUR_ARRIERE'),
  cycleSuivant: () => commandes.terminerCycle(),
  echangeVu: () => commandes.echangeVu(),
  criseVue: () => envoyer('CRISE_VUE'),
  // Acte 5
  casCommencer: () => envoyer('CAS_COMMENCE'),
  repondreChoix: (d) => envoyer('CAS_REPONDU', { valeur: Number(d.reponse) }),
  casSuivant: () => envoyer('CAS_SUIVANT'),
  casTerminer: () => commandes.horodater('CAS_TERMINE'),
  // Événements surprise
  deciderEvenement: (d) => envoyer('EVENEMENT_DECIDE', { numero: Number(d.numero), decision: d.decision }),
  evenementVu: (d) => envoyer('EVENEMENT_VU', { numero: Number(d.numero) }),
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
  // Entrée dans le champ du nom d'équipe : le nom part (le réducteur ignore un nom inchangé)
  nomEquipe: (donnees, formulaire) => {
    formulaire.querySelector('input')?.blur();
    ui.nomSaisi = null;
    if (nettoyerNom(donnees.nom)) envoyer('NOM_CHANGE', { nom: donnees.nom });
  },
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

/** La mascotte réagit aux moments forts de la partie (ui/mascotte.js). */
function reagir(humeur, texte) {
  mascotte.reagir(humeur, { reduit: outils.reduit(), ...(texte ? { texte } : {}) });
}

// ---------------------------------------------------------------------------
// Défis éclair et petites animations (sections 23.10 et 23.11)
// ---------------------------------------------------------------------------

/** Ce qui est déjà acquis sur cette partie : seuls les changements qui suivent sont fêtés ou animés. */
function noterAcquis(etat) {
  ui.defis = new Map(defisEclair(etat).map((d) => [d.id, d.resultat]));
  ui.scoreCoach = scoreCoach(etat).score;
  ui.obstacles = Object.keys(etat.obstacles ?? {}).length;
  ui.evenementVu = evenementAffiche(etat)?.numero ?? null;
}

/** Actions qui changent de partie : rien à fêter, on repart de ce qui est acquis. */
const NOUVELLE_PARTIE = ['RECOMMENCER', 'PARTIE_CREEE', 'BINOME_CREE'];

/**
 * Après chaque nouvel état, sur les deux appareils :
 * - un défi éclair qui vient d'être réussi : confettis, Pinpon en fête, « +5 » au-dessus du défi, annonce ;
 *   un défi manqué est seulement annoncé (le rattrapage d'un binôme en retard n'est pas annoncé) ;
 * - le score de coach qui bouge : « +15 » ou « −10 » au-dessus de la jauge ;
 * - de nouveaux obstacles au storyboard : des post-it filent vers son bouton (plus tard s'il est caché, pendant la
 *   semaine simulée) ;
 * - un nouvel événement surprise à l'écran : Pinpon sursaute.
 */
function suivreEffets(etat, action) {
  if (NOUVELLE_PARTIE.includes(action.type)) {
    noterAcquis(etat);
    return;
  }
  const reduit = outils.reduit();
  // Un événement surprise s'affiche (lancé par l'animateur ou tiré au début d'un cycle) : Pinpon sursaute
  const ev = evenementAffiche(etat);
  if (ev && ev.numero !== ui.evenementVu) reagir('surprise');
  ui.evenementVu = ev?.numero ?? null;

  const D = DEFIS_ECLAIR;
  for (const d of defisEclair(etat)) {
    const avant = ui.defis.get(d.id) ?? null;
    ui.defis.set(d.id, d.resultat);
    if (avant !== null || d.resultat === null || action.type === 'RATTRAPAGE') continue;
    const texte = D.liste[d.id];
    if (d.resultat) {
      celebrer(`${idPartie(etat)}|eclair-${d.id}`, { reduit });
      reagir('fete', D.reussi);
      const puce = racine.querySelector(`.defi-eclair[data-defi="${d.id}"]`);
      if (puce && !reduit) puce.classList.add('vient');
      envolerPoints(D.points(BAREME.defiEclair), puce, { reduit });
      // Après l'annonce de l'action elle-même (annoncerAction), pour ne pas l'écraser
      setTimeout(() => annoncer(`${D.reussi} ${texte} ${D.points(BAREME.defiEclair)}`), 1500);
    } else setTimeout(() => annoncer(`${D.rate} : ${texte}`), 1500);
  }

  const score = scoreCoach(etat).score;
  if (ui.scoreCoach !== null && score !== ui.scoreCoach) {
    const ecart = score - ui.scoreCoach;
    envolerPoints(`${ecart > 0 ? '+' : '−'}${Math.abs(ecart)}`, racine.querySelector('[data-jauge-coach]'), { reduit, negatif: ecart < 0 });
  }
  ui.scoreCoach = score;

  const obstacles = Object.keys(etat.obstacles ?? {}).length;
  const bouton = racine.querySelector('.bouton-storyboard');
  if (obstacles < ui.obstacles) ui.obstacles = obstacles;
  else if (obstacles > ui.obstacles && bouton) {
    envolerPostIt(bouton, { reduit, nombre: obstacles - ui.obstacles });
    ui.obstacles = obstacles;
  }
}

/** Une action verrouillée touchée quand même : le bouton tremble, la raison s'allume et elle est annoncée. */
function refuser(el) {
  el.classList.remove('refus');
  void el.offsetWidth; // relance l'animation
  el.classList.add('refus');
  const raison = el.dataset.raison ?? (el.dataset.attente ? INTERFACE.lisezDabord : '');
  const ligne = el.getAttribute('aria-describedby') ? document.getElementById(el.getAttribute('aria-describedby')) : null;
  if (ligne) {
    ligne.classList.remove('vive');
    void ligne.offsetWidth;
    ligne.classList.add('vive');
  }
  if (raison) annoncer(raison);
}

/**
 * Boutons des écrans à lire (composants.js, bouton avec attente) : ils s'activent après un temps minimum, compté
 * depuis la première apparition de l'écran sur cet appareil. Un nouveau dessin ne remet pas le compteur à zéro.
 */
function armerAttentes() {
  racine.querySelectorAll('[data-attente]').forEach((el) => {
    const cle = el.dataset.attenteCle;
    const ms = Number(el.dataset.attente);
    ui.attentes[cle] ??= Date.now() + ms;
    const reste = ui.attentes[cle] - Date.now();
    el.style.setProperty('--attente', `${ms}ms`);
    el.style.setProperty('--ecoule', `${Math.max(0, ms - reste)}ms`);
    if (reste <= 0) {
      el.removeAttribute('aria-disabled');
      return;
    }
    setTimeout(() => {
      const actuel = racine.querySelector(`[data-attente-cle="${CSS.escape(cle)}"]`);
      if (!actuel) return;
      actuel.removeAttribute('aria-disabled');
      actuel.classList.add('pret');
    }, reste);
  });
}

/**
 * Touches trop rapides (section 24.3) : quand l'écran vient de changer, sous le doigt du joueur (geste de son
 * partenaire au même moment, ou double appui), son appui ne doit pas actionner le bouton du nouvel écran, qu'il n'a
 * pas encore vu. Les gestes reçus pendant ce court délai sont ignorés.
 */
const GEL_NOUVEL_ECRAN = 700;
const ecranTropRecent = () => performance.now() - ui.ecranDepuis < GEL_NOUVEL_ECRAN;

racine.addEventListener('click', (ev) => {
  const fermerPouce = ev.target.closest('[data-fermer-pouce]');
  if (fermerPouce) {
    ui.poucesFermes.add(clePouce(magasin.lire(), Number(fermerPouce.dataset.fermerPouce)));
    fermerPouce.closest('.coup-de-pouce')?.remove();
    return;
  }
  if (ecranTropRecent() && ev.target.closest('[data-cmd], [aria-disabled="true"]')) {
    ev.preventDefault();
    return;
  }
  const verrou = ev.target.closest('[aria-disabled="true"]');
  if (verrou && racine.contains(verrou)) {
    ev.preventDefault();
    refuser(verrou);
    return;
  }
  const el = ev.target.closest('[data-cmd]');
  if (!el || !racine.contains(el) || el.disabled) return;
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
  if (formulaire.closest('[inert]') || ecranTropRecent()) return;
  const traiter = FORMULAIRES[formulaire.dataset.form];
  if (traiter) executer(() => traiter(Object.fromEntries(new FormData(formulaire)), formulaire));
});

/**
 * À chaque nouvel état (geste de ce joueur ou de son partenaire).
 * Le coup de pouce de Nadia redessine l'écran comme les autres actions : il y prend place au-dessus des boutons.
 */
function surChangement(etat, action) {
  rendre();
  if (action.type === 'COUP_DE_POUCE' && racine.querySelector('.coup-de-pouce')) {
    annoncer(`${INTERFACE.coupDePouce} : ${ACTES[action.acte].coupDePouce}`);
  }
  annoncerAction(etat, action);
  suivreEffets(etat, action);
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
