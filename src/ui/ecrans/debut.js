/**
 * Écrans communs : accueil, formation du binôme (code à 4 chiffres ou un seul appareil), tutoriel de Nadia,
 * rideaux d'acte, échange des rôles, relais d'appareil.
 *
 * Les vues reçoivent (etat, ui, contexte) ; contexte = { duo, appareil, monRole } en mode deux appareils.
 */

import {
  ACCUEIL, BINOME, TUTORIEL, ACTES, INTERFACE, ACTE4, DEUX_APPAREILS, SALLE_JOUEURS, RATTRAPAGE, AVERTISSEMENT_LIEU, VERROUS,
  EQUIPE, DEFIS_ECLAIR, BAREME,
} from '../../donnees/contenu.js';
import { placeDeLAppareil, binomeComplet, autreRole, analyserCible, equipe, nettoyerNom, defiEnCours } from '../../etat/selecteurs.js';
import { esc, riche, ico, replique, etiquetteRole, bouton, blason, insecable } from '../composants.js';
import { mascotteEnScene, astuce } from '../mascotte.js';
import { NOM_RESEAU } from '../../reseau/reseau.js';
import { partieLancee, nomsPris, cleNom } from '../../etat/salle.js';

const D = DEUX_APPAREILS;
const PLACES = ['apprenant', 'coach'];
const roleMinuscule = (role) => INTERFACE.role[role].toLowerCase();

const plaque = (titre, { focus = true } = {}) => `<div class="plaque">
    <span class="signe-h" aria-hidden="true">H</span>
    <div><p class="plaque-lieu">${esc(ACCUEIL.lieu)}</p><h1 ${focus ? 'tabindex="-1" data-titre' : ''}>${esc(titre)}</h1></div>
  </div>`;

// ---------------------------------------------------------------------------
// Accueil : créer ou rejoindre un binôme, ou jouer sur un seul appareil
// ---------------------------------------------------------------------------

/**
 * erreur : la création du binôme a échoué (jeu en ligne sans réseau).
 * info : cet appareil vient de laisser une partie d'une autre session (AJOUT du 07/12/2026, section 26).
 */
function choixDepart({ erreur = null, info = null } = {}) {
  const message = erreur
    ? `<p class="message message-erreur" role="alert">${ico('alerte')}<span>${esc(D.saisie[erreur])}</span></p>`
    : '';
  const laissee = info && D.partieLaissee[info]
    ? `<p class="message message-info" role="status">${ico('info')}<span>${esc(D.partieLaissee[info])}</span></p>`
    : '';
  // En ligne, le second appareil est un vrai téléphone : la note sur les onglets n'a plus lieu d'être
  const note = NOM_RESEAU === 'local' ? `<p class="note">${esc(D.noteLocal)}</p>` : '';
  return `<div class="plein">
    ${plaque(ACCUEIL.titre)}
    <p class="accroche">${esc(ACCUEIL.message)}</p>
    ${laissee}
    <div class="choix-depart">
      <button type="button" class="btn btn-role btn-plein" data-cmd="creerBinome" data-autofocus>${ico('personnes')}${esc(D.creer)}</button>
      <button type="button" class="btn btn-contour btn-plein" data-cmd="montrerRejoindre">${ico('fleche')}${esc(D.rejoindre)}</button>
    </div>
    ${message}${note}
    <div class="secours">
      <p class="note">${esc(D.unAppareil)}</p>
      <button type="button" class="btn btn-discret" data-cmd="creerPartie">${esc(ACCUEIL.boutonUnAppareil)}</button>
    </div>
    <p class="avertissement">${ico('info')}<span>${esc(AVERTISSEMENT_LIEU)}</span></p>
  </div>`;
}

