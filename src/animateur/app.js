/**
 * Kata Urgences : l'écran animateur, projeté au mur (cahier des charges, section 8).
 *
 * - Il ouvre une session : les binômes créés ensuite lui sont rattachés.
 * - Il lance la partie une fois pour toute la salle ; les binômes attendent ce lancement devant le rideau de l'acte 1,
 *   puis chacun joue les actes 1 à 5 à son rythme (MODIFIÉ le 04/12/2026, cahier des charges, section 24.5 : avant,
 *   l'animateur lançait chaque acte).
 * - Il suit chaque binôme en direct (une carte chacun), le défi collectif et le classement provisoire.
 * - Il peut déclencher les événements surprise pendant toute la partie : ils touchent chaque binôme à son acte 4.
 * - Il écrit le classement et le défi collectif dans la salle dès le lancement (les joueurs les voient sur leur écran
 *   de fin, provisoires tant que d'autres jouent). Le podium s'affiche tout seul quand tous les binômes ont fini, ou
 *   plus tôt par un bouton ; puis les questions de débat.
 *
 * La salle et les binômes passent par Firebase dès que src/reseau/config-firebase.js est rempli. Sinon (mode
 * développement), l'écran animateur doit être un onglet du même navigateur que les joueurs (src/reseau/).
 */

import { creerMagasinPartage, lireEtatDocument } from '../etat/magasin-partage.js';
import {
  reduireSalle, etatInitialSalle, VERSION_SALLE, ACTE_BILAN, calculerBilan, evenementsAutoActifs, partieLancee,
  partieEnCours, tousFinis,
} from '../etat/salle.js';
import { VERSION } from '../etat/regles.js';
import { ANIMATEUR, ACTES, CONNEXION } from '../donnees/contenu.js';
import { ouvrirCanalSalle, suivreBinomes, NOM_RESEAU } from '../reseau/reseau.js';
import { identifiantAppareil } from '../reseau/appareil.js';
import { surveillerConnexion } from '../ui/connexion.js';
import { esc } from '../ui/composants.js';
import * as vues from './vues.js';
import { jingleActe, jingleEvenement, fanfare, basculerSon, sonActif } from './son.js';
import { qrSvg } from './qrcode.js';

const A = ANIMATEUR;
const racine = document.getElementById('animateur');
const zoneAnnonce = document.getElementById('annonce');
const adresseJeu = new URL('./', location.href).href;
/** Le QR code de l'adresse, calculé une fois. Sans lui, l'adresse reste affichée en grand. */
let qrJeu = '';
try {
  qrJeu = qrSvg(adresseJeu, { libelle: `${A.qr.libelle} ${adresseJeu}` });
} catch (erreur) {
  console.error(erreur);
}
/** En développement, l'adresse est celle de cet ordinateur : un téléphone ne peut pas l'ouvrir. */
const adresseLocale = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
const mouvementReduit = matchMedia('(prefers-reduced-motion: reduce)');

/** Les binômes connus, par code : leur état et l'heure de leur dernier geste. */
const binomes = new Map();
/** État propre à l'écran animateur : vue du bilan, annonce en cours. */
const ui = { vue: 'podium', annonce: null, cle: null };

// En ligne, la première connexion prend une à deux secondes : on le dit plutôt qu'un écran vide
if (NOM_RESEAU === 'firebase') {
  racine.innerHTML = `<div class="proj-accueil"><p class="note" role="status">${esc(CONNEXION.chargement)}</p></div>`;
  ajuster(); // mise à l'échelle de la toile (déclarée plus bas)
}
surveillerConnexion();

let salle;
try {
  salle = await creerMagasinPartage({
    reducteur: reduireSalle, etatInitial: etatInitialSalle, version: VERSION_SALLE, canal: ouvrirCanalSalle(),
    appareil: identifiantAppareil(),
  });
} catch (erreur) {
  // Sans salle, l'écran animateur ne peut rien piloter : il le dit et propose de recharger la page
  racine.innerHTML = vues.echecConnexion(location.href);
  ajuster();
  addEventListener('resize', ajuster);
  racine.querySelector('[data-autofocus]')?.focus({ preventScroll: true });
  throw erreur;
}

const binomesDeLaSession = () => {
  const { session } = salle.lire();
  return [...binomes.values()].filter((b) => session && b.etat.session === session)
    .sort((a, b) => a.etat.nom.localeCompare(b.etat.nom, 'fr'));
};

// ---------------------------------------------------------------------------
// Mise à l'échelle : la toile fait 1280 × 720, comme la maquette, et remplit l'écran du projecteur
// ---------------------------------------------------------------------------

function ajuster() {
  const echelle = Math.min(innerWidth / 1280, innerHeight / 720);
  racine.style.transform = `scale(${echelle})`;
  racine.style.left = `${(innerWidth - 1280 * echelle) / 2}px`;
  racine.style.top = `${(innerHeight - 720 * echelle) / 2}px`;
}
addEventListener('resize', ajuster);
ajuster();

