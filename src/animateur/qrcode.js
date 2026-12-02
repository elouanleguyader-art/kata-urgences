/**
 * QR code pour l'écran animateur : les joueurs scannent l'adresse du jeu au lieu de la recopier.
 *
 * Écrit pour le jeu, sans bibliothèque ni réseau, d'après la norme ISO/IEC 18004 et la démarche décrite par
 * Project Nayuki (« QR Code generator library », licence MIT). Volontairement réduit :
 * - mode octet (texte en UTF-8) ;
 * - niveau de correction M : le code reste lisible si environ 15 % est abîmé (reflet, tache) ;
 * - versions 1 à 10 (21 à 57 modules de côté), soit jusqu'à 213 octets : largement assez pour une adresse.
 * Le masque est choisi par les 4 règles de pénalité de la norme.
 *
 * Vérifié par outils/qrcode.html (vecteurs de test connus et relecture complète des codes produits).
 */

/** Niveau M : [codes de correction par bloc, nombre de blocs], versions 1 à 10. */
const CORRECTION_M = [null, [10, 1], [16, 1], [26, 1], [18, 2], [24, 2], [16, 4], [18, 4], [22, 4], [22, 5], [26, 5]];
/** Centres des motifs d'alignement, versions 1 à 10. */
const ALIGNEMENTS = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
const VERSION_MAX = 10;
/** Bits du niveau M dans l'information de format (L = 01, M = 00, Q = 11, H = 10). */
const NIVEAU_M = 0b00;

// ---------------------------------------------------------------------------
// Reed-Solomon sur GF(256), polynôme x^8 + x^4 + x^3 + x^2 + 1 (0x11D)
// ---------------------------------------------------------------------------

function multiplier(x, y) {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11D);
    z ^= ((y >>> i) & 1) * x;
  }
  return z;
}

/** Polynôme générateur de degré n : produit des (x − α^i), i de 0 à n − 1 (sans le coefficient de tête). */
function generateur(degre) {
  const resultat = new Array(degre).fill(0);
  resultat[degre - 1] = 1;
  let racine = 1;
  for (let i = 0; i < degre; i++) {
    for (let j = 0; j < degre; j++) {
      resultat[j] = multiplier(resultat[j], racine);
      if (j + 1 < degre) resultat[j] ^= resultat[j + 1];
    }
    racine = multiplier(racine, 0x02);
  }
  return resultat;
}

/** Codes de correction d'un bloc de données : reste de la division par le polynôme générateur. */
export function reedSolomon(donnees, nombre) {
  const diviseur = generateur(nombre);
  const reste = new Array(nombre).fill(0);
  for (const octet of donnees) {
    const facteur = octet ^ reste.shift();
    reste.push(0);
    diviseur.forEach((coef, i) => { reste[i] ^= multiplier(coef, facteur); });
  }
  return reste;
}

// ---------------------------------------------------------------------------
// Capacités et informations de format et de version
// ---------------------------------------------------------------------------

/** Nombre de modules disponibles pour les données et la correction (hors motifs fixes). */
function modulesDeDonnees(version) {
  let n = (16 * version + 128) * version + 64;
  if (version >= 2) {
    const alignements = Math.floor(version / 7) + 2;
    n -= (25 * alignements - 10) * alignements - 55;
    if (version >= 7) n -= 36;
  }
  return n;
}

const codesTotaux = (version) => Math.floor(modulesDeDonnees(version) / 8);
const codesDeDonnees = (version) => codesTotaux(version) - CORRECTION_M[version][0] * CORRECTION_M[version][1];

/** Information de format sur 15 bits : niveau, masque, code BCH(15,5), puis masque fixe 0x5412. */
export function bitsFormat(masque, niveau = NIVEAU_M) {
  const donnees = (niveau << 3) | masque;
  let reste = donnees;
  for (let i = 0; i < 10; i++) reste = (reste << 1) ^ ((reste >>> 9) * 0x537);
  return ((donnees << 10) | reste) ^ 0x5412;
}

/** Information de version sur 18 bits (versions 7 et plus) : version, puis code BCH(18,6). */
export function bitsVersion(version) {
  let reste = version;
  for (let i = 0; i < 12; i++) reste = (reste << 1) ^ ((reste >>> 11) * 0x1F25);
  return (version << 12) | reste;
}

const bit = (valeur, i) => ((valeur >>> i) & 1) !== 0;

// ---------------------------------------------------------------------------
// Encodage des données
// ---------------------------------------------------------------------------

