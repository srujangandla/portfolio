import {
  copyTextToClipboard,
  isFinePointerDevice,
  prefersReducedMotion,
  rafThrottle
} from './utilities.js';

/**
 * Verified technical breakdowns sourced strictly from documented project facts.
 */
const PROJECT_DETAILS = {
  'network-telemetry': {
    category: 'Telecom ML & Telemetry',
    title: 'Network Service Availability Prediction',
    sections: [
      {
        heading: 'Architecture',
        items: [
          'Input pipeline processes 32,000 multi-dimensional RAN KPI trace windows covering physical-layer signals (RSRP, UL_SNR, UL_BLER).',
          'Feature layer computes 110 statistical KPI descriptors across signal quality and block error distributions.',
          'Classification stage uses a class-weighted Random Forest ensemble calibrated with strict anti-leakage safeguards.'
        ]
      },
      {
        heading: 'Methodology',
        items: [
          'Enforced strict split isolation before scaling and feature selection to prevent future or target leakage.',
          'Applied class weighting to handle rare degradation events without synthetic oversampling artifacts.',
          'Evaluated feature attribution using Random Forest feature importance plots and SHAP inspection.'
        ]
      },
      {
        heading: 'Results',
        items: [
          'F1 Score: 0.9577 on 32,000 held-out trace windows.',
          'Recall: 0.9189 for identifying service availability degradation early.'
        ]
      },
      {
        heading: 'Technical Challenges',
        items: [
          'Preventing window overlap and normalization leakage across correlated radio-layer telemetry series.',
          'Balancing high recall on minority degradation windows against false-positive alert fatigue.'
        ]
      }
    ]
  },
  'disease-outbreak': {
    category: 'Epidemiological ML',
    title: 'Disease Outbreak Prediction & Surge Analysis',
    sections: [
      {
        heading: 'Architecture',
        items: [
          'Dual-track modeling pipeline in R combining Random Forest regression for case volume and a logistic classifier for outbreak surges.',
          'Integrates climate telemetry and historical epidemiological records across 8,970 Indian district reports.'
        ]
      },
      {
        heading: 'Methodology',
        items: [
          'Leakage-free temporal splits: trained on 2009–2017, tested on 2018–2019, and stress-tested on 2020–2022.',
          'Compared regression and surge classifier performance directly against zero-skill baselines.'
        ]
      },
      {
        heading: 'Results',
        items: [
          'Regression RMSE: 0.95 (R² 0.18 vs 0.00 baseline).',
          'Surge classification PR-AUC: 0.44 vs 0.22 baseline.'
        ]
      },
      {
        heading: 'Technical Challenges',
        items: [
          'Handling non-stationary reporting regimes and distribution shifts during the 2020–2022 stress period.',
          'Maintaining temporal ordering across multi-year climate predictors without look-ahead bias.'
        ]
      }
    ]
  },
  'har-anomaly': {
    category: 'Deep Learning & Wearables',
    title: 'Real-Time Human Activity Recognition & Anomaly Detection',
    sections: [
      {
        heading: 'Architecture',
        items: [
          'PAMAP2 Activity Pipeline: 1D-CNN classifying 12 physical activities across 3 IMUs (chest, wrist, ankle) sampled at 100 Hz.',
          'SisFall Fall Detection Pipeline: hybrid Supervised 1D-CNN + Unsupervised Convolutional Autoencoder (trained strictly on ADL) combined via score fusion (w_cnn = 0.85, tau = 0.59).',
          'Streamlit dashboard replaying sensor waveforms window-by-window with live confidence and anomaly tracking.'
        ]
      },
      {
        heading: 'Methodology',
        items: [
          'Zero cross-dataset transfer claims: each dataset runs its own scaling (StandardScaler fit on train only) and model pipeline.',
          'Subject-holdout validation: Subject 107 held out on PAMAP2 (4,636 windows); 8 unseen subjects in SisFall Testing (20,782 windows), thresholds tuned strictly on held-out validation subjects (SA22, SA23, SE12, SE13).',
          'Verified split isolation and streaming logic with automated pytest suites.'
        ]
      },
      {
        heading: 'Results',
        items: [
          'PAMAP2 (Subject 107): 91.09% accuracy, 91.23% weighted F1, 1.72 ms CPU inference latency per window.',
          'SisFall (8 unseen test subjects): 91.10% accuracy, 0.6137 F1, 0.8723 ROC-AUC — eliminating over 60% of false alarms vs standalone CNN or hard-OR ensemble.'
        ]
      },
      {
        heading: 'Technical Challenges',
        items: [
          'Resolving severe distribution shift between 100 Hz periodic multi-IMU activities and 200 Hz high-impulse waist-sensor falls.',
          'Eliminating threshold-tuning data leakage present in naive random splits.'
        ]
      }
    ]
  },
  bunkride: {
    category: 'Full-Stack & WebSockets',
    title: 'BunkRide – Full-Stack Ride Booking Platform',
    sections: [
      {
        heading: 'Architecture',
        items: [
          'MERN stack web application built with React frontend, Node.js/Express REST API, and MongoDB persistence.',
          'Bi-directional Socket.IO event channels stream live driver coordinates and ride state updates.'
        ]
      },
      {
        heading: 'Methodology',
        items: [
          'Implemented JWT-based authentication and role separation between Rider and Driver accounts.',
          'Integrated Google Maps API for interactive route rendering and live trip visualization.'
        ]
      },
      {
        heading: 'Results',
        items: [
          'End-to-end ride booking, cancellation lifecycle, and real-time location tracking between riders and drivers.'
        ]
      },
      {
        heading: 'Technical Challenges',
        items: [
          'Keeping ride status synchronized reliably across disconnected or reconnecting WebSocket clients.',
          'Enforcing role-protected endpoints and socket room isolation per active trip.'
        ]
      }
    ]
  }
};