// ---------------------------------------------------------------------------
// Affichage
// ---------------------------------------------------------------------------

function rendre() {
  const s = salle.lire();
  const maintenant = Date.now();
  const liste = binomesDeLaSession();
  let html;
  let cle;
  if (!s.session) {
    html = vues.accueil(adresseJeu, { enLigne: NOM_RESEAU === 'firebase' });
    cle = 'accueil';
  } else if (s.acte === ACTE_BILAN && ui.vue === 'debat') {
    html = vues.debat(s, { maintenant, binomes: liste });
    cle = 'debat';
  } else if (s.acte === ACTE_BILAN) {
    // Le podium s'anime depuis la première arrivée sur le bilan (ou le retour depuis les questions de débat)
    if (ui.cle !== 'bilan') ui.podiumDepuis = maintenant;
    html = vues.bilan(s, liste, { maintenant, son: sonActif(), depuis: ui.podiumDepuis ?? maintenant });
    cle = 'bilan';
  } else {
    html = vues.tableau(s, liste, { maintenant, son: sonActif(), adresse: adresseJeu, qr: qrJeu, local: adresseLocale });
    cle = `acte-${s.acte}`;
  }
  if (ui.annonce) html += vues.annonce(ui.annonce);

  const actif = document.activeElement;
  const cleFocus = actif && racine.contains(actif) ? actif.dataset.focus ?? null : null;
  racine.innerHTML = html;
  racine.classList.toggle('reduit', mouvementReduit.matches);
  const nouveau = cle !== ui.cle;
  ui.cle = cle;
  const cible = cleFocus && racine.querySelector(`[data-focus="${cleFocus}"]`);
  if (cible && !cible.disabled) cible.focus({ preventScroll: true });
  else if (nouveau) (racine.querySelector('[data-autofocus]') ?? racine.querySelector('[data-titre]'))?.focus({ preventScroll: true });
}

/**
 * Plusieurs binômes changent souvent en même temps : un seul rendu pour une rafale de changements.
 * (Un minuteur plutôt que requestAnimationFrame : il continue, au ralenti, si l'onglet passe en arrière-plan,
 * et le bilan reste écrit pour les joueurs.)
 */
let rendrePrevu = false;
function planifierRendu() {
  if (rendrePrevu) return;
  rendrePrevu = true;
  setTimeout(() => {
    rendrePrevu = false;
    rendre();
    ecrireNoms();
    ecrireBilan();
    podiumSiTousFinis();
  }, 30);
}

/** Le chrono avance chaque seconde ; le reste (binômes bloqués) est revu toutes les 15 secondes. */
let tic = 0;
setInterval(() => {
  tic += 1;
  if (tic % 15 === 0) {
    planifierRendu();
    return;
  }
  const s = salle.lire();
  const boite = racine.querySelector('[data-chrono]');
  if (!boite || !s.session) return;
  const reste = vues.resteActe(s, Date.now());
  boite.textContent = vues.texteReste(reste);
  boite.closest('.chrono-grand')?.classList.toggle('depasse', reste !== null && reste < 0);
}, 1000);

function annoncer(texte) {
  zoneAnnonce.textContent = '';
  setTimeout(() => { zoneAnnonce.textContent = texte; }, 60);
}

/** Annonce plein écran sur la toile : quelques secondes pour le lancement et le bilan, jusqu'au clic pour un événement. */
function montrerAnnonce(annonce, dureeMs = null) {
  ui.annonce = annonce;
  clearTimeout(montrerAnnonce.minuterie);
  if (dureeMs) montrerAnnonce.minuterie = setTimeout(() => { ui.annonce = null; planifierRendu(); }, dureeMs);
  planifierRendu();
}

// ---------------------------------------------------------------------------
// Bilan : l'écran animateur calcule le classement et le défi collectif, et les écrit dans la salle
// ---------------------------------------------------------------------------

// MODIFIÉ le 04/12/2026 (section 24.5) : écrit dès le lancement de la partie, et plus seulement au bilan. Un binôme
// qui finit avant les autres voit ainsi son rang provisoire sur son écran de fin.
function ecrireBilan() {
  const s = salle.lire();
  if (!partieLancee(s)) return;
  const bilan = calculerBilan(binomesDeLaSession(), s);
  if (JSON.stringify(bilan) === JSON.stringify(s.bilan)) return;
  salle.envoyer({ type: 'BILAN_MIS_A_JOUR', bilan }).catch((erreur) => console.error(erreur));
}

/**
 * Noms d'équipe de la session, dès la connexion (AJOUT du 06/12/2026, section 25.3). Avec 16 noms tirés au hasard,
 * deux binômes sur dix avaient souvent le même nom : un nouveau binôme tire désormais un nom libre.
 */
