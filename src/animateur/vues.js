/**
 * Les vues de l'écran animateur : du HTML sous forme de texte, comme sur les écrans des joueurs.
 * Mise en page de la maquette validée (maquette/index.html, « L'écran projeté »), en 1280 × 720.
 */

import {
  ACTES, ANIMATEUR, CONNEXION, EVENEMENTS_TEXTES, OBSTACLES_TEXTES, QUESTIONS_DEBAT, AVERTISSEMENT_LIEU,
} from '../donnees/contenu.js';
import { evenementAffiche, binomeComplet, cycleCourant, equipe } from '../etat/selecteurs.js';
import {
  ACTE_BILAN, ACTE_EVENEMENTS, defiCollectif, classement, chiffresDeLaSalle, retardSurLaSalle, evenementsAutoActifs,
  nomPourLaSalle,
} from '../etat/salle.js';
import { esc, ico, hm, duree, mmss, blason } from '../ui/composants.js';

const A = ANIMATEUR;
/** Au-delà de 2 minutes sans aucun geste, un binôme est signalé « bloqué » (maquette). AJOUT */
export const DELAI_BLOQUE = 2 * 60000;

const ICONES_EVENEMENTS = {
  grippe: 'virus', panne: 'ecran', absente: 'absent', accident: 'ambulance', ars: 'badge-ars', journaliste: 'camera',
};

const titreActe = (n) => (n === ACTE_BILAN ? ACTES.bilan.titre : ACTES[n]?.titre ?? '');
export const titreEvenement = (id) => EVENEMENTS_TEXTES[id]?.titre ?? id;
const dureeActe = (n) => (n === ACTE_BILAN ? ACTES.bilan.duree : ACTES[n]?.duree ?? 0);

/** Temps restant de l'acte lancé (négatif une fois dépassé). */
export function resteActe(salle, maintenant) {
  const debut = salle.lancements[salle.acte];
  if (debut === undefined) return null;
  return dureeActe(salle.acte) * 60000 - (maintenant - debut);
}

export const texteReste = (reste) => (reste === null ? '' : reste >= 0 ? mmss(reste) : `+${mmss(-reste)}`);

// ---------------------------------------------------------------------------
// En-tête : lieu, acte, rail des 7 étapes, chrono
// ---------------------------------------------------------------------------

function entete(salle, maintenant) {
  const reste = resteActe(salle, maintenant);
  const items = A.rail.map((t, i) => `<li class="${i < salle.acte ? 'fait' : i === salle.acte ? 'ici' : ''}">${esc(t)}</li>`).join('');
  return `<header class="proj-haut">
    <div class="proj-titre"><span class="signe-h" aria-hidden="true">H</span>
      <div><p>${esc(A.lieu)}</p><h1 tabindex="-1" data-titre>${esc(A.titreActe(salle.acte, titreActe(salle.acte).toLowerCase()))}</h1></div></div>
    <ol class="rail" style="--n: ${salle.acte}" aria-label="${esc(A.titreActe(salle.acte, titreActe(salle.acte)))}">${items}</ol>
    <div class="chrono-grand ${reste !== null && reste < 0 ? 'depasse' : ''}"><span>${esc(A.tempsRestant)}</span><strong data-chrono>${texteReste(reste)}</strong></div>
  </header>`;
}

// ---------------------------------------------------------------------------
// Pilotage : lancer l'acte suivant, son, fermer la session
// ---------------------------------------------------------------------------

function pilotage(salle, nombre, { son }) {
  const suivant = salle.acte + 1;
  const lancer = suivant <= ACTE_BILAN
    ? `<button type="button" class="btn-lancer" data-cmd="lancer" data-focus="lancer">${ico('play')}${esc(A.lancer(suivant, titreActe(suivant)))}</button>`
    : '';
  const bilan = salle.acte === ACTE_BILAN
    ? `<button type="button" class="btn-lancer" data-cmd="basculerDebat" data-focus="debat">${ico('bulle')}${esc(A.bilan.debat)}</button>`
    : '';
  return `<section class="panneau pilotage" aria-label="Pilotage">
    <p class="pilotage-etat">${ico('personnes')}${esc(A.nbBinomes(nombre))}</p>
    ${lancer}${bilan}
    <div class="pilotage-bas">
      <button type="button" class="btn-petit" data-cmd="son" data-focus="son" aria-pressed="${son}">${ico(son ? 'son' : 'muet')}${esc(son ? A.son.actif : A.son.coupe)}</button>
      <button type="button" class="btn-petit" data-cmd="evenementsAuto" data-focus="evenements-auto" aria-pressed="${evenementsAutoActifs(salle)}" title="${esc(A.evenementsAuto.aide)}">${ico(evenementsAutoActifs(salle) ? 'alerte' : 'croix')}${esc(evenementsAutoActifs(salle) ? A.evenementsAuto.actifs : A.evenementsAuto.coupes)}</button>
      <button type="button" class="btn-petit" data-cmd="fermer">${ico('croix')}${esc(A.fermer)}</button>
    </div>
  </section>`;
}

