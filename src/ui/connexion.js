/**
 * Bandeau de connexion, pour le jeu en ligne seulement (canal Firebase) : il s'affiche en haut de l'écran quand
 * l'appareil a perdu le lien avec Firebase. Les gestes faits pendant la coupure partent au retour du réseau, tant
 * que la page reste ouverte (le SDK les garde en file).
 *
 * Servi au jeu (src/ui/app.js) et à l'écran animateur (src/animateur/app.js). Le bandeau vit hors de la zone que
 * le jeu redessine : il ne gêne ni le focus ni les écrans.
 */

import { NOM_RESEAU, suivreConnexion } from '../reseau/reseau.js';
import { CONNEXION } from '../donnees/contenu.js';

/** Une coupure plus courte passe inaperçue (changement de borne Wi-Fi, mise en veille brève). */
export const DELAI_AFFICHAGE = 3000;

export function surveillerConnexion({ parent = document.body, delai = DELAI_AFFICHAGE } = {}) {
  if (NOM_RESEAU !== 'firebase') return () => {};
  // Région annoncée par les lecteurs d'écran : toujours présente, vide quand tout va bien
  const bandeau = document.createElement('div');
  bandeau.className = 'hors-ligne';
  bandeau.setAttribute('role', 'status');
  parent.append(bandeau);

  let dejaConnecte = false;
  let minuterie = null;
  const montrer = () => {
    bandeau.textContent = dejaConnecte ? CONNEXION.perdue : CONNEXION.attente;
    bandeau.classList.add('visible');
  };
  const cacher = () => {
    bandeau.textContent = '';
    bandeau.classList.remove('visible');
  };

  minuterie = setTimeout(montrer, delai); // premier contact trop long
  const arreter = suivreConnexion((connecte) => {
    clearTimeout(minuterie);
    if (connecte) {
      dejaConnecte = true;
      cacher();
    } else {
      minuterie = setTimeout(montrer, delai);
    }
  });
  return () => {
    clearTimeout(minuterie);
    arreter();
    bandeau.remove();
  };
}
