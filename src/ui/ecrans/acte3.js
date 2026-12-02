/**
 * Acte 3 : la condition cible. Assemblage par blocs (avec des blocs pièges), puis grille du coach.
 */

import { ACTE3, ACTES, VERROUS } from '../../donnees/contenu.js';
import { analyserCible } from '../../etat/selecteurs.js';
import { esc, riche, ico, tete, bouton } from '../composants.js';

function boutonProposer(analyse) {
  const raison = !analyse?.complet ? VERROUS.blocsIncomplets : analyse.incoherent ? VERROUS.cibleIncoherente : null;
  return bouton({ type: 'submit', icone: 'bulle', libelle: ACTE3.proposer, raison });
}

function colonnes(choix) {
  return ACTE3.colonnes.map((col) => {
    const blocs = col.blocs.map((b) => `<label class="bloc">
      <input type="radio" id="cible-${col.id}-${b.id}" name="${col.id}" value="${b.id}" ${choix?.[col.id] === b.id ? 'checked' : ''}>
      <span>${esc(b.texte)}</span></label>`).join('');
    return `<fieldset class="colonne-blocs"><legend>${esc(col.titre)}</legend><div class="blocs">${blocs}</div></fieldset>`;
  }).join('');
}

export const cible = {
  vue: (etat) => {
    const { choix, renvoi } = etat.cible;
    const analyse = analyserCible(choix);
    const messageRenvoi = renvoi
      ? `<div class="message message-info" role="status">${ico('bulle')}<p><strong>${esc(ACTE3.renvoi)}</strong> ${riche(renvoi)}</p></div>`
      : '';
    return `${tete(ACTE3.titre, ACTES[3].sousTitre)}
      <p class="consigne">${riche(ACTE3.consigne)}</p>
      ${messageRenvoi}
      <form class="assemblage" data-form="cible" novalidate>
        ${colonnes(choix)}
        <div class="apercu" aria-live="polite"><small>${esc(ACTE3.apercu)}</small><p data-apercu>${esc(analyse?.complet ? analyse.phrase : ACTE3.incomplet)}</p></div>
        <p class="message message-erreur" data-incoherent ${analyse?.incoherent ? '' : 'hidden'}>${ico('alerte')}<span>${esc(ACTE3.incoherent)}</span></p>
        <div class="action" data-action="proposer">${boutonProposer(analyse)}</div>
      </form>`;
  },
  apres: (racine) => {
    const formulaire = racine.querySelector('[data-form="cible"]');
    const maj = () => {
      const choix = Object.fromEntries(new FormData(formulaire));
      const a = analyserCible(choix);
      racine.querySelector('[data-apercu]').textContent = a?.complet ? a.phrase : ACTE3.incomplet;
      racine.querySelector('[data-incoherent]').hidden = !a?.incoherent;
      racine.querySelector('[data-action="proposer"]').innerHTML = boutonProposer(a);
    };
    formulaire.addEventListener('change', maj);
    return () => formulaire.removeEventListener('change', maj);
  },
};

export const coach = {
  vue: (etat, ui) => {
    const analyse = analyserCible(etat.cible.choix);
    const criteres = ACTE3.coach.criteres.map((c) => `<label><input type="checkbox" name="critere" value="${c.id}" ${ui.criteres.has(c.id) ? 'checked' : ''}><span>${riche(c.texte)}</span></label>`).join('');
    return `${tete(ACTE3.coach.titre, ACTES[3].titre)}
      <p class="consigne">${esc(ACTE3.coach.consigne)}</p>
      <div class="apercu"><small>${esc(ACTE3.coach.proposee)}</small><p>${esc(analyse.phrase)}</p></div>
      <form class="grille" data-form="grille">${criteres}</form>
      <div class="actions">
        <button type="button" class="btn btn-contour" data-cmd="renvoyerCible">${ico('retour')}${esc(ACTE3.coach.renvoyer)}</button>
        <button type="button" class="btn btn-role" data-cmd="validerCible">${ico('coche')}${esc(ACTE3.coach.valider)}</button>
      </div>`;
  },
  apres: (racine, etat, { ui }) => {
    const grille = racine.querySelector('[data-form="grille"]');
    const maj = (e) => {
      if (e.target.checked) ui.criteres.add(e.target.value);
      else ui.criteres.delete(e.target.value);
    };
    grille.addEventListener('change', maj);
    return () => grille.removeEventListener('change', maj);
  },
};
