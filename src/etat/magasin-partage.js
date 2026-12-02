/**
 * Magasin partagé : l'état d'une partie jouée sur deux appareils (et plus tard suivie par l'écran animateur).
 *
 * Même interface que creerMagasin (lire, envoyer, abonner, journal), mais l'état vit dans un canal (voir
 * src/reseau/) et non sur l'appareil :
 * - envoyer(action) applique le réducteur dans une transaction du canal. Le réducteur part toujours de la dernière
 *   version partagée : si les deux joueurs touchent un bouton au même moment, la seconde action est jugée sur
 *   l'état laissé par la première (et le plus souvent refusée, car la phase a changé). Rien ne s'écrase.
 * - Les autres appareils reçoivent le nouvel état avec l'action qui l'a produit et l'appareil qui l'a envoyée.
 *
 * Le document du canal : { numero, etat, action, auteur, modifie }. L'état et l'action y sont des textes JSON, pour
 * qu'un canal en ligne les garde tels quels (Firebase supprime les tableaux vides et les valeurs null).
 * Le même magasin sert à la salle de l'écran animateur, avec son propre réducteur (etat/salle.js).
 */

/** Lit l'état d'un document du canal, ou null s'il est illisible ou d'une autre version du jeu. */
export function lireEtatDocument(document, version) {
  if (!document?.etat) return null;
  try {
    const lu = JSON.parse(document.etat);
    return lu?.version === version ? lu : null;
  } catch {
    return null;
  }
}

export async function creerMagasinPartage({ reducteur, etatInitial, version, canal, appareil }) {
  const abonnes = new Set();
  const journal = [];
  let numero = -1;
  let etat = etatInitial();

  const lireEtat = (document) => lireEtatDocument(document, version);

  const recevoir = (document) => {
    if (!document || !(document.numero > numero)) return;
    const suivant = lireEtat(document);
    if (!suivant) return;
    numero = document.numero;
    etat = suivant;
    let action;
    try {
      action = JSON.parse(document.action);
    } catch {
      action = { type: 'SYNCHRONISATION' };
    }
    journal.push({ ...action, recu: numero, auteur: document.auteur ?? null });
    if (journal.length > 300) journal.shift();
    const distant = document.auteur !== appareil;
    abonnes.forEach((abonne) => abonne(etat, action, { distant }));
  };

  recevoir(await canal.lire());
  const arreterEcoute = canal.ecouter(recevoir);

  return {
    lire: () => etat,

    /** Le document existe-t-il dans le canal (un binôme a-t-il été créé sous ce code) ? */
    existe: () => numero >= 0,

    async envoyer(action) {
      const document = await canal.transaction((actuel) => {
        let base;
        if (actuel) {
          base = lireEtat(actuel);
          if (!base) return undefined; // document d'une autre version du jeu : on n'y touche pas
        } else {
          base = etatInitial();
        }
        const suivant = reducteur(base, action);
        if (suivant === base) return undefined;
        return {
          numero: (actuel?.numero ?? -1) + 1,
          etat: JSON.stringify(suivant),
          action: JSON.stringify(action),
          auteur: appareil,
          modifie: Date.now(), // l'écran animateur repère ainsi un binôme bloqué
        };
      });
      if (!document) return false;
      recevoir(document);
      return true;
    },

    abonner(abonne) {
      abonnes.add(abonne);
      return () => abonnes.delete(abonne);
    },

    journal: () => [...journal],

    fermer() {
      arreterEcoute();
      abonnes.clear();
    },
  };
}
