/**
 * Acte 4 : expérimenter. 4 cycles : parking des obstacles, carte et prédiction, coaching « Trouvez la faille »,
 * semaine simulée, résultat, conclusion tirée des données. Échange des rôles après le cycle 2, crise des lits au cycle 4.
 */

import {
  ACTE4, OBSTACLES_TEXTES, PERSONNAGES, REORGANISER, ETAPES, IDEES, INTERFACE, CARTES_TEXTES, REACTIONS,
  DEUX_APPAREILS, EVENEMENTS_TEXTES, EVENEMENT_ECRAN, VERROUS, BAREME,
} from '../../donnees/contenu.js';
import { EVENEMENTS_SIMULES } from '../../donnees/scenario.js';
import {
  cycleCourant, parking, cartesPourObstacle, bornesPrediction, analyserCible, typeResultat, peutRevenir, effetsCaches,
  changementsMesures, reactionPatient, ecartPrediction, pointsPrediction, attentesPrincipales, ID_REORGANISER,
  evenementsEnAttente, faillesDuCycle, goulots, etapesConclusion, relancesDuVerdict,
} from '../../etat/selecteurs.js';
import { journeeType } from '../../moteur/mesure.js';
import {
  esc, riche, ico, tete, hm, duree, signe, insecable, replique, courbe, majPredictionCourbe, barresPrediction, legendePlan, bouton,
} from '../composants.js';
import { planSVG, animerJournee } from '../plan.js';
import { attentes, postitsObstacles } from '../storyboard.js';

const titreCarte = (id) => (id === ID_REORGANISER ? REORGANISER.titre : CARTES_TEXTES[id].titre);
const teteCycle = (etat, titre = ACTE4.titre) => tete(titre, ACTE4.cycle(cycleCourant(etat).numero));

/** Les questions de relance que le coach a posées en renvoyant l'apprenant (section 23.6). */
export function renvoiCoach(cycle) {
  const relances = cycle.coach.renvoi;
  if (!relances?.length) return '';
  return `<div class="message message-info renvoi" role="status">${ico('bulle')}<div><p><strong>${esc(ACTE4.renvoi)}</strong></p>
    <ul class="relances-voix">${relances.map((r) => `<li>${esc(insecable(r))}</li>`).join('')}</ul></div></div>`;
}

/** Les événements surprise qui pèseront sur la semaine à venir : à prendre en compte dans la prédiction. */
function semaineAVenir(etat) {
  return evenementsEnAttente(etat).filter((ev) => EVENEMENTS_SIMULES.includes(ev.id))
    .map((ev) => `<div class="message message-alerte">${ico('alerte')}<p><strong>${esc(EVENEMENT_ECRAN.pendantLaSemaine(EVENEMENTS_TEXTES[ev.id].titre))}</strong> ${esc(EVENEMENTS_TEXTES[ev.id].texte)}</p></div>`)
    .join('');
}

// ---------------------------------------------------------------------------
// Parking des obstacles
// ---------------------------------------------------------------------------

export const parkingEcran = {
  vue: (etat) => {
    const cycle = cycleCourant(etat);
    const alertes = parking(etat).filter((o) => o.nouveau && o.source !== 'terrain')
      .map((o) => `<div class="message message-alerte" role="status">${ico('alerte')}<p>${esc(o.alerte)}</p></div>`).join('');
    return `${teteCycle(etat)}
      ${alertes}
      ${semaineAVenir(etat)}
      ${renvoiCoach(cycle)}
      <section class="situation" aria-label="${esc(ACTE4.situation)}">
        <div class="ligne"><span class="etiquette">${esc(ACTE4.situation)}</span><strong class="grand">${hm(etat.situation.mediane)}</strong></div>
        <p class="texte-court">${esc(ACTE4.ouCaCoince)}</p>
        ${attentes(etat.situation, 4)}
      </section>
      ${courbe(etat)}
      <h2 class="etiquette">${esc(ACTE4.parking.titre)}</h2>
      <p class="consigne">${riche(ACTE4.parking.consigne)}</p>
      <div class="parking">${postitsObstacles(etat, { boutons: true, choisi: cycle.obstacle })}</div>`;
  },
};

// ---------------------------------------------------------------------------
// Préparation : carte, prédiction, verrou du coach
// ---------------------------------------------------------------------------

