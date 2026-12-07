/**
 * Contenu textuel de Kata Urgences : tous les textes affichés au joueur.
 *
 * Source de vérité : la bible de contenu (bible_contenu.md). Les textes sont repris tels quels.
 * Les paramètres chiffrés du moteur (coûts, moral des cartes, effets) sont dans scenario.js.
 *
 * Les éléments marqués « AJOUT » ne figurent pas encore dans la bible : ils ont été écrits pour le
 * prototype et sont listés dans le cahier des charges (section 17.4) pour validation par le groupe.
 *
 * Mise en forme : **texte** s'affiche en gras. Toutes les données sont fictives.
 */

export const MENTION_FICTIVE = 'Jeu pédagogique : personnages et chiffres fictifs';

/**
 * Le jeu se déroule au CHU de Toulouse, choix du groupe (02/12/2026). Le CHU n'est qu'un décor : cet avertissement
 * s'affiche sur l'accueil du jeu et de l'écran animateur. Aucun logo, aucune charte graphique du CHU. AJOUT
 */
export const AVERTISSEMENT_LIEU = "Le CHU de Toulouse sert de décor. Les personnages, les chiffres et les situations sont inventés et ne décrivent pas le fonctionnement réel de ses urgences. Ce jeu étudiant n'est ni produit ni approuvé par le CHU.";

// ---------------------------------------------------------------------------
// Personnages (bible, section 2)
// ---------------------------------------------------------------------------

export const PERSONNAGES = {
  sophie: { nom: 'Sophie Delorme', fonction: 'Directrice des urgences', initiale: 'S', type: 'direction' },
  nadia: { nom: 'Nadia', fonction: 'Cadre de santé', initiale: 'N', type: 'guide' },
  karim: { nom: 'Karim', fonction: "Infirmier d'accueil et d'orientation (IOA)", initiale: 'K', type: 'soignant' },
  lemaire: { nom: 'Dr Lemaire', fonction: 'Médecin urgentiste, chef de service', initiale: 'L', type: 'soignant' },
  josiane: { nom: 'Josiane', fonction: "Secrétaire d'accueil depuis 25 ans", initiale: 'J', type: 'soignant' },
  theo: { nom: 'Théo', fonction: 'Brancardier', initiale: 'T', type: 'soignant' },
  technicienne: { nom: 'La technicienne', fonction: 'Laboratoire de biologie', initiale: 'B', type: 'soignant' },
  infirmiere: { nom: 'Une infirmière', fonction: 'Service des urgences', initiale: 'I', type: 'soignant' },
  robert: { nom: 'M. Robert', fonction: 'Patient, 68 ans, entorse', initiale: 'R', type: 'patient' },
  diallo: { nom: 'Mme Diallo', fonction: 'Maman, enfant fiévreux', initiale: 'D', type: 'patient' },
  lucas: { nom: 'Lucas', fonction: 'Étudiant, coupure à la main', initiale: 'L', type: 'patient' },
  petit: { nom: 'Mme Petit', fonction: '85 ans, chute, attend un lit', initiale: 'P', type: 'patient' },
  vous: { nom: 'Votre comptage', fonction: 'Observation sur le terrain', initiale: '?', type: 'joueur' }, // AJOUT
};

// ---------------------------------------------------------------------------
// Connexion, tutoriel, rideaux (bible, section 3)
// ---------------------------------------------------------------------------

export const ACCUEIL = {
  lieu: 'CHU de Toulouse, service des urgences',
  titre: 'Kata Urgences',
  message: 'Le service des urgences a besoin de vous.',
  boutonUnAppareil: 'Jouer à deux sur cet appareil', // AJOUT (mode secours)
  reprise: 'Une partie est en cours sur cet appareil.', // AJOUT
};

/** Mode deux appareils : formation du binôme par code, écrans d'attente. */
export const DEUX_APPAREILS = {
  creer: 'Créer un binôme', // bible
  rejoindre: 'Rejoindre un binôme', // bible
  unAppareil: 'Un seul appareil pour deux ?', // AJOUT
  noteLocal: 'Version de test : le second appareil est un autre onglet de ce navigateur. Le jeu en ligne viendra avec Firebase.', // AJOUT
  saisie: {
    titre: 'Rejoindre un binôme', // bible
    consigne: "Saisissez le code à 4 chiffres affiché sur l'appareil de votre partenaire.", // AJOUT
    etiquette: 'Code du binôme', // AJOUT
    valider: 'Rejoindre', // AJOUT
    retour: 'Retour', // AJOUT
    invalide: 'Le code compte 4 chiffres.', // AJOUT
    inconnu: 'Aucun binôme avec ce code. Vérifiez-le avec votre partenaire.', // AJOUT
    erreur: 'La connexion a échoué. Réessayez.', // AJOUT
    autreSession: "Ce code est celui d'un binôme d'une autre session. Vérifiez-le avec votre partenaire, ou créez un nouveau binôme.", // AJOUT du 07/12/2026 (section 26)
  },
  /**
   * Partie d'une autre session laissée sur cet appareil (AJOUT du 07/12/2026, cahier des charges, section 26) : message
   * de l'accueil.
   */
  partieLaissee: {
    sessionFermee: 'La session de votre partie précédente est terminée. Créez ou rejoignez un binôme pour repartir de zéro.', // AJOUT
    nouvelleSession: "L'animateur a ouvert une nouvelle session. Créez ou rejoignez un binôme pour y participer.", // AJOUT
  },
  complet: {
    titre: 'Ce binôme est déjà complet', // AJOUT
    texte: 'Vous aviez fermé la page ? Reprenez votre place. Votre partenaire garde la sienne.', // AJOUT
    reprendre: { apprenant: "Reprendre la place de l'apprenant", coach: 'Reprendre la place du coach' }, // AJOUT
    retour: "Ce n'est pas mon binôme", // AJOUT
  },
  binome: {
    code: 'Code du binôme', // AJOUT
    donnerCode: 'Donnez ce code à votre partenaire : il touche « Rejoindre un binôme ».', // AJOUT
    attente: 'En attente de votre partenaire…', // AJOUT
    vous: 'Vous', // AJOUT
    partenaire: 'Votre partenaire', // AJOUT
    inverser: 'Échanger nos rôles', // AJOUT
    pret: 'Le jeu commence quand vos deux appareils sont connectés.', // AJOUT
  },
  vousDevenez: (role) => `Sur cet appareil, vous devenez ${role}.`, // AJOUT
  quitter: 'Quitter ce binôme', // AJOUT
  confirmerQuitter: 'Quitter ce binôme sur cet appareil ? Votre partenaire garde la partie. Pour revenir, ressaisissez le code.', // AJOUT
  demanderFeuVert: 'Demander le feu vert au coach', // AJOUT
  /** L'appareil qui n'a pas la main suit la partie. */
  attente: {
    tourApprenant: "À l'apprenant de jouer", // AJOUT
    suivezEcran: 'Son écran s\'affiche ci-dessous, en direct.', // AJOUT
    miroir: "Écran de l'apprenant, en direct", // AJOUT
    defi: 'Écoutez la directrice avec lui. Ensuite, vous lui demanderez de redire le défi avec ses mots.', // AJOUT
    relances: 'Relances suggérées', // bible (écran coach pendant l'acte 2)
    cible: 'Ensuite, vous jugerez sa condition cible avec cette grille :', // AJOUT
    questions: 'Quand il aura choisi, vous lirez ses réponses à ces 5 questions et chercherez la faille :', // MODIFIÉ (section 23.6)
    resultat: 'Regardez le résultat ensemble. Pour creuser :', // AJOUT
    tourCoach: 'Au tour du coach', // AJOUT
    defiCoach: 'Votre coach va vous demander de redire le défi avec vos mots. Répondez-lui à voix haute.', // AJOUT
    cibleCoach: "Votre coach examine votre condition cible. Expliquez-lui votre choix s'il vous le demande.", // AJOUT
    cibleProposee: 'Votre condition cible', // AJOUT
    coaching: 'Votre coach lit vos réponses aux 5 questions et cherche la faille. Préparez-vous à justifier vos choix.', // MODIFIÉ (section 23.6)
    vosReponses: 'Vos réponses', // AJOUT
    relances: 'Votre coach vous pose ces questions. Répondez-lui à voix haute :', // AJOUT
    feuVert: 'Votre coach donne le feu vert.', // AJOUT
    aide: 'Sur votre storyboard', // AJOUT
  },
};

/**
 * La salle, vue des appareils des joueurs (cahier des charges, section 4). AJOUT. MODIFIÉ le 04/12/2026
 * (section 24.5) : l'animateur ne lance plus que la partie, chaque binôme enchaîne ensuite les actes à son rythme.
 */
export const SALLE_JOUEURS = {
  attenteActe: "L'animateur lance la partie dans un instant.",
  attenteActeNote: 'Tous les binômes démarrent ensemble, puis chacun avance à son rythme.',
};

const listeActes = (actes) => (actes.length > 1 ? `${actes.slice(0, -1).join(', ')} et ${actes[actes.length - 1]}` : `${actes[0]}`);

/**
 * Binôme en retard sur la salle (cahier des charges, section 21). AJOUT. SUPPRIMÉ le 04/12/2026 (section 24.5) :
 * l'animateur ne lance plus chaque acte et le jeu ne termine plus d'acte à la place d'un binôme. Les textes restants
 * ne s'affichent plus que pour une partie commencée avant (rideau, écran de fin).
 */
export const RATTRAPAGE = {
  termine: (actes) => (actes.length > 1
    ? `Les actes ${listeActes(actes)} ont été terminés par le jeu pour rejoindre la salle.`
    : `L'acte ${actes[0]} a été terminé par le jeu pour rejoindre la salle.`),
  sansPoints: "Ce qui n'a pas été fait ne rapporte pas de points.",
  cibleParDefaut: 'Condition cible retenue par le jeu :',
  duree: 'fini par le jeu',
};

/** Jeu en ligne (Firebase) : connexion au démarrage et coupures du réseau. AJOUT */
export const CONNEXION = {
  chargement: 'Connexion au jeu en ligne…',
  attente: 'Connexion au jeu en ligne…',
  perdue: 'Connexion perdue. Restez sur cette page : le jeu reprend dès le retour du réseau.',
  // Écran animateur, si la salle ne s'ouvre pas
  echecTitre: 'Connexion au jeu en ligne impossible',
  echecTexte: "Vérifiez le Wi-Fi de cet ordinateur, puis réessayez. Si le réseau ne revient pas : plan C du guide animateur.",
  reessayer: 'Réessayer',
};

