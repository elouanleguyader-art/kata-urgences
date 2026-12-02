/**
 * Mesures du jeu à partir du moteur de simulation.
 *
 * Chaque résultat affiché au joueur est la moyenne de 8 semaines simulées (les mêmes patients d'une
 * expérience à l'autre), comme pour le calibrage de la bible. Une semaine prend quelques millisecondes.
 */

import { simuler } from './simulation.js';
import { construireParametres, GRAINES } from '../donnees/scenario.js';

const arrondi = (v) => Math.round(v * 10) / 10;

/**
 * Mesure une semaine du service.
 * @param {string} variante   A, B, C ou D
 * @param {string[]} cartes   cartes en vigueur
 * @param {object} contexte   moral, cycle, evenement
 * @returns {object}          indicateurs moyens, en minutes (utilisation : de 0 à 1)
 */
export function mesurerSemaine(variante, cartes, contexte = {}) {
  const somme = { mediane: 0, attenteMedecin: 0, attenteLegers: 0, delaiBiologie: 0, partis: 0, etapes: {}, utilisation: {} };
  for (const graine of GRAINES) {
    const { parametres, options } = construireParametres(variante, cartes, contexte);
    const r = simuler(parametres, { ...options, graine });
    somme.mediane += r.medianeSejour;
    somme.attenteMedecin += r.medianeAttenteMedecin;
    somme.attenteLegers += r.medianeAttenteLegers;
    somme.delaiBiologie += r.delaiBiologie;
    somme.partis += r.partisSansEtreVusParJour;
    for (const [cle, v] of Object.entries(r.etapes)) somme.etapes[cle] = (somme.etapes[cle] ?? 0) + v;
    for (const [cle, v] of Object.entries(r.utilisation)) somme.utilisation[cle] = (somme.utilisation[cle] ?? 0) + v;
  }
  const n = GRAINES.length;
  const moyenne = (objet) => Object.fromEntries(Object.entries(objet).map(([cle, v]) => [cle, arrondi(v / n)]));
  return {
    mediane: arrondi(somme.mediane / n),
    attenteMedecin: arrondi(somme.attenteMedecin / n),
    attenteLegers: arrondi(somme.attenteLegers / n),
    delaiBiologie: arrondi(somme.delaiBiologie / n),
    partis: arrondi(somme.partis / n),
    etapes: moyenne(somme.etapes),
    utilisation: Object.fromEntries(Object.entries(somme.utilisation).map(([cle, v]) => [cle, Math.round((v / n) * 100) / 100])),
  };
}

/** Une journée type (le mercredi de la première semaine), échantillonnée tous les quarts d'heure pour l'animation. */
export function journeeType(variante, cartes, contexte = {}) {
  const { parametres, options } = construireParametres(variante, cartes, contexte);
  return simuler(parametres, { ...options, graine: GRAINES[0], echantillonner: true }).echantillons;
}

/** La carte qui donne le meilleur temps de passage parmi les candidates (bouton « Donner la solution »). */
export function meilleureCarte(variante, cartesActives, candidates, contexte = {}) {
  let meilleure = null;
  for (const id of candidates) {
    const mediane = mesurerSemaine(variante, [...cartesActives, id], contexte).mediane;
    if (!meilleure || mediane < meilleure.mediane) meilleure = { id, mediane };
  }
  return meilleure?.id ?? null;
}
