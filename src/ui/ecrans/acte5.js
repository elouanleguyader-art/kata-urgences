/**
 * Acte 5 : le cas réel. Le binôme joue ensemble, sans rôles : il confronte son intuition aux chiffres d'une
 * vraie étude (Boyce et al., 2019). Deux estimations par curseur, deux vrai ou faux, puis ce qu'on en retient
 * et la référence complète. Tous les textes et chiffres viennent de la bible (section 10), via contenu.js.
 */

import { ACTE5, BAREME, INTERFACE } from '../../donnees/contenu.js';
import { questionCasReel, casReelRevele, estimationCourante, zonePoints, scoreCasReel } from '../../etat/selecteurs.js';
import { esc, ico, tete, replique as repliqueBrute } from '../composants.js';

const INSECABLE = ' ';

/**
 * Typographie française à l'affichage : espaces insécables dans « … », avant % ? ! : ; et entre un nombre
 * et son unité (« 93 lits », « 5 questions »). Les textes de contenu.js restent identiques à la bible.
 */
const typo = (texte) => String(texte)
  .replace(/« /g, `«${INSECABLE}`)
  .replace(/ ([»%?!:;])/g, `${INSECABLE}$1`)
  .replace(/(\d) (?=[\p{L}%])/gu, `$1${INSECABLE}`)
  .replace(/C\. difficile/g, `C.${INSECABLE}difficile`);
const t = (texte) => esc(typo(texte));
const replique = (id, texte) => repliqueBrute(id, typo(texte));

/** « 28 % », « 48 mois » (espace insécable : la valeur ne se coupe jamais de son unité). */
export const valeurTexte = (question, v) => `${String(v).replace('.', ',')}${INSECABLE}${question.unite}`;

/** Complément en années pour les mois : « soit 2 ans et 6 mois ». */
const annees = (question, v) => (question.unite === 'mois' ? ACTE5.curseur.duree(v) : '');

/** Ce que lit un lecteur d'écran sur le curseur : « 30 mois, soit 2 ans et 6 mois ». */
function valeurLue(question, v) {
  const complement = annees(question, v);
  return complement ? `${valeurTexte(question, v)}, ${complement}` : valeurTexte(question, v);
}

/** Le verdict d'une réponse : points gagnés ou non (aussi annoncé aux lecteurs d'écran). */
export function verdictCasReel(question, reponse) {
  const p = ACTE5.points;
  const gagnes = p.gagnes(BAREME.casReel.points);
  if (question.type === 'curseur') {
    const zone = zonePoints(question);
    return typo(reponse.juste ? `${p.estimationJuste} ${gagnes}` : p.estimationLoin(zone.de, valeurTexte(question, zone.a)));
  }
  return typo(reponse.juste ? `${p.vraiFauxJuste} ${gagnes}` : p.vraiFauxFaux(ACTE5.vraiFaux[question.reponse]));
}

// ---------------------------------------------------------------------------
// Introduction : Nadia et la fiche de l'étude
// ---------------------------------------------------------------------------

function intro() {
  const f = ACTE5.fiche;
  return `${tete(ACTE5.titre, INTERFACE.acte(5))}
    ${replique('nadia', ACTE5.intro)}
    <section class="tableau"><h2>${esc(f.titre)}</h2>
      <dl class="fiche-etude">${f.lignes.map((l) => `<div><dt>${t(l.cle)}</dt><dd>${t(l.texte)}</dd></div>`).join('')}</dl>
    </section>
    <div class="pied"><button type="button" class="btn btn-role btn-plein" data-cmd="casCommencer" data-autofocus>${esc(ACTE5.commencer)}${ico('fleche')}</button></div>`;
}

// ---------------------------------------------------------------------------
// Une question
// ---------------------------------------------------------------------------

/** Les 4 étapes de l'acte : faites (juste ou non), en cours, à venir. Le texte est dans le sous-titre. */
function progression(etat) {
  const { question, reponses } = etat.casReel;
  const items = ACTE5.questions.map((_, i) => {
    const r = reponses[i];
    if (r) return `<li class="${r.juste ? 'juste' : 'fausse'}">${ico(r.juste ? 'coche' : 'croix')}</li>`;
    return `<li class="${i === question ? 'ici' : ''}">${i + 1}</li>`;
  }).join('');
  return `<ol class="etapes-cas" aria-hidden="true">${items}</ol>`;
}