/** Écran animateur, projeté au mur (cahier des charges, section 8 ; maquette). AJOUT sauf mention */
export const ANIMATEUR = {
  lieu: 'CHU de Toulouse, service des urgences',
  titreAccueil: 'Écran animateur',
  ouvrir: 'Ouvrir une session',
  consignes: [
    'Projetez cet écran au mur.',
    'Ouvrez la session : les binômes créés ensuite apparaissent ici.',
    "Les joueurs ouvrent l'adresse ci-dessous et créent leur binôme.",
    'Lancez la partie quand tout le monde est prêt : chaque binôme avance ensuite seul, et le podium s\'affiche quand tous ont fini.', // AJOUT du 04/12/2026 (section 24.5)
  ],
  adresse: 'Adresse du jeu',
  noteLocal: "Version de test : les joueurs sont des onglets de ce navigateur. Le jeu en ligne viendra avec Firebase.",
  qr: {
    titre: 'Scannez pour jouer',
    aide: "Appareil photo du téléphone, puis touchez le lien qui s'affiche.",
    libelle: 'QR code vers le jeu :',
    noteLocal: 'Version de test : ce code mène à cet ordinateur, pas encore joignable depuis un téléphone.',
  },
  // MODIFIÉ le 04/12/2026 (section 24.5) : l'animateur lance la partie une fois, au lieu de lancer chaque acte
  titreActe: (n) => (n === 0 ? 'Connexion des binômes' : n === 6 ? 'Le bilan' : 'Partie en cours'),
  rail: ['Connexion', 'Défi', 'Terrain', 'Cible', 'Essais', 'Cas réel', 'Bilan'], // maquette
  railAide: (n) => `${n} binôme${n > 1 ? 's' : ''} à cette étape`, // AJOUT du 04/12/2026
  tempsRestant: 'Temps restant', // maquette
  lancer: 'Lancer la partie',
  confirmerLancer: 'Lancer la partie pour toute la salle ? Ensuite, chaque binôme avance à son rythme.',
  annonceLancement: 'La partie commence', // AJOUT du 04/12/2026
  podium: 'Afficher le podium', // AJOUT du 04/12/2026
  confirmerPodium: 'Afficher le podium maintenant ? Les binômes qui jouent encore continuent : leur score reste provisoire.', // AJOUT du 04/12/2026
  podiumAuto: 'Le podium s\'affiche tout seul quand tous les binômes ont fini.', // AJOUT du 04/12/2026
  fermer: 'Fermer la session',
  confirmerFermer: 'Fermer la session ? Les binômes en cours ne seront plus affichés.',
  son: { actif: 'Son activé', coupe: 'Son coupé' },
  // AJOUT (section 23.4) : chaque binôme tire un événement au début des cycles 2 et 3
  evenementsAuto: {
    actifs: 'Événements auto',
    coupes: 'Événements auto coupés',
    aide: 'Chaque binôme tire un événement surprise au début des cycles 2 et 3. Vos boutons restent actifs.',
  },
  // AJOUT (section 23.5) : un nom d'équipe déplacé se masque d'un clic, l'équipe s'affiche alors par son code
  masque: {
    masquer: 'Masquer ce nom',
    afficher: 'Afficher ce nom',
    equipe: (code) => `Équipe ${code}`,
  },
  aucunBinome: 'Aucun binôme pour l\'instant. Les joueurs touchent « Créer un binôme » sur leur téléphone.',
  nbBinomes: (n) => `${n} binôme${n > 1 ? 's' : ''}`,
  collectif: {
    titre: "Minutes gagnées par la salle",
    sousTitre: (objectif) => `Défi collectif : ${objectif} gagnées sur le temps de passage, tous binômes réunis`,
    sur: (objectif) => `sur ${objectif}`,
    reussi: 'Défi collectif réussi !',
  },
  carte: {
    mediane: 'médiane',
    partenaire: 'Attend son partenaire',
    connectes: 'Binôme au complet',
    pret: (n) => `Prêt pour l'acte ${n}`,
    defi: 'Le défi',
    terrain: 'Sur le terrain',
    cible: 'Choisit sa cible',
    coach: 'Avec le coach', // maquette : « Attend le coach »
    prepare: (n) => `Cycle ${n} : prépare`,
    simulation: 'Simulation', // maquette
    conclut: (n) => `Cycle ${n} : conclut`,
    echange: 'Échange des rôles',
    crise: 'Crise des lits',
    casReel: 'Le cas réel',
    fini: 'Terminé',
    evenement: 'Lit l\'événement',
    bloque: (min) => `Bloqué, ${min} min`, // maquette
  },
  evenements: {
    titre: 'Événements surprise', // maquette
    // MODIFIÉ le 04/12/2026 (section 24.5) : disponibles toute la partie
    note: "Chacun touche les binômes à l'acte 4, dès qu'ils y arrivent : il pèse sur leur prochaine semaine simulée.",
    declenche: 'Déclenché',
    confirmer: (titre) => `Déclencher « ${titre} » pour toute la salle ?`,
    fermer: 'Fermer',
  },
  stats: {
    titre: 'Ce que fait la salle', // maquette
    tris: (pc) => `${pc} % des cartes fait/opinion bien classées`,
    cible: (n, total) => `${n} binôme${n > 1 ? 's' : ''} sur ${total} vise${n > 1 ? 'nt' : ''} le temps de passage médian`,
    premierObstacle: (n, total, postit) => `${n} binôme${n > 1 ? 's' : ''} sur ${total} ${n > 1 ? 'ont' : 'a'} d'abord traité : ${postit}`,
    pieges: (n) => `${n} binôme${n > 1 ? 's ont' : ' a'} joué une carte piège`,
    casReel: (pc) => `${pc} % de bonnes réponses au cas réel`,
    aucune: 'Les chiffres de la salle apparaissent au fil du jeu.',
  },
  classement: { titre: 'Classement provisoire', final: 'Classement', points: 'points' }, // maquette
  bilan: {
    podium: 'Le podium',
    debat: 'Questions de débat',
    retour: 'Retour au podium',
    enCours: 'en cours',
  },
};

/** Questions de débat projetées à la fin (bible, section 11). */
export const QUESTIONS_DEBAT = [
  '« Un bon manager doit-il donner les solutions à son équipe ? »',
  '« Au tri, vous avez dû distinguer faits et opinions. Le faites-vous en réunion ? »',
  '« 15 minutes de coaching par jour : luxe ou investissement ? »',
  '« Que faire quand l\'obstacle n\'est pas chez nous, comme les lits d\'aval ? »',
  '« Le Kata est-il compatible avec Scrum, ou fait-il doublon avec la rétrospective ? »',
];

export const BINOME = {
  titre: 'Votre équipe', // MODIFIÉ (section 23.5) : « Votre binôme »
  autreNom: 'Un autre nom',
  choixRoles: 'Qui commence comme apprenant ? Vous échangerez les rôles à mi-partie.',
  roles: {
    apprenant: 'Apprenant',
    coach: 'Coach',
  },
  modeUnAppareil: "Un seul appareil pour deux : vous vous le passerez quand ce sera au tour de l'autre rôle.", // AJOUT
  continuer: "C'est décidé",
};

export const NOMS_BINOMES = [
  'Les Brancardiers Volants',
  'Les Stéthos Sauvages',
  'Code Bleu',
  'Les Post-it Masqués',
  'Brigade du Tri',
  'Les Blouses Brillantes',
  'Les Perfusés du Lundi',
  'Les Pansements Pressés',
  'Les Garrots Rapides',
  'Les Sparadraps Solidaires',
  'Équipe Défibrillateur',
  'Les Seringues Sereines',
  'Les Plâtres Joyeux',
  'Les Thermomètres Fous',
  'Les Gants Bleus',
  'Les Compresses Express',
];

/**
 * Personnalisation de l'équipe (cahier des charges, section 23.5). AJOUT
 * Le nom tiré au sort ci-dessus n'est qu'une proposition : l'équipe peut écrire le sien, choisir un emblème et une
 * couleur. Ils s'affichent sur l'écran de la salle ; l'animateur peut y masquer un nom déplacé.
 */
export const EQUIPE = {
  nomMax: 24,
  champNom: "Nom d'équipe",
  aideNom: "24 caractères au plus. Il s'affiche sur l'écran de la salle.",
  autreNom: 'Un nom au hasard',
  nomPris: 'Un autre binôme porte déjà ce nom. Changez-le pour ne pas vous confondre au classement.', // AJOUT du 06/12/2026
  emblemes: { titre: 'Emblème' },
  couleurs: { titre: 'Couleur' },
  /** Emblèmes : des émojis courants, lisibles sur téléphone comme au vidéoprojecteur. */
  listeEmblemes: [
    { id: 'ambulance', signe: '🚑', nom: 'Ambulance' },
    { id: 'stethoscope', signe: '🩺', nom: 'Stéthoscope' },
    { id: 'pansement', signe: '🩹', nom: 'Pansement' },
    { id: 'gelule', signe: '💊', nom: 'Gélule' },
    { id: 'cerveau', signe: '🧠', nom: 'Cerveau' },
    { id: 'eclair', signe: '⚡', nom: 'Éclair' },
    { id: 'chouette', signe: '🦉', nom: 'Chouette' },
    { id: 'tortue', signe: '🐢', nom: 'Tortue (pas à pas)' },
  ],
  /** Couleurs assez foncées pour un texte blanc dessus (contraste 4,5:1 au moins). */
  listeCouleurs: [
    { id: 'bleu', valeur: '#2457B3', nom: 'Bleu' },
    { id: 'vert', valeur: '#1D7A4E', nom: 'Vert' },
    { id: 'corail', valeur: '#C2410C', nom: 'Corail' },
    { id: 'violet', valeur: '#6D3FC0', nom: 'Violet' },
    { id: 'rose', valeur: '#B4235F', nom: 'Rose' },
    { id: 'canard', valeur: '#0E7490', nom: 'Bleu canard' },
    { id: 'olive', valeur: '#5B6B12', nom: 'Olive' },
    { id: 'ardoise', valeur: '#334155', nom: 'Ardoise' },
  ],
  /** Nom affiché à la salle quand l'animateur l'a masqué. */
  nomMasque: (code) => `Équipe ${code}`,
};

/** Tutoriel avec Nadia : 4 bulles. La 3e a une version par rôle. */
export const TUTORIEL = [
  { texte: "Bonjour, moi c'est Nadia, cadre de santé. Bienvenue aux urgences du CHU de Toulouse." },
  { texte: 'Ici, on ne cherche pas la solution miracle. On avance par petites expériences, et on apprend à chaque fois.' },
  {
    parRole: {
      apprenant: "Vous menez l'enquête et les expériences.",
      coach: 'Vous ne donnez pas les réponses : vous posez les bonnes questions.',
    },
  },
  { texte: 'Votre écran vous dit toujours quoi faire. Si vous bloquez, je passe vous voir. On y va ?' },
];

/**
 * Les actes : rideau (titre, sous-titre), durée indicative en minutes (cahier des charges, section 4)
 * et coup de pouce de Nadia à 80 % du temps de l'acte.
 */
export const ACTES = {
  0: { titre: 'Connexion', court: 'Connexion', duree: 2 },
  1: {
    titre: 'Le défi', court: 'Défi', sousTitre: '« Où veut-on aller ? »', duree: 2,
    coupDePouce: 'Relisez le message de la directrice : quel chiffre, pour quand ?',
  },
  2: {
    titre: 'Aller voir', court: 'Terrain', sousTitre: '« Que se passe-t-il vraiment ? »', duree: 4,
    coupDePouce: 'Un conseil : les chiffres se trouvent en observant, les idées en interviewant.',
  },
  3: {
    titre: 'La condition cible', court: 'Cible', sousTitre: '« Quelle est la prochaine marche ? »', duree: 2,
    coupDePouce: 'Une condition cible décrit un état qu\'on pourra mesurer, pas une action à faire.',
  },
  4: {
    titre: 'Expérimenter', court: 'Essais', sousTitre: '« Un obstacle à la fois. »', duree: 9,
    coupDePouce: "Commencez par l'obstacle que vous avez vu de vos propres yeux.",
  },
  5: {
    titre: 'Le cas réel', court: 'Cas réel', sousTitre: '« Et dans un vrai hôpital ? »', duree: 3,
    // MODIFIÉ (section 23.8) : l'acte 5 ne demande plus d'estimer, la réponse est dans l'extrait
    coupDePouce: "La réponse est dans l'extrait : cherchez la phrase qui donne le chiffre ou la date.",
  },
  bilan: { titre: 'Le bilan', court: 'Bilan', sousTitre: '« Qu\'avez-vous appris ? »', duree: 3 },
};

/** Étapes du rail de progression sur les écrans des joueurs (maquette). */
export const RAIL = [1, 2, 3, 4, 5];

// ---------------------------------------------------------------------------
// Acte 1 : le défi (bible, section 4)
// ---------------------------------------------------------------------------

export const ACTE1 = {
  personnage: 'sophie',
  bulles: [
    'Bonjour. Je serai brève, je sors d\'une réunion et j\'entre dans une autre.',
    'Aujourd\'hui, un patient sur deux passe plus de **3 h 20** aux urgences. C\'est trop.',
    'Mon défi pour le service : **2 h dans 6 mois.** Je ne sais pas comment y arriver. Personne ne le sait.',
    'Je ne veux pas un plan en 40 mesures. Je veux voir, semaine après semaine, que ça bouge. Au travail.',
  ],
  consigne: 'Reconstituez le défi avec trois blocs.',
  colonnes: [
    {
      id: 'indicateur', titre: 'Indicateur',
      blocs: [
        { id: 'passage', texte: 'Temps de passage médian', juste: true },
        { id: 'medecins', texte: 'Nombre de médecins' },
        { id: 'satisfaction', texte: 'Satisfaction des patients' },
      ],
    },
    {
      id: 'valeur', titre: 'Valeur',
      blocs: [
        { id: '2h', texte: '2 h', juste: true },
        { id: '0min', texte: '0 minute d\'attente' },
        { id: '3h20', texte: '3 h 20' },
      ],
    },
    {
      id: 'echeance', titre: 'Échéance',
      blocs: [
        { id: '6mois', texte: 'Dans 6 mois', juste: true },
        { id: 'demain', texte: 'Dès demain' },
        { id: '5ans', texte: 'Dans 5 ans' },
      ],
    },
  ],
  reussite: 'Exact. Le défi donne la direction. Le chemin, lui, reste à découvrir.',
  echec: { personnage: 'nadia', texte: 'Relisez la directrice : quel chiffre, pour quand ?' },
  relire: 'Relire le message de la directrice', // AJOUT
  valider: 'Valider le défi', // AJOUT
  versCoach: 'Passer la main au coach', // AJOUT
  coach: {
    titre: 'Le défi, avec vos mots', // AJOUT
    consigne: 'Demandez à l\'apprenant de redire le défi avec ses mots. Est-ce qu\'il sait pourquoi c\'est un défi et pas un plan ?',
    defi: 'Temps de passage médian : 2 h, dans 6 mois.', // AJOUT (rappel du défi juste)
    bouton: 'Il a su le reformuler',
  },
};

// ---------------------------------------------------------------------------
// Acte 2 : aller voir (bible, section 5)
// ---------------------------------------------------------------------------

