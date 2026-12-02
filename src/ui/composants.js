/**
 * Petits composants d'interface : ils renvoient du HTML sous forme de texte.
 * Les textes viennent tous de donnees/contenu.js.
 */

import { PERSONNAGES, ACTES, INTERFACE, ACTE4, OBSTACLES_TEXTES } from '../donnees/contenu.js';
import { analyserCible, situationApres } from '../etat/selecteurs.js';

const ENTITES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (texte) => String(texte ?? '').replace(/[&<>"']/g, (c) => ENTITES[c]);

/** Texte de la bible, avec **gras**. */
export const riche = (texte) => esc(texte).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

export const ico = (nom, classe = '') => `<svg class="ico ${classe}" aria-hidden="true" focusable="false"><use href="#i-${nom}"/></svg>`;

/**
 * Blason de l'équipe (section 23.5) : son emblème sur un rond de sa couleur. Décoratif : le nom de l'équipe est
 * toujours écrit à côté. Accepte l'équipe calculée par selecteurs.equipe(), ou { embleme, couleur } du classement.
 */
export function blason(eq, classe = '') {
  const signe = eq?.embleme?.signe ?? eq?.embleme ?? '';
  const fond = eq?.couleur?.valeur ?? eq?.couleur ?? '#1B2340';
  return `<span class="blason ${classe}" style="--equipe: ${esc(fond)}" aria-hidden="true">${esc(signe)}</span>`;
}

const INSECABLE = ' ';

/**
 * Espaces insécables là où une coupure de ligne gênerait : avant « ? ! : ; » et », après «, dans « 2 h 50 »,
 * « ≤ 2 h », « 45 min ». À appliquer avant esc().
 */
export const insecable = (texte) => String(texte)
  .replace(/ ([?!:;»])/g, `${INSECABLE}$1`)
  .replace(/« /g, `«${INSECABLE}`)
  .replace(/(\d) h (\d)/g, `$1${INSECABLE}h${INSECABLE}$2`)
  .replace(/([≤≥]) (\d)/g, `$1${INSECABLE}$2`)
  .replace(/(\d) (min|k€|%)/g, `$1${INSECABLE}$2`);

/** 205 → « 3 h 25 » (espaces insécables : la durée ne se coupe jamais en fin de ligne). */
export function hm(minutes) {
  const total = Math.round(minutes);
  return `${Math.floor(total / 60)}${INSECABLE}h${INSECABLE}${String(total % 60).padStart(2, '0')}`;
}

/** Durée lisible : « 45 min » ou « 1 h 40 ». */
export const duree = (minutes) => (Math.round(minutes) >= 60 ? hm(minutes) : `${Math.round(minutes)}${INSECABLE}min`);

/** Nombre signé avec un vrai signe moins : « +8 », « −5 ». */
export function signe(n) {
  const r = Math.round(n);
  if (r > 0) return `+${r}`;
  if (r < 0) return `−${Math.abs(r)}`;
  return '0';
}

export function mmss(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function avatar(id) {
  const p = PERSONNAGES[id];
  return `<span class="avatar avatar-${p.type}" aria-hidden="true">${esc(p.initiale)}</span>`;
}

/** Une réplique de personnage, avec sa bulle. */
export function replique(id, contenu, { brut = false } = {}) {
  const p = PERSONNAGES[id];
  const corps = brut ? contenu : `<p>${riche(contenu)}</p>`;
  return `<figure class="replique">${avatar(id)}<div class="bulle"><figcaption>${esc(p.nom)}</figcaption>${corps}</div></figure>`;
}

/**
 * Un bouton d'action qui reste visible même quand l'action est impossible (cahier des charges, section 23.3) :
 * - raison : l'action est verrouillée. Le bouton garde sa place, avec un cadenas, et la raison est écrite dessous.
 *   S'il est touché quand même, il tremble et la raison est annoncée (app.js, refuser) ;
 * - attente : { cle, ms } → écran à lire. Le bouton se remplit pendant ms avant de s'activer (app.js, armerAttentes).
 * Le bouton reste un vrai bouton (aria-disabled plutôt que disabled) : il reçoit le focus et le clic.
 */
export function bouton({
  libelle, cmd = null, type = 'button', classe = 'btn btn-role btn-plein', icone = null, fin = null, raison = null,
  attente = null, attributs = '',
}) {
  const verrou = Boolean(raison);
  const id = `raison-${cmd ?? type}`;
  const etat = verrou
    ? `aria-disabled="true" data-raison="${esc(raison)}" aria-describedby="${id}"`
    : attente ? `aria-disabled="true" data-attente="${attente.ms}" data-attente-cle="${esc(attente.cle)}"` : '';
  const debut = verrou ? ico('cadenas') : icone ? ico(icone) : '';
  return `<button type="${type}" class="${classe}" ${cmd ? `data-cmd="${cmd}"` : ''} ${etat} ${attributs}>${debut}<span>${esc(libelle)}</span>${fin ? ico(fin) : ''}</button>${verrou ? `<p class="raison-verrou" id="${id}">${esc(raison)}</p>` : ''}`;
}

/** En-tête d'écran : le titre reçoit le focus quand l'écran change. */
export function tete(titre, sousTitre = '') {
  return `<div class="tete-ecran"><h1 class="titre-ecran" tabindex="-1" data-titre>${esc(titre)}</h1>${sousTitre ? `<p class="sous-titre">${esc(sousTitre)}</p>` : ''}</div>`;
}

/** Légende des formes de patients (gravité). */
export function legendePlan({ parcours = false } = {}) {
  const forme = (g) => `<svg viewBox="-6 -6 12 12" aria-hidden="true"><use href="#p-${g}" x="-6" y="-6" width="12" height="12"/></svg>`;
  return `<div class="legende-plan">${['urgent', 'standard', 'leger'].map((g) => `<span>${forme(g)}${esc(INTERFACE.gravites[g])}</span>`).join('')}${parcours ? `<span><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1 6h10" stroke="#2D6FD6" stroke-width="3.5" stroke-linecap="round"/></svg>${esc(INTERFACE.parcours)}</span>` : ''}</div>`;
}

export function etiquetteRole(role) {
  return `<span class="etiquette-role role-${role}">${ico(role === 'coach' ? 'bulle' : 'loupe')}${esc(INTERFACE.role[role])}</span>`;
}

/** Rail de progression des actes (ligne au sol). */
export function rail(acte) {
  const etapes = [1, 2, 3, 4, 5];
  const items = etapes.map((n) => {
    const classe = n < acte ? 'fait' : n === acte ? 'ici' : '';
    return `<li class="${classe}">${esc(ACTES[n].court)}</li>`;
  });
  return `<ol class="rail" style="--n: ${Math.max(0, acte - 1)}" aria-label="${esc(INTERFACE.progression(acte, ACTES[acte].titre))}">${items.join('')}</ol>`;
}

/** Un post-it d'obstacle. */
export function postit(id, { etiquette = '', classe = '', bouton = false, attributs = '' } = {}) {
  const balise = bouton ? 'button' : 'div';
  const type = bouton ? ' type="button"' : '';
  const tete = etiquette ? `<small>${etiquette}</small>` : '';
  return `<${balise}${type} class="postit ${classe}" ${attributs}>${tete}${esc(OBSTACLES_TEXTES[id].postit)}</${balise}>`;
}

/** Les points de la courbe du temps de passage : départ, cycles, crise des lits. */
function pointsCourbe(etat) {
  const points = [{ x: 0, v: etat.depart.mediane }];
  for (const c of etat.cycles) {
    if (c.numero === 4 && etat.crise) points.push({ x: 3.5, v: etat.crise.apres.mediane, crise: true });
    if (!c.semaine) continue;
    points.push({ x: c.numero, v: c.semaine.resultat.mediane });
    if (c.retour) points.push({ x: c.numero, v: situationApres(c).mediane, retour: true });
  }
  return points;
}

/**
 * Courbe de l'indicateur au fil des cycles, avec la ligne du défi, celle de la cible
 * (si elle porte sur le temps de passage) et la prédiction en pointillés.
 */
export function courbe(etat, { prediction = null, idPrediction = false } = {}) {
  const points = pointsCourbe(etat);
  const cible = etat.cible.validee ? analyserCible(etat.cible.choix) : null;
  const valeurCible = cible && cible.ind.id === 'passage' && !cible.val.irrealiste ? cible.val.minutes : null;
  const valeurs = [...points.map((p) => p.v), 120, valeurCible ?? 120, prediction ?? 120];
  const vMin = Math.min(...valeurs) - 12;
  const vMax = Math.max(...valeurs) + 14;
  const X = (x) => 34 + x * 68;
  const Y = (v) => 14 + ((vMax - v) / (vMax - vMin)) * 62;
  const f = (n) => n.toFixed(1);

  let traces = '';
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    const pointille = b.retour || b.crise ? ' stroke-dasharray="3 3"' : '';
    const couleur = b.crise ? '#C8331F' : '#0E7C7B';
    traces += `<path d="M${f(X(a.x))} ${f(Y(a.v))} ${f(X(b.x))} ${f(Y(b.v))}" stroke="${couleur}" stroke-width="3" stroke-linecap="round"${pointille}/>`;
  }
  const marques = points.map((p) => {
    const couleur = p.crise ? '#C8331F' : '#0E7C7B';
    return `<circle cx="${f(X(p.x))}" cy="${f(Y(p.v))}" r="${p.retour ? 3.5 : 5}" fill="${p.retour ? '#fff' : couleur}" stroke="${couleur}" stroke-width="2"/>`;
  }).join('');
  const etiquettes = points.filter((p) => !p.retour).map((p) => `<text x="${f(X(p.x))}" y="${f(Y(p.v) - 9)}">${hm(p.v)}</text>`).join('');

  const dernier = points[points.length - 1];
  const prochainX = Math.min(4, Math.floor(dernier.x) + 1);
  let pred = '';
  if (prediction !== null) {
    pred = `<g ${idPrediction ? 'data-prediction' : ''}>
      <path data-segment d="M${f(X(dernier.x))} ${f(Y(dernier.v))} ${f(X(prochainX))} ${f(Y(prediction))}" stroke="#0E7C7B" stroke-width="2.5" stroke-dasharray="4 4" stroke-linecap="round"/>
      <circle data-point cx="${f(X(prochainX))}" cy="${f(Y(prediction))}" r="5.5" fill="#fff" stroke="#0E7C7B" stroke-width="2.5" stroke-dasharray="3 2"/>
      <text data-texte x="${f(X(prochainX))}" y="${f(Y(prediction) - 9)}" fill="#0A5F5E">${hm(prediction)} ?</text>
    </g>`;
  }
  const ligne = (v, couleur, texte, ancre = 'end') => `<path d="M14 ${f(Y(v))}H316" stroke="${couleur}" stroke-width="1.6" stroke-dasharray="5 4"/>
    <text x="${ancre === 'end' ? 316 : 14}" y="${f(Y(v) + 12)}" font-size="11.5" font-weight="700" fill="${couleur}" text-anchor="${ancre}">${esc(texte)}</text>`;
  const axe = [0, 1, 2, 3, 4].map((x) => `<text x="${X(x)}" y="94">${esc(x === 0 ? ACTE4.courbe.depart : ACTE4.courbe.cycle(x))}</text>`).join('');
  const description = points.filter((p) => !p.retour).map((p) => `${p.x === 0 ? ACTE4.courbe.depart : p.crise ? ACTE4.courbe.crise : ACTE4.courbe.cycle(p.x)} : ${hm(p.v)}`).join(', ');
  const echelle = { vMin, vMax };

  return `<div class="courbe" data-echelle='${JSON.stringify(echelle)}' data-dernier='${JSON.stringify({ x: dernier.x, v: dernier.v, prochain: prochainX })}'>
    <div class="courbe-tete"><strong>${esc(ACTE4.courbe.titre)}</strong><span>${esc(ACTE4.courbe.unite)}</span></div>
    <svg viewBox="0 0 330 98" role="img" aria-label="${esc(description)}${valeurCible ? `. ${esc(ACTE4.courbe.cible(hm(valeurCible)))}` : ''}">
      ${ligne(120, '#4A5470', ACTE4.courbe.defi, 'start')}
      ${valeurCible ? ligne(valeurCible, '#166A41', ACTE4.courbe.cible(hm(valeurCible))) : ''}
      ${traces}${marques}
      <g font-size="12" font-weight="600" fill="#4A5470" text-anchor="middle">${etiquettes}</g>
      <g font-size="12" font-weight="600" text-anchor="middle">${pred}</g>
      <g font-size="11.5" fill="#4A5470" text-anchor="middle">${axe}</g>
    </svg>
  </div>`;
}

/** Met à jour la prédiction sur une courbe déjà affichée (curseur). */
export function majPredictionCourbe(racine, minutes) {
  const boite = racine.querySelector('.courbe[data-echelle]');
  const groupe = boite?.querySelector('[data-prediction]');
  if (!groupe) return;
  const { vMin, vMax } = JSON.parse(boite.dataset.echelle);
  const dernier = JSON.parse(boite.dataset.dernier);
  const X = (x) => 34 + x * 68;
  const Y = (v) => 14 + ((vMax - Math.max(vMin, Math.min(vMax, v))) / (vMax - vMin)) * 62;
  const y = Y(minutes).toFixed(1);
  groupe.querySelector('[data-segment]').setAttribute('d', `M${X(dernier.x).toFixed(1)} ${Y(dernier.v).toFixed(1)} ${X(dernier.prochain).toFixed(1)} ${y}`);
  groupe.querySelector('[data-point]').setAttribute('cy', y);
  const texte = groupe.querySelector('[data-texte]');
  texte.setAttribute('y', (Number(y) - 9).toFixed(1));
  texte.textContent = `${hm(minutes)} ?`;
}

/** Barres « prédit contre réel ». */
export function barresPrediction(predit, reel) {
  const max = Math.max(predit, reel) * 1.08;
  const largeur = (v) => `${((v / max) * 100).toFixed(1)}%`;
  return `<div class="barres" role="img" aria-label="${esc(`${ACTE4.resultat.predit} ${hm(predit)}, ${ACTE4.resultat.reel} ${hm(reel)}`)}">
    <div class="barre-ligne predit"><span>${esc(ACTE4.resultat.predit)}</span><span class="piste"><i style="width:${largeur(predit)}"></i></span><strong>${hm(predit)}</strong></div>
    <div class="barre-ligne reel"><span>${esc(ACTE4.resultat.reel)}</span><span class="piste"><i style="width:${largeur(reel)}"></i></span><strong>${hm(reel)}</strong></div>
  </div>`;
}
