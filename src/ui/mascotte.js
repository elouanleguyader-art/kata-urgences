/**
 * Pinpon, la petite ambulance mascotte du jeu (cahier des charges, section 23.9). Dessin original, en SVG.
 *
 * Humeurs : neutre, joie, fete, inquiet, surprise, refus, sommeil. Le corps garde la même forme. Ce qui change, ce
 * sont les yeux, la bouche, les sourcils et quelques signes (goutte, « z », étoiles), plus une petite animation CSS
 * (jeu.css, « Mascotte »). Aucune animation si le système demande de réduire les animations.
 *
 * Deux usages :
 * - mascotteEnScene(humeur, texte) : la mascotte dans l'écran, avec une bulle (attente, résultat, fin, défis) ;
 * - reagir(humeur) : une réaction brève dans le coin de l'écran (action refusée, défi réussi…), sans bloquer les gestes.
 */

import { MASCOTTE } from '../donnees/contenu.js';
import { esc, riche, insecable } from './composants.js';

const ENCRE = '#1B2340';

function yeux(humeur) {
  switch (humeur) {
    case 'joie':
    case 'fete':
      return `<path d="M27 47q5-7 10 0M47 47q5-7 10 0" fill="none" stroke="${ENCRE}" stroke-width="3.2" stroke-linecap="round"/>`;
    case 'sommeil':
      return `<path d="M27 46q5 4 10 0M47 46q5 4 10 0" fill="none" stroke="${ENCRE}" stroke-width="3" stroke-linecap="round"/>`;
    case 'surprise':
      return `<ellipse cx="32" cy="45" rx="5" ry="6.4" fill="${ENCRE}"/><ellipse cx="52" cy="45" rx="5" ry="6.4" fill="${ENCRE}"/>
        <circle cx="33.6" cy="42.6" r="1.8" fill="#fff"/><circle cx="53.6" cy="42.6" r="1.8" fill="#fff"/>`;
    default:
      return `<ellipse cx="32" cy="46" rx="4.2" ry="5.2" fill="${ENCRE}"/><ellipse cx="52" cy="46" rx="4.2" ry="5.2" fill="${ENCRE}"/>
        <circle cx="33.4" cy="44" r="1.5" fill="#fff"/><circle cx="53.4" cy="44" r="1.5" fill="#fff"/>`;
  }
}

function bouche(humeur) {
  switch (humeur) {
    case 'joie':
    case 'fete':
      return `<path d="M35 55q7 9 14 0Z" fill="#8E2414" stroke="${ENCRE}" stroke-width="2.4" stroke-linejoin="round"/>`;
    case 'inquiet':
      return `<path d="M35 58q3.5-3 7 0t7 0" fill="none" stroke="${ENCRE}" stroke-width="2.6" stroke-linecap="round"/>`;
    case 'surprise':
      return `<ellipse cx="42" cy="58" rx="3.6" ry="4.2" fill="#8E2414" stroke="${ENCRE}" stroke-width="2.2"/>`;
    case 'refus':
      return `<path d="M36 57h12" stroke="${ENCRE}" stroke-width="2.6" stroke-linecap="round"/>`;
    case 'sommeil':
      return `<path d="M39 57q3 2 6 0" fill="none" stroke="${ENCRE}" stroke-width="2.4" stroke-linecap="round"/>`;
    default:
      return `<path d="M35 55q7 6 14 0" fill="none" stroke="${ENCRE}" stroke-width="2.8" stroke-linecap="round"/>`;
  }
}

function extras(humeur) {
  switch (humeur) {
    case 'inquiet':
      return `<path d="M26 40l9-3M58 40l-9-3" stroke="${ENCRE}" stroke-width="2.6" stroke-linecap="round"/>
        <path class="m-goutte" d="M66 30q4 6 0 9q-4-3 0-9Z" fill="#7FB6F0" stroke="${ENCRE}" stroke-width="1.6"/>`;
    case 'refus':
      return `<path d="M26 37.5l9 1.5M58 37.5l-9 1.5" stroke="${ENCRE}" stroke-width="2.6" stroke-linecap="round"/>`;
    case 'sommeil':
      return `<text class="m-z" x="66" y="28" font-size="13" font-weight="700" fill="${ENCRE}">z</text>
        <text class="m-z m-z2" x="76" y="18" font-size="10" font-weight="700" fill="${ENCRE}">z</text>`;
    case 'fete':
      return `<path class="m-etoile" d="M14 18l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1Z" fill="#FFD447" stroke="${ENCRE}" stroke-width="1.4"/>
        <path class="m-etoile m-etoile2" d="M104 14l1.6 3.2 3.4.6-2.4 2.4.6 3.4-3.2-1.6-3.2 1.6.6-3.4-2.4-2.4 3.4-.6Z" fill="#FFD447" stroke="${ENCRE}" stroke-width="1.4"/>`;
    default:
      return '';
  }
}

