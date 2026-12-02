/**
 * Acte 5 : le cas réel. Le binôme joue ensemble, sans rôles, sur une vraie étude (Boyce et al., 2019).
 * « Lire, puis répondre » (cahier des charges, section 23.8) : pour chacune des 4 questions, un extrait de l'article
 * (traduit et résumé, avec ses pages), puis 3 conclusions possibles, qui s'ouvrent après un temps de lecture.
 * Ensuite, ce qu'on en retient et la référence complète. Textes et chiffres : bible (section 10), via contenu.js.
 */

import { ACTE5, BAREME, INTERFACE, VERROUS } from '../../donnees/contenu.js';
import { questionCasReel, casReelRevele, scoreCasReel } from '../../etat/selecteurs.js';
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
  .replace(/(\d) (?=\d{3}\b)/g, `$1${INSECABLE}`)
  .replace(/C\. difficile/g, `C.${INSECABLE}difficile`);
const t = (texte) => esc(typo(texte));
const replique = (id, texte) => repliqueBrute(id, typo(texte));

/** Le verdict d'une réponse : points gagnés ou non (aussi annoncé aux lecteurs d'écran). */
export function verdictCasReel(question, reponse) {
  const p = ACTE5.points;
  return typo(reponse.juste ? `${p.juste} ${p.gagnes(BAREME.casReel.points)}` : p.faux);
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

/** L'extrait de l'article, avec ses pages : à lire avant de répondre. */
function extrait(question) {
  const x = ACTE5.extrait;
  return `<figure class="extrait">
      <p class="extrait-titre">${ico('loupe')}${esc(x.titre)}</p>
      <blockquote><p>${t(question.extrait.texte)}</p></blockquote>
      <figcaption>${t(x.source(question.extrait.pages))}</figcaption>
    </figure>`;
}

/**
 * Les 3 conclusions possibles. Avant la réponse, elles s'ouvrent après le temps de lecture de l'extrait (compté
 * depuis l'arrivée sur la question, app.js armerAttentes). Après, la bonne est en vert, le choix faux en rouge.
 */
function options(etat, question, reponse) {
  const i = etat.casReel.question;
  const boutons = question.options.map((texte, k) => {
    let classe = '';
    let icone = 'fleche';
    if (reponse && k === question.reponse) { classe = 'juste'; icone = 'coche'; }
    else if (reponse && k === reponse.valeur) { classe = 'fausse'; icone = 'croix'; }
    const attente = reponse ? 'disabled' : `aria-disabled="true" data-attente="${VERROUS.delaisLecture.extrait}" data-attente-cle="extrait-${i}-${k}"`;
    return `<button type="button" class="choix-conclusion choix-cas ${classe}" data-cmd="repondreChoix" data-reponse="${k}" data-focus="choix-${k}" ${attente}>
      ${ico(icone)}<span>${t(texte)}</span></button>`;
  }).join('');
  return `${reponse ? '' : `<p class="consigne">${t(ACTE5.consigne.choix)}</p>`}
    <div class="choix-conclusions">${boutons}</div>
    ${reponse ? '' : `<p class="note-verrou" data-note-lecture>${t(ACTE5.extrait.lire)}</p>`}`;
}

function revelation(question, reponse, derniere) {
  return `<section class="revelation-cas" tabindex="-1" data-autofocus data-revelation-cas>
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
  return `${tete(ACTE5.titre, ACTE5.question(i + 1, n))}
    ${progression(etat)}
    ${extrait(question)}
    <h2 class="enonce">${t(question.texte)}</h2>
    ${options(etat, question, reponse)}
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
  apres: (racine) => {
    // La note « Lisez l'extrait » disparaît quand les réponses s'ouvrent
    const note = racine.querySelector('[data-note-lecture]');
    const option = racine.querySelector('.choix-cas[data-attente]');
    if (!note || !option) return null;
    const observateur = new MutationObserver(() => {
      if (option.getAttribute('aria-disabled') !== 'true') note.hidden = true;
    });
    observateur.observe(option, { attributes: true, attributeFilter: ['aria-disabled'] });
    if (option.getAttribute('aria-disabled') !== 'true') note.hidden = true;
    return () => observateur.disconnect();
  },
};