function carteExperience(c, choisie) {
  const icone = c.charge?.startsWith('Livré') ? 'horloge' : 'personnes';
  const raison = c.raison === 'dejaEnPlace' ? ACTE4.preparation.dejaEnPlace : c.raison === 'budgetInsuffisant' ? ACTE4.preparation.budgetInsuffisant : '';
  const idee = c.idee ? `<span class="pastille-tag idee">${esc(ACTE4.preparation.ideeDe(PERSONNAGES[IDEES[c.idee].personnage].nom))}</span>` : '';
  return `<button type="button" class="exp" data-cmd="choisirCarte" data-carte="${c.id}" data-focus="carte-${c.id}" aria-pressed="${choisie}" ${!c.jouable && !choisie ? 'disabled' : ''}>
    ${choisie ? `<span class="coche">${ico('coche')}</span>` : ''}
    <span class="exp-titre">${esc(c.titre)}</span>
    ${c.detail ? `<span class="detail">${esc(c.detail)}</span>` : ''}
    ${idee}
    <span class="couts"><span class="cout">${ico('euro')}${c.cout} k€</span><span>${ico(icone)}${esc(c.charge)}</span></span>
    ${raison ? `<span class="raison">${esc(raison)}</span>` : ''}
  </button>`;
}

export const preparation = {
  vue: (etat) => {
    const cycle = cycleCourant(etat);
    const cartes = cartesPourObstacle(etat, cycle.obstacle);
    const b = bornesPrediction(cycle);
    const predite = cycle.prediction !== null;
    const prediction = cycle.prediction ?? b.actuel;
    const p = ACTE4.preparation;
    const demander = etat.mode === 'deux-appareils' ? DEUX_APPAREILS.demanderFeuVert : p.passerAuCoach;

    let bloc = bouton({ cmd: 'solliciterCoach', classe: 'btn btn-role btn-plein role-coach', libelle: demander, raison: VERROUS.carte });
    if (cycle.carte) {
      const curseur = `<div class="prediction ${predite ? '' : 'a-faire'}">
        <label for="curseur-prediction">${esc(p.prediction)}</label>
        <div class="prediction-ligne">
          <output id="valeur-prediction" for="curseur-prediction">${predite ? hm(prediction) : '?'}</output>
          <input id="curseur-prediction" type="range" min="${b.min}" max="${b.max}" step="${b.pas}" value="${prediction}" aria-valuetext="${predite ? hm(prediction) : esc(p.pasEncore)}">
        </div>
        <div class="reperes-curseur" aria-hidden="true"><span>${hm(b.min)}</span><span>${esc(p.repereActuel)} ${hm(b.actuel)}</span></div>
      </div>`;
      const verrou = cycle.coach.feuVert
        ? `<div class="verrou ouvert" role="status">${ico('ouvert')}${esc(p.feuVert)}</div>
           <button type="button" class="btn btn-role btn-plein" data-cmd="lancer" data-autofocus>${ico('play')}${esc(p.lancer)}</button>`
        : `<div class="verrou">${ico('cadenas')}${esc(p.verrou)}</div>
           <p class="note-verrou">${esc(p.noteVerrou)}</p>
           ${bouton({ cmd: 'solliciterCoach', classe: 'btn btn-role btn-plein role-coach', icone: 'bulle', libelle: demander, raison: predite ? null : VERROUS.prediction, attributs: 'data-focus="solliciter"' })}`;
      bloc = `${curseur}${verrou}`;
    }

    return `${teteCycle(etat)}
      ${semaineAVenir(etat)}
      ${renvoiCoach(cycle)}
      ${courbe(etat, { prediction: cycle.carte && predite ? prediction : null, idPrediction: true })}
      <div class="postit choisi"><small>${esc(p.obstacle)}</small>${esc(OBSTACLES_TEXTES[cycle.obstacle].postit)}</div>
      <button type="button" class="btn btn-discret" data-cmd="ouvrirParking">${ico('retour')}${esc(p.changer)}</button>
      <h2 class="etiquette">${esc(p.experience)}</h2>
      <div class="cartes" data-garder-defilement="cartes" role="group" aria-label="${esc(p.experience)}">${cartes.map((c) => carteExperience(c, c.id === cycle.carte)).join('')}</div>
      ${bloc}`;
  },
  apres: (racine, etat, { commandes }) => {
    const curseur = racine.querySelector('#curseur-prediction');
    // La carte choisie reste visible dans le carrousel
    const choisie = racine.querySelector('.exp[aria-pressed="true"]');
    const carrousel = racine.querySelector('.cartes');
    if (choisie && carrousel && !carrousel.dataset.defilementRestaure) {
      carrousel.scrollLeft = Math.max(0, choisie.offsetLeft - carrousel.offsetLeft - 16);
    }
    if (!curseur) return null;
    const sortie = racine.querySelector('#valeur-prediction');
    const surSaisie = () => {
      const minutes = Number(curseur.value);
      sortie.textContent = hm(minutes);
      curseur.setAttribute('aria-valuetext', hm(minutes));
      majPredictionCourbe(racine, minutes);
    };
    const surChangement = () => commandes.envoyer({ type: 'PREDICTION_REGLEE', minutes: Number(curseur.value) });
    curseur.addEventListener('input', surSaisie);
    curseur.addEventListener('change', surChangement);
    return () => {
      curseur.removeEventListener('input', surSaisie);
      curseur.removeEventListener('change', surChangement);
    };
  },
};

