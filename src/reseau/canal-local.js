/**
 * Canal local : partage des documents entre les onglets d'un même navigateur.
 * C'est le « mode développement » du cahier des charges (section 12) : des onglets jouent le rôle des appareils
 * (deux par binôme, plus l'écran animateur), sans Internet.
 *
 * - Chaque document (un binôme, la salle) est rangé dans localStorage sous sa propre clé.
 * - Les autres onglets sont prévenus par l'événement « storage » (il ne se déclenche pas dans l'onglet qui écrit).
 * - Chaque transaction passe par un verrou (Web Locks) : deux onglets qui agissent en même temps s'exécutent
 *   l'un après l'autre, et le second part de ce qu'a écrit le premier.
 *
 * Interface commune à tous les canaux (le canal Firebase aura la même) :
 *   lire()            → Promise<document | null>
 *   transaction(f)    → Promise<document | null> : f(document actuel ou null) renvoie le nouveau document,
 *                       ou undefined pour ne rien écrire. f doit être pure : un canal en ligne peut la rejouer.
 *   ecouter(rappel)   → fonction de désabonnement ; rappel(document) à chaque écriture d'un autre onglet.
 */

const lireJSON = (brut) => {
  try {
    return brut ? JSON.parse(brut) : null;
  } catch {
    return null;
  }
};

export function creerCanalLocal(cle, { stockage = globalThis.localStorage, fenetre = globalThis } = {}) {
  const lireDocument = () => {
    try {
      return lireJSON(stockage.getItem(cle));
    } catch {
      return null;
    }
  };

  // Web Locks est présent sur tous les navigateurs récents ; sans lui, les collisions restent très improbables
  const verrouiller = (tache) => (fenetre.navigator?.locks ? fenetre.navigator.locks.request(cle, tache) : tache());

  return {
    nom: 'local',

    async lire() {
      return lireDocument();
    },

    transaction(modifier) {
      return verrouiller(async () => {
        const suivant = modifier(lireDocument());
        if (suivant === undefined) return null;
        try {
          stockage.setItem(cle, JSON.stringify(suivant));
        } catch {
          return null; // stockage plein ou interdit : l'action est perdue, l'écran ne change pas
        }
        return suivant;
      });
    },

    ecouter(rappel) {
      const surStockage = (ev) => {
        if (ev.key !== cle || !ev.newValue) return;
        const document = lireJSON(ev.newValue);
        if (document) rappel(document);
      };
      fenetre.addEventListener('storage', surStockage);
      return () => fenetre.removeEventListener('storage', surStockage);
    },
  };
}

export async function documentExisteLocal(cle, { stockage = globalThis.localStorage } = {}) {
  try {
    return stockage.getItem(cle) !== null;
  } catch {
    return false;
  }
}

/**
 * Suit tous les documents dont la clé commence par un préfixe (l'écran animateur suit tous les binômes).
 * rappel(suffixe, document) : une fois pour chaque document existant, puis à chaque écriture d'un autre onglet.
 */
export function suivrePrefixeLocal(prefixe, rappel, { stockage = globalThis.localStorage, fenetre = globalThis } = {}) {
  try {
    for (let i = 0; i < stockage.length; i += 1) {
      const cle = stockage.key(i);
      if (cle?.startsWith(prefixe)) {
        const document = lireJSON(stockage.getItem(cle));
        if (document) rappel(cle.slice(prefixe.length), document);
      }
    }
  } catch {
    // stockage interdit : rien à suivre
  }
  const surStockage = (ev) => {
    if (!ev.key?.startsWith(prefixe) || !ev.newValue) return;
    const document = lireJSON(ev.newValue);
    if (document) rappel(ev.key.slice(prefixe.length), document);
  };
  fenetre.addEventListener('storage', surStockage);
  return () => fenetre.removeEventListener('storage', surStockage);
}