function rejoindre({ code = '', erreur = null }) {
  const s = D.saisie;
  const message = erreur
    ? `<p class="message message-erreur" id="erreur-code" role="alert">${ico('alerte')}<span>${esc(s[erreur])}</span></p>`
    : '';
  return `<div class="plein">
    <h1 class="titre-plein" tabindex="-1" data-titre>${esc(s.titre)}</h1>
    <p class="accroche">${esc(s.consigne)}</p>
    <form class="saisie-code" data-form="rejoindre" novalidate>
      <label class="etiquette" for="code-binome">${esc(s.etiquette)}</label>
      <input id="code-binome" name="code" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off"
        value="${esc(code)}" data-autofocus ${erreur ? 'aria-invalid="true" aria-describedby="erreur-code"' : ''}>
      ${message}
      <button type="submit" class="btn btn-role btn-plein">${esc(s.valider)}${ico('fleche')}</button>
    </form>
    <button type="button" class="btn btn-discret" data-cmd="retourAccueil">${ico('retour')}${esc(s.retour)}</button>
  </div>`;
}

/**
 * Binôme complet : l'appareil qui a perdu sa place (page fermée) peut la reprendre.
 * roles : le rôle que tient maintenant chaque place. dansLeBinome : l'appareil est branché sur la partie partagée
 * (sa place lui a été reprise) ; sinon il vient de saisir le code depuis l'accueil.
 */
export function complet({ code, roles, dansLeBinome = false }) {
  const c = D.complet;
  // L'apprenant d'abord, quelle que soit la place qu'il occupe depuis l'échange des rôles
  const ordre = [...PLACES].sort((a, b) => (roles[a] === 'apprenant' ? -1 : 0) - (roles[b] === 'apprenant' ? -1 : 0));
  const boutons = ordre.map((place) => `<button type="button" class="btn btn-contour btn-plein role-${roles[place]}" data-cmd="reprendrePlace" data-place="${place}">
      ${ico(roles[place] === 'coach' ? 'bulle' : 'loupe')}${esc(c.reprendre[roles[place]])}</button>`).join('');
  return `<div class="plein">
    <h1 class="titre-plein" tabindex="-1" data-titre>${esc(c.titre)}</h1>
    <p class="code-rappel">${esc(D.binome.code)} <strong>${esc(code)}</strong></p>
    <p class="accroche">${esc(c.texte)}</p>
    <div class="choix-depart">${boutons}</div>
    <button type="button" class="btn btn-discret" data-cmd="${dansLeBinome ? 'quitterBinome' : 'retourAccueil'}">${ico('retour')}${esc(c.retour)}</button>
  </div>`;
}

export const accueil = {
  plein: true,
  cle: (etat, ui) => `accueil|${ui.accueil?.ecran ?? ''}`,
  vue: (etat, ui) => {
    if (ui.accueil?.ecran === 'rejoindre') return rejoindre(ui.accueil);
    if (ui.accueil?.ecran === 'complet') return complet(ui.accueil);
    return choixDepart(ui.accueil ?? {});
  },
};

// ---------------------------------------------------------------------------
// Le binôme : nom, rôles de départ (et code à deux appareils)
// ---------------------------------------------------------------------------

/**
 * L'équipe se présente (section 23.5) : nom libre ou tiré au sort, emblème et couleur. Le nom part quand le champ
 * est quitté (ou avec Entrée) ; pendant la frappe, il ne s'affiche que sur cet appareil.
 */