// ---------------------------------------------------------------------------
// Coaching « Trouvez la faille » (section 23.6) : les 5 réponses d'un coup, le coach signale les failles
// ---------------------------------------------------------------------------

/** Ce que l'apprenant retient d'un cycle, redit au coaching suivant (réponse 2). */
const leconRetenue = (cycle) => (cycle.conclusion?.decision ? ACTE4.conclusion.decision.retenu[cycle.conclusion.decision] : '');

/** La question n (0 à 4) telle qu'elle se pose à ce cycle, et le repère qui dit quoi vérifier. */
export const texteQuestion = (cycle, i) => (i === 1 && cycle.numero > 1 ? ACTE4.questions[i].texteApresCycle1 : ACTE4.questions[i].texte);
const repereQuestion = (cycle, i) => (i === 1 && cycle.numero > 1 ? ACTE4.questions[i].repereApresCycle1 : ACTE4.questions[i].repere);

/**
 * Les réponses de l'apprenant aux 5 questions, écrites par le jeu à partir de sa partie (affichées au coach, et à
 * l'apprenant à deux appareils). Les faits d'abord, puis la leçon : le coach juge si elle colle aux faits.
 */
export function reponsesApprenant(etat, cycle) {
  const r = ACTE4.reponses;
  const cible = analyserCible(etat.cible.choix);
  const prec = cycle.numero > 1 ? etat.cycles[cycle.numero - 2] : null;
  let situation;
  if (!prec?.semaine) {
    const top = attentesPrincipales(cycle.avant, 1)[0];
    situation = r.situation(hm(cycle.avant.mediane), `${ETAPES[top.cle].toLowerCase()} (${duree(top.valeur)})`);
  } else {
    const lecon = leconRetenue(prec);
    situation = [
      r.retour(hm(prec.avant.mediane), hm(prec.prediction), hm(prec.semaine.resultat.mediane)),
      prec.semaine.perturbee ? r.perturbee : '',
      prec.semaine.o3 ? r.debordement : '',
      lecon ? r.lecon(lecon) : '',
      prec.retour ? r.retourArriere : '',
    ].filter(Boolean).join(' ');
  }
  let obstacle = r.plusieurs;
  if (cycle.carte !== ID_REORGANISER) {
    const source = etat.obstacles[cycle.obstacle]?.source;
    const phrase = { auto: r.obstacleNonVu, emergent: r.obstacleEmergent, crise: r.obstacleCrise }[source] ?? r.obstacleTerrain;
    obstacle = phrase(OBSTACLES_TEXTES[cycle.obstacle].postit);
  }
  return [
    cible?.phrase ?? '',
    situation,
    obstacle,
    r.etape(titreCarte(cycle.carte), hm(cycle.prediction), `${signe(cycle.prediction - cycle.avant.mediane)} min`),
    ACTE4.questions[4].reponse,
  ];
}

/** Les réponses où se voit une faille que le coach a déjà soulevée dans ce cycle (l'apprenant y a répondu). */
function reponsesDejaSoulevees(etat, cycle) {
  const traitees = cycle.coach.traitees ?? [];
  return new Set(faillesDuCycle(etat, cycle).filter((f) => traitees.includes(f.type)).flatMap((f) => f.questions));
}

