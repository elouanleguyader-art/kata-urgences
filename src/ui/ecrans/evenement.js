/**
 * Événement surprise, en plein écran sur les appareils des joueurs (bible, section 9).
 * Déclenché par l'animateur pendant l'acte 4, ou tiré au sort par le binôme au début des cycles 2 et 3
 * (section 23.4), il pèse sur la prochaine semaine simulée. Trois d'entre eux
 * demandent une décision au binôme ; la bonne rapporte des points de rigueur et le badge « Sang-froid ».
 */

import { EVENEMENTS_TEXTES, EVENEMENT_ECRAN, BAREME, BILAN } from '../../donnees/contenu.js';
import { EVENEMENTS_SIMULES } from '../../donnees/scenario.js';
import { esc, ico, replique } from '../composants.js';

/** Le badge « Sang-froid » vient de la première bonne décision de la partie : c'est elle qu'on fête. */
export const gagneLeBadge = (etat, ev) => Boolean(ev.juste) && (etat.evenements ?? []).find((x) => x.juste)?.numero === ev.numero;

export function vue(etat, ev) {
  const t = EVENEMENTS_TEXTES[ev.id];
  const e = EVENEMENT_ECRAN;
  const effet = EVENEMENTS_SIMULES.includes(ev.id) ? `<p class="sous">${esc(e.dureeUnCycle)}</p>` : '';
  let corps;
  if (t.options && ev.decision === null) {
    const boutons = Object.entries(t.options).map(([id, libelle]) => `<button type="button" class="btn" data-cmd="deciderEvenement" data-numero="${ev.numero}" data-decision="${id}">${esc(libelle)}</button>`).join('');
    corps = `<p class="question-evenement">${esc(t.question)}</p><div class="choix-evenement">${boutons}</div>`;
  } else {
    let retour = '';
    if (t.options) {
      const texte = ev.juste ? t.retourJuste : t.retourFaux;
      const points = ev.juste && BAREME.evenementJuste[ev.id] ? ` ${e.points(BAREME.evenementJuste[ev.id])}` : '';
      retour = t.personnage && ev.juste
        ? replique(t.personnage, `${texte}${points}`)
        : `<div class="message ${ev.juste ? 'message-ok' : 'message-alerte'}">${ico(ev.juste ? 'coche' : 'alerte')}<p>${esc(`${texte}${points}`)}</p></div>`;
      if (gagneLeBadge(etat, ev)) {
        const titre = BILAN.badges.liste.find((b) => b.id === 'sangFroid').titre;
        retour += `<p class="badge-gagne">${ico('medaille')}${esc(e.badgeObtenu(titre))}</p>`;
      }
    }
    corps = `${retour}<button type="button" class="btn" data-cmd="evenementVu" data-numero="${ev.numero}" data-autofocus>${esc(t.options ? e.continuer : e.compris)}${ico('fleche')}</button>`;
  }
  return `<div class="rideau evenement" role="alertdialog" aria-labelledby="titre-evenement">
    <p class="numero">${ico('alerte')}${esc(ev.auto ? e.surtitreAuto : e.surtitre)}</p>
    <h1 id="titre-evenement" tabindex="-1" data-titre>${esc(t.titre)}</h1>
    <p class="sous">${esc(t.texte)}</p>
    ${effet}
    ${corps}
  </div>`;
}