function curseur(etat, question) {
  const c = ACTE5.curseur;
  const v = estimationCourante(etat, question);
  return `<div class="estimation">
      <p class="consigne">${t(ACTE5.consigne.curseur)}</p>
      <label class="etiquette" for="curseur-cas">${esc(question.libelle)}</label>
      <output class="estimation-valeur" for="curseur-cas"><strong data-valeur>${esc(valeurTexte(question, v))}</strong><small data-annees>${esc(annees(question, v))}</small></output>
      <div class="estimation-ligne">
        <button type="button" class="pas-curseur" data-cmd="ajusterEstimation" data-sens="-1" data-focus="moins" aria-label="${esc(c.moins)}" ${v <= question.min ? 'disabled' : ''}><span aria-hidden="true">−</span></button>
        <input id="curseur-cas" type="range" min="${question.min}" max="${question.max}" step="${question.pas}" value="${v}" aria-valuetext="${esc(valeurLue(question, v))}" data-autofocus>
        <button type="button" class="pas-curseur" data-cmd="ajusterEstimation" data-sens="1" data-focus="plus" aria-label="${esc(c.plus)}" ${v >= question.max ? 'disabled' : ''}><span aria-hidden="true">+</span></button>
      </div>
      <div class="reperes-curseur" aria-hidden="true"><span>${esc(valeurTexte(question, question.min))}</span><span>${esc(valeurTexte(question, question.max))}</span></div>
      <button type="button" class="btn btn-role btn-plein" data-cmd="repondreCurseur" data-focus="valider-cas">${ico('coche')}${esc(c.valider)}</button>
    </div>`;
}

/** Barres de comparaison après la révélation : repères, estimation, vrai chiffre. */
function comparaison(question, estimation) {
  const lignes = [
    ...question.reperes.map((r) => ({
      classe: 'repere', texte: r.texte, de: r.de, a: r.a,
      valeur: r.de > 0 ? `${r.de} à ${valeurTexte(question, r.a)}` : valeurTexte(question, r.a),
    })),
    { classe: 'estimation', texte: ACTE5.comparaison.estimation, de: 0, a: estimation, valeur: valeurTexte(question, estimation) },
    { classe: 'reel', texte: question.libelleReponse, de: 0, a: question.reponse, valeur: valeurTexte(question, question.reponse) },
  ];
  const pc = (v) => `${((100 * v) / question.max).toFixed(1)}%`;
  const description = lignes.map((l) => `${l.texte} : ${l.valeur}`).join(', ');
  return `<div class="comparaison" role="img" aria-label="${esc(description)}">${lignes.map((l) => `<div class="comparaison-ligne ${l.classe}">
      <span>${t(l.texte)}</span><strong>${t(l.valeur)}</strong>
      <span class="piste"><i style="margin-left:${pc(l.de)};width:${pc(l.a - l.de)}"></i></span>
    </div>`).join('')}</div>`;
}

function vraiFaux(question, reponse) {
  const boutons = ['vrai', 'faux'].map((v) => {
    let classe = '';
    let marque = '';
    if (reponse && v === question.reponse) { classe = 'juste'; marque = ico('coche'); }
    else if (reponse && v === reponse.valeur) { classe = 'fausse'; marque = ico('croix'); }
    return `<button type="button" class="choix-vf ${classe}" data-cmd="repondreVraiFaux" data-reponse="${v}" aria-pressed="${reponse?.valeur === v}" ${reponse ? 'disabled' : ''}>${marque}<span>${esc(ACTE5.vraiFaux[v])}</span></button>`;
  }).join('');
  return `${reponse ? '' : `<p class="consigne">${t(ACTE5.consigne.vraiFaux)}</p>`}<div class="duo">${boutons}</div>`;
}

function revelation(question, reponse, derniere) {
  return `<section class="revelation-cas" tabindex="-1" data-autofocus data-revelation-cas>
      ${question.type === 'curseur' ? comparaison(question, reponse.valeur) : ''}
      <div class="message ${reponse.juste ? 'message-ok' : 'message-erreur'}">${ico(reponse.juste ? 'coche' : 'croix')}<p>${esc(verdictCasReel(question, reponse))}</p></div>
      ${replique('nadia', question.revelation)}
      <p class="explication">${t(question.explication)}</p>
    </section>
    <div class="pied"><button type="button" class="btn btn-role btn-plein" data-cmd="casSuivant">${esc(derniere ? ACTE5.versRetenir : ACTE5.suivante)}${ico('fleche')}</button></div>`;
}

