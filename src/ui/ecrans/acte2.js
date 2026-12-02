/**
 * Acte 2 : aller voir. 6 jetons, 6 postes ; observer ou interviewer ; trier chaque carte en fait ou opinion.
 */

import { ACTE2, ACTE4, ACTES, PERSONNAGES, IDEES, INTERFACE, VERROUS } from '../../donnees/contenu.js';
import { poste, infoAction, trisJustes, postesVisites } from '../../etat/selecteurs.js';
import { esc, riche, ico, avatar, tete, hm, postit, legendePlan, bouton } from '../composants.js';
import { planSVG } from '../plan.js';
import { mesuresCollectees, ideesTerrain } from '../storyboard.js';

function jetons(n) {
  const liste = Array.from({ length: ACTE2.jetons }, (_, i) => `<span class="jeton ${i >= n ? 'use' : ''}">${ico('oeil')}</span>`).join('');
  return `<div class="jetons" role="img" aria-label="${esc(ACTE2.jetonsRestants(n))}">${liste}</div>`;
}

function teteFeuille(etat, idPoste, fermable) {
  const p = poste(etat.variante, idPoste);
  const perso = PERSONNAGES[p.personnage];
  const fermer = fermable ? `<button type="button" class="btn btn-discret fermer" data-cmd="fermerPoste" aria-label="${esc(INTERFACE.fermer)}">${ico('croix')}</button>` : '';
  return `<div class="feuille-tete">${avatar(p.personnage)}<div><h2>${esc(p.nom)}</h2><p>${esc(perso.nom)}, ${esc(perso.fonction)}</p></div>${fermer}</div>`;
}

function feuillePoste(etat, ui) {
  const t = etat.terrain;
  const id = t.poste;
  const p = poste(etat.variante, id);
  const f = t.faits[id] ?? { observer: false, interview: null };
  const sansJeton = t.jetons <= 0;
  const interviewe = f.interview !== null && f.interview !== undefined;
  const detailObs = f.observer ? ACTE2.dejaObserve : sansJeton ? ACTE2.plusDeJeton : ACTE2.observer.detail;
  const detailInt = interviewe ? ACTE2.dejaInterviewe : sansJeton ? ACTE2.plusDeJeton : ACTE2.interviewer.detail;
  const questions = ui.questionsPoste === id && !interviewe && !sansJeton
    ? `<p class="etiquette">${esc(ACTE2.choisirQuestion)}</p><div class="questions-interview">${p.interviews.map((q, i) => `<button type="button" class="btn" data-cmd="poserQuestion" data-poste="${id}" data-question="${i}" ${i === 0 ? 'data-autofocus' : ''}>${ico('bulle')}« ${esc(q.question)} »</button>`).join('')}</div>`
    : '';
  return `<section class="feuille" aria-label="${esc(p.nom)}">
    ${teteFeuille(etat, id, true)}
    <div class="choix-action">
      <button type="button" class="btn btn-role" data-cmd="observer" data-poste="${id}" data-focus="observer" ${f.observer || sansJeton ? 'disabled' : 'data-autofocus'}>${ico('oeil')}${esc(ACTE2.observer.titre)}<small>${esc(detailObs)}</small></button>
      <button type="button" class="btn btn-contour" data-cmd="interviewer" data-poste="${id}" data-focus="interviewer" aria-expanded="${ui.questionsPoste === id}" ${interviewe || sansJeton ? 'disabled' : ''}>${ico('bulle')}${esc(ACTE2.interviewer.titre)}<small>${esc(detailInt)}</small></button>
    </div>
    ${questions}
  </section>`;
}

/** Ce que l'action en cours a apporté de nouveau : obstacles repérés et idée débloquée. */
function decouvertes(etat, info) {
  const precedents = etat.terrain.tris.slice(0, -1).map((x) => infoAction(etat.variante, x));
  const dejaVus = new Set(precedents.flatMap((x) => x.revele));
  const ideesAvant = new Set(precedents.map((x) => x.idee).filter(Boolean));
  const obstacles = info.revele.filter((id) => !dejaVus.has(id) && etat.obstacles[id]);
  const idee = info.idee && !ideesAvant.has(info.idee) ? IDEES[info.idee] : null;
  if (!obstacles.length && !idee) return '';
  return `<div class="gains">
    ${obstacles.map((id) => postit(id, { classe: 'gris', etiquette: esc(ACTE2.obstacleRepere) })).join('')}
    ${idee ? `<span class="pastille-tag idee">${esc(ACTE2.ideeDebloquee)} : ${esc(idee.titre)} (${esc(PERSONNAGES[idee.personnage].nom)})</span>` : ''}
  </div>`;
}

