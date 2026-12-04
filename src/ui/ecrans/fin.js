/**
 * Fin de la partie (après l'acte 5) : score sur 3 axes, rang et défi collectif (avec un écran animateur, provisoires
 * tant que d'autres binômes jouent), profil, badges, storyboard, durées de la partie.
 */

import { BILAN, ACTES, VARIANTES_TEXTES, ACTE4, RATTRAPAGE, DEFIS_ECLAIR, MASCOTTE } from '../../donnees/contenu.js';
import { calculerScore, badges as calculerBadges, profil as calculerProfil, defisEclair } from '../../etat/selecteurs.js';
import { esc, riche, ico, tete, mmss, duree, insecable } from '../composants.js';
import { storyboard } from '../storyboard.js';
import { celebrer, idPartie } from '../confettis.js';
import { mascotteEnScene } from '../mascotte.js';
import { compterNombres } from '../effets.js';

/** Les 8 défis éclair de la partie, réussis ou non (section 23.10). */
function defis(etat, reussis) {
  const D = DEFIS_ECLAIR;
  const items = defisEclair(etat).map((d) => `<li class="${d.resultat ? 'reussi' : 'rate'}">${ico(d.resultat ? 'coche' : 'croix')}<span>${esc(insecable(D.liste[d.id]))}</span></li>`).join('');
  return `<section class="tableau defis-fin"><h2>${esc(D.bilan(reussis, defisEclair(etat).length))}</h2><ul>${items}</ul></section>`;
}

/**
 * Le bilan de la salle, écrit par l'écran animateur. MODIFIÉ le 04/12/2026 (section 24.5) : il est écrit dès le
 * lancement de la partie, et reste provisoire tant que d'autres binômes jouent.
 */
function bilanSalle(etat, salle) {
  if (!salle) return `<p class="note">${esc(BILAN.sansSalle)}</p>`;
  if (!etat.code) return `<p class="note">${esc(BILAN.partieInvisible)}</p>`;
  if (!salle.bilan) return `<p class="note" role="status">${esc(BILAN.attenteBilan)}</p>`;
  const b = BILAN.collectif;
  const { classement, collectif } = salle.bilan;
  const rang = classement.findIndex((x) => x.code === etat.code) + 1;
  const provisoire = classement.some((x) => !x.fini && x.code !== etat.code);
  const defi = (collectif.reussi ? b.defiReussi : b.defiRate)(duree(collectif.gagne), duree(collectif.objectif));
  return `<section class="tableau bilan-salle" role="status"><h2>${esc(b.titre)}</h2>
    ${rang ? `<p class="rang-salle">${ico('medaille')}${esc(b.rang(rang, classement.length))}</p>` : ''}
    ${provisoire ? `<p class="note">${esc(BILAN.provisoire)}</p>` : ''}
    <div class="message ${collectif.reussi ? 'message-ok' : 'message-info'}">${ico(collectif.reussi ? 'coche' : 'personnes')}<p>${esc(defi)}</p></div>
  </section>`;
}

function axe(cle, valeur) {
  const a = BILAN.axes[cle];
  return `<div class="axe">
    <div class="ligne"><strong>${esc(a.titre)}</strong><span class="valeur" aria-hidden="true" data-compter="${valeur}">${valeur}</span></div>
    <span class="piste" role="img" aria-label="${esc(`${a.titre} : ${valeur} sur 100`)}"><i style="width:${valeur}%"></i></span>
    <small>${esc(a.detail)}</small>
  </div>`;
}

/** Actes terminés par le jeu parce que le binôme était en retard sur la salle. */
const actesRattrapes = (etat) => (etat.rattrapages ?? []).map((r) => r.acte);

function durees(etat) {
  const rattrapes = actesRattrapes(etat);
  const lignes = [0, 1, 2, 3, 4, 5].map((acte) => {
    const tranche = etat.chrono.journal.find((j) => j.acte === acte);
    const reel = tranche ? tranche.fin - tranche.debut : null;
    return { acte, cible: ACTES[acte].duree * 60000, reel, rattrape: rattrapes.includes(acte) };
  });
  const total = lignes.reduce((s, l) => s + (l.reel ?? 0), 0);
  const cibleTotale = lignes.reduce((s, l) => s + l.cible, 0);
  const d = BILAN.durees;
  return `<section class="tableau"><h2>${esc(d.titre)}</h2>
    <table class="table-sb"><thead><tr><th scope="col"></th><th scope="col">${esc(d.cible)}</th><th scope="col">${esc(d.reel)}</th></tr></thead>
    <tbody>${lignes.map((l) => `<tr><td>${esc(ACTES[l.acte].titre)}</td><td class="chiffre">${mmss(l.cible)}</td><td class="chiffre">${l.reel === null ? '–' : mmss(l.reel)}${l.rattrape ? `<br><small>${esc(RATTRAPAGE.duree)}</small>` : ''}</td></tr>`).join('')}
    <tr><td><strong>${esc(d.total)}</strong></td><td class="chiffre"><strong>${mmss(cibleTotale)}</strong></td><td class="chiffre"><strong>${mmss(total)}</strong></td></tr></tbody></table>
  </section>`;
}

