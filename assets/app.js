(function () {
  "use strict";

  document.documentElement.classList.add("js-ready");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ========================================================================
     1. 60/120-FPS GPU COMPOSITOR-ONLY AMBIENT & ADAPTIVE CHROME ENGINE
     Zero per-scroll getBoundingClientRect() layout thrashing or gradient repaints
     ======================================================================== */
  const navMode = document.body.getAttribute("data-nav-mode") || "light";
  const heroEl = document.querySelector("[data-hero]");
  const warmLayer = document.querySelector("[data-ambient-warm]");
  const duskLayer = document.querySelector("[data-ambient-dusk]");
  const darkSections = Array.from(document.querySelectorAll("[data-dark-section]"));
  const ambientEls = Array.from(document.querySelectorAll("[data-ambient]"));
  const mobileDock = document.querySelector("[data-mobile-dock]");
  const closingCtaEl = document.querySelector(".closing-cta");
  const footerEl = document.querySelector(".site-footer");
  const quoteFormEl = document.getElementById("quoteForm");

  const AMBIENT_MOODS = {
    plaster: { warm: 0, dusk: 0, dark: 0 },
    "gallery-light": { warm: 0.16, dusk: 0, dark: 0 },
    "walnut-mist": { warm: 1, dusk: 0, dark: 0 },
    "kiln-dusk": { warm: 0, dusk: 1, dark: 1 },
    twilight: { warm: 0, dusk: 0.94, dark: 1 },
  };

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(t) {
    const c = Math.max(0, Math.min(1, t));
    return c * c * (3 - 2 * c);
  }

  let cachedVh = window.innerHeight || 900;
  let cachedHeroH = 720;
  let cachedStops = [];
  let cachedDarkRanges = [];
  let cachedClosingTop = Infinity;
  let cachedFooterTop = Infinity;
  let cachedFormTop = Infinity;
  let cachedFormBottom = -Infinity;

  function cacheGeometry() {
    const sy = window.scrollY || 0;
    cachedVh = window.innerHeight || 900;
    cachedHeroH = heroEl ? heroEl.offsetHeight : 720;

    cachedStops = [];
    const isMobileView = window.innerWidth < 768;
    for (let i = 0; i < ambientEls.length; i++) {
      const el = ambientEls[i];
      const rect = el.getBoundingClientRect();
      if (rect.height <= 0) continue;
      const top = rect.top + sy;
      const moodKey = (isMobileView && el.getAttribute("data-ambient-mobile")) || el.getAttribute("data-ambient") || "plaster";
      const mood = AMBIENT_MOODS[moodKey] || AMBIENT_MOODS.plaster;
      const stopY = el === heroEl
        ? top + Math.min(rect.height * 0.48, cachedVh * 0.48)
        : top + Math.min(rect.height * 0.24, cachedVh * 0.30);
      cachedStops.push({ y: stopY, mood });
    }

    cachedDarkRanges = [];
    for (let i = 0; i < darkSections.length; i++) {
      const rect = darkSections[i].getBoundingClientRect();
      if (rect.height <= 0) continue;
      cachedDarkRanges.push({ top: rect.top + sy, bottom: rect.bottom + sy });
    }

    if (closingCtaEl) {
      const r = closingCtaEl.getBoundingClientRect();
      cachedClosingTop = r.height > 0 ? r.top + sy : Infinity;
    }
    if (footerEl) {
      const r = footerEl.getBoundingClientRect();
      cachedFooterTop = r.height > 0 ? r.top + sy : Infinity;
    }
    if (quoteFormEl) {
      const r = quoteFormEl.getBoundingClientRect();
      if (r.height > 0) {
        cachedFormTop = r.top + sy;
        cachedFormBottom = r.bottom + sy;
      } else {
        cachedFormTop = Infinity;
        cachedFormBottom = -Infinity;
      }
    }
  }

  let ambientTicking = false;
  let lastWarmOp = -1;
  let lastDuskOp = -1;
  let lastDarkCanvas = null;
  let lastScrolled = null;
  let lastDockVisible = null;

  function syncEnvironment() {
    ambientTicking = false;
    const vh = cachedVh;
    const sy = window.scrollY || 0;

    const isMobileView = window.innerWidth < 768;
    let isScrolledHero = true;
    if (navMode === "hero") {
      if (isMobileView) {
        isScrolledHero = true;
      } else {
        const heroThreshold = Math.max(120, cachedHeroH - 140);
        isScrolledHero = sy > heroThreshold;
      }
      if (lastScrolled !== isScrolledHero) {
        lastScrolled = isScrolledHero;
        document.body.classList.toggle("is-scrolled", isScrolledHero);
      }
    }

    if (isMobileView) {
      let overDark = false;
      let darkChrome = false;
      if (cachedDarkRanges.length) {
        const navCrossY = sy + 96;
        const navBottomY = sy + 40;
        const statusCrossY = sy + 56;
        const statusBottomY = sy + 24;
        for (let i = 0; i < cachedDarkRanges.length; i++) {
          const r = cachedDarkRanges[i];
          if (r.top <= navCrossY && r.bottom >= navBottomY) overDark = true;
          if (r.top <= statusCrossY && r.bottom >= statusBottomY) darkChrome = true;
        }
      }
      if (lastDarkCanvas !== darkChrome) {
        lastDarkCanvas = darkChrome;
        document.documentElement.classList.toggle("is-dark-canvas", darkChrome);
      }
      document.body.classList.toggle("is-on-dark", overDark);
      return;
    }

    let warmOp = 0;
    let duskOp = 0;
    let ambientDarkMix = 0;

    if (cachedStops.length) {
      const probeY = sy + vh * 0.44;
      let a = cachedStops[0].mood;
      let b = cachedStops[0].mood;
      let t = 0;
      if (probeY <= cachedStops[0].y) {
        a = b = cachedStops[0].mood;
      } else if (probeY >= cachedStops[cachedStops.length - 1].y) {
        a = b = cachedStops[cachedStops.length - 1].mood;
      } else {
        for (let i = 0; i < cachedStops.length - 1; i++) {
          if (probeY >= cachedStops[i].y && probeY <= cachedStops[i + 1].y) {
            a = cachedStops[i].mood;
            b = cachedStops[i + 1].mood;
            const span = Math.max(1, cachedStops[i + 1].y - cachedStops[i].y);
            t = smoothstep((probeY - cachedStops[i].y) / span);
            break;
          }
        }
      }
      warmOp = lerp(a.warm, b.warm, t);
      duskOp = lerp(a.dusk, b.dusk, t);
      ambientDarkMix = lerp(a.dark, b.dark, t);
    }

    if (warmLayer && Math.abs(warmOp - lastWarmOp) >= 0.004) {
      lastWarmOp = warmOp;
      warmLayer.style.opacity = warmOp.toFixed(3);
    }
    if (duskLayer && Math.abs(duskOp - lastDuskOp) >= 0.004) {
      lastDuskOp = duskOp;
      duskLayer.style.opacity = duskOp.toFixed(3);
    }

    let overDark = ambientDarkMix >= 0.48;
    if (!overDark && cachedDarkRanges.length) {
      const navTopY = sy + 68;
      const navBotY = sy + 44;
      for (let i = 0; i < cachedDarkRanges.length; i++) {
        if (cachedDarkRanges[i].top <= navTopY && cachedDarkRanges[i].bottom >= navBotY) {
          overDark = true;
          break;
        }
      }
    }

    const darkChrome = overDark || (navMode === "hero" && !isScrolledHero);
    if (lastDarkCanvas !== darkChrome) {
      lastDarkCanvas = darkChrome;
      document.documentElement.classList.toggle("is-dark-canvas", darkChrome);
    }
    document.body.classList.toggle("is-on-dark", overDark);

    /* Mobile Thumb-Zone Dock Visibility (zero layout reads) */
    if (mobileDock) {
      const pastTop = navMode === "hero" ? sy > cachedHeroH * 0.65 : sy > 200;
      const closingVisible = (cachedClosingTop - sy) < vh - 90;
      const footerVisible = (cachedFooterTop - sy) < vh - 40;
      const formVisible = (cachedFormTop - sy) < vh - 80 && (cachedFormBottom - sy) > 80;
      const showDock = pastTop && !closingVisible && !footerVisible && !formVisible && !document.body.classList.contains("is-locked");
      if (lastDockVisible !== showDock) {
        lastDockVisible = showDock;
        mobileDock.classList.toggle("is-visible", showDock);
      }
    }
  }

  function requestEnvSync() {
    if (!ambientTicking) {
      ambientTicking = true;
      requestAnimationFrame(syncEnvironment);
    }
  }

  let resizeTimer = null;
  function scheduleGeometryRefresh() {
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      cacheGeometry();
      syncEnvironment();
    }, 80);
  }

  cacheGeometry();
  syncEnvironment();
  window.addEventListener("scroll", requestEnvSync, { passive: true });
  window.addEventListener("resize", scheduleGeometryRefresh, { passive: true });
  window.addEventListener("load", () => {
    cacheGeometry();
    syncEnvironment();
  }, { once: true });

  /* ========================================================================
     2. SERVICES ARCHITECTURAL DROPDOWN (Hover + Click + Keyboard)
     ======================================================================== */
  const dropWrap = document.querySelector("[data-dropdown-wrap]");
  const dropBtn = document.querySelector("[data-dropdown-btn]");
  const dropPanel = document.querySelector("[data-dropdown-panel]");
  let dropCloseTimer = null;
  let hoverOpenedAt = 0;

  function setDropdown(open) {
    if (!dropBtn || !dropPanel) return;
    dropPanel.classList.toggle("is-open", open);
    dropBtn.setAttribute("aria-expanded", open ? "true" : "false");
  }

  if (dropWrap && dropBtn && dropPanel) {
    dropBtn.addEventListener("click", (e) => {
      e.preventDefault();
      const currentlyOpen = dropPanel.classList.contains("is-open");
      if (currentlyOpen && Date.now() - hoverOpenedAt < 450) {
        return;
      }
      setDropdown(!currentlyOpen);
    });

    dropWrap.addEventListener("mouseenter", () => {
      if (window.innerWidth >= 1024) {
        if (dropCloseTimer) clearTimeout(dropCloseTimer);
        if (!dropPanel.classList.contains("is-open")) {
          hoverOpenedAt = Date.now();
        }
        setDropdown(true);
      }
    });

    dropWrap.addEventListener("mouseleave", () => {
      if (window.innerWidth >= 1024) {
        dropCloseTimer = setTimeout(() => setDropdown(false), 160);
      }
    });

    document.addEventListener("click", (e) => {
      if (!dropWrap.contains(e.target)) setDropdown(false);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        setDropdown(false);
        if (document.activeElement === dropBtn) dropBtn.blur();
      }
    });
  }

  /* ========================================================================
     3. DROP-DOWN FLOATING TILE MENU (Animates Down From Navbar)
     ======================================================================== */
  const menuOverlay = document.querySelector("[data-arch-menu]");
  const menuBackdrop = document.querySelector("[data-menu-backdrop]");
  const menuOpenBtn = document.querySelector("[data-menu-open]");
  const menuLabel = menuOpenBtn ? menuOpenBtn.querySelector("[data-menu-label]") : null;
  const menuIconOpen = menuOpenBtn ? menuOpenBtn.querySelector("[data-menu-icon-open]") : null;
  const menuIconClose = menuOpenBtn ? menuOpenBtn.querySelector("[data-menu-icon-close]") : null;
  let menuOpen = false;
  let lastFocused = null;

  function syncMenuToggleUi(open) {
    if (menuOpenBtn) menuOpenBtn.setAttribute("aria-expanded", open ? "true" : "false");
    if (menuLabel) menuLabel.textContent = open ? "Close" : "Menu";
    if (menuIconOpen) menuIconOpen.toggleAttribute("hidden", open);
    if (menuIconClose) menuIconClose.toggleAttribute("hidden", !open);
  }

  function openMenu(fromKeyboard) {
    if (!menuOverlay || menuOpen) return;
    menuOpen = true;
    lastFocused = document.activeElement;
    menuOverlay.inert = false;
    menuOverlay.setAttribute("aria-hidden", "false");
    menuOverlay.classList.add("is-open");
    if (menuBackdrop) menuBackdrop.classList.add("is-open");
    document.body.classList.add("is-locked");
    syncMenuToggleUi(true);
    requestEnvSync();
    if (fromKeyboard) {
      const firstLink = menuOverlay.querySelector("a");
      if (firstLink) firstLink.focus({ preventScroll: true });
    }
  }

  function closeMenu(restoreFocus) {
    if (!menuOverlay || !menuOpen) return;
    menuOpen = false;
    menuOverlay.classList.remove("is-open");
    menuOverlay.setAttribute("aria-hidden", "true");
    menuOverlay.inert = true;
    if (menuBackdrop) menuBackdrop.classList.remove("is-open");
    document.body.classList.remove("is-locked");
    syncMenuToggleUi(false);
    requestEnvSync();
    if (restoreFocus && lastFocused && typeof lastFocused.focus === "function") {
      lastFocused.focus({ preventScroll: true });
    }
  }

  if (menuOverlay && menuOpenBtn) {
    menuOverlay.inert = true;
    menuOpenBtn.addEventListener("click", (e) => {
      e.preventDefault();
      const fromKey = e.detail === 0;
      if (menuOpen) closeMenu(fromKey);
      else openMenu(fromKey);
    });
    if (menuBackdrop) menuBackdrop.addEventListener("click", () => closeMenu(false));
    menuOverlay.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => closeMenu(false)));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && menuOpen) closeMenu(true);
    });
    window.addEventListener("resize", () => {
      if (menuOpen && window.innerWidth >= 1024) closeMenu(false);
    }, { passive: true });
  }

  /* ========================================================================
     4. ACT I — DESKTOP VIDEO HERO (>= 768px) & MOBILE BRIGHT PHOTO CAROUSEL (< 768px)
     ======================================================================== */
  if (heroEl) {
    /* 4A. Mobile Edge-to-Edge iOS Safari Top-Bar Runway (<= 767px) */
    let userScrolledMobile = false;
    const markUserScroll = () => { userScrolledMobile = true; };
    window.addEventListener("touchstart", markUserScroll, { passive: true, once: true });
    window.addEventListener("wheel", markUserScroll, { passive: true, once: true });
    window.addEventListener("pointerdown", markUserScroll, { passive: true, once: true });

    const alignMobileRunway = () => {
      if (window.innerWidth >= 768 || window.location.hash || userScrolledMobile) return;
      if ((window.scrollY || 0) >= 4) return;
      const root = document.documentElement;
      const prevBehavior = root.style.scrollBehavior;
      root.style.scrollBehavior = "auto";
      window.scrollTo(0, 72);
      requestAnimationFrame(() => {
        root.style.scrollBehavior = prevBehavior;
        syncEnvironment();
      });
    };
    alignMobileRunway();
    window.addEventListener("load", alignMobileRunway, { once: true });
    window.addEventListener("pageshow", (e) => {
      if (!e.persisted) alignMobileRunway();
    });

    /* 4B. Desktop Cinematic Video Controller (strictly >= 768px; zero mobile video fetch) */
    const heroVideo = heroEl.querySelector("[data-hero-video]");
    const videoToggle = heroEl.querySelector("[data-video-toggle]");

    if (heroVideo) {
      let userPaused = false;

      const ensureDesktopVideoSource = () => {
        if (window.innerWidth < 768) {
          if (!heroVideo.paused) heroVideo.pause();
          return false;
        }
        const desktopPoster = heroVideo.getAttribute("data-poster-desktop");
        if (desktopPoster && !heroVideo.getAttribute("poster")) {
          heroVideo.setAttribute("poster", desktopPoster);
        }
        const wantedSrc = window.innerWidth >= 1024
          ? heroVideo.getAttribute("data-src-desktop")
          : heroVideo.getAttribute("data-src-tablet");
        if (wantedSrc && !heroVideo.getAttribute("src")) {
          heroVideo.preload = "auto";
          heroVideo.src = wantedSrc;
          heroVideo.load();
        }
        return true;
      };

      const markPlaying = () => {
        if (!heroVideo.paused && heroVideo.readyState >= 2) {
          heroVideo.classList.add("is-playing");
        }
      };

      const syncToggleUi = (isPaused) => {
        if (!videoToggle) return;
        videoToggle.setAttribute("aria-pressed", isPaused ? "true" : "false");
        videoToggle.setAttribute("aria-label", isPaused ? "Play background video" : "Pause background video");
        const pauseIcon = videoToggle.querySelector("[data-icon-pause]");
        const playIcon = videoToggle.querySelector("[data-icon-play]");
        if (pauseIcon) pauseIcon.toggleAttribute("hidden", isPaused);
        if (playIcon) playIcon.toggleAttribute("hidden", !isPaused);
      };

      const attemptAutoplay = () => {
        if (userPaused || reducedMotion.matches || !ensureDesktopVideoSource()) return;
        heroVideo.muted = true;
        heroVideo.defaultMuted = true;
        heroVideo.playsInline = true;
        if (!heroVideo.paused && heroVideo.readyState >= 2) {
          markPlaying();
          syncToggleUi(false);
          return;
        }
        const p = heroVideo.play();
        if (p && typeof p.then === "function") {
          p.then(() => {
            markPlaying();
            syncToggleUi(false);
          }).catch(() => {
            syncToggleUi(true);
          });
        }
      };

      if (reducedMotion.matches) {
        heroVideo.pause();
        syncToggleUi(true);
      } else {
        heroVideo.addEventListener("playing", markPlaying);
        heroVideo.addEventListener("timeupdate", markPlaying, { once: true });
        heroVideo.addEventListener("loadeddata", attemptAutoplay);
        heroVideo.addEventListener("canplay", attemptAutoplay);
        attemptAutoplay();
        window.addEventListener("resize", () => {
          if (window.innerWidth >= 768) attemptAutoplay();
          else if (!heroVideo.paused) heroVideo.pause();
        }, { passive: true });
        document.addEventListener("visibilitychange", () => {
          if (!document.hidden && !userPaused && heroVideo.paused && window.innerWidth >= 768) {
            attemptAutoplay();
          }
        });
      }

      if (videoToggle) {
        videoToggle.addEventListener("click", () => {
          if (heroVideo.paused) {
            userPaused = false;
            attemptAutoplay();
          } else {
            userPaused = true;
            heroVideo.pause();
            syncToggleUi(true);
          }
        });
      }
    }

    /* 4C. Mobile 120fps Gesture-Driven Architectural Depth-Parallax Carousel (<= 767px) */
    const heroCarousel = heroEl.querySelector("[data-hero-carousel]");
    const heroCarouselBar = heroEl.querySelector("[data-hero-carousel-bar]");
    const heroSlides = heroCarousel ? Array.from(heroCarousel.querySelectorAll("[data-hero-slide]")) : [];
    const heroSlideImgs = heroSlides.map((s) => s.querySelector("img"));
    const heroSlideLabels = heroSlides.map((s) => s.getAttribute("data-slide-label") || "");
    const heroDots = Array.from(heroEl.querySelectorAll("[data-hero-dot]"));
    const heroCaption = heroEl.querySelector("[data-hero-slide-caption]");
    const heroCarouselToggle = heroEl.querySelector("[data-hero-carousel-toggle]");

    if (heroCarousel && heroSlides.length > 1) {
      const N = heroSlides.length;
      const SLIDE_MS = 5400;
      const AUTO_TRANS_MS = 1120;
      const DOT_TRANS_MS = 900;
      const SPRING_K = 280;
      const SPRING_C = 33.5; /* critically damped: 2 * sqrt(280) ~= 33.47 */

      let activeSlide = 0;
      let displayedDot = 0;
      let carouselPaused = reducedMotion.matches;
      let mode = "idle"; /* "idle" | "dragging" | "spring" | "auto" */

      let idleElapsed = 0;
      let signedP = 0; /* [-1, 1]: + = next from right, - = prev from left */
      let springVel = 0;
      let springTarget = 0;
      let explicitTarget = null;
      let explicitDir = 0;
      let fromImgScale = 1;

      let autoElapsed = 0;
      let autoDuration = AUTO_TRANS_MS;
      let autoDir = 1;

      let rafId = null;
      let lastFrameTs = 0;
      let slidesPredecoded = false;
      let heroInView = true;
      let lastCaptionText = "";

      const wrapIdx = (i) => ((i % N) + N) % N;

      /* C-infinity architectural glide: gentle ramp to 22%, long velvety cubic settle */
      const easeArchGlide = (t) => {
        const c = Math.max(0, Math.min(1, t));
        return 1 - Math.pow(1 - c, 3) * (1 + 1.8 * c);
      };

      const predecodeMobileSlides = () => {
        if (slidesPredecoded || window.innerWidth >= 768) return;
        slidesPredecoded = true;
        heroSlideImgs.forEach((img) => {
          if (!img) return;
          if (img.loading === "lazy") img.loading = "eager";
          if (typeof img.decode === "function") img.decode().catch(() => {});
        });
      };

      const syncDots = (idx, progressVal) => {
        if (displayedDot !== idx) {
          displayedDot = idx;
          heroDots.forEach((dot, i) => {
            const isCur = i === idx;
            dot.classList.toggle("is-active", isCur);
            dot.setAttribute("aria-selected", isCur ? "true" : "false");
            if (!isCur) dot.style.setProperty("--progress", "0");
          });
        }
        const activeDot = heroDots[idx];
        if (activeDot) {
          activeDot.style.setProperty("--progress", Math.max(0, Math.min(1, progressVal)).toFixed(4));
        }
      };

      const syncCarouselToggleUi = () => {
        if (heroCarouselBar) heroCarouselBar.classList.toggle("is-paused", carouselPaused);
        if (!heroCarouselToggle) return;
        heroCarouselToggle.setAttribute("aria-pressed", carouselPaused ? "true" : "false");
        heroCarouselToggle.setAttribute("aria-label", carouselPaused ? "Play photo rotation" : "Pause photo rotation");
        const pIcon = heroCarouselToggle.querySelector("[data-carousel-pause]");
        const plIcon = heroCarouselToggle.querySelector("[data-carousel-play]");
        if (pIcon) pIcon.toggleAttribute("hidden", carouselPaused);
        if (plIcon) plIcon.toggleAttribute("hidden", !carouselPaused);
      };

      const getTargetForSignedP = (sp) => {
        const dir = sp >= 0 ? 1 : -1;
        if (explicitTarget !== null && explicitDir === dir) {
          return explicitTarget;
        }
        return wrapIdx(activeSlide + dir);
      };

      const applyIdleLayout = () => {
        const breatheRatio = reducedMotion.matches ? 0 : Math.max(0, Math.min(1, idleElapsed / SLIDE_MS));
        const breatheScale = 1 + 0.036 * breatheRatio;
        for (let i = 0; i < N; i++) {
          const slide = heroSlides[i];
          const img = heroSlideImgs[i];
          const isCur = i === activeSlide;
          slide.classList.toggle("is-active", isCur);
          slide.classList.remove("is-stage-visible", "is-incoming-right", "is-incoming-left");
          slide.setAttribute("aria-hidden", isCur ? "false" : "true");
          slide.style.transform = "translate3d(0, 0, 0)";
          slide.style.setProperty("--recede-op", "0");
          if (img) {
            img.style.transform = isCur
              ? `translate3d(0, 0, 0) scale(${breatheScale.toFixed(4)})`
              : "translate3d(0, 0, 0) scale(1)";
          }
        }
        if (heroCaption) {
          const nextLabel = heroSlideLabels[activeSlide];
          if (lastCaptionText !== nextLabel) {
            lastCaptionText = nextLabel;
            heroCaption.textContent = nextLabel;
          }
          heroCaption.style.color = "";
          heroCaption.style.transform = "translate3d(0, 0, 0)";
        }
        syncDots(activeSlide, reducedMotion.matches ? 1 : breatheRatio);
      };

      /* Compositor-only per-frame idle tick: zero classList/aria/textContent churn */
      const renderIdleFrame = () => {
        const breatheRatio = reducedMotion.matches ? 0 : Math.max(0, Math.min(1, idleElapsed / SLIDE_MS));
        const activeImg = heroSlideImgs[activeSlide];
        if (activeImg) {
          activeImg.style.transform = `translate3d(0, 0, 0) scale(${(1 + 0.036 * breatheRatio).toFixed(4)})`;
        }
        const activeDot = heroDots[activeSlide];
        if (activeDot) {
          activeDot.style.setProperty("--progress", (reducedMotion.matches ? 1 : breatheRatio).toFixed(4));
        }
      };

      const renderTransition = () => {
        const absP = Math.max(0, Math.min(1, Math.abs(signedP)));
        if (absP < 0.0005) {
          applyIdleLayout();
          return;
        }
        const dir = signedP >= 0 ? 1 : -1;
        const fromIdx = activeSlide;
        const toIdx = getTargetForSignedP(signedP);

        const outTx = -dir * absP * 22;
        const outScale = 1 - 0.055 * absP;
        const outDim = absP * 0.36;

        const inTx = dir * (1 - absP) * 100;
        const inImgTx = -dir * (1 - absP) * 26;
        const inImgScale = 1.10 - 0.10 * absP;

        for (let i = 0; i < N; i++) {
          const slide = heroSlides[i];
          const img = heroSlideImgs[i];
          if (i === fromIdx) {
            slide.classList.add("is-active", "is-stage-visible");
            slide.classList.remove("is-incoming-right", "is-incoming-left");
            slide.setAttribute("aria-hidden", absP >= 0.5 ? "true" : "false");
            slide.style.transform = `translate3d(${outTx.toFixed(3)}%, 0, 0) scale(${outScale.toFixed(4)})`;
            slide.style.setProperty("--recede-op", outDim.toFixed(4));
            if (img) {
              img.style.transform = `translate3d(0, 0, 0) scale(${fromImgScale.toFixed(4)})`;
            }
          } else if (i === toIdx) {
            slide.classList.remove("is-active");
            slide.classList.add("is-stage-visible");
            slide.classList.toggle("is-incoming-right", dir > 0);
            slide.classList.toggle("is-incoming-left", dir < 0);
            slide.setAttribute("aria-hidden", absP >= 0.5 ? "false" : "true");
            slide.style.transform = `translate3d(${inTx.toFixed(3)}%, 0, 0)`;
            slide.style.setProperty("--recede-op", "0");
            if (img) {
              img.style.transform = `translate3d(${inImgTx.toFixed(3)}%, 0, 0) scale(${inImgScale.toFixed(4)})`;
            }
          } else {
            slide.classList.remove("is-active", "is-stage-visible", "is-incoming-right", "is-incoming-left");
            slide.setAttribute("aria-hidden", "true");
            slide.style.transform = "translate3d(0, 0, 0)";
            slide.style.setProperty("--recede-op", "0");
          }
        }

        if (heroCaption) {
          const showIncoming = absP >= 0.48;
          const nextLabel = heroSlideLabels[showIncoming ? toIdx : fromIdx];
          if (lastCaptionText !== nextLabel) {
            lastCaptionText = nextLabel;
            heroCaption.textContent = nextLabel;
          }
          const dist = Math.abs(absP - 0.48);
          const textAlpha = Math.min(1, 0.08 + (dist / 0.22) * 0.92);
          const pillY = showIncoming ? (1 - absP) * 2.5 : -absP * 2.5;
          heroCaption.style.color = `rgba(23, 22, 20, ${textAlpha.toFixed(3)})`;
          heroCaption.style.transform = `translate3d(0, ${pillY.toFixed(2)}px, 0)`;
        }

        const dotIdx = absP >= 0.5 ? toIdx : fromIdx;
        syncDots(dotIdx, absP >= 0.5 ? 0 : Math.min(1, idleElapsed / SLIDE_MS));
      };

      const commitSettle = (nextActive) => {
        activeSlide = wrapIdx(nextActive);
        signedP = 0;
        springVel = 0;
        springTarget = 0;
        explicitTarget = null;
        explicitDir = 0;
        idleElapsed = 0;
        fromImgScale = 1;
        mode = "idle";
        applyIdleLayout();
      };

      const stopLoop = () => {
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        lastFrameTs = 0;
      };

      const shouldRunLoop = () => {
        if (window.innerWidth >= 768 || document.hidden) return false;
        if (mode === "dragging") return false;
        if (mode === "spring" || mode === "auto") return true;
        return heroInView && !carouselPaused && !reducedMotion.matches;
      };

      const ensureLoop = () => {
        if (!shouldRunLoop()) {
          stopLoop();
          return;
        }
        if (rafId === null) {
          lastFrameTs = 0;
          rafId = requestAnimationFrame(tick);
        }
      };

      const startAutoTransition = (targetIdx, dir, durationMs) => {
        const cleanTarget = wrapIdx(targetIdx);
        if (cleanTarget === activeSlide && mode === "idle") return;
        if (reducedMotion.matches) {
          commitSettle(cleanTarget);
          return;
        }
        if (mode !== "idle") {
          if (cleanTarget === getTargetForSignedP(signedP)) {
            springTarget = signedP >= 0 ? 1 : -1;
            mode = "spring";
            ensureLoop();
            return;
          }
          commitSettle(Math.abs(signedP) >= 0.45 ? getTargetForSignedP(signedP) : activeSlide);
          if (cleanTarget === activeSlide) return;
        }
        fromImgScale = 1 + 0.036 * Math.max(0, Math.min(1, idleElapsed / SLIDE_MS));
        explicitTarget = cleanTarget;
        explicitDir = dir;
        autoDir = dir;
        autoDuration = durationMs;
        autoElapsed = 0;
        signedP = dir * 0.001;
        mode = "auto";
        renderTransition();
        ensureLoop();
      };

      function tick(ts) {
        rafId = null;
        if (window.innerWidth >= 768 || document.hidden) {
          lastFrameTs = 0;
          return;
        }
        const dtMs = lastFrameTs ? Math.min(80, Math.max(1, ts - lastFrameTs)) : 16.67;
        lastFrameTs = ts;

        if (mode === "idle") {
          if (heroInView && !carouselPaused && !reducedMotion.matches) {
            idleElapsed += dtMs;
            if (idleElapsed >= SLIDE_MS) {
              startAutoTransition(activeSlide + 1, 1, AUTO_TRANS_MS);
            } else {
              renderIdleFrame();
            }
          }
        } else if (mode === "auto") {
          autoElapsed += dtMs;
          const u = Math.min(1, autoElapsed / autoDuration);
          signedP = autoDir * easeArchGlide(u);
          if (u >= 1) {
            commitSettle(getTargetForSignedP(autoDir));
          } else {
            renderTransition();
          }
        } else if (mode === "spring") {
          /* Fixed 8ms sub-steps keep critically-damped ODE exact across 120Hz, 60Hz, and Low Power 30Hz */
          let rem = dtMs / 1000;
          let done = false;
          while (rem > 0 && !done) {
            const step = Math.min(0.008, rem);
            rem -= step;
            const force = SPRING_K * (springTarget - signedP) - SPRING_C * springVel;
            springVel += force * step;
            signedP += springVel * step;
            const reachedForward = springTarget === 1 && signedP >= 0.9975 && springVel >= 0;
            const reachedBackward = springTarget === -1 && signedP <= -0.9975 && springVel <= 0;
            const settledAtTarget = Math.abs(springTarget - signedP) < 0.0025 && Math.abs(springVel) < 0.035;
            if (reachedForward || reachedBackward || settledAtTarget) {
              done = true;
            }
          }
          if (done) {
            if (springTarget !== 0) {
              commitSettle(getTargetForSignedP(springTarget));
            } else {
              signedP = 0;
              springVel = 0;
              explicitTarget = null;
              explicitDir = 0;
              mode = "idle";
              applyIdleLayout();
            }
          } else {
            renderTransition();
          }
        }

        ensureLoop();
      }

      /* Pause idle rAF loop completely when hero scrolls off-screen (0 Hz battery/scroll discipline) */
      if ("IntersectionObserver" in window) {
        const heroObs = new IntersectionObserver(
          (entries) => {
            if (!entries.length) return;
            heroInView = entries[0].isIntersecting;
            ensureLoop();
          },
          { threshold: 0.01 }
        );
        heroObs.observe(heroEl);
      }

      /* WCAG 2.2.2 Pause / Play toggle */
      if (heroCarouselToggle) {
        heroCarouselToggle.addEventListener("click", () => {
          carouselPaused = !carouselPaused;
          syncCarouselToggleUi();
          ensureLoop();
        });
      }

      /* Interactive pagination dots */
      heroDots.forEach((dot) => {
        dot.addEventListener("click", () => {
          const target = parseInt(dot.getAttribute("data-hero-dot") || "0", 10);
          if (Number.isNaN(target)) return;
          const clean = wrapIdx(target);
          if (clean === activeSlide && mode === "idle") return;
          if (mode !== "idle" && clean === getTargetForSignedP(signedP)) {
            springTarget = signedP >= 0 ? 1 : -1;
            mode = "spring";
            ensureLoop();
            return;
          }
          const baseIdx = mode === "idle" ? activeSlide : (Math.abs(signedP) >= 0.45 ? getTargetForSignedP(signedP) : activeSlide);
          const forwardSteps = (clean - baseIdx + N) % N;
          const backwardSteps = (baseIdx - clean + N) % N;
          const dir = forwardSteps <= backwardSteps ? 1 : -1;
          startAutoTransition(clean, dir, DOT_TRANS_MS);
        });
      });

      /* Keyboard Left/Right navigation on carousel controls */
      if (heroCarouselBar) {
        heroCarouselBar.addEventListener("keydown", (e) => {
          if (window.innerWidth >= 768) return;
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault();
            const stepDir = e.key === "ArrowRight" ? 1 : -1;
            const currentAnchor = mode === "idle" ? activeSlide : getTargetForSignedP(signedP);
            if (mode !== "idle" && Math.sign(signedP) !== stepDir) {
              /* Reverse gracefully back toward origin slide instead of snapping */
              springTarget = 0;
              mode = "spring";
              ensureLoop();
              return;
            }
            if (mode !== "idle") commitSettle(currentAnchor);
            startAutoTransition(activeSlide + stepDir, stepDir, DOT_TRANS_MS);
          }
        });
      }

      /* Real-Time 1:1 Gesture Tracking + Mid-Flight Catch + Velocity Spring Release */
      let touchTracking = false;
      let gestureLock = null; /* null | "x" | "y" */
      let dragStartX = 0;
      let dragStartY = 0;
      let dragAnchorSignedP = 0;
      let dragStageW = 390;
      let caughtInFlight = false;
      const velSamples = [];

      const recordVelocitySample = (sp) => {
        const now = performance.now();
        velSamples.push({ t: now, p: sp });
        while (velSamples.length > 6 || (velSamples.length > 2 && now - velSamples[0].t > 100)) {
          velSamples.shift();
        }
      };

      const computeReleaseVelocity = () => {
        if (velSamples.length < 2) return 0;
        const first = velSamples[0];
        const last = velSamples[velSamples.length - 1];
        const dtSec = (last.t - first.t) / 1000;
        if (dtSec <= 0.004) return 0;
        return Math.max(-6.5, Math.min(6.5, (last.p - first.p) / dtSec));
      };

      const releaseToSpring = (vel) => {
        if (reducedMotion.matches) {
          if (signedP > 0.22 || vel > 1.2) commitSettle(getTargetForSignedP(1));
          else if (signedP < -0.22 || vel < -1.2) commitSettle(getTargetForSignedP(-1));
          else commitSettle(activeSlide);
          return;
        }
        let target = 0;
        if (signedP > 0.20 || (vel > 0.85 && signedP > 0.03) || vel > 1.55) {
          target = 1;
        } else if (signedP < -0.20 || (vel < -0.85 && signedP < -0.03) || vel < -1.55) {
          target = -1;
        }
        springTarget = target;
        springVel = vel;
        mode = "spring";
        ensureLoop();
      };

      heroEl.addEventListener("touchstart", (e) => {
        if (window.innerWidth >= 768 || !e.touches || e.touches.length !== 1) return;
        if (e.target && e.target.closest && e.target.closest("[data-hero-carousel-bar]")) return;
        predecodeMobileSlides();

        const touch = e.touches[0];
        touchTracking = true;
        gestureLock = null;
        dragStartX = touch.clientX;
        dragStartY = touch.clientY;
        dragStageW = Math.max(240, heroCarousel.clientWidth || window.innerWidth || 390);
        velSamples.length = 0;

        caughtInFlight = mode === "auto" || mode === "spring";
        if (caughtInFlight) {
          stopLoop();
          dragAnchorSignedP = signedP;
          mode = "dragging";
        } else {
          dragAnchorSignedP = 0;
          fromImgScale = 1 + 0.036 * Math.max(0, Math.min(1, idleElapsed / SLIDE_MS));
        }
        recordVelocitySample(dragAnchorSignedP);
      }, { passive: true });

      heroEl.addEventListener("touchmove", (e) => {
        if (!touchTracking || window.innerWidth >= 768 || !e.touches || !e.touches.length) return;
        const touch = e.touches[0];
        const dx = touch.clientX - dragStartX;
        const dy = touch.clientY - dragStartY;

        if (gestureLock === null) {
          if (Math.hypot(dx, dy) < 8) return;
          if (Math.abs(dx) > Math.abs(dy) * 1.1) {
            gestureLock = "x";
            stopLoop();
            mode = "dragging";
          } else {
            gestureLock = "y";
            touchTracking = false;
            if (caughtInFlight) {
              caughtInFlight = false;
              releaseToSpring(0);
            }
            return;
          }
        }

        if (gestureLock === "x") {
          if (e.cancelable) e.preventDefault();
          const nextSignedP = Math.max(-1, Math.min(1, dragAnchorSignedP - dx / dragStageW));
          if (explicitTarget !== null && nextSignedP !== 0 && Math.sign(nextSignedP) !== explicitDir) {
            explicitTarget = null;
            explicitDir = 0;
          }
          signedP = nextSignedP;
          recordVelocitySample(signedP);
          renderTransition();
        }
      }, { passive: false });

      const handleTouchFinish = () => {
        if (!touchTracking) return;
        const wasLockedX = gestureLock === "x";
        const wasCaught = caughtInFlight;
        touchTracking = false;
        gestureLock = null;
        caughtInFlight = false;

        if (wasLockedX || wasCaught) {
          releaseToSpring(wasLockedX ? computeReleaseVelocity() : 0);
        }
      };

      heroEl.addEventListener("touchend", handleTouchFinish, { passive: true });
      heroEl.addEventListener("touchcancel", handleTouchFinish, { passive: true });

      document.addEventListener("visibilitychange", () => {
        if (document.hidden) stopLoop();
        else ensureLoop();
      });

      window.addEventListener("resize", () => {
        if (window.innerWidth < 768) {
          predecodeMobileSlides();
          ensureLoop();
        } else {
          stopLoop();
        }
      }, { passive: true });

      window.addEventListener("load", predecodeMobileSlides, { once: true });
      if (document.readyState === "complete") predecodeMobileSlides();

      syncCarouselToggleUi();
      applyIdleLayout();
      ensureLoop();
    }
  }

  /* ========================================================================
     5. SCROLL-REACTIVE APERTURE REVEALS & CONTINUOUS SUBTLE PARALLAX
     ======================================================================== */
  const revealEls = Array.from(document.querySelectorAll("[data-reveal], [data-aperture]"));
  if ("IntersectionObserver" in window && !reducedMotion.matches) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -40px 0px" }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }

  const parallaxEls = Array.from(document.querySelectorAll("[data-parallax]"));
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  if (parallaxEls.length && !reducedMotion.matches && finePointer.matches) {
    let ticking = false;
    function updateParallax() {
      ticking = false;
      const vh = window.innerHeight || 900;
      for (let i = 0; i < parallaxEls.length; i++) {
        const el = parallaxEls[i];
        const rect = el.getBoundingClientRect();
        if (rect.bottom < -80 || rect.top > vh + 80) continue;
        const speed = parseFloat(el.getAttribute("data-parallax")) || 0.08;
        const centerOffset = (rect.top + rect.height * 0.5 - vh * 0.5) / vh;
        const shift = Math.max(-24, Math.min(24, centerOffset * speed * 120));
        el.style.setProperty("--py", `${shift.toFixed(1)}px`);
      }
    }
    window.addEventListener("scroll", () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateParallax);
      }
    }, { passive: true });
    updateParallax();
  }

  /* ========================================================================
     5B. MOBILE TRIPTYCH HORIZONTAL CAROUSEL DOTS + STORY PILLAR TABS
     ======================================================================== */
  const triptychStrip = document.querySelector("[data-triptych-strip]");
  const triptychDots = Array.from(document.querySelectorAll("[data-triptych-dots] .triptych-dot"));
  if (triptychStrip && triptychDots.length) {
    const stripItems = Array.from(triptychStrip.querySelectorAll(".triptych__item"));
    let stripTicking = false;
    function syncTriptychDots() {
      stripTicking = false;
      if (!stripItems.length) return;
      const stripLeft = triptychStrip.getBoundingClientRect().left;
      let bestIdx = 0;
      let bestDist = Infinity;
      stripItems.forEach((item, idx) => {
        const dist = Math.abs(item.getBoundingClientRect().left - stripLeft);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = idx;
        }
      });
      triptychDots.forEach((dot, idx) => dot.classList.toggle("is-active", idx === bestIdx));
    }
    triptychStrip.addEventListener("scroll", () => {
      if (!stripTicking) {
        stripTicking = true;
        requestAnimationFrame(syncTriptychDots);
      }
    }, { passive: true });
  }

  document.querySelectorAll("[data-story-tabs]").forEach((tabBar) => {
    const scope = tabBar.closest("section") || document;
    const tabs = Array.from(tabBar.querySelectorAll("[data-story-tab]"));
    const panelsContainer = scope.querySelector("[data-story-pillars]");
    const panels = panelsContainer ? Array.from(panelsContainer.querySelectorAll("[data-story-panel]")) : [];
    if (!tabs.length || !panels.length) return;

    let currentTab = 0;
    function selectStoryTab(idx) {
      currentTab = ((idx % tabs.length) + tabs.length) % tabs.length;
      tabs.forEach((tab, i) => {
        const active = i === currentTab;
        tab.classList.toggle("is-active", active);
        tab.setAttribute("aria-selected", active ? "true" : "false");
      });
      panels.forEach((panel, i) => {
        panel.classList.toggle("is-active", i === currentTab);
      });
    }

    tabs.forEach((tab, idx) => {
      tab.addEventListener("click", () => selectStoryTab(idx));
      tab.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          selectStoryTab(currentTab + 1);
          tabs[currentTab].focus();
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          selectStoryTab(currentTab - 1);
          tabs[currentTab].focus();
        }
      });
    });

    if (panelsContainer) {
      let sx = 0;
      let sy = 0;
      panelsContainer.addEventListener("touchstart", (e) => {
        if (e.touches.length) {
          sx = e.touches[0].clientX;
          sy = e.touches[0].clientY;
        }
      }, { passive: true });
      panelsContainer.addEventListener("touchend", (e) => {
        if (window.innerWidth > 767 || !e.changedTouches.length) return;
        const dx = e.changedTouches[0].clientX - sx;
        const dy = e.changedTouches[0].clientY - sy;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          selectStoryTab(dx < 0 ? currentTab + 1 : currentTab - 1);
        }
      }, { passive: true });
    }
  });

  /* ========================================================================
     6. DEDICATED MULTI-PHOTO PROJECT FOLDERS SERVICE SHOWCASE (Desktop + Mobile)
     ======================================================================== */
  const serviceChips = Array.from(document.querySelectorAll("[data-service-chip]"));
  const spotlightStage = document.querySelector("[data-service-spotlight]");
  const flipStage = document.querySelector("[data-service-flip-stage]");
  if (serviceChips.length && (spotlightStage || flipStage)) {
    const targets = serviceChips
      .map((chip) => ({
        chip,
        el: document.querySelector(chip.getAttribute("href")),
      }))
      .filter((t) => t.el);

    let catalogRaw = {};
    const catalogScript = document.getElementById("serviceCatalogData");
    if (catalogScript) {
      try {
        catalogRaw = JSON.parse(catalogScript.textContent || "{}");
      } catch (_) {
        catalogRaw = {};
      }
    }

    const DEFAULT_PLURALS = {
      kitchens: "Kitchen Projects",
      millwork: "Millwork Projects",
      vanities: "Vanity Projects",
      "built-ins": "Built-In Projects",
      laundry: "Laundry Projects",
      mantels: "Mantel Projects",
      commercial: "Commercial Projects",
      tables: "Custom Table Projects",
    };

    const FOLDER_ICON_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="14" height="13" rx="2"/><path d="M7 7V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-2"/></svg>';
    const ZOOM_ICON_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" /></svg>';
    const ARROW_ICON_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>';

    function normalizeServiceProjects(svcId, fallbackPhoto) {
      const entry = catalogRaw[svcId];
      if (entry && !Array.isArray(entry) && Array.isArray(entry.projects) && entry.projects.length) {
        return {
          labelPlural: entry.labelPlural || DEFAULT_PLURALS[svcId] || "Projects",
          projects: entry.projects.map((p, idx) => {
            const photos = Array.isArray(p.photos) && p.photos.length
              ? p.photos.map((ph) => ({
                  src: ph.src || ph.full || p.cover || fallbackPhoto.src,
                  thumb: ph.thumb || ph.sm || ph.src || ph.full || p.coverSm || p.cover || fallbackPhoto.thumb,
                  title: ph.title || ph.caption || p.title || fallbackPhoto.title,
                  desc: ph.desc || ph.caption || p.subtitle || fallbackPhoto.desc,
                  pos: ph.pos || p.pos || "center center",
                }))
              : [{
                  src: p.cover || fallbackPhoto.src,
                  thumb: p.coverSm || p.cover || fallbackPhoto.thumb,
                  title: p.title || fallbackPhoto.title,
                  desc: p.subtitle || fallbackPhoto.desc,
                  pos: p.pos || "center center",
                }];
            return {
              id: p.id || `${svcId}-${idx + 1}`,
              title: p.title || fallbackPhoto.title,
              subtitle: p.subtitle || photos[0].desc || "",
              cover: p.cover || photos[0].src,
              coverSm: p.coverSm || photos[0].thumb || photos[0].src,
              pos: p.pos || photos[0].pos || "center center",
              photos,
            };
          }),
        };
      }
      if (Array.isArray(entry) && entry.length) {
        return {
          labelPlural: DEFAULT_PLURALS[svcId] || "Projects",
          projects: entry.map((ph, idx) => ({
            id: `${svcId}-${idx + 1}`,
            title: ph.title || fallbackPhoto.title,
            subtitle: ph.desc || "",
            cover: ph.src,
            coverSm: ph.thumb || ph.src,
            pos: ph.pos || "center center",
            photos: [{
              src: ph.src,
              thumb: ph.thumb || ph.src,
              title: ph.title || fallbackPhoto.title,
              desc: ph.desc || "",
              pos: ph.pos || "center center",
            }],
          })),
        };
      }
      return {
        labelPlural: DEFAULT_PLURALS[svcId] || "Projects",
        projects: [{
          id: `${svcId}-1`,
          title: fallbackPhoto.title,
          subtitle: fallbackPhoto.desc,
          cover: fallbackPhoto.src,
          coverSm: fallbackPhoto.thumb,
          pos: fallbackPhoto.pos,
          photos: [fallbackPhoto],
        }],
      };
    }

    const serviceData = targets.map(({ el }) => {
      const img = el.querySelector(".service-feature__media img");
      const kicker = el.querySelector(".service-feature__body .kicker");
      const title = el.querySelector(".service-feature__title");
      const desc = el.querySelector(".service-feature__desc");
      const tags = Array.from(el.querySelectorAll(".service-feature__tags li")).map((li) => li.textContent.trim());
      const links = Array.from(el.querySelectorAll(".service-feature__foot a"));
      const fallbackPhoto = {
        src: img ? img.getAttribute("src") : "",
        thumb: img ? img.getAttribute("src") : "",
        title: title ? title.textContent.trim() : "",
        desc: img ? img.getAttribute("alt") : "",
        pos: img && img.style.objectPosition ? img.style.objectPosition : "center center",
      };
      const normalized = normalizeServiceProjects(el.id, fallbackPhoto);
      const projects = normalized.projects;
      const multiPhotoProjects = projects.filter((p) => p.photos.length > 1);
      const hasFolders = multiPhotoProjects.length > 0;
      return {
        id: el.id,
        kicker: kicker ? kicker.textContent.trim() : "",
        title: title ? title.textContent.trim() : "",
        labelPlural: normalized.labelPlural,
        desc: desc ? desc.textContent.trim() : "",
        tags,
        projects,
        hasFolders,
        totalPhotos: projects.reduce((acc, p) => acc + p.photos.length, 0),
        inquireHref: links[0] ? links[0].getAttribute("href") : "contact.html",
        inquireText: links[0] ? links[0].textContent.trim() : "Request a Quote",
        photosHref: links[1] ? links[1].getAttribute("href") : "gallery.html",
        photosText: links[1] ? links[1].textContent.trim() : "See Gallery",
      };
    });

    /* Desktop Spotlight Refs */
    const spotLeadTrigger = spotlightStage ? spotlightStage.querySelector("[data-spot-lead-trigger]") : null;
    const spotImg = spotlightStage ? spotlightStage.querySelector("[data-spot-img]") : null;
    const spotLeadPill = spotlightStage ? spotlightStage.querySelector("[data-spot-lead-pill]") : null;
    const spotKicker = spotlightStage ? spotlightStage.querySelector("[data-spot-kicker]") : null;
    const spotTitle = spotlightStage ? spotlightStage.querySelector("[data-spot-title]") : null;
    const spotDesc = spotlightStage ? spotlightStage.querySelector("[data-spot-desc]") : null;
    const spotTags = spotlightStage ? spotlightStage.querySelector("[data-spot-tags]") : null;
    const spotInquire = spotlightStage ? spotlightStage.querySelector("[data-spot-inquire]") : null;
    const spotFoldersView = spotlightStage ? spotlightStage.querySelector("[data-spot-folders-view]") : null;
    const spotGalleryHead = spotlightStage ? spotlightStage.querySelector("[data-spot-gallery-heading]") : null;
    const spotGalleryNote = spotlightStage ? spotlightStage.querySelector("[data-spot-gallery-note]") : null;
    const spotGallery = spotlightStage ? spotlightStage.querySelector("[data-spot-gallery]") : null;
    const spotFolderDetail = spotlightStage ? spotlightStage.querySelector("[data-spot-folder-detail]") : null;
    const folderBackTop = spotlightStage ? spotlightStage.querySelector("[data-folder-back]") : null;
    const folderBackBottom = spotlightStage ? spotlightStage.querySelector("[data-folder-back-bottom]") : null;
    const folderSwitcher = spotlightStage ? spotlightStage.querySelector("[data-folder-switcher]") : null;
    const folderCount = spotlightStage ? spotlightStage.querySelector("[data-folder-count]") : null;
    const folderServiceLabel = spotlightStage ? spotlightStage.querySelector("[data-folder-service-label]") : null;
    const folderTitle = spotlightStage ? spotlightStage.querySelector("[data-folder-title]") : null;
    const folderSub = spotlightStage ? spotlightStage.querySelector("[data-folder-sub]") : null;
    const folderInquire = spotlightStage ? spotlightStage.querySelector("[data-folder-inquire]") : null;
    const folderPhotosGrid = spotlightStage ? spotlightStage.querySelector("[data-folder-photos]") : null;
    const spotPrev = spotlightStage ? spotlightStage.querySelector("[data-spot-prev]") : null;
    const spotNext = spotlightStage ? spotlightStage.querySelector("[data-spot-next]") : null;

    /* Mobile Stage Refs */
    const mobileFolderBar = flipStage ? flipStage.querySelector("[data-mobile-folder-bar]") : null;
    const mobileFolderBack = flipStage ? flipStage.querySelector("[data-mobile-folder-back]") : null;
    const mobileFolderBackLabel = flipStage ? flipStage.querySelector("[data-mobile-folder-back-label]") : null;
    const mobileFolderCount = flipStage ? flipStage.querySelector("[data-mobile-folder-count]") : null;
    const flipCard = flipStage ? flipStage.querySelector("[data-service-flip]") : null;
    const flipFront = flipStage ? flipStage.querySelector(".service-flip__front") : null;
    const flipBack = flipStage ? flipStage.querySelector(".service-flip__back") : null;
    const flipSlides = flipStage ? Array.from(flipStage.querySelectorAll("[data-flip-slide]")) : [];
    const flipSlideImgs = flipSlides.map((s) => s.querySelector("img"));
    const flipImgFallback = flipStage ? flipStage.querySelector("[data-flip-img]") : null;
    const flipNum = flipStage ? flipStage.querySelector("[data-flip-num]") : null;
    const flipZoomBtn = flipStage ? flipStage.querySelector("[data-flip-zoom]") : null;
    const flipKicker = flipStage ? flipStage.querySelector("[data-flip-kicker]") : null;
    const flipTitle = flipStage ? flipStage.querySelector("[data-flip-title]") : null;
    const flipPhotoTitle = flipStage ? flipStage.querySelector("[data-flip-photo-title]") : null;
    const flipBackKicker = flipStage ? flipStage.querySelector("[data-flip-back-kicker]") : null;
    const flipBackTitle = flipStage ? flipStage.querySelector("[data-flip-back-title]") : null;
    const flipDesc = flipStage ? flipStage.querySelector("[data-flip-desc]") : null;
    const flipTags = flipStage ? flipStage.querySelector("[data-flip-tags]") : null;
    const flipInquire = flipStage ? flipStage.querySelector("[data-flip-inquire]") : null;
    const flipPhotos = flipStage ? flipStage.querySelector("[data-flip-photos]") : null;
    const flipThumbs = flipStage ? flipStage.querySelector("[data-flip-thumbs]") : null;
    const flipCounter = flipStage ? flipStage.querySelector("[data-flip-counter]") : null;
    const flipPrev = flipStage ? flipStage.querySelector("[data-flip-prev]") : null;
    const flipNext = flipStage ? flipStage.querySelector("[data-flip-next]") : null;
    const mobileFoldersWrap = flipStage ? flipStage.querySelector("[data-mobile-folders-wrap]") : null;
    const mobileFoldersTitle = flipStage ? flipStage.querySelector("[data-mobile-folders-title]") : null;
    const mobileFoldersHint = flipStage ? flipStage.querySelector("[data-mobile-folders-hint]") : null;
    const mobileFoldersGrid = flipStage ? flipStage.querySelector("[data-mobile-folders-grid]") : null;
    const mobileFolderGallery = flipStage ? flipStage.querySelector("[data-mobile-folder-gallery]") : null;
    const mobileFolderGalleryTitle = flipStage ? flipStage.querySelector("[data-mobile-folder-gallery-title]") : null;
    const mobileFolderPhotosGrid = flipStage ? flipStage.querySelector("[data-mobile-folder-photos]") : null;

    let activeServiceIdx = 0;
    let openFolderIdx = null; /* null = folders overview, number = open project index inside activeServiceIdx */
    let activePhotoIdx = 0;   /* active photo index inside openFolderIdx (mobile swipe) */
    let isCardFlipped = false;

    /* 120fps Gesture-Driven Architectural Depth-Parallax Photo Engine (Folder-Scoped) */
    const SVC_SPRING_K = 280;
    const SVC_SPRING_C = 33.5;
    const SVC_GLIDE_MS = 720;
    const predecodedUrls = new Set();
    const predecodedRefs = [];

    let curSlotIdx = 0;
    let loadedNextKey = "";
    let photoMode = "idle"; /* "idle" | "dragging" | "spring" | "auto" */
    let photoSignedP = 0;
    let photoSpringVel = 0;
    let photoSpringTarget = 0;
    let photoExplicitTarget = null; /* number (photoIdx inside open folder) */
    let photoExplicitDir = 0;
    let photoAutoElapsed = 0;
    let photoAutoDir = 1;
    let photoRafId = null;
    let photoLastTs = 0;
    let lastActiveThumbIdx = -1;
    let suppressFlipClickUntil = 0;

    const easeSvcArchGlide = (t) => {
      const c = Math.max(0, Math.min(1, t));
      return 1 - Math.pow(1 - c, 3) * (1 + 1.8 * c);
    };

    const wrapServiceIdx = (idx) => ((idx % serviceData.length) + serviceData.length) % serviceData.length;
    const wrapPhotoIdx = (idx, len) => ((idx % len) + len) % len;

    const getActiveService = () => serviceData[activeServiceIdx];
    const getOpenProject = () => {
      const svc = getActiveService();
      if (!svc || openFolderIdx === null) return null;
      return svc.projects[openFolderIdx] || null;
    };

    const preloadUrl = (src) => {
      if (!src || predecodedUrls.has(src)) return;
      predecodedUrls.add(src);
      const im = new Image();
      im.src = src;
      if (typeof im.decode === "function") im.decode().catch(() => {});
      predecodedRefs.push(im);
    };

    const preloadFolderNeighbors = (proj, centerIdx) => {
      if (!proj || !proj.photos || window.innerWidth > 767) return;
      const len = proj.photos.length;
      for (let d = -1; d <= 2; d++) {
        const ph = proj.photos[wrapPhotoIdx(centerIdx + d, len)];
        if (ph && ph.src) preloadUrl(ph.src);
      }
    };

    const stopPhotoLoop = () => {
      if (photoRafId !== null) {
        cancelAnimationFrame(photoRafId);
        photoRafId = null;
      }
      photoLastTs = 0;
    };

    const syncSlotImage = (slotIdx, ph, fallbackTitle) => {
      const img = flipSlideImgs[slotIdx] || flipImgFallback;
      if (!img || !ph) return;
      if (img.getAttribute("src") !== ph.src) img.src = ph.src;
      img.alt = ph.title || fallbackTitle || "";
      img.style.objectPosition = ph.pos || "center center";
    };

    const syncThumbHighlight = (idx, scrollIntoView) => {
      if (!flipThumbs) return;
      if (lastActiveThumbIdx !== idx) {
        lastActiveThumbIdx = idx;
        Array.from(flipThumbs.querySelectorAll(".service-flip__thumb")).forEach((btn, i) => {
          const on = i === idx;
          btn.classList.toggle("is-active", on);
          btn.setAttribute("aria-pressed", on ? "true" : "false");
          if (on && scrollIntoView && window.innerWidth <= 767 && typeof btn.scrollIntoView === "function") {
            btn.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
          }
        });
      }
    };

    const syncMobileCardMeta = (photoIdx) => {
      const svc = getActiveService();
      if (!svc) return;
      const openProj = getOpenProject();
      if (openProj) {
        const ph = openProj.photos[photoIdx] || openProj.photos[0];
        if (flipKicker) flipKicker.textContent = svc.kicker;
        if (flipTitle) flipTitle.textContent = openProj.title;
        if (flipPhotoTitle) flipPhotoTitle.textContent = ph ? (ph.title || "") : "";
        if (flipNum) {
          flipNum.hidden = false;
          flipNum.textContent = `Photo ${photoIdx + 1} / ${openProj.photos.length}`;
        }
        if (flipCounter) {
          flipCounter.textContent = `Photo ${photoIdx + 1} of ${openProj.photos.length} · Swipe photos`;
        }
      } else {
        const leadProj = svc.projects[0];
        if (flipKicker) flipKicker.textContent = svc.kicker;
        if (flipTitle) flipTitle.textContent = svc.title;
        if (flipPhotoTitle) {
          flipPhotoTitle.textContent = svc.hasFolders
            ? `Featured · ${leadProj.title}`
            : (leadProj ? leadProj.title : "");
        }
        if (flipNum) {
          if (svc.hasFolders) {
            const folderCountNum = svc.projects.filter((p) => p.photos.length > 1).length;
            const singleCountNum = svc.projects.length - folderCountNum;
            flipNum.hidden = false;
            if (singleCountNum > 0) {
              flipNum.textContent = `${svc.projects.length} Completed Projects`;
            } else if (folderCountNum === 1) {
              flipNum.textContent = `1 Project Folder · ${svc.totalPhotos} Photos`;
            } else {
              flipNum.textContent = `${folderCountNum} Project Folders`;
            }
          } else {
            flipNum.hidden = false;
            flipNum.textContent = svc.projects.length > 1
              ? `${svc.projects.length} Featured Builds`
              : "Featured Build";
          }
        }
        if (flipCounter) {
          flipCounter.textContent = svc.hasFolders
            ? "Choose a folder below or tap card for details"
            : "Swipe or tap card for details";
        }
      }
    };

    const resolveFolderPhotoTarget = (sp) => {
      const proj = getOpenProject();
      if (!proj || !proj.photos.length) return 0;
      const len = proj.photos.length;
      const dir = sp >= 0 ? 1 : -1;
      if (photoExplicitTarget !== null && photoExplicitDir === dir) {
        return photoExplicitTarget;
      }
      return wrapPhotoIdx(activePhotoIdx + dir, len);
    };

    const applyPhotoIdleLayout = (scrollThumb) => {
      const svc = getActiveService();
      if (!svc) return;
      const openProj = getOpenProject();
      const ph = openProj
        ? (openProj.photos[activePhotoIdx] || openProj.photos[0])
        : (svc.projects[0] ? { src: svc.projects[0].cover, title: svc.projects[0].title, pos: svc.projects[0].pos } : null);
      if (!ph) return;
      if (flipSlides.length >= 2) {
        syncSlotImage(curSlotIdx, ph, svc.title);
        for (let i = 0; i < 2; i++) {
          const sl = flipSlides[i];
          const im = flipSlideImgs[i];
          const isCur = i === curSlotIdx;
          sl.classList.toggle("is-active", isCur);
          sl.classList.remove("is-stage-visible", "is-incoming-right", "is-incoming-left");
          sl.style.transform = "translate3d(0, 0, 0)";
          sl.style.setProperty("--recede-op", "0");
          if (im) im.style.transform = "translate3d(0, 0, 0) scale(1)";
        }
      } else {
        syncSlotImage(0, ph, svc.title);
      }
      if (flipPhotoTitle) {
        flipPhotoTitle.style.opacity = "1";
        flipPhotoTitle.style.transform = "translate3d(0, 0, 0)";
      }
      syncMobileCardMeta(activePhotoIdx);
      if (openProj) {
        preloadFolderNeighbors(openProj, activePhotoIdx);
        lastActiveThumbIdx = -1;
        syncThumbHighlight(activePhotoIdx, Boolean(scrollThumb));
      }
    };

    const renderPhotoTransition = () => {
      const proj = getOpenProject();
      if (!proj || proj.photos.length < 2 || flipSlides.length < 2) return;
      const absP = Math.max(0, Math.min(1, Math.abs(photoSignedP)));
      if (absP < 0.0005) {
        applyPhotoIdleLayout(false);
        return;
      }
      const dir = photoSignedP >= 0 ? 1 : -1;
      const destIdx = resolveFolderPhotoTarget(photoSignedP);
      const nextSlotIdx = 1 - curSlotIdx;
      const key = `${proj.id}:${destIdx}`;

      if (loadedNextKey !== key) {
        loadedNextKey = key;
        syncSlotImage(nextSlotIdx, proj.photos[destIdx], proj.title);
      }

      const outTx = -dir * absP * 22;
      const outScale = 1 - 0.055 * absP;
      const outDim = absP * 0.36;

      const inTx = dir * (1 - absP) * 100;
      const inImgTx = -dir * (1 - absP) * 26;
      const inImgScale = 1.10 - 0.10 * absP;

      const outSlide = flipSlides[curSlotIdx];
      const outImg = flipSlideImgs[curSlotIdx];
      outSlide.classList.add("is-active", "is-stage-visible");
      outSlide.classList.remove("is-incoming-right", "is-incoming-left");
      outSlide.style.transform = `translate3d(${outTx.toFixed(3)}%, 0, 0) scale(${outScale.toFixed(4)})`;
      outSlide.style.setProperty("--recede-op", outDim.toFixed(4));
      if (outImg) outImg.style.transform = "translate3d(0, 0, 0) scale(1)";

      const inSlide = flipSlides[nextSlotIdx];
      const inImg = flipSlideImgs[nextSlotIdx];
      inSlide.classList.remove("is-active");
      inSlide.classList.add("is-stage-visible");
      inSlide.classList.toggle("is-incoming-right", dir > 0);
      inSlide.classList.toggle("is-incoming-left", dir < 0);
      inSlide.style.transform = `translate3d(${inTx.toFixed(3)}%, 0, 0)`;
      inSlide.style.setProperty("--recede-op", "0");
      if (inImg) {
        inImg.style.transform = `translate3d(${inImgTx.toFixed(3)}%, 0, 0) scale(${inImgScale.toFixed(4)})`;
      }

      const showIncoming = absP >= 0.48;
      const shownIdx = showIncoming ? destIdx : activePhotoIdx;
      syncMobileCardMeta(shownIdx);

      const dist = Math.abs(absP - 0.48);
      const capOp = Math.min(1, 0.12 + (dist / 0.22) * 0.88);
      const capY = showIncoming ? (1 - absP) * 3 : -absP * 3;
      if (flipPhotoTitle) {
        flipPhotoTitle.style.opacity = capOp.toFixed(3);
        flipPhotoTitle.style.transform = `translate3d(0, ${capY.toFixed(2)}px, 0)`;
      }
      syncThumbHighlight(absP >= 0.5 ? destIdx : activePhotoIdx, false);
    };

    const commitFolderPhotoSettle = (destIdx, swappedFromIncoming) => {
      const proj = getOpenProject();
      if (!proj || !proj.photos.length) return;
      stopPhotoLoop();
      if (swappedFromIncoming && flipSlides.length >= 2) {
        curSlotIdx = 1 - curSlotIdx;
      }
      loadedNextKey = "";
      photoSignedP = 0;
      photoSpringVel = 0;
      photoSpringTarget = 0;
      photoExplicitTarget = null;
      photoExplicitDir = 0;
      photoMode = "idle";
      activePhotoIdx = wrapPhotoIdx(destIdx, proj.photos.length);
      applyPhotoIdleLayout(Boolean(swappedFromIncoming));
    };

    const ensurePhotoLoop = () => {
      if (photoMode !== "spring" && photoMode !== "auto") {
        stopPhotoLoop();
        return;
      }
      if (photoRafId === null) {
        photoLastTs = 0;
        photoRafId = requestAnimationFrame(tickPhotoLoop);
      }
    };

    function tickPhotoLoop(ts) {
      photoRafId = null;
      const dtMs = photoLastTs ? Math.min(80, Math.max(1, ts - photoLastTs)) : 16.67;
      photoLastTs = ts;

      if (photoMode === "auto") {
        photoAutoElapsed += dtMs;
        const u = Math.min(1, photoAutoElapsed / SVC_GLIDE_MS);
        photoSignedP = photoAutoDir * easeSvcArchGlide(u);
        if (u >= 1) {
          commitFolderPhotoSettle(resolveFolderPhotoTarget(photoAutoDir), true);
          return;
        }
        renderPhotoTransition();
      } else if (photoMode === "spring") {
        let rem = dtMs / 1000;
        let done = false;
        while (rem > 0 && !done) {
          const step = Math.min(0.008, rem);
          rem -= step;
          const force = SVC_SPRING_K * (photoSpringTarget - photoSignedP) - SVC_SPRING_C * photoSpringVel;
          photoSpringVel += force * step;
          photoSignedP += photoSpringVel * step;
          const reachedFwd = photoSpringTarget === 1 && photoSignedP >= 0.9975 && photoSpringVel >= 0;
          const reachedBack = photoSpringTarget === -1 && photoSignedP <= -0.9975 && photoSpringVel <= 0;
          const settled = Math.abs(photoSpringTarget - photoSignedP) < 0.0025 && Math.abs(photoSpringVel) < 0.035;
          if (reachedFwd || reachedBack || settled) done = true;
        }
        if (done) {
          if (photoSpringTarget !== 0) {
            commitFolderPhotoSettle(resolveFolderPhotoTarget(photoSpringTarget), true);
          } else {
            commitFolderPhotoSettle(activePhotoIdx, false);
          }
          return;
        }
        renderPhotoTransition();
      }
      ensurePhotoLoop();
    }

    const settleInFlightPhoto = () => {
      if (photoMode === "idle") return;
      const proj = getOpenProject();
      if (!proj) {
        stopPhotoLoop();
        photoMode = "idle";
        return;
      }
      const useTarget = Math.abs(photoSignedP) >= 0.48;
      const destIdx = useTarget ? resolveFolderPhotoTarget(photoSignedP) : activePhotoIdx;
      commitFolderPhotoSettle(destIdx, useTarget && loadedNextKey === `${proj.id}:${destIdx}`);
    };

    const glideToFolderPhoto = (targetIdx, preferredDir) => {
      const proj = getOpenProject();
      if (!proj || proj.photos.length < 2) return;
      const cleanIdx = wrapPhotoIdx(targetIdx, proj.photos.length);
      if (flipSlides.length < 2 || reducedMotion.matches) {
        commitFolderPhotoSettle(cleanIdx, false);
        return;
      }
      if (photoMode !== "idle") {
        const curDest = resolveFolderPhotoTarget(photoSignedP);
        if (curDest === cleanIdx) {
          photoSpringTarget = photoSignedP >= 0 ? 1 : -1;
          photoMode = "spring";
          ensurePhotoLoop();
          return;
        }
        settleInFlightPhoto();
      }
      if (cleanIdx === activePhotoIdx) return;
      const dir = preferredDir === 1 || preferredDir === -1
        ? preferredDir
        : (cleanIdx > activePhotoIdx ? 1 : -1);
      photoExplicitTarget = cleanIdx;
      photoExplicitDir = dir;
      photoAutoDir = dir;
      photoAutoElapsed = 0;
      photoSignedP = dir * 0.001;
      photoMode = "auto";
      renderPhotoTransition();
      ensurePhotoLoop();
    };

    function setActiveChip(href, scrollChipIntoView) {
      serviceChips.forEach((c) => {
        const match = c.getAttribute("href") === href;
        c.classList.toggle("is-active", match);
        c.setAttribute("aria-current", match ? "location" : "false");
        if (match && scrollChipIntoView && window.innerWidth <= 767 && typeof c.scrollIntoView === "function") {
          c.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
        }
      });
    }

    function setCardFlipped(flipped) {
      if (!flipCard) return;
      if (flipped) settleInFlightPhoto();
      const wasInFront = flipFront && flipFront.contains(document.activeElement);
      const wasInBack = flipBack && flipBack.contains(document.activeElement);
      isCardFlipped = flipped;
      flipCard.classList.toggle("is-flipped", flipped);
      if (flipFront) {
        flipFront.setAttribute("aria-hidden", flipped ? "true" : "false");
        flipFront.setAttribute("tabindex", flipped ? "-1" : "0");
        flipFront.inert = flipped;
      }
      if (flipBack) {
        flipBack.setAttribute("aria-hidden", flipped ? "false" : "true");
        flipBack.inert = !flipped;
      }
      if (flipped && wasInFront && flipBack) {
        const unflipBtn = flipBack.querySelector("[data-flip-toggle]");
        if (unflipBtn) unflipBtn.focus({ preventScroll: true });
      } else if (!flipped && wasInBack && flipFront) {
        flipFront.focus({ preventScroll: true });
      }
    }

    function buildPhotoCard(ph, serviceTitle, projectTitle, scopeKey, eagerLoad) {
      const fig = document.createElement("figure");
      fig.className = "service-spotlight__card";

      const btn = document.createElement("button");
      btn.className = "gallery-card__trigger";
      btn.type = "button";
      btn.setAttribute("data-lb-src", ph.src);
      btn.setAttribute("data-lb-title", ph.title);
      btn.setAttribute("data-lb-cat", projectTitle || serviceTitle);
      btn.setAttribute("data-lb-project", serviceTitle);
      btn.setAttribute("data-lb-desc", ph.desc || "");
      if (scopeKey) {
        btn.setAttribute("data-lb-scope", scopeKey);
        btn.setAttribute("data-lb-folder-title", projectTitle);
      }

      const imgEl = document.createElement("img");
      imgEl.src = ph.thumb || ph.src;
      imgEl.alt = ph.title;
      imgEl.loading = eagerLoad ? "eager" : "lazy";
      if (ph.pos) imgEl.style.objectPosition = ph.pos;

      const zoom = document.createElement("span");
      zoom.className = "gallery-card__zoom";
      zoom.setAttribute("aria-hidden", "true");
      zoom.innerHTML = ZOOM_ICON_SVG;

      btn.appendChild(imgEl);
      btn.appendChild(zoom);

      const cap = document.createElement("figcaption");
      cap.className = "gallery-card__cap";
      const capTitle = document.createElement("span");
      capTitle.className = "gallery-card__title";
      capTitle.textContent = projectTitle ? (ph.desc || ph.title) : ph.title;
      cap.appendChild(capTitle);
      if (!projectTitle) {
        const capCat = document.createElement("span");
        capCat.className = "gallery-card__cat";
        capCat.textContent = serviceTitle;
        cap.appendChild(capCat);
      }

      fig.appendChild(btn);
      fig.appendChild(cap);
      return fig;
    }

    function renderDesktopFolderDetail(item, projIdx, scrollIntoView, focusTarget) {
      if (!spotlightStage || !spotFolderDetail) return;
      const proj = item.projects[projIdx];
      if (!proj) return;
      if (spotFoldersView) spotFoldersView.hidden = true;
      spotFolderDetail.hidden = false;

      if (folderBackTop) folderBackTop.textContent = `← All ${item.labelPlural}`;
      if (folderBackBottom) folderBackBottom.textContent = `← Back to All ${item.labelPlural}`;
      if (folderCount) folderCount.textContent = `${proj.photos.length} ${proj.photos.length === 1 ? "Photo" : "Photos"}`;
      if (folderServiceLabel) folderServiceLabel.textContent = item.title;
      if (folderTitle) folderTitle.textContent = proj.title;
      if (folderSub) folderSub.textContent = proj.subtitle || "";
      if (folderInquire) {
        folderInquire.href = `contact.html?project=${encodeURIComponent(item.title)}`;
        folderInquire.textContent = "Inquire About Similar";
      }

      let activePillEl = null;
      if (folderSwitcher) {
        folderSwitcher.innerHTML = "";
        const multiProjects = item.projects.map((p, i) => ({ p, i })).filter(({ p }) => p.photos.length > 1);
        if (multiProjects.length > 1) {
          folderSwitcher.hidden = false;
          multiProjects.forEach(({ p, i }) => {
            const pill = document.createElement("button");
            pill.type = "button";
            pill.className = "folder-switch-pill" + (i === projIdx ? " is-active" : "");
            pill.textContent = p.title;
            pill.setAttribute("aria-pressed", i === projIdx ? "true" : "false");
            pill.addEventListener("click", () => openProjectFolder(i, { scrollIntoView: false, updateHash: true, focusTarget: "pill" }));
            if (i === projIdx) activePillEl = pill;
            folderSwitcher.appendChild(pill);
          });
        } else {
          folderSwitcher.hidden = true;
        }
      }

      if (folderPhotosGrid) {
        folderPhotosGrid.classList.toggle("is-pair", proj.photos.length === 2);
        folderPhotosGrid.innerHTML = "";
        const scopeKey = `desktop-folder:${item.id}:${proj.id}`;
        proj.photos.forEach((ph, i) => {
          folderPhotosGrid.appendChild(buildPhotoCard(ph, item.title, proj.title, scopeKey, i < 3));
        });
      }

      if (scrollIntoView && window.innerWidth >= 768) {
        spotFolderDetail.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "start" });
      }
      if (window.innerWidth >= 768) {
        if (focusTarget === "pill" && activePillEl) {
          activePillEl.focus({ preventScroll: true });
        } else if (focusTarget === "back" && folderBackTop) {
          folderBackTop.focus({ preventScroll: true });
        }
      }
      scheduleGeometryRefresh();
    }

    function renderMobileStage(item, scrollToStage) {
      if (!flipStage) return;
      stopPhotoLoop();
      curSlotIdx = 0;
      loadedNextKey = "";
      photoMode = "idle";
      photoSignedP = 0;
      photoSpringVel = 0;
      photoExplicitTarget = null;
      photoExplicitDir = 0;
      setCardFlipped(false);

      const openProj = getOpenProject();
      flipStage.classList.toggle("has-folders", item.hasFolders);
      flipStage.classList.toggle("is-folder-open", Boolean(openProj));

      if (flipBackKicker) flipBackKicker.textContent = item.kicker;
      if (flipBackTitle) flipBackTitle.textContent = item.title;
      if (flipDesc) flipDesc.textContent = item.desc;
      if (flipTags) {
        flipTags.innerHTML = "";
        item.tags.forEach((tag) => {
          const li = document.createElement("li");
          li.textContent = tag;
          flipTags.appendChild(li);
        });
      }
      if (flipInquire) {
        flipInquire.href = item.inquireHref;
        flipInquire.textContent = "Request Quote";
        flipInquire.setAttribute("aria-label", `Request Quote for ${item.title}`);
      }
      if (flipPhotos) {
        flipPhotos.href = item.photosHref;
        flipPhotos.textContent = "See Gallery";
        flipPhotos.setAttribute("aria-label", `See Gallery of ${item.title}`);
      }

      if (openProj) {
        /* Mobile State 2: Dedicated Open Project Folder (folder-scoped swipe + thumbs + full lazy grid) */
        if (mobileFolderBar) mobileFolderBar.hidden = false;
        if (mobileFolderBackLabel) mobileFolderBackLabel.textContent = `All ${item.labelPlural}`;
        if (mobileFolderCount) mobileFolderCount.textContent = `${openProj.photos.length} Photos`;
        if (flipZoomBtn) flipZoomBtn.hidden = false;
        if (mobileFoldersWrap) mobileFoldersWrap.hidden = true;

        if (flipThumbs) {
          flipThumbs.innerHTML = "";
          if (openProj.photos.length > 1) {
            flipThumbs.hidden = false;
            openProj.photos.forEach((ph, pIdx) => {
              const tBtn = document.createElement("button");
              tBtn.type = "button";
              tBtn.className = "service-flip__thumb" + (pIdx === activePhotoIdx ? " is-active" : "");
              tBtn.setAttribute("aria-label", `View photo ${pIdx + 1}: ${ph.title}`);
              tBtn.setAttribute("aria-pressed", pIdx === activePhotoIdx ? "true" : "false");
              const tImg = document.createElement("img");
              tImg.src = ph.thumb || ph.src;
              tImg.alt = "";
              tImg.loading = pIdx < 4 ? "eager" : "lazy";
              tBtn.appendChild(tImg);
              tBtn.addEventListener("click", () => {
                if (isCardFlipped) {
                  setCardFlipped(false);
                  commitFolderPhotoSettle(pIdx, false);
                } else {
                  glideToFolderPhoto(pIdx);
                }
              });
              flipThumbs.appendChild(tBtn);
            });
          } else {
            flipThumbs.hidden = true;
          }
        }

        if (mobileFolderGallery && mobileFolderPhotosGrid) {
          mobileFolderGallery.hidden = false;
          if (mobileFolderGalleryTitle) {
            mobileFolderGalleryTitle.textContent = `All ${openProj.photos.length} Photos`;
          }
          mobileFolderPhotosGrid.innerHTML = "";
          const scopeKey = `mobile-folder:${item.id}:${openProj.id}`;
          openProj.photos.forEach((ph, pIdx) => {
            const fig = document.createElement("figure");
            fig.className = "mobile-folder-photo";
            const btn = document.createElement("button");
            btn.className = "gallery-card__trigger";
            btn.type = "button";
            btn.setAttribute("data-lb-src", ph.src);
            btn.setAttribute("data-lb-title", ph.title);
            btn.setAttribute("data-lb-cat", openProj.title);
            btn.setAttribute("data-lb-project", item.title);
            btn.setAttribute("data-lb-desc", ph.desc || openProj.subtitle || "");
            btn.setAttribute("data-lb-scope", scopeKey);
            btn.setAttribute("data-lb-folder-title", openProj.title);
            btn.setAttribute("data-mobile-folder-photo-idx", String(pIdx));

            const imgEl = document.createElement("img");
            imgEl.src = ph.thumb || ph.src;
            imgEl.alt = ph.title;
            imgEl.loading = pIdx < 2 ? "eager" : "lazy";
            if (ph.pos) imgEl.style.objectPosition = ph.pos;

            const zoom = document.createElement("span");
            zoom.className = "gallery-card__zoom";
            zoom.setAttribute("aria-hidden", "true");
            zoom.innerHTML = ZOOM_ICON_SVG;

            btn.appendChild(imgEl);
            btn.appendChild(zoom);

            const cap = document.createElement("figcaption");
            cap.className = "mobile-folder-photo__cap";
            cap.textContent = ph.title;

            fig.appendChild(btn);
            fig.appendChild(cap);
            mobileFolderPhotosGrid.appendChild(fig);
          });
        }

        if (flipPrev) flipPrev.setAttribute("aria-label", "Previous photo in project");
        if (flipNext) flipNext.setAttribute("aria-label", "Next photo in project");
      } else {
        /* Mobile State 1: Service Overview Card + Individual Project Folders Grid */
        if (mobileFolderBar) mobileFolderBar.hidden = true;
        if (flipZoomBtn) flipZoomBtn.hidden = true;
        if (flipThumbs) {
          flipThumbs.innerHTML = "";
          flipThumbs.hidden = true;
        }
        if (mobileFolderGallery) mobileFolderGallery.hidden = true;
        if (mobileFolderPhotosGrid) mobileFolderPhotosGrid.innerHTML = "";

        if (mobileFoldersWrap && mobileFoldersGrid) {
          if (item.hasFolders || item.projects.length > 1) {
            mobileFoldersWrap.hidden = false;
            if (mobileFoldersTitle) {
              mobileFoldersTitle.textContent = item.hasFolders
                ? `${item.labelPlural}`
                : `Featured ${item.title}`;
            }
            if (mobileFoldersHint) {
              mobileFoldersHint.textContent = item.hasFolders
                ? "Tap a folder for all photos"
                : "Tap any photo to zoom";
            }
            mobileFoldersGrid.innerHTML = "";
            item.projects.forEach((proj, pIdx) => {
              const isFolder = proj.photos.length > 1;
              const btn = document.createElement("button");
              btn.type = "button";
              btn.className = isFolder ? "mobile-folder-card is-folder" : "mobile-folder-card";
              btn.setAttribute("data-mobile-project-folder", proj.id);

              if (!isFolder) {
                const ph = proj.photos[0];
                btn.setAttribute("data-lb-src", ph.src);
                btn.setAttribute("data-lb-title", ph.title);
                btn.setAttribute("data-lb-cat", item.title);
                btn.setAttribute("data-lb-project", item.title);
                btn.setAttribute("data-lb-desc", ph.desc || item.desc);
                btn.setAttribute("data-lb-scope", `mobile-single:${item.id}`);
              } else {
                btn.addEventListener("click", () => {
                  openProjectFolder(pIdx, { scrollIntoView: true, updateHash: true });
                });
              }

              const inner = document.createElement("span");
              inner.className = "mobile-folder-card__inner";

              const media = document.createElement("span");
              media.className = "mobile-folder-card__media";
              const imgEl = document.createElement("img");
              imgEl.src = proj.coverSm || proj.cover;
              imgEl.alt = proj.title;
              imgEl.loading = pIdx < 2 ? "eager" : "lazy";
              if (proj.pos) imgEl.style.objectPosition = proj.pos;
              media.appendChild(imgEl);

              if (isFolder) {
                const countBadge = document.createElement("span");
                countBadge.className = "mobile-folder-card__count tabular-nums";
                countBadge.textContent = `${proj.photos.length} Photos`;
                media.appendChild(countBadge);
              }

              const body = document.createElement("span");
              body.className = "mobile-folder-card__body";
              const titleEl = document.createElement("span");
              titleEl.className = "mobile-folder-card__title";
              titleEl.textContent = proj.title;
              const ctaEl = document.createElement("span");
              ctaEl.className = "mobile-folder-card__cta";
              ctaEl.textContent = isFolder ? "Open Folder →" : "Inspect Photo →";
              body.appendChild(titleEl);
              body.appendChild(ctaEl);

              inner.appendChild(media);
              inner.appendChild(body);
              btn.appendChild(inner);
              mobileFoldersGrid.appendChild(btn);
            });
          } else {
            mobileFoldersWrap.hidden = true;
            mobileFoldersGrid.innerHTML = "";
          }
        }

        if (flipPrev) flipPrev.setAttribute("aria-label", "Previous service");
        if (flipNext) flipNext.setAttribute("aria-label", "Next service");
      }

      applyPhotoIdleLayout(false);
      if (scrollToStage && window.innerWidth <= 767) {
        const y = flipStage.getBoundingClientRect().top + window.scrollY - 82;
        window.scrollTo({ top: Math.max(0, y), behavior: reducedMotion.matches ? "auto" : "smooth" });
      }
      scheduleGeometryRefresh();
    }

    function openProjectFolder(projIdx, opts) {
      const options = opts || {};
      const item = getActiveService();
      if (!item || !item.projects[projIdx]) return;
      const wasOpen = openFolderIdx !== null;
      openFolderIdx = projIdx;
      activePhotoIdx = 0;
      const proj = item.projects[projIdx];
      renderDesktopFolderDetail(item, projIdx, Boolean(options.scrollIntoView), options.focusTarget || null);
      renderMobileStage(item, Boolean(options.scrollIntoView));
      if (options.updateHash && window.history) {
        const nextHash = `#${item.id}/${proj.id}`;
        if (!wasOpen && typeof window.history.pushState === "function") {
          window.history.pushState({ svcId: item.id, folderId: proj.id }, "", nextHash);
        } else if (typeof window.history.replaceState === "function") {
          window.history.replaceState({ svcId: item.id, folderId: proj.id }, "", nextHash);
        }
      }
    }

    function closeProjectFolder(opts) {
      const options = opts || {};
      const item = getActiveService();
      if (!item) return;
      const closedProj = openFolderIdx !== null && item.projects[openFolderIdx] ? item.projects[openFolderIdx] : null;
      openFolderIdx = null;
      activePhotoIdx = 0;
      if (spotFoldersView) spotFoldersView.hidden = false;
      if (spotFolderDetail) spotFolderDetail.hidden = true;
      renderMobileStage(item, false);
      if (options.updateHash && window.history && typeof window.history.replaceState === "function") {
        window.history.replaceState({ svcId: item.id, folderId: "" }, "", `#${item.id}`);
      }
      if (options.scrollIntoView && window.innerWidth >= 768 && spotFoldersView) {
        spotFoldersView.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "nearest" });
      }
      if (options.restoreFocus && closedProj) {
        if (window.innerWidth >= 768 && spotGallery) {
          const cardBtn = spotGallery.querySelector(`[data-project-folder="${closedProj.id}"]`);
          if (cardBtn) cardBtn.focus({ preventScroll: true });
        } else if (window.innerWidth <= 767 && mobileFoldersGrid) {
          const mobBtn = mobileFoldersGrid.querySelector(`[data-mobile-project-folder="${closedProj.id}"]`);
          if (mobBtn) mobBtn.focus({ preventScroll: true });
        }
      }
      scheduleGeometryRefresh();
    }

    function renderServiceView(idx, opts) {
      if (!serviceData.length) return;
      const options = opts || {};
      activeServiceIdx = wrapServiceIdx(idx);
      const item = serviceData[activeServiceIdx];
      openFolderIdx = null;
      activePhotoIdx = 0;
      const leadProj = item.projects[0];

      /* 1. Desktop Focused Service Spotlight + Individual Project Folders Grid */
      if (spotlightStage && leadProj) {
        if (spotImg) {
          spotImg.src = leadProj.cover;
          spotImg.alt = leadProj.title || item.title;
          spotImg.style.objectPosition = leadProj.pos || "center center";
        }
        if (spotLeadPill) {
          if (leadProj.photos.length > 1) {
            spotLeadPill.hidden = false;
            spotLeadPill.innerHTML = `${FOLDER_ICON_SVG}<span>${leadProj.title} · ${leadProj.photos.length} Photos</span>`;
          } else {
            spotLeadPill.hidden = true;
            spotLeadPill.textContent = "";
          }
        }
        if (spotLeadTrigger) {
          spotLeadTrigger.setAttribute(
            "aria-label",
            leadProj.photos.length > 1
              ? `Open ${leadProj.title} folder (${leadProj.photos.length} photos)`
              : `Inspect ${leadProj.title || item.title} full-screen`
          );
        }
        if (spotKicker) spotKicker.textContent = item.kicker;
        if (spotTitle) spotTitle.textContent = item.title;
        if (spotDesc) spotDesc.textContent = item.desc;
        if (spotTags) {
          spotTags.innerHTML = "";
          item.tags.forEach((tag) => {
            const li = document.createElement("li");
            li.textContent = tag;
            spotTags.appendChild(li);
          });
        }
        if (spotInquire) {
          spotInquire.href = item.inquireHref;
          spotInquire.textContent = item.inquireText;
        }
        if (spotFoldersView) spotFoldersView.hidden = false;
        if (spotFolderDetail) spotFolderDetail.hidden = true;

        if (spotGalleryHead) {
          if (item.hasFolders) {
            const multiCount = item.projects.filter((p) => p.photos.length > 1).length;
            const singleCount = item.projects.length - multiCount;
            if (singleCount > 0) {
              spotGalleryHead.textContent = `${item.title} — ${multiCount} Project Folder & ${singleCount} Featured Build`;
            } else if (multiCount === 1) {
              spotGalleryHead.textContent = `${item.title} — 1 Project Folder (${item.totalPhotos} Photos)`;
            } else {
              spotGalleryHead.textContent = `${item.title} — ${multiCount} Project Folders`;
            }
          } else {
            const buildWord = item.projects.length === 1 ? "Featured Build" : "Featured Builds";
            spotGalleryHead.textContent = `${item.title} — ${item.projects.length} ${buildWord}`;
          }
        }
        if (spotGalleryNote) {
          spotGalleryNote.textContent = item.hasFolders
            ? "Select any project folder to browse all photos"
            : "Select any photo to inspect full-screen";
        }
        if (spotGallery) {
          spotGallery.classList.toggle("is-pair", item.projects.length === 2);
          spotGallery.classList.toggle("is-single", item.projects.length === 1);
          spotGallery.innerHTML = "";
          const singleScope = `desktop-single:${item.id}`;
          item.projects.forEach((proj, pIdx) => {
            if (proj.photos.length > 1) {
              const cardBtn = document.createElement("button");
              cardBtn.type = "button";
              cardBtn.className = "project-folder-card";
              cardBtn.setAttribute("data-project-folder", proj.id);

              const inner = document.createElement("span");
              inner.className = "project-folder-card__inner";

              const media = document.createElement("span");
              media.className = "project-folder-card__media";
              const imgEl = document.createElement("img");
              imgEl.src = proj.coverSm || proj.cover;
              imgEl.alt = proj.title;
              imgEl.loading = pIdx < 3 ? "eager" : "lazy";
              if (proj.pos) imgEl.style.objectPosition = proj.pos;

              const badge = document.createElement("span");
              badge.className = "project-folder-card__count tabular-nums";
              badge.innerHTML = `${FOLDER_ICON_SVG}<span>${proj.photos.length} Photos</span>`;

              media.appendChild(imgEl);
              media.appendChild(badge);

              const body = document.createElement("span");
              body.className = "project-folder-card__body";
              const titleEl = document.createElement("span");
              titleEl.className = "project-folder-card__title";
              titleEl.textContent = proj.title;
              const subEl = document.createElement("span");
              subEl.className = "project-folder-card__sub";
              subEl.textContent = proj.subtitle || "";
              const ctaEl = document.createElement("span");
              ctaEl.className = "project-folder-card__cta";
              ctaEl.innerHTML = `<span>Open Folder</span>${ARROW_ICON_SVG}`;

              body.appendChild(titleEl);
              if (proj.subtitle) body.appendChild(subEl);
              body.appendChild(ctaEl);

              inner.appendChild(media);
              inner.appendChild(body);
              cardBtn.appendChild(inner);

              cardBtn.addEventListener("click", () => {
                openProjectFolder(pIdx, { scrollIntoView: true, updateHash: true, focusTarget: "back" });
              });
              spotGallery.appendChild(cardBtn);
            } else {
              spotGallery.appendChild(buildPhotoCard(proj.photos[0], item.title, "", singleScope, true));
            }
          });
        }
        if (spotPrev) {
          const prevItem = serviceData[(activeServiceIdx - 1 + serviceData.length) % serviceData.length];
          spotPrev.textContent = `← ${prevItem.title}`;
        }
        if (spotNext) {
          const nextItem = serviceData[(activeServiceIdx + 1) % serviceData.length];
          spotNext.textContent = `${nextItem.title} →`;
        }
      }

      /* 2. Mobile Interactive Project Folders & 3D Flip Stage */
      renderMobileStage(item, false);

      setActiveChip("#" + item.id, Boolean(options.scrollChip));

      /* Optional deep-link directly into a named project folder (e.g. #kitchens/warm-white-oak-kitchen) */
      if (options.openFolderId) {
        const matchFolderIdx = item.projects.findIndex((p) => p.id === options.openFolderId);
        if (matchFolderIdx >= 0 && item.projects[matchFolderIdx].photos.length > 1) {
          openProjectFolder(matchFolderIdx, { scrollIntoView: false, updateHash: false });
        }
      }

      if (options.updateHash && window.history && typeof window.history.replaceState === "function") {
        window.history.replaceState(null, "", "#" + item.id);
      }
      if (options.scrollTop && window.scrollY > 220) {
        window.scrollTo({ top: 0, behavior: reducedMotion.matches ? "auto" : "smooth" });
      }
      scheduleGeometryRefresh();
    }

    function parseServiceHash() {
      const raw = (window.location.hash || "").replace(/^#/, "");
      if (!raw) return { svcId: "", folderId: "" };
      const parts = raw.split("/");
      return { svcId: parts[0] || "", folderId: parts[1] || "" };
    }

    if (serviceData.length) {
      const { svcId, folderId } = parseServiceHash();
      const initIdx = svcId ? serviceData.findIndex((s) => s.id === svcId) : 0;
      renderServiceView(initIdx >= 0 ? initIdx : 0, {
        scrollChip: initIdx > 0,
        openFolderId: folderId,
      });

      if (spotLeadTrigger) {
        spotLeadTrigger.removeAttribute("data-lb-src");
        spotLeadTrigger.addEventListener("click", () => {
          const svc = getActiveService();
          if (svc && svc.projects[0] && svc.projects[0].photos.length > 1) {
            openProjectFolder(0, { scrollIntoView: true, updateHash: true, focusTarget: "back" });
            return;
          }
          const firstCardTrigger = spotGallery ? spotGallery.querySelector("[data-lb-src]") : null;
          if (firstCardTrigger) firstCardTrigger.click();
        });
      }
      if (folderBackTop) {
        folderBackTop.addEventListener("click", () => closeProjectFolder({ updateHash: true, scrollIntoView: true, restoreFocus: true }));
      }
      if (folderBackBottom) {
        folderBackBottom.addEventListener("click", () => closeProjectFolder({ updateHash: true, scrollIntoView: true, restoreFocus: true }));
      }
      if (spotPrev) {
        spotPrev.addEventListener("click", () => renderServiceView(activeServiceIdx - 1, { scrollChip: true, updateHash: true, scrollTop: true }));
      }
      if (spotNext) {
        spotNext.addEventListener("click", () => renderServiceView(activeServiceIdx + 1, { scrollChip: true, updateHash: true, scrollTop: true }));
      }

      if (flipStage) {
        if (mobileFolderBack) {
          mobileFolderBack.addEventListener("click", () => closeProjectFolder({ updateHash: true, restoreFocus: true }));
        }
        if (flipZoomBtn) {
          flipZoomBtn.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (!mobileFolderPhotosGrid) return;
            const targetBtn = mobileFolderPhotosGrid.querySelector(`[data-mobile-folder-photo-idx="${activePhotoIdx}"]`);
            if (targetBtn) targetBtn.click();
          });
        }

        flipStage.querySelectorAll("[data-flip-toggle]").forEach((el) => {
          el.addEventListener("click", (e) => {
            if (e.target && e.target.closest && e.target.closest("[data-flip-zoom]")) return;
            e.preventDefault();
            if (performance.now() < suppressFlipClickUntil) return;
            setCardFlipped(!isCardFlipped);
          });
          if (el.getAttribute("role") === "button") {
            el.addEventListener("keydown", (e) => {
              if (e.target && e.target.closest && e.target.closest("button, a, [data-flip-zoom]")) return;
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setCardFlipped(!isCardFlipped);
              } else if (!isCardFlipped && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
                e.preventDefault();
                const dir = e.key === "ArrowRight" ? 1 : -1;
                const openProj = getOpenProject();
                if (openProj && openProj.photos.length > 1) {
                  glideToFolderPhoto(activePhotoIdx + dir, dir);
                } else {
                  renderServiceView(activeServiceIdx + dir, { scrollChip: true, updateHash: true });
                }
              }
            });
          }
        });

        if (flipPrev) {
          flipPrev.addEventListener("click", () => {
            const openProj = getOpenProject();
            if (openProj && openProj.photos.length > 1) {
              if (isCardFlipped) setCardFlipped(false);
              glideToFolderPhoto(activePhotoIdx - 1, -1);
            } else {
              renderServiceView(activeServiceIdx - 1, { scrollChip: true, updateHash: true });
            }
          });
        }
        if (flipNext) {
          flipNext.addEventListener("click", () => {
            const openProj = getOpenProject();
            if (openProj && openProj.photos.length > 1) {
              if (isCardFlipped) setCardFlipped(false);
              glideToFolderPhoto(activePhotoIdx + 1, 1);
            } else {
              renderServiceView(activeServiceIdx + 1, { scrollChip: true, updateHash: true });
            }
          });
        }

        if (flipCard) {
          let pTracking = false;
          let pIsFolderDrag = false;
          let pLock = null;
          let pStartX = 0;
          let pStartY = 0;
          let pAnchorSignedP = 0;
          let pStageW = 360;
          let pCaughtInFlight = false;
          const pVelSamples = [];

          const recordPhotoVel = (sp) => {
            const now = performance.now();
            pVelSamples.push({ t: now, p: sp });
            while (pVelSamples.length > 6 || (pVelSamples.length > 2 && now - pVelSamples[0].t > 100)) {
              pVelSamples.shift();
            }
          };

          const computePhotoReleaseVel = () => {
            if (pVelSamples.length < 2) return 0;
            const first = pVelSamples[0];
            const last = pVelSamples[pVelSamples.length - 1];
            const dtSec = (last.t - first.t) / 1000;
            if (dtSec <= 0.004) return 0;
            return Math.max(-6.5, Math.min(6.5, (last.p - first.p) / dtSec));
          };

          const releasePhotoSpring = (vel) => {
            const proj = getOpenProject();
            if (!proj) return;
            if (reducedMotion.matches) {
              if (photoSignedP > 0.22 || vel > 1.2) {
                const destIdx = resolveFolderPhotoTarget(1);
                commitFolderPhotoSettle(destIdx, loadedNextKey === `${proj.id}:${destIdx}`);
              } else if (photoSignedP < -0.22 || vel < -1.2) {
                const destIdx = resolveFolderPhotoTarget(-1);
                commitFolderPhotoSettle(destIdx, loadedNextKey === `${proj.id}:${destIdx}`);
              } else {
                commitFolderPhotoSettle(activePhotoIdx, false);
              }
              return;
            }
            let target = 0;
            if (photoSignedP > 0.20 || (vel > 0.85 && photoSignedP > 0.03) || vel > 1.55) {
              target = 1;
            } else if (photoSignedP < -0.20 || (vel < -0.85 && photoSignedP < -0.03) || vel < -1.55) {
              target = -1;
            }
            photoSpringTarget = target;
            photoSpringVel = vel;
            photoMode = "spring";
            ensurePhotoLoop();
          };

          flipCard.addEventListener("touchstart", (e) => {
            if (!e.touches || e.touches.length !== 1) return;
            const t = e.touches[0];
            pTracking = true;
            pLock = null;
            pStartX = t.clientX;
            pStartY = t.clientY;
            pVelSamples.length = 0;

            const openProj = getOpenProject();
            pIsFolderDrag = Boolean(!isCardFlipped && openProj && openProj.photos.length > 1 && flipSlides.length >= 2 && window.innerWidth <= 767);
            if (!pIsFolderDrag) return;

            preloadFolderNeighbors(openProj, activePhotoIdx);
            pStageW = Math.max(220, flipCard.clientWidth || window.innerWidth || 360);
            pCaughtInFlight = photoMode === "auto" || photoMode === "spring";
            if (pCaughtInFlight) {
              stopPhotoLoop();
              pAnchorSignedP = photoSignedP;
              photoMode = "dragging";
              suppressFlipClickUntil = performance.now() + 360;
            } else {
              pAnchorSignedP = 0;
            }
            recordPhotoVel(pAnchorSignedP);
          }, { passive: true });

          flipCard.addEventListener("touchmove", (e) => {
            if (!pTracking || !pIsFolderDrag || !e.touches || !e.touches.length) return;
            const t = e.touches[0];
            const dx = t.clientX - pStartX;
            const dy = t.clientY - pStartY;

            if (pLock === null) {
              if (Math.hypot(dx, dy) < 8) return;
              if (Math.abs(dx) > Math.abs(dy) * 1.1) {
                pLock = "x";
                stopPhotoLoop();
                photoMode = "dragging";
                suppressFlipClickUntil = performance.now() + 450;
              } else {
                pLock = "y";
                pTracking = false;
                if (pCaughtInFlight) {
                  pCaughtInFlight = false;
                  releasePhotoSpring(0);
                }
                return;
              }
            }

            if (pLock === "x") {
              if (e.cancelable) e.preventDefault();
              const nextSp = Math.max(-1, Math.min(1, pAnchorSignedP - dx / pStageW));
              if (photoExplicitTarget !== null && nextSp !== 0 && Math.sign(nextSp) !== photoExplicitDir) {
                photoExplicitTarget = null;
                photoExplicitDir = 0;
              }
              photoSignedP = nextSp;
              recordPhotoVel(photoSignedP);
              renderPhotoTransition();
            }
          }, { passive: false });

          const finishFlipTouch = (e) => {
            if (!pTracking) return;
            const wasFolderDrag = pIsFolderDrag;
            const wasLockedX = pLock === "x";
            const wasCaught = pCaughtInFlight;
            pTracking = false;
            pIsFolderDrag = false;
            pLock = null;
            pCaughtInFlight = false;

            if (wasFolderDrag) {
              if (wasLockedX || wasCaught) {
                suppressFlipClickUntil = performance.now() + 360;
                releasePhotoSpring(wasLockedX ? computePhotoReleaseVel() : 0);
              }
              return;
            }

            if (!e.changedTouches || !e.changedTouches.length) return;
            const dx = e.changedTouches[0].clientX - pStartX;
            const dy = e.changedTouches[0].clientY - pStartY;
            if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.25) {
              suppressFlipClickUntil = performance.now() + 360;
              renderServiceView(dx < 0 ? activeServiceIdx + 1 : activeServiceIdx - 1, { scrollChip: true, updateHash: true });
            }
          };

          flipCard.addEventListener("touchend", finishFlipTouch, { passive: true });
          flipCard.addEventListener("touchcancel", finishFlipTouch, { passive: true });
        }
      }

      serviceChips.forEach((chip, idx) => {
        chip.addEventListener("click", (e) => {
          e.preventDefault();
          renderServiceView(idx, { scrollChip: true, updateHash: true });
        });
      });

      /* Sync service + open folder state on Browser Back/Forward and #anchor clicks */
      function syncFromLocationHash() {
        const parsed = parseServiceHash();
        const targetIdx = parsed.svcId
          ? serviceData.findIndex((s) => s.id === parsed.svcId)
          : activeServiceIdx;
        const resolvedIdx = targetIdx >= 0 ? targetIdx : 0;
        const targetSvc = serviceData[resolvedIdx];
        const targetFolderIdx = parsed.folderId && targetSvc
          ? targetSvc.projects.findIndex((p) => p.id === parsed.folderId && p.photos.length > 1)
          : -1;
        const desiredFolderIdx = targetFolderIdx >= 0 ? targetFolderIdx : null;

        if (resolvedIdx === activeServiceIdx) {
          if (desiredFolderIdx === openFolderIdx) return;
          if (desiredFolderIdx === null) {
            closeProjectFolder({ updateHash: false, scrollIntoView: false, restoreFocus: true });
          } else {
            openProjectFolder(desiredFolderIdx, { scrollIntoView: false, updateHash: false, focusTarget: "back" });
          }
          return;
        }
        renderServiceView(resolvedIdx, {
          scrollChip: true,
          scrollTop: !parsed.folderId,
          openFolderId: parsed.folderId,
        });
      }
      window.addEventListener("popstate", syncFromLocationHash);
      window.addEventListener("hashchange", syncFromLocationHash);
    }
  }

  /* ========================================================================
     7. GALLERY CATEGORY FILTERS + URL DEEP LINK (?cat=...)
     ======================================================================== */
  const galleryGrid = document.querySelector("[data-gallery-grid]");
  const filterBtns = Array.from(document.querySelectorAll("[data-gallery-filter]"));
  const galleryStatus = document.querySelector("[data-gallery-status]");
  const galleryCards = galleryGrid ? Array.from(galleryGrid.querySelectorAll("[data-gallery-card]")) : [];

  function applyFilter(cat) {
    if (!galleryGrid) return;
    const isAll = !cat || cat === "all";
    galleryGrid.classList.toggle("is-filtered", !isAll);
    let shown = 0;
    galleryCards.forEach((card) => {
      const match = isAll || card.getAttribute("data-cat") === cat;
      card.classList.toggle("is-hidden", !match);
      if (match) shown++;
    });
    filterBtns.forEach((btn) => {
      const on = btn.getAttribute("data-gallery-filter") === (cat || "all");
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    if (galleryStatus) {
      galleryStatus.textContent = `Showing ${shown} of ${galleryCards.length} projects`;
    }
    scheduleGeometryRefresh();
  }

  if (filterBtns.length && galleryGrid) {
    filterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        applyFilter(btn.getAttribute("data-gallery-filter"));
        if (window.innerWidth <= 767 && typeof btn.scrollIntoView === "function") {
          btn.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
        }
      });
    });
    const initCat = new URLSearchParams(window.location.search).get("cat");
    if (initCat && filterBtns.some((b) => b.getAttribute("data-gallery-filter") === initCat)) {
      applyFilter(initCat);
    }
  }

  /* ========================================================================
     8. FULL-SCREEN KEYBOARD & SWIPE LIGHTBOX
     ======================================================================== */
  const lb = document.getElementById("lightbox");
  if (lb) {
    const lbImg = lb.querySelector("[data-lb-img]");
    const lbCat = lb.querySelector("[data-lb-cat]");
    const lbTitle = lb.querySelector("[data-lb-title]");
    const lbDesc = lb.querySelector("[data-lb-desc]");
    const lbCounter = lb.querySelector("[data-lb-counter]");
    const lbCta = lb.querySelector("[data-lb-cta]");
    const lbClose = lb.querySelector("[data-lb-close]");
    const lbPrevs = Array.from(lb.querySelectorAll("[data-lb-prev]"));
    const lbNexts = Array.from(lb.querySelectorAll("[data-lb-next]"));

    let items = [];
    let activeIdx = 0;
    let lbFocusReturn = null;
    let lbTouchX = 0;

    function collectVisibleTriggers(scope) {
      return Array.from(document.querySelectorAll("[data-lb-src]")).filter((el) => {
        const elScope = el.getAttribute("data-lb-scope") || "";
        if (scope) return elScope === scope;
        if (elScope) return false;
        const card = el.closest("[data-gallery-card]");
        return !card || !card.classList.contains("is-hidden");
      });
    }

    function renderLb(idx) {
      if (!items.length) return;
      activeIdx = (idx + items.length) % items.length;
      const el = items[activeIdx];
      const src = el.getAttribute("data-lb-src") || "";
      const title = el.getAttribute("data-lb-title") || "";
      const cat = el.getAttribute("data-lb-cat") || "";
      const desc = el.getAttribute("data-lb-desc") || "";
      const proj = el.getAttribute("data-lb-project") || cat;
      const folderTitle = el.getAttribute("data-lb-folder-title") || "";

      if (lbImg) {
        lbImg.src = src;
        lbImg.alt = title;
      }
      if (lbCat) lbCat.textContent = cat;
      if (lbTitle) lbTitle.textContent = title;
      if (lbDesc) {
        const normTitle = title.trim().toLowerCase();
        const normDesc = desc.trim().toLowerCase();
        const hideDesc = !normDesc || normDesc === normTitle;
        lbDesc.textContent = hideDesc ? "" : desc;
        lbDesc.hidden = hideDesc;
      }
      if (lbCounter) {
        lbCounter.textContent = folderTitle
          ? `Photo ${activeIdx + 1} of ${items.length} · ${folderTitle}`
          : `${String(activeIdx + 1).padStart(2, "0")} / ${String(items.length).padStart(2, "0")}`;
      }
      if (lbCta) lbCta.href = `contact.html?project=${encodeURIComponent(proj)}`;
    }

    function openLb(trigger) {
      const scope = trigger.getAttribute("data-lb-scope") || "";
      items = collectVisibleTriggers(scope);
      const idx = Math.max(0, items.indexOf(trigger));
      lbFocusReturn = document.activeElement;
      lb.hidden = false;
      document.body.classList.add("is-locked");
      requestEnvSync();
      renderLb(idx);
      if (lbClose) lbClose.focus();
    }

    function closeLb() {
      if (lb.hidden) return;
      lb.hidden = true;
      document.body.classList.remove("is-locked");
      requestEnvSync();
      if (lbFocusReturn && typeof lbFocusReturn.focus === "function") lbFocusReturn.focus();
    }

    document.addEventListener("click", (e) => {
      const trigger = e.target.closest("[data-lb-src]");
      if (trigger) {
        e.preventDefault();
        openLb(trigger);
      }
    });

    if (lbClose) lbClose.addEventListener("click", closeLb);
    lbPrevs.forEach((btn) => btn.addEventListener("click", () => renderLb(activeIdx - 1)));
    lbNexts.forEach((btn) => btn.addEventListener("click", () => renderLb(activeIdx + 1)));

    lb.addEventListener("click", (e) => {
      if (e.target === lb) closeLb();
    });

    lb.addEventListener("touchstart", (e) => {
      if (e.touches.length) lbTouchX = e.touches[0].clientX;
    }, { passive: true });
    lb.addEventListener("touchend", (e) => {
      if (!e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - lbTouchX;
      if (Math.abs(dx) > 48) renderLb(dx < 0 ? activeIdx + 1 : activeIdx - 1);
    }, { passive: true });

    document.addEventListener("keydown", (e) => {
      if (lb.hidden) return;
      if (e.key === "Escape") closeLb();
      else if (e.key === "ArrowRight") renderLb(activeIdx + 1);
      else if (e.key === "ArrowLeft") renderLb(activeIdx - 1);
    });
  }

  /* ========================================================================
     9. HONEST QUOTE / CONTACT FORM (URL ?project= prefill, mailto + copy)
     ======================================================================== */
  const form = document.getElementById("quoteForm");
  const toast = document.getElementById("siteToast");
  let toastTimer = null;

  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 3600);
  }

  if (form) {
    const chips = Array.from(form.querySelectorAll("[data-room-chip]"));
    const errorBox = document.getElementById("formError");
    const copyBtn = document.getElementById("copyBriefBtn");

    chips.forEach((chip) => {
      chip.addEventListener("click", () => {
        const on = chip.getAttribute("aria-pressed") === "true";
        chip.setAttribute("aria-pressed", on ? "false" : "true");
      });
    });

    const preProject = new URLSearchParams(window.location.search).get("project");
    if (preProject) {
      const needle = preProject.toLowerCase();
      chips.forEach((chip) => {
        const val = (chip.getAttribute("data-room-chip") || "").toLowerCase();
        if (val.includes(needle) || needle.includes(val.split(" ")[0])) {
          chip.setAttribute("aria-pressed", "true");
        }
      });
    }

    function buildSummary() {
      const name = (form.querySelector("#qName")?.value || "").trim();
      const email = (form.querySelector("#qEmail")?.value || "").trim();
      const phone = (form.querySelector("#qPhone")?.value || "").trim();
      const town = (form.querySelector("#qTown")?.value || "").trim();
      const notes = (form.querySelector("#qMessage")?.value || "").trim();
      const selected = chips
        .filter((c) => c.getAttribute("aria-pressed") === "true")
        .map((c) => c.getAttribute("data-room-chip"));

      return {
        name,
        email,
        phone,
        town,
        notes,
        selected,
        subject: `Project Inquiry${selected.length ? " — " + selected.join(", ") : ""} (${name || "Website Visitor"})`,
        body: [
          `Name: ${name || "(not provided)"}`,
          `Email: ${email || "(not provided)"}`,
          `Phone: ${phone || "(not provided)"}`,
          `Location / Town: ${town || "(not provided)"}`,
          `Project Type: ${selected.length ? selected.join(", ") : "(not specified)"}`,
          "",
          "Project Details:",
          notes || "(not provided)",
        ].join("\n"),
      };
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const data = buildSummary();
      if (!data.name || !data.email || !data.email.includes("@")) {
        if (errorBox) {
          errorBox.textContent = "Please enter your name and a valid email address so KH Woodworks can reply.";
          errorBox.hidden = false;
        }
        return;
      }
      if (errorBox) errorBox.hidden = true;
      const mailto = `mailto:khwoodworksco@gmail.com?subject=${encodeURIComponent(data.subject)}&body=${encodeURIComponent(data.body)}`;
      window.location.href = mailto;
      showToast("Opening your email app with your project inquiry ready to send.");
    });

    if (copyBtn) {
      copyBtn.addEventListener("click", () => {
        const data = buildSummary();
        const text = `To: khwoodworksco@gmail.com\nSubject: ${data.subject}\n\n${data.body}`;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(
            () => showToast("Project details copied — paste into email or text to 785-829-0504."),
            () => showToast("Ready to send to khwoodworksco@gmail.com or 785-829-0504.")
          );
        } else {
          showToast("Ready to send to khwoodworksco@gmail.com or 785-829-0504.");
        }
      });
    }
  }
})();
