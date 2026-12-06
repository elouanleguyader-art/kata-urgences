/**
 * Les vues de l'écran animateur : du HTML sous forme de texte, comme sur les écrans des joueurs.
 * Mise en page de la maquette validée (maquette/index.html, « L'écran projeté »), en 1280 × 720.
 */

import {
  ACTES, ANIMATEUR, CONNEXION, EVENEMENTS_TEXTES, OBSTACLES_TEXTES, QUESTIONS_DEBAT, AVERTISSEMENT_LIEU, SALLE_JOUEURS,
} from '../donnees/contenu.js';
import { evenementAffiche, binomeComplet, cycleCourant, equipe } from '../etat/selecteurs.js';
import {
  ACTE_BILAN, PARTIE_EN_COURS, defiCollectif, classement, chiffresDeLaSalle, evenementsAutoActifs, nomPourLaSalle,
  partieLancee, partieEnCours, acteDuBinome,
} from '../etat/salle.js';
import { esc, ico, hm, duree, mmss, blason } from '../ui/composants.js';

const A = ANIMATEUR;
/** Au-delà de 2 minutes sans aucun geste, un binôme est signalé « bloqué » (maquette). AJOUT */
export const DELAI_BLOQUE = 2 * 60000;
/** Pendant la partie, le classement provisoire et « Ce que fait la salle » se relaient toutes les 15 s. AJOUT du 04/12/2026 */
const ALTERNANCE = 15000;

const ICONES_EVENEMENTS = {
  grippe: 'virus', panne: 'ecran', absente: 'absent', accident: 'ambulance', ars: 'badge-ars', journaliste: 'camera',
};

export const titreEvenement = (id) => EVENEMENTS_TEXTES[id]?.titre ?? id;
/** Durée de la partie, des actes 1 à 5 (20 min) : le chrono de la salle une fois la partie lancée. */
const DUREE_PARTIE = [1, 2, 3, 4, 5].reduce((s, n) => s + ACTES[n].duree, 0);
/** Durée d'une étape de la salle : connexion, partie (actes 1 à 5) ou bilan. */
const dureeEtape = (n) => (n === ACTE_BILAN ? ACTES.bilan.duree : n >= PARTIE_EN_COURS ? DUREE_PARTIE : ACTES[0].duree);
/** Début de l'étape en cours (une salle enregistrée avant le 04/12/2026 garde le lancement de son acte 1). */
const debutEtape = (salle) => (partieEnCours(salle) ? salle.lancements[PARTIE_EN_COURS] ?? salle.lancements[salle.acte] : salle.lancements[salle.acte]);

/** Temps restant de l'étape en cours (négatif une fois dépassé). */
export function resteActe(salle, maintenant) {
  const debut = debutEtape(salle);
  if (debut === undefined) return null;
  return dureeEtape(salle.acte) * 60000 - (maintenant - debut);
}

export const texteReste = (reste) => (reste === null ? '' : reste >= 0 ? mmss(reste) : `+${mmss(-reste)}`);

// ---------------------------------------------------------------------------
// En-tête : lieu, acte, rail des 7 étapes, chrono
// ---------------------------------------------------------------------------

/**
 * Le rail des 7 étapes. Pendant la partie (section 24.5), chaque binôme avance à son rythme : le rail montre combien
 * de binômes sont à chaque étape, et la ligne avance jusqu'au binôme le plus en retard.
 */
function railSalle(salle, binomes) {
  if (!partieEnCours(salle) || !binomes.length) {
    const items = A.rail.map((t, i) => `<li class="${i < salle.acte ? 'fait' : i === salle.acte ? 'ici' : ''}">${esc(t)}</li>`).join('');
    return `<ol class="rail" style="--n: ${salle.acte}" aria-label="${esc(A.titreActe(salle.acte))}">${items}</ol>`;
  }
  const actes = binomes.map((b) => acteDuBinome(b.etat));
  const plusLent = Math.min(...actes);
  const items = A.rail.map((t, i) => {
    const n = actes.filter((a) => a === i).length;
    const classe = n ? 'ici avec-nb' : i < plusLent ? 'fait' : '';
    return `<li class="${classe}">${esc(t)}${n ? `<b class="rail-nb" title="${esc(A.railAide(n))}">${n}</b>` : ''}</li>`;
  }).join('');
  return `<ol class="rail" style="--n: ${plusLent}" aria-label="${esc(A.titreActe(salle.acte))}">${items}</ol>`;
}

function entete(salle, maintenant, binomes = []) {
  const reste = resteActe(salle, maintenant);
  return `<header class="proj-haut">
    <div class="proj-titre"><span class="signe-h" aria-hidden="true">H</span>
      <div><p>${esc(A.lieu)}</p><h1 tabindex="-1" data-titre>${esc(A.titreActe(salle.acte))}</h1></div></div>
    ${railSalle(salle, binomes)}
    <div class="chrono-grand ${reste !== null && reste < 0 ? 'depasse' : ''}"><span>${esc(A.tempsRestant)}</span><strong data-chrono>${texteReste(reste)}</strong></div>
  </header>`;
}

// ---------------------------------------------------------------------------
// Pilotage : lancer la partie, afficher le podium, son, fermer la session
// MODIFIÉ le 04/12/2026 (section 24.5) : un seul lancement, au lieu d'un bouton par acte
// ---------------------------------------------------------------------------

