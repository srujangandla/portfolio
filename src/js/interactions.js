import {
  copyTextToClipboard,
  isFinePointerDevice,
  prefersReducedMotion,
  rafThrottle
} from './utilities.js';

/**
 * Initializes interactive UI features:
 * - rAF-throttled delegated cursor spotlight on glass cards (fine pointers only)
 * - Copy email button with visual confirmation
 * - Floating back-to-top button
 */
export function initInteractions() {
  const cleanups = [];

  // 1. Delegated Cursor-Following Spotlight on Glass Cards
  if (isFinePointerDevice()) {
    let activeCard = null;
    let pointerX = 0;
    let pointerY = 0;
    let rafPending = false;

    const updateSpotlight = () => {
      rafPending = false;
      if (!activeCard) return;
      const rect = activeCard.getBoundingClientRect();
      activeCard.style.setProperty('--mx', `${pointerX - rect.left}px`);
      activeCard.style.setProperty('--my', `${pointerY - rect.top}px`);
    };

    const onPointerMove = (event) => {
      const card = event.target.closest('.glass-card');
      if (activeCard && activeCard !== card) {
        activeCard.style.removeProperty('--mx');
        activeCard.style.removeProperty('--my');
      }
      activeCard = card;
      if (!activeCard) return;

      pointerX = event.clientX;
      pointerY = event.clientY;
      if (!rafPending) {
        rafPending = true;
        requestAnimationFrame(updateSpotlight);
      }
    };

    const onPointerLeave = () => {
      if (activeCard) {
        activeCard.style.removeProperty('--mx');
        activeCard.style.removeProperty('--my');
        activeCard = null;
      }
    };

    document.addEventListener('mousemove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave, { passive: true });
    cleanups.push(() => {
      document.removeEventListener('mousemove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeave);
    });
  }

  // 2. Interactive Copy Email to Clipboard
  const copyBtn = document.getElementById('copyEmailBtn');
  const emailTextEl = document.querySelector('.email-text');

  if (copyBtn && emailTextEl) {
    let resetTimeoutId = null;

    const onCopyClick = async () => {
      const emailToCopy = emailTextEl.textContent.trim();
      try {
        await copyTextToClipboard(emailToCopy);
        copyBtn.classList.add('copied');
        const copyTextSpan = copyBtn.querySelector('.copy-text');
        if (copyTextSpan) {
          copyTextSpan.textContent = 'Copied!';
        }

        clearTimeout(resetTimeoutId);
        resetTimeoutId = setTimeout(() => {
          copyBtn.classList.remove('copied');
          if (copyTextSpan) {
            copyTextSpan.textContent = 'Copy';
          }
        }, 2200);
      } catch (err) {
        console.error('Failed to copy email:', err);
      }
    };

    copyBtn.addEventListener('click', onCopyClick);
    cleanups.push(() => {
      clearTimeout(resetTimeoutId);
      copyBtn.removeEventListener('click', onCopyClick);
    });
  }

  // 3. Floating Back-to-Top Button
  const floatingBackToTop = document.getElementById('floatingBackToTop');
  if (floatingBackToTop) {
    const updateVisibility = () => {
      const scrollY = window.scrollY || document.documentElement.scrollTop;
      floatingBackToTop.classList.toggle('is-visible', scrollY > 600);
    };

    const onScrollBackToTop = rafThrottle(updateVisibility);
    window.addEventListener('scroll', onScrollBackToTop, { passive: true });
    updateVisibility();

    const onBackToTopClick = () => {
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion() ? 'auto' : 'smooth'
      });
    };
    floatingBackToTop.addEventListener('click', onBackToTopClick);

    cleanups.push(() => {
      window.removeEventListener('scroll', onScrollBackToTop);
      floatingBackToTop.removeEventListener('click', onBackToTopClick);
    });
  }

  return () => {
    cleanups.forEach((fn) => fn());
  };
}
