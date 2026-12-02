/**
 * Canal Firebase : relie de vrais appareils (téléphones des joueurs, ordinateur de l'animateur) par Firebase
 * Realtime Database. Même interface que le canal local (canal-local.js) : lire, transaction, ecouter.
 *
 * - Le SDK Firebase, en version fixée, vient du CDN officiel (gstatic.com). Il n'est chargé qu'au premier usage :
 *   en mode développement, le jeu ne le charge jamais et marche sans Internet.
 * - Chaque document (un binôme, la salle) est un nœud de la base, sous la racine « kata-urgences/ ».
 * - Tant qu'un canal est écouté, il garde un abonnement à son nœud. Le SDK tient ainsi une copie à jour du
 *   document, et une transaction part de cette copie. Sans elle, le SDK partirait d'un document vide et pourrait
 *   abandonner à tort une action valable (une transaction abandonnée n'est jamais rejouée).
 * - Une transaction ne s'affiche qu'une fois acceptée par le serveur (applyLocally: false) : un appareil ne montre
 *   jamais un état que le serveur refuse ensuite parce que le partenaire a joué au même moment.
 * - Les lectures abandonnent au bout de DELAI_CONNEXION : mieux vaut un message d'erreur qu'une attente sans fin.
 *   Les transactions, elles, attendent le retour du réseau : le SDK les envoie dès la reconnexion.
 */

export const VERSION_SDK = '12.19.0';
const URL_SDK = `https://www.gstatic.com/firebasejs/${VERSION_SDK}`;
export const DELAI_CONNEXION = 15000;

/** Charge le SDK Firebase (application et base temps réel) et n'en garde que ce dont le jeu se sert. */
export async function chargerSdkFirebase() {
  const [app, base] = await Promise.all([
    import(`${URL_SDK}/firebase-app.js`),
    import(`${URL_SDK}/firebase-database.js`),
  ]);
  return {
    initializeApp: app.initializeApp,
    getDatabase: base.getDatabase,
    ref: base.ref,
    get: base.get,
    onValue: base.onValue,
    onChildAdded: base.onChildAdded,
    onChildChanged: base.onChildChanged,
    runTransaction: base.runTransaction,
  };
}

/** La promesse, ou une erreur si elle n'est pas tenue à temps. */
function avecDelai(promesse, delai, message) {
  let minuterie;
  const echeance = new Promise((resoudre, rejeter) => {
    minuterie = setTimeout(() => rejeter(new Error(message)), delai);
  });
  return Promise.race([promesse, echeance]).finally(() => clearTimeout(minuterie));
}

/** Un document du jeu est toujours un objet ; tout le reste (nœud absent, valeur isolée) compte comme absent. */
const enDocument = (valeur) => (valeur && typeof valeur === 'object' ? valeur : null);

/**
 * Le réseau Firebase d'une page : une seule connexion, partagée par tous ses canaux.
 * chargerSdk et delai sont remplaçables pour les tests (outils/test-reseau.html).
 */
