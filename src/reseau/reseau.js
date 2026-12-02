/**
 * Point d'entrée du réseau : il choisit le canal qui relie les appareils.
 *
 * Deux sortes de documents partagés :
 * - un par binôme, sous son code à 4 chiffres ;
 * - la salle, pilotée par l'écran animateur (session, actes lancés, événements, bilan).
 *
 * Deux canaux de même interface, sans rien changer au reste du jeu :
 * - 'local' (mode développement) : les appareils sont des onglets du même navigateur, sans Internet ;
 * - 'firebase' (jeu en ligne) : de vrais appareils, dès que config-firebase.js est rempli (cahier des charges,
 *   section 22). ?reseau=local dans l'adresse force le mode développement.
 */

import { creerCanalLocal, documentExisteLocal, suivrePrefixeLocal } from './canal-local.js';
import { creerReseauFirebase } from './canal-firebase.js';
import { CONFIG_FIREBASE } from './config-firebase.js';

const forcerLocal = new URLSearchParams(globalThis.location?.search ?? '').get('reseau') === 'local';

/** 'local' : les appareils doivent être des onglets du même navigateur. 'firebase' : le jeu est en ligne. */
export const NOM_RESEAU = CONFIG_FIREBASE?.databaseURL && !forcerLocal ? 'firebase' : 'local';

const firebase = NOM_RESEAU === 'firebase' ? creerReseauFirebase({ config: CONFIG_FIREBASE }) : null;

// Canal local : une clé de localStorage par document
const PREFIXE_BINOME = 'kata-urgences.binome.';
const CLE_SALLE = 'kata-urgences.salle';
// Canal Firebase : un nœud par document, sous kata-urgences/
const NOEUD_BINOMES = 'binomes';
const NOEUD_SALLE = 'salle';

export const ouvrirCanal = (code) => (firebase
  ? firebase.canal(`${NOEUD_BINOMES}/${code}`)
  : creerCanalLocal(`${PREFIXE_BINOME}${code}`));

export const ouvrirCanalSalle = () => (firebase ? firebase.canal(NOEUD_SALLE) : creerCanalLocal(CLE_SALLE));

export const codeExiste = (code) => (firebase
  ? firebase.existe(`${NOEUD_BINOMES}/${code}`)
  : documentExisteLocal(`${PREFIXE_BINOME}${code}`));

/** L'écran animateur suit tous les binômes : rappel(code, document) à chaque nouvelle version. */
export const suivreBinomes = (rappel) => (firebase
  ? firebase.suivreEnfants(NOEUD_BINOMES, rappel)
  : suivrePrefixeLocal(PREFIXE_BINOME, rappel));

/**
 * rappel(true | false) à chaque connexion ou coupure avec le jeu en ligne. En mode développement, il n'y a pas de
 * réseau à surveiller : rien n'est appelé.
 */
export const suivreConnexion = (rappel) => (firebase ? firebase.suivreConnexion(rappel) : () => {});

/** Un code de binôme libre, à 4 chiffres, sans zéro en tête pour qu'il se dise facilement. */
export async function nouveauCode(hasard = Math.random) {
  for (let essai = 0; essai < 50; essai += 1) {
    const code = String(1000 + Math.floor(hasard() * 9000));
    // eslint-disable-next-line no-await-in-loop
    if (!(await codeExiste(code))) return code;
  }
  throw new Error('Aucun code de binôme libre');
}
