/**
 * Petites animations de plaisir (cahier des charges, section 23.11) : des points qui s'envolent, un post-it qui file
 * vers le storyboard, des nombres qui défilent.
 *
 * Toutes sont décoratives : cachées aux lecteurs d'écran (l'information est toujours écrite ou annoncée ailleurs),
 * sans bloquer les gestes, et jamais jouées si le système demande de réduire les animations (l'appelant passe
 * reduit, comme pour les confettis).
 */

/** Un « +5 » (ou « −10 ») qui monte et s'efface au-dessus d'un élément. */
export function envolerPoints(texte, origine, { reduit = false, negatif = false } = {}) {
  if (reduit || !origine?.isConnected) return;
  const r = origine.getBoundingClientRect();
  if (!r.width) return;
  const el = document.createElement('span');
  el.className = `points-envoles${negatif ? ' negatif' : ''}`;
  el.setAttribute('aria-hidden', 'true');
  el.textContent = texte;
  el.style.left = `${Math.round(r.left + r.width / 2)}px`;
  el.style.top = `${Math.round(r.top)}px`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1400);
}

/**
 * Des post-it qui partent du milieu de l'écran et filent vers le bouton du storyboard : de nouveaux obstacles
 * viennent d'y être notés. Le bouton tressaute en les recevant.
 */
export function envolerPostIt(cible, { reduit = false, nombre = 1 } = {}) {
  if (reduit || !cible?.isConnected) return;
  const r = cible.getBoundingClientRect();
  if (!r.width) return;
  const departX = window.innerWidth / 2;
  const departY = window.innerHeight * 0.55;
  const n = Math.min(Math.max(nombre, 1), 3);
  for (let i = 0; i < n; i++) {
    const el = document.createElement('span');
    el.className = 'postit-vole';
    el.setAttribute('aria-hidden', 'true');
    el.style.left = `${Math.round(departX - 18 + i * 10)}px`;
    el.style.top = `${Math.round(departY)}px`;
    el.style.setProperty('--dx', `${Math.round(r.left + r.width / 2 - departX + 18 - i * 10)}px`);
    el.style.setProperty('--dy', `${Math.round(r.top + r.height / 2 - departY)}px`);
    el.style.setProperty('--tour', `${(i % 2 ? 1 : -1) * (8 + i * 6)}deg`);
    el.style.animationDelay = `${i * 140}ms`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1200 + i * 140);
  }
  setTimeout(() => {
    if (!cible.isConnected) return;
    cible.classList.remove('recoit');
    void cible.offsetWidth; // relance l'animation
    cible.classList.add('recoit');
  }, 800 + (n - 1) * 140);
}

/**
 * Les nombres marqués data-compter="valeur" défilent de 0 à leur valeur (écran de fin). Le texte final est déjà
 * dans la page : sans animation, ou pour un lecteur d'écran, il est simplement là.
 */
export function compterNombres(racine, { reduit = false, duree = 900 } = {}) {
  if (reduit) return () => {};
  const elements = [...racine.querySelectorAll('[data-compter]')];
  if (!elements.length) return () => {};
  const debut = performance.now();
  let image = null;
  const pas = (instant) => {
    const t = Math.min(1, (instant - debut) / duree);
    const lissage = 1 - (1 - t) ** 3;
    elements.forEach((el) => {
      const fin = Number(el.dataset.compter);
      el.textContent = String(Math.round(fin * lissage));
    });
    if (t < 1) image = requestAnimationFrame(pas);
  };
  elements.forEach((el) => { el.textContent = '0'; });
  image = requestAnimationFrame(pas);
  return () => {
    cancelAnimationFrame(image);
    elements.forEach((el) => { el.textContent = el.dataset.compter; });
  };
}