function personnalisation(etat, ui, salle = null) {
  const E = EQUIPE;
  const eq = equipe(etat);
  // Un autre binôme de la session porte déjà ce nom (AJOUT du 06/12/2026, section 25.3)
  const pris = Boolean(salle) && nomsPris(salle, etat.code ?? null).some((n) => cleNom(n) === cleNom(eq.nom));
  const emblemes = E.listeEmblemes.map((x) => `<button type="button" class="tuile-embleme" data-cmd="choisirEmbleme" data-embleme="${x.id}"
    data-focus="embleme-${x.id}" aria-pressed="${x.id === eq.embleme.id}" aria-label="${esc(x.nom)}" title="${esc(x.nom)}">${esc(x.signe)}</button>`).join('');
  const couleurs = E.listeCouleurs.map((x) => `<button type="button" class="pastille-couleur" style="--equipe: ${x.valeur}" data-cmd="choisirCouleur"
    data-couleur="${x.id}" data-focus="couleur-${x.id}" aria-pressed="${x.id === eq.couleur.id}" aria-label="${esc(x.nom)}" title="${esc(x.nom)}">${x.id === eq.couleur.id ? ico('coche') : ''}</button>`).join('');
  return `<div class="perso-equipe"><div class="carte-equipe" style="--equipe: ${eq.couleur.valeur}">
      ${blason(eq, 'grand')}
      <h1 class="nom-binome" tabindex="-1" data-titre aria-live="polite" data-apercu-nom>${esc(ui.nomSaisi ? nettoyerNom(ui.nomSaisi) || eq.nom : eq.nom)}</h1>
    </div>
    <form class="champ-nom" data-form="nomEquipe" autocomplete="off">
      <label for="nom-equipe">${esc(E.champNom)}</label>
      <div class="ligne-nom">
        <input id="nom-equipe" name="nom" type="text" maxlength="${E.nomMax}" value="${esc(ui.nomSaisi ?? eq.nom)}" autocapitalize="words"
          spellcheck="false" enterkeyhint="done" data-focus="nom-equipe" aria-describedby="aide-nom">
        <button type="button" class="btn btn-contour btn-carre" data-cmd="autreNom" data-focus="autre-nom" aria-label="${esc(E.autreNom)}" title="${esc(E.autreNom)}">${ico('de')}</button>
      </div>
      <p class="note" id="aide-nom">${esc(E.aideNom)}</p>
      ${pris ? `<p class="message message-erreur" role="status" data-nom-pris>${ico('alerte')}<span>${esc(E.nomPris)}</span></p>` : ''}
    </form>
    <fieldset class="choix-equipe"><legend>${esc(E.emblemes.titre)}</legend><div class="emblemes">${emblemes}</div></fieldset>
    <fieldset class="choix-equipe"><legend>${esc(E.couleurs.titre)}</legend><div class="couleurs">${couleurs}</div></fieldset></div>`;
}

/** Le nom en cours de frappe reste sur cet appareil ; il part quand le champ change (sortie du champ, Entrée). */
function brancherNom(racine, outils) {
  const champ = racine.querySelector('#nom-equipe');
  if (!champ) return;
  const apercu = racine.querySelector('[data-apercu-nom]');
  champ.addEventListener('input', () => {
    outils.ui.nomSaisi = champ.value;
    if (apercu) apercu.textContent = nettoyerNom(champ.value) || champ.defaultValue;
  });
  champ.addEventListener('change', () => {
    const nom = nettoyerNom(champ.value);
    outils.ui.nomSaisi = null;
    if (nom) outils.commandes.envoyer({ type: 'NOM_CHANGE', nom });
    else champ.value = champ.defaultValue;
  });
}

function binomeUnAppareil(etat, ui, { salle = null } = {}) {
  return `<div class="plein">
    <p class="etiquette">${esc(BINOME.titre)}</p>
    ${personnalisation(etat, ui, salle)}
    <p class="accroche">${esc(BINOME.choixRoles)}</p>
    <div class="roles-duo">${etiquetteRole('apprenant')}${etiquetteRole('coach')}</div>
    <p class="note">${esc(BINOME.modeUnAppareil)}</p>
    <button type="button" class="btn btn-role btn-plein" data-cmd="validerBinome">${esc(BINOME.continuer)}${ico('fleche')}</button>
  </div>`;
}