export const fin = {
  vue: (etat, ui, { salle = null } = {}) => {
    const score = calculerScore(etat);
    const obtenus = calculerBadges(etat, score);
    const p = BILAN.profils[calculerProfil(score)];
    const variante = VARIANTES_TEXTES[etat.variante];
    const listeBadges = BILAN.badges.liste.map((b) => {
      const ok = obtenus[b.id];
      const condition = b.indisponible ? `${b.condition} (${b.indisponible})` : b.condition;
      return `<li class="badge ${ok ? 'obtenu' : ''}"><span class="medaille">${ico(ok ? 'medaille' : 'cadenas')}</span><span><strong>${esc(b.titre)}</strong>${esc(condition)}</span></li>`;
    }).join('');
    const casReel = score.casReel.repondues
      ? `<p class="note">${esc(BILAN.casReel(score.casReel.justes, score.casReel.total, score.casReel.points))}</p>`
      : '';
    const rattrapes = actesRattrapes(etat);
    const retard = rattrapes.length ? `<p class="note">${esc(RATTRAPAGE.termine(rattrapes))} ${esc(RATTRAPAGE.sansPoints)}</p>` : '';
    return `${tete(BILAN.titre, ACTES.bilan.titre)}
      <p class="consigne">${esc(BILAN.chapo)}</p>
      <div class="score-total" role="img" aria-label="${esc(`${BILAN.total} : ${score.total} sur 100`)}"><strong data-compter="${score.total}">${score.total}</strong><span>/ 100</span></div>
      <div class="axes">${axe('resultat', score.axes.resultat)}${axe('apprentissage', score.axes.apprentissage)}${axe('rigueur', score.axes.rigueur)}</div>
      ${mascotteEnScene(score.total >= 50 ? 'fete' : 'joie', MASCOTTE.fin, { classe: 'mascotte-fin' })}
      ${defis(etat, score.eclairs)}
      ${casReel}
      ${retard}
      ${bilanSalle(etat, salle)}
      <div class="profil"><strong>${esc(p.titre)}</strong><p>${esc(p.texte)}</p></div>
      <h2 class="etiquette">${esc(BILAN.badges.titre)}</h2>
      <ul class="badges">${listeBadges}</ul>
      <section class="tableau"><h2>${esc(BILAN.variante(etat.variante, variante.nom))}</h2><p>${riche(variante.lecon)}</p></section>
      <h2 class="etiquette">${esc(BILAN.storyboard)}</h2>
      ${storyboard(etat)}
      <section class="tableau"><h2>${esc(BILAN.neMontrePas.titre)}</h2>
        <div class="message message-info">${ico('alerte')}<p>${riche(ACTE4.crise.message)}</p></div>
        <ol class="liste-points">${BILAN.neMontrePas.points.map((t) => `<li>${riche(t)}</li>`).join('')}</ol>
      </section>
      ${durees(etat)}
      <div class="pied"><button type="button" class="btn btn-role btn-plein" data-cmd="recommencer">${ico('retour')}${esc(BILAN.rejouer)}</button></div>`;
  },
  // Confettis à l'arrivée sur le bilan, si au moins un badge est obtenu (une fois par partie). Les scores défilent
  // de 0 à leur valeur à la première arrivée seulement : le bilan se redessine quand le bilan de la salle arrive.
  apres: (racine, etat, { reduit, ui }) => {
    if (Object.values(calculerBadges(etat)).some(Boolean)) celebrer(`${idPartie(etat)}|fin`, { reduit: reduit() });
    if (ui.scoresComptes === idPartie(etat)) return null;
    ui.scoresComptes = idPartie(etat);
    if (!reduit()) racine.querySelector('.axes')?.classList.add('anime');
    return compterNombres(racine, { reduit: reduit() });
  },
};