// ---------------------------------------------------------------------------
// Défi collectif : la ligne peinte au sol
// ---------------------------------------------------------------------------

function collectif(etats) {
  const d = defiCollectif(etats);
  const pc = (100 * d.part).toFixed(1);
  const graduations = [0, 0.25, 0.5, 0.75, 1].map((f) => `<span>${esc(duree(d.objectif * f))}</span>`).join('');
  return `<section class="collectif ${d.reussi ? 'reussi' : ''}" aria-label="${esc(A.collectif.titre)}">
    <div class="collectif-tete">
      <h2>${esc(A.collectif.titre)}<small>${esc(A.collectif.sousTitre(duree(d.objectif)))}</small></h2>
      <p class="total">${esc(duree(d.gagne))} <span>${esc(A.collectif.sur(duree(d.objectif)))}</span></p>
    </div>
    <div class="ligne-sol" role="img" aria-label="${esc(`${duree(d.gagne)} ${A.collectif.sur(duree(d.objectif))}`)}">
      <div class="rempli" style="width:${pc}%"></div>
      <div class="patient-marche" style="left:${pc}%"></div>
      <svg class="drapeau" viewBox="0 0 30 54" aria-hidden="true"><path d="M5 52V4" stroke="#1B2340" stroke-width="3" stroke-linecap="round"/><path d="M6 5h20l-5 7 5 7H6z" fill="#FFD447" stroke="#1B2340" stroke-width="2" stroke-linejoin="round"/></svg>
      <div class="graduations" aria-hidden="true">${graduations}</div>
    </div>
    ${d.reussi ? `<p class="collectif-reussi">${ico('medaille')}${esc(A.collectif.reussi)}</p>` : ''}
  </section>`;
}

// ---------------------------------------------------------------------------
// Une carte par binôme
// ---------------------------------------------------------------------------

/** Ce que fait le binôme, en quelques mots, avec la couleur et l'icône de la maquette. */
export function statutBinome(b, salle, maintenant) {
  const { etat } = b;
  const C = A.carte;
  const cycle = cycleCourant(etat);
  const n = cycle?.numero ?? 1;
  if (evenementAffiche(etat)) return { type: 'evt', icone: 'alerte', texte: C.evenement };
  // En retard sur l'acte lancé : le jeu terminera l'acte à sa place après un court délai (section 7)
  if (retardSurLaSalle(salle, etat)) return { type: 'bloque', icone: 'horloge', texte: C.retard };
  const enAttenteAnimateur = etat.phase === 'rideau' && salle.acte < etat.rideau;
  const bloque = salle.acte >= 1 && salle.acte < ACTE_BILAN && etat.phase !== 'fin' && !enAttenteAnimateur
    && etat.phase !== 'binome' && maintenant - b.modifie > DELAI_BLOQUE;
  if (bloque) return { type: 'bloque', icone: 'alerte', texte: C.bloque(Math.floor((maintenant - b.modifie) / 60000)), alerte: true };
  switch (etat.phase) {
    case 'binome': return binomeComplet(etat) ? { type: 'ok', icone: 'personnes', texte: C.connectes } : { type: 'neutre', icone: 'horloge', texte: C.partenaire };
    case 'tutoriel': return { type: 'ok', icone: 'personnes', texte: C.connectes };
    case 'rideau': return { type: 'ok', icone: 'coche', texte: C.pret(etat.rideau) };
    case 'defi-dialogue': case 'defi-blocs': return { type: 'neutre', icone: 'loupe', texte: C.defi };
    case 'terrain': case 'terrain-bilan': return { type: 'neutre', icone: 'loupe', texte: C.terrain };
    case 'cible': return { type: 'neutre', icone: 'loupe', texte: C.cible };
    case 'defi-coach': case 'cible-coach': case 'coach': return { type: 'coach', icone: 'bulle', texte: C.coach };
    case 'parking': case 'preparation': return { type: 'neutre', icone: 'loupe', texte: C.prepare(n) };
    case 'simulation': return { type: 'sim', icone: 'horloge', texte: C.simulation };
    case 'resultat': case 'conclusion': return { type: 'neutre', icone: 'loupe', texte: C.conclut(n) };
    case 'echange': return { type: 'coach', icone: 'echange', texte: C.echange };
    case 'crise': return { type: 'neutre', icone: 'alerte', texte: C.crise };
    case 'cas-reel': return { type: 'neutre', icone: 'loupe', texte: C.casReel };
    case 'fin': return { type: 'ok', icone: 'coche', texte: C.fini };
    default: return { type: 'neutre', icone: 'loupe', texte: '' };
  }
}