/** Ce que le verdict dit d'une réponse : faille trouvée, fausse alerte, faille manquée, ou rien. */
function statutReponse(verdict, i) {
  const dans = (types) => verdict.failles.some((f) => types.includes(f.type) && f.questions.includes(i));
  if (verdict.marques.includes(i)) return dans(verdict.trouvees) ? 'trouvee' : 'fausse';
  return dans(verdict.manquees) ? 'manquee' : '';
}

/** Premier temps : le coach lit les 5 réponses et touche celles qui lui semblent fragiles. */
function vueSignalement(etat, cycle, contexte) {
  const c = ACTE4.coach;
  const { marques } = cycle.coach;
  const souleves = reponsesDejaSoulevees(etat, cycle);
  const items = reponsesApprenant(etat, cycle).map((reponse, i) => `<li>
    <button type="button" class="reponse-coach" data-cmd="marquerFaille" data-question="${i}" data-focus="faille-${i}" aria-pressed="${marques.includes(i)}">
      <span class="rc-tete"><span class="rc-num" aria-hidden="true">${i + 1}</span><span class="rc-question">${esc(texteQuestion(cycle, i))}</span></span>
      <span class="rc-reponse">${esc(insecable(reponse))}</span>
      <span class="rc-repere">${ico('loupe')}<span><strong>${esc(c.repere)}</strong> ${esc(repereQuestion(cycle, i))}</span></span>
      ${souleves.has(i) ? `<span class="pastille-tag">${esc(c.dejaSouleve)}</span>` : ''}
      <span class="rc-marque">${ico('alerte')}${esc(c.signalee)}</span>
    </button></li>`).join('');
  const attente = { cle: `coach-${cycle.numero}-${cycle.coach.sollicitations}`, ms: VERROUS.delaisLecture.coach };
  const decision = marques.length
    ? bouton({ cmd: 'coachRenvoyer', libelle: c.renvoyer(marques.length), icone: 'retour', attente })
    : bouton({ cmd: 'coachValider', libelle: c.valider, icone: 'ouvert', attente });
  const solution = cycle.coach.solution
    ? `<div class="message message-alerte" role="status">${ico('alerte')}<p>${esc(c.solutionDonnee(cycle.coach.solution === 'aucune' ? '—' : titreCarte(cycle.coach.solution)))}</p></div>`
    : `<button type="button" class="tentation" data-cmd="solution">${esc(c.solution)}</button>`;
  return `${tete(c.titre(cycle.numero), c.sousTitre)}
    <p class="consigne">${esc(c.consigne)}</p>
    ${cycle.numero === 1 || cycle.numero === 3 ? `<p class="note-verrou">${esc(c.guide(BAREME.coach.failleTrouvee, Math.abs(BAREME.coach.fausseAlerte)))}</p>` : ''}
    <ol class="reponses-coach">${items}</ol>
    <div class="pied">${decision}</div>
    ${contexte?.duo ? `<p class="note-verrou">${esc(c.deuxMains)}</p>` : ''}
    ${solution}`;
}

