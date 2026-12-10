# Srujan Gandla — Portfolio

[![Live Site](https://img.shields.io/badge/Live%20Site-srujangandla.vercel.app-brightgreen?style=flat-square&logo=vercel)](https://srujangandla.vercel.app)
[![License: MIT](https://img.shields.io/badge/License-MIT-gray?style=flat-square)](LICENSE)
[![Built With](https://img.shields.io/badge/Built_With-Vite_|_HTML5_|_CSS3_|_ES6+-white?style=flat-square)](https://github.com/srujangandla)

A lightweight, high-performance personal portfolio built with **Vite**, semantic **HTML5**, modular **CSS3**, and **ES6+ JavaScript**. Designed with a strict monochrome cosmic theme (black, grey, white glassmorphism, and a single crimson accent), offscreen-sprite-cached 2D canvas starfield engine, scroll-triggered reveals, and full accessibility support.

🔗 **Live Deployment**: [https://srujangandla.vercel.app](https://srujangandla.vercel.app)

---

## 🌌 Highlights

- **Modern Build Tooling**: Powered by **Vite** for fast local HMR, CSS/JS minification, cache-busted asset hashing, and static bundling with **ESLint** + **Prettier** code quality checks.
- **Zero Runtime Frameworks**: Clean modular vanilla ES6+ architecture (`navigation.js`, `interactions.js`, `animations.js`, `starfield.js`, `utilities.js`) with minimal production bundle footprint (~7.8 KB CSS gzipped, ~6.4 KB JS gzipped).
- **Optimized Media**: Project preview graphics served via `<picture>` in **WebP** with resized PNG fallbacks, explicit `width`/`height` dimensions, `loading="lazy"`, and `decoding="async"`.
- **60 FPS 2D Canvas Starfield**:
  - 4 depth layers pre-partitioned per frame with zero per-frame allocations.
  - Pre-rendered offscreen sprites for star dots, Layer 4 glow halos, bokeh circles, and shooting star trails.
  - Hardware-concurrency density scaling, DPR capped at `1.5`, and adaptive quality benchmarking after a 1.5s warm-up grace period.
  - Automatic pause on inactive tabs (`visibilitychange`) and off-screen culling (`IntersectionObserver`).
- **Accessibility & Contrast**: Strict WCAG contrast compliance, keyboard navigation (`Escape` menu dismissal, visible focus rings), descriptive ARIA labels, and comprehensive `prefers-reduced-motion` support.

---

## 🛠️ Featured Engineering Projects

| Project | Domain | Stack | Highlights & Validated Results |
|:---|:---|:---|:---|
| **[Real-Time Human Activity Recognition & Anomaly Detection](https://github.com/srujangandla/human_activity_recognition)** | Deep Learning & Wearables | Python, TensorFlow, Keras, scikit-learn, Streamlit | Decoupled 1D-CNN + Conv-Autoencoder with score fusion for 12-class activity recognition (PAMAP2) and fall anomaly detection (SisFall). Achieved **91.09% accuracy** & **91.23% weighted F1** on PAMAP2 (1.72 ms/window) and **91.10% accuracy** with **0.8723 ROC-AUC** on SisFall. [[Live Demo](https://srujangandla-human-activity-recognition-appdashboard-svhvin.streamlit.app)] |
| **[Network Service Availability Prediction](https://github.com/srujangandla/network-service-availability-prediction)** | Telecom Telemetry ML | Python, scikit-learn, Pandas, NumPy, Matplotlib, Seaborn | Retrospective anomaly classification across 32,000 multi-dimensional RAN KPI trace windows using class-weighted Random Forest. Achieved **F1 = 0.9577** and **Recall = 0.9189**. |
| **[Disease Outbreak Prediction & Surge Analysis](https://github.com/srujangandla/Disease-Outbreak-Prediction-and-Surge-Analysis)** | Epidemiological ML | R, Random Forest, Logistic Regression, K-Means, Caret, ggplot2 | Temporal leakage-free forecasting across 8,970 district outbreak reports using climatic and telemetry data. Achieved **RMSE = 0.95** (R² 0.18 vs 0.00 baseline) and surge **PR-AUC 0.44** vs 0.22 baseline. |
| **[BunkRide](https://github.com/srujangandla/bunkride)** | Full-Stack & WebSockets | React, Node.js, Express, MongoDB, Socket.IO, JWT | Full-stack ride booking platform featuring JWT authentication, Rider and Driver roles, Socket.IO live tracking, and Google Maps routing. |

---

## 📂 Repository Structure

```text
├── public/
│   ├── assets/
│   │   ├── disease-heatmap.webp     # Optimized WebP project preview
│   │   ├── disease-heatmap.png      # Resized PNG fallback
│   │   ├── network-features.webp    # Optimized WebP project preview
│   │   ├── network-features.png     # PNG fallback
│   │   ├── og-image.png             # 1200x630 Open Graph preview image
│   │   └── resume.pdf               # Resume PDF
│   └── robots.txt                   # Search engine crawl directives
├── src/
│   ├── css/
│   │   ├── tokens.css               # Design system color, spacing & glassmorphism tokens
│   │   ├── styles.css               # Core layout, space layers & component styles
│   │   └── responsive.css           # Breakpoints (320px–1440px+) & reduced-motion rules
│   └── js/
│       ├── main.js                  # Application bootstrap & cleanup lifecycle
│       ├── navigation.js            # Mobile drawer, sticky navbar & scroll-spy
│       ├── interactions.js          # Spotlight card effect, copy email & back-to-top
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

## ⚡ Quick Start (Local Development)

### Prerequisites
- **Node.js** 18+ (tested with Node 24) and **npm**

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

## 🚀 Deployment (Vercel)

The repository is configured for zero-config **Vercel** Vite deployments (`vercel.json`):
- **Framework Preset**: Vite
- **Build Command**: `npm run build`
- **Output Directory**: `dist`

🔗 **Production URL**: [https://srujangandla.vercel.app](https://srujangandla.vercel.app)

---

## 📬 Contact & Profiles

- **Name**: Srujan Gandla
- **Institution**: Chaitanya Bharathi Institute of Technology (CBIT), Hyderabad
- **Degree**: B.E. in Artificial Intelligence & Data Science
- **GitHub**: [@srujangandla](https://github.com/srujangandla)
- **LinkedIn**: [linkedin.com/in/srujangandla2504](https://www.linkedin.com/in/srujangandla2504/)
- **Live Portfolio**: [srujangandla.vercel.app](https://srujangandla.vercel.app)
