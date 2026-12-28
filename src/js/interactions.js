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
    category: '01 · Deep Learning & Wearables',
    title: 'Real-Time Human Activity Recognition & Anomaly Detection',
    sections: [
      {
        heading: '1. Overview',
        items: [
          'Dual-model deep-learning system for classifying human physical activities and detecting abnormal movements from wearable accelerometer and gyroscope streams.'
        ]
      },
      {
        heading: '2. Problem Definition',
        items: [
          'Periodic daily activities (PAMAP2) and high-impulse fall dynamics (SisFall) differ in sensor placement, sampling rate, and physical behaviour, requiring separate pipelines and evaluations.'
        ]
      },
      {
        heading: '3. System Architecture',
        items: [
          'PAMAP2 Pipeline: Sensor Streams → Preprocessing → 1D-CNN → 12-Class Activity Classification.',
          'SisFall Pipeline: Sensor Streams → Preprocessing → Conv-Autoencoder → Reconstruction-Based Anomaly Score.'
        ]
      },
      {
        heading: '4. Technical Implementation',
        items: [
          'Trained the 1D-CNN on windowed PAMAP2 inertial signals and trained the Conv-Autoencoder strictly on normal movement in SisFall.',
          'Evaluated window-by-window real-time replay through an interactive Streamlit dashboard.'
        ]
      },
      {
        heading: '5. My Contributions',
        items: [
          'Designed the decoupled dual-model architecture, preprocessing & windowing pipelines, subject-holdout validation, and Streamlit inference dashboard.'
        ]
      },
      {
        heading: '6. Results and Evaluation',
        items: [
          'PAMAP2 (1D-CNN, 12 classes): 91.09% accuracy, 91.23% weighted F1, 1.72 ms/window inference latency.',
          'SisFall (Conv-Autoencoder): 91.10% accuracy and 0.8723 ROC-AUC.'
        ]
      },
      {
        heading: '7. Limitations / Findings',
        items: [
          'PAMAP2 and SisFall represent separate evaluation tasks with distinct sensor configurations and are evaluated independently without cross-dataset transfer claims.'
        ]
      }
    ],
    technologies: ['Python', 'TensorFlow', 'Keras', 'NumPy', 'Pandas', 'Scikit-Learn', 'Streamlit'],
    links: [
      {
        label: 'GitHub Repository',
        href: 'https://github.com/srujangandla/human_activity_recognition',
        primary: false
      },
      {
        label: 'Live Streamlit Demo',
        href: 'https://srujangandla-human-activity-recognition-appdashboard-svhvin.streamlit.app',
        primary: true
      }
    ]
  },
  'network-telemetry': {
    category: '02 · Telecom ML · Team Project',
    title: 'Network Service Availability Prediction',
    sections: [
      {
        heading: '1. Overview',
        items: [
          'Three-member team project performing retrospective anomaly classification on telecom KPI trace windows under severe class imbalance (3.86% anomalous).'
        ]
      },
      {
        heading: '2. Problem Definition',
        items: [
          'Identifying anomalous telecom KPI trace windows retrospectively when only 3.86% of telemetry windows are anomalous and raw logs include leaky text fields.'
        ]
      },
      {
        heading: '3. System Architecture',
        items: [
          'Telemetry Data (32,000 windows, 18 KPIs) → Data Cleaning → 110 Feature Engineering → Class Imbalance Handling → Random Forest → Retrospective Evaluation.'
        ]
      },
      {
        heading: '4. Technical Implementation',
        items: [
          'Excluded leaky text fields, engineered 110 statistical and network-context KPI features, and used a stratified 70/15/15 split.',
          'Compared a class-weighted Random Forest against majority-class and Logistic Regression baselines.'
        ]
      },
      {
        heading: '5. My Contributions',
        items: [
          'Feature engineering (110 features), model training and baseline evaluation, and research paper / technical documentation.'
        ]
      },
      {
        heading: '6. Results and Evaluation',
        items: [
          'Random Forest test results: F1 0.9577, Precision 1.00, Recall 0.9189 on held-out trace windows.'
        ]
      },
      {
        heading: '7. Limitations / Findings',
        items: [
          'Evaluated as retrospective anomaly classification on recorded trace windows rather than real-time outage forecasting.'
        ]
      }
    ],
    technologies: ['Python', 'Scikit-Learn', 'Pandas', 'NumPy', 'Matplotlib', 'Seaborn', 'Jupyter'],
    links: [
      {
        label: 'GitHub Repository',
        href: 'https://github.com/srujangandla/network-service-availability-prediction',
        primary: false
      }
    ]
  },
  'disease-outbreak': {
    category: '03 · Epidemiological ML',
    title: 'Disease Outbreak Prediction & Surge Analysis',
    sections: [
      {
        heading: '1. Overview',
        items: [
          'Epidemiological machine-learning pipeline integrating 8,970 Indian district outbreak reports with climate data for case prediction and surge classification.'
        ]
      },
      {
        heading: '2. Problem Definition',
        items: [
          'Modelling district disease case counts and identifying outbreak surges across shifting multi-year epidemiological and climate conditions without temporal leakage.'
        ]
      },
      {
        heading: '3. System Architecture',
        items: [
          'Outbreak Reports + Climate Data → Preprocessing → Temporal Dataset Split → Random Forest Regression / Logistic Surge Classification → Evaluation.'
        ]
      },
      {
        heading: '4. Technical Implementation',
        items: [
          'Enforced strict temporal validation: Train (2009–2017), Test (2018–2019), and Stress Test (2020–2022).',
          'Built separate Random Forest regression and Logistic Regression surge classification pipelines in R.'
        ]
      },
      {
        heading: '5. My Contributions',
        items: [
          'End-to-end R data preparation, temporal split design, regression & classification modelling, and baseline benchmarking.'
        ]
      },
      {
        heading: '6. Results and Evaluation',
        items: [
          'Case Count Regression (Random Forest): RMSE 0.95, R² 0.18 versus 0.00 baseline.',
          'Surge Classification (Logistic Regression): Surge PR-AUC 0.44 versus 0.22 baseline.'
        ]
      },
      {
        heading: '7. Limitations / Findings',
        items: [
          'Reporting patterns shift noticeably during the 2020–2022 stress-test period, underscoring the importance of strict temporal holdout evaluation.'
        ]
      }
    ],
    technologies: ['R', 'Random Forest', 'Logistic Regression', 'K-Means', 'Caret', 'ggplot2'],
    links: [
      {
        label: 'GitHub Repository',
        href: 'https://github.com/srujangandla/Disease-Outbreak-Prediction-and-Surge-Analysis',
        primary: false
      }
    ]
  },
  bunkride: {
    category: '04 · Full-Stack & Real-Time Systems',
    title: 'BunkRide – Full-Stack Ride Booking Platform',
    sections: [
      {
        heading: '1. Overview',
        items: [
          'Full-stack MERN ride-booking application enabling real-time communication and live tracking between riders and drivers.'
        ]
      },
      {
        heading: '2. Problem Definition',
        items: [
          'Coordinating authenticated rider and driver workflows with real-time ride request acceptance, live location updates, and route visualisation.'
        ]
      },
      {
        heading: '3. System Architecture',
        items: [
          'Rider & Driver React Clients ↔ Node.js / Express + JWT Auth + Socket.IO Server ↔ MongoDB & Google Maps API.'
        ]
      },
      {
        heading: '4. Technical Implementation',
        items: [
          'Implemented JWT authentication, Rider and Driver role-based routing, Socket.IO ride requests/acceptance, live GPS updates, and Google Maps routing.'
        ]
      },
      {
        heading: '5. My Contributions',
        items: [
          'Full-stack architecture, REST APIs, Socket.IO event synchronization, JWT role-based routing, and Google Maps route integration.'
        ]
      },
      {
        heading: '6. Results and Evaluation',
        items: [
          'Working end-to-end ride booking, cancellation lifecycle, role-based Rider/Driver views, and live location tracking.'
        ]
      },
      {
        heading: '7. Limitations / Findings',
        items: [
          'Socket room isolation and role-protected API checks are required to keep concurrent rider and driver trip states consistent.'
        ]
      }
    ],
    technologies: ['React', 'Node.js', 'Express', 'MongoDB', 'Socket.IO', 'JWT', 'Google Maps API'],
    links: [
      {
        label: 'GitHub Repository',
        href: 'https://github.com/srujangandla/bunkride',
        primary: false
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

      if (Array.isArray(data.technologies) && data.technologies.length > 0) {
        const techBlock = document.createElement('div');
        techBlock.className = 'modal-block';

        const techHeading = document.createElement('h4');
        techHeading.textContent = '8. Technologies';
        techBlock.appendChild(techHeading);

        const pillList = document.createElement('ul');
        pillList.className = 'modal-tech-pills';
        data.technologies.forEach((tech) => {
          const li = document.createElement('li');
          li.textContent = tech;
          pillList.appendChild(li);
        });
        techBlock.appendChild(pillList);
        modalBody.appendChild(techBlock);
      }

      if (Array.isArray(data.links) && data.links.length > 0) {
        const linkBlock = document.createElement('div');
        linkBlock.className = 'modal-block';

        const linkHeading = document.createElement('h4');
        linkHeading.textContent = '9. Repository & Demo';
        linkBlock.appendChild(linkHeading);

        const actions = document.createElement('div');
        actions.className = 'modal-actions';
        data.links.forEach((linkItem) => {
          const anchor = document.createElement('a');
          anchor.href = linkItem.href;
          anchor.target = '_blank';
          anchor.rel = 'noopener noreferrer';
          anchor.className = linkItem.primary
            ? 'project-link-btn project-link-btn--primary'
            : 'project-link-btn';
          anchor.textContent = linkItem.label;
          actions.appendChild(anchor);
        });
        linkBlock.appendChild(actions);
        modalBody.appendChild(linkBlock);
      }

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