/** Les octets du message (mode octet), complétés et coupés en blocs avec leur correction, entrelacés. */
function codesEntrelaces(octets, version) {
  const bits = [];
  const ajouter = (valeur, longueur) => { for (let i = longueur - 1; i >= 0; i--) bits.push((valeur >>> i) & 1); };
  ajouter(0b0100, 4); // mode octet
  ajouter(octets.length, version <= 9 ? 8 : 16);
  octets.forEach((o) => ajouter(o, 8));
  const capacite = codesDeDonnees(version) * 8;
  ajouter(0, Math.min(4, capacite - bits.length)); // terminateur
  ajouter(0, (8 - (bits.length % 8)) % 8);
  const donnees = [];
  for (let i = 0; i < bits.length; i += 8) donnees.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));
  for (let bourrage = 0xEC; donnees.length < capacite / 8; bourrage ^= 0xEC ^ 0x11) donnees.push(bourrage);

  // Blocs : les premiers sont plus courts d'un octet de données
  const [parBloc, nbBlocs] = CORRECTION_M[version];
  const total = codesTotaux(version);
  const nbCourts = nbBlocs - (total % nbBlocs);
  const longueurCourte = Math.floor(total / nbBlocs);
  const blocs = [];
  for (let i = 0, k = 0; i < nbBlocs; i++) {
    const bloc = donnees.slice(k, k + longueurCourte - parBloc + (i < nbCourts ? 0 : 1));
    k += bloc.length;
    const correction = reedSolomon(bloc, parBloc);
    if (i < nbCourts) bloc.push(null); // place vide, pour aligner les colonnes
    blocs.push(bloc.concat(correction));
  }
  // Entrelacement : premier octet de chaque bloc, puis deuxième octet de chaque bloc, etc.
  const resultat = [];
  for (let i = 0; i < blocs[0].length; i++) {
    blocs.forEach((bloc) => { if (bloc[i] !== null) resultat.push(bloc[i]); });
  }
  return resultat;
}

// ---------------------------------------------------------------------------
// Matrice
// ---------------------------------------------------------------------------

const MASQUES = [
  (x, y) => (x + y) % 2 === 0,
  (x, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

/** Matrice vierge avec les motifs fixes : repères, séparateurs, lignes de synchronisation, alignements. */
function matriceDeBase(version) {
  const taille = version * 4 + 17;
  const noir = Array.from({ length: taille }, () => new Array(taille).fill(false));
  const fixe = Array.from({ length: taille }, () => new Array(taille).fill(false));
  const poser = (x, y, valeur) => { noir[y][x] = valeur; fixe[y][x] = true; };

  for (let i = 0; i < taille; i++) {
    poser(6, i, i % 2 === 0);
    poser(i, 6, i % 2 === 0);
  }
  // Repères de position (7 × 7) et leur séparateur clair
  for (const [cx, cy] of [[3, 3], [taille - 4, 3], [3, taille - 4]]) {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        const d = Math.max(Math.abs(dx), Math.abs(dy));
        if (x >= 0 && x < taille && y >= 0 && y < taille) poser(x, y, d !== 2 && d !== 4);
      }
    }
  }
  // Motifs d'alignement (5 × 5), sauf sur les repères
  const centres = ALIGNEMENTS[version];
  centres.forEach((cy, i) => centres.forEach((cx, j) => {
    const dernier = centres.length - 1;
    if ((i === 0 && j === 0) || (i === 0 && j === dernier) || (i === dernier && j === 0)) return;
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) poser(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
  }));
  // Zones réservées au format (remplies plus tard) et information de version
  poserFormat(poser, taille, 0);
  if (version >= 7) {
    const bits = bitsVersion(version);
    for (let i = 0; i < 18; i++) {
      const a = taille - 11 + (i % 3);
      const b = Math.floor(i / 3);
      poser(a, b, bit(bits, i));
      poser(b, a, bit(bits, i));
    }
  }
  return { taille, noir, fixe, poser };
}

/** Les deux copies de l'information de format, et le module toujours sombre. */
function poserFormat(poser, taille, bits) {
  for (let i = 0; i <= 5; i++) poser(8, i, bit(bits, i));
  poser(8, 7, bit(bits, 6));
  poser(8, 8, bit(bits, 7));
  poser(7, 8, bit(bits, 8));
  for (let i = 9; i < 15; i++) poser(14 - i, 8, bit(bits, i));
  for (let i = 0; i < 8; i++) poser(taille - 1 - i, 8, bit(bits, i));
  for (let i = 8; i < 15; i++) poser(8, taille - 15 + i, bit(bits, i));
  poser(8, taille - 8, true);
}

/** Place les codes en zigzag, par colonnes de deux modules, depuis le coin inférieur droit. */
function placerCodes({ taille, noir, fixe }, codes) {
  let i = 0;
  for (let droite = taille - 1; droite >= 1; droite -= 2) {
    if (droite === 6) droite = 5; // la colonne de synchronisation est sautée
    const montant = ((droite + 1) & 2) === 0;
    for (let k = 0; k < taille; k++) {
      const y = montant ? taille - 1 - k : k;
      for (let j = 0; j < 2; j++) {
        const x = droite - j;
        if (fixe[y][x] || i >= codes.length * 8) continue;
        noir[y][x] = bit(codes[i >>> 3], 7 - (i & 7));
        i++;
      }
    }
  }
}