/** Second temps : le verdict, réponse par réponse, puis les questions à poser à voix haute. */
function vueVerdict(etat, cycle) {
  const c = ACTE4.coach;
  const v = cycle.coach.verdict;
  const B = BAREME.coach;
  const icones = { trouvee: 'coche', fausse: 'alerte', manquee: 'croix' };
  const items = reponsesApprenant(etat, cycle).map((reponse, i) => {
    const s = statutReponse(v, i);
    const puce = s ? `<span class="rc-verdict">${ico(icones[s])}${esc(c.puces[s])}</span>` : '';
    return `<li class="reponse-coach jugee ${s}"><span class="rc-tete"><span class="rc-num" aria-hidden="true">${i + 1}</span><span class="rc-question">${esc(texteQuestion(cycle, i))}</span></span>
      <span class="rc-reponse">${esc(insecable(reponse))}</span>${puce}</li>`;
  }).join('');

  const lignes = [
    ...v.failles.map((f) => (v.trouvees.includes(f.type)
      ? `<li class="trouvee">${ico('coche')}<p><strong>${esc(c.trouvee(B.failleTrouvee))}.</strong> ${esc(insecable(ACTE4.failles[f.type].pourquoi))}</p></li>`
      : `<li class="manquee">${ico('croix')}<p><strong>${esc(c.manquee)}.</strong> ${esc(insecable(ACTE4.failles[f.type].pourquoi))}</p></li>`)),
    ...v.fausses.map((q) => `<li class="fausse">${ico('alerte')}<p><strong>${esc(c.fausseAlerte(signe(B.fausseAlerte)))}.</strong> ${esc(c.tenait(q + 1))}</p></li>`),
  ];
  if (v.decision === 'valider') {
    lignes.push(v.manquees.length
      ? `<li class="manquee">${ico('croix')}<p><strong>${esc(c.validerAvecFaille(signe(B.validerErreur)))}</strong></p></li>`
      : `<li class="trouvee">${ico('coche')}<p><strong>${esc(c.sansFaille(B.validerCorrect))}</strong></p></li>`);
  }
  const relances = v.decision === 'renvoyer' ? relancesDuVerdict(v) : [];
  const aPoser = relances.length
    ? `<section class="a-poser"><h2 class="etiquette">${esc(c.poser(relances.length))}</h2>
        <ul class="relances-voix grand">${relances.map((r) => `<li>${ico('bulle')}${esc(insecable(r))}</li>`).join('')}</ul></section>`
    : '';
  const continuer = bouton({
    cmd: 'verdictVu', libelle: v.decision === 'valider' ? c.continuerValide : c.continuerRenvoi, fin: 'fleche',
    attente: { cle: `verdict-${cycle.numero}-${cycle.coach.sollicitations}`, ms: VERROUS.delaisLecture.relance },
  });
  return `${tete(c.titre(cycle.numero), c.verdict)}
    <ul class="bilan-verdict" role="status">${lignes.join('')}</ul>
    ${aPoser}
    <ol class="reponses-coach">${items}</ol>
    <div class="pied">${continuer}</div>`;
}

export const coach = {
  // Le verdict est un nouvel écran : retour en haut, focus sur le titre
  cle: (etat) => {
    const cycle = cycleCourant(etat);
    return ['coach', cycle.numero, cycle.coach.sollicitations, cycle.coach.verdict ? 'verdict' : 'signalement'].join('|');
  },
  vue: (etat, ui, contexte) => {
    const cycle = cycleCourant(etat);
    return cycle.coach.verdict ? vueVerdict(etat, cycle) : vueSignalement(etat, cycle, contexte);
  },
};

// ---------------------------------------------------------------------------
// Semaine simulée
// ---------------------------------------------------------------------------

