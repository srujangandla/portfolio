import { rafThrottle } from './utilities.js';

/**
 * Initializes mobile menu toggle, keyboard Escape handling, outside-click dismissal,
 * sticky navbar styling on scroll, and active-section highlighting via IntersectionObserver.
 */
export function initNavigation() {
  const navToggle = document.getElementById('navToggle');
  const navMenu = document.getElementById('navMenu');
  const navLinks = document.querySelectorAll('.nav-link');
  const siteHeader = document.getElementById('navbar');

  const cleanups = [];

  function openMenu() {
    if (!navToggle || !navMenu) return;
    navToggle.setAttribute('aria-expanded', 'true');
    navMenu.classList.add('active');
    document.body.classList.add('menu-open');
  }

  function closeMenu() {
    if (!navToggle || !navMenu) return;
    navToggle.setAttribute('aria-expanded', 'false');
    navMenu.classList.remove('active');
    document.body.classList.remove('menu-open');
  }

  if (navToggle && navMenu) {
    const onToggleClick = () => {
      const isExpanded = navToggle.getAttribute('aria-expanded') === 'true';
      if (isExpanded) {
        closeMenu();
      } else {
        openMenu();
      }
    };
    navToggle.addEventListener('click', onToggleClick);
    cleanups.push(() => navToggle.removeEventListener('click', onToggleClick));

    const menuLinks = navMenu.querySelectorAll('a');
    menuLinks.forEach((link) => {
      link.addEventListener('click', closeMenu);
      cleanups.push(() => link.removeEventListener('click', closeMenu));
    });

    const onDocumentClick = (event) => {
      const isClickInside = siteHeader && siteHeader.contains(event.target);
      if (!isClickInside && navMenu.classList.contains('active')) {
        closeMenu();
      }
    };
    document.addEventListener('click', onDocumentClick);
    cleanups.push(() => document.removeEventListener('click', onDocumentClick));

    const onKeyDown = (event) => {
      if (event.key === 'Escape' && navMenu.classList.contains('active')) {
        closeMenu();
        navToggle.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    cleanups.push(() => document.removeEventListener('keydown', onKeyDown));

    const desktopMedia = window.matchMedia('(min-width: 769px)');
    const onViewportChange = (event) => {
      if (event.matches && navMenu.classList.contains('active')) {
        closeMenu();
      }
    };
    if (desktopMedia.addEventListener) {
      desktopMedia.addEventListener('change', onViewportChange);
      cleanups.push(() => desktopMedia.removeEventListener('change', onViewportChange));
    }
  }

  // Sticky navbar shrink & blur past 40px scroll
  if (siteHeader) {
    const updateNavbarState = () => {
      siteHeader.classList.toggle('scrolled', window.scrollY > 40);
    };
    const onScrollNavbar = rafThrottle(updateNavbarState);
    window.addEventListener('scroll', onScrollNavbar, { passive: true });
    updateNavbarState();
    cleanups.push(() => window.removeEventListener('scroll', onScrollNavbar));
  }

  // Active section highlighting
  const trackedSections = document.querySelectorAll('section[id]:not([hidden])');
  if (trackedSections.length > 0 && navLinks.length > 0) {
    const setActiveLink = (sectionId) => {
      navLinks.forEach((link) => {
        const isMatch = link.getAttribute('href') === `#${sectionId}`;
        link.classList.toggle('active-link', isMatch);
      });
    };

    if ('IntersectionObserver' in window) {
      const navObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const id = entry.target.getAttribute('id');
              if (id === 'hero') {
                navLinks.forEach((link) => link.classList.remove('active-link'));
              } else if (id) {
                setActiveLink(id);
              }
            }
          });
        },
        {
          root: null,
          rootMargin: '-20% 0px -60% 0px',
          threshold: 0
        }
      );

      trackedSections.forEach((sec) => navObserver.observe(sec));
      cleanups.push(() => navObserver.disconnect());
    } else {
      const handleActiveFallback = rafThrottle(() => {
        const scrollPos = window.scrollY + 140;
        trackedSections.forEach((section) => {
          const top = section.offsetTop;
          const height = section.offsetHeight;
          const id = section.getAttribute('id');
          if (scrollPos >= top && scrollPos < top + height && id) {
            setActiveLink(id);
          }
        });
      });
      window.addEventListener('scroll', handleActiveFallback, { passive: true });
      handleActiveFallback();
      cleanups.push(() => window.removeEventListener('scroll', handleActiveFallback));
    }
  }

  return () => {
    cleanups.forEach((fn) => fn());
  };
}