/** Le dessin de la mascotte, dans une humeur donnée. Décoratif : le sens est porté par le texte qui l'accompagne. */
export function mascotteSVG(humeur = 'neutre', { taille = 72 } = {}) {
  return `<svg class="mascotte humeur-${humeur}" viewBox="0 0 120 92" width="${taille}" height="${Math.round(taille * 0.77)}" aria-hidden="true" focusable="false">
    <ellipse class="m-ombre" cx="60" cy="86" rx="46" ry="4" fill="${ENCRE}" opacity=".14"/>
    <g class="m-corps">
      <rect class="m-gyro" x="33" y="13" width="18" height="11" rx="5" fill="#2D6FD6" stroke="${ENCRE}" stroke-width="2.6"/>
      <path d="M70 34h18q7 0 11 8l8 13q2 3 2 6v9q0 4-4 4H70Z" fill="#fff" stroke="${ENCRE}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M76 39h11q4 0 6 4l5 8H76Z" fill="#CFE3F7" stroke="${ENCRE}" stroke-width="2.4" stroke-linejoin="round"/>
      <rect x="8" y="23" width="68" height="51" rx="14" fill="#fff" stroke="${ENCRE}" stroke-width="3"/>
      <rect x="9.5" y="62" width="65" height="5" fill="#C8331F"/>
      <rect x="71" y="62" width="36" height="5" fill="#C8331F"/>
      <path d="M86 52h4v-4h4v4h4v4h-4v4h-4v-4h-4Z" fill="#C8331F" transform="translate(0 -1)"/>
      <circle cx="21" cy="54" r="4" fill="#F6B5B0" opacity=".85"/><circle cx="63" cy="54" r="4" fill="#F6B5B0" opacity=".85"/>
      ${yeux(humeur)}
      ${bouche(humeur)}
      ${extras(humeur)}
      <circle cx="30" cy="76" r="9" fill="${ENCRE}"/><circle cx="30" cy="76" r="3.4" fill="#fff"/>
      <circle cx="92" cy="76" r="9" fill="${ENCRE}"/><circle cx="92" cy="76" r="3.4" fill="#fff"/>
    </g>
  </svg>`;
}

/** Une réplique tirée au hasard dans la liste de l'humeur (même tirage pour une même graine). */
export function repliqueMascotte(humeur, graine = Math.random()) {
  const liste = MASCOTTE.repliques[humeur] ?? MASCOTTE.repliques.neutre;
  return liste[Math.floor(graine * liste.length) % liste.length];
}

/** Une astuce pour une attente : la même pour un même moment, pour qu'elle ne change pas à chaque dessin. */
export const astuce = (rang) => MASCOTTE.astuces[Math.abs(rang) % MASCOTTE.astuces.length];

/** La mascotte dans l'écran, avec sa bulle. */
export function mascotteEnScene(humeur, texte, { taille = 72, classe = '' } = {}) {
  return `<div class="scene-mascotte ${classe}">
    ${mascotteSVG(humeur, { taille })}
    <p class="bulle-mascotte"><strong>${esc(MASCOTTE.nom)}</strong><span>${riche(insecable(texte))}</span></p>
  </div>`;
}

let minuterie = null;

/** Réaction brève dans le coin de l'écran. Décorative : les messages importants sont annoncés ailleurs. */
export const mascotte = {
  reagir(humeur, { texte = repliqueMascotte(humeur), reduit = false, duree = 2600 } = {}) {
    const zone = document.getElementById('mascotte-zone');
    if (!zone) return;
    zone.innerHTML = `<div class="mascotte-coin ${reduit ? 'sans-mouvement' : ''}">${mascotteSVG(humeur, { taille: 64 })}<p class="bulle-mascotte"><span>${riche(insecable(texte))}</span></p></div>`;
    clearTimeout(minuterie);
    minuterie = setTimeout(() => { zone.innerHTML = ''; }, duree);
  },
};
