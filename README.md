# Srujan Gandla — AI & Data Science Portfolio

[![Live Site](https://img.shields.io/badge/Live%20Site-srujangandla.vercel.app-00DFFF?style=flat-square&logo=vercel)](https://srujangandla.vercel.app)
[![Built With](https://img.shields.io/badge/Built_With-Vite_|_HTML5_|_CSS3_|_ES6+-367BFF?style=flat-square)](https://github.com/srujangandla)

A lightweight, high-performance personal portfolio built with **Vite**, semantic **HTML5**, modular **CSS3**, and **ES6+ JavaScript**. Styled with **Galaxy Theme 3.0 — Cosmic Neon** (Space Black `#050519`, Deep Navy `#0b1025`, Electric Cyan `#00dfff`, Cosmic Blue `#367bff`, and Neon Magenta `#e02bff`), combining an offscreen-sprite-cached 2D canvas starfield, an inline SVG ringed-planet hero visual, interactive project case-study modals, and mobile-first responsive layouts.

🔗 **Live Deployment**: [https://srujangandla.vercel.app](https://srujangandla.vercel.app)

---

## Highlights

- **Galaxy Theme 3.0 — Cosmic Neon**: Multi-layer cosmic atmosphere with drifting cyan/magenta nebula clouds, diagonal galactic dust band, curved planetary horizon, and translucent `#11182b` glass surfaces.
- **Zero Runtime Frameworks**: Modular vanilla ES6+ architecture (`navigation.js`, `interactions.js`, `animations.js`, `starfield.js`, `utilities.js`) bundled with **Vite** and checked with **ESLint v9** and **Prettier**.
- **60 FPS 2D Canvas Starfield**:
  - 4 depth layers pre-partitioned per frame with zero per-frame allocations.
  - Pre-rendered offscreen sprites for star dots, cyan/magenta glow halos, bokeh circles, and shooting star trails.
  - DPR capped at `1.5`, hardware-concurrency density scaling, and adaptive quality benchmarking after a 1.5s warm-up grace period.
  - Automatic pause on inactive tabs (`visibilitychange`) and off-screen culling (`IntersectionObserver`).
- **Editorial Sections & Interactive Case Studies**:
  - **Hero**: Headline, role positioning, and a layered 3D SVG ringed-planet orbital composition.
  - **About**: Academic background at CBIT Hyderabad alongside a 3-point Engineering Approach panel.
  - **Technical Expertise**: 3-column cosmic glassmorphism taxonomy covering 8 core domains.
  - **Selected Engineering Work**: Responsive 3/2/1-column project showcase featuring custom inline SVG architecture diagrams and an accessible `#projectModal` case-study viewer.
  - **Experience & Certifications**: Vertical internship/project timeline and verified credential cards.
- **Responsive & Accessible**: Verified across `320px`–`1920px` with zero horizontal overflow, scroll-locked mobile navigation drawer, keyboard `Escape` support, visible focus outlines, and `prefers-reduced-motion` overrides.

---

## Featured Engineering Projects

| Project | Domain | Stack | Highlights & Validated Results |
|:---|:---|:---|:---|
| **[Real-Time Human Activity Recognition & Anomaly Detection](https://github.com/srujangandla/human_activity_recognition)** | Deep Learning & Wearables | Python, TensorFlow, Keras, scikit-learn, Streamlit | Decoupled 1D-CNN + Conv-Autoencoder with score fusion for 12-class activity recognition (PAMAP2) and fall anomaly detection (SisFall). Achieved **91.09% accuracy** & **91.23% weighted F1** on PAMAP2 (1.72 ms/window) and **91.10% accuracy** with **0.8723 ROC-AUC** on SisFall. [[Live Demo](https://srujangandla-human-activity-recognition-appdashboard-svhvin.streamlit.app)] |
| **[Network Service Availability Prediction](https://github.com/srujangandla/network-service-availability-prediction)** | Telecom Telemetry ML | Python, scikit-learn, Pandas, NumPy, Matplotlib, Seaborn | Retrospective anomaly classification across 32,000 multi-dimensional RAN KPI trace windows using class-weighted Random Forest. Achieved **F1 = 0.9577**, **Precision = 1.00**, and **Recall = 0.9189**. |
| **[Disease Outbreak Prediction & Surge Analysis](https://github.com/srujangandla/Disease-Outbreak-Prediction-and-Surge-Analysis)** | Epidemiological ML | R, Random Forest, Logistic Regression, K-Means, Caret, ggplot2 | Temporal leakage-free forecasting across 8,970 district outbreak reports using climatic and telemetry data. Achieved **RMSE = 0.95** (R² 0.18 vs 0.00 baseline) and surge **PR-AUC 0.44** vs 0.22 baseline. |
| **[BunkRide](https://github.com/srujangandla/bunkride)** | Full-Stack & WebSockets | React, Node.js, Express, MongoDB, Socket.IO, JWT | Full-stack ride booking platform featuring JWT authentication, Rider and Driver roles, Socket.IO live tracking, and Google Maps routing. |

---

## Repository Structure

```text
├── public/
│   ├── assets/
│   │   ├── disease-heatmap.png      # Project visualization asset
│   │   ├── disease-heatmap.webp     # WebP project visualization asset
│   │   ├── network-features.png     # Project visualization asset
│   │   ├── network-features.webp    # WebP project visualization asset
│   │   ├── og-image.png             # 1200x630 Open Graph preview image
│   │   └── resume.pdf               # Resume PDF
│   └── robots.txt                   # Search engine crawl directives
├── src/
│   ├── css/
│   │   ├── tokens.css               # Galaxy 3.0 color, spacing & surface tokens
│   │   ├── styles.css               # Core layout, cosmic layers & component styles
│   │   └── responsive.css           # Breakpoints (320px–1920px) & reduced-motion rules
│   └── js/
│       ├── main.js                  # Application bootstrap & cleanup lifecycle
│       ├── navigation.js            # Mobile drawer, scroll lock, sticky navbar & scroll-spy
│       ├── interactions.js          # Project case-study modal, spotlight cards & copy email
│       ├── animations.js            # IntersectionObserver reveals & space parallax
│       ├── starfield.js             # 2D Canvas starfield background engine
│       └── utilities.js             # Shared DOM, media query, rAF & clipboard helpers
├── index.html                       # Semantic HTML5 entry point
├── package.json                     # Project scripts & dev dependencies
├── vite.config.js                   # Vite production build configuration
├── vercel.json                      # Vercel build & security/cache headers
├── eslint.config.js                 # ESLint v9 flat configuration
├── .prettierrc                      # Prettier formatting rules
└── README.md                        # Project documentation
```

---

## Quick Start (Local Development)

### Prerequisites

- **Node.js** 18+ and **npm**

### 1. Clone & install dependencies

```bash
git clone https://github.com/srujangandla/Portfolio.git
cd Portfolio
npm install
```

### 2. Start development server

```bash
npm run dev
```

### 3. Lint, format, and production build

```bash
npm run lint
npm run format:check
npm run build
npm run preview
```

---

## Deployment (Vercel)

Configured for **Vercel** Vite deployments (`vercel.json`):

- **Framework Preset**: Vite
- **Build Command**: `npm run build`
- **Output Directory**: `dist`

🔗 **Production URL**: [https://srujangandla.vercel.app](https://srujangandla.vercel.app)

---

## Contact & Profiles

- **Name**: Srujan Gandla
- **Institution**: Chaitanya Bharathi Institute of Technology (CBIT), Hyderabad
- **Degree**: B.E. in Artificial Intelligence & Data Science
- **Email**: [srujangandla4@gmail.com](mailto:srujangandla4@gmail.com)
- **GitHub**: [@srujangandla](https://github.com/srujangandla)
- **LinkedIn**: [linkedin.com/in/srujangandla2504](https://www.linkedin.com/in/srujangandla2504/)
- **LeetCode**: [leetcode.com/u/srujangandla2504](https://leetcode.com/u/srujangandla2504/)
- **Live Portfolio**: [srujangandla.vercel.app](https://srujangandla.vercel.app)
