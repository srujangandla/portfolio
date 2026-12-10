/**
 * Shared utility helpers for DOM queries, media features, throttling, and clipboard actions.
 */

/**
 * Generates a floating-point number within [min, max).
 */
export function randomRange(min, max) {
  return min + Math.random() * (max - min);
}

/**
 * Returns the MediaQueryList for prefers-reduced-motion.
 */
export function getReducedMotionQuery() {
  return window.matchMedia('(prefers-reduced-motion: reduce)');
}

/**
 * Checks whether reduced motion is currently enabled.
 */
export function prefersReducedMotion() {
  return getReducedMotionQuery().matches;
}

/**
 * Checks whether the primary input mechanism is a fine pointer (mouse/trackpad).
 */
export function isFinePointerDevice() {
  return window.matchMedia('(pointer: fine)').matches;
}

/**
 * Checks whether the primary input mechanism is a coarse pointer (touch).
 */
export function isCoarsePointerDevice() {
  return window.matchMedia('(pointer: coarse)').matches;
}

/**
 * Wraps a callback so it runs at most once per animation frame.
 */
export function rafThrottle(callback) {
  let scheduled = false;
  let lastArgs = null;

  return (...args) => {
    lastArgs = args;
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(() => {
        scheduled = false;
        callback(...lastArgs);
      });
    }
  };
}

/**
 * Copies text to the clipboard using Clipboard API with textarea fallback.
 */
export async function copyTextToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Fall through to textarea fallback when Clipboard API permission is unavailable
    }
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
}
