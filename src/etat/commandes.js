/**
 * Commandes : les actions qui ont besoin du monde extérieur (hasard, horloge, moteur de simulation).
 * Elles préparent les données puis envoient une action au magasin. Le réducteur reste pur.
 *
 * En mode deux appareils, l'appareil qui agit exécute la commande : l'autre reçoit seulement l'action, avec son
 * résultat déjà calculé. Le moteur est déterministe (mêmes patients rejoués) : peu importe quel appareil calcule.
 */

import { NOMS_BINOMES } from '../donnees/contenu.js';
import { VARIANTES, DEPART } from '../donnees/scenario.js';
import { mesurerSemaine, meilleureCarte } from '../moteur/mesure.js';
import { cycleCourant, preparerSemaine, cartesPourObstacle } from './selecteurs.js';

export function creerCommandes(magasin, {
  hasard = Math.random, maintenant = Date.now, varianteForcee = null, session = () => null,
} = {}) {
  const envoyer = (action) => magasin.envoyer(action);
  const lire = () => magasin.lire();
  const tirer = (liste) => liste[Math.floor(hasard() * liste.length)];

  return {
    envoyer,

    /** Envoie une action horodatée (les changements d'acte mesurent la durée de la partie). */
    horodater(type, donnees = {}) {
      return envoyer({ type, ...donnees, instant: maintenant() });
    },

    /** La partie se rattache à la session de l'écran animateur ouverte à ce moment (s'il y en a une). */
    creerPartie() {
      return envoyer({ type: 'PARTIE_CREEE', nom: tirer(NOMS_BINOMES), session: session(), instant: maintenant() });
    },

    /** Mode deux appareils : le premier joueur crée le binôme et s'assoit à la place de l'apprenant. */
    creerBinome(code, appareil) {
      return envoyer({ type: 'BINOME_CREE', code, appareil, nom: tirer(NOMS_BINOMES), session: session(), instant: maintenant() });
    },

    autreNom() {
      const actuel = lire().nom;
      return envoyer({ type: 'NOM_CHANGE', nom: tirer(NOMS_BINOMES.filter((n) => n !== actuel)) });
    },

    /** La bulle affichée part avec l'action : deux appuis simultanés (deux appareils) n'en sautent pas une. */
    tutorielSuivant() {
      return envoyer({ type: 'TUTORIEL_SUIVANT', depuis: lire().tutoriel });
    },

    /** Fin du tutoriel : la variante est tirée au sort et la situation de départ mesurée. */
    commencer() {
      const variante = VARIANTES[varianteForcee] ? varianteForcee : tirer(Object.keys(VARIANTES));
      const depart = mesurerSemaine(variante, [], { moral: DEPART.moral, cycle: 1 });
      return envoyer({ type: 'PARTIE_COMMENCEE', variante, depart, instant: maintenant() });
    },

    /**
     * Le coach a déverrouillé : on simule la semaine avec l'expérience choisie. Si un événement surprise la
     * perturbe, on mesure aussi la même semaine sans lui : c'est la situation dont repartira le cycle suivant.
     */
    lancerSemaine() {
      const etat = lire();
      const prep = preparerSemaine(etat);
      const resultat = mesurerSemaine(etat.variante, prep.cartes, prep.contexte);
      const resultatNormal = prep.perturbee ? mesurerSemaine(etat.variante, prep.cartes, prep.contexteNormal) : null;
      return envoyer({ type: 'SEMAINE_LANCEE', resultat, resultatNormal, instant: maintenant() });
    },

    /** Fin d'un cycle. Avant le cycle 4, on mesure la crise des lits avec ce qui est en place. */
    terminerCycle() {
      const etat = lire();
      const cycle = cycleCourant(etat);
      const crise = cycle.numero === 3
        ? mesurerSemaine(etat.variante, etat.cartesActives, { moral: etat.moral, cycle: 4 })
        : null;
      return envoyer({ type: 'CYCLE_TERMINE', crise, instant: maintenant() });
    },

    /** « Donner la solution » : le moteur cherche la meilleure carte pour l'obstacle choisi. */
    donnerSolution() {
      const etat = lire();
      const cycle = cycleCourant(etat);
      const candidates = cartesPourObstacle(etat, cycle.obstacle).filter((c) => c.jouable && !c.piege).map((c) => c.id);
      const carte = candidates.length
        ? meilleureCarte(etat.variante, etat.cartesActives, candidates, { moral: etat.moral, cycle: cycle.numero })
        : null;
      return envoyer({ type: 'SOLUTION_DONNEE', carte });
    },
  };
}