function feuilleCarte(etat) {
  const c = etat.terrain.carte;
  const info = infoAction(etat.variante, c);
  const auteur = `${PERSONNAGES[info.auteur].nom}${info.precision ? `, ${info.precision}` : ''}`;
  const mesure = c.type === 'observer'
    ? `<p class="mesure"><strong>${esc(info.mesure.valeur)}</strong><span>${esc(info.mesure.libelle)}</span></p><p class="texte-mesure">${riche(info.texte)}</p>`
    : '';
  const question = c.type === 'interview' ? `<p class="question-posee">« ${esc(info.question)} »</p>` : '';
  const citation = `<figure class="citation" ${c.reponse ? '' : 'tabindex="0" aria-describedby="consigne-glisse"'}>${question}<blockquote>« ${esc(info.citation)} »</blockquote><figcaption>${esc(auteur)}.${c.reponse ? '' : ` ${esc(ACTE2.faitOuOpinion)}`}</figcaption></figure>`;

  if (!c.reponse) {
    return `<section class="feuille" aria-label="${esc(poste(etat.variante, c.poste).nom)}">
      ${teteFeuille(etat, c.poste, false)}
      ${mesure}
      <div class="pile" data-glisse>${citation}</div>
      <div class="indices-glisse" aria-hidden="true"><span>${esc(ACTE2.indiceGauche)}</span><span>${esc(ACTE2.indiceDroite)}</span></div>
      <p id="consigne-glisse" class="visuellement-cache">${esc(ACTE2.glisser)}</p>
      <div class="duo">
        <button type="button" class="btn" data-cmd="trier" data-reponse="fait" data-autofocus>${esc(ACTE2.boutonFait)}</button>
        <button type="button" class="btn" data-cmd="trier" data-reponse="opinion">${esc(ACTE2.boutonOpinion)}</button>
      </div>
    </section>`;
  }

  const juste = etat.terrain.tris[etat.terrain.tris.length - 1].juste;
  const bonne = info.reponse === 'fait' ? ACTE2.estUnFait : ACTE2.estUneOpinion;
  const titre = `${juste ? ACTE2.bienVu : ACTE2.rate} : ${bonne}${info.nuance ? `, ${info.nuance}` : ''}.`;
  return `<section class="feuille" aria-label="${esc(poste(etat.variante, c.poste).nom)}">
    ${teteFeuille(etat, c.poste, false)}
    ${mesure}
    <div class="pile">${citation}</div>
    <div class="verdict ${juste ? 'juste' : 'faux'}" role="status">
      <strong class="titre-verdict">${ico(juste ? 'coche' : 'croix')}${esc(titre)}</strong>
      <p>${riche(info.explication)}</p>
    </div>
    ${decouvertes(etat, info)}
    <button type="button" class="btn btn-role btn-plein" data-cmd="ranger" data-autofocus>${esc(ACTE2.continuer)}${ico('fleche')}</button>
  </section>`;
}