export const simulation = {
  /** À deux appareils, le coach regarde aussi la semaine s'animer (son « apres » n'envoie aucune action). */
  animeEnSpectateur: true,
  vue: (etat) => {
    const s = ACTE4.simulation;
    return `${teteCycle(etat, s.titre)}
      <p class="consigne">${esc(s.chapo)}</p>
      <p class="horloge"><span>${esc(s.jour)}</span><strong data-heure>6 h 00</strong></p>
      ${planSVG({ mode: 'simulation', description: INTERFACE.planSimulation })}
      ${legendePlan()}
      <p class="compteurs"><span>${esc(s.presents)} : <strong data-presents>0</strong></span><span>${esc(s.lits)} : <strong data-lits>0</strong></span></p>
      <div class="revelation" data-revelation hidden aria-live="polite"><small>${esc(s.medianeSemaine)}</small><strong data-compteur></strong></div>
      <div class="pied">
        ${cycleCourant(etat).numero > 1 ? `<button type="button" class="btn btn-discret" data-passer>${esc(s.passer)}</button>` : ''}
        <button type="button" class="btn btn-role btn-plein" data-cmd="resultatVu" data-voir hidden>${esc(s.voirResultat)}${ico('fleche')}</button>
      </div>`;
  },
  apres: (racine, etat, { dureeSimulation, reduit }) => {
    const cycle = cycleCourant(etat);
    const s = cycle.semaine;
    const svg = racine.querySelector('svg.plan');
    const echantillons = journeeType(etat.variante, etat.cartesActives, { moral: etat.moral, cycle: cycle.numero, evenement: s.evenementsSimules ?? s.evenement });
    const heure = racine.querySelector('[data-heure]');
    const presents = racine.querySelector('[data-presents]');
    const lits = racine.querySelector('[data-lits]');
    const passer = racine.querySelector('[data-passer]');
    const voir = racine.querySelector('[data-voir]');
    const revelation = racine.querySelector('[data-revelation]');
    const compteur = racine.querySelector('[data-compteur]');
    let minuterie = null;

    const surFin = () => {
      if (passer) passer.hidden = true;
      revelation.hidden = false;
      voir.hidden = false;
      const depart = cycle.avant.mediane;
      const arrivee = s.resultat.mediane;
      if (reduit()) {
        compteur.textContent = hm(arrivee);
        voir.focus();
        return;
      }
      // Compteur qui défile
      const t0 = performance.now();
      const tourner = (t) => {
        const p = Math.min(1, (t - t0) / 1200);
        compteur.textContent = hm(depart + (arrivee - depart) * (1 - (1 - p) ** 3));
        if (p < 1) minuterie = requestAnimationFrame(tourner);
      };
      minuterie = requestAnimationFrame(tourner);
      voir.focus();
    };
    const animation = animerJournee(svg, echantillons, {
      duree: dureeSimulation,
      reduit: reduit(),
      surEchantillon: (e) => {
        heure.textContent = `${Math.floor(e.minute / 60)} h ${String(e.minute % 60).padStart(2, '0')}`;
        presents.textContent = String(e.accueil + e.tri + e.attente + e.box + e.soins + e.resultats + e.imagerie + e.lit + e.sortie);
        lits.textContent = String(e.lit);
      },
      surFin,
    });
    // Au cycle 1, la semaine se regarde en entier (temps minimum, section 23.3) : pas de bouton pour la passer
    passer?.addEventListener('click', () => animation.finir());
    return () => {
      animation.arreter();
      if (minuterie) cancelAnimationFrame(minuterie);
    };
  },
};

// ---------------------------------------------------------------------------
// Résultat
// ---------------------------------------------------------------------------

function libelleMoral(d) {
  const r = ACTE4.resultat;
  if (d.cle === 'idee') return r.moralIdee(PERSONNAGES[IDEES[d.personnage].personnage].nom);
  if (d.cle === 'reorganiser') return r.moralReorganiser;
  if (d.cle === 'arret') return r.moralArret;
  return r.moralCarte;
}

export const resultat = {
  vue: (etat) => {
    const cycle = cycleCourant(etat);
    const s = cycle.semaine;
    const r = ACTE4.resultat;
    const reorg = cycle.carte === ID_REORGANISER;
    const ecart = ecartPrediction(cycle);
    const effets = effetsCaches(etat.variante, cycle);
    const changements = changementsMesures(cycle.avant, s.resultat);
    const reaction = reactionPatient(cycle);
    const classeDelta = (delta) => (delta > 0 ? 'hausse' : 'baisse');
    const moral = s.moralDetails.map((d) => `<li><span>· ${esc(libelleMoral(d))}</span><strong>${signe(d.valeur)}</strong></li>`).join('');

    return `${teteCycle(etat, r.titre)}
      <p class="sous-titre">${esc(titreCarte(cycle.carte))}</p>
      ${s.cibleAtteinte ? `<div class="message message-ok" role="status">${ico('coche')}<p><strong>${esc(r.cibleAtteinte)}</strong></p></div>` : ''}
      ${s.evenement ? `<div class="message message-alerte">${ico('alerte')}<p>${esc(r.arretMaladie)}</p></div>` : ''}
      ${s.perturbee ? `<div class="message message-alerte">${ico('alerte')}<p>${esc(EVENEMENT_ECRAN.semainePerturbee((s.evenements ?? []).filter((id) => EVENEMENTS_SIMULES.includes(id)).map((id) => EVENEMENTS_TEXTES[id].titre.toLowerCase()).join(', ')))}</p></div>` : ''}
      ${barresPrediction(cycle.prediction, s.resultat.mediane)}
      <p class="ecart">${esc(reorg ? r.ecartReorganiser(ecart) : r.ecart(ecart, pointsPrediction(ecart)))}</p>
      ${courbe(etat)}
      <h2 class="etiquette">${esc(r.effets)}</h2>
      ${planSVG({ mode: 'decor', marqueurs: effets.map((e, i) => ({ poste: e.poste, numero: i + 1 })), description: INTERFACE.planResultat })}
      <ol class="liste-effets">${effets.map((e, i) => `<li><span class="num" aria-hidden="true">${i + 1}</span><p>${riche(e.texte)}</p></li>`).join('')}</ol>
      ${reorg ? replique('nadia', REORGANISER.nadia) : ''}
      ${changements.length ? `<h2 class="etiquette">${esc(r.mesures)}</h2>
        <ul class="variations">${changements.map((m) => `<li><span>${esc(ETAPES[m.cle])}</span><strong class="${classeDelta(m.delta)}">${duree(m.avant)} → ${duree(m.apres)}</strong></li>`).join('')}</ul>` : ''}
      <ul class="variations">
        <li><span>${esc(r.moral)}</span><strong>${s.moralAvant} → ${s.moralApres}</strong></li>
        ${moral}
        <li><span>${esc(r.budget)}</span><strong>${s.budgetAvant} → ${s.budgetApres} k€</strong></li>
      </ul>
      ${replique(reaction.personnage, reaction.texte)}
      ${cycle.obstacle === 'O6' ? `<div class="message message-info">${ico('alerte')}<p>${riche(ACTE4.crise.message)}</p></div>` : ''}
      <div class="pied">${bouton({ cmd: 'conclure', libelle: r.conclure, fin: 'fleche', attente: { cle: `resultat-${cycle.numero}`, ms: VERROUS.delaisLecture.resultat } })}</div>`;
  },
};

