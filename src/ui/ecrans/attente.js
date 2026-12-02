/**
 * Mode deux appareils : l'écran de l'appareil qui n'a pas la main.
 *
 * - Pendant que l'apprenant joue, le coach voit son écran en direct (bible, « Écran coach pendant l'acte 2 »),
 *   précédé de ce qu'il peut préparer ou demander : relances, grille de la condition cible, les 5 questions.
 * - Pendant que le coach cherche la faille, l'apprenant voit ses réponses et les signalements du coach en direct, puis
 *   les questions à lui répondre à voix haute. Il ne voit pas les repères du coach : ils dévoileraient l'évaluation.
 */

import { DEUX_APPAREILS, ACTE2, ACTE3, ACTE4 } from '../../donnees/contenu.js';
import { cycleCourant, analyserCible, relancesDuVerdict } from '../../etat/selecteurs.js';
import { esc, riche, ico, insecable } from '../composants.js';
import { reponsesApprenant, texteQuestion } from './acte4.js';
import { mascotteEnScene, astuce } from '../mascotte.js';

const A = DEUX_APPAREILS.attente;

/** Les relances utiles une fois le résultat connu (choisies dans la banque de l'acte 4). */
const RELANCES_RESULTAT = [4, 6, 0];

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
  // Pendant que le coach juge le défi ou la cible, Pinpon fait la sieste et glisse une astuce (section 23.9)
  if (etat.phase === 'defi-coach') {
    return `${bandeau('coach', A.tourCoach)}<p class="accroche">${esc(A.defiCoach)}</p>
      ${mascotteEnScene('sommeil', astuce(etat.defi.tentatives + 1))}`;
  }
  if (etat.phase === 'cible-coach') {
    return `${bandeau('coach', A.tourCoach)}
      <p class="accroche">${esc(A.cibleCoach)}</p>
      <div class="apercu"><small>${esc(A.cibleProposee)}</small><p>${esc(analyserCible(etat.cible.choix)?.phrase ?? '')}</p></div>
      ${mascotteEnScene('sommeil', astuce(etat.cible.tentatives + 3))}`;
  }
  // Coaching « Trouvez la faille » (section 23.6) : l'apprenant voit ses réponses, les signalements du coach en
  // direct, puis les questions auxquelles il devra répondre à voix haute
  const cycle = cycleCourant(etat);
  const v = cycle.coach.verdict;
  const marques = v ? v.marques : cycle.coach.marques;
  const items = reponsesApprenant(etat, cycle).map((reponse, i) => `<li class="reponse-coach lue ${marques.includes(i) ? 'marquee' : ''}">
    <span class="rc-tete"><span class="rc-num" aria-hidden="true">${i + 1}</span><span class="rc-question">${esc(texteQuestion(cycle, i))}</span></span>
    <span class="rc-reponse">${esc(insecable(reponse))}</span>
    ${marques.includes(i) ? `<span class="rc-marque">${ico('alerte')}${esc(ACTE4.coach.signalee)}</span>` : ''}</li>`).join('');
  let suite = '';
  if (v?.decision === 'renvoyer') {
    suite = `<section class="a-poser"><h2 class="etiquette">${esc(A.relances)}</h2>
      <ul class="relances-voix grand">${relancesDuVerdict(v).map((r) => `<li>${ico('bulle')}${esc(insecable(r))}</li>`).join('')}</ul></section>`;
  } else if (v) {
    suite = `<div class="message message-ok" role="status">${ico('ouvert')}<p>${esc(A.feuVert)}</p></div>`;
  }
  return `${bandeau('coach', A.tourCoach, v ? '' : A.coaching)}
    ${suite}
    <h2 class="etiquette">${esc(A.vosReponses)}</h2>
    <ol class="reponses-coach">${items}</ol>`;
}

/** L'écran de l'appareil qui attend son tour. */
export function vue(etat, ui, { ecran, monRole }) {
  return monRole === 'coach' ? coachRegarde(etat, ui, ecran) : apprenantAttend(etat);
}