function carteBinome(b, salle, maintenant) {
  const { etat } = b;
  const s = statutBinome(b, salle, maintenant);
  const indicateur = etat.situation
    ? `<p class="b-ind"><strong>${hm(etat.situation.mediane)}</strong>${esc(A.carte.mediane)}</p>`
    : '<p class="b-ind b-vide" aria-hidden="true">—</p>';
  const pied = etat.variante
    ? `<div class="b-pied"><span class="jauge">${ico('coeur')}<span class="niveau ${etat.moral < 30 ? 'bas' : ''}"><span style="width:${etat.moral}%"></span></span></span><span>${etat.budget} k€</span></div>`
    : '';
  const eq = equipe(etat);
  const masque = Boolean(salle.masques?.[b.code]);
  const basculer = `<button type="button" class="b-masquer" data-cmd="masquerNom" data-code="${esc(b.code)}" data-masque="${!masque}"
    data-focus="masquer-${esc(b.code)}" aria-pressed="${masque}" title="${esc(masque ? A.masque.afficher : A.masque.masquer)}"
    aria-label="${esc(`${masque ? A.masque.afficher : A.masque.masquer} : ${masque ? A.masque.equipe(b.code) : etat.nom}`)}">${ico(masque ? 'oeil-barre' : 'oeil')}</button>`;
  return `<article class="b ${s.alerte ? 'alerte' : ''}" data-statut="${s.type}" data-binome="${esc(b.code)}" style="--equipe: ${eq.couleur.valeur}">
    <h2>${blason(eq)}<span class="nom-equipe">${esc(nomPourLaSalle(salle, b.code, etat))}</span>${basculer}</h2>
    <span class="etat etat-${s.type}">${ico(s.icone)}${esc(s.texte)}</span>
    ${indicateur}
    ${pied}
  </article>`;
}

function grilleBinomes(binomes, salle, maintenant) {
  if (!binomes.length) return `<section class="binomes vide"><p>${esc(A.aucunBinome)}</p></section>`;
  const colonnes = binomes.length > 8 ? 5 : 4;
  return `<section class="binomes" style="--colonnes: ${colonnes}" aria-label="Avancement des binômes">
    ${binomes.map((b) => carteBinome(b, salle, maintenant)).join('')}
  </section>`;
}

// ---------------------------------------------------------------------------
// Colonne de droite : événements, chiffres de la salle, classement
// ---------------------------------------------------------------------------

function evenements(salle) {
  const ouverts = salle.acte === ACTE_EVENEMENTS;
  const boutons = Object.entries(EVENEMENTS_TEXTES).map(([id, t]) => {
    const fait = salle.evenements.some((ev) => ev.id === id);
    return `<button type="button" class="evt ${fait ? 'fait' : ''}" data-cmd="declencher" data-evenement="${id}" data-focus="evt-${id}" ${!ouverts || fait ? 'disabled' : ''}>
      ${ico(fait ? 'coche' : ICONES_EVENEMENTS[id])}<strong>${esc(t.titre)}</strong><small>${esc(fait ? A.evenements.declenche : t.court)}</small></button>`;
  }).join('');
  return `<section class="panneau"><h2>${esc(A.evenements.titre)}</h2><div class="evts">${boutons}</div></section>`;
}

