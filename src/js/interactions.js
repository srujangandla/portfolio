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
  'har-anomaly': {
    category: 'Deep Learning & Wearables',
    title: 'Real-Time Human Activity Recognition & Anomaly Detection',
    sections: [
      {
        heading: 'Architecture',
        items: [
          '1D-CNN Activity Classifier (PAMAP2): classifies 12 physical activity classes from multi-sensor wearable accelerometer and gyroscope data.',
          'Conv-Autoencoder Anomaly Detector (SisFall): trained exclusively on normal movement to flag abnormal motion patterns.',
          'Interactive Streamlit dashboard replaying wearable sensor streams window-by-window for real-time inference.'
        ]
      },
      {
        heading: 'Methodology',
        items: [
          'Decoupled dual architecture respecting dataset-specific sampling dynamics across PAMAP2 and SisFall.',
          'Subject-holdout validation and wearable sensor window preprocessing to keep evaluation leakage-free.',
          'Deep-learning model evaluation covering classification metrics, ROC-AUC, and per-window inference latency.'
        ]
      },
      {
        heading: 'Results',
        items: [
          'PAMAP2 1D-CNN: 91.09% accuracy, 91.23% weighted F1, 1.72 ms/window inference latency.',
          'SisFall Conv-Autoencoder: 91.10% accuracy and 0.8723 ROC-AUC.'
        ]
      },
      {
        heading: 'Technical Challenges',
        items: [
          'Handling sensor distribution differences between periodic daily activities (PAMAP2) and abnormal fall dynamics (SisFall).',
          'Maintaining low-latency window-by-window inference while enforcing strict subject-holdout splits.'
        ]
      }
    ]
  },
  'network-telemetry': {
    category: 'Telecom ML & Retrospective Classification',
    title: 'Network Service Availability Prediction',
    sections: [
      {
        heading: 'Architecture',
        items: [
          'Three-member team project performing retrospective anomaly classification across 32,000 telecom KPI telemetry trace windows under severe class imbalance (3.86% anomalous).',
          'Transforms 18 original KPIs into 110 engineered statistical features while excluding leaky text fields.'
        ]
      },
      {
        heading: 'Methodology',
        items: [
          'Stratified 70/15/15 train/validation/test split preserving the 3.86% anomalous class ratio.',
          'Compared class-weighted Random Forest directly against majority-class and Logistic Regression baselines.'
        ]
      },
      {
        heading: 'Test Results (Random Forest)',
        items: ['F1 Score: 0.9577 on the held-out test split.', 'Precision: 1.00 | Recall: 0.9189.']
      },
      {
        heading: 'Personal Contributions',
        items: [
          'Feature engineering and development of all 110 KPI features.',
          'Model training, baseline comparisons, and test-set evaluation.',
          'Research paper preparation and technical documentation.'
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
          'Epidemiological machine-learning pipeline analysing 8,970 Indian district outbreak reports alongside climate telemetry.',
          'Two distinct modelling tasks: Random Forest regression for disease case count prediction and Logistic Regression for outbreak surge classification.'
        ]
      },
      {
        heading: 'Methodology',
        items: [
          'Strict temporal validation: trained on 2009–2017, tested on 2018–2019, and stress-tested on 2020–2022.',
          'Evaluated both modelling tasks against baseline benchmarks to verify genuine predictive signal.'
        ]
      },
      {
        heading: 'Results',
        items: [
          'Case Count Regression (Random Forest): RMSE 0.95, R² 0.18 versus 0.00 baseline.',
          'Surge Classification (Logistic Regression): Surge PR-AUC 0.44 versus 0.22 baseline.'
        ]
      },
      {
        heading: 'Technical Challenges',
        items: [
          'Handling non-stationary reporting patterns across the 2020–2022 temporal stress-test window.',
          'Preventing look-ahead leakage across multi-year climate and outbreak series.'
        ]
      }
    ]
  },
  bunkride: {
    category: 'Full-Stack & Real-Time Systems',
    title: 'BunkRide – Full-Stack Ride Booking Platform',
    sections: [
      {
        heading: 'Architecture',
        items: [
          'MERN full-stack web application built with React, Node.js, Express, and MongoDB.',
          'Bi-directional Socket.IO channels power real-time ride requests, acceptance, and live location tracking.'
        ]
      },
      {
        heading: 'Methodology',
        items: [
          'Implemented JWT authentication with Rider and Driver role separation and role-based routing.',
          'Integrated Google Maps API for live route rendering between pickup and destination.'
        ]
      },
      {
        heading: 'Features Delivered',
        items: [
          'End-to-end ride booking, cancellation workflow, real-time rider-driver communication, and live GPS tracking.'
        ]
      },
      {
        heading: 'Technical Challenges',
        items: [
          'Synchronizing real-time Socket.IO ride state across concurrent Rider and Driver clients.',
          'Enforcing role-protected API routes and authenticated WebSocket event handling.'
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