export function creerReseauFirebase({ config, racine = 'kata-urgences', chargerSdk = chargerSdkFirebase, delai = DELAI_CONNEXION }) {
  let connexion = null;

  const connecter = () => {
    if (!connexion) {
      connexion = chargerSdk()
        .then((sdk) => ({ sdk, base: sdk.getDatabase(sdk.initializeApp(config)) }))
        .catch((erreur) => {
          connexion = null; // CDN injoignable : on réessaiera au prochain appel
          throw erreur;
        });
    }
    return connexion;
  };

  const chemin = (relatif) => `${racine}/${relatif}`;

  function canal(relatif) {
    const rappels = new Set();
    /** L'abonnement au nœud : { pret, document, arreter }, ou null s'il n'y en a pas. */
    let suivi = null;

    const oublier = (s) => {
      s.arreter?.();
      s.arreter = null;
      if (suivi === s) suivi = null;
    };

    /** Abonne le canal à son nœud ; la promesse est tenue à la première valeur reçue du serveur. */
    function suivre() {
      if (suivi) return suivi.pret;
      const s = { pret: null, document: null, arreter: null };
      suivi = s;
      const premiereValeur = connecter().then(({ sdk, base }) => new Promise((resoudre, rejeter) => {
        if (suivi !== s) {
          resoudre(); // abandonné pendant la connexion
          return;
        }
        s.arreter = sdk.onValue(sdk.ref(base, chemin(relatif)), (instantane) => {
          s.document = enDocument(instantane.val());
          resoudre();
          if (s.document && suivi === s) rappels.forEach((rappel) => rappel(s.document));
        }, (erreur) => {
          oublier(s); // accès refusé par les règles : le prochain appel retentera
          rejeter(erreur);
        });
      }));
      s.pret = avecDelai(premiereValeur, delai, `Firebase injoignable (${relatif})`).catch((erreur) => {
        oublier(s);
        throw erreur;
      });
      return s.pret;
    }

    return {
      nom: 'firebase',

      async lire() {
        await suivre();
        return suivi?.document ?? null;
      },

      async transaction(modifier) {
        await suivre(); // copie à jour du document dans le SDK
        const { sdk, base } = await connecter();
        let produit;
        const resultat = await sdk.runTransaction(sdk.ref(base, chemin(relatif)), (actuel) => {
          produit = modifier(enDocument(actuel));
          return produit; // undefined : la transaction est abandonnée, rien n'est écrit
        }, { applyLocally: false });
        if (!resultat.committed || produit === undefined) return null;
        return enDocument(resultat.snapshot.val());
      },

      ecouter(rappel) {
        rappels.add(rappel);
        // Le dernier document connu tout de suite : rien ne se perd entre lire() et ecouter()
        if (suivi?.document) rappel(suivi.document);
        suivre().catch((erreur) => console.error(erreur));
        return () => {
          rappels.delete(rappel);
          if (!rappels.size && suivi) oublier(suivi);
        };
      },
    };
  }

  /** Le nœud existe-t-il sur le serveur ? */
  async function existe(relatif) {
    const { sdk, base } = await avecDelai(connecter(), delai, 'Firebase injoignable');
    const instantane = await avecDelai(sdk.get(sdk.ref(base, chemin(relatif))), delai, `Firebase injoignable (${relatif})`);
    return enDocument(instantane.val()) !== null;
  }

  /** Suit tous les enfants d'un nœud : rappel(clé, document) pour chacun, puis à chaque modification. */
  function suivreEnfants(relatif, rappel) {
    let arrets = [];
    let fini = false;
    connecter().then(({ sdk, base }) => {
      if (fini) return;
      const parent = sdk.ref(base, chemin(relatif));
      const surEnfant = (instantane) => {
        const document = enDocument(instantane.val());
        if (document) rappel(instantane.key, document);
      };
      const surErreur = (erreur) => console.error(erreur);
      arrets = [sdk.onChildAdded(parent, surEnfant, surErreur), sdk.onChildChanged(parent, surEnfant, surErreur)];
    }).catch((erreur) => console.error(erreur));
    return () => {
      fini = true;
      arrets.forEach((arreter) => arreter());
    };
  }

  /** rappel(true | false) à chaque connexion ou coupure entre cet appareil et Firebase. */
  function suivreConnexion(rappel) {
    let arreter = null;
    let fini = false;
    connecter().then(({ sdk, base }) => {
      if (fini) return;
      arreter = sdk.onValue(sdk.ref(base, '.info/connected'), (instantane) => rappel(instantane.val() === true));
    }).catch((erreur) => {
      console.error(erreur);
      if (!fini) rappel(false);
    });
    return () => {
      fini = true;
      arreter?.();
    };
  }

  return { canal, existe, suivreEnfants, suivreConnexion };
}