export const ACTE2 = {
  jetons: 6,
  titre: 'Aller voir',
  consigne: 'Touchez un poste pour l\'observer : 1 jeton par poste.',
  observer: { titre: 'Observer', detail: 'Une mesure chiffrée' }, // AJOUT (libellés des boutons)
  interviewer: { titre: 'Interviewer', detail: 'Une citation, parfois une idée' }, // AJOUT
  choisirQuestion: 'Choisissez une question :', // AJOUT
  dejaObserve: 'Déjà observé', // AJOUT
  dejaInterviewe: 'Déjà interviewé', // AJOUT
  plusDeJeton: 'Plus de jeton', // AJOUT
  faitOuOpinion: 'Fait ou opinion ?', // maquette
  boutonFait: "C'est un fait", // maquette
  boutonOpinion: "C'est une opinion", // maquette
  glisser: 'Glissez la carte : à gauche pour un fait, à droite pour une opinion.', // AJOUT
  indiceGauche: '← Fait', // AJOUT
  indiceDroite: 'Opinion →', // AJOUT
  planDescription: 'Plan du service vu de dessus : accueil, tri, salle d\'attente, 4 box, biologie et imagerie. Chaque poste est un bouton.', // AJOUT
  bienVu: 'Bien vu', // maquette
  rate: 'Raté', // maquette
  estUnFait: "c'est un fait", // AJOUT
  estUneOpinion: "c'est une opinion", // AJOUT
  obstacleRepere: 'Obstacle repéré', // AJOUT
  ideeDebloquee: 'Idée débloquée', // AJOUT
  continuer: 'Continuer', // AJOUT
  toucherPoste: 'Touchez un poste sur le plan pour dépenser un jeton.', // AJOUT
  terminer: 'Terminer la visite', // AJOUT
  voirSituation: 'Voir la situation actuelle', // AJOUT
  jetonsRestants: (n) => `${n} jeton${n > 1 ? 's' : ''} restant${n > 1 ? 's' : ''} sur 6`, // AJOUT
  /** Écran coach pendant l'acte 2 : relances suggérées. */
  relancesCoach: [
    '« Tu l\'as vu toi-même ou on te l\'a dit ? »',
    '« Ce chiffre, il a été mesuré sur combien de patients ? »',
    '« Pourquoi ce poste plutôt qu\'un autre ? »',
  ],
  coteCoach: 'Côté coach : relancez', // AJOUT
  bilan: {
    titre: 'La situation actuelle', // vocabulaire de la bible
    chapo: 'Le storyboard se remplit avec ce que vous avez vu sur le terrain.', // AJOUT
    mesures: 'Situation actuelle', // AJOUT
    aucuneMesure: 'Aucune mesure : vous n\'avez rien observé vous-mêmes.', // AJOUT
    obstacles: 'Obstacles repérés, à confirmer', // bible : post-its gris « à confirmer »
    aucunObstacle: 'Aucun obstacle repéré. Ils se révéleront d\'eux-mêmes en cours de route.', // AJOUT
    idees: 'Idées du terrain', // AJOUT
    tri: (bons, total) => `Tri fait ou opinion : ${bons} bonne${bons > 1 ? 's' : ''} réponse${bons > 1 ? 's' : ''} sur ${total}`, // AJOUT
    continuer: 'Passer à la condition cible', // AJOUT
  },
};

/**
 * Les 6 postes, avec les chiffres de la variante A. Les autres variantes les modifient (VARIANTES_POSTES).
 * revele : obstacles repérés par l'action. idee : idée du terrain débloquée (réutilisable à l'acte 4).
 * mesure : le chiffre mis en avant sur la fiche (AJOUT, extrait du texte de la bible).
 * resume : la ligne reportée dans la « situation actuelle » du storyboard (AJOUT, extrait du texte de la bible).
 */
export const POSTES = {
  accueil: {
    nom: 'Accueil',
    personnage: 'josiane',
    observer: {
      mesure: { valeur: '4 min', libelle: 'de saisie par patient' },
      texte: "Saisie du dossier : **4 min** par patient, dont 1 min 30 de ressaisie. Attente avant l'accueil : **5 min** (mesuré sur 15 patients).",
      resume: "Accueil : saisie de 4 min par patient, dont 1 min 30 de ressaisie",
      carte: {
        citation: "J'ai saisi l'identité, l'adresse et le motif. Karim va tout reprendre au tri.",
        auteur: 'josiane', precision: 'au téléphone',
        reponse: 'fait', explication: "Elle décrit ce qu'elle fait, c'est vérifiable.",
      },
      revele: ['O4'],
    },
    interviews: [
      {
        question: "Qu'est-ce qui a changé en 25 ans ?",
        citation: "De mon temps, les gens venaient pour de vraies urgences. Maintenant on vient pour un ongle cassé.",
        auteur: 'josiane', reponse: 'opinion', explication: 'Une généralisation nostalgique, rien de mesuré.',
      },
      {
        question: "Qu'est-ce qui vous ferait gagner du temps ?",
        citation: "Si Karim et moi on remplissait le même formulaire, on ne taperait pas deux fois la même chose.",
        auteur: 'josiane', reponse: 'fait', explication: 'Elle décrit une double saisie réelle.',
        idee: 'josiane', revele: ['O4'],
      },
    ],
  },
  tri: {
    nom: 'Tri',
    personnage: 'karim',
    observer: {
      mesure: { valeur: '6 min', libelle: 'de tri par patient' },
      texte: "Tri : **6 min** par patient. Attente avant le tri : **3 min**. Karim est occupé **41 %** du temps, mais bien plus entre 10 h et 14 h (mesuré sur 3 jours).",
      resume: 'Tri : 6 min par patient, Karim occupé 41 % du temps, bien plus de 10 h à 14 h',
      carte: {
        citation: "Les prises de sang, on ne les lance qu'après le passage du médecin.",
        auteur: 'karim', reponse: 'fait', explication: 'Une pratique du service, vérifiable.',
      },
      revele: ['O1'],
    },
    interviews: [
      {
        question: "Qu'est-ce qui vous fait perdre du temps ?",
        citation: 'Je ressaisis ce que Josiane a déjà tapé, et le téléphone sonne toutes les 5 minutes.',
        auteur: 'karim', reponse: 'fait', explication: 'Des tâches précises et observables.',
        revele: ['O4'],
      },
      {
        question: 'Si vous aviez une baguette magique ?',
        citation: "Je lancerais les prises de sang dès le tri. Dans l'hôpital où j'étais avant, on avait un protocole pour ça.",
        auteur: 'karim', reponse: 'fait', explication: 'Un fait, avec une idée à tester.',
        idee: 'karim',
      },
    ],
  },
  attente: {
    nom: "Salle d'attente",
    personnage: 'robert',
    observer: {
      mesure: { valeur: '30 min', libelle: "d'attente avant le médecin" },
      texte: "Attente avant de voir un médecin : **30 min** en médiane depuis l'arrivée, mais jusqu'à 2 h aux heures de pointe. Les cas légers (**45 %** des patients) passent après tous les autres, pour **15 min** de soins. Chaque jour, **2 patients** repartent sans avoir été vus.",
      resume: "Attente avant le médecin : 30 min, jusqu'à 2 h en pointe. Cas légers : 45 % des patients. 2 départs sans soins par jour",
      carte: {
        citation: "Ça fait 2 heures que j'attends pour une entorse. Le monsieur avec le genou est passé avant moi alors qu'il est arrivé après !",
        auteur: 'robert', reponse: 'fait', nuance: 'à nuancer',
        explication: "Son attente est réelle. Il ne sait pas pourquoi l'autre patient est passé avant : la gravité décide de l'ordre.",
      },
      revele: ['O2'],
    },
    interviews: [
      {
        question: 'Comment se passe votre attente ?',
        // Changé le 02/12/2026 : « le pire hôpital de France » visait un vrai hôpital depuis le passage au CHU de Toulouse
        citation: 'Franchement, les urgences, c\'est toujours pire que partout ailleurs.',
        auteur: 'lucas', reponse: 'opinion', explication: 'Un jugement global, sans comparaison.',
      },
      {
        question: 'Pourquoi êtes-vous venue aux urgences ?',
        citation: 'Mon médecin traitant ne pouvait pas me prendre avant jeudi, et ma fille a 39,5 de fièvre.',
        auteur: 'diallo', reponse: 'fait', explication: 'Elle décrit sa situation, c\'est vérifiable.', // explication : AJOUT
      },
    ],
  },
  box: {
    nom: 'Box de consultation',
    personnage: 'lemaire',
    observer: {
      mesure: { valeur: '2 h 50', libelle: "d'attente d'un lit" },
      texte: 'Consultation : **25 min** en médiane. Les patients à hospitaliser attendent un lit **2 h 50** en moyenne, souvent dans un box. Le soir, jusqu\'à **3 box sur 4** sont ainsi bloqués.',
      resume: "Consultation : 25 min. Attente d'un lit : 2 h 50, jusqu'à 3 box sur 4 bloqués le soir",
      carte: {
        citation: 'Le téléphone ! Encore ! On m\'interrompt toutes les 5 minutes !',
        auteur: 'lemaire', reponse: 'opinion', nuance: 'à vérifier',
        explication: 'Il a l\'impression d\'être interrompu sans cesse. Il faudrait compter pour en faire un fait.',
      },
      revele: ['O6'],
    },
    interviews: [
      {
        question: "D'où vient le problème, selon vous ?",
        citation: 'C\'est simple : la moitié des gens n\'ont rien à faire ici. Et les jeunes médecins sont trop lents.',
        auteur: 'lemaire', reponse: 'opinion', explication: 'Il cherche des coupables, sans données.',
      },
      {
        question: "Qu'est-ce qui vous bloque concrètement ?",
        citation: 'Mme Petit attend un lit en cardiologie depuis 4 heures. Elle occupe mon box, je ne peux voir personne d\'autre.',
        auteur: 'lemaire', reponse: 'fait', explication: 'Il révèle l\'obstacle des lits d\'aval.',
        revele: ['O6'],
      },
    ],
  },
  biologie: {
    nom: 'Biologie',
    personnage: 'technicienne',
    observer: {
      mesure: { valeur: '1 h 40', libelle: 'entre prescription et résultat' },
      texte: 'Délai entre la prescription et le résultat : **1 h 40** en moyenne. Plus d\'un patient sur deux a une prise de sang. Les tubes ne partent au labo que **toutes les 1 h 30**.',
      resume: 'Biologie : 1 h 40 entre prescription et résultat, tubes envoyés toutes les 1 h 30',
      carte: {
        citation: 'Les tubes partent au labo par paquets, quand quelqu\'un a le temps d\'y aller.',
        auteur: 'infirmiere', reponse: 'fait', explication: 'Une organisation observable.',
      },
      revele: ['O1'],
    },
    interviews: [
      {
        question: "Combien de temps prend l'analyse elle-même ?",
        citation: '35 minutes une fois que le tube est chez nous. Le reste, c\'est de l\'attente.',
        auteur: 'technicienne', reponse: 'fait', explication: 'Il distingue le temps de travail du temps d\'attente.',
        revele: ['O1'],
      },
      {
        question: 'Que faudrait-il changer ?',
        citation: 'Il faut un automate neuf, celui-là a 12 ans.',
        auteur: 'technicienne', reponse: 'opinion', explication: 'L\'analyse ne prend que 35 min, l\'automate n\'est pas le goulot.',
        revele: ['O1'],
      },
    ],
  },
  imagerie: {
    nom: 'Imagerie',
    personnage: 'theo',
    observer: {
      mesure: { valeur: '30 min', libelle: "d'attente d'un brancardier" },
      texte: "Attente d'un brancardier : **30 min** en moyenne. Examen : **10 min**. Le scanner n'est occupé que **41 %** du temps. **40 %** des patients passent en imagerie. Théo est occupé **67 %** du temps.",
      resume: "Brancardier : 30 min d'attente, Théo occupé 67 % du temps. Scanner occupé 41 % du temps",
      carte: {
        citation: '18 kilomètres hier. Ma montre a cru que je courais un semi-marathon.',
        auteur: 'theo', reponse: 'fait', explication: 'Mesuré par sa montre. Il fait tous les trajets seul.',
      },
      revele: ['O5'],
    },
    interviews: [
      {
        question: 'Pourquoi les patients attendent-ils l\'imagerie ?',
        citation: 'Il faudrait un deuxième scanner, tout le monde le dit.',
        auteur: 'theo', reponse: 'opinion',
        explication: '« Tout le monde le dit » n\'est pas une mesure, et le scanner est libre près de 60 % du temps.',
      },
      {
        question: 'Comment vous organisez vos trajets ?',
        citation: 'Je fais un aller-retour par patient. Pour ceux qui marchent, un fauteuil roulant suffirait, mais ils sont tous rangés au 2e étage.',
        auteur: 'theo', reponse: 'fait', explication: 'Un fait, avec une idée à tester.',
        idee: 'theo', revele: ['O5'],
      },
    ],
  },
};

/** Ordre des postes sur le plan et dans les listes. */
export const ORDRE_POSTES = ['accueil', 'tri', 'attente', 'box', 'biologie', 'imagerie'];

/**
 * Modifications des postes selon la variante (bible, section 8). Les chiffres qui ne sont pas dans la bible
 * viennent du moteur (calibrage, 8 graines) et sont marqués AJOUT.
 */
