/**
 * Le storyboard automatique : défi, condition cible, situation actuelle, obstacles et expériences.
 * Il se remplit tout seul au fil de la partie, comme un tableau Kata avec ses post-its.
 */

import { INTERFACE, ACTE2, ACTE4, ORDRE_POSTES, IDEES, PERSONNAGES, CARTES_TEXTES, REORGANISER, ETAPES } from '../donnees/contenu.js';
import { poste, parking, analyserCible, goulots, attentesPrincipales, ID_REORGANISER } from '../etat/selecteurs.js';
import { esc, hm, duree, postit, ico } from './composants.js';

export function mesuresCollectees(etat) {
  return ORDRE_POSTES.filter((id) => etat.terrain.faits[id]?.observer).map((id) => poste(etat.variante, id).observer.resume);
}

export function ideesTerrain(etat) {
  return etat.terrain.idees.map((id) => `<span class="pastille-tag idee">${esc(IDEES[id].titre)} (${esc(PERSONNAGES[IDEES[id].personnage].nom)})</span>`).join('');
}

/** Barres des attentes les plus longues. */
export function attentes(situation, nombre = 4) {
  const liste = attentesPrincipales(situation, nombre);
  const max = Math.max(...liste.map((a) => a.valeur), 1);
  return `<ul class="attentes">${liste.map((a) => `<li><span>${esc(ETAPES[a.cle])}</span><strong>${duree(a.valeur)}</strong><span class="piste"><i style="width:${((a.valeur / max) * 100).toFixed(0)}%"></i></span></li>`).join('')}</ul>`;
}

function etiquettePostit(o) {
  if (o.nouveau) return `${ico('alerte')}${esc(ACTE4.parking.nouveau)}`;
  if (o.traiteAuCycle) return `${ico('coche')}${esc(ACTE4.parking.traite(o.traiteAuCycle))}`;
  return esc(ACTE4.parking.aConfirmer);
}

export function postitsObstacles(etat, { boutons = false, choisi = null } = {}) {
  return parking(etat).map((o) => {
    const classes = [o.traiteAuCycle ? '' : 'gris', o.nouveau ? 'nouveau' : '', choisi === o.id ? 'choisi' : ''].join(' ');
    const attributs = boutons ? `data-cmd="choisirObstacle" data-obstacle="${o.id}" aria-pressed="${choisi === o.id}" data-focus="obstacle-${o.id}"` : '';
    return postit(o.id, { bouton: boutons, classe: classes, etiquette: etiquettePostit(o), attributs });
  }).join('');
}

function titreCarte(id) {
  return id === ID_REORGANISER ? REORGANISER.titre : CARTES_TEXTES[id].titre;
}

/**
 * Colonne « Appris » : la décision prise, puis le goulot révélé par la mesure (section 23.7). C'est le vrai goulot
 * qui s'inscrit, même si l'équipe s'est trompée : le jeu l'a corrigée sur l'écran de conclusion.
 */
function appris(c) {
  if (!c.conclusion?.decision) return '';
  const goulot = ACTE4.conclusion.goulot.note(ETAPES[goulots(c.semaine.resultat)[0]]);
  return `${ACTE4.conclusion.decision.retenu[c.conclusion.decision]} ${goulot}`;
}

function tableExperiences(etat) {
  const lignes = etat.cycles.filter((c) => c.semaine).map((c) => {
    const lecon = appris(c);
    return `<tr><td class="chiffre">${c.numero}</td><td>${esc(c.obstacle)}</td><td>${esc(titreCarte(c.carte))}${c.retour ? ` (${esc(ACTE4.reponses.retourArriere.toLowerCase())})` : ''}</td>
      <td class="chiffre">${hm(c.prediction)}</td><td class="chiffre">${hm(c.semaine.resultat.mediane)}</td><td>${esc(lecon)}</td></tr>`;
  });
  if (!lignes.length) return `<p class="texte-court">${esc(INTERFACE.storyboardSections.aucuneExperience)}</p>`;
  const tetes = INTERFACE.storyboardSections.colonnes.map((c) => `<th scope="col">${esc(c)}</th>`).join('');
  return `<div class="defile-x"><table class="table-sb"><thead><tr>${tetes}</tr></thead><tbody>${lignes.join('')}</tbody></table></div>`;
}

/** Le storyboard complet (fenêtre « Storyboard » et écran de fin). */
export function storyboard(etat) {
  const s = INTERFACE.storyboardSections;
  const cible = etat.cible.validee ? analyserCible(etat.cible.choix)?.phrase : null;
  const mesures = mesuresCollectees(etat);
  const situation = etat.situation
    ? `<p>${esc(ACTE4.courbe.titre)} : <strong>${hm(etat.situation.mediane)}</strong></p>${attentes(etat.situation, 3)}`
    : '';
  const obstacles = Object.keys(etat.obstacles).length ? `<div class="postits-ligne">${postitsObstacles(etat)}</div>` : `<p class="texte-court">${esc(ACTE2.bilan.aucunObstacle)}</p>`;
  return `<section class="tableau"><h2>${esc(s.defi)}</h2><p>${esc(s.defiTexte)}</p></section>
    <section class="tableau"><h2>${esc(s.cible)}</h2><p>${esc(cible ?? s.cibleVide)}</p></section>
    <section class="tableau"><h2>${esc(s.situation)}</h2>${situation}
      ${mesures.length ? `<p class="texte-court">${esc(s.mesuresTerrain)}</p><ul class="liste-mesures">${mesures.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>` : ''}
      ${etat.terrain.idees.length ? `<div class="gains">${ideesTerrain(etat)}</div>` : ''}</section>
    <section class="tableau"><h2>${esc(s.obstacles)}</h2>${obstacles}</section>
    <section class="tableau"><h2>${esc(s.experiences)}</h2>${tableExperiences(etat)}</section>`;
}
