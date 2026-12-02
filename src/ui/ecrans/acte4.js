/**
 * Acte 4 : expérimenter. 4 cycles : parking des obstacles, carte et prédiction, coaching avec verrou,
 * semaine simulée, résultat, conclusion. Échange des rôles après le cycle 2, crise des lits au cycle 4.
 */

import {
  ACTE4, OBSTACLES_TEXTES, PERSONNAGES, REORGANISER, CONCLUSIONS, ETAPES, IDEES, INTERFACE, CARTES_TEXTES, REACTIONS,
  DEUX_APPAREILS, EVENEMENTS_TEXTES, EVENEMENT_ECRAN,
} from '../../donnees/contenu.js';
import { EVENEMENTS_SIMULES } from '../../donnees/scenario.js';
import {
  cycleCourant, parking, cartesPourObstacle, bornesPrediction, analyserCible, typeResultat, ordreConclusions,
  peutRevenir, effetsCaches, changementsMesures, reactionPatient, ecartPrediction, pointsPrediction,
  attentesPrincipales, ID_REORGANISER, evenementsEnAttente,
} from '../../etat/selecteurs.js';
import { journeeType } from '../../moteur/mesure.js';
import { esc, riche, ico, tete, hm, duree, signe, replique, courbe, majPredictionCourbe, barresPrediction, legendePlan } from '../composants.js';
import { planSVG, animerJournee } from '../plan.js';
import { attentes, postitsObstacles } from '../storyboard.js';

const titreCarte = (id) => (id === ID_REORGANISER ? REORGANISER.titre : CARTES_TEXTES[id].titre);
const teteCycle = (etat, titre = ACTE4.titre) => tete(titre, ACTE4.cycle(cycleCourant(etat).numero));

