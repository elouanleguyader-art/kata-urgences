/**
 * Identité de cet appareil et binôme qu'il a rejoint.
 *
 * Rangées dans sessionStorage, propre à chaque onglet : deux onglets du même navigateur sont deux appareils
 * distincts (indispensable au canal local). Recharger la page garde l'identité, donc la place dans le binôme.
 * Si l'onglet est fermé, le joueur ressaisit le code et reprend sa place (action APPAREIL_REJOINT avec une place).
 */

const CLE_APPAREIL = 'kata-urgences.appareil';
const CLE_BINOME = 'kata-urgences.mon-binome';

function lireSession(cle) {
  try {
    return globalThis.sessionStorage?.getItem(cle) ?? null;
  } catch {
    return null;
  }
}

function ecrireSession(cle, valeur) {
  try {
    if (valeur === null) globalThis.sessionStorage?.removeItem(cle);
    else globalThis.sessionStorage?.setItem(cle, valeur);
  } catch {
    // navigation privée stricte : l'identité vit le temps de la page
  }
}

let identifiant = null;

/** Identifiant de cet appareil, créé au premier appel. */
export function identifiantAppareil() {
  if (identifiant) return identifiant;
  identifiant = lireSession(CLE_APPAREIL);
  if (!identifiant) {
    identifiant = globalThis.crypto?.randomUUID?.()
      ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    ecrireSession(CLE_APPAREIL, identifiant);
  }
  return identifiant;
}

/** Le code du binôme rejoint par cet appareil, ou null. */
export const binomeMemorise = () => lireSession(CLE_BINOME);

export const memoriserBinome = (code) => ecrireSession(CLE_BINOME, code);

export const oublierBinome = () => ecrireSession(CLE_BINOME, null);