function appliquerMasque({ taille, noir, fixe }, masque) {
  const test = MASQUES[masque];
  for (let y = 0; y < taille; y++) {
    for (let x = 0; x < taille; x++) if (!fixe[y][x] && test(x, y)) noir[y][x] = !noir[y][x];
  }
}

/** Pénalité de la norme : longues suites, carrés 2 × 2, faux repères, déséquilibre clair/sombre. */
function penalite(noir) {
  const taille = noir.length;
  let score = 0;
  const lignes = [];
  for (let i = 0; i < taille; i++) {
    lignes.push(noir[i]);
    lignes.push(noir.map((ligne) => ligne[i]));
  }
  const faux1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
  const faux2 = [...faux1].reverse();
  for (const ligne of lignes) {
    // Règle 1 : suites de 5 modules identiques ou plus
    let suite = 1;
    for (let i = 1; i <= taille; i++) {
      if (i < taille && ligne[i] === ligne[i - 1]) suite++;
      else {
        if (suite >= 5) score += 3 + (suite - 5);
        suite = 1;
      }
    }
    // Règle 3 : motif 1:1:3:1:1 bordé de clair, qui ressemble à un repère (le dehors compte comme clair)
    const lu = (i) => (i >= 0 && i < taille && ligne[i] ? 1 : 0);
    for (let i = -10; i < taille; i++) {
      if (faux1.every((v, k) => lu(i + k) === v) || faux2.every((v, k) => lu(i + k) === v)) score += 40;
    }
  }
  // Règle 2 : carrés 2 × 2 de même couleur
  for (let y = 0; y < taille - 1; y++) {
    for (let x = 0; x < taille - 1; x++) {
      const c = noir[y][x];
      if (c === noir[y][x + 1] && c === noir[y + 1][x] && c === noir[y + 1][x + 1]) score += 3;
    }
  }
  // Règle 4 : part de modules sombres éloignée de 50 %
  const sombres = noir.reduce((s, ligne) => s + ligne.filter(Boolean).length, 0);
  const total = taille * taille;
  score += (Math.ceil(Math.abs(sombres * 20 - total * 10) / total) - 1) * 10;
  return score;
}

/**
 * La matrice du QR code : tableau de lignes, true pour un module sombre (sans la marge claire).
 * Lève une erreur si le texte dépasse 213 octets.
 */
export function matriceQR(texte, { masque: masqueImpose = null } = {}) {
  const octets = Array.from(new TextEncoder().encode(texte));
  let version = 1;
  while (version <= VERSION_MAX && 4 + (version <= 9 ? 8 : 16) + 8 * octets.length > codesDeDonnees(version) * 8) version++;
  if (version > VERSION_MAX) throw new Error(`Texte trop long pour le QR code (${octets.length} octets, 213 au plus)`);
  const codes = codesEntrelaces(octets, version);

  let meilleure = null;
  const masques = masqueImpose === null ? [0, 1, 2, 3, 4, 5, 6, 7] : [masqueImpose];
  for (const masque of masques) {
    const m = matriceDeBase(version);
    placerCodes(m, codes);
    appliquerMasque(m, masque);
    poserFormat(m.poser, m.taille, bitsFormat(masque));
    const score = penalite(m.noir);
    if (!meilleure || score < meilleure.score) meilleure = { score, masque, version, noir: m.noir };
  }
  return meilleure;
}

const echapper = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/**
 * Le QR code en SVG, avec sa marge claire de 4 modules (exigée par la norme).
 * `libelle` est lu par les lecteurs d'écran.
 */
export function qrSvg(texte, { libelle = texte, classe = 'qr', marge = 4 } = {}) {
  const { noir } = matriceQR(texte);
  const cote = noir.length + 2 * marge;
  let trace = '';
  noir.forEach((ligne, y) => {
    for (let x = 0; x < ligne.length; x++) {
      if (!ligne[x]) continue;
      let fin = x;
      while (fin + 1 < ligne.length && ligne[fin + 1]) fin++;
      trace += `M${x + marge} ${y + marge}h${fin - x + 1}v1h-${fin - x + 1}z`;
      x = fin;
    }
  });
  return `<svg class="${echapper(classe)}" viewBox="0 0 ${cote} ${cote}" role="img" aria-label="${echapper(libelle)}" shape-rendering="crispEdges">`
    + `<rect width="${cote}" height="${cote}" fill="#fff"/><path d="${trace}" fill="#000"/></svg>`;
}