// ---------------------------------------------------------------------------
// Conclusion et retour en arrière
// ---------------------------------------------------------------------------

/** Question 1 : où est le goulot maintenant ? Un tableau avant / après, dont chaque ligne se touche. */
function questionGoulot(cycle) {
  const g = ACTE4.conclusion.goulot;
  const choix = cycle.conclusion;
  const lignes = etapesConclusion(cycle);
  const justes = goulots(cycle.semaine.resultat);
  const max = Math.max(...lignes.flatMap((l) => [l.avant, l.apres]), 1);
  const rangees = lignes.map((l) => {
    let classe = '';
    if (choix && justes.includes(l.cle)) classe = 'juste';
    else if (choix?.goulot === l.cle) classe = 'fausse';
    const delta = l.apres - l.avant;
    const sens = delta <= -3 ? 'baisse' : delta >= 3 ? 'hausse' : '';
    return `<button type="button" class="tg-ligne ${classe}" data-cmd="choisirGoulot" data-etape="${l.cle}" data-focus="goulot-${l.cle}" aria-pressed="${choix?.goulot === l.cle}" ${choix ? 'disabled' : ''}>
      <span class="tg-etape">${classe === 'juste' ? ico('coche') : classe === 'fausse' ? ico('croix') : ''}${esc(ETAPES[l.cle])}</span>
      <span class="tg-avant">${duree(l.avant)}</span>
      <span class="tg-apres ${sens}"><span class="tg-barre" style="--p: ${(l.apres / max).toFixed(3)}" aria-hidden="true"></span><strong>${duree(l.apres)}</strong></span>
    </button>`;
  }).join('');
  let retour = '';
  if (choix) {
    const avant = goulots(cycle.avant)[0];
    retour = choix.goulotJuste
      ? `<div class="message message-ok" role="status">${ico('coche')}<p>${esc(justes.includes(avant) ? g.inchange(ETAPES[avant]) : g.deplace(ETAPES[avant], ETAPES[choix.goulot]))} <strong>${esc(g.points(BAREME.conclusion.goulot))}</strong></p></div>`
      : `<div class="message message-erreur" role="status">${ico('croix')}<p>${esc(g.faux(ETAPES[justes[0]]))}</p></div>`;
  }
  const [cEtape, cAvant, cApres] = g.colonnes;
  return `<section class="question-conclusion" aria-labelledby="q-goulot">
    <h2 class="etiquette" id="q-goulot"><span class="rc-num" aria-hidden="true">1</span>${esc(g.question)}</h2>
    ${choix ? '' : `<p class="consigne">${esc(g.consigne)}</p>`}
    <div class="tableau-goulot" role="group" aria-labelledby="q-goulot">
      <div class="tg-entete" aria-hidden="true"><span>${esc(cEtape)}</span><span>${esc(cAvant)}</span><span>${esc(cApres)}</span></div>
      ${rangees}
    </div>
    ${choix ? '' : `<p class="note-verrou">${esc(g.horsLit)}</p>`}
    ${retour}
  </section>`;
}

