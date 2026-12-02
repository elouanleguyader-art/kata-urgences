/**
 * Acte 1 : le défi. Dialogue de la directrice, reformulation par blocs, validation par le coach.
 */

import { ACTE1, ACTES, INTERFACE, VERROUS } from '../../donnees/contenu.js';
import { esc, riche, ico, replique, tete, bouton } from '../composants.js';

const complet = (choix) => ACTE1.colonnes.every((col) => choix?.[col.id]);
const boutonValider = (choix) => bouton({
  type: 'submit', libelle: ACTE1.valider, raison: complet(choix) ? null : VERROUS.blocsIncomplets, attributs: 'data-focus="valider-defi"',
});

export const dialogue = {
  vue: (etat) => {
    const bulles = ACTE1.bulles.slice(0, etat.defi.bulle + 1).map((t) => replique(ACTE1.personnage, t)).join('');
    return `${tete(ACTES[1].titre, ACTES[1].sousTitre)}
      <div class="dialogue">${bulles}</div>
      <div class="pied"><button type="button" class="btn btn-role btn-plein" data-cmd="dialogueSuivant" data-focus="dialogue" data-autofocus>${esc(INTERFACE.suivant)}${ico('fleche')}</button></div>`;
  },
};

function colonnes(defi) {
  const choix = defi.dernier ?? {};
  return ACTE1.colonnes.map((col) => {
    const blocs = col.blocs.map((b) => {
      const faux = defi.erreurs.includes(col.id) && choix[col.id] === b.id;
      return `<label class="bloc ${faux ? 'faux' : ''}">
        <input type="radio" id="defi-${col.id}-${b.id}" name="${col.id}" value="${b.id}" ${choix[col.id] === b.id ? 'checked' : ''} ${defi.reussi ? 'disabled' : ''}>
        <span>${esc(b.texte)}</span></label>`;
    }).join('');
    return `<fieldset class="colonne-blocs"><legend>${esc(col.titre)}</legend><div class="blocs">${blocs}</div></fieldset>`;
  }).join('');
}

export const blocs = {
  vue: (etat) => {
    const d = etat.defi;
    let retour = '';
    if (d.reussi) retour = `<div class="message message-ok">${ico('coche')}<p>${riche(ACTE1.reussite)}</p></div>`;
    else if (d.tentatives > 0) retour = replique(ACTE1.echec.personnage, ACTE1.echec.texte);
    const action = d.reussi
      ? `<button type="button" class="btn btn-role btn-plein" data-cmd="defiVersCoach" data-autofocus>${ico('bulle')}${esc(ACTE1.versCoach)}</button>`
      : `<div class="action" data-action="valider-defi">${boutonValider(d.dernier)}</div>`;
    return `${tete(ACTES[1].titre, ACTES[1].sousTitre)}
      <p class="consigne">${riche(ACTE1.consigne)}</p>
      <form class="assemblage" data-form="defi" novalidate>
        ${colonnes(d)}
        ${retour}
        ${action}
      </form>
      <details class="tableau"><summary class="etiquette">${esc(ACTE1.relire)}</summary>
        <div class="dialogue">${ACTE1.bulles.map((t) => replique(ACTE1.personnage, t)).join('')}</div>
      </details>`;
  },
  apres: (racine) => {
    // Changer un bloc efface le signal d'erreur de sa colonne, et déverrouille le bouton quand tout est choisi
    const formulaire = racine.querySelector('[data-form="defi"]');
    const surChangement = (ev) => {
      ev.target.closest('fieldset')?.querySelectorAll('.bloc.faux').forEach((b) => b.classList.remove('faux'));
      const zone = racine.querySelector('[data-action="valider-defi"]');
      if (zone) zone.innerHTML = boutonValider(Object.fromEntries(new FormData(formulaire)));
    };
    formulaire?.addEventListener('change', surChangement);
    return () => formulaire?.removeEventListener('change', surChangement);
  },
};

export const coach = {
  vue: () => `${tete(ACTE1.coach.titre, ACTES[1].titre)}
    <div class="message message-info">${ico('bulle')}<p>${riche(ACTE1.coach.consigne)}</p></div>
    <div class="apercu"><small>${esc(INTERFACE.storyboardSections.defi)}</small><p>${esc(ACTE1.coach.defi)}</p></div>
    <div class="pied"><button type="button" class="btn btn-role btn-plein" data-cmd="defiReformule" data-autofocus>${ico('coche')}${esc(ACTE1.coach.bouton)}</button></div>`,
};
