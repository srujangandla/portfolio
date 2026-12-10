import { getReducedMotionQuery, isFinePointerDevice, randomRange } from './utilities.js';

/**
 * 2D Canvas Galaxy Starfield Engine:
 * - 4 depth layers with pre-rendered offscreen star dot & cosmic glow sprites
 * - Depth-of-field bokeh sprites, idle constellation lines, shooting stars, and scroll warp
 * - Hardware-concurrency scaling, DPR capped at 1.5, adaptive quality benchmark
 * - Pauses automatically on tab hide or when canvas leaves viewport
 */
export function initStarfield() {
  const canvas = document.getElementById('starfield');
  if (!canvas) return () => {};

  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return () => {};

  const CONFIG = {
    areaPerStar: 4500,
    maxStarsDesktop: 450,
    maxStarsMobile: 160,
    mobileBreakpoint: 768,

    layers: [
      {
        name: 'far_dust',
        ratio: 0.55,
        radiusMin: 0.35,
        radiusMax: 0.65,
        opacityMin: 0.22,
        opacityMax: 0.42,
        speedMin: 3.0,
        speedMax: 6.0,
        driftAngle: -1.15,
        parallaxScroll: 0.015,
        parallaxMouse: 6,
        hasGlow: false,
        canPush: false
      },
      {
        name: 'far',
        ratio: 0.25,
        radiusMin: 0.65,
        radiusMax: 1.0,
        opacityMin: 0.35,
        opacityMax: 0.6,
        speedMin: 6.0,
        speedMax: 12.0,
        driftAngle: -1.15,
        parallaxScroll: 0.035,
        parallaxMouse: 12,
        hasGlow: false,
        canPush: false
      },
      {
        name: 'mid',
        ratio: 0.15,
        radiusMin: 1.0,
        radiusMax: 1.5,
        opacityMin: 0.5,
        opacityMax: 0.82,
        speedMin: 12.0,
        speedMax: 24.0,
        driftAngle: -1.15,
        parallaxScroll: 0.065,
        parallaxMouse: 20,
        hasGlow: false,
        canPush: true
      },
      {
        name: 'near',
        ratio: 0.05,
        radiusMin: 1.5,
        radiusMax: 2.3,
        opacityMin: 0.72,
        opacityMax: 1.0,
        speedMin: 24.0,
        speedMax: 42.0,
        driftAngle: -1.15,
        parallaxScroll: 0.1,
        parallaxMouse: 28,
        hasGlow: true,
        canPush: true
      }
    ],

    twinkle: {
      periodMin: 2.0,
      periodMax: 7.0,
      amplitudeNormal: 0.25,
      amplitudeBright: 0.6,
      brightRatio: 0.08
    },

    bokeh: {
      enabled: true,
      countMin: 10,
      countMax: 14,
      radiusMin: 14,
      radiusMax: 40,
      opacityMin: 0.025,
      opacityMax: 0.06,
      speedMin: 35.0,
      speedMax: 55.0,
      parallaxMouse: 34
    },

    cursor: {
      pushRadius: 120,
      pushForce: 36,
      springBackSpeed: 2.2,
      parallaxEase: 0.06
    },

    scrollWarp: {
      enabled: true,
      maxStreak: 14,
      velocityScale: 0.022,
      smoothing: 0.18
    },

    constellations: {
      enabled: true,
      maxDistance: 110,
      maxLines: 40,
      idleThresholdMs: 320
    },

    shootingStars: {
      enabled: true,
      intervalMin: 6000,
      intervalMax: 14000,
      maxConcurrent: 2,
      lengthMin: 120,
      lengthMax: 200,
      durationMin: 650,
      durationMax: 900,
      speedMin: 650,
      speedMax: 950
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
  let bokehCircles = [];
  const activeShootingStars = [];
  let nextShootingStarTime =
    performance.now() +
    randomRange(CONFIG.shootingStars.intervalMin, CONFIG.shootingStars.intervalMax);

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
  let constellationAlpha = 0;

  // Reusable coordinate pool to avoid GC pressure during constellation checks
  const MAX_NEAR_STARS = 60;
  const nearStarPool = Array.from({ length: MAX_NEAR_STARS }, () => ({ screenX: 0, screenY: 0 }));
  let nearStarCount = 0;

  let warmupStart = 0;
  let benchmarkStart = 0;
  let benchmarkFrames = 0;
  let qualityBenchmarkDone = false;
  window.__measuredFps = 60;

  // Offscreen Layer 4 glow sprite (cool starlight + subtle electric-blue halo)
  const glowSpriteCanvas = document.createElement('canvas');
  glowSpriteCanvas.width = 64;
  glowSpriteCanvas.height = 64;
  const glowCtx = glowSpriteCanvas.getContext('2d');
  const glowGrad = glowCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
  glowGrad.addColorStop(0, 'rgba(248, 250, 252, 1)');
  glowGrad.addColorStop(0.25, 'rgba(147, 197, 253, 0.65)');
  glowGrad.addColorStop(0.55, 'rgba(129, 140, 248, 0.22)');
  glowGrad.addColorStop(1, 'rgba(59, 130, 246, 0)');
  glowCtx.fillStyle = glowGrad;
  glowCtx.fillRect(0, 0, 64, 64);

  // Offscreen bokeh sprite (subtle blue/violet cosmic depth-of-field)
  const bokehSpriteCanvas = document.createElement('canvas');
  bokehSpriteCanvas.width = 96;
  bokehSpriteCanvas.height = 96;
  const bokehCtx = bokehSpriteCanvas.getContext('2d');
  const bokehGrad = bokehCtx.createRadialGradient(48, 48, 0, 48, 48, 48);
  bokehGrad.addColorStop(0, 'rgba(191, 219, 254, 0.92)');
  bokehGrad.addColorStop(0.35, 'rgba(129, 140, 248, 0.45)');
  bokehGrad.addColorStop(0.7, 'rgba(96, 165, 250, 0.14)');
  bokehGrad.addColorStop(1, 'rgba(59, 130, 246, 0)');
  bokehCtx.fillStyle = bokehGrad;
  bokehCtx.fillRect(0, 0, 96, 96);

  // Offscreen circular star dot sprites
  const starDotSprites = [0.5, 0.8, 1.2, 1.8, 2.3].map((radius) => {
    const dotCanvas = document.createElement('canvas');
    const dotDim = Math.ceil((radius + 1) * 2);
    dotCanvas.width = dotDim;
    dotCanvas.height = dotDim;
    const dotCtx = dotCanvas.getContext('2d');
    dotCtx.fillStyle = radius >= 1.8 ? '#dbeafe' : '#f8fafc';
    dotCtx.beginPath();
    dotCtx.arc(dotDim / 2, dotDim / 2, radius, 0, Math.PI * 2);
    dotCtx.fill();
    return { radius, canvas: dotCanvas, dim: dotDim };
  });

  // Offscreen shooting star sprite
  const shootingStarSprite = document.createElement('canvas');
  shootingStarSprite.width = 200;
  shootingStarSprite.height = 8;
  const ssCtx = shootingStarSprite.getContext('2d');
  const ssGrad = ssCtx.createLinearGradient(0, 0, 200, 0);
  ssGrad.addColorStop(0, 'rgba(96, 165, 250, 0)');
  ssGrad.addColorStop(0.7, 'rgba(191, 219, 254, 0.5)');
  ssGrad.addColorStop(1, 'rgba(248, 250, 252, 0.95)');
  ssCtx.strokeStyle = ssGrad;
  ssCtx.lineWidth = 1.6;
  ssCtx.lineCap = 'round';
  ssCtx.beginPath();
  ssCtx.moveTo(2, 4);
  ssCtx.lineTo(196, 4);
  ssCtx.stroke();
  ssCtx.fillStyle = '#f8fafc';
  ssCtx.beginPath();
  ssCtx.arc(196, 4, 1.5, 0, Math.PI * 2);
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

    CONFIG.layers.forEach((layer, layerIdx) => {
      const layerCount = Math.max(1, Math.round(targetCount * layer.ratio));
      for (let i = 0; i < layerCount; i++) {
        const speed = randomRange(layer.speedMin, layer.speedMax);
        const isBright = Math.random() < CONFIG.twinkle.brightRatio;
        const radius = randomRange(layer.radiusMin, layer.radiusMax);

        let bestSprite = starDotSprites[0];
        let minDiff = Math.abs(radius - bestSprite.radius);
        for (let s = 1; s < starDotSprites.length; s++) {
          const diff = Math.abs(radius - starDotSprites[s].radius);
          if (diff < minDiff) {
            minDiff = diff;
            bestSprite = starDotSprites[s];
          }
        }

        const star = {
          x: Math.random() * width,
          y: Math.random() * height,
          radius,
          dotSprite: bestSprite,
          baseOpacity: randomRange(layer.opacityMin, layer.opacityMax),
          layerIndex: layerIdx,
          speedX: Math.cos(layer.driftAngle) * speed,
          speedY: Math.sin(layer.driftAngle) * speed,
          twinklePhase: Math.random() * Math.PI * 2,
          twinklePeriod: randomRange(CONFIG.twinkle.periodMin, CONFIG.twinkle.periodMax),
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
          twinklePeriod: randomRange(4.0, 8.0)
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
      angle: randomRange(0.4, 0.75),
      length: randomRange(CONFIG.shootingStars.lengthMin, CONFIG.shootingStars.lengthMax),
      duration: randomRange(CONFIG.shootingStars.durationMin, CONFIG.shootingStars.durationMax),
      speed: randomRange(CONFIG.shootingStars.speedMin, CONFIG.shootingStars.speedMax),
      startTime: now
    });

    nextShootingStarTime =
      now + randomRange(CONFIG.shootingStars.intervalMin, CONFIG.shootingStars.intervalMax);
  }

  function renderShootingStars(now) {
    if (!CONFIG.shootingStars.enabled) return;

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
      alpha = Math.max(0, Math.min(1, alpha));

      ctx.save();
      ctx.translate(headX, headY);
      ctx.rotate(star.angle);
      ctx.globalAlpha = alpha;
      ctx.scale(star.length / 200, 1);
      ctx.drawImage(shootingStarSprite, -196, -4);
      ctx.restore();
    }
  }

  function renderConstellationLines() {
    if (!CONFIG.constellations.enabled || nearStarCount < 2 || constellationAlpha < 0.02) return;

    ctx.save();
    ctx.lineWidth = 1;
    ctx.strokeStyle = `rgba(96, 165, 250, ${(0.1 * constellationAlpha).toFixed(3)})`;

    let linesDrawn = 0;
    const maxLines = CONFIG.constellations.maxLines;
    const maxDistSq = CONFIG.constellations.maxDistance * CONFIG.constellations.maxDistance;

    ctx.beginPath();
    for (let i = 0; i < nearStarCount && linesDrawn < maxLines; i++) {
      const s1 = nearStarPool[i];
      for (let j = i + 1; j < nearStarCount && linesDrawn < maxLines; j++) {
        const s2 = nearStarPool[j];
        const dx = s1.screenX - s2.screenX;
        const dy = s1.screenY - s2.screenY;

        if (dx * dx + dy * dy < maxDistSq) {
          ctx.moveTo(s1.screenX, s1.screenY);
          ctx.lineTo(s2.screenX, s2.screenY);
          linesDrawn++;
        }
      }
    }

    if (linesDrawn > 0) {
      ctx.stroke();
    }
    ctx.restore();
  }

  function renderStaticFrame() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < stars.length; i++) {
      const star = stars[i];
      const layer = CONFIG.layers[star.layerIndex];
      if (layer.hasGlow) {
        const glowSize = star.radius * 7;
        ctx.globalAlpha = star.baseOpacity * 0.7;
        ctx.drawImage(
          glowSpriteCanvas,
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
    }
    ctx.globalAlpha = 1.0;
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
        CONFIG.constellations.enabled = false;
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
    rawScrollVelocity *= 0.82;
    currentWarpStreak = Math.min(
      CONFIG.scrollWarp.maxStreak,
      smoothScrollVelocity * CONFIG.scrollWarp.velocityScale
    );

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const timeSeconds = currentTime / 1000;
    const isHeroVisible = scrollY < window.innerHeight * 0.85;
    const isCursorIdle =
      currentTime - lastMouseMoveTime > CONFIG.constellations.idleThresholdMs && isHeroVisible;

    constellationAlpha = isCursorIdle
      ? Math.min(1, constellationAlpha + dt * 2.5)
      : Math.max(0, constellationAlpha - dt * 3.5);

    nearStarCount = 0;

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

        let drawX = (star.x + mouseOffsetX) % width;
        if (drawX < 0) drawX += width;

        let drawY = (star.y - scrollOffsetY + mouseOffsetY) % height;
        if (drawY < 0) drawY += height;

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

        if (
          (layerIdx === 2 || layerIdx === 3) &&
          constellationAlpha > 0.02 &&
          nearStarCount < MAX_NEAR_STARS
        ) {
          nearStarPool[nearStarCount].screenX = drawX;
          nearStarPool[nearStarCount].screenY = drawY;
          nearStarCount++;
        }

        const twinkleCycle = (timeSeconds / star.twinklePeriod) * Math.PI * 2 + star.twinklePhase;
        const twinkleFactor = 1 + star.amplitude * Math.sin(twinkleCycle);
        const currentOpacity = Math.max(0.12, Math.min(1, star.baseOpacity * twinkleFactor));

        if (layer.hasGlow) {
          const glowSize = star.radius * 7;
          ctx.globalAlpha = currentOpacity * 0.72;
          ctx.drawImage(
            glowSpriteCanvas,
            drawX - glowSize / 2,
            drawY - glowSize / 2,
            glowSize,
            glowSize
          );
        }

        if (currentWarpStreak > 0.5) {
          ctx.lineWidth = star.radius * 2;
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
        }
      }
    }
    ctx.globalAlpha = 1.0;

    renderConstellationLines();

    if (CONFIG.bokeh.enabled && bokehCircles.length > 0) {
      const bokehMouseX = isFinePointer ? -currentMouseX * CONFIG.bokeh.parallaxMouse : 0;
      const bokehMouseY = isFinePointer ? -currentMouseY * CONFIG.bokeh.parallaxMouse : 0;
      const bokehScrollY = scrollY * 0.12;

      for (let b = 0; b < bokehCircles.length; b++) {
        const bokeh = bokehCircles[b];
        bokeh.x += bokeh.speedX * dt;
        bokeh.y += bokeh.speedY * dt;
        wrapParticle(bokeh, 50);

        let bx = (bokeh.x + bokehMouseX) % width;
        if (bx < 0) bx += width;
        let by = (bokeh.y - bokehScrollY + bokehMouseY) % height;
        if (by < 0) by += height;

        const bokehCycle = (timeSeconds / bokeh.twinklePeriod) * Math.PI * 2 + bokeh.twinklePhase;
        const opacity = Math.max(
          0.015,
          Math.min(0.065, bokeh.baseOpacity * (1 + 0.3 * Math.sin(bokehCycle)))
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
