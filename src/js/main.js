import { initNavigation } from './navigation.js';
import { initInteractions } from './interactions.js';
import { initAnimations } from './animations.js';
import { initStarfield } from './starfield.js';

/**
 * Portfolio application entrypoint.
 * Coordinates navigation, UI interactions, scroll/parallax animations, and the 2D starfield canvas.
 */
function bootstrapPortfolio() {
  const cleanups = [initNavigation(), initInteractions(), initAnimations(), initStarfield()];

  window.addEventListener(
    'pagehide',
    () => {
      cleanups.forEach((cleanup) => {
        if (typeof cleanup === 'function') cleanup();
      });
    },
    { once: true }
  );
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrapPortfolio);
} else {
  bootstrapPortfolio();
}