function binomeDeuxAppareils(etat, ui, { appareil, salle = null }) {
  const b = D.binome;
  const pret = binomeComplet(etat);
  const maPlace = placeDeLAppareil(etat, appareil);
  const places = PLACES.map((place) => {
    const occupant = etat.appareils[place];
    const qui = occupant === appareil ? b.vous : occupant ? b.partenaire : b.attente;
    return `<li class="place role-${place} ${occupant ? '' : 'vide'} ${place === maPlace ? 'moi' : ''}">${etiquetteRole(place)}<span>${esc(qui)}</span></li>`;
  }).join('');
  const chiffres = etat.code.split('').join(' ');
  return `<div class="plein">
    <p class="etiquette">${esc(BINOME.titre)}</p>
    ${personnalisation(etat, ui, salle)}
    <div class="code-binome">
      <small>${esc(b.code)}</small>
      <strong aria-label="${esc(chiffres)}">${esc(etat.code)}</strong>
      ${pret ? '' : `<p>${esc(b.donnerCode)}</p>`}
    </div>
    <p class="accroche">${esc(BINOME.choixRoles)}</p>
    <ul class="places" aria-live="polite">${places}</ul>
    <button type="button" class="btn btn-contour" data-cmd="inverserRoles" data-focus="inverser">${ico('echange')}${esc(b.inverser)}</button>
    <div class="action">${bouton({ cmd: 'validerBinome', libelle: BINOME.continuer, fin: 'fleche', raison: pret ? null : VERROUS.partenaire, attributs: 'data-focus="valider-binome"' })}</div>
    <button type="button" class="btn btn-discret" data-cmd="quitterBinome">${esc(D.quitter)}</button>
  </div>`;
}

export const binome = {
  plein: true,
  vue: (etat, ui, contexte = {}) => (contexte.duo ? binomeDeuxAppareils(etat, ui, contexte) : binomeUnAppareil(etat, ui, contexte)),
  apres: (racine, etat, outils) => brancherNom(racine, outils),
};

// ---------------------------------------------------------------------------
// Tutoriel, rideaux, échange des rôles
// ---------------------------------------------------------------------------

function bulleTutoriel(b, monRole) {
  if (!b.parRole) return replique('nadia', b.texte);
  // À deux appareils, chacun lit la phrase de son rôle ; sur un seul appareil, les deux
  const roles = monRole ? [monRole] : ['apprenant', 'coach'];
  const corps = `<div class="pour-role">${roles.map((r) => `<p>${etiquetteRole(r)}<span>${riche(b.parRole[r])}</span></p>`).join('')}</div>`;
  return replique('nadia', corps, { brut: true });
}

export const tutoriel = {
  plein: true,
  vue: (etat, ui, { monRole = null } = {}) => {
    const dernier = etat.tutoriel >= TUTORIEL.length - 1;
    return `<div class="plein">
      ${plaque(etat.nom)}
      <div class="dialogue">${TUTORIEL.slice(0, etat.tutoriel + 1).map((b) => bulleTutoriel(b, monRole)).join('')}</div>
      <button type="button" class="btn btn-role btn-plein" data-cmd="${dernier ? 'commencer' : 'tutorielSuivant'}" data-focus="tutoriel" data-autofocus>${esc(dernier ? INTERFACE.onYVa : INTERFACE.suivant)}${ico('fleche')}</button>
    </div>`;
  },
};

/**
 * Binôme arrivé en retard à cet acte : ce que le jeu a terminé pour lui (et la cible retenue, le cas échéant).
 * Depuis le 04/12/2026 (section 24.5), le jeu ne termine plus d'acte à la place d'un binôme : cette note ne sert
 * plus qu'aux parties commencées avant.
 */
function noteRattrapage(etat) {
  const actes = (etat.rattrapages ?? []).filter((r) => r.vers === etat.rideau).map((r) => r.acte);
  if (!actes.length) return '';
  const cible = actes.includes(3) && etat.cible.parDefaut
    ? `<br><strong>${esc(RATTRAPAGE.cibleParDefaut)}</strong> ${esc(analyserCible(etat.cible.choix).phrase)}`
    : '';
  return `<div class="message message-info">${ico('horloge')}<p>${esc(RATTRAPAGE.termine(actes))} ${esc(RATTRAPAGE.sansPoints)}${cible}</p></div>`;
}