export const VARIANTES_POSTES = {
  B: {
    biologie: {
      observer: {
        mesure: { valeur: '1 h 47', libelle: 'entre prescription et résultat' },
        texte: 'Délai entre la prescription et le résultat : **1 h 47** en moyenne. Plus d\'un patient sur deux a une prise de sang. Les tubes partent au labo **toutes les heures**, portés à pied.', // AJOUT (envois horaires, moteur)
        resume: 'Biologie : 1 h 47 entre prescription et résultat, tubes portés à pied',
        carte: {
          citation: 'Le pneumatique est en panne, on porte les tubes à pied.',
          auteur: 'infirmiere', reponse: 'fait', explication: 'Une panne constatée, vérifiable.', // explication : AJOUT
        },
        revele: ['O7', 'O1'],
      },
    },
  },
  C: {
    attente: {
      observer: {
        mesure: { valeur: '40 min', libelle: "d'attente avant le médecin" }, // AJOUT (moteur : 38 min)
        texte: "Attente avant de voir un médecin : **40 min** en médiane depuis l'arrivée, mais jusqu'à 2 h aux heures de pointe. Les cas légers (**55 %** des patients) passent après tous les autres, pour **15 min** de soins. Chaque jour, **7 patients** repartent sans avoir été vus.",
        resume: "Attente avant le médecin : 40 min, jusqu'à 2 h en pointe. Cas légers : 55 % des patients. 7 départs sans soins par jour",
      },
    },
    box: {
      observer: {
        mesure: { valeur: '30 min', libelle: 'de consultation' }, // AJOUT (consultations 22 % plus longues)
        texte: 'Consultation : **30 min** en médiane. Les patients à hospitaliser attendent un lit **2 h 50** en moyenne, souvent dans un box. Le soir, jusqu\'à **3 box sur 4** sont ainsi bloqués.',
        resume: "Consultation : 30 min. Attente d'un lit : 2 h 50, jusqu'à 3 box sur 4 bloqués le soir",
        carte: {
          citation: '11 interruptions par heure, comptées sur 2 heures.',
          auteur: 'vous', reponse: 'fait', explication: 'Un comptage sur le terrain : c\'est une mesure.', // explication : AJOUT
        },
        revele: ['O8', 'O6'],
        idee: 'lemaire', // AJOUT : l'idée de Dr Lemaire se débloque en observant le box
      },
    },
    biologie: {
      observer: {
        mesure: { valeur: '1 h 25', libelle: 'entre prescription et résultat' }, // AJOUT (moteur)
        texte: 'Délai entre la prescription et le résultat : **1 h 25** en moyenne. Plus d\'un patient sur deux a une prise de sang. Les tubes ne partent au labo que **toutes les heures**.',
        resume: 'Biologie : 1 h 25 entre prescription et résultat, tubes envoyés toutes les heures',
      },
    },
    imagerie: {
      observer: {
        mesure: { valeur: '20 min', libelle: "d'attente d'un brancardier" }, // AJOUT (moteur)
        texte: "Attente d'un brancardier : **20 min** en moyenne. Examen : **10 min**. Le scanner n'est occupé que **40 %** du temps. **40 %** des patients passent en imagerie. Théo est occupé **61 %** du temps.",
        resume: "Brancardier : 20 min d'attente, Théo occupé 61 % du temps. Scanner occupé 40 % du temps",
      },
    },
  },
  D: {
    accueil: {
      observer: {
        mesure: { valeur: '6 min 30', libelle: 'de saisie par patient' },
        texte: "Saisie du dossier : **6 min 30** par patient, dont 3 min 30 de ressaisie. Attente avant l'accueil : **12 min** (mesuré sur 15 patients).", // attente : AJOUT (moteur)
        resume: "Accueil : saisie de 6 min 30 par patient, dont 3 min 30 de ressaisie",
      },
    },
    tri: {
      observer: {
        mesure: { valeur: '8 min 30', libelle: 'de tri par patient' },
        texte: 'Tri : **8 min 30** par patient, dont 3 min 30 de ressaisie. Attente avant le tri : **16 min**. Karim est occupé **58 %** du temps, et bien plus entre 10 h et 14 h (mesuré sur 3 jours).', // occupation : AJOUT (moteur)
        resume: 'Tri : 8 min 30 par patient, dont 3 min 30 de ressaisie. Attente avant le tri : 16 min',
        revele: ['O1', 'O3'], // AJOUT : en variante D, le tri déborde dès le départ
      },
    },
    attente: {
      observer: {
        mesure: { valeur: '45 min', libelle: "d'attente avant le médecin" }, // AJOUT (moteur)
        texte: "Attente avant de voir un médecin : **45 min** en médiane depuis l'arrivée, mais jusqu'à 2 h aux heures de pointe. Les cas légers (**45 %** des patients) passent après tous les autres, pour **15 min** de soins. Chaque jour, **2 patients** repartent sans avoir été vus.",
        resume: "Attente avant le médecin : 45 min, jusqu'à 2 h en pointe. Cas légers : 45 % des patients. 2 départs sans soins par jour",
      },
    },
    biologie: {
      observer: {
        mesure: { valeur: '1 h 25', libelle: 'entre prescription et résultat' }, // AJOUT (moteur)
        texte: 'Délai entre la prescription et le résultat : **1 h 25** en moyenne. Plus d\'un patient sur deux a une prise de sang. Les tubes ne partent au labo que **toutes les heures**.',
        resume: 'Biologie : 1 h 25 entre prescription et résultat, tubes envoyés toutes les heures',
      },
    },
    imagerie: {
      observer: {
        mesure: { valeur: '25 min', libelle: "d'attente d'un brancardier" }, // AJOUT (moteur)
        texte: "Attente d'un brancardier : **25 min** en moyenne. Examen : **10 min**. Le scanner n'est occupé que **41 %** du temps. **40 %** des patients passent en imagerie. Théo est occupé **67 %** du temps.",
        resume: "Brancardier : 25 min d'attente, Théo occupé 67 % du temps. Scanner occupé 41 % du temps",
      },
    },
  },
};

/** Idées du terrain : débloquées en interview, réutilisables à l'acte 4 (+8 de moral). */
export const IDEES = {
  josiane: { titre: 'Formulaire unique accueil-tri', carte: 'formulaire-unique', personnage: 'josiane' },
  karim: { titre: 'Prélever dès le tri', carte: 'prelever-tri', personnage: 'karim' },
  theo: { titre: 'Fauteuils en libre-service', carte: 'fauteuils', personnage: 'theo' },
  lemaire: {
    titre: "Un seul téléphone, tenu par l'IOA", carte: 'telephone-unique', personnage: 'lemaire',
    citation: '« Qu\'on me fiche la paix avec ce téléphone ! »',
  },
};

// ---------------------------------------------------------------------------
// Acte 3 : la condition cible (bible, section 6)
// ---------------------------------------------------------------------------

export const ACTE3 = {
  titre: 'La condition cible',
  consigne: 'Le défi, c\'est 2 h dans 6 mois. Quelle est votre **prochaine marche**, d\'ici **2 semaines** ? Assemblez votre condition cible.',
  colonnes: [
    {
      id: 'indicateur', titre: 'Indicateur',
      blocs: [
        { id: 'passage', texte: 'Temps de passage médian', phrase: 'le temps de passage médian est', mesure: 'mediane' },
        { id: 'biologie', texte: 'Délai prescription → résultat', phrase: 'le délai prescription → résultat est', mesure: 'delaiBiologie' },
        { id: 'legers', texte: 'Attente des cas légers', phrase: "l'attente des cas légers est", mesure: 'attenteLegers' },
        // Blocs pièges : ce sont des actions, pas des états
        { id: 'embaucher', texte: 'Embaucher un médecin', piege: true },
        { id: 'scanner', texte: 'Acheter un scanner', piege: true },
        { id: 'motiver', texte: "Motiver l'équipe", piege: true },
        { id: 'audit', texte: 'Faire un audit', piege: true },
      ],
    },
    {
      id: 'valeur', titre: 'Valeur',
      blocs: [
        { id: '2h50', texte: '≤ 2 h 50', indicateur: 'passage', minutes: 170 },
        { id: '60min', texte: '≤ 60 min', indicateur: 'biologie', minutes: 60 },
        { id: '30min', texte: '≤ 30 min', indicateur: 'legers', minutes: 30 },
        { id: '0min', texte: '0 minute', irrealiste: true, minutes: 0 },
      ],
    },
    {
      id: 'echeance', titre: 'Échéance',
      blocs: [
        { id: '2sem', texte: 'Dans 2 semaines', semaines: 2 },
        { id: '1sem', texte: 'Dans 1 semaine', semaines: 1 },
        { id: '6mois', texte: 'Dans 6 mois', semaines: 26, tropLoin: true },
      ],
    },
    {
      id: 'perimetre', titre: 'Périmètre',
      blocs: [
        { id: '10h22h', texte: 'De 10 h à 22 h' },
        { id: '80pc', texte: 'Pour 80 % des patients' },
      ],
    },
  ],
  incoherent: 'Cette valeur ne correspond pas à cet indicateur.',
  apercu: 'Votre condition cible', // AJOUT
  incomplet: 'Choisissez un bloc dans chaque colonne.', // AJOUT
  proposer: 'Proposer la cible au coach', // AJOUT
  renvoi: 'Votre coach vous renvoie avec une question :', // AJOUT
  coach: {
    titre: 'La grille du coach', // AJOUT
    consigne: 'Cochez chaque critère rempli, puis validez ou renvoyez l\'apprenant avec une question.', // AJOUT (d'après la bible)
    proposee: 'La condition cible proposée', // AJOUT
    criteres: [
      { id: 'mesurable', texte: 'La cible est-elle **mesurable** ?' },
      { id: 'etat', texte: 'Est-ce un **état**, et non une action ?' },
      { id: 'horizon', texte: "L'horizon est-il **court** (1 à 2 semaines) ?" },
      { id: 'ambitieuse', texte: 'Est-elle **ambitieuse mais atteignable** ?' },
      { id: 'direction', texte: 'Va-t-elle **dans la direction du défi** ?' },
    ],
    valider: 'Valider la cible', // AJOUT
    renvoyer: 'Renvoyer avec une question', // AJOUT
  },
  exemple: 'Dans 2 semaines, le temps de passage médian est ≤ 2 h 50 de 10 h à 22 h.',
  /** Binôme en retard (section 7 du cahier des charges) : le jeu retient la cible de l'exemple ci-dessus. AJOUT */
  parDefaut: { indicateur: 'passage', valeur: '2h50', echeance: '2sem', perimetre: '10h22h' },
};

// ---------------------------------------------------------------------------
// Acte 4 : expérimenter (bible, section 7)
// ---------------------------------------------------------------------------

/** Post-its des obstacles. alerte : message quand l'obstacle se révèle de lui-même (AJOUT, sauf O5). */
export const OBSTACLES_TEXTES = {
  O1: { postit: "Les prises de sang ne sont lancées qu'après la consultation.", alerte: 'Nouveau : les résultats de biologie se font attendre.', poste: 'biologie' },
  O2: { postit: 'Les cas légers attendent derrière les cas graves.', alerte: "Nouveau : la salle d'attente déborde de cas légers.", poste: 'attente' },
  O3: { postit: 'Le tri déborde entre 10 h et 14 h.', alerte: 'Nouveau : la file s\'allonge au tri.', poste: 'tri' },
  O4: { postit: "Le dossier est saisi deux fois, à l'accueil puis au tri.", alerte: "Nouveau : la file s'allonge à l'accueil.", poste: 'accueil' },
  O5: { postit: "Un seul brancardier fait tous les trajets vers l'imagerie.", alerte: "Nouveau : la file s'allonge en imagerie.", poste: 'imagerie' },
  O6: { postit: "Des box sont bloqués par des patients qui attendent un lit d'hospitalisation.", alerte: 'Nouveau : les box sont bloqués par des patients qui attendent un lit.', poste: 'box' },
  O7: { postit: 'Le pneumatique vers le labo est en panne depuis 3 semaines.', alerte: 'Nouveau : les tubes mettent une éternité à arriver au labo.', poste: 'biologie' },
  O8: { postit: 'Les médecins sont interrompus en moyenne toutes les 6 minutes.', alerte: "Nouveau : les consultations s'éternisent.", poste: 'box' },
};

/**
 * Textes des cartes d'expérience. Coûts, moral et effets sur le moteur : scenario.js.
 * charge : la charge pour l'équipe affichée sur la carte (AJOUT, sauf « Charge accrue au tri », maquette).
 * poste : où s'affiche la bulle des effets cachés sur le plan.
 * effets : effets cachés révélés après la simulation ; le premier qui s'applique est retenu
 *   (variantes : seulement dans ces variantes ; sauf : seulement si cette carte n'est pas déjà en place).
 */