function ecrireNoms() {
  const s = salle.lire();
  if (!s.session) return;
  const noms = Object.fromEntries(binomesDeLaSession().map((b) => [b.code, b.etat.nom]));
  if (JSON.stringify(noms) === JSON.stringify(s.noms ?? {})) return;
  salle.envoyer({ type: 'NOMS_MIS_A_JOUR', noms }).catch((erreur) => console.error(erreur));
}

/** Affiche le podium sur l'écran projeté. Les binômes qui jouent encore continuent leur partie. */
async function afficherBilan() {
  if (ui.bilanEnCours) return;
  ui.bilanEnCours = true;
  try {
    const ok = await salle.envoyer({ type: 'BILAN_AFFICHE', instant: Date.now() });
    if (!ok) return;
    ui.vue = 'podium';
    fanfare();
    montrerAnnonce({ type: 'bilan' }, mouvementReduit.matches ? 1500 : 3500);
    annoncer(ACTES.bilan.titre);
  } finally {
    ui.bilanEnCours = false;
  }
}

/** Le podium s'affiche tout seul quand tous les binômes de la session ont fini (section 24.5). */
function podiumSiTousFinis() {
  const s = salle.lire();
  if (!partieEnCours(s) || !tousFinis(binomesDeLaSession().map((b) => b.etat))) return;
  afficherBilan().catch((erreur) => console.error(erreur));
}

// ---------------------------------------------------------------------------
// Commandes de l'animateur
// ---------------------------------------------------------------------------

const nouvelleSession = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const COMMANDES = {
  ouvrir: () => salle.envoyer({ type: 'SESSION_OUVERTE', session: nouvelleSession(), instant: Date.now() }),
  // MODIFIÉ le 04/12/2026 (section 24.5) : un seul lancement, pour toute la partie (avant : un par acte)
  async lancer() {
    // eslint-disable-next-line no-alert
    if (!window.confirm(A.confirmerLancer)) return;
    const lance = await salle.envoyer({ type: 'PARTIE_LANCEE', instant: Date.now() });
    if (!lance) return;
    jingleActe();
    montrerAnnonce({ type: 'lancement' }, mouvementReduit.matches ? 1500 : 3500);
    annoncer(A.annonceLancement);
  },
  /** Affiche le podium avant que tous les binômes aient fini (AJOUT du 04/12/2026). */
  async podium() {
    // eslint-disable-next-line no-alert
    if (!window.confirm(A.confirmerPodium)) return;
    await afficherBilan();
  },
  async declencher(d) {
    const { evenement } = d;
    const titre = vues.titreEvenement(evenement);
    // eslint-disable-next-line no-alert
    if (!window.confirm(A.evenements.confirmer(titre))) return;
    const ok = await salle.envoyer({ type: 'EVENEMENT_DECLENCHE', evenement, instant: Date.now() });
    if (!ok) return;
    jingleEvenement();
    montrerAnnonce({ type: 'evenement', evenement }, 12000);
    annoncer(titre);
  },
  /** Masque (ou réaffiche) le nom d'une équipe sur l'écran de la salle et au classement (section 23.5). */
  masquerNom: (d) => salle.envoyer({ type: 'NOM_MASQUE', code: d.code, masque: d.masque === 'true' }),
  /** Coupe ou rétablit le tirage automatique des événements chez les binômes (section 23.4). */
  evenementsAuto: () => {
    const s = salle.lire();
    return salle.envoyer({ type: 'EVENEMENTS_AUTO_REGLES', actif: !evenementsAutoActifs(s) });
  },
  fermerAnnonce: () => {
    ui.annonce = null;
    planifierRendu();
  },
  son: () => {
    basculerSon();
    planifierRendu();
  },
  basculerDebat: () => {
    ui.vue = ui.vue === 'debat' ? 'podium' : 'debat';
    planifierRendu();
  },
  fermer: () => {
    // eslint-disable-next-line no-alert
    if (!window.confirm(A.confirmerFermer)) return;
    ui.annonce = null;
    salle.envoyer({ type: 'SESSION_FERMEE' });
  },
};

racine.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-cmd]');
  if (!el || el.disabled) return;
  const commande = COMMANDES[el.dataset.cmd];
  if (!commande) return;
  ev.preventDefault();
  Promise.resolve().then(() => commande(el.dataset)).catch((erreur) => console.error(erreur));
});

// ---------------------------------------------------------------------------
// Abonnements : la salle et tous les binômes
// ---------------------------------------------------------------------------

salle.abonner(planifierRendu);

suivreBinomes((code, document) => {
  const etat = lireEtatDocument(document, VERSION);
  if (!etat) return;
  const connu = binomes.get(code);
  if (connu && connu.numero >= document.numero) return;
  binomes.set(code, { code, etat, numero: document.numero, modifie: document.modifie ?? Date.now() });
  planifierRendu();
});

mouvementReduit.addEventListener?.('change', planifierRendu);
rendre();

// Accès de débogage depuis la console du navigateur
window.kataAnimateur = { salle, binomes };
