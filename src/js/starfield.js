import { getReducedMotionQuery, isFinePointerDevice, randomRange } from './utilities.js';

/**
 * 2D Canvas Galaxy 2.0 Engine:
 * - Organic cluster & galactic-band star distribution (no uniform dot grid)
 * - 4 calm depth layers with spectral tints (#E2E8F0, #93C5FD, #C7D2FE) & pre-rendered glow/flare sprites
 * - Scientific star-map constellation network with glowing intersections & subtle traveling illumination
 * - Soft mouse parallax, gentle cursor repulsion, scroll depth attenuation, shooting stars, and adaptive quality
 * - Zero per-frame heap allocations, DPR <= 1.5, pauses on hidden tab or offscreen, respects reduced motion
 */
export function initStarfield() {
  const canvas = document.getElementById('starfield');
  if (!canvas) return () => {};

  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return () => {};

  const CONFIG = {
    areaPerStar: 4500,
    maxStarsDesktop: 450,
    maxStarsMobile: 115,
    mobileBreakpoint: 768,

    layers: [
      {
        name: 'far_dust',
        ratio: 0.52,
        radiusMin: 0.35,
        radiusMax: 0.65,
        opacityMin: 0.18,
        opacityMax: 0.42,
        speedMin: 1.6,
        speedMax: 3.4,
        driftAngle: -1.15,
        parallaxScroll: 0.012,
        parallaxMouse: 5,
        hasGlow: false,
        canPush: false
      },
      {
        name: 'far',
        ratio: 0.26,
        radiusMin: 0.65,
        radiusMax: 1.0,
        opacityMin: 0.32,
        opacityMax: 0.58,
        speedMin: 3.6,
        speedMax: 7.2,
        driftAngle: -1.15,
        parallaxScroll: 0.028,
        parallaxMouse: 10,
        hasGlow: false,
        canPush: false
      },
      {
        name: 'mid',
        ratio: 0.16,
        radiusMin: 1.0,
        radiusMax: 1.5,
        opacityMin: 0.48,
        opacityMax: 0.78,
        speedMin: 7.0,
        speedMax: 13.5,
        driftAngle: -1.15,
        parallaxScroll: 0.052,
        parallaxMouse: 16,
        hasGlow: false,
        canPush: true
      },
      {
        name: 'near',
        ratio: 0.06,
        radiusMin: 1.5,
        radiusMax: 2.35,
        opacityMin: 0.7,
        opacityMax: 0.96,
        speedMin: 12.0,
        speedMax: 20.0,
        driftAngle: -1.15,
        parallaxScroll: 0.085,
        parallaxMouse: 24,
        hasGlow: true,
        canPush: true
      }
    ],

    twinkle: {
      periodMin: 2.8,
      periodMax: 8.5,
      amplitudeNormal: 0.24,
      amplitudeBright: 0.56,
      brightRatio: 0.1
    },

    bokeh: {
      enabled: true,
      countMin: 8,
      countMax: 12,
      radiusMin: 16,
      radiusMax: 42,
      opacityMin: 0.018,
      opacityMax: 0.044,
      speedMin: 16.0,
      speedMax: 28.0,
      parallaxMouse: 30
    },

    cursor: {
      pushRadius: 115,
      pushForce: 18,
      springBackSpeed: 2.0,
      parallaxEase: 0.045
    },

    scrollWarp: {
      enabled: true,
      maxStreak: 8.5,
      velocityScale: 0.014,
      smoothing: 0.16
    },

    constellations: {
      enabled: true,
      minDistance: 64,
      maxDistance: 175,
      maxDegree: 2,
      maxLinesDesktop: 22,
      maxLinesMobile: 10,
      idleThresholdMs: 360,
      baseOpacity: 0.52,
      idleBoost: 0.36,
      pulseIntervalMin: 4200,
      pulseIntervalMax: 8200,
      pulseDuration: 2600
    },

    shootingStars: {
      enabled: true,
      intervalMin: 8000,
      intervalMax: 16000,
      maxConcurrent: 2,
      lengthMin: 120,
      lengthMax: 190,
      durationMin: 680,
      durationMax: 920,
      speedMin: 620,
      speedMax: 900
    },

    quality: {
      warmupGracePeriod: 1500,
      benchmarkDuration: 2500,
      fpsThreshold: 45,
      degradeStarReduction: 0.4
    }
  };

  window.__STARFIELD_CONFIG = CONFIG;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let stars = [];
  let starsByLayer = [[], [], [], []];
  let constellationEdges = [];
  let bokehCircles = [];
  const activeShootingStars = [];

  let nextShootingStarTime =
    performance.now() +
    randomRange(CONFIG.shootingStars.intervalMin, CONFIG.shootingStars.intervalMax);
  let nextPulseTime =
    performance.now() +
    randomRange(CONFIG.constellations.pulseIntervalMin, CONFIG.constellations.pulseIntervalMax);
  const activePulse = {
    edgeIndex: -1,
    startTime: 0,
    duration: CONFIG.constellations.pulseDuration
  };
  let nodeDrawStamp = 0;

  let animationFrameId = null;
  let lastTime = 0;
  let isRunning = false;
  let isCanvasInView = true;

  let scrollY = window.scrollY || document.documentElement.scrollTop;
  let lastScrollY = scrollY;
  let rawScrollVelocity = 0;
  let smoothScrollVelocity = 0;
  let currentWarpStreak = 0;

  const isFinePointer = isFinePointerDevice();
  let targetMouseX = 0;
  let targetMouseY = 0;
  let currentMouseX = 0;
  let currentMouseY = 0;
  let rawPixelMouseX = -9999;
  let rawPixelMouseY = -9999;
  let lastMouseMoveTime = 0;
  let constellationAlpha = CONFIG.constellations.baseOpacity;

  let warmupStart = 0;
  let benchmarkStart = 0;
  let benchmarkFrames = 0;
  let qualityBenchmarkDone = false;
  window.__measuredFps = 60;

  // Offscreen Layer 4 glow sprites (cool star-white + electric blue and soft violet variants)
  function createGlowSprite(primaryRgba, secondaryRgba) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const gctx = c.getContext('2d');
    const grad = gctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(226, 232, 240, 1)');
    grad.addColorStop(0.24, primaryRgba);
    grad.addColorStop(0.56, secondaryRgba);
    grad.addColorStop(1, 'rgba(29, 58, 104, 0)');
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, 64, 64);
    return c;
  }

  const glowSpriteBlue = createGlowSprite('rgba(96, 165, 250, 0.62)', 'rgba(29, 58, 104, 0.24)');
  const glowSpriteViolet = createGlowSprite('rgba(129, 140, 248, 0.56)', 'rgba(29, 58, 104, 0.2)');

  // Offscreen subtle 4-point celestial flare sprite for rare brightest foreground stars
  const flareSpriteCanvas = document.createElement('canvas');
  flareSpriteCanvas.width = 48;
  flareSpriteCanvas.height = 48;
  const fCtx = flareSpriteCanvas.getContext('2d');
  const hGrad = fCtx.createLinearGradient(0, 24, 48, 24);
  hGrad.addColorStop(0, 'rgba(96, 165, 250, 0)');
  hGrad.addColorStop(0.5, 'rgba(226, 232, 240, 0.72)');
  hGrad.addColorStop(1, 'rgba(96, 165, 250, 0)');
  fCtx.fillStyle = hGrad;
  fCtx.fillRect(4, 23.2, 40, 1.6);
  const vGrad = fCtx.createLinearGradient(24, 0, 24, 48);
  vGrad.addColorStop(0, 'rgba(96, 165, 250, 0)');
  vGrad.addColorStop(0.5, 'rgba(226, 232, 240, 0.72)');
  vGrad.addColorStop(1, 'rgba(96, 165, 250, 0)');
  fCtx.fillStyle = vGrad;
  fCtx.fillRect(23.2, 4, 1.6, 40);

  // Offscreen constellation node intersection halo
  const nodeGlowCanvas = document.createElement('canvas');
  nodeGlowCanvas.width = 24;
  nodeGlowCanvas.height = 24;
  const nCtx = nodeGlowCanvas.getContext('2d');
  const nGrad = nCtx.createRadialGradient(12, 12, 0, 12, 12, 12);
  nGrad.addColorStop(0, 'rgba(226, 232, 240, 0.95)');
  nGrad.addColorStop(0.32, 'rgba(96, 165, 250, 0.52)');
  nGrad.addColorStop(1, 'rgba(96, 165, 250, 0)');
  nCtx.fillStyle = nGrad;
  nCtx.fillRect(0, 0, 24, 24);

  // Offscreen bokeh sprite
  const bokehSpriteCanvas = document.createElement('canvas');
  bokehSpriteCanvas.width = 96;
  bokehSpriteCanvas.height = 96;
  const bokehCtx = bokehSpriteCanvas.getContext('2d');
  const bokehGrad = bokehCtx.createRadialGradient(48, 48, 0, 48, 48, 48);
  bokehGrad.addColorStop(0, 'rgba(191, 219, 254, 0.86)');
  bokehGrad.addColorStop(0.35, 'rgba(129, 140, 248, 0.42)');
  bokehGrad.addColorStop(0.7, 'rgba(29, 58, 104, 0.18)');
  bokehGrad.addColorStop(1, 'rgba(29, 58, 104, 0)');
  bokehCtx.fillStyle = bokehGrad;
  bokehCtx.fillRect(0, 0, 96, 96);

  // Spectral circular dot sprites (#E2E8F0 star white, #93C5FD blue-white, #C7D2FE violet-white)
  const SPECTRAL_TONES = ['#e2e8f0', '#bfdbfe', '#c7d2fe'];
  const DOT_RADII = [0.5, 0.8, 1.2, 1.8, 2.3];
  const starDotSprites = SPECTRAL_TONES.map((hex) =>
    DOT_RADII.map((radius) => {
      const dotCanvas = document.createElement('canvas');
      const dotDim = Math.ceil((radius + 1) * 2);
      dotCanvas.width = dotDim;
      dotCanvas.height = dotDim;
      const dotCtx = dotCanvas.getContext('2d');
      dotCtx.fillStyle = hex;
      dotCtx.beginPath();
      dotCtx.arc(dotDim / 2, dotDim / 2, radius, 0, Math.PI * 2);
      dotCtx.fill();
      return { radius, canvas: dotCanvas, dim: dotDim };
    })
  );

  // Offscreen shooting star sprite
  const shootingStarSprite = document.createElement('canvas');
  shootingStarSprite.width = 200;
  shootingStarSprite.height = 8;
  const ssCtx = shootingStarSprite.getContext('2d');
  const ssGrad = ssCtx.createLinearGradient(0, 0, 200, 0);
  ssGrad.addColorStop(0, 'rgba(29, 58, 104, 0)');
  ssGrad.addColorStop(0.55, 'rgba(96, 165, 250, 0.42)');
  ssGrad.addColorStop(0.85, 'rgba(226, 232, 240, 0.78)');
  ssGrad.addColorStop(1, 'rgba(248, 250, 252, 0.96)');
  ssCtx.strokeStyle = ssGrad;
  ssCtx.lineWidth = 1.5;
  ssCtx.lineCap = 'round';
  ssCtx.beginPath();
  ssCtx.moveTo(2, 4);
  ssCtx.lineTo(196, 4);
  ssCtx.stroke();
  ssCtx.fillStyle = '#e2e8f0';
  ssCtx.beginPath();
  ssCtx.arc(196, 4, 1.4, 0, Math.PI * 2);
  ssCtx.fill();

  const cleanups = [];

  const onScroll = () => {
    const curY = window.scrollY || document.documentElement.scrollTop;
    rawScrollVelocity += Math.abs(curY - lastScrollY);
    lastScrollY = curY;
    scrollY = curY;
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  cleanups.push(() => window.removeEventListener('scroll', onScroll));

  if (isFinePointer) {
    const onMouseMove = (event) => {
      rawPixelMouseX = event.clientX;
      rawPixelMouseY = event.clientY;
      lastMouseMoveTime = performance.now();
      targetMouseX = (event.clientX / (width || window.innerWidth) - 0.5) * 2;
      targetMouseY = (event.clientY / (height || window.innerHeight) - 0.5) * 2;
    };
    const onMouseLeave = () => {
      targetMouseX = 0;
      targetMouseY = 0;
      rawPixelMouseX = -9999;
      rawPixelMouseY = -9999;
    };
    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('mouseleave', onMouseLeave);
    cleanups.push(() => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseleave', onMouseLeave);
    });
  }

  function wrapCoord(val, max) {
    const mod = val % max;
    return mod < 0 ? mod + max : mod;
  }

  // Organic galactic distribution: sky background + diagonal dust band + soft open clusters
  function sampleStarPosition(clusters) {
    const roll = Math.random();
    if (roll < 0.32) {
      // Diagonal galactic lane aligned roughly -20deg from bottom-left to upper-right
      const t = Math.random();
      const perp = (Math.random() + Math.random() - 1) * (height * 0.24);
      const bandX = t * width;
      const bandY = (0.78 - t * 0.52) * height + perp;
      return { x: wrapCoord(bandX, width), y: wrapCoord(bandY, height) };
    }
    if (roll < 0.5 && clusters.length > 0) {
      const cluster = clusters[Math.floor(Math.random() * clusters.length)];
      const spreadX = (Math.random() + Math.random() - 1) * cluster.radius;
      const spreadY = (Math.random() + Math.random() - 1) * cluster.radius;
      return {
        x: wrapCoord(cluster.x + spreadX, width),
        y: wrapCoord(cluster.y + spreadY, height)
      };
    }
    return { x: Math.random() * width, y: Math.random() * height };
  }

  function buildConstellationGraph(isMobile) {
    constellationEdges = [];
    const maxLines = isMobile
      ? CONFIG.constellations.maxLinesMobile
      : CONFIG.constellations.maxLinesDesktop;
    const minDistSq = CONFIG.constellations.minDistance * CONFIG.constellations.minDistance;
    const maxDistSq = CONFIG.constellations.maxDistance * CONFIG.constellations.maxDistance;

    // Curate well-spaced stars from Layer 3 (mid) & Layer 4 (near) as geometric map vertices
    const pool = [...starsByLayer[3], ...starsByLayer[2]];
    const vertices = [];
    const maxVertices = isMobile ? 12 : 24;

    for (let i = 0; i < pool.length && vertices.length < maxVertices; i++) {
      const candidate = pool[i];
      let tooClose = false;
      for (let v = 0; v < vertices.length; v++) {
        const dx = candidate.x - vertices[v].x;
        const dy = candidate.y - vertices[v].y;
        if (dx * dx + dy * dy < minDistSq) {
          tooClose = true;
          break;
        }
      }
      if (!tooClose) {
        vertices.push(candidate);
      }
    }

    const degrees = new Array(vertices.length).fill(0);

    for (let i = 0; i < vertices.length && constellationEdges.length < maxLines; i++) {
      if (degrees[i] >= CONFIG.constellations.maxDegree) continue;

      let bestJ = -1;
      let bestDistSq = maxDistSq;

      for (let j = i + 1; j < vertices.length; j++) {
        if (degrees[j] >= CONFIG.constellations.maxDegree) continue;
        const dx = vertices[i].x - vertices[j].x;
        const dy = vertices[i].y - vertices[j].y;
        const distSq = dx * dx + dy * dy;
        if (distSq > minDistSq && distSq < bestDistSq) {
          bestDistSq = distSq;
          bestJ = j;
        }
      }

      if (bestJ !== -1) {
        degrees[i]++;
        degrees[bestJ]++;
        // Keep connected endpoints on gentle matched drift so constellation geometry stays cohesive
        const sharedSpeedX = (vertices[i].speedX + vertices[bestJ].speedX) * 0.45;
        const sharedSpeedY = (vertices[i].speedY + vertices[bestJ].speedY) * 0.45;
        vertices[i].speedX = sharedSpeedX;
        vertices[i].speedY = sharedSpeedY;
        vertices[bestJ].speedX = sharedSpeedX;
        vertices[bestJ].speedY = sharedSpeedY;
        vertices[i].isConstellationNode = true;
        vertices[bestJ].isConstellationNode = true;

        constellationEdges.push({
          a: vertices[i],
          b: vertices[bestJ],
          screenAx: vertices[i].x,
          screenAy: vertices[i].y,
          screenBx: vertices[bestJ].x,
          screenBy: vertices[bestJ].y
        });
      }
    }

    activePulse.edgeIndex = -1;
  }

  function createUniverse() {
    stars = [];
    starsByLayer = [[], [], [], []];
    bokehCircles = [];

    const isMobile = width < CONFIG.mobileBreakpoint;
    const area = width * height;
    const concurrency = navigator.hardwareConcurrency || 4;
    let concurrencyScale = 1.0;
    if (concurrency <= 2) {
      concurrencyScale = 0.55;
    } else if (concurrency <= 4) {
      concurrencyScale = 0.8;
    }

    const maxStars = Math.round(
      (isMobile ? CONFIG.maxStarsMobile : CONFIG.maxStarsDesktop) * concurrencyScale
    );
    const targetCount = Math.min(
      Math.floor(area / (CONFIG.areaPerStar / concurrencyScale)),
      maxStars
    );

    const clusters = [
      { x: width * 0.18, y: height * 0.24, radius: Math.min(width, height) * 0.22 },
      { x: width * 0.78, y: height * 0.22, radius: Math.min(width, height) * 0.25 },
      { x: width * 0.68, y: height * 0.72, radius: Math.min(width, height) * 0.22 },
      { x: width * 0.28, y: height * 0.76, radius: Math.min(width, height) * 0.2 }
    ];

    CONFIG.layers.forEach((layer, layerIdx) => {
      const layerCount = Math.max(1, Math.round(targetCount * layer.ratio));
      for (let i = 0; i < layerCount; i++) {
        const speed = randomRange(layer.speedMin, layer.speedMax);
        const isBright = Math.random() < CONFIG.twinkle.brightRatio;
        const radius = randomRange(layer.radiusMin, layer.radiusMax);

        // Realistic stellar tint distribution: mostly #E2E8F0 star white, subtle blue/violet mix
        const toneRoll = Math.random();
        const toneIdx = toneRoll < 0.68 ? 0 : toneRoll < 0.9 ? 1 : 2;
        const tonePalette = starDotSprites[toneIdx];

        let bestSprite = tonePalette[0];
        let minDiff = Math.abs(radius - bestSprite.radius);
        for (let s = 1; s < tonePalette.length; s++) {
          const diff = Math.abs(radius - tonePalette[s].radius);
          if (diff < minDiff) {
            minDiff = diff;
            bestSprite = tonePalette[s];
          }
        }

        const pos = sampleStarPosition(clusters);
        const isFlare = layerIdx === 3 && radius > 2.05 && Math.random() < 0.28;

        const star = {
          x: pos.x,
          y: pos.y,
          screenX: pos.x,
          screenY: pos.y,
          radius,
          dotSprite: bestSprite,
          glowSprite: toneIdx === 2 ? glowSpriteViolet : glowSpriteBlue,
          isFlare,
          isConstellationNode: false,
          baseOpacity: randomRange(layer.opacityMin, layer.opacityMax),
          layerIndex: layerIdx,
          speedX: Math.cos(layer.driftAngle) * speed,
          speedY: Math.sin(layer.driftAngle) * speed,
          twinklePhase: Math.random() * Math.PI * 2,
          twinklePeriod: randomRange(CONFIG.twinkle.periodMin, CONFIG.twinkle.periodMax),
          twinkleHarmonic: randomRange(0.4, 0.85),
          amplitude: isBright ? CONFIG.twinkle.amplitudeBright : CONFIG.twinkle.amplitudeNormal,
          dispX: 0,
          dispY: 0,
          targetDispX: 0,
          targetDispY: 0
        };

        stars.push(star);
        starsByLayer[layerIdx].push(star);
      }
    });

    buildConstellationGraph(isMobile);

    if (CONFIG.bokeh.enabled && !isMobile) {
      const bokehCount = Math.floor(randomRange(CONFIG.bokeh.countMin, CONFIG.bokeh.countMax + 1));
      for (let b = 0; b < bokehCount; b++) {
        const speed = randomRange(CONFIG.bokeh.speedMin, CONFIG.bokeh.speedMax);
        bokehCircles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          radius: randomRange(CONFIG.bokeh.radiusMin, CONFIG.bokeh.radiusMax),
          baseOpacity: randomRange(CONFIG.bokeh.opacityMin, CONFIG.bokeh.opacityMax),
          speedX: Math.cos(-1.15) * speed,
          speedY: Math.sin(-1.15) * speed,
          twinklePhase: Math.random() * Math.PI * 2,
          twinklePeriod: randomRange(5.0, 9.5)
        });
      }
    }
  }

  const motionQuery = getReducedMotionQuery();

  function resizeCanvas() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    createUniverse();
    if (motionQuery.matches) {
      renderStaticFrame();
    }
  }

  let resizeTimeout = null;
  const onResize = () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(resizeCanvas, 150);
  };
  window.addEventListener('resize', onResize, { passive: true });
  cleanups.push(() => {
    clearTimeout(resizeTimeout);
    window.removeEventListener('resize', onResize);
  });

  function spawnShootingStar(now) {
    if (activeShootingStars.length >= CONFIG.shootingStars.maxConcurrent) return;

    activeShootingStars.push({
      startX: randomRange(-40, width * 0.85),
      startY: randomRange(-40, height * 0.45),
      angle: randomRange(0.4, 0.72),
      length: randomRange(CONFIG.shootingStars.lengthMin, CONFIG.shootingStars.lengthMax),
      duration: randomRange(CONFIG.shootingStars.durationMin, CONFIG.shootingStars.durationMax),
      speed: randomRange(CONFIG.shootingStars.speedMin, CONFIG.shootingStars.speedMax),
      startTime: now
    });

    nextShootingStarTime =
      now + randomRange(CONFIG.shootingStars.intervalMin, CONFIG.shootingStars.intervalMax);
  }

  function renderShootingStars(now) {
    if (!CONFIG.shootingStars.enabled || width < CONFIG.mobileBreakpoint) return;

    if (
      now >= nextShootingStarTime &&
      activeShootingStars.length < CONFIG.shootingStars.maxConcurrent
    ) {
      spawnShootingStar(now);
    }

    for (let i = activeShootingStars.length - 1; i >= 0; i--) {
      const star = activeShootingStars[i];
      const elapsed = now - star.startTime;
      const progress = elapsed / star.duration;

      if (progress >= 1) {
        activeShootingStars.splice(i, 1);
        continue;
      }

      const dist = (elapsed / 1000) * star.speed;
      const headX = star.startX + Math.cos(star.angle) * dist;
      const headY = star.startY + Math.sin(star.angle) * dist;

      let alpha = 1;
      if (progress < 0.2) {
        alpha = progress / 0.2;
      } else if (progress > 0.6) {
        alpha = (1 - progress) / 0.4;
      }
      alpha = Math.max(0, Math.min(1, alpha)) * 0.82;

      ctx.save();
      ctx.translate(headX, headY);
      ctx.rotate(star.angle);
      ctx.globalAlpha = alpha;
      ctx.scale(star.length / 200, 1);
      ctx.drawImage(shootingStarSprite, -196, -4);
      ctx.restore();
    }
  }

  function renderConstellationNetwork(now, baseAlpha, isAnimated) {
    if (!CONFIG.constellations.enabled || constellationEdges.length === 0 || baseAlpha < 0.04) {
      return;
    }

    const maxEdgeSpan = CONFIG.constellations.maxDistance + 48;
    const maxEdgeSpanSq = maxEdgeSpan * maxEdgeSpan;

    // Trigger occasional subtle electric-blue pulse along one active constellation edge
    if (isAnimated && activePulse.edgeIndex === -1 && now >= nextPulseTime) {
      activePulse.edgeIndex = Math.floor(Math.random() * constellationEdges.length);
      activePulse.startTime = now;
      nextPulseTime =
        now +
        randomRange(CONFIG.constellations.pulseIntervalMin, CONFIG.constellations.pulseIntervalMax);
    }

    let pulseEdgeIdx = -1;
    let pulseProgress = 0;
    let pulseStrength = 0;
    if (isAnimated && activePulse.edgeIndex !== -1) {
      const elapsed = now - activePulse.startTime;
      if (elapsed >= activePulse.duration) {
        activePulse.edgeIndex = -1;
      } else {
        pulseEdgeIdx = activePulse.edgeIndex;
        pulseProgress = elapsed / activePulse.duration;
        pulseStrength = Math.sin(pulseProgress * Math.PI);
      }
    }

    ctx.save();
    ctx.lineWidth = 0.9;
    ctx.strokeStyle = `rgba(147, 197, 253, ${(0.115 * baseAlpha).toFixed(3)})`;
    ctx.beginPath();

    for (let i = 0; i < constellationEdges.length; i++) {
      const edge = constellationEdges[i];
      const ax = edge.a.screenX;
      const ay = edge.a.screenY;
      const bx = edge.b.screenX;
      const by = edge.b.screenY;
      const dx = ax - bx;
      const dy = ay - by;

      // Skip edges momentarily separated across screen wrap boundary
      if (dx * dx + dy * dy > maxEdgeSpanSq) continue;

      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
    }
    ctx.stroke();

    // Subtle highlighted signal trace on the selected constellation edge
    if (pulseEdgeIdx !== -1 && pulseStrength > 0.02) {
      const edge = constellationEdges[pulseEdgeIdx];
      const ax = edge.a.screenX;
      const ay = edge.a.screenY;
      const bx = edge.b.screenX;
      const by = edge.b.screenY;
      const dx = bx - ax;
      const dy = by - ay;

      if (dx * dx + dy * dy <= maxEdgeSpanSq) {
        ctx.lineWidth = 1.25;
        ctx.strokeStyle = `rgba(96, 165, 250, ${(0.24 * baseAlpha * pulseStrength).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();

        // Moving subtle optical node traveling along the illuminated segment
        const px = ax + dx * pulseProgress;
        const py = ay + dy * pulseProgress;
        ctx.globalAlpha = 0.6 * baseAlpha * pulseStrength;
        ctx.drawImage(nodeGlowCanvas, px - 7, py - 7, 14, 14);
      }
    }

    // Gentle glowing intersections at constellation anchor stars (zero per-frame Set allocation)
    nodeDrawStamp++;
    for (let i = 0; i < constellationEdges.length; i++) {
      const edge = constellationEdges[i];
      const dx = edge.a.screenX - edge.b.screenX;
      const dy = edge.a.screenY - edge.b.screenY;
      if (dx * dx + dy * dy > maxEdgeSpanSq) continue;

      const isPulsingEdge = i === pulseEdgeIdx;
      const nodeOpacity = (isPulsingEdge ? 0.55 + 0.35 * pulseStrength : 0.42) * baseAlpha;

      if (edge.a._nodeStamp !== nodeDrawStamp || isPulsingEdge) {
        edge.a._nodeStamp = nodeDrawStamp;
        ctx.globalAlpha = nodeOpacity;
        ctx.drawImage(nodeGlowCanvas, edge.a.screenX - 6, edge.a.screenY - 6, 12, 12);
      }
      if (edge.b._nodeStamp !== nodeDrawStamp || isPulsingEdge) {
        edge.b._nodeStamp = nodeDrawStamp;
        ctx.globalAlpha = nodeOpacity;
        ctx.drawImage(nodeGlowCanvas, edge.b.screenX - 6, edge.b.screenY - 6, 12, 12);
      }
    }

    ctx.restore();
  }

  function renderStaticFrame() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < stars.length; i++) {
      const star = stars[i];
      star.screenX = star.x;
      star.screenY = star.y;
      const layer = CONFIG.layers[star.layerIndex];
      if (layer.hasGlow) {
        const glowSize = star.radius * 7.5;
        ctx.globalAlpha = star.baseOpacity * 0.72;
        ctx.drawImage(
          star.glowSprite,
          star.x - glowSize / 2,
          star.y - glowSize / 2,
          glowSize,
          glowSize
        );
      }
      ctx.globalAlpha = star.baseOpacity;
      const sprite = star.dotSprite;
      const halfDim = sprite.dim / 2;
      ctx.drawImage(sprite.canvas, star.x - halfDim, star.y - halfDim);

      if (star.isFlare) {
        ctx.globalAlpha = star.baseOpacity * 0.36;
        ctx.drawImage(flareSpriteCanvas, star.x - 14, star.y - 14, 28, 28);
      }
    }
    ctx.globalAlpha = 1.0;

    renderConstellationNetwork(0, CONFIG.constellations.baseOpacity * 0.85, false);
  }

  function evaluateQuality(currentTime) {
    if (qualityBenchmarkDone) return;

    if (!warmupStart) {
      warmupStart = currentTime;
      return;
    }
    if (currentTime - warmupStart < CONFIG.quality.warmupGracePeriod) {
      return;
    }

    if (!benchmarkStart) {
      benchmarkStart = currentTime;
      benchmarkFrames = 0;
      return;
    }
    benchmarkFrames++;
    const elapsed = currentTime - benchmarkStart;
    if (elapsed >= CONFIG.quality.benchmarkDuration) {
      const fps = (benchmarkFrames * 1000) / elapsed;
      window.__measuredFps = Math.round(fps);
      qualityBenchmarkDone = true;

      if (fps < CONFIG.quality.fpsThreshold) {
        console.warn(
          `[Starfield] Average FPS ${fps.toFixed(1)} < ${CONFIG.quality.fpsThreshold}. Adapting quality.`
        );
        const removeCount = Math.floor(stars.length * CONFIG.quality.degradeStarReduction);
        stars.splice(0, removeCount);
        starsByLayer = [[], [], [], []];
        for (let i = 0; i < stars.length; i++) {
          starsByLayer[stars[i].layerIndex].push(stars[i]);
        }
        CONFIG.bokeh.enabled = false;
        buildConstellationGraph(true);
      }
    }
  }

  function wrapParticle(particle, margin) {
    if (particle.y < -margin) {
      particle.y = height + margin;
      particle.x = Math.random() * width;
    } else if (particle.x > width + margin) {
      particle.x = -margin;
      particle.y = Math.random() * height;
    } else if (particle.y > height + margin) {
      particle.y = -margin;
      particle.x = Math.random() * width;
    } else if (particle.x < -margin) {
      particle.x = width + margin;
      particle.y = Math.random() * height;
    }
  }

  function loop(currentTime) {
    if (!isRunning) return;

    if (!lastTime) lastTime = currentTime;
    const dt = Math.min((currentTime - lastTime) / 1000, 0.1);
    lastTime = currentTime;

    evaluateQuality(currentTime);

    if (isFinePointer) {
      currentMouseX += (targetMouseX - currentMouseX) * CONFIG.cursor.parallaxEase;
      currentMouseY += (targetMouseY - currentMouseY) * CONFIG.cursor.parallaxEase;
    }

    smoothScrollVelocity +=
      (rawScrollVelocity - smoothScrollVelocity) * CONFIG.scrollWarp.smoothing;
    rawScrollVelocity *= 0.72;
    currentWarpStreak = Math.min(
      CONFIG.scrollWarp.maxStreak,
      smoothScrollVelocity * CONFIG.scrollWarp.velocityScale
    );

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const timeSeconds = currentTime / 1000;
    const heroDepthRatio = Math.min(1, scrollY / Math.max(window.innerHeight * 0.9, 500));
    const isCursorIdle =
      isFinePointer &&
      currentTime - lastMouseMoveTime > CONFIG.constellations.idleThresholdMs &&
      heroDepthRatio < 0.7;

    // Smooth atmospheric attenuation below hero: keeps star map prominent in hero, restrained lower down
    const targetConstellationAlpha =
      (CONFIG.constellations.baseOpacity + (isCursorIdle ? CONFIG.constellations.idleBoost : 0)) *
      (1 - heroDepthRatio * 0.48);
    constellationAlpha += (targetConstellationAlpha - constellationAlpha) * Math.min(1, dt * 3.0);

    for (let layerIdx = 0; layerIdx < CONFIG.layers.length; layerIdx++) {
      const layer = CONFIG.layers[layerIdx];
      const layerStars = starsByLayer[layerIdx];
      if (!layerStars || layerStars.length === 0) continue;

      const mouseOffsetX = isFinePointer ? -currentMouseX * layer.parallaxMouse : 0;
      const mouseOffsetY = isFinePointer ? -currentMouseY * layer.parallaxMouse : 0;
      const scrollOffsetY = scrollY * layer.parallaxScroll;

      for (let i = 0; i < layerStars.length; i++) {
        const star = layerStars[i];

        star.x += star.speedX * dt;
        star.y += star.speedY * dt;
        wrapParticle(star, 15);

        let drawX = wrapCoord(star.x + mouseOffsetX, width);
        let drawY = wrapCoord(star.y - scrollOffsetY + mouseOffsetY, height);

        if (layer.canPush && isFinePointer && rawPixelMouseX > -500) {
          const dx = drawX - rawPixelMouseX;
          const dy = drawY - rawPixelMouseY;
          const dist = Math.hypot(dx, dy);

          if (dist < CONFIG.cursor.pushRadius && dist > 1) {
            const force = (1 - dist / CONFIG.cursor.pushRadius) * CONFIG.cursor.pushForce;
            star.targetDispX = (dx / dist) * force;
            star.targetDispY = (dy / dist) * force;
          } else {
            star.targetDispX = 0;
            star.targetDispY = 0;
          }

          star.dispX +=
            (star.targetDispX - star.dispX) * Math.min(1, dt * CONFIG.cursor.springBackSpeed);
          star.dispY +=
            (star.targetDispY - star.dispY) * Math.min(1, dt * CONFIG.cursor.springBackSpeed);

          drawX += star.dispX;
          drawY += star.dispY;
        }

        star.screenX = drawX;
        star.screenY = drawY;

        const cycle = (timeSeconds / star.twinklePeriod) * Math.PI * 2 + star.twinklePhase;
        const primaryWave = Math.sin(cycle);
        const secondaryWave = Math.sin(cycle * star.twinkleHarmonic + star.twinklePhase * 0.5);
        const twinkleFactor = 1 + star.amplitude * (primaryWave * 0.75 + secondaryWave * 0.25);
        const currentOpacity = Math.max(0.1, Math.min(1, star.baseOpacity * twinkleFactor));

        if (layer.hasGlow) {
          const glowSize = star.radius * 7.5;
          ctx.globalAlpha = currentOpacity * 0.72;
          ctx.drawImage(
            star.glowSprite,
            drawX - glowSize / 2,
            drawY - glowSize / 2,
            glowSize,
            glowSize
          );
        }

        if (currentWarpStreak > 0.6) {
          ctx.lineWidth = star.radius * 1.8;
          ctx.strokeStyle = `rgba(226, 232, 240, ${currentOpacity.toFixed(3)})`;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(drawX, drawY - currentWarpStreak * 0.5);
          ctx.lineTo(drawX, drawY + currentWarpStreak * 0.5);
          ctx.stroke();
        } else {
          ctx.globalAlpha = currentOpacity;
          const sprite = star.dotSprite;
          const halfDim = sprite.dim / 2;
          ctx.drawImage(sprite.canvas, drawX - halfDim, drawY - halfDim);

          if (star.isFlare) {
            ctx.globalAlpha = currentOpacity * 0.34;
            ctx.drawImage(flareSpriteCanvas, drawX - 13, drawY - 13, 26, 26);
          }
        }
      }
    }
    ctx.globalAlpha = 1.0;

    renderConstellationNetwork(currentTime, constellationAlpha, true);

    if (CONFIG.bokeh.enabled && bokehCircles.length > 0) {
      const bokehMouseX = isFinePointer ? -currentMouseX * CONFIG.bokeh.parallaxMouse : 0;
      const bokehMouseY = isFinePointer ? -currentMouseY * CONFIG.bokeh.parallaxMouse : 0;
      const bokehScrollY = scrollY * 0.1;

      for (let b = 0; b < bokehCircles.length; b++) {
        const bokeh = bokehCircles[b];
        bokeh.x += bokeh.speedX * dt;
        bokeh.y += bokeh.speedY * dt;
        wrapParticle(bokeh, 50);

        const bx = wrapCoord(bokeh.x + bokehMouseX, width);
        const by = wrapCoord(bokeh.y - bokehScrollY + bokehMouseY, height);

        const bokehCycle = (timeSeconds / bokeh.twinklePeriod) * Math.PI * 2 + bokeh.twinklePhase;
        const opacity = Math.max(
          0.012,
          Math.min(0.048, bokeh.baseOpacity * (1 + 0.28 * Math.sin(bokehCycle)))
        );

        ctx.globalAlpha = opacity;
        ctx.drawImage(
          bokehSpriteCanvas,
          bx - bokeh.radius,
          by - bokeh.radius,
          bokeh.radius * 2,
          bokeh.radius * 2
        );
      }
      ctx.globalAlpha = 1.0;
    }

    renderShootingStars(currentTime);
    animationFrameId = requestAnimationFrame(loop);
  }

  function startLoop() {
    if (motionQuery.matches) {
      renderStaticFrame();
      return;
    }

    if (!isRunning) {
      isRunning = true;
      lastTime = performance.now();
      animationFrameId = requestAnimationFrame(loop);
    }
  }

  function stopLoop() {
    isRunning = false;
    if (animationFrameId) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    }
  }

  const onVisibilityChange = () => {
    if (document.hidden) {
      stopLoop();
    } else if (!motionQuery.matches && isCanvasInView) {
      startLoop();
    }
  };
  document.addEventListener('visibilitychange', onVisibilityChange);
  cleanups.push(() => document.removeEventListener('visibilitychange', onVisibilityChange));

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        isCanvasInView = entries[0].isIntersecting;
        if (!isCanvasInView) {
          stopLoop();
        } else if (!document.hidden && !motionQuery.matches) {
          startLoop();
        }
      },
      { threshold: 0.01 }
    );
    observer.observe(canvas);
    cleanups.push(() => observer.disconnect());
  }

  const onMotionChange = (event) => {
    if (event.matches) {
      stopLoop();
      renderStaticFrame();
    } else if (!document.hidden && isCanvasInView) {
      startLoop();
    }
  };
  motionQuery.addEventListener('change', onMotionChange);
  cleanups.push(() => motionQuery.removeEventListener('change', onMotionChange));

  resizeCanvas();
  startLoop();

  return () => {
    stopLoop();
    cleanups.forEach((fn) => fn());
  };
}
