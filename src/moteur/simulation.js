/**
 * Moteur de simulation du service des urgences de Saint-Kaizen.
 *
 * Simulation à événements discrets : chaque patient est suivi individuellement,
 * de son arrivée à sa sortie, à travers des ressources limitées (secrétaire,
 * infirmier d'accueil, box, médecins, brancardier, imagerie). Les files d'attente
 * et les goulots ne sont pas écrits d'avance : ils émergent des paramètres.
 *
 * Toutes les durées sont en minutes. Une journée compte 1440 minutes.
 * Le moteur est déterministe pour une graine donnée : les mêmes patients
 * (arrivées, besoins, durées individuelles) sont rejoués quand seuls les
 * paramètres changent, ce qui rend les comparaisons d'expériences lisibles.
 */

const MINUTES_JOUR = 1440;
const PRIORITE = { urgent: 0, standard: 1, leger: 2 };
const PRIORITE_TRANSFERT = 3;

// ---------------------------------------------------------------------------
// Aléatoire reproductible
// ---------------------------------------------------------------------------

export function creerAleatoire(graine) {
  let etat = graine >>> 0;
  const uniforme = () => {
    etat = (etat + 0x6d2b79f5) | 0;
    let t = Math.imul(etat ^ (etat >>> 15), 1 | etat);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const normale = () => {
    const u = 1 - uniforme();
    const v = uniforme();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  return {
    uniforme,
    normale,
    /** Facteur multiplicatif de moyenne 1 (variabilité individuelle des durées). */
    facteur: (sigma) => Math.exp(sigma * normale() - (sigma * sigma) / 2),
    poisson: (lambda) => {
      const limite = Math.exp(-lambda);
      let k = 0;
      let produit = 1;
      do {
        k += 1;
        produit *= uniforme();
      } while (produit > limite);
      return k - 1;
    },
  };
}

// ---------------------------------------------------------------------------
// Échéancier et ressources
// ---------------------------------------------------------------------------

class Echeancier {
  constructor() {
    this.tas = [];
    this.sequence = 0;
    this.t = 0;
  }

  a(instant, action) {
    const tas = this.tas;
    tas.push({ t: instant, s: this.sequence++, action });
    let i = tas.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (avant(tas[parent], tas[i])) break;
      [tas[parent], tas[i]] = [tas[i], tas[parent]];
      i = parent;
    }
  }

  dans(delai, action) {
    this.a(this.t + Math.max(0, delai), action);
  }

  extraire() {
    const tas = this.tas;
    const premier = tas[0];
    const dernier = tas.pop();
    if (tas.length > 0) {
      tas[0] = dernier;
      let i = 0;
      for (;;) {
        const g = 2 * i + 1;
        const d = g + 1;
        let min = i;
        if (g < tas.length && avant(tas[g], tas[min])) min = g;
        if (d < tas.length && avant(tas[d], tas[min])) min = d;
        if (min === i) break;
        [tas[min], tas[i]] = [tas[i], tas[min]];
        i = min;
      }
    }
    return premier;
  }

  executer(jusqua) {
    while (this.tas.length > 0 && this.tas[0].t <= jusqua) {
      const evenement = this.extraire();
      this.t = evenement.t;
      evenement.action();
    }
    this.t = jusqua;
  }
}

function avant(a, b) {
  return a.t < b.t || (a.t === b.t && a.s < b.s);
}

/**
 * Ressource à capacité variable selon l'heure, avec file à priorité
 * (plus petit nombre = servi en premier, puis ordre d'arrivée).
 */
class Ressource {
  constructor(echeancier, capacite) {
    this.ech = echeancier;
    this.capacite = capacite; // (heure 0-23) => nombre de places
    this.occupes = 0;
    this.file = [];
    this.sequence = 0;
    this.occupation = 0; // minutes cumulées × places occupées
    this.dernierInstant = 0;
  }

  capaciteActuelle() {
    return this.capacite(Math.floor((this.ech.t % MINUTES_JOUR) / 60));
  }

  comptabiliser() {
    this.occupation += this.occupes * (this.ech.t - this.dernierInstant);
    this.dernierInstant = this.ech.t;
  }

  /** Demande une place, gardée jusqu'à l'appel de rendre(). */
  prendre(priorite, quandObtenu) {
    const demande = { priorite, s: this.sequence++, quandObtenu };
    this.file.push(demande);
    this.servir();
    return demande;
  }

  /** Retire une demande encore en attente. Renvoie true si elle a été retirée. */
  annuler(demande) {
    const i = this.file.indexOf(demande);
    if (i < 0) return false;
    this.file.splice(i, 1);
    return true;
  }

  rendre() {
    this.comptabiliser();
    this.occupes -= 1;
    this.servir();
  }

  /** Occupe une place pendant une durée fixe, puis la libère. */
  utiliser(priorite, duree, quandFini) {
    return this.prendre(priorite, () => {
      this.ech.dans(duree, () => {
        this.rendre();
        quandFini();
      });
    });
  }

  servir() {
    while (this.file.length > 0 && this.occupes < this.capaciteActuelle()) {
      let meilleur = 0;
      for (let i = 1; i < this.file.length; i += 1) {
        const a = this.file[i];
        const b = this.file[meilleur];
        if (a.priorite < b.priorite || (a.priorite === b.priorite && a.s < b.s)) meilleur = i;
      }
      const demande = this.file.splice(meilleur, 1)[0];
      this.comptabiliser();
      this.occupes += 1;
      demande.quandObtenu();
    }
  }
}

/** Demande une place dans la première ressource disponible parmi plusieurs. */
function prendreParmi(ressources, priorite, quandObtenu) {
  const demandes = [];
  let obtenu = false;
  for (const ressource of ressources) {
    if (obtenu) break;
    const demande = ressource.prendre(priorite, () => {
      obtenu = true;
      demandes.forEach(([autre, d]) => {
        if (autre !== ressource) autre.annuler(d);
      });
      quandObtenu(ressource);
    });
    if (!obtenu) demandes.push([ressource, demande]);
  }
  return {
    annuler: () => {
      if (obtenu) return false;
      let retiree = false;
      demandes.forEach(([r, d]) => {
        if (r.annuler(d)) retiree = true;
      });
      return retiree;
    },
  };
}

// ---------------------------------------------------------------------------
// Simulation
// ---------------------------------------------------------------------------

/** Effet du moral de l'équipe sur toutes les durées de travail du personnel. */
export function facteurMoral(moral) {
  if (moral >= 80) return 0.96;
  if (moral < 30) return 1.08;
  return 1;
}

const ZONES = ['accueil', 'tri', 'attente', 'box', 'soins', 'resultats', 'imagerie', 'lit', 'sortie'];

/**
 * Simule plusieurs jours de fonctionnement du service.
 *
 * @param {object} p        Paramètres du service (voir donnees/scenario.js).
 * @param {object} options  graine, jours, joursChauffe, afflux, accident, echantillonner.
 * @returns {object}        Indicateurs : médiane du temps de passage, attentes par étape, etc.
 */
export function simuler(p, options = {}) {
  const {
    graine = 1,
    jours = 8,
    joursChauffe = 1,
    afflux = 1,
    accident = false,
    echantillonner = false,
  } = options;

  const alea = creerAleatoire(graine);
  const aleaExtra = creerAleatoire(graine ^ 0x9e3779b9);
  const ech = new Echeancier();
  const heureDe = (t) => Math.floor((t % MINUTES_JOUR) / 60);
  const fPerso = facteurMoral(p.moral);
  const fMedecin = fPerso * p.medecins.interruptions;

  // Ressources du service
  const accueil = new Ressource(ech, () => p.accueil.agents);
  const tri = new Ressource(ech, (h) => p.tri.ioa[h]);
  const box = new Ressource(ech, () => p.box.nombre);
  const medecins = new Ressource(ech, (h) => p.medecins.effectif[h]);
  const medecinLegers = new Ressource(ech, (h) => p.legers.medecinDedie[h]);
  const brancard = new Ressource(ech, () => p.brancard.nombre);
  const imagerie = new Ressource(ech, () => p.imagerie.appareils);
  const ressources = [accueil, tri, box, medecins, medecinLegers, brancard, imagerie];

  // Comptage des patients par zone et par gravité (pour l'animation et les observations)
  const parZone = Object.fromEntries(ZONES.map((z) => [z, 0]));
  const parGravite = Object.fromEntries(ZONES.map((z) => [z, { urgent: 0, standard: 0, leger: 0 }]));
  const deplacer = (pt, zone) => {
    if (pt.zone) {
      parZone[pt.zone] -= 1;
      parGravite[pt.zone][pt.classe] -= 1;
    }
    pt.zone = zone;
    if (zone) {
      parZone[zone] += 1;
      parGravite[zone][pt.classe] += 1;
    }
  };

  // --- Génération des patients (mêmes tirages quels que soient les paramètres) ---
  const patients = [];
  const creerPatient = (arrivee, source, classeImposee) => {
    const u = () => source.uniforme();
    const uClasse = u();
    let classe = classeImposee;
    if (!classe) {
      if (uClasse < p.mix.urgent) classe = 'urgent';
      else if (uClasse < p.mix.urgent + p.mix.standard) classe = 'standard';
      else classe = 'leger';
    }
    const b = p.besoins;
    return {
      arrivee,
      classe,
      priorite: PRIORITE[classe],
      bio: u() < b.bio[classe],
      img: u() < b.imagerie[classe],
      hospit: u() < b.hospitalisation[classe],
      marchant: u() < b.marchant[classe],
      reoriente: u() < (classe === 'leger' ? p.legers.reorientation : 0),
      resteEnBox: u() < p.lits.partEnBox,
      f: {
        accueil: source.facteur(0.3),
        tri: source.facteur(0.3),
        c1: source.facteur(0.35),
        c2: source.facteur(0.35),
        analyse: source.facteur(0.2),
        examen: source.facteur(0.3),
        lit: source.facteur(0.4),
        patience: source.facteur(0.25),
      },
      attenteBrancard: 0,
    };
  };

  for (let j = 0; j < jours; j += 1) {
    for (let h = 0; h < 24; h += 1) {
      const n = alea.poisson(p.arrivees.parJour * p.arrivees.profil[h] * afflux);
      for (let k = 0; k < n; k += 1) {
        patients.push(creerPatient(j * MINUTES_JOUR + h * 60 + alea.uniforme() * 60, alea));
      }
    }
  }
  if (accident) {
    // Un car scolaire : 12 patients d'un coup, le 3e jour à 15 h
    const instant = 2 * MINUTES_JOUR + 15 * 60;
    for (let k = 0; k < 12; k += 1) {
      const classe = k < 4 ? 'urgent' : 'standard';
      patients.push(creerPatient(instant + k * 2, aleaExtra, classe));
    }
  }

  // --- Parcours d'un patient ---
  const terminer = (pt) => {
    pt.sortie = ech.t;
    deplacer(pt, null);
  };

  const versTri = (pt) => {
    deplacer(pt, 'tri');
    pt.demandeTri = ech.t;
    tri.prendre(pt.priorite, () => {
      pt.debutTri = ech.t;
      ech.dans(p.tri.duree * pt.f.tri * fPerso, () => {
        tri.rendre();
        pt.finTri = ech.t;
        if (pt.bio && p.bio.prelevementAuTri) lancerBio(pt, ech.t);
        orienter(pt);
      });
    });
  };

  const orienter = (pt) => {
    if (pt.classe === 'leger') {
      if (pt.reoriente) {
        // Réorienté vers la maison médicale de garde : sort du service
        pt.sortie = ech.t;
        pt.horsService = true;
        deplacer(pt, null);
        return;
      }
      attendreMedecinLeger(pt);
      return;
    }
    deplacer(pt, 'attente');
    box.prendre(pt.priorite, () => {
      deplacer(pt, 'box');
      medecins.prendre(pt.priorite, () => {
        pt.debutC1 = ech.t;
        ech.dans(p.medecins.dureeC1 * pt.f.c1 * fMedecin, () => {
          medecins.rendre();
          apresPremiereConsultation(pt, true);
        });
      });
    });
  };

  const medecinsPourLegers = () => (p.legers.medecinDedie.some((n) => n > 0) ? [medecinLegers, medecins] : [medecins]);

  const attendreMedecinLeger = (pt) => {
    deplacer(pt, 'attente');
    const demande = prendreParmi(medecinsPourLegers(), PRIORITE.leger, (ressource) => {
      pt.debutC1 = ech.t;
      deplacer(pt, 'soins');
      ech.dans(p.medecins.dureeC1 * pt.f.c1 * fMedecin * p.legers.facteurConsultation, () => {
        ressource.rendre();
        apresPremiereConsultation(pt, false);
      });
    });
    // Au-delà de sa patience, le patient léger repart sans être vu
    ech.dans(p.legers.patience * pt.f.patience, () => {
      if (pt.debutC1 === undefined && demande.annuler()) {
        pt.parti = true;
        pt.sortie = ech.t;
        deplacer(pt, null);
      }
    });
  };

  const lancerBio = (pt, instantPrelevement) => {
    if (pt.bioLance) return;
    pt.bioLance = true;
    pt.bioPrescrit = instantPrelevement;
    const pret = instantPrelevement + (p.bio.prelevementAuTri ? 0 : p.bio.delaiPrelevement);
    const intervalle = p.bio.intervalleEnvoi;
    const envoi = Math.ceil(pret / intervalle) * intervalle;
    pt.bioPret = envoi + p.bio.transport + p.bio.analyse * pt.f.analyse;
  };

  const demanderBrancard = (pt, suite) => {
    const demande = ech.t;
    const partir = () => {
      brancard.prendre(pt.priorite, () => {
        pt.attenteBrancard += ech.t - demande;
        const trajet = p.brancard.trajet * fPerso * (p.brancard.tournees ? 0.55 : 1);
        ech.dans(trajet, () => {
          brancard.rendre();
          suite();
        });
      });
    };
    if (p.brancard.tournees) {
      const prochaineTournee = Math.ceil(ech.t / 20) * 20;
      ech.a(prochaineTournee, partir);
    } else {
      partir();
    }
  };

  const trajetImagerie = (pt, suite) => {
    if (p.brancard.fauteuils && pt.marchant) ech.dans(5, suite);
    else demanderBrancard(pt, suite);
  };

  const parcoursImagerie = (pt, fini) => {
    trajetImagerie(pt, () => {
      deplacer(pt, 'imagerie');
      imagerie.utiliser(pt.priorite, p.imagerie.duree * pt.f.examen, () => {
        trajetImagerie(pt, () => {
          pt.imgPret = ech.t;
          fini();
        });
      });
    });
  };

  const apresPremiereConsultation = (pt, enBox) => {
    pt.finC1 = ech.t;
    const examens = pt.bio || pt.img;
    if (!examens) {
      decider(pt, enBox);
      return;
    }
    if (enBox) box.rendre();
    deplacer(pt, 'resultats');
    if (pt.bio) lancerBio(pt, ech.t);
    let restants = (pt.bio ? 1 : 0) + (pt.img ? 1 : 0);
    const unDeMoins = () => {
      restants -= 1;
      if (restants === 0) secondeConsultation(pt);
    };
    if (pt.bio) ech.a(Math.max(ech.t, pt.bioPret), unDeMoins);
    if (pt.img) parcoursImagerie(pt, unDeMoins);
  };

  const secondeConsultation = (pt) => {
    pt.demandeC2 = ech.t;
    deplacer(pt, 'resultats');
    const consulter = (ressource, enBox) => {
      pt.debutC2 = ech.t;
      ech.dans(p.medecins.dureeC2 * pt.f.c2 * fMedecin, () => {
        ressource.rendre();
        decider(pt, enBox);
      });
    };
    if (pt.classe === 'leger') {
      prendreParmi(medecinsPourLegers(), PRIORITE.leger, (ressource) => consulter(ressource, false));
    } else {
      box.prendre(pt.priorite, () => {
        deplacer(pt, 'box');
        medecins.prendre(pt.priorite, () => consulter(medecins, true));
      });
    }
  };

  const decider = (pt, enBox) => {
    pt.decision = ech.t;
    if (!pt.hospit) {
      if (enBox) box.rendre();
      deplacer(pt, 'sortie');
      ech.dans(p.sortie.duree, () => terminer(pt));
      return;
    }
    const attente = p.lits.attenteParHeure[heureDe(ech.t)] * p.lits.multiplicateur * pt.f.lit;
    pt.attenteLit = attente;
    deplacer(pt, 'lit');
    if (enBox && pt.resteEnBox) {
      // Le salon de sortie libère le box au bout de 2 h, le temps d'y trouver une place
      const dureeEnBox = p.lits.salonSortie ? Math.min(120, attente) : attente;
      ech.dans(dureeEnBox, () => box.rendre());
    } else if (enBox) {
      box.rendre();
    }
    ech.dans(attente, () => {
      brancard.utiliser(PRIORITE_TRANSFERT, 15 * fPerso, () => terminer(pt));
    });
  };

  // --- Lancement ---
  for (const pt of patients) {
    ech.a(pt.arrivee, () => {
      deplacer(pt, 'accueil');
      pt.demandeAccueil = ech.t;
      accueil.utiliser(pt.priorite, p.accueil.duree * pt.f.accueil * fPerso, () => {
        pt.finAccueil = ech.t;
        versTri(pt);
      });
    });
  }

  // Changements de capacité à chaque heure (équipes, renforts)
  const finSimulation = (jours + 1) * MINUTES_JOUR;
  for (let t = 60; t < finSimulation; t += 60) {
    ech.a(t, () => ressources.forEach((r) => r.servir()));
  }

  // Échantillonnage de l'occupation des zones (pour l'animation), sur le jour 3
  const echantillons = [];
  if (echantillonner) {
    for (let t = 2 * MINUTES_JOUR; t < 3 * MINUTES_JOUR; t += 15) {
      ech.a(t, () => echantillons.push({
        minute: t % MINUTES_JOUR,
        ...parZone,
        boxOccupes: box.occupes,
        gravites: Object.fromEntries(ZONES.map((z) => [z, { ...parGravite[z] }])),
      }));
    }
  }

  ech.executer(finSimulation);
  ressources.forEach((r) => r.comptabiliser());

  return analyser(patients, {
    debut: joursChauffe * MINUTES_JOUR,
    fin: jours * MINUTES_JOUR,
    finSimulation,
    p,
    ressources: { tri, box, medecins, brancard, imagerie },
    echantillons,
  });
}

// ---------------------------------------------------------------------------
// Indicateurs
// ---------------------------------------------------------------------------

function mediane(valeurs) {
  if (valeurs.length === 0) return 0;
  const tri = [...valeurs].sort((a, b) => a - b);
  const m = tri.length >> 1;
  return tri.length % 2 ? tri[m] : (tri[m - 1] + tri[m]) / 2;
}

function moyenne(valeurs) {
  return valeurs.length ? valeurs.reduce((s, v) => s + v, 0) / valeurs.length : 0;
}

function analyser(patients, { debut, fin, finSimulation, p, ressources, echantillons }) {
  const mesures = patients.filter((pt) => pt.arrivee >= debut && pt.arrivee < fin);
  const vus = mesures.filter((pt) => !pt.parti && !pt.horsService);
  const sejour = vus.map((pt) => (pt.sortie ?? finSimulation) - pt.arrivee);
  const jours = (fin - debut) / MINUTES_JOUR;

  const attentes = (selection, calcul) => selection.map(calcul).filter((v) => Number.isFinite(v));
  const legers = vus.filter((pt) => pt.classe === 'leger');
  const avecBio = vus.filter((pt) => pt.bio && pt.bioPret !== undefined);
  const avecImg = vus.filter((pt) => pt.img && pt.imgPret !== undefined);
  const hospit = vus.filter((pt) => pt.hospit && pt.attenteLit !== undefined);

  const etapes = {
    accueil: moyenne(attentes(vus, (pt) => (pt.finAccueil ?? NaN) - pt.arrivee)),
    tri: moyenne(attentes(vus, (pt) => pt.debutTri - pt.demandeTri)),
    medecin: moyenne(attentes(vus, (pt) => pt.debutC1 - pt.finTri)),
    biologie: moyenne(attentes(avecBio, (pt) => pt.bioPret - pt.bioPrescrit)),
    resultats: moyenne(attentes(vus.filter((pt) => pt.demandeC2 !== undefined), (pt) => pt.demandeC2 - pt.finC1)),
    brancard: moyenne(attentes(avecImg, (pt) => pt.attenteBrancard)),
    secondeConsultation: moyenne(attentes(vus.filter((pt) => pt.debutC2 !== undefined), (pt) => pt.debutC2 - pt.demandeC2)),
    lit: moyenne(hospit.map((pt) => pt.attenteLit)),
  };

  const utilisation = (ressource, capaciteParHeure) => {
    const capaciteTotale = capaciteParHeure.reduce((s, c) => s + c, 0) * 60 * (finSimulation / MINUTES_JOUR);
    return capaciteTotale > 0 ? ressource.occupation / capaciteTotale : 0;
  };
  const constante = (n) => Array(24).fill(n);

  return {
    medianeSejour: mediane(sejour),
    medianeAttenteMedecin: mediane(attentes(vus, (pt) => pt.debutC1 - pt.arrivee)),
    medianeAttenteLegers: mediane(attentes(legers, (pt) => pt.debutC1 - pt.arrivee)),
    medianeSejourLegers: mediane(legers.map((pt) => (pt.sortie ?? finSimulation) - pt.arrivee)),
    delaiBiologie: etapes.biologie,
    partisSansEtreVusParJour: mesures.filter((pt) => pt.parti).length / jours,
    passagesParJour: mesures.length / jours,
    etapes,
    utilisation: {
      tri: utilisation(ressources.tri, p.tri.ioa),
      medecins: utilisation(ressources.medecins, p.medecins.effectif),
      box: utilisation(ressources.box, constante(p.box.nombre)),
      brancard: utilisation(ressources.brancard, constante(p.brancard.nombre)),
      imagerie: utilisation(ressources.imagerie, constante(p.imagerie.appareils)) + p.imagerie.chargeExterne,
    },
    echantillons,
  };
}