function phraseChiffre(c) {
  const S = A.stats;
  switch (c.cle) {
    case 'tris': return S.tris(...c.valeurs);
    case 'cible': return S.cible(...c.valeurs);
    case 'premierObstacle': return S.premierObstacle(c.valeurs[0], c.valeurs[1], OBSTACLES_TEXTES[c.valeurs[2]].postit);
    case 'pieges': return S.pieges(...c.valeurs);
    case 'casReel': return S.casReel(...c.valeurs);
    default: return '';
  }
}

function chiffres(etats, nombre = 3) {
  const liste = chiffresDeLaSalle(etats).slice(0, nombre);
  const corps = liste.length
    ? `<ul class="stats">${liste.map((c) => `<li>${esc(phraseChiffre(c))}${c.part !== null ? `<div class="barre-stat"><span style="width:${(100 * c.part).toFixed(1)}%"></span></div>` : ''}</li>`).join('')}</ul>`
    : `<p class="note">${esc(A.stats.aucune)}</p>`;
  return `<section class="panneau"><h2>${esc(A.stats.titre)}</h2>${corps}</section>`;
}

/** Une ligne de classement : rang, blason et nom de l'équipe (masqué par l'animateur s'il l'a demandé). */
const ligneClassement = (c, i, points) => `<li><span class="rang">${i + 1}</span>${blason(c)}<span class="nom-equipe">${esc(c.nom)}</span><span class="pts">${points}</span></li>`;

function podiumCourt(binomes, salle) {
  const top = classement(binomes, salle).slice(0, 3);
  if (!top.length) return '';
  return `<section class="panneau"><h2>${esc(A.classement.titre)}</h2>
    <ol class="podium">${top.map((c, i) => ligneClassement(c, i, c.total)).join('')}</ol>
  </section>`;
}

// ---------------------------------------------------------------------------
// Les écrans
// ---------------------------------------------------------------------------

/** enLigne : les joueurs se connectent par Firebase (la note sur les onglets du navigateur n'a plus lieu d'être). */
export function accueil(adresse, { enLigne = false } = {}) {
  return `<div class="proj-accueil">
    <div class="plaque"><span class="signe-h" aria-hidden="true">H</span><div><p class="plaque-lieu">${esc(A.lieu)}</p><h1 tabindex="-1" data-titre>${esc(A.titreAccueil)}</h1></div></div>
    <ol class="consignes">${A.consignes.map((c) => `<li>${esc(c)}</li>`).join('')}</ol>
    <p class="adresse"><small>${esc(A.adresse)}</small><strong>${esc(adresse)}</strong></p>
    ${enLigne ? '' : `<p class="note">${esc(A.noteLocal)}</p>`}
    <button type="button" class="btn-lancer" data-cmd="ouvrir" data-autofocus>${ico('play')}${esc(A.ouvrir)}</button>
    <p class="note avertissement-lieu">${esc(AVERTISSEMENT_LIEU)}</p>
  </div>`;
}

/** La salle n'a pas pu s'ouvrir (jeu en ligne sans réseau). Le lien recharge la page. */
export function echecConnexion(adresse) {
  return `<div class="proj-accueil">
    <div class="plaque"><span class="signe-h" aria-hidden="true">H</span><div><p class="plaque-lieu">${esc(A.lieu)}</p><h1 tabindex="-1" data-titre>${esc(CONNEXION.echecTitre)}</h1></div></div>
    <p class="message message-erreur" role="alert">${ico('alerte')}<span>${esc(CONNEXION.echecTexte)}</span></p>
    <a class="btn-lancer" href="${esc(adresse)}" data-autofocus>${ico('fleche')}${esc(CONNEXION.reessayer)}</a>
  </div>`;
}

/** Pendant la connexion, l'adresse du jeu prend la place du défi collectif. */
function rejoindre(adresse) {
  return `<section class="collectif rejoindre">
    <h2>${esc(A.adresse)}<small>${esc(A.consignes[2])}</small></h2>
    <p class="adresse-grande">${esc(adresse)}</p>
  </section>`;
}

/** Pendant la connexion, le QR code de l'adresse occupe la colonne de droite, sous le pilotage. */
function scanner(qr, local) {
  if (!qr) return '';
  return `<section class="panneau scanner" aria-label="${esc(A.qr.titre)}">
    <h2>${esc(A.qr.titre)}</h2>
    ${qr}
    <p class="note">${esc(local ? A.qr.noteLocal : A.qr.aide)}</p>
  </section>`;
}