/**
 * Initializes interactive UI features:
 * - rAF-throttled delegated cursor spotlight on surface cards
 * - Copy email button with visual confirmation
 * - Floating back-to-top button
 * - Accessible Project Technical Details modal
 */
export function initInteractions() {
  const cleanups = [];

  // 1. Delegated Cursor-Following Spotlight on Surface Cards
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
      const card = event.target.closest('.surface-card');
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

  // 4. Accessible Project Architecture & Case Study Modal
  const modal = document.getElementById('projectModal');
  const modalCategory = document.getElementById('projectModalCategory');
  const modalTitle = document.getElementById('projectModalTitle');
  const modalBody = document.getElementById('projectModalBody');
  const modalCloseBtn = document.getElementById('projectModalClose');
  const detailTriggers = document.querySelectorAll('[data-project-detail]');

  if (modal && modalCategory && modalTitle && modalBody && modalCloseBtn) {
    let lastFocusedElement = null;

    const closeModal = () => {
      modal.setAttribute('hidden', '');
      document.body.classList.remove('modal-open');
      if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
        lastFocusedElement.focus();
      }
    };

    const openModal = (projectKey, triggerEl) => {
      const data = PROJECT_DETAILS[projectKey];
      if (!data) return;

      lastFocusedElement = triggerEl;
      modalCategory.textContent = data.category;
      modalTitle.textContent = data.title;
      modalBody.replaceChildren();

      data.sections.forEach((section) => {
        const block = document.createElement('div');
        block.className = 'modal-block';

        const heading = document.createElement('h4');
        heading.textContent = section.heading;
        block.appendChild(heading);

        const list = document.createElement('ul');
        section.items.forEach((itemText) => {
          const li = document.createElement('li');
          li.textContent = itemText;
          list.appendChild(li);
        });
        block.appendChild(list);
        modalBody.appendChild(block);
      });

      modal.removeAttribute('hidden');
      document.body.classList.add('modal-open');
      modalCloseBtn.focus();
    };

    detailTriggers.forEach((trigger) => {
      const onTriggerClick = () => {
        openModal(trigger.getAttribute('data-project-detail'), trigger);
      };
      trigger.addEventListener('click', onTriggerClick);
      cleanups.push(() => trigger.removeEventListener('click', onTriggerClick));
    });

    modalCloseBtn.addEventListener('click', closeModal);
    cleanups.push(() => modalCloseBtn.removeEventListener('click', closeModal));

    const onBackdropClick = (event) => {
      if (event.target === modal) {
        closeModal();
      }
    };
    modal.addEventListener('click', onBackdropClick);
    cleanups.push(() => modal.removeEventListener('click', onBackdropClick));

    const onKeyDown = (event) => {
      if (modal.hasAttribute('hidden')) return;
      if (event.key === 'Escape') {
        closeModal();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    cleanups.push(() => document.removeEventListener('keydown', onKeyDown));
  }

  return () => {
    cleanups.forEach((fn) => fn());
  };
}
