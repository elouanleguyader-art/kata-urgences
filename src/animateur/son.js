/**
 * Les sons de l'écran animateur (cahier des charges, section 8 : « uniquement sur l'écran animateur, jingles
 * d'événements, podium »). Synthétisés avec Web Audio : aucun fichier à charger, aucune licence à vérifier.
 * Le navigateur n'autorise le son qu'après un geste : le premier clic de l'animateur l'active.
 */

let contexte = null;
let actif = true;

function audio() {
  if (!actif) return null;
  const Classe = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!Classe) return null;
  contexte ??= new Classe();
  if (contexte.state === 'suspended') contexte.resume();
  return contexte;
}

/** Une note : fréquence (Hz), départ et durée (s) relatifs à maintenant. */
function note(ctx, frequence, depart, duree, { type = 'triangle', volume = 0.18 } = {}) {
  const t0 = ctx.currentTime + depart;
  const oscillateur = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillateur.type = type;
  oscillateur.frequency.setValueAtTime(frequence, t0);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duree);
  oscillateur.connect(gain).connect(ctx.destination);
  oscillateur.start(t0);
  oscillateur.stop(t0 + duree + 0.05);
}

export const sonActif = () => actif;

export function basculerSon() {
  actif = !actif;
  if (!actif && contexte) contexte.suspend();
  return actif;
}

/** Un acte commence : trois notes montantes, comme un carillon d'annonce. */
export function jingleActe() {
  const ctx = audio();
  if (!ctx) return;
  [523.25, 659.25, 783.99].forEach((f, i) => note(ctx, f, i * 0.16, 0.6));
}

/** Événement surprise : une alerte à deux tons, trois fois. */
export function jingleEvenement() {
  const ctx = audio();
  if (!ctx) return;
  for (let i = 0; i < 3; i += 1) {
    note(ctx, 880, i * 0.36, 0.17, { type: 'square', volume: 0.08 });
    note(ctx, 660, i * 0.36 + 0.18, 0.17, { type: 'square', volume: 0.08 });
  }
}

/** Le podium : une petite fanfare, puis un accord tenu. */
export function fanfare() {
  const ctx = audio();
  if (!ctx) return;
  [392, 523.25, 659.25, 783.99].forEach((f, i) => note(ctx, f, i * 0.14, 0.3, { type: 'sawtooth', volume: 0.07 }));
  [523.25, 659.25, 783.99, 1046.5].forEach((f) => note(ctx, f, 0.62, 1.4, { volume: 0.1 }));
}