function questionEcran(etat) {
  const question = questionCasReel(etat);
  const i = etat.casReel.question;
  const n = ACTE5.questions.length;
  const reponse = casReelRevele(etat) ? etat.casReel.reponses[i] : null;
  let corps;
  if (question.type === 'vraiFaux') corps = vraiFaux(question, reponse);
  else corps = reponse ? '' : curseur(etat, question);
  return `${tete(ACTE5.titre, ACTE5.question(i + 1, n))}
    ${progression(etat)}
    <p class="enonce">${t(question.texte)}</p>
    ${corps}
    ${reponse ? revelation(question, reponse, i === n - 1) : ''}`;
}

// ---------------------------------------------------------------------------
// Fin de l'acte : à retenir, référence, débat
// ---------------------------------------------------------------------------

function reference() {
  const r = ACTE5.reference;
  return `<section class="tableau reference"><h2>${esc(r.titre)}</h2>
      <p>${esc(r.auteurs)} (${esc(r.annee)}). ${esc(r.titreArticle)}. <em>${t(r.revue)}</em>, <em>${esc(r.volume)}</em>(${esc(r.numero)}), ${esc(r.pages)}. <a href="${esc(r.doi)}" target="_blank" rel="noopener">${esc(r.doi)}</a></p>
    </section>`;
}

function finEcran(etat) {
  const s = scoreCasReel(etat);
  const points = ACTE5.retenir.points.map((p) => `<li class="${p.type}"><span class="marque">${ico(p.type === 'plus' ? 'coche' : 'alerte')}</span>
      <p><strong>${t(`${p.cle} :`)}</strong> ${t(p.texte)}</p></li>`).join('');
  return `${tete(ACTE5.retenir.titre, ACTE5.titre)}
    <div class="message message-info" role="status">${ico('medaille')}<p>${t(ACTE5.score(s.justes, s.total, s.points))}</p></div>
    <ul class="retenir">${points}</ul>
    ${reference()}
    <section class="tableau"><h2>${esc(ACTE5.debatTitre)}</h2>${replique('nadia', ACTE5.debat)}</section>
    <div class="pied"><button type="button" class="btn btn-role btn-plein" data-cmd="casTerminer" data-autofocus>${esc(ACTE5.terminer)}${ico('fleche')}</button></div>`;
}

// ---------------------------------------------------------------------------
// L'écran
// ---------------------------------------------------------------------------

export const casReel = {
  /** Les données de cet acte sont réelles : la mention en bas d'écran le dit. */
  mention: ACTE5.mention,
  /** Chaque question est un nouvel écran (défilement en haut, focus sur le titre) ; la révélation non. */
  cle: (etat) => `cas-reel|${etat.casReel.etape}|${etat.casReel.question}`,
  vue: (etat) => {
    if (etat.casReel.etape === 'intro') return intro();
    if (etat.casReel.etape === 'fin') return finEcran(etat);
    return questionEcran(etat);
  },
  apres: (racine, etat, { commandes }) => {
    const curseurCas = racine.querySelector('#curseur-cas');
    if (!curseurCas) return null;
    const question = questionCasReel(etat);
    const valeur = racine.querySelector('[data-valeur]');
    const complement = racine.querySelector('[data-annees]');
    const surSaisie = () => {
      const v = Number(curseurCas.value);
      valeur.textContent = valeurTexte(question, v);
      complement.textContent = annees(question, v);
      curseurCas.setAttribute('aria-valuetext', valeurLue(question, v));
    };
    // La valeur est enregistrée dans la partie : recharger la page ne la perd pas
    const surChangement = () => commandes.envoyer({ type: 'ESTIMATION_REGLEE', valeur: Number(curseurCas.value) });
    curseurCas.addEventListener('input', surSaisie);
    curseurCas.addEventListener('change', surChangement);
    return () => {
      curseurCas.removeEventListener('input', surSaisie);
      curseurCas.removeEventListener('change', surChangement);
    };
  },
};
