/**
 * Mode deux appareils : l'écran de l'appareil qui n'a pas la main.
 *
 * - Pendant que l'apprenant joue, le coach voit son écran en direct (bible, « Écran coach pendant l'acte 2 »),
 *   précédé de ce qu'il peut préparer ou demander : relances, grille de la condition cible, les 5 questions.
 * - Pendant que le coach questionne, l'apprenant voit la question posée et ce que dit son storyboard pour y
 *   répondre. Il ne voit pas l'écran du coach : les repères pour juger dévoileraient l'évaluation.
 */

import { DEUX_APPAREILS, ACTE2, ACTE3, ACTE4 } from '../../donnees/contenu.js';
import { cycleCourant, analyserCible } from '../../etat/selecteurs.js';
import { esc, riche, ico } from '../composants.js';
import { reponsesApprenant } from './acte4.js';

const A = DEUX_APPAREILS.attente;

/** Les relances utiles une fois le résultat connu (choisies dans la banque de l'acte 4). */
const RELANCES_RESULTAT = [4, 6, 0];

const texteQuestion = (cycle, i) => (i === 1 && cycle.numero > 1 ? ACTE4.questions[i].texteApresCycle1 : ACTE4.questions[i].texte);

/** Espace insécable avant « ? » et « : » : la ponctuation ne part jamais seule à la ligne. */
const insecable = (texte) => String(texte).replace(/ ([?!:;»])/g, ' $1');

function bandeau(role, titre, texte = '') {
  return `<div class="bandeau-tour role-${role}">
    <span class="pictogramme-petit">${ico(role === 'coach' ? 'bulle' : 'loupe')}</span>
    <div><h1 class="titre-ecran" tabindex="-1" data-titre>${esc(titre)}</h1>${texte ? `<p aria-live="polite">${esc(insecable(texte))}</p>` : ''}</div>
  </div>`;
}

function liste(titre, items, { ordonnee = false } = {}) {
  const balise = ordonnee ? 'ol' : 'ul';
  return `<p><strong>${esc(titre)}</strong></p><${balise}>${items.map((t) => `<li>${riche(t)}</li>`).join('')}</${balise}>`;
}

// ---------------------------------------------------------------------------
// Le coach regarde l'apprenant
// ---------------------------------------------------------------------------

function conseilCoach(etat) {
  switch (etat.phase) {
    case 'defi-dialogue':
    case 'defi-blocs':
      return `<p>${esc(A.defi)}</p>`;
    case 'terrain':
    case 'terrain-bilan':
      return liste(A.relances, ACTE2.relancesCoach);
    case 'cible':
      return liste(A.cible, ACTE3.coach.criteres.map((c) => c.texte));
    case 'parking':
    case 'preparation': {
      const cycle = cycleCourant(etat);
      return liste(A.questions, ACTE4.questions.map((_, i) => texteQuestion(cycle, i)), { ordonnee: true });
    }
    default: // semaine simulée, résultat, conclusion
      return liste(A.resultat, RELANCES_RESULTAT.map((i) => ACTE4.relances[i]));
  }
}

function coachRegarde(etat, ui, ecran) {
  // L'écran de l'apprenant est dessiné tel quel, mais inerte : rien n'y est cliquable ni lu deux fois
  return `${bandeau('apprenant', A.tourApprenant, A.suivezEcran)}
    <section class="conseil-coach role-coach">${conseilCoach(etat)}</section>
    <section class="miroir role-apprenant" aria-label="${esc(A.miroir)}">
      <p class="miroir-titre">${ico('oeil')}${esc(A.miroir)}</p>
      <div class="miroir-corps" inert>${ecran.vue(etat, ui)}</div>
    </section>`;
}

// ---------------------------------------------------------------------------
// L'apprenant attend son coach
// ---------------------------------------------------------------------------

function apprenantAttend(etat) {
  if (etat.phase === 'defi-coach') {
    return `${bandeau('coach', A.tourCoach)}<p class="accroche">${esc(A.defiCoach)}</p>`;
  }
  if (etat.phase === 'cible-coach') {
    return `${bandeau('coach', A.tourCoach)}
      <p class="accroche">${esc(A.cibleCoach)}</p>
      <div class="apercu"><small>${esc(A.cibleProposee)}</small><p>${esc(analyserCible(etat.cible.choix)?.phrase ?? '')}</p></div>`;
  }
  // Les 5 questions du coaching : celle qui est posée, et la réponse que porte le storyboard
  const cycle = cycleCourant(etat);
  const q = cycle.coach.question;
  const reponses = reponsesApprenant(etat, cycle);
  const items = ACTE4.questions.map((_, i) => {
    const texte = texteQuestion(cycle, i);
    if (i < q) return `<li class="ok"><span>${esc(texte)}</span></li>`;
    if (i > q) return `<li><span>${esc(texte)}</span></li>`;
    return `<li class="ici" aria-current="step"><div><p class="q-texte">${esc(texte)}</p>
      <div class="direct"><small>${esc(A.aide)}</small>${esc(reponses[i])}</div></div></li>`;
  }).join('');
  return `${bandeau('coach', A.tourCoach, `${ACTE4.coach.question(q + 1)} : ${texteQuestion(cycle, q)}`)}
    <p class="consigne">${esc(A.coaching)}</p>
    <ol class="questions">${items}</ol>`;
}

/** L'écran de l'appareil qui attend son tour. */
export function vue(etat, ui, { ecran, monRole }) {
  return monRole === 'coach' ? coachRegarde(etat, ui, ecran) : apprenantAttend(etat);
}