export const CARTES_TEXTES = {
  'prelever-tri': {
    titre: 'Prélever dès le tri', detail: '(protocole infirmier)', charge: 'Charge accrue au tri', poste: 'tri',
    effets: [
      { variantes: ['D'], sauf: 'formulaire-unique', texte: 'Le tri, déjà chargé par la paperasse, sature : la file au tri explose. Moral de Karim −5.' },
      { texte: 'Le tri prend 2 min de plus par patient : la file d\'attente au tri grossit, et le goulot se déplace vers le tri. Moral de Karim −5.' },
    ],
  },
  'coursier-labo': {
    titre: 'Coursier dédié vers le labo', charge: 'Aucune pour l\'équipe', poste: 'biologie',
    effets: [
      { variantes: ['A'], texte: 'Les tubes partent toutes les 30 min au lieu d\'1 h 30.' },
      { variantes: ['B'], texte: 'Les tubes partent plus souvent, mais toujours à pied : le pneumatique reste en panne.' },
      { texte: 'Les tubes partent toutes les 30 min. Effet plus faible : les envois étaient déjà fréquents.' },
    ],
  },
  'automate-bio': {
    titre: 'Acheter un automate de biologie', charge: 'Livré dans 3 mois', poste: 'biologie',
    effets: [{ texte: 'Livré dans 3 mois. L\'analyse ne prenait que 35 min : le problème était l\'attente des tubes.' }],
  },
  'circuit-court-renfort': {
    titre: 'Circuit court avec un médecin en renfort', detail: 'pour les cas légers, de 12 h à 20 h', charge: 'Réorganisation des médecins', poste: 'attente',
    effets: [{ texte: 'Moral des médecins −3 (réorganisation).' }],
  },
  'circuit-court-interne': {
    titre: "Un médecin de l'équipe dédié aux cas légers", detail: 'sans renfort', charge: 'Réorganisation des médecins', poste: 'box',
    effets: [{ texte: 'Les urgents et les standards perdent un médecin aux heures de pointe et attendent plus. Une expérience qui échoue : à comprendre, puis à défaire.' }],
  },
  'maison-medicale': {
    titre: 'Convention avec la maison médicale de garde voisine', charge: 'Aucune pour l\'équipe', poste: 'attente',
    effets: [{ texte: '1 cas léger sur 5 est réorienté en journée.' }],
  },
  affiche: {
    titre: 'Affiche « N\'allez aux urgences que si c\'est grave »', charge: 'Aucune pour l\'équipe', poste: 'attente',
    effets: [{ texte: 'Aucun effet mesurable. C\'était une opinion de Dr Lemaire.' }],
  },
  'grille-tri': {
    titre: 'Grille de tri standardisée', detail: '(questions dans un ordre fixe)', charge: 'Formation courte au tri', poste: 'tri',
    effets: [{ texte: 'Le tri gagne 4 min par patient. Inutile tant que le tri n\'est pas le goulot.' }],
  },
  'renfort-ioa': {
    titre: 'Une 2e IOA de 10 h à 14 h', charge: 'Une infirmière en renfort', poste: 'tri',
    effets: [{ texte: 'Moral +5. Cher pour un gain modeste.' }],
  },
  'telephone-tri': {
    titre: 'Karim répond au téléphone ET trie', detail: '(statu quo renforcé)', charge: 'Charge accrue au tri', poste: 'tri',
    effets: [{ texte: 'Moral −10. Ce n\'est pas une expérience, c\'est un piège.' }],
  },
  'formulaire-unique': {
    titre: 'Formulaire unique partagé accueil-tri', charge: 'Accueil et tri à former', poste: 'accueil',
    effets: [{ texte: 'Moral +5 (Josiane et Karim). Supprime la ressaisie à l\'accueil et au tri.' }],
  },
  logiciel: {
    titre: 'Nouveau logiciel des urgences', charge: 'Livré dans 6 mois', poste: 'accueil',
    effets: [{ texte: 'Livré dans 6 mois.' }],
  },
  fauteuils: {
    titre: 'Fauteuils roulants en libre-service', detail: 'pour les patients qui marchent', charge: 'Aucune pour l\'équipe', poste: 'imagerie',
    effets: [{ texte: 'Moral de Théo +5. Le meilleur rapport gain/coût du jeu.' }],
  },
  tournees: {
    titre: 'Regrouper les trajets', detail: 'en tournées toutes les 20 min', charge: 'Théo réorganise ses trajets', poste: 'imagerie',
    effets: [{ texte: 'Les patients attendent le départ de la tournée, mais Théo transporte plusieurs patients à la fois.' }],
  },
  'brancardier-2': {
    titre: 'Un 2e brancardier', charge: 'Un brancardier en renfort', poste: 'imagerie',
    effets: [{ texte: 'Aucun effet caché.' }],
  },
  'scanner-2': {
    titre: 'Acheter un 2e scanner', charge: 'Aucune pour l\'équipe', poste: 'imagerie',
    effets: [{ texte: 'Le scanner n\'était occupé que 41 % du temps. Moral −5 (« Encore un achat inutile… »).' }],
  },
  'salon-sortie': {
    // MODIFIÉ le 04/12/2026 : détail sans le « : » du début (section 24.2)
    titre: 'Salon de sortie', detail: 'Installer les patients en attente de lit dans un espace dédié', charge: 'Un espace à aménager', poste: 'box',
    effets: [{ texte: 'Les box se libèrent, mais Mme Petit attend toujours son lit : le problème de fond reste entier.' }],
  },
  'liberer-lits': {
    titre: "Demander aux services d'hospitalisation de libérer les lits avant 11 h", charge: 'Négociation avec les étages', poste: 'box',
    effets: [{ texte: 'Réponse des services : « Ce n\'est pas votre périmètre. »' }],
  },
  'remonter-direction': {
    titre: "Remonter l'obstacle à la direction avec vos mesures", charge: 'Un point chiffré à préparer', poste: 'box',
    effets: [{ texte: 'Sophie Delorme : « Enfin des chiffres précis. Je réunis les chefs de service lundi. » Points de rigueur +20.' }],
  },
  'reparer-pneumatique': {
    titre: 'Faire réparer le pneumatique', charge: 'Aucune pour l\'équipe', poste: 'biologie',
    effets: [{ texte: 'Nadia : « Personne ne l\'avait signalé… Heureusement que vous êtes allés voir. »' }],
  },
  'sans-interruption': {
    titre: '20 min sans interruption', detail: 'par médecin et par heure', charge: 'Discipline de toute l\'équipe', poste: 'box',
    effets: [{ texte: 'Moral des médecins +5.' }],
  },
  'telephone-unique': {
    titre: "Un seul téléphone du service, tenu par l'IOA", charge: 'Charge accrue au tri', poste: 'tri',
    effets: [{ texte: 'Charge de Karim : tri +1 min.' }],
  },
  'plus-vite': {
    titre: "Demander aux médecins d'aller plus vite", charge: 'Pression sur les médecins', poste: 'box',
    effets: [{ texte: 'Moral −15. Chercher un coupable n\'est pas une expérience.' }],
  },
};

/** Piège transversal « Tout réorganiser d'un coup » (coût et cartes appliquées : scenario.js). */
export const REORGANISER = {
  titre: "Tout réorganiser d'un coup",
  detail: '3 changements à la fois', // AJOUT
  charge: "Toute l'équipe d'un coup", // AJOUT
  poste: 'attente',
  effet: 'Trois changements à la fois : le résultat est impossible à attribuer. Les points d\'apprentissage du cycle sont nuls. Moral −10.',
  nadia: 'Ça a bougé… mais vous savez pourquoi ?',
};

