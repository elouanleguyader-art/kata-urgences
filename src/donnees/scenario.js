/**
 * Paramètres chiffrés du scénario : service de départ, variantes, obstacles,
 * cartes d'expérience et événements. Les textes affichés au joueur sont dans
 * la bible de contenu (bible_contenu.md) ; ce fichier ne garde que ce dont le
 * moteur a besoin pour calculer.
 *
 * Toutes les données sont fictives.
 */

const parHeure = (regle) => Array.from({ length: 24 }, (_, h) => regle(h));

// Arrivées par heure : creux la nuit, pic en fin de matinée, second pic en soirée.
const PROFIL_BRUT = [2.2, 1.8, 1.5, 1.3, 1.2, 1.3, 1.8, 3.0, 4.6, 5.6, 6.2, 6.3, 6.0, 5.6, 5.4, 5.3, 5.4, 5.6, 5.7, 5.6, 5.0, 4.3, 3.5, 2.8];
const TOTAL_PROFIL = PROFIL_BRUT.reduce((s, v) => s + v, 0);
const PROFIL = PROFIL_BRUT.map((v) => v / TOTAL_PROFIL);

const enJournee = (debut, fin) => (h) => h >= debut && h < fin;

/** Le service de Saint-Kaizen tel qu'il fonctionne au début du jeu (variante A). */
export const PARAMETRES_BASE = {
  arrivees: { parJour: 110, profil: PROFIL },
  mix: { urgent: 0.1, standard: 0.45, leger: 0.45 },
  besoins: {
    bio: { urgent: 0.9, standard: 0.75, leger: 0.3 },
    imagerie: { urgent: 0.6, standard: 0.4, leger: 0.35 },
    hospitalisation: { urgent: 0.6, standard: 0.2, leger: 0 },
    marchant: { urgent: 0, standard: 0.5, leger: 1 },
  },
  // ressaisie : part de la durée due à la double saisie du dossier (supprimée par le formulaire unique)
  accueil: { agents: 1, duree: 4, ressaisie: 1.5 },
  tri: { ioa: parHeure(() => 1), duree: 6, ressaisie: 1.5 },
  medecins: {
    effectif: parHeure((h) => (enJournee(8, 22)(h) ? 3 : 2)),
    dureeC1: 25,
    dureeC2: 10,
    interruptions: 1.05,
  },
  legers: { medecinDedie: parHeure(() => 0), reorientation: 0, patience: 240, facteurConsultation: 0.6 },
  box: { nombre: 4 },
  bio: { prelevementAuTri: false, delaiPrelevement: 10, intervalleEnvoi: 60, transport: 10, analyse: 35 },
  brancard: { nombre: 1, trajet: 10, fauteuils: false, tournees: false },
  imagerie: { appareils: 1, duree: 10, chargeExterne: 0.15 },
  lits: {
    attenteParHeure: parHeure((h) => (h < 8 ? 240 : h < 12 ? 60 : h < 16 ? 100 : 200)),
    partEnBox: 0.6,
    salonSortie: false,
    multiplicateur: 1,
  },
  sortie: { duree: 10 },
  moral: 70,
};

export function cloner(objet) {
  return JSON.parse(JSON.stringify(objet));
}

/**
 * Les 4 variantes : même service, obstacles différents.
 * visibles : les obstacles marquants de la variante, dans leur ordre d'apparition. Un obstacle marquant
 * qui n'a pas été repéré à l'acte 2 se révèle de lui-même en début de cycle 2 ou 3, dans cet ordre.
 */
export const VARIANTES = {
  A: {
    nom: 'Le labo lent',
    visibles: ['O1', 'O2', 'O5'],
    regler: (p) => {
      p.bio.intervalleEnvoi = 90; // les tubes ne partent au labo que toutes les 1 h 30
    },
  },
  B: {
    nom: 'Le pneumatique',
    visibles: ['O7', 'O1', 'O4', 'O2'],
    regler: (p) => {
      p.bio.transport = 32; // tubes portés à pied
    },
  },
  C: {
    nom: 'La salle comble',
    visibles: ['O2', 'O8', 'O5'],
    regler: (p) => {
      p.mix = { urgent: 0.08, standard: 0.37, leger: 0.55 };
      p.medecins.interruptions = 1.22;
    },
  },
  D: {
    nom: 'La paperasse',
    visibles: ['O4', 'O1', 'O5'],
    regler: (p) => {
      p.accueil = { ...p.accueil, duree: 6.5, ressaisie: 3.5 };
      p.tri = { ...p.tri, duree: 8.5, ressaisie: 3.5 };
    },
  },
};

