/**
 * Magasin d'état piloté par des actions.
 *
 * Tout changement de la partie passe par envoyer(action) : une action est un objet JSON
 * ({ type, ...données }) et le réducteur, une fonction pure, calcule l'état suivant. Rien d'aléatoire
 * ni d'horodaté dans le réducteur : le hasard, l'heure et les calculs du moteur arrivent dans l'action.
 *
 * Ce découpage prépare la suite :
 * - deux appareils et l'écran animateur pourront s'échanger les actions (ou l'état) par Firebase ;
 * - la partie est sauvegardée à chaque action : recharger la page ne fait rien perdre.
 */

export function creerMagasin({ reducteur, etatInitial, cle, version, stockage = globalThis.localStorage }) {
  const abonnes = new Set();
  const journal = [];

  const charger = () => {
    try {
      const brut = stockage?.getItem(cle);
      if (!brut) return null;
      const etat = JSON.parse(brut);
      return etat?.version === version ? etat : null;
    } catch {
      return null;
    }
  };

  const sauver = (etat) => {
    try {
      stockage?.setItem(cle, JSON.stringify(etat));
    } catch {
      // stockage plein ou interdit (navigation privée) : la partie continue sans sauvegarde
    }
  };

  let etat = charger() ?? etatInitial();

  return {
    lire: () => etat,

    envoyer(action) {
      const suivant = reducteur(etat, action);
      if (suivant === etat) return false;
      etat = suivant;
      journal.push({ ...action, recu: journal.length });
      if (journal.length > 300) journal.shift();
      sauver(etat);
      abonnes.forEach((abonne) => abonne(etat, action, { distant: false }));
      return true;
    },

    abonner(abonne) {
      abonnes.add(abonne);
      return () => abonnes.delete(abonne);
    },

    /** Les dernières actions reçues (débogage, future synchronisation). */
    journal: () => [...journal],
  };
}