/** Question 2 : garder, ajuster ou abandonner l'expérience ? (après le goulot) */
function questionDecision(cycle) {
  const d = ACTE4.conclusion.decision;
  const choix = cycle.conclusion;
  if (!choix) return '';
  const decidee = choix.decision;
  const options = ['garder', 'ajuster', 'abandonner'].map((id) => {
    let classe = '';
    let icone = 'fleche';
    if (decidee === id) { classe = choix.decisionJuste ? 'juste' : 'fausse'; icone = choix.decisionJuste ? 'coche' : 'croix'; }
    const o = d.options[id];
    return `<button type="button" class="choix-conclusion ${classe}" data-cmd="choisirDecision" data-decision="${id}" data-focus="decision-${id}" ${decidee ? 'disabled' : ''}>
      ${ico(icone)}<span><strong>${esc(o.titre)}</strong><small>${esc(o.aide)}</small></span></button>`;
  }).join('');
  let retour = '';
  if (decidee) {
    const explication = ACTE4.conclusion.explications[typeResultat(cycle)];
    retour = choix.decisionJuste
      ? `<div class="message message-ok" role="status">${ico('coche')}<p><strong>${esc(d.bien)}</strong> ${esc(explication)} <strong>${esc(ACTE4.conclusion.goulot.points(BAREME.conclusion.decision))}</strong></p></div>`
      : `<div class="message message-erreur" role="status">${ico('croix')}<p><strong>${esc(d.pasCa)}</strong> ${esc(explication)}</p></div>`;
  }
  return `<section class="question-conclusion" aria-labelledby="q-decision">
    <h2 class="etiquette" id="q-decision"><span class="rc-num" aria-hidden="true">2</span>${esc(d.question)}</h2>
    ${decidee ? '' : `<p class="consigne">${esc(d.consigne)}</p>`}
    <div class="choix-conclusions">${options}</div>
    ${retour}
  </section>`;
}

export const conclusion = {
  vue: (etat) => {
    const cycle = cycleCourant(etat);
    const c = ACTE4.conclusion;
    const decidee = Boolean(cycle.conclusion?.decision);
    let arriere = '';
    if (decidee && peutRevenir(cycle)) {
      arriere = `<section class="tableau"><p>${esc(ACTE4.retour.texte)}</p>
        <button type="button" class="btn btn-contour" data-cmd="revenir">${ico('retour')}${esc(ACTE4.retour.bouton)}</button></section>`;
    } else if (cycle.retour) {
      arriere = `<div class="message message-ok" role="status">${ico('retour')}<p>${esc(ACTE4.retour.fait)}</p></div>`;
    }
    const suivant = bouton({
      cmd: 'cycleSuivant', libelle: cycle.numero === 4 ? c.terminer : c.suivant, fin: 'fleche',
      raison: decidee ? null : VERROUS.conclusion, attributs: decidee ? 'data-autofocus' : '',
    });
    return `${teteCycle(etat, c.titre)}
      <p class="ecart">${esc(ACTE4.reponses.retour(hm(cycle.avant.mediane), hm(cycle.prediction), hm(cycle.semaine.resultat.mediane)))}</p>
      ${questionGoulot(cycle)}
      ${questionDecision(cycle)}
      ${arriere}
      <div class="pied">${suivant}</div>`;
  },
};

// ---------------------------------------------------------------------------
// Crise des lits (avant le cycle 4)
// ---------------------------------------------------------------------------

export const crise = {
  plein: true,
  vue: (etat) => {
    const c = ACTE4.crise;
    return `<div class="rideau crise">
      <p class="numero">${esc(ACTE4.cycle(4))}</p>
      <h1 tabindex="-1" data-titre>${esc(c.titre)}</h1>
      <p class="sous">${esc(c.texte)}</p>
      <p class="sous">${esc(c.avantApres(hm(etat.crise.avant.mediane), hm(etat.crise.apres.mediane)))}</p>
      ${replique(REACTIONS.lits[0].personnage, REACTIONS.lits[0].texte)}
      <button type="button" class="btn" data-cmd="criseVue" data-autofocus>${esc(c.bouton)}${ico('fleche')}</button>
    </div>`;
  },
};