export const ACTE4 = {
  titre: 'Expérimenter',
  cycle: (n) => `Cycle ${n} sur 4`, // AJOUT
  courbe: { titre: 'Temps de passage médian', unite: 'en heures', depart: 'Départ', cycle: (n) => `Cycle ${n}`, defi: 'Défi 2 h', cible: (v) => `Cible ${v}`, crise: 'Lits pleins' }, // maquette
  situation: 'Situation actuelle', // vocabulaire
  ouCaCoince: 'Où les patients attendent le plus', // AJOUT
  parking: {
    titre: 'Le parking des obstacles', // AJOUT
    consigne: 'Choisissez **un seul** obstacle à traiter cette semaine.', // AJOUT
    aConfirmer: 'À confirmer', // bible
    traite: (n) => `Traité au cycle ${n}`, // AJOUT
    nouveau: 'Nouveau', // bible
    horsPerimetre: 'Hors du périmètre de l\'équipe ?', // AJOUT
  },
  preparation: {
    obstacle: 'Obstacle traité', // maquette
    changer: "Changer d'obstacle", // AJOUT
    experience: 'Votre expérience', // maquette
    ideeDe: (nom) => `Idée de ${nom}`, // maquette
    budgetInsuffisant: 'Budget insuffisant', // bible
    dejaEnPlace: 'Déjà en place', // AJOUT
    prediction: 'Selon vous, le temps de passage médian va passer à…',
    pasEncore: 'Pas encore de prédiction', // AJOUT (lecteur d'écran, section 23.3)
    reperePlancher: '2 h 00', // AJOUT
    repereActuel: 'Actuel', // maquette
    verrou: 'En attente de votre coach', // maquette
    noteVerrou: 'Votre coach doit valider avant le lancement.', // maquette
    passerAuCoach: "Passer l'appareil au coach", // AJOUT (mode un seul appareil)
    choisirCarte: 'Choisissez une expérience.', // AJOUT
    feuVert: 'Feu vert du coach', // AJOUT
    lancer: 'Lancer la semaine simulée', // AJOUT
    modifie: 'Vous avez modifié votre expérience : le coach doit la revalider.', // AJOUT
  },
  /**
   * Coaching « Trouvez la faille » (cahier des charges, section 23.6). MODIFIÉ : les 5 questions ne se posent plus
   * une à une. Le coach lit d'un coup les réponses de l'apprenant, signale celles qui clochent, puis pose à voix
   * haute la question de relance de chaque faille. Au cycle 1, un repère sous chaque réponse dit quoi vérifier.
   */
  coach: {
    titre: (n) => `Coaching, cycle ${n}`, // maquette
    sousTitre: 'Trouvez la faille', // AJOUT
    consigne: "Voici ce que répond l'apprenant aux 5 questions. Une ou deux réponses peuvent clocher, ou aucune. Touchez celles qui vous semblent fragiles.", // AJOUT
    guide: (gain, perte) => `Sous chaque réponse, un repère vous dit quoi vérifier. Une faille trouvée rapporte ${gain} points, une réponse signalée à tort en coûte ${perte}.`, // AJOUT
    repere: 'À vérifier :', // AJOUT
    signaler: 'Signaler cette réponse', // AJOUT (lecteur d'écran)
    signalee: 'Faille signalée', // AJOUT
    valider: 'Rien à redire : feu vert', // AJOUT
    renvoyer: (n) => `Renvoyer avec ${n} question${n > 1 ? 's' : ''}`, // AJOUT
    verdict: 'Le verdict', // AJOUT
    trouvee: (pts) => `Faille trouvée : +${pts}`, // AJOUT
    fausseAlerte: (pts) => `Fausse alerte : ${pts}`, // AJOUT
    manquee: 'Faille manquée', // AJOUT
    puces: { trouvee: 'Faille trouvée', fausse: 'Fausse alerte', manquee: 'Faille manquée' }, // AJOUT
    tenait: (n) => `La réponse ${n} tenait.`, // AJOUT
    sansFaille: (pts) => `Aucune faille cette fois : bon feu vert, +${pts}.`, // AJOUT
    validerAvecFaille: (pts) => `Feu vert donné malgré une faille : ${pts}.`, // AJOUT
    poser: (n) => (n > 1 ? 'Posez-lui ces questions à voix haute :' : 'Posez-lui cette question à voix haute :'), // AJOUT
    reponse: (n) => `Réponse ${n}`, // AJOUT (lecteur d'écran)
    dejaSouleve: 'Déjà soulevé', // AJOUT
    deuxMains: "L'apprenant voit vos signalements et la question à lui poser sur son appareil.", // AJOUT (deux appareils)
    continuerValide: 'Continuer : feu vert donné', // AJOUT
    continuerRenvoi: "C'est posé : l'apprenant reprend la main", // AJOUT
    solution: 'Donner la solution (coûte 20 points)', // maquette
    solutionDonnee: (titre) => `Nadia vous souffle la meilleure expérience pour cet obstacle : « ${titre} ».`, // AJOUT
    score: 'Score de coach', // maquette
  },
  /**
   * Les failles que le coach peut trouver (section 23.6). AJOUT
   * Elles viennent toujours du jeu de l'apprenant, jamais du hasard : une partie sans faute n'en a aucune.
   * pourquoi : ce qui cloche, affiché au verdict. relance : la question à poser à voix haute.
   */
  failles: {
    obstacleNonVu: {
      pourquoi: "Cet obstacle est apparu dans les chiffres, mais personne n'est allé voir sur le terrain ce qui le cause.",
      relance: '« Qu\'avez-vous observé vous-même ? »',
    },
    plusieurs: {
      pourquoi: 'Plusieurs changements à la fois : impossible de savoir lequel aura joué.',
      relance: '« Si ça marche, saurez-vous ce qui a marché ? »',
    },
    piege: {
      pourquoi: 'Une solution séduisante (achat coûteux, consigne, pression sur l\'équipe) dont le lien avec la cause n\'est pas démontré.',
      relance: '« Qu\'est-ce qui vous fait penser que ça marchera ? »',
    },
    optimiste: {
      pourquoi: "Gagner autant en une seule semaine serait exceptionnel : aucune expérience du jeu n'en fait autant.",
      relance: '« Ce chiffre, d\'où vient-il ? »',
    },
    leconFausse: {
      pourquoi: 'La leçon tirée du cycle précédent ne colle pas à ce que la mesure a montré.',
      relance: '« Qu\'est-ce que la mesure vous permet vraiment de conclure ? »',
    },
  },
  /** Relance envoyée quand le coach n'a signalé que des réponses qui tenaient. AJOUT */
  relanceParDefaut: '« Comment le savez-vous ? »',
  /**
   * Les 5 questions du Kata de coaching, avec le repère affiché sous la réponse de l'apprenant (section 23.6).
   * MODIFIÉ : un seul repère par question, qui dit quoi vérifier.
   */
  questions: [
    { texte: 'Quelle est la condition cible ?', repere: 'Chiffrée et datée ? Alors rien à redire.' },
    {
      texte: 'Quelle est la situation actuelle ?',
      texteApresCycle1: "Qu'aviez-vous prévu, que s'est-il passé, qu'avez-vous appris ?",
      repere: 'Des chiffres mesurés, pas une impression ?',
      repereApresCycle1: "La leçon colle-t-elle aux chiffres ? Pas mieux qu'avant : on ne garde pas.",
    },
    { texte: 'Quels obstacles ? Lequel traitez-vous ?', repere: "Un seul obstacle, vu sur le terrain plutôt que deviné ?" },
    { texte: "Quelle est votre prochaine étape ? Qu'en attendez-vous ?", repere: 'Une carte qui agit sur la cause ? Un gain réaliste pour une seule semaine ?' },
    { texte: 'Quand pourrons-nous voir ce que nous avons appris ?', repere: 'Il sait quand on mesurera ?', reponse: 'À la fin de la semaine simulée.' },
  ],
  /** Les réponses de l'apprenant, écrites par le jeu à partir de sa partie (section 23.6). */
  reponses: {
    situation: (mediane, attente) => `Temps de passage médian : ${mediane}. L'attente la plus longue : ${attente}.`, // AJOUT
    retour: (avant, prevu, reel) => `Avant : ${avant}. Prévu : ${prevu}. Réel : ${reel}.`, // AJOUT
    lecon: (texte) => `J'en retiens : « ${texte} »`, // AJOUT
    perturbee: 'La semaine a été perturbée par un événement.', // AJOUT
    debordement: 'Le tri a débordé.', // AJOUT
    retourArriere: 'Nous sommes revenus en arrière.', // AJOUT
    obstacleTerrain: (postit) => `${postit} Je l'ai vu sur le terrain.`, // AJOUT
    obstacleNonVu: (postit) => `${postit} Je ne suis pas allé voir : il est apparu dans les chiffres.`, // AJOUT
    obstacleEmergent: (postit) => `${postit} Il est apparu avec notre dernier changement.`, // AJOUT
    obstacleCrise: (postit) => `${postit} Tout le service le voit.`, // AJOUT
    etape: (carte, prediction, ecart) => `${carte}. Je prédis ${prediction} (${ecart}).`, // maquette, écart AJOUT
    plusieurs: 'Plusieurs à la fois : je change tout d\'un coup.', // AJOUT
  },
  relances: [
    '« Comment le savez-vous ? »',
    '« Qu\'avez-vous observé vous-même ? »',
    '« Pourquoi cet obstacle plutôt qu\'un autre ? »',
    '« Qu\'est-ce qui vous fait penser que ça marchera ? »',
    '« Et si ça ne marche pas, qu\'aurez-vous appris ? »',
    '« Ce chiffre, d\'où vient-il ? »',
    '« Est-ce que ça rapproche de la condition cible ? »',
    '« Qui sur le terrain pourrait avoir une idée là-dessus ? »',
  ],
  renvoi: 'Votre coach vous renvoie. Répondez-lui à voix haute, puis modifiez votre expérience si besoin :', // MODIFIÉ (section 23.6)
  simulation: {
    titre: 'La semaine simulée', // AJOUT
    chapo: 'Une journée type de la semaine, en accéléré. Les patients circulent, les files grossissent ou se vident.', // AJOUT
    jour: 'Mercredi', // AJOUT
    passer: "Passer l'animation", // AJOUT
    lits: "En attente d'un lit", // AJOUT
    presents: 'Patients présents', // AJOUT
    medianeSemaine: 'Temps de passage médian de la semaine', // AJOUT
    voirResultat: 'Voir le résultat', // AJOUT
    chauffe: 'Ça coince ici', // AJOUT
  },
  resultat: {
    titre: 'Résultat', // AJOUT
    predit: 'Prédit', // maquette
    reel: 'Réel', // AJOUT
    ecart: (min, pts) => `Écart de ${min} min : +${pts} points d'apprentissage`, // AJOUT
    ecartReorganiser: (min) => `Écart de ${min} min, mais aucun point : le résultat est impossible à attribuer.`, // AJOUT
    mesures: 'Ce qui a changé dans le service', // AJOUT
    effets: 'Effets cachés révélés', // AJOUT
    moral: 'Moral de l\'équipe', // AJOUT
    budget: 'Budget', // AJOUT
    cibleAtteinte: 'Condition cible atteinte !', // AJOUT
    arretMaladie: 'Le moral est passé sous 30 : une infirmière est en arrêt maladie cette semaine. Tri +2 min par patient.', // AJOUT (bible : « un arrêt maladie peut survenir »)
    conclure: 'Tirer une conclusion', // AJOUT
    moralIdee: (nom) => `idée de ${nom} utilisée`, // AJOUT
    moralCarte: 'réaction de l\'équipe', // AJOUT
    moralReorganiser: 'tout réorganiser d\'un coup', // AJOUT
    moralArret: 'arrêt maladie', // AJOUT
  },
  /**
   * Conclusion tirée des données (cahier des charges, section 23.7). MODIFIÉ : les 3 conclusions à choisir
   * (juste, généralisation, coupable) sont remplacées par une question dont la réponse change à chaque cycle.
   * MODIFIÉ le 04/12/2026 (section 24.4) : la question « Où est le goulot maintenant ? » est retirée, car la réponse
   * était toujours la plus longue barre du tableau. Le goulot n'est plus qu'une information, au-dessus de la décision.
   */
  conclusion: {
    titre: "Ce que j'ai appris", // bible
    suivant: 'Passer au cycle suivant', // AJOUT
    terminer: "Terminer l'acte 4", // AJOUT
    points: (n) => `+${n} points d'apprentissage.`, // AJOUT
    goulot: {
      deplace: (avant, apres) => `Le goulot s'est déplacé : il était à l'étape « ${avant} », il est maintenant à « ${apres} ». C'est là qu'il faudra regarder.`, // AJOUT
      inchange: (etape) => `Le goulot n'a pas bougé : « ${etape} ». Il résiste encore.`, // AJOUT
      note: (etape) => `Goulot : ${etape.toLowerCase()}.`, // AJOUT (storyboard, colonne « Appris »)
    },
    decision: {
      question: 'Garder, ajuster ou abandonner ?', // AJOUT
      consigne: 'Que faites-vous de cette expérience ?', // AJOUT
      options: {
        garder: { titre: 'Garder', aide: 'Le changement aide : on le garde.' },
        ajuster: { titre: 'Ajuster', aide: "L'idée tient, mais il faut la corriger." },
        abandonner: { titre: 'Abandonner', aide: "Cette piste n'agit pas sur le goulot : on la laisse." },
      }, // AJOUT
      /** Ce que l'apprenant en retient, repris au coaching du cycle suivant (réponse 2). */
      retenu: { garder: 'On garde ce changement.', ajuster: "On l'ajuste.", abandonner: 'On abandonne cette piste.' }, // AJOUT
      bien: 'Bonne décision.', // AJOUT
      pasCa: 'Pas tout à fait.', // AJOUT
    },
    /** Pourquoi, selon le type de résultat. Les décisions justes sont dans selecteurs.js (decisionsJustes). */
    explications: {
      conforme: 'Notre hypothèse semble juste : on garde ce changement et on regarde le prochain obstacle.',
      moinsBien: "L'effet existe mais il est plus faible que prévu : on le garde (ou on l'ajuste) et on va voir ce qui limite le gain.",
      effetSecondaire: "Le gain est réel, mais le tri déborde : il faut ajuster avant d'aller plus loin.",
      aucun: "Ce n'était pas le vrai goulot : cette piste n'agit pas, on la laisse. Il aurait fallu le vérifier sur le terrain avant d'investir.",
      pire: "Notre changement a eu l'effet inverse : on l'abandonne, on revient en arrière et on cherche à comprendre pourquoi.",
      horsPerimetre: "Cet obstacle dépend d'autres services : on garde ce qui aide, et on remonte nos mesures à la direction.",
      perturbee: "La semaine a été perturbée : ce seul chiffre ne permet pas de juger. On garde l'expérience et on mesure une semaine de plus.",
    }, // AJOUT (reprend les conclusions justes de la bible, section 8)
  },
  retour: {
    bouton: 'Revenir à la situation précédente',
    texte: 'Les effets sont annulés, mais pas le budget dépensé. Savoir abandonner une piste fait partie de la démarche : +10 points de rigueur.',
    fait: 'Retour en arrière effectué : le service est revenu à la situation précédente.', // AJOUT
  },
  echange: {
    titre: 'On échange !',
    texte: "L'apprenant devient coach, le coach devient apprenant.",
    nadia: 'Vous allez voir : poser les questions, c\'est plus dur que d\'y répondre.',
    bouton: "C'est fait, on continue", // AJOUT
  },
  crise: {
    titre: 'La crise des lits', // AJOUT
    texte: "Les étages sont pleins : l'attente d'un lit s'allonge de 60 % pour tout le monde.",
    avantApres: (avant, apres) => `Sans rien changer, le temps de passage médian passe de ${avant} à ${apres} cette semaine.`, // AJOUT
    message: "Certains obstacles dépassent le périmètre de l'équipe. Le Kata aide à les **rendre visibles et chiffrés**, pas à les supprimer seul.",
    bouton: 'Voir le parking des obstacles', // AJOUT
  },
};

/** Réactions de patients, selon le résultat. */
export const REACTIONS = {
  grosGain: [
    { personnage: 'robert', texte: '1 h 50 cette fois ! Je n\'ai même pas eu le temps de finir mon mot fléché.' },
    { personnage: 'diallo', texte: 'On a eu la prise de sang tout de suite. Ma fille dort déjà dans la voiture.', biologie: true },
  ],
  petitGain: [
    { personnage: 'lucas', texte: 'Ça va un peu plus vite. J\'ai encore 40 % de batterie, c\'est un record.' },
    { personnage: 'robert', texte: 'C\'est mieux. Pas encore la Formule 1, mais mieux.' },
  ],
  aucun: [
    { personnage: 'lucas', texte: 'Toujours la même attente. Je commence à connaître le carrelage par cœur.' },
    { personnage: 'robert', texte: 'Ah, il paraît qu\'ils ont acheté une machine. Moi j\'attends toujours.', achat: true },
  ],
  pire: [
    { personnage: 'robert', texte: 'Trois heures ! J\'ai fini le cahier de mots fléchés ET celui de sudoku.' },
    { personnage: 'diallo', texte: 'On nous a fait attendre au tri plus longtemps qu\'avant.', tri: true },
  ],
  lits: [
    { personnage: 'petit', texte: 'Ne vous inquiétez pas pour moi, mon petit. Je ne suis pas pressée. Enfin, un peu quand même.' },
  ],
};

// ---------------------------------------------------------------------------
// Événements surprise (bible, section 9). Déclenchés par l'animateur ou tirés au sort au début des cycles 2 et 3
// (section 23.4), ils durent un cycle.
// ---------------------------------------------------------------------------

export const EVENEMENTS_TEXTES = {
  grippe: {
    titre: 'Épidémie de grippe',
    court: "10 % d'arrivées en plus", // AJOUT (bouton de l'animateur)
    texte: "Pic de grippe : 10 % d'arrivées en plus cette semaine.",
    question: "Maintenir l'expérience en cours ou tout suspendre ?",
    options: { maintenir: "Maintenir l'expérience", suspendre: 'Tout suspendre' }, // AJOUT (libellés des boutons)
    bonne: 'maintenir',
    retourJuste: 'Bonne décision : on maintient, et on tiendra compte de la grippe avant de conclure.', // AJOUT
    retourFaux: 'Tout suspendre ferait perdre une semaine d\'apprentissage. Mieux vaut maintenir, et tenir compte de la grippe avant de conclure.', // AJOUT
  },
  panne: {
    titre: 'Panne informatique',
    court: 'Retour au papier', // AJOUT
    texte: 'Le logiciel est en panne : retour au papier.',
  },
  absente: {
    titre: 'Infirmière absente',
    court: 'Tri ralenti, moral −5', // AJOUT
    texte: 'Une infirmière est en arrêt maladie cette semaine.',
  },
  accident: {
    titre: 'Accident de car',
    court: "12 patients d'un coup", // AJOUT
    texte: 'Un car scolaire a eu un accident : 12 patients arrivent en même temps.',
  },
  ars: {
    titre: "Visite de l'ARS",
    court: 'Que présenter ?', // AJOUT
    texte: "L'Agence régionale de santé visite le service demain. Sophie Delorme vous demande quoi présenter.",
    question: 'Montrer votre storyboard ou présenter un plan de 30 mesures ?',
    options: { storyboard: 'Montrer le storyboard', plan: 'Présenter un plan de 30 mesures' }, // AJOUT
    bonne: 'storyboard',
    personnage: 'sophie',
    retourJuste: 'Clair, honnête, chiffré. Parfait.',
    retourFaux: 'Trente mesures… et laquelle a marché ? Votre storyboard, lui, montre ce que vous avez mesuré et appris.', // AJOUT
  },
  journaliste: {
    titre: 'Journaliste',
    court: 'Une annonce forte ?', // AJOUT
    texte: 'Un journaliste filme la salle d\'attente. La direction veut une annonce forte.',
    question: "Annoncer l'achat d'un 2e scanner, ou expliquer la démarche en cours ?",
    options: { expliquer: 'Expliquer la démarche', scanner: 'Annoncer un 2e scanner' }, // AJOUT
    bonne: 'expliquer',
    retourJuste: 'Bonne décision : vous expliquez ce que vous mesurez et testez, sans promesse coûteuse.', // AJOUT
    retourFaux: "Le scanner coûte 80 k€ et ne sert à rien : l'imagerie n'est pas le goulot.", // bible (bonne réponse)
  },
};

/** Écran d'un événement surprise sur les appareils des joueurs (AJOUT). */
export const EVENEMENT_ECRAN = {
  surtitre: 'Événement surprise',
  surtitreAuto: 'Événement surprise tiré au sort', // AJOUT (section 23.4)
  compris: 'Compris, on continue',
  continuer: 'Continuer',
  dureeUnCycle: 'Il pèse sur votre prochaine semaine simulée.',
  pendantLaSemaine: (titre) => `Cette semaine : ${titre.toLowerCase()}.`,
  semainePerturbee: (titres) => `Semaine perturbée : ${titres}.`,
  points: (n) => `+${n} points de rigueur.`,
  badgeObtenu: (titre) => `Badge « ${titre} » obtenu !`, // AJOUT
};