export const OBSTACLES = {
  O1: { postit: "Les prises de sang ne sont lancées qu'après la consultation." },
  O2: { postit: 'Les cas légers attendent derrière les cas graves.' },
  O3: { postit: 'Le tri déborde entre 10 h et 14 h.' },
  O4: { postit: "Le dossier est saisi deux fois, à l'accueil puis au tri." },
  O5: { postit: "Un seul brancardier fait tous les trajets vers l'imagerie." },
  O6: { postit: "Des box sont bloqués par des patients qui attendent un lit d'hospitalisation.", horsPerimetre: true },
  O7: { postit: 'Le pneumatique vers le labo est en panne depuis 3 semaines.', variantes: ['B'] },
  O8: { postit: 'Les médecins sont interrompus en moyenne toutes les 6 minutes.', variantes: ['C'] },
};

/**
 * Cartes d'expérience. coût en k€ ; moral = variation immédiate du moral ;
 * idee = personnage qui a soufflé l'idée en interview (+8 de moral si elle a été recueillie).
 */
export const CARTES = [
  // O1 : biologie tardive
  { id: 'prelever-tri', obstacles: ['O1'], titre: 'Prélever dès le tri', cout: 5, moral: -5, idee: 'karim',
    appliquer: (p) => { p.bio.prelevementAuTri = true; p.tri.duree += 2; } },
  { id: 'coursier-labo', obstacles: ['O1', 'O7'], titre: 'Coursier dédié vers le labo', cout: 8, moral: 0,
    appliquer: (p) => { p.bio.intervalleEnvoi = 30; p.bio.transport = Math.min(p.bio.transport, 30); } },
  { id: 'automate-bio', obstacles: ['O1'], titre: 'Acheter un automate de biologie', cout: 40, moral: 0, piege: true,
    delai: 'Livré dans 3 mois', appliquer: () => {} },

  // O2 : cas légers bloqués
  { id: 'circuit-court-renfort', obstacles: ['O2'], titre: 'Circuit court avec un médecin en renfort', cout: 25, moral: -3,
    appliquer: (p) => { p.legers.medecinDedie = parHeure((h) => (enJournee(12, 20)(h) ? 1 : 0)); } },
  { id: 'circuit-court-interne', obstacles: ['O2'], titre: "Un médecin de l'équipe dédié aux cas légers", cout: 0, moral: 0,
    appliquer: (p) => {
      p.legers.medecinDedie = parHeure((h) => (enJournee(12, 20)(h) ? 1 : 0));
      p.medecins.effectif = p.medecins.effectif.map((n, h) => (enJournee(12, 20)(h) ? n - 1 : n));
    } },
  { id: 'maison-medicale', obstacles: ['O2'], titre: 'Convention avec la maison médicale de garde', cout: 3, moral: 0,
    appliquer: (p) => { p.legers.reorientation = 0.2; } },
  { id: 'affiche', obstacles: ['O2'], titre: "Affiche « N'allez aux urgences que si c'est grave »", cout: 1, moral: 0, piege: true,
    appliquer: () => {} },

  // O3 : tri saturé
  { id: 'grille-tri', obstacles: ['O3'], titre: 'Grille de tri standardisée', cout: 2, moral: 0,
    appliquer: (p) => { p.tri.duree = Math.max(5, p.tri.duree - 4); } },
  { id: 'renfort-ioa', obstacles: ['O3'], titre: 'Une 2e IOA de 10 h à 14 h', cout: 12, moral: 5,
    appliquer: (p) => { p.tri.ioa = p.tri.ioa.map((n, h) => (enJournee(10, 14)(h) ? n + 1 : n)); } },
  { id: 'telephone-tri', obstacles: ['O3'], titre: 'Karim répond au téléphone et trie', cout: 0, moral: -10, piege: true,
    appliquer: (p) => { p.tri.duree += 2; } },

  // O4 : double saisie
  { id: 'formulaire-unique', obstacles: ['O4'], titre: 'Formulaire unique accueil-tri', cout: 4, moral: 5, idee: 'josiane',
    appliquer: (p) => {
      p.accueil.duree -= p.accueil.ressaisie;
      p.tri.duree -= p.tri.ressaisie;
      p.accueil.ressaisie = 0;
      p.tri.ressaisie = 0;
    } },
  { id: 'logiciel', obstacles: ['O4'], titre: 'Nouveau logiciel des urgences', cout: 60, moral: 0, piege: true,
    delai: 'Livré dans 6 mois', appliquer: () => {} },

  // O5 : un seul brancardier
  { id: 'fauteuils', obstacles: ['O5'], titre: 'Fauteuils roulants en libre-service', cout: 1, moral: 5, idee: 'theo',
    appliquer: (p) => { p.brancard.fauteuils = true; } },
  { id: 'tournees', obstacles: ['O5'], titre: 'Regrouper les trajets en tournées', cout: 0, moral: 0,
    appliquer: (p) => { p.brancard.tournees = true; } },
  { id: 'brancardier-2', obstacles: ['O5'], titre: 'Un 2e brancardier', cout: 10, moral: 0,
    appliquer: (p) => { p.brancard.nombre = 2; } },
  { id: 'scanner-2', obstacles: ['O5'], titre: 'Acheter un 2e scanner', cout: 80, moral: -5, piege: true,
    appliquer: (p) => { p.imagerie.appareils = 2; } },

  // O6 : lits d'aval (hors périmètre)
  { id: 'salon-sortie', obstacles: ['O6'], titre: 'Salon de sortie', cout: 6, moral: 0,
    appliquer: (p) => { p.lits.salonSortie = true; } },
  { id: 'liberer-lits', obstacles: ['O6'], titre: 'Demander aux services de libérer les lits avant 11 h', cout: 0, moral: 0,
    appliquer: () => {} },
  { id: 'remonter-direction', obstacles: ['O6'], titre: "Remonter l'obstacle à la direction", cout: 0, moral: 0,
    appliquer: () => {} },

  // O7 : pneumatique en panne (variante B)
  { id: 'reparer-pneumatique', obstacles: ['O7'], titre: 'Faire réparer le pneumatique', cout: 2, moral: 0,
    appliquer: (p) => { p.bio.transport = 10; } },

  // O8 : médecins interrompus (variante C)
  { id: 'sans-interruption', obstacles: ['O8'], titre: '20 min sans interruption par heure', cout: 0, moral: 5,
    appliquer: (p) => { p.medecins.interruptions = Math.min(p.medecins.interruptions, 1.08); } },
  { id: 'telephone-unique', obstacles: ['O8'], titre: "Un seul téléphone, tenu par l'IOA", cout: 0, moral: 0, idee: 'lemaire',
    appliquer: (p) => { p.medecins.interruptions = Math.min(p.medecins.interruptions, 1.1); p.tri.duree += 1; } },
  { id: 'plus-vite', obstacles: ['O8'], titre: "Demander aux médecins d'aller plus vite", cout: 0, moral: -15, piege: true,
    appliquer: () => {} },
];

