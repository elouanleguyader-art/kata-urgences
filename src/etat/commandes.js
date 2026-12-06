/**
 * Commandes : les actions qui ont besoin du monde extérieur (hasard, horloge, moteur de simulation).
 * Elles préparent les données puis envoient une action au magasin. Le réducteur reste pur.
 *
 * En mode deux appareils, l'appareil qui agit exécute la commande : l'autre reçoit seulement l'action, avec son
 * résultat déjà calculé. Le moteur est déterministe (mêmes patients rejoués) : peu importe quel appareil calcule.
 */

import { NOMS_BINOMES, EQUIPE } from '../donnees/contenu.js';
import { VARIANTES, DEPART, EVENEMENTS_AUTO } from '../donnees/scenario.js';
import { mesurerSemaine, meilleureCarte } from '../moteur/mesure.js';
import { cycleCourant, preparerSemaine, cartesPourObstacle } from './selecteurs.js';
import { cleNom } from './salle.js';

export function creerCommandes(magasin, {
  hasard = Math.random, maintenant = Date.now, varianteForcee = null, session = () => null, evenementsAuto = () => true,
  nomsPris = () => [],
} = {}) {
  const envoyer = (action) => magasin.envoyer(action);
  const lire = () => magasin.lire();
  const tirer = (liste) => liste[Math.floor(hasard() * liste.length)];

  /**
   * Un nom de la liste que ne porte aucun autre binôme de la session (AJOUT du 06/12/2026, section 25.3), ni le nom
   * actuel. Si tous sont pris, n'importe quel autre nom que l'actuel.
   */
  const nomLibre = (actuel = null) => {
    const exclus = new Set([...nomsPris(), actuel].filter(Boolean).map(cleNom));
    const libres = NOMS_BINOMES.filter((n) => !exclus.has(cleNom(n)));
    return tirer(libres.length ? libres : NOMS_BINOMES.filter((n) => cleNom(n) !== cleNom(actuel)));
  };

  /** Une équipe toute prête (section 23.5) : l'équipe la garde ou la change sur l'écran du binôme. */
  const equipeAuHasard = () => ({
    nom: nomLibre(),
    embleme: tirer(EQUIPE.listeEmblemes).id,
    couleur: tirer(EQUIPE.listeCouleurs).id,
  });

  /** Événement tiré au début d'un cycle (section 23.4), parmi ceux que la partie n'a pas encore vécus. */
  const tirerEvenement = (etat, numeroCycle) => {
    if (!evenementsAuto()) return null;
    const vus = new Set((etat.evenements ?? []).map((ev) => ev.id));
    const possibles = (EVENEMENTS_AUTO[numeroCycle] ?? []).filter((id) => !vus.has(id));
    return possibles.length ? tirer(possibles) : null;
  };

  return {
    envoyer,

    /** Envoie une action horodatée (les changements d'acte mesurent la durée de la partie). */
    horodater(type, donnees = {}) {
      return envoyer({ type, ...donnees, instant: maintenant() });
    },

    /** La partie se rattache à la session de l'écran animateur ouverte à ce moment (s'il y en a une). */
    creerPartie() {
      return envoyer({ type: 'PARTIE_CREEE', ...equipeAuHasard(), session: session(), instant: maintenant() });
    },

    /** Mode deux appareils : le premier joueur crée le binôme et s'assoit à la place de l'apprenant. */
    creerBinome(code, appareil) {
      return envoyer({ type: 'BINOME_CREE', code, appareil, ...equipeAuHasard(), session: session(), instant: maintenant() });
    },

    autreNom() {
      return envoyer({ type: 'NOM_CHANGE', nom: nomLibre(lire().nom) });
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

    /**
     * Fin d'un cycle. Avant le cycle 4, on mesure la crise des lits avec ce qui est en place. Le cycle 2 commence
     * avec un événement tiré au sort.
     */
    terminerCycle() {
      const etat = lire();
      const cycle = cycleCourant(etat);
      const crise = cycle.numero === 3
        ? mesurerSemaine(etat.variante, etat.cartesActives, { moral: etat.moral, cycle: 4 })
        : null;
      const evenementAuto = cycle.numero === 1 ? tirerEvenement(etat, 2) : null;
      return envoyer({ type: 'CYCLE_TERMINE', crise, evenementAuto, instant: maintenant() });
    },

    /** Après l'échange des rôles, le cycle 3 commence avec un événement tiré au sort. */
    echangeVu() {
      return envoyer({ type: 'ECHANGE_VU', evenementAuto: tirerEvenement(lire(), 3) });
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