/** Libellés des étapes du parcours (attentes mesurées par le moteur). AJOUT */
export const ETAPES = {
  accueil: "Attente à l'accueil",
  tri: 'Attente au tri',
  medecin: 'Attente avant le médecin',
  biologie: 'Délai de biologie',
  resultats: 'Attente des résultats',
  brancard: "Attente d'un brancardier",
  lit: "Attente d'un lit",
};

// ---------------------------------------------------------------------------
// Acte 5 : le cas réel (bible, section 10). Données réelles : Boyce et al. (2019)
// ---------------------------------------------------------------------------

export const ACTE5 = {
  titre: 'Le cas réel',
  mention: 'Données réelles : Boyce et al. (2019)',
  intro: 'Tout ça, c\'était un jeu. Mais des hôpitaux ont vraiment essayé le Kata. Voyons ce qu\'ils ont obtenu.',
  fiche: {
    titre: 'L\'étude', // AJOUT
    lignes: [
      { cle: 'Où', texte: 'Hanover Hospital, en Pennsylvanie (États-Unis). 93 lits.' },
      { cle: 'Quoi', texte: 'L\'hygiène des mains des soignants, dans 4 unités de soins.' },
      { cle: 'Comment', texte: 'Des capteurs comptent chaque entrée et sortie de chambre, ainsi que chaque usage des distributeurs. Trois actions se succèdent ensuite pour faire progresser l\'hygiène. Le Kata est la troisième.' },
    ],
  },
  commencer: 'Premier extrait', // MODIFIÉ (section 23.8)
  question: (k, n) => `Extrait ${k} sur ${n}`, // MODIFIÉ (section 23.8)
  /**
   * « Lire, puis répondre » (cahier des charges, section 23.8). MODIFIÉ : les estimations au hasard sont remplacées
   * par un extrait de l'article (traduit et résumé, avec ses pages), puis une question sur ce qu'il permet de
   * conclure. Les réponses s'ouvrent après un temps de lecture (VERROUS.delaisLecture.extrait).
   * Chaque chiffre a été vérifié dans le PDF de Boyce et al. (2019), pages du journal (741 à 747).
   * reponse : l'indice de la bonne option (sa place change d'une question à l'autre).
   */
  questions: [
    {
      type: 'choix',
      extrait: {
        pages: 'p. 741, 744 et 745',
        texte: "Pendant des années, l'hôpital a déclaré 80 à 95 % d'hygiène des mains, d'après des observations directes. Puis des capteurs comptent chaque entrée et sortie de chambre : ils mesurent 28 % sur la période de départ, de juin 2014 à août 2015. Au même moment, les observations directes affichent toujours 77 à 90 %. Sur une unité, les observateurs comptaient 10 à 87 occasions de se laver les mains par trimestre ; les capteurs en enregistraient 468 452 en moyenne.",
      },
      texte: "Que permet de conclure l'écart entre les deux mesures ?",
      options: [
        "Les soignants se lavaient mieux les mains avant l'arrivée des capteurs.",
        "L'observation directe surestimait le taux : on se lave mieux les mains quand on se sait observé, et quelques dizaines d'observations ne suffisent pas.",
        "Les capteurs se trompent : mieux vaut s'en tenir à l'observation directe.",
      ],
      reponse: 1,
      revelation: "L'observation surestimait. En réalité, moins d'un geste sur trois.",
      explication: "Les auteurs y voient l'effet Hawthorne et des échantillons trop petits (p. 745). En septembre 2016, une observation discrète trouve d'ailleurs 38 % sur une unité, comme les capteurs au même moment (p. 743). Comme à l'acte 2 : la situation actuelle se mesure, elle ne se déclare pas.",
    },
    {
      type: 'choix',
      extrait: {
        pages: 'p. 742 et 744',
        texte: "Trois actions se succèdent : l'appropriation de la démarche par les équipes de terrain, avec un expert venu trois fois entre août 2015 et juin 2016 ; la visite d'un hôpital de Chicago en septembre 2016 ; puis le Kata, à partir de février 2017. Le taux moyen passe de 28 % au départ à 32,2 % après la première action, 40,6 % après la deuxième et 51,8 % après le Kata, soit +85 % depuis le départ. Entre-temps, les capteurs arrivent dans deux nouvelles unités, en décembre 2016 et en avril 2017.",
      },
      texte: 'Quelle part de la hausse revient au Kata ?',
      options: [
        'Aucune : le taux montait déjà avant le Kata.',
        "Toute la hausse, de 28 % à 51,8 % : c'est le résultat final de l'étude.",
        "On ne peut pas la chiffrer : les actions s'empilent, des unités s'ajoutent en route, et il n'y a pas de groupe témoin.",
      ],
      reponse: 2,
      revelation: 'Impossible à chiffrer. Les auteurs le disent eux-mêmes.',
      explication: "Limites citées par les auteurs : un plan quasi expérimental, des actions lancées les unes après les autres, aucun groupe témoin (p. 745-746). Les +85 % se comptent depuis le départ : juste avant le Kata, le taux était déjà de 40,6 %. C'est la carte « Tout réorganiser d'un coup » du jeu : si ça marche, on ne sait pas ce qui a marché.",
    },
    {
      type: 'choix',
      extrait: {
        pages: 'p. 742',
        texte: "Depuis l'arrivée des capteurs, les équipes se fixent des objectifs de taux et fêtent ceux qu'elles atteignent. Avec le Kata, l'hôpital forme ses cadres et sa direction, de façon obligatoire. Dans chaque unité, une personne par jour porte un badge de « shérif de l'hygiène » et rappelle aux autres de se laver les mains. Les taux sont annoncés à chaque relève, affichés en salle de pause et remontés à la direction. Les soignants sont « coachés » quand le taux baisse.",
      },
      texte: 'Par rapport au Kata du jeu, que manque-t-il dans ce récit ?',
      options: [
        "Le dialogue de coaching : l'article ne décrit pas les 5 questions, et presque pas les expériences. On voit surtout des rappels et des contrôles.",
        'La mesure : les équipes ne voyaient pas leurs chiffres.',
        "L'engagement de la direction.",
      ],
      reponse: 0,
      revelation: 'Le coaching. Le mot Kata est là, mais la pratique décrite ressemble surtout à des rappels.',
      explication: "L'article définit le Kata comme des expériences menées par le terrain, cycle après cycle (p. 742). Mais il ne décrit qu'un effort au moment de distribuer les plateaux repas, et des rappels quotidiens. Des objectifs, des chiffres partagés, une direction impliquée : tout cela est bien là. Le mot Kata ne garantit pas la pratique : pour juger une méthode, regardez ce qui est fait.",
    },
    {
      type: 'choix',
      extrait: {
        pages: 'p. 743, 745 et 746',
        texte: "Après les trois actions, les infections hors C. difficile baissent de 56 % (p = 0,084) et les infections à C. difficile augmentent de 60 % (p = 0,053). Dans cette étude, un résultat n'est significatif que si p est inférieur à 0,015. Les auteurs ajoutent que les infections étaient trop rares au départ pour démontrer une baisse. L'étude est financée en partie par le fabricant des capteurs : deux des six auteurs y sont salariés, deux autres en sont consultants.",
      },
      texte: 'Que peut-on dire du bénéfice pour les patients ?',
      options: [
        'Le Kata a divisé les infections par deux.',
        "Rien de sûr : aucune des deux variations n'est significative.",
        'Les capteurs ont fait augmenter les infections.',
      ],
      reponse: 1,
      revelation: "Rien de sûr. L'hygiène progresse, mais le bénéfice pour les patients reste à prouver.",
      explication: "Une baisse de 56 % impressionne, mais avec si peu d'infections, le hasard ne peut pas être écarté (p. 745). Et quand le financeur vend l'outil étudié, la prudence s'impose. C'est la question du coach à l'acte 4 : « Qu'est-ce que la mesure vous permet vraiment de conclure ? »",
    },
  ],
  /** AJOUT (section 23.8) */
  extrait: {
    titre: "Extrait de l'article", // AJOUT
    source: (pages) => `Boyce et al. (2019), ${pages}. Traduit et résumé.`, // AJOUT
    lire: "Lisez l'extrait : les réponses s'ouvrent dans quelques secondes.", // AJOUT
  },
  consigne: { choix: 'Choisissez la conclusion la plus solide.' }, // MODIFIÉ (section 23.8)
  points: {
    gagnes: (pts) => `+${pts} points d'apprentissage.`, // AJOUT
    juste: 'Bonne réponse.', // AJOUT
    faux: 'Pas de point : la réponse la plus solide est en vert.', // AJOUT (section 23.8)
  },
  suivante: 'Extrait suivant', // MODIFIÉ (section 23.8)
  versRetenir: 'Ce qu\'on en retient', // AJOUT
  retenir: {
    titre: 'À retenir',
    points: [
      { type: 'plus', cle: 'Ce qui a marché', texte: 'l\'hygiène des mains passe de 28 % à 51,8 %, de façon nette et durable. Les taux annoncés à chaque relève sont proches de l\'esprit du Kata.' },
      { type: 'moins', cle: 'Limite', texte: 'l\'effet propre du Kata ne peut pas être isolé.' },
      { type: 'moins', cle: 'Limite', texte: 'le nom ne fait pas la méthode. Ce « Kata » ressemble surtout à des rappels.' },
      { type: 'moins', cle: 'Limite', texte: 'le bénéfice pour les patients n\'est pas prouvé. Les infections baissent de 56 % hors C. difficile, celles à C. difficile augmentent de 60 %, et aucune de ces variations n\'est significative. L\'étude est aussi financée en partie par le fabricant des capteurs.' },
    ],
  },
  score: (justes, total, pts) => `${justes} bonne${justes > 1 ? 's' : ''} réponse${justes > 1 ? 's' : ''} sur ${total} : +${pts} points d'apprentissage.`, // AJOUT
  reference: {
    titre: 'Référence', // AJOUT
    auteurs: 'Boyce, J. M., Laughman, J. A., Ader, M. H., Wagner, P. T., Parker, A. E., & Arbogast, J. W.',
    annee: '2019',
    titreArticle: 'Impact of an automated hand hygiene monitoring system and additional promotional activities on hand hygiene performance rates and healthcare-associated infections',
    revue: 'Infection Control & Hospital Epidemiology',
    volume: '40',
    numero: '7',
    pages: '741–747',
    doi: 'https://doi.org/10.1017/ice.2019.77',
  },
  debat: 'Peut-on dire qu\'une méthode marche quand on l\'a lancée après plusieurs autres ?',
  debatTitre: 'Pour le débat',
  terminer: 'Voir notre score', // AJOUT
};

// ---------------------------------------------------------------------------
// Variantes (bible, section 8)
// ---------------------------------------------------------------------------

export const VARIANTES_TEXTES = {
  A: { nom: 'Le labo lent', lecon: 'Le labo n\'est pas lent, ce sont les envois qui sont rares. Le coursier fait gagner 31 min.' },
  B: { nom: 'Le pneumatique', lecon: 'Réparer le pneumatique (2 k€) fait autant qu\'un coursier (8 k€). Encore fallait-il aller voir.' },
  C: { nom: 'La salle comble', lecon: 'Les leviers sont le circuit court et les 20 min sans interruption, pas la biologie.' },
  D: { nom: 'La paperasse', lecon: 'Prélever dès le tri **empire** la situation tant que le formulaire unique n\'est pas en place. Après lui, la même carte fait gagner 25 min : **l\'ordre des expériences compte**.' },
};

// ---------------------------------------------------------------------------
// Barèmes (bible, sections 7 et 11)
// ---------------------------------------------------------------------------

export const BAREME = {
  /** Points d'apprentissage selon l'écart entre la prédiction et le résultat (minutes). */
  prediction: [
    { ecartMax: 10, points: 30 },
    { ecartMax: 20, points: 20 },
    { ecartMax: 40, points: 10 },
  ],
  /**
   * Conclusion d'un cycle (section 23.7) : la bonne décision. MODIFIÉ le 04/12/2026 (section 24.4) : la question du
   * goulot (10 points) est retirée, la décision vaut 20 points au lieu de 10. Le total par cycle ne change pas.
   */
  conclusion: { decision: 20 },
  /** Score de coach. */
  coach: {
    renvoiJustifie: 15, validerErreur: -10, validerCorrect: 5, solution: -20,
    // AJOUT (section 23.6) : « Trouvez la faille », par faille trouvée et par réponse signalée à tort
    failleTrouvee: 15, fausseAlerte: -5,
  },
  retourArriere: 10,
  remonterDirection: 20,
  /**
   * AJOUT : barème de rigueur, que la bible laisse « à calibrer ». Les points sont rapportés à une partie
   * de référence (6 tris justes, 5 critères, 4 cycles sans piège, 6 validations justes du coach et
   * 1 renvoi justifié = 120 points), puis plafonnés à 100.
   */
  // MODIFIÉ (section 23.10) : référence portée de 120 à 140 avec les défis éclair (8 × 5 points au plus)
  rigueur: { triJuste: 5, critereCible: 5, cycleSansPiege: 5, reference: 140 },
  /**
   * AJOUT : score « Résultat ». 75 % pour le gain des cycles 1 à 3 rapporté au gain possible de la variante,
   * 25 % pour la part de la hausse due à la crise des lits que le cycle 4 a compensée.
   */
  resultat: { partCycles: 0.75, partCrise: 0.25 },
  /** AJOUT (section 23.10) : points de rigueur par défi éclair réussi, et nombre de défis pour le badge « Éclair ». */
  defiEclair: 5,
  badgeEclair: 5,
  /** Acte 5 (bible, section 10) : points par bonne réponse. MODIFIÉ (section 23.8) : plus d'estimation au curseur. */
  casReel: { points: 10 },
  /** AJOUT : maximum d'apprentissage : 4 cycles × 50 points, plus l'acte 5 (4 questions × 10 points). */
  apprentissageMax: 240,
  /** Poids des 3 axes dans le score total (bible, à calibrer). */
  poids: { resultat: 0.35, apprentissage: 0.35, rigueur: 0.3 },
  /** Points de rigueur d'une bonne décision lors d'un événement (bible, section 9 ; journaliste : AJOUT). */
  evenementJuste: { grippe: 10, ars: 15, journaliste: 10 },
  /** Moral gagné en montrant le storyboard à l'ARS (bible, section 9). */
  moralArs: 10,
  /**
   * AJOUT : défi collectif. La salle additionne les minutes gagnées sur le temps de passage médian par chaque
   * binôme. Objectif : 40 min par binôme, soit environ 60 % du gain possible des cycles 1 à 3 (à calibrer).
   */
  defiCollectifParBinome: 40,
};