function renvoiCoach(cycle) {
  if (!cycle.coach.renvoi) return '';
  return `<div class="message message-info" role="status">${ico('bulle')}<p><strong>${esc(ACTE4.renvoi)}</strong> ${esc(cycle.coach.renvoi)}</p></div>`;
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
    const prediction = cycle.prediction ?? b.actuel;
    const p = ACTE4.preparation;

    let bloc = `<p class="texte-court">${esc(p.choisirCarte)}</p>`;
    if (cycle.carte) {
      const curseur = `<div class="prediction">
        <label for="curseur-prediction">${esc(p.prediction)}</label>
        <div class="prediction-ligne">
          <output id="valeur-prediction" for="curseur-prediction">${hm(prediction)}</output>
          <input id="curseur-prediction" type="range" min="${b.min}" max="${b.max}" step="${b.pas}" value="${prediction}" aria-valuetext="${hm(prediction)}">
        </div>
        <div class="reperes-curseur" aria-hidden="true"><span>${hm(b.min)}</span><span>${esc(p.repereActuel)} ${hm(b.actuel)}</span></div>
      </div>`;
      const verrou = cycle.coach.feuVert
        ? `<div class="verrou ouvert" role="status">${ico('ouvert')}${esc(p.feuVert)}</div>
           <button type="button" class="btn btn-role btn-plein" data-cmd="lancer" data-autofocus>${ico('play')}${esc(p.lancer)}</button>`
        : `<div class="verrou">${ico('cadenas')}${esc(p.verrou)}</div>
           <p class="note-verrou">${esc(p.noteVerrou)}</p>
           <button type="button" class="btn btn-role btn-plein role-coach" data-cmd="solliciterCoach" data-focus="solliciter">${ico('bulle')}${esc(etat.mode === 'deux-appareils' ? DEUX_APPAREILS.demanderFeuVert : p.passerAuCoach)}</button>`;
      bloc = `${curseur}${verrou}`;
    }

    return `${teteCycle(etat)}
      ${semaineAVenir(etat)}
      ${renvoiCoach(cycle)}
      ${courbe(etat, { prediction: cycle.carte ? prediction : null, idPrediction: true })}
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
// Coaching : les 5 questions, le verrou
// ---------------------------------------------------------------------------

/** Ce que l'apprenant a sous la main pour répondre aux 5 questions (affiché au coach, et à l'apprenant à deux appareils). */
export function reponsesApprenant(etat, cycle) {
  const r = ACTE4.reponses;
  const cible = analyserCible(etat.cible.choix);
  let situation;
  if (cycle.numero === 1) {
    const top = attentesPrincipales(cycle.avant, 1)[0];
    situation = r.situation(hm(cycle.avant.mediane), `${ETAPES[top.cle].toLowerCase()} (${duree(top.valeur)})`);
  } else {
    const prec = etat.cycles[cycle.numero - 2];
    const appris = prec.conclusion ? CONCLUSIONS[typeResultat(prec)][prec.conclusion.choix] : '';
    situation = `${r.retour(hm(prec.prediction), hm(prec.semaine.resultat.mediane), appris)}${prec.retour ? ` ${r.retourArriere}` : ''}`;
  }
  const source = etat.obstacles[cycle.obstacle]?.source === 'terrain' ? r.obstacleTerrain : r.obstacleAuto;
  const obstacle = cycle.carte === ID_REORGANISER ? r.plusieurs : `${OBSTACLES_TEXTES[cycle.obstacle].postit} (${source})`;
  return [
    cible?.phrase ?? '',
    situation,
    obstacle,
    r.etape(titreCarte(cycle.carte), hm(cycle.prediction)),
    ACTE4.questions[4].reponse,
  ];
}

function marquesReperes(etat, cycle, index) {
  const q = ACTE4.questions[index];
  const reorg = cycle.carte === ID_REORGANISER;
  const vuSurTerrain = etat.obstacles[cycle.obstacle]?.source === 'terrain';
  return q.reperes.map((texte, i) => {
    let classe = 'doute';
    if (index === 2 && i === 0) classe = reorg ? 'non' : 'oui';
    if (index === 2 && i === 1) classe = vuSurTerrain ? 'oui' : 'doute';
    if (index === 3 && i === 0) classe = reorg ? 'non' : 'oui';
    const icone = classe === 'oui' ? 'coche' : classe === 'non' ? 'croix' : 'question';
    return `<li class="${classe}"><span class="marque">${ico(icone)}</span>${esc(texte)}</li>`;
  }).join('');
}

export const coach = {
  vue: (etat, ui) => {
    const cycle = cycleCourant(etat);
    const q = cycle.coach.question;
    const c = ACTE4.coach;
    const reponses = reponsesApprenant(etat, cycle);
    const items = ACTE4.questions.map((question, i) => {
      const texte = i === 1 && cycle.numero > 1 ? question.texteApresCycle1 : question.texte;
      if (i < q) return `<li class="ok"><span>${esc(texte)}</span></li>`;
      if (i > q) return `<li><span>${esc(texte)}</span></li>`;
      return `<li class="ici" aria-current="step"><div><p class="q-texte">${esc(texte)}</p>
        <div class="direct"><small>${esc(c.reponseDirecte)}</small>${esc(reponses[i])}</div></div></li>`;
    }).join('');
    const relances = ACTE4.relances.map((texte, i) => `<button type="button" class="puce" data-cmd="choisirRelance" data-relance="${i}" data-focus="relance-${i}" aria-pressed="${ui.relance === i}">${esc(texte)}</button>`).join('');
    const solution = cycle.coach.solution
      ? `<div class="message message-alerte" role="status">${ico('alerte')}<p>${esc(c.solutionDonnee(cycle.coach.solution === 'aucune' ? '—' : titreCarte(cycle.coach.solution)))}</p></div>`
      : `<button type="button" class="tentation" data-cmd="solution">${esc(c.solution)}</button>`;
    const avancer = q < 4
      ? `<button type="button" class="btn btn-role" data-cmd="questionSuivante" data-focus="suivante" data-autofocus>${esc(c.suivante)}${ico('fleche')}</button>`
      : `<button type="button" class="btn btn-role" data-cmd="deverrouiller" data-autofocus>${ico('ouvert')}${esc(c.deverrouiller)}</button>`;
    const ouvertes = ui.relancesOuvertes || ui.relance !== null;
    return `${tete(c.titre(cycle.numero), c.question(q + 1))}
      <ol class="questions">${items}</ol>
      <p class="etiquette">${esc(c.reperes)}</p>
      <ul class="reperes">${marquesReperes(etat, cycle, q)}</ul>
      <details class="boite-relances" data-relances ${ouvertes ? 'open' : ''}>
        <summary class="etiquette">${esc(c.relancer)}</summary>
        ${ui.relance === null ? `<p class="note-verrou">${esc(c.choisirRelance)}</p>` : ''}
        <div class="relances">${relances}</div>
      </details>
      ${q < 4 ? `<p class="note-verrou">${esc(c.toutesLesQuestions)}</p>` : ''}
      <div class="actions">
        <button type="button" class="btn btn-contour" data-cmd="renvoyer" data-focus="renvoyer">${ico('retour')}${esc(c.renvoyer)}</button>
        ${avancer}
      </div>
      ${solution}`;
  },
  apres: (racine, etat, { ui }) => {
    const boite = racine.querySelector('[data-relances]');
    const basculer = () => { ui.relancesOuvertes = boite.open; };
    boite.addEventListener('toggle', basculer);
    return () => boite.removeEventListener('toggle', basculer);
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
        <button type="button" class="btn btn-discret" data-passer>${esc(s.passer)}</button>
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
      passer.hidden = true;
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
    passer.addEventListener('click', () => animation.finir());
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
      <div class="pied"><button type="button" class="btn btn-role btn-plein" data-cmd="conclure">${esc(r.conclure)}${ico('fleche')}</button></div>`;
  },
};