export const CARTES_PAR_ID = Object.fromEntries(CARTES.map((c) => [c.id, c]));

/**
 * « Tout réorganiser d'un coup » : une carte spéciale, toujours disponible, qui applique 3 changements à la fois
 * (3 obstacles différents). Seul, ce trio fait gagner 12 à 18 min selon la variante : un gain moyen,
 * impossible à attribuer.
 */
export const TOUT_REORGANISER = {
  id: 'tout-reorganiser',
  cout: 30,
  moral: -10,
  cartes: ['maison-medicale', 'renfort-ioa', 'tournees'],
};

/** Cartes qui ajoutent du travail au tri : le goulot se déplace et l'obstacle O3 apparaît. */
export const CARTES_CHARGE_TRI = ['prelever-tri', 'telephone-tri', 'telephone-unique'];

/** Ressources de départ et règles du moral (bible, section 7). */
export const DEPART = { budget: 100, moral: 70 };
export const BONUS_IDEE = 8;
export const SEUIL_ARRET_MALADIE = 30;

/**
 * Graines des semaines simulées : chaque résultat du jeu est la moyenne de ces 8 semaines,
 * comme pour le calibrage de la bible (outils/calibrage.html?graines=8).
 */
export const GRAINES = Array.from({ length: 8 }, (_, i) => 101 + i * 37);