export function tableau(salle, binomes, { maintenant, son, adresse, qr = '', local = false }) {
  const etats = binomes.map((b) => b.etat);
  const droite = salle.acte === ACTE_EVENEMENTS
    ? `${evenements(salle)}${podiumCourt(binomes, salle)}`
    : `${chiffres(etats)}${salle.acte > ACTE_EVENEMENTS ? podiumCourt(binomes, salle) : ''}`;
  return `<div class="proj">
    ${entete(salle, maintenant)}
    <div class="proj-gauche">
      ${salle.acte === 0 ? rejoindre(adresse) : collectif(etats)}
      ${grilleBinomes(binomes, salle, maintenant)}
    </div>
    <aside class="cote">${pilotage(salle, binomes.length, { son })}${salle.acte === 0 ? scanner(qr, local) : droite}</aside>
  </div>`;
}

/**
 * Le bilan et son podium animé (section 23.11) : les marches montent de la 3e à la 1re, chaque équipe arrive sur la
 * sienne, puis l'étoile et les rayons du vainqueur. depuis : instant de la première arrivée sur le bilan. L'écran se
 * redessine (toutes les 15 s, à chaque binôme qui change) : l'animation reprend là où elle en était au lieu de
 * repartir de zéro (délais négatifs, --deja).
 */
export function bilan(salle, binomes, { maintenant, son, depuis = maintenant }) {
  const liste = classement(binomes, salle);
  const etoile = '<svg class="etoile-podium" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9Z"/></svg>';
  const marches = [1, 0, 2].map((i) => {
    const c = liste[i];
    if (!c) return '<li class="marche vide"></li>';
    return `<li class="marche marche-${i + 1}" style="--rang: ${i}; --equipe: ${esc(c.couleur)}">
      ${i === 0 ? etoile : ''}${blason(c, 'grand')}<span class="marche-nom">${esc(c.nom)}</span><span class="marche-pts">${c.total} ${esc(A.classement.points)}</span>
      <span class="marche-socle">${i + 1}</span></li>`;
  }).join('');
  const deja = Math.max(0, Math.round(maintenant - depuis));
  const tous = liste.map((c, i) => ligneClassement(c, i, c.fini ? c.total : `${c.total} · ${esc(A.bilan.enCours)}`)).join('');
  return `<div class="proj">
    ${entete(salle, maintenant)}
    <div class="proj-gauche bilan-gauche">
      <section class="podium-grand" aria-label="${esc(A.bilan.podium)}" style="--deja: ${deja}ms"><ol>${marches}</ol></section>
      ${collectif(binomes.map((b) => b.etat))}
    </div>
    <aside class="cote">${pilotage(salle, binomes.length, { son })}
      <section class="panneau classement-complet"><h2>${esc(A.classement.final)}</h2><ol class="podium">${tous}</ol></section>
    </aside>
  </div>`;
}

export function debat(salle, { maintenant }) {
  return `<div class="proj proj-debat">
    ${entete(salle, maintenant)}
    <section class="debat"><h2>${esc(A.bilan.debat)}</h2>
      <ol>${QUESTIONS_DEBAT.map((q) => `<li>${esc(q)}</li>`).join('')}</ol>
      <button type="button" class="btn-petit" data-cmd="basculerDebat" data-autofocus>${esc(A.bilan.retour)}</button>
    </section>
  </div>`;
}

/** Annonce en plein écran : un acte qui commence, ou un événement surprise. */
export function annonce(a) {
  if (a.type === 'acte') {
    const acte = a.acte === ACTE_BILAN ? ACTES.bilan : ACTES[a.acte];
    return `<div class="annonce annonce-acte" role="status">
      <p class="numero">${esc(a.acte === ACTE_BILAN ? A.rail[6] : `Acte ${a.acte}`)}</p>
      <p class="annonce-titre">${esc(acte.titre)}</p>
      <p class="sous">${esc(acte.sousTitre ?? '')}</p>
    </div>`;
  }
  const t = EVENEMENTS_TEXTES[a.evenement];
  return `<div class="annonce annonce-evenement" role="alert">
    <p class="numero">${ico('alerte')}${esc(A.evenements.titre)}</p>
    <p class="annonce-titre">${esc(t.titre)}</p>
    <p class="sous">${esc(t.texte)}</p>
    ${t.question ? `<p class="annonce-question">${esc(t.question)}</p>` : ''}
    <button type="button" class="btn-petit" data-cmd="fermerAnnonce">${esc(A.evenements.fermer)}</button>
  </div>`;
}