// ---------------------------------------------------------------------------
// Conclusion et retour en arrière
// ---------------------------------------------------------------------------

export const conclusion = {
  vue: (etat) => {
    const cycle = cycleCourant(etat);
    const c = ACTE4.conclusion;
    const type = typeResultat(cycle);
    const textes = CONCLUSIONS[type];
    const choisie = cycle.conclusion?.choix ?? null;
    const boutons = ordreConclusions(cycle.numero).map((id) => {
      let classe = '';
      let icone = 'fleche';
      if (choisie && id === 'juste') { classe = 'juste'; icone = 'coche'; }
      else if (choisie === id) { classe = 'fausse'; icone = 'croix'; }
      return `<button type="button" class="choix-conclusion ${classe}" data-cmd="choisirConclusion" data-choix="${id}" ${choisie ? 'disabled' : ''}>${ico(icone)}<span>${esc(textes[id])}</span></button>`;
    }).join('');
    let retour = '';
    if (choisie) {
      retour = cycle.conclusion.juste
        ? `<div class="message message-ok" role="status">${ico('coche')}<p>${esc(c.juste)}</p></div>`
        : `<div class="message message-erreur" role="status">${ico('croix')}<p>${esc(c[choisie])} ${esc(c.laBonne)} « ${esc(textes.juste)} »</p></div>`;
    }
    let arriere = '';
    if (choisie && peutRevenir(cycle)) {
      arriere = `<section class="tableau"><p>${esc(ACTE4.retour.texte)}</p>
        <button type="button" class="btn btn-contour" data-cmd="revenir">${ico('retour')}${esc(ACTE4.retour.bouton)}</button></section>`;
    } else if (cycle.retour) {
      arriere = `<div class="message message-ok" role="status">${ico('retour')}<p>${esc(ACTE4.retour.fait)}</p></div>`;
    }
    const note = choisie
      ? `<label class="champ" for="note-libre">${esc(c.note)}<textarea id="note-libre" data-note maxlength="280" placeholder="${esc(c.notePlaceholder)}">${esc(cycle.note)}</textarea></label>`
      : '';
    return `${teteCycle(etat, c.titre)}
      <p class="ecart">${esc(ACTE4.reponses.retour(hm(cycle.prediction), hm(cycle.semaine.resultat.mediane), ''))}</p>
      <p class="consigne">${esc(c.consigne)}</p>
      <div class="choix-conclusions">${boutons}</div>
      ${retour}
      ${note}
      ${arriere}
      <div class="pied"><button type="button" class="btn btn-role btn-plein" data-cmd="cycleSuivant" ${choisie ? 'data-autofocus' : 'disabled'}>${esc(cycle.numero === 4 ? c.terminer : c.suivant)}${ico('fleche')}</button></div>`;
  },
  apres: (racine, etat, { commandes }) => {
    const zone = racine.querySelector('[data-note]');
    if (!zone) return null;
    const sauver = () => commandes.envoyer({ type: 'NOTE_ECRITE', texte: zone.value });
    zone.addEventListener('change', sauver);
    zone.addEventListener('blur', sauver);
    return () => {
      sauver();
      zone.removeEventListener('change', sauver);
      zone.removeEventListener('blur', sauver);
    };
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
