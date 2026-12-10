import {
  getReducedMotionQuery,
  isCoarsePointerDevice,
  prefersReducedMotion,
  rafThrottle
} from './utilities.js';

/**
 * Initializes scroll-triggered fade-up reveal animations (IntersectionObserver)
 * and space background scroll parallax (Nebula 0.03x, Milky-Way 0.05x).
 */
export function initAnimations() {
  const cleanups = [];

  // 1. Scroll Fade-Up via IntersectionObserver
  const fadeElements = document.querySelectorAll('.fade-element');
  if (fadeElements.length > 0) {
    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      fadeElements.forEach((el) => el.classList.add('is-visible'));
    } else {
      const fadeObserver = new IntersectionObserver(
        (entries, observer) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              observer.unobserve(entry.target);
            }
          });
        },
        {
          root: null,
          rootMargin: '0px 0px -36px 0px',
          threshold: 0.1
        }
      );

      fadeElements.forEach((el) => fadeObserver.observe(el));
      cleanups.push(() => fadeObserver.disconnect());
    }
  }

  // 2. Space Background Scroll Parallax & Section Atmosphere Continuity
  const nebulaLayer = document.getElementById('spaceNebula');
  const milkywayLayer = document.getElementById('spaceMilkyway');
  const planetLayer = document.querySelector('.space-planet-layer');

  if ((nebulaLayer || milkywayLayer || planetLayer) && !isCoarsePointerDevice()) {
    const motionQuery = getReducedMotionQuery();
    let activeListener = false;

    const updateParallax = () => {
      const latestScrollY = window.scrollY || document.documentElement.scrollTop;
      const heroDepthRatio = Math.min(1, latestScrollY / Math.max(window.innerHeight * 0.9, 500));

      if (nebulaLayer) {
        nebulaLayer.style.transform = `translate3d(0, ${-(latestScrollY * 0.025).toFixed(2)}px, 0)`;
        nebulaLayer.style.opacity = (1 - heroDepthRatio * 0.28).toFixed(3);
      }
      if (milkywayLayer) {
        milkywayLayer.style.transform = `translate3d(0, ${-(latestScrollY * 0.045).toFixed(2)}px, 0)`;
      }
      if (planetLayer) {
        planetLayer.style.opacity = (1 - heroDepthRatio * 0.65).toFixed(3);
      }
    };

    const onScrollParallax = rafThrottle(updateParallax);

    const enableParallax = () => {
      if (!activeListener) {
        window.addEventListener('scroll', onScrollParallax, { passive: true });
        activeListener = true;
      }
      updateParallax();
    };

    const disableParallax = () => {
      if (activeListener) {
        window.removeEventListener('scroll', onScrollParallax);
        activeListener = false;
      }
      if (nebulaLayer) {
        nebulaLayer.style.transform = '';
        nebulaLayer.style.opacity = '';
      }
      if (milkywayLayer) milkywayLayer.style.transform = '';
      if (planetLayer) planetLayer.style.opacity = '';
    };

    if (!motionQuery.matches) {
      enableParallax();
    }

    const onMotionChange = (event) => {
      if (event.matches) {
        disableParallax();
      } else {
        enableParallax();
      }
    };

    motionQuery.addEventListener('change', onMotionChange);
    cleanups.push(() => {
      disableParallax();
      motionQuery.removeEventListener('change', onMotionChange);
    });
  }

  return () => {
    cleanups.forEach((fn) => fn());
  };
}