/** Le défi éclair de l'acte qui commence (section 23.10). */
function defiDuRideau(etat) {
  const d = defiEnCours(etat);
  if (!d) return '';
  return `<p class="defi-rideau">${ico('eclair')}<span><strong>${esc(DEFIS_ECLAIR.titre)}</strong> ${esc(insecable(DEFIS_ECLAIR.liste[d.id]))} <em>${esc(DEFIS_ECLAIR.points(BAREME.defiEclair))}</em></span></p>`;
}
/**
 * Avec un écran animateur, tous les binômes commencent l'acte 1 ensemble, quand l'animateur lance la partie. Ensuite,
 * chacun enchaîne les actes à son rythme. MODIFIÉ le 04/12/2026 (section 24.5) : avant, chaque acte attendait
 * l'animateur.
 */
const attendLaPartie = (etat, salle) => Boolean(salle) && etat.rideau === 1 && !partieLancee(salle);

export const rideau = {
  plein: true,
  /** Le rideau de l'acte 1 change d'écran quand l'animateur lance la partie (le focus passe alors au bouton). */
  cle: (etat, ui, { salle = null } = {}) => `rideau|${etat.rideau}|${attendLaPartie(etat, salle) ? 'attente' : 'pret'}`,
  vue: (etat, ui, { salle = null } = {}) => {
    const acte = ACTES[etat.rideau];
    const enAttente = attendLaPartie(etat, salle);
    // En attendant l'animateur, Pinpon fait la sieste et glisse une astuce (section 23.9)
    const pied = enAttente
      ? `<p class="attente-animateur" role="status">${ico('horloge')}<span><strong>${esc(SALLE_JOUEURS.attenteActe)}</strong>${esc(SALLE_JOUEURS.attenteActeNote)}</span></p>
        ${mascotteEnScene('sommeil', astuce(etat.rideau - 1), { classe: 'mascotte-rideau' })}`
      : `<button type="button" class="btn" data-cmd="rideauFini" data-autofocus>${esc(INTERFACE.commencerActe)}${ico('fleche')}</button>`;
    return `<div class="rideau">
      <p class="numero">${esc(INTERFACE.acte(etat.rideau))}</p>
      <h1 tabindex="-1" data-titre>${esc(acte.titre)}</h1>
      <p class="sous">${esc(acte.sousTitre)}</p>
      ${defiDuRideau(etat)}
      ${noteRattrapage(etat)}
      ${pied}
    </div>`;
  },
};

export const echange = {
  plein: true,
  vue: (etat, ui, { monRole = null } = {}) => {
    const nouveau = monRole ? autreRole(monRole) : null;
    return `<div class="rideau echange">
    <p class="numero">${esc(ACTE4.cycle(3))}</p>
    <h1 tabindex="-1" data-titre>${esc(ACTE4.echange.titre)}</h1>
    <p class="sous">${esc(ACTE4.echange.texte)}</p>
    <div class="roles-duo">${etiquetteRole('apprenant')}${ico('echange')}${etiquetteRole('coach')}</div>
    ${nouveau ? `<p class="sous vous-devenez">${esc(D.vousDevenez(roleMinuscule(nouveau)))}</p>` : ''}
    ${replique('nadia', ACTE4.echange.nadia)}
    <button type="button" class="btn" data-cmd="echangeVu" data-autofocus>${esc(ACTE4.echange.bouton)}${ico('fleche')}</button>
  </div>`;
  },
};

/** En mode un seul appareil : on se passe l'appareil quand c'est au tour de l'autre rôle. */
export function relais(role) {
  const t = INTERFACE.relais[role];
  return `<div class="relais role-${role}">
    <span class="pictogramme">${ico(role === 'coach' ? 'bulle' : 'loupe')}</span>
    <h1 tabindex="-1" data-titre>${esc(t.titre)}</h1>
    <p>${esc(t.texte)}</p>
    <button type="button" class="btn btn-role" data-cmd="prendreLaMain" data-autofocus>${esc(t.bouton)}${ico('fleche')}</button>
  </div>`;
}
