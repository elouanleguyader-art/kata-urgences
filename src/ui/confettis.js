/**
 * Confettis à l'obtention d'un badge (cahier des charges, section 8).
 *
 * Une pluie courte (2,5 s environ) de petits rectangles aux couleurs du jeu, par-dessus l'écran, sans bloquer les
 * gestes. Purement décorative : cachée aux lecteurs d'écran, jamais lancée si le système demande de réduire les
 * animations (l'appelant le vérifie). Une seule pluie à la fois.
 *
 * Chaque célébration a une clé (la partie et le badge) : elle n'est jouée qu'une fois, même si l'écran est redessiné
 * ou la page rechargée (mémoire de l'onglet).
 */

const COULEURS = ['#FFD447', '#0E7C7B', '#5A45C6', '#C8331F', '#2D6FD6', '#1F8A56'];
const CLE_MEMOIRE = 'kata-urgences.confettis';

function dejaJoues() {
  try {
    return JSON.parse(sessionStorage.getItem(CLE_MEMOIRE)) ?? [];
  } catch {
    return [];
  }
}

function retenir(cle) {
  try {
    sessionStorage.setItem(CLE_MEMOIRE, JSON.stringify([...dejaJoues(), cle].slice(-20)));
  } catch {
    // Navigation privée sans stockage : la pluie pourra simplement se rejouer au rechargement
  }
}

export function lancerConfettis({ nombre = 70 } = {}) {
  if (document.querySelector('.confettis')) return;
  const zone = document.createElement('div');
  zone.className = 'confettis';
  zone.setAttribute('aria-hidden', 'true');
  let html = '';
  for (let i = 0; i < nombre; i++) {
    const style = [
      `left: ${(Math.random() * 100).toFixed(1)}%`,
      `background: ${COULEURS[i % COULEURS.length]}`,
      `--derive: ${(Math.random() * 160 - 80).toFixed(0)}px`,
      `--tour: ${(Math.random() * 720 - 360).toFixed(0)}deg`,
      `--delai: ${(Math.random() * 600).toFixed(0)}ms`,
      `--duree: ${(1600 + Math.random() * 1000).toFixed(0)}ms`,
      `width: ${(6 + Math.random() * 5).toFixed(1)}px`,
      `height: ${(9 + Math.random() * 6).toFixed(1)}px`,
    ].join(';');
    html += `<i style="${style}"></i>`;
  }
  zone.innerHTML = html;
  document.body.appendChild(zone);
  setTimeout(() => zone.remove(), 3400);
}

/** Lance la pluie si cette célébration n'a pas encore été jouée dans cet onglet. */
export function celebrer(cle, { reduit = false } = {}) {
  if (reduit || dejaJoues().includes(cle)) return false;
  retenir(cle);
  lancerConfettis();
  return true;
}

/** Identifiant de la partie : le code du binôme et l'instant où elle a commencé. */
export const idPartie = (etat) => `${etat.code ?? 'solo'}|${etat.chrono.journal[0]?.debut ?? ''}`;