export const terrain = {
  vue: (etat, ui) => {
    const t = etat.terrain;
    let feuille = `<p class="texte-court">${esc(ACTE2.toucherPoste)}</p>`;
    if (t.carte) feuille = feuilleCarte(etat);
    else if (t.poste) feuille = feuillePoste(etat, ui);
    const fini = t.jetons === 0 && !t.carte;
    // Temps minimum (section 23.3) : on ne finit pas la visite avant d'avoir vu quelques postes
    const vus = postesVisites(etat);
    const pied = t.carte ? '' : `<div class="pied">${fini
      ? `<button type="button" class="btn btn-role btn-plein" data-cmd="terminerVisite" data-autofocus>${esc(ACTE2.voirSituation)}${ico('fleche')}</button>`
      : bouton({ cmd: 'terminerVisite', classe: 'btn btn-discret', libelle: ACTE2.terminer, raison: vus < VERROUS.postesMin ? VERROUS.postesMinimum(vus, VERROUS.postesMin) : null })}</div>`;
    // À deux appareils, les relances s'affichent sur l'écran du coach (ecrans/attente.js), pas chez l'apprenant
    const relance = ACTE2.relancesCoach[t.tris.length % ACTE2.relancesCoach.length];
    const coinCoach = etat.mode === 'deux-appareils'
      ? ''
      : `<aside class="coin-coach role-coach">${ico('bulle')}<p><strong>${esc(ACTE2.coteCoach)}</strong>${esc(relance)}</p></aside>`;
    return `<div class="tete-ecran"><h1 class="titre-ecran" tabindex="-1" data-titre>${esc(ACTE2.titre)}</h1>${jetons(t.jetons)}</div>
      <p class="consigne">${riche(ACTE2.consigne)}</p>
      ${planSVG({ mode: 'terrain', faits: t.faits, posteActif: t.carte ? t.carte.poste : t.poste, description: ACTE2.planDescription })}
      ${legendePlan({ parcours: true })}
      ${feuille}
      ${coinCoach}
      ${pied}`;
  },
  apres: (racine, etat, { commandes, ui }) => {
    // Quand la fiche du poste change, on la fait apparaître à l'écran (utile sur téléphone)
    const t = etat.terrain;
    const cleFeuille = `${t.poste}|${t.carte?.poste}|${t.carte?.reponse}|${ui.questionsPoste}`;
    if (cleFeuille !== ui.feuilleVue) {
      if (ui.feuilleVue !== undefined) racine.querySelector('.feuille')?.scrollIntoView({ block: 'nearest' });
      ui.feuilleVue = cleFeuille;
    }

    // Balayage gauche (fait) / droite (opinion), avec les flèches du clavier en équivalent
    const carte = racine.querySelector('[data-glisse] .citation');
    if (!carte) return null;
    let x0 = null;
    let dx = 0;
    const trier = (reponse) => commandes.envoyer({ type: 'CARTE_TRIEE', reponse });
    const bas = (e) => {
      x0 = e.clientX;
      dx = 0;
      carte.setPointerCapture?.(e.pointerId);
      carte.classList.add('glisse');
    };
    const bouge = (e) => {
      if (x0 === null) return;
      dx = e.clientX - x0;
      carte.style.transform = `translateX(${dx}px) rotate(${dx / 22}deg)`;
    };
    const haut = () => {
      if (x0 === null) return;
      x0 = null;
      carte.classList.remove('glisse');
      if (Math.abs(dx) > 90) trier(dx < 0 ? 'fait' : 'opinion');
      else carte.style.transform = '';
    };
    const clavier = (e) => {
      if (e.key === 'ArrowLeft') trier('fait');
      if (e.key === 'ArrowRight') trier('opinion');
    };
    carte.addEventListener('pointerdown', bas);
    carte.addEventListener('pointermove', bouge);
    carte.addEventListener('pointerup', haut);
    carte.addEventListener('pointercancel', haut);
    carte.addEventListener('keydown', clavier);
    return null;
  },
};

export const bilan = {
  vue: (etat) => {
    const t = etat.terrain;
    const mesures = mesuresCollectees(etat);
    const obstacles = Object.keys(etat.obstacles);
    return `${tete(ACTE2.bilan.titre, ACTES[2].titre)}
      <p class="consigne">${esc(ACTE2.bilan.chapo)}</p>
      <section class="tableau"><h2>${esc(INTERFACE.storyboardSections.defi)}</h2><p>${esc(INTERFACE.storyboardSections.defiTexte)}</p></section>
      <section class="tableau"><h2>${esc(ACTE2.bilan.mesures)}</h2>
        <p>${esc(ACTE4.courbe.titre)} : <strong>${hm(etat.depart.mediane)}</strong></p>
        ${mesures.length ? `<ul class="liste-mesures">${mesures.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>` : `<p class="texte-court">${esc(ACTE2.bilan.aucuneMesure)}</p>`}
      </section>
      <section class="tableau"><h2>${esc(ACTE2.bilan.obstacles)}</h2>
        ${obstacles.length ? `<div class="postits-ligne">${obstacles.map((id) => postit(id, { classe: 'gris', etiquette: esc(ACTE4.parking.aConfirmer) })).join('')}</div>` : `<p class="texte-court">${esc(ACTE2.bilan.aucunObstacle)}</p>`}
      </section>
      ${t.idees.length ? `<section class="tableau"><h2>${esc(ACTE2.bilan.idees)}</h2><div class="gains">${ideesTerrain(etat)}</div></section>` : ''}
      <p class="texte-court">${esc(ACTE2.bilan.tri(trisJustes(etat), t.tris.length))}</p>
      <div class="pied"><button type="button" class="btn btn-role btn-plein" data-cmd="bilanVu" data-autofocus>${esc(ACTE2.bilan.continuer)}${ico('fleche')}</button></div>`;
  },
};