/**
 * Gain maximal sur les cycles 1 à 3 avec les meilleurs choix (calibrage, 8 graines, en minutes).
 * Sert de référence au score « Résultat », pour que les classements restent justes entre variantes.
 */
export const GAIN_POSSIBLE = { A: 69, B: 59, C: 67, D: 63 };

/**
 * Coaching « Trouvez la faille » (section 23.6) : une prédiction qui annonce ce gain ou plus en une semaine est
 * trop optimiste. Au calibrage (8 graines, 02/12/2026), la meilleure expérience seule fait gagner 33 min au plus
 * au cycle 1, toutes variantes confondues (C : circuit court ou sans interruption) : 45 min laisse de la marge.
 */
export const PREDICTION_OPTIMISTE = 45;

/** Effets des événements surprise sur une semaine simulée. */
export const EVENEMENTS = {
  grippe: { options: { afflux: 1.1 } },
  panne: { regler: (p) => { p.accueil.duree += 2; p.tri.duree += 2; } },
  absente: { moral: -5, regler: (p) => { p.tri.duree += 2; } },
  accident: { options: { accident: true } },
  ars: {},
  journaliste: {},
};

/** Au cycle 4, les étages sont pleins : les attentes de lit s'allongent pour tout le monde. */
export const MULTIPLICATEUR_LITS_CYCLE_4 = 1.6;

/**
 * Construit les paramètres de la semaine à simuler.
 * @param {string} variante     A, B, C ou D
 * @param {string[]} cartes     identifiants des cartes en vigueur, dans l'ordre
 * @param {object} contexte     moral, cycle, evenement (un identifiant, ou une liste : arrêt maladie et
 *                              événements surprise de la même semaine)
 */
export function construireParametres(variante, cartes = [], { moral = 70, cycle = 1, evenement = null } = {}) {
  const p = cloner(PARAMETRES_BASE);
  // Les tableaux et nombres survivent au clonage ; on réapplique le profil normalisé par sécurité.
  p.arrivees.profil = [...PROFIL];
  VARIANTES[variante].regler(p);
  cartes.forEach((id) => CARTES_PAR_ID[id].appliquer(p));
  if (cycle >= 4) p.lits.multiplicateur = MULTIPLICATEUR_LITS_CYCLE_4;
  const evenements = [...new Set([].concat(evenement ?? []))].map((id) => EVENEMENTS[id]).filter(Boolean);
  evenements.forEach((ev) => ev.regler?.(p));
  p.moral = moral;
  return { parametres: p, options: Object.assign({}, ...evenements.map((ev) => ev.options ?? {})) };
}

/** Événements surprise qui changent la semaine simulée (les autres demandent seulement une décision). */
export const EVENEMENTS_SIMULES = Object.keys(EVENEMENTS).filter((id) => EVENEMENTS[id].regler || EVENEMENTS[id].options);

/**
 * Événements tirés au sort par chaque binôme au début d'un cycle (cahier des charges, section 23.4).
 * Cycle 2 : un aléa qui pèse sur la semaine simulée, pour apprendre à ne pas conclure trop vite.
 * Cycle 3 : une décision sous pression, qui rapporte des points de rigueur et peut donner le badge « Sang-froid ».
 * Un événement déjà vécu dans la partie (tiré ou déclenché par l'animateur) n'est jamais tiré une seconde fois.
 */
export const EVENEMENTS_AUTO = {
  2: ['grippe', 'panne', 'absente', 'accident'],
  3: ['grippe', 'ars', 'journaliste'],
};
/** Numéro d'un événement tiré au sort : au-delà de ceux de l'animateur (1 à 6), pour ne jamais les confondre. */
export const numeroEvenementAuto = (cycle) => 100 + cycle;