function pilotage(salle, nombre, { son }) {
  // Pendant la partie, l'animateur n'a plus rien à lancer : le bouton du podium reste discret, dans la rangée du bas
  let action = '';
  let podium = '';
  if (!partieLancee(salle)) {
    action = `<button type="button" class="btn-lancer" data-cmd="lancer" data-focus="lancer">${ico('play')}${esc(A.lancer)}</button>`;
  } else if (partieEnCours(salle)) {
    podium = `<button type="button" class="btn-petit" data-cmd="podium" data-focus="podium" title="${esc(A.podiumAuto)}">${ico('medaille')}${esc(A.podium)}</button>`;
  } else {
    action = `<button type="button" class="btn-lancer" data-cmd="basculerDebat" data-focus="debat">${ico('bulle')}${esc(A.bilan.debat)}</button>`;
  }
  return `<section class="panneau pilotage" aria-label="Pilotage">
    <p class="pilotage-etat">${ico('personnes')}${esc(A.nbBinomes(nombre))}</p>
    ${action}
    <div class="pilotage-bas">
      ${podium}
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
  // Seul le rideau de l'acte 1 attend l'animateur (le lancement de la partie, section 24.5)
  const enAttenteAnimateur = etat.phase === 'rideau' && etat.rideau === 1 && !partieLancee(salle);
  const bloque = partieLancee(salle) && etat.phase !== 'fin' && !enAttenteAnimateur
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
    <h2>${basculer}${blason(eq)}<span class="nom-equipe">${esc(nomPourLaSalle(salle, b.code, etat))}</span></h2>
    <span class="etat etat-${s.type}">${ico(s.icone)}${esc(s.texte)}</span>
    ${indicateur}
    ${pied}
  </article>`;
}

function grilleBinomes(binomes, salle, maintenant) {
  if (!binomes.length) return `<section class="binomes vide"><p>${esc(A.aucunBinome)}</p></section>`;
  const colonnes = binomes.length > 8 ? 5 : 4;
  return `<section class="binomes ${colonnes === 5 ? 'serre' : ''}" style="--colonnes: ${colonnes}" aria-label="Avancement des binômes">
    ${binomes.map((b) => carteBinome(b, salle, maintenant)).join('')}
  </section>`;
}

// ---------------------------------------------------------------------------
// Colonne de droite : événements, chiffres de la salle, classement
// ---------------------------------------------------------------------------

/** Les événements surprise : disponibles toute la partie, ils touchent chaque binôme à son acte 4 (section 24.5). */
function evenements(salle) {
  const ouverts = partieEnCours(salle);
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
  const lancee = partieLancee(salle);
  // Pendant la partie (section 24.5) : les événements, puis, en alternance toutes les 15 s, le classement provisoire
  // et ce que fait la salle (la colonne n'a pas la place pour les deux)
  const classementOuChiffres = (Math.floor(maintenant / ALTERNANCE) % 2 === 0 && podiumCourt(binomes, salle)) || chiffres(etats, 2);
  const droite = lancee ? `${evenements(salle)}${classementOuChiffres}` : scanner(qr, local);
  return `<div class="proj">
    ${entete(salle, maintenant, binomes)}
    <div class="proj-gauche">
      ${lancee ? collectif(etats) : rejoindre(adresse)}
      ${grilleBinomes(binomes, salle, maintenant)}
    </div>
    <aside class="cote">${pilotage(salle, binomes.length, { son })}${droite}</aside>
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
    ${entete(salle, maintenant, binomes)}
    <div class="proj-gauche bilan-gauche">
      <section class="podium-grand" aria-label="${esc(A.bilan.podium)}" style="--deja: ${deja}ms"><ol>${marches}</ol></section>
      ${collectif(binomes.map((b) => b.etat))}
    </div>
    <aside class="cote">${pilotage(salle, binomes.length, { son })}
      <section class="panneau classement-complet"><h2>${esc(A.classement.final)}</h2><ol class="podium ${liste.length > 7 ? 'serre' : ''}">${tous}</ol></section>
    </aside>
  </div>`;
}

export function debat(salle, { maintenant, binomes = [] }) {
  return `<div class="proj proj-debat">
    ${entete(salle, maintenant, binomes)}
    <section class="debat"><h2>${esc(A.bilan.debat)}</h2>
      <ol>${QUESTIONS_DEBAT.map((q) => `<li>${esc(q)}</li>`).join('')}</ol>
      <button type="button" class="btn-petit" data-cmd="basculerDebat" data-autofocus>${esc(A.bilan.retour)}</button>
    </section>
  </div>`;
}

/** Annonce en plein écran : la partie qui commence, le bilan, ou un événement surprise. */
export function annonce(a) {
  if (a.type === 'lancement') {
    return `<div class="annonce annonce-acte" role="status">
      <p class="numero">${esc(A.titreActe(PARTIE_EN_COURS))}</p>
      <p class="annonce-titre">${esc(A.annonceLancement)}</p>
      <p class="sous">${esc(SALLE_JOUEURS.attenteActeNote)}</p>
    </div>`;
  }
  if (a.type === 'bilan') {
    return `<div class="annonce annonce-acte" role="status">
      <p class="numero">${esc(A.rail[6])}</p>
      <p class="annonce-titre">${esc(ACTES.bilan.titre)}</p>
      <p class="sous">${esc(ACTES.bilan.sousTitre ?? '')}</p>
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