// ---------------------------------------------------------------------------
// Fin de l'acte 4 et bilan (bible, section 11)
// ---------------------------------------------------------------------------

export const BILAN = {
  titre: 'Fin de la partie', // AJOUT
  chapo: 'Votre score, avant le bilan collectif.', // AJOUT
  sansSalle: 'Sans écran animateur, pas de classement ni de défi collectif.', // AJOUT
  partieInvisible: "Cette partie sur un seul appareil n'apparaît pas sur l'écran animateur : pas de classement.", // AJOUT
  // MODIFIÉ le 04/12/2026 (section 24.5) : le classement est écrit dès le lancement de la partie
  attenteBilan: 'Le classement de la salle arrive dans un instant.', // AJOUT
  provisoire: "Provisoire : d'autres binômes jouent encore.", // AJOUT du 04/12/2026
  collectif: {
    titre: 'Le bilan de la salle', // AJOUT
    rang: (rang, total) => `Votre rang : ${rang}${rang === 1 ? 'er' : 'e'} sur ${total}`, // AJOUT
    defiReussi: (gagne, objectif) => `Défi collectif réussi : ${gagne} gagnées par la salle, pour un objectif de ${objectif}.`, // AJOUT
    defiRate: (gagne, objectif) => `Défi collectif : ${gagne} gagnées par la salle, sur un objectif de ${objectif}.`, // AJOUT
  },
  total: 'Score total', // AJOUT
  axes: {
    resultat: { titre: 'Résultat', detail: 'Progression du temps de passage, rapportée à l\'amélioration possible de votre service, et crise des lits compensée' },
    apprentissage: { titre: 'Apprentissage', detail: 'Justesse des prédictions, conclusions justes, acte 5' },
    rigueur: { titre: 'Rigueur', detail: 'Tri fait/opinion, condition cible, un obstacle à la fois, pièges évités, score de coach, retours en arrière, défis éclair' },
  },
  badges: {
    titre: 'Badges', // AJOUT
    liste: [
      { id: 'gemba', titre: 'Œil du gemba', condition: 'Au moins 3 obstacles repérés à l\'acte 2' },
      { id: 'opinions', titre: 'Détecteur d\'opinions', condition: 'Au moins 90 % de cartes fait/opinion bien classées' },
      { id: 'unObstacle', titre: 'Un obstacle à la fois', condition: 'Jamais utilisé « Tout réorganiser d\'un coup »' },
      { id: 'predicteur', titre: 'Bon prédicteur', condition: 'Écart moyen des prédictions ≤ 15 min' },
      { id: 'coachPatient', titre: 'Coach patient', condition: '« Donner la solution » jamais utilisé, par aucun des deux coachs' },
      { id: 'coachExigeant', titre: 'Coach exigeant', condition: 'Au moins 2 failles trouvées ou renvois justifiés' }, // MODIFIÉ (section 23.6)
      { id: 'ecoute', titre: 'À l\'écoute du terrain', condition: 'Au moins 2 idées du terrain utilisées' },
      { id: 'econome', titre: 'Économe', condition: 'Condition cible atteinte avec moins de 30 % du budget' },
      { id: 'sangFroid', titre: 'Sang-froid', condition: 'Bonne décision lors d\'un événement surprise' },
      { id: 'cible', titre: 'Cible atteinte', condition: 'La condition cible de l\'acte 3 est atteinte' },
      { id: 'eclair', titre: 'Éclair', condition: 'Au moins 5 défis éclair réussis sur 8' }, // AJOUT (section 23.10)
    ],
  },
  profils: {
    rigueur: { titre: 'Les Scientifiques rigoureux', texte: 'Pas un geste sans hypothèse. Taiichi Ohno serait fier.' },
    apprentissage: { titre: 'Les Explorateurs prudents', texte: 'Vous vous êtes trompés intelligemment, et c\'est tout l\'esprit du Kata.' },
    resultat: { titre: 'Les Bâtisseurs efficaces', texte: 'Des résultats solides. Saviez-vous toujours pourquoi ça marchait ?' },
    equilibre: { titre: 'Les Équilibristes', texte: 'Résultat, apprentissage, rigueur : un trio bien réglé.' },
    pompiers: { titre: 'Les Pompiers pressés', texte: 'Beaucoup d\'énergie, quelques extincteurs vidés pour rien. Le Kata, c\'est l\'art de ralentir pour aller plus vite.' },
  },
  storyboard: 'Votre storyboard', // AJOUT
  variante: (lettre, nom) => `Votre service : variante ${lettre}, « ${nom} »`, // AJOUT
  casReel: (justes, total, pts) => `Le cas réel : ${justes} sur ${total}, +${pts} points d'apprentissage`, // AJOUT
  durees: { titre: 'Durée de votre partie', cible: 'Cible', reel: 'Réel', total: 'Connexion et actes 1 à 5' }, // AJOUT (pour les tests)
  neMontrePas: {
    titre: 'Ce que le jeu ne montre pas',
    points: [
      '**Le temps.** Ici, 4 semaines passent en 9 minutes. En vrai, un coaching Kata se pratique **chaque jour pendant des mois**.',
      '**Les humains.** Dans le jeu, l\'équipe accepte vos expériences. En vrai, il y a de la **résistance au changement**.',
      '**Le périmètre.** Les lits d\'aval dépendaient d\'autres services. Le Kata rend un obstacle visible, il ne le supprime pas seul.',
      '**Les données.** Ici, les chiffres sont propres et immédiats. En vrai, mesurer prend du temps et les données sont **incomplètes**.',
      '**Le coach.** Dans le jeu, l\'écran vous souffle les questions. En vrai, devenir un bon coach demande **de la pratique et un second coach** pour progresser.',
    ],
  },
  rejouer: 'Nouvelle partie', // AJOUT
};

// ---------------------------------------------------------------------------
// Libellés d'interface communs (AJOUT)
// ---------------------------------------------------------------------------

export const INTERFACE = {
  suivant: 'Suivant',
  commencer: 'Commencer',
  onYVa: 'On y va !',
  acte: (n) => `Acte ${n}`,
  commencerActe: "Commencer l'acte",
  moral: 'Moral de l\'équipe',
  budget: 'Budget',
  chrono: "Temps indicatif de l'acte",
  storyboard: 'Storyboard',
  fermer: 'Fermer',
  recommencer: 'Recommencer une partie',
  confirmerRecommencer: 'Effacer la partie en cours et recommencer ?',
  relais: {
    apprenant: { titre: "Au tour de l'apprenant", texte: "Passez l'appareil à l'apprenant.", bouton: "Je suis l'apprenant" },
    coach: { titre: 'Au tour du coach', texte: "Passez l'appareil au coach.", bouton: 'Je suis le coach' },
  },
  storyboardSections: {
    defi: 'Défi',
    defiTexte: 'Temps de passage médian : 2 h dans 6 mois',
    cible: 'Condition cible',
    cibleVide: 'Pas encore définie',
    situation: 'Situation actuelle',
    mesuresTerrain: 'Vos observations du terrain (acte 2) :',
    obstacles: 'Obstacles',
    experiences: 'Expériences',
    aucuneExperience: 'Aucune expérience pour l\'instant.',
    colonnes: ['Cycle', 'Obstacle', 'Expérience', 'Prédit', 'Réel', 'Appris'],
  },
  coupDePouce: 'Coup de pouce de Nadia',
  role: { apprenant: 'Apprenant', coach: 'Coach', binome: 'Binôme' },
  gravites: { urgent: 'Urgent', standard: 'Standard', leger: 'Léger' },
  parcours: 'Parcours patient',
  planResultat: 'Plan du service : les postes concernés par les effets révélés sont numérotés.',
  planSimulation: 'Plan du service pendant la journée simulée : les patients occupent les salles.',
  progression: (acte, titre) => `Acte ${acte} sur 5 : ${titre}`,
  lisezDabord: 'Prenez le temps de lire : le bouton se débloque dans quelques secondes.', // AJOUT (section 23.3)
};

/**
 * Actions verrouillées et temps minimum (cahier des charges, section 23.3). AJOUT
 * Chaque raison dit ce qui manque, pas seulement que c'est impossible.
 */
export const VERROUS = {
  blocsIncomplets: 'Choisissez un bloc dans chaque colonne.',
  cibleIncoherente: 'Cette valeur ne correspond pas à cet indicateur.',
  postesMinimum: (vus, min) => `Visitez au moins ${min} postes avant de conclure (${vus} sur ${min}).`,
  prediction: 'Faites votre prédiction : déplacez le curseur.',
  carte: 'Choisissez d\'abord une expérience.',
  conclusion: 'Choisissez d\'abord : garder, ajuster ou abandonner.', // MODIFIÉ le 04/12/2026 (section 24.4)
  partenaire: 'Attendez que votre partenaire rejoigne le binôme.',
  /** Temps de lecture (ms) avant que le bouton s'ouvre : résultat d'un cycle, extrait de l'acte 5, verdict du coach, relances. */
  delaisLecture: { resultat: 6000, extrait: 10000, coach: 6000, relance: 4000 },
  /** Acte 2 : nombre de postes à visiter avant de pouvoir finir la visite (ou plus aucun jeton). */
  postesMin: 3,
};

/**
 * Pinpon, la petite ambulance mascotte (cahier des charges, section 23.9). AJOUT
 * Elle commente sans juger. Ses répliques sont courtes et ne portent jamais une information indispensable : celle-ci
 * est toujours écrite dans l'écran.
 */
export const MASCOTTE = {
  nom: 'Pinpon',
  repliques: {
    neutre: ['On avance, pas à pas.', 'Un petit pas, puis on regarde.'],
    joie: ['Bien joué !', 'Ça, c\'est du Kata !', 'Pin-pon ! Bravo !'],
    fete: ['Défi relevé !', 'Pin-pon, pin-pon ! Quelle équipe !'],
    inquiet: ['Aïe… On regarde pourquoi ?', 'Pas grave : un écart, ça s\'apprend.'],
    surprise: ['Oh ! Du nouveau aux urgences.', 'Tiens, ça bouge !'],
    // MODIFIÉ le 04/12/2026 : plus de réplique « refus », Pinpon ne réagit plus aux boutons verrouillés (section 24.1)
    sommeil: ['Je recharge ma batterie en attendant.'],
  },
  /** Écran de fin, à côté du score. */
  fin: 'Belle tournée ! Gardez la routine : une prédiction, un essai, un écart qui fait apprendre.',
  /** Écran d'attente : une astuce tirée au hasard, pendant que le partenaire joue ou que la salle attend. */
  astuces: [
    'Le Kata, c\'est une routine : on la répète jusqu\'à ce qu\'elle devienne un réflexe.',
    'Une prédiction ratée n\'est pas un échec : c\'est l\'écart qui fait apprendre.',
    'Un seul changement à la fois, sinon on ne sait plus ce qui a marché.',
    'Le coach ne donne pas la solution : il fait réfléchir.',
    'On n\'attaque qu\'un obstacle à la fois, celui qui bloque le plus.',
    'Aller voir sur le terrain vaut mieux que deviner depuis un bureau.',
  ],
};

/**
 * Défis éclair (cahier des charges, section 23.10). AJOUT
 * Un petit défi par acte et par cycle de l'acte 4, affiché sous la barre des actes. Réussi : +5 points de rigueur,
 * confettis et Pinpon en fête. Jugé d'après la partie (selecteurs.js, defisEclair) : rien à cocher.
 */
export const DEFIS_ECLAIR = {
  titre: 'Défi éclair',
  points: (n) => `+${n} pts`,
  reussi: 'Défi éclair réussi !',
  rate: 'Défi éclair manqué',
  bilan: (n, total) => `Défis éclair : ${n} sur ${total}`,
  liste: {
    defi: 'Trouvez le bon défi du premier coup.',
    tri: 'Classez vos 3 premières cartes sans erreur.',
    cible: 'Une condition cible qui coche les 5 critères.',
    cycle1: 'Prédiction à 15 min près.',
    cycle2: 'Coaching sans faute : aucune faille manquée, aucune fausse alerte.',
    cycle3: 'Prédiction à 10 min près.',
    cycle4: 'La bonne décision : garder, ajuster ou abandonner.', // MODIFIÉ le 04/12/2026 : plus de goulot (section 24.4)
    casReel: 'Au moins 3 bonnes réponses sur 4.',
  },
};
