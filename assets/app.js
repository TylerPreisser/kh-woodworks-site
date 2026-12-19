(function () {
  "use strict";

  document.documentElement.classList.add("js-ready");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ========================================================================
     0. OWNER KIT EDIT-MODE DETECTOR (automatically OFF for visitors & Preview)
     ======================================================================== */
  const okEditListeners = [];
  let okEditActive = false;

  function isOkEditMode() {
    const ed = document.querySelector("ownerkit-editor");
    return !!(ed && ed.getAttribute("data-mode") === "edit");
  }

  function isInsideOwnerKit(e) {
    if (!e) return false;
    const path = typeof e.composedPath === "function" ? e.composedPath() : [];
    if (path.some((n) => n && n.tagName === "OWNERKIT-EDITOR")) return true;
    const t = e.target;
    return !!(t && t.closest && t.closest("ownerkit-editor"));
  }

  function syncOkEditMode() {
    const next = isOkEditMode();
    if (next === okEditActive) return;
    okEditActive = next;
    document.documentElement.classList.toggle("is-ok-edit", next);
    okEditListeners.forEach((fn) => fn(next));
  }

  function onOkEditChange(fn) {
    okEditListeners.push(fn);
  }

  function notifyOkRescan() {
    if (isOkEditMode()) {
      window.dispatchEvent(new Event("ownerkit:observed"));
    }
  }

  if (window.MutationObserver && document.body) {
    let watchedEd = null;
    let edAttrObs = null;
    const attachEd = () => {
      const ed = document.querySelector("ownerkit-editor");
      if (ed === watchedEd) {
        syncOkEditMode();
        return;
      }
      if (edAttrObs) edAttrObs.disconnect();
      watchedEd = ed;
      if (ed) {
        edAttrObs = new MutationObserver(syncOkEditMode);
        edAttrObs.observe(ed, { attributes: true, attributeFilter: ["data-mode"] });
      }
      syncOkEditMode();
    };
    new MutationObserver(attachEd).observe(document.body, { childList: true });
    attachEd();
  }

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
     2. SERVICES ARCHITECTURAL DROPDOWN (Hover + Click + Keyboard + Calm Edit Mode)
     ======================================================================== */
  const dropWrap = document.querySelector("[data-dropdown-wrap]");
  const dropTrigger = document.querySelector("[data-dropdown-trigger]");
  const dropLabel = document.querySelector("[data-dropdown-label]");
  const dropBtn = document.querySelector("[data-dropdown-btn]");
  const dropPanel = document.querySelector("[data-dropdown-panel]");
  const dropClose = document.querySelector("[data-dropdown-close]");
  let dropCloseTimer = null;
  let hoverOpenedAt = 0;

  function setDropdown(open) {
    if (!dropBtn || !dropPanel) return;
    if (!open && dropPanel.contains(document.activeElement) && typeof document.activeElement.blur === "function") {
      document.activeElement.blur();
    }
    dropPanel.classList.toggle("is-open", open);
    if (dropTrigger) dropTrigger.classList.toggle("is-open", open);
    dropBtn.setAttribute("aria-expanded", open ? "true" : "false");
  }

  if (dropWrap && dropBtn && dropPanel) {
    const toggleFromClick = (e) => {
      e.preventDefault();
      if (dropCloseTimer) {
        clearTimeout(dropCloseTimer);
        dropCloseTimer = null;
      }
      const currentlyOpen = dropPanel.classList.contains("is-open");
      if (currentlyOpen && Date.now() - hoverOpenedAt < 450) {
        return;
      }
      setDropdown(!currentlyOpen);
    };

    dropBtn.addEventListener("click", toggleFromClick);

    if (dropLabel) {
      dropLabel.addEventListener("click", (e) => {
        if (isOkEditMode()) return;
        toggleFromClick(e);
      });
    }

    if (dropClose) {
      dropClose.addEventListener("click", (e) => {
        e.preventDefault();
        setDropdown(false);
      });
    }

    dropWrap.addEventListener("mouseenter", () => {
      if (window.innerWidth >= 1024) {
        if (isOkEditMode()) return;
        if (dropCloseTimer) {
          clearTimeout(dropCloseTimer);
          dropCloseTimer = null;
        }
        if (!dropPanel.classList.contains("is-open")) {
          hoverOpenedAt = Date.now();
        }
        setDropdown(true);
      }
    });

    dropWrap.addEventListener("mouseleave", () => {
      if (window.innerWidth >= 1024) {
        if (isOkEditMode()) return;
        dropCloseTimer = setTimeout(() => setDropdown(false), 160);
      }
    });

    document.addEventListener("pointerdown", (e) => {
      if (!dropPanel.classList.contains("is-open")) return;
      if (isInsideOwnerKit(e)) return;
      if (!dropWrap.contains(e.target)) setDropdown(false);
    }, true);

    document.addEventListener("click", (e) => {
      if (!dropPanel.classList.contains("is-open")) return;
      if (isInsideOwnerKit(e)) return;
      if (!dropWrap.contains(e.target)) setDropdown(false);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && dropPanel.classList.contains("is-open")) {
        if (document.activeElement && document.activeElement.isContentEditable) return;
        setDropdown(false);
        if (document.activeElement === dropBtn) dropBtn.blur();
      }
    });

    onOkEditChange(() => {
      setDropdown(false);
    });
  }

  /* ========================================================================
     3. DROP-DOWN FLOATING TILE MENU (Animates Down From Navbar)
     ======================================================================== */
  const menuOverlay = document.querySelector("[data-arch-menu]");
  const menuBackdrop = document.querySelector("[data-menu-backdrop]");
  const menuOpenBtn = document.querySelector("[data-menu-open]");
  const menuLabel = menuOpenBtn ? menuOpenBtn.querySelector("[data-menu-label]") : null;
  const menuLabelOpen = menuLabel ? menuLabel.textContent : "Menu"; /* the owner can retype it (data-edit), so keep what the page shows */
  const menuIconOpen = menuOpenBtn ? menuOpenBtn.querySelector("[data-menu-icon-open]") : null;
  const menuIconClose = menuOpenBtn ? menuOpenBtn.querySelector("[data-menu-icon-close]") : null;
  let menuOpen = false;
  let lastFocused = null;

  function syncMenuToggleUi(open) {
    if (menuOpenBtn) menuOpenBtn.setAttribute("aria-expanded", open ? "true" : "false");
    if (menuLabel) menuLabel.textContent = open ? "Close" : menuLabelOpen;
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

    if (heroVideo) {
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

      const attemptAutoplay = () => {
        if (reducedMotion.matches || !ensureDesktopVideoSource()) return;
        heroVideo.muted = true;
        heroVideo.defaultMuted = true;
        heroVideo.playsInline = true;
        if (!heroVideo.paused && heroVideo.readyState >= 2) {
          markPlaying();
          return;
        }
        const p = heroVideo.play();
        if (p && typeof p.then === "function") {
          p.then(() => {
            markPlaying();
          }).catch(() => {});
        }
      };

      if (reducedMotion.matches) {
        heroVideo.pause();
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
          if (!document.hidden && heroVideo.paused && window.innerWidth >= 768) {
            attemptAutoplay();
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
     6. DEDICATED MULTI-PHOTO SERVICE SHOWCASE (Desktop Spotlight + Mobile 3D Flip)
     ======================================================================== */
  const serviceChips = Array.from(document.querySelectorAll("[data-service-chip]"));
  const spotlightStage = document.querySelector("[data-service-spotlight]");
  const flipStage = document.querySelector("[data-service-flip-stage]");
  if (serviceChips.length && (spotlightStage || flipStage)) {
    const chipTargetId = (chip) =>
      chip.getAttribute("data-service-target") ||
      (chip.getAttribute("href") || "").replace(/^#/, "");

    const targets = serviceChips
      .map((chip) => {
        const id = chipTargetId(chip);
        return { chip, id, el: id ? document.getElementById(id) : null };
      })
      .filter((t) => t.el);

    const normalizeHtml = (raw) => {
      const s = String(raw || "").trim();
      return s.indexOf("<br") >= 0 ? s : s.replace(/\s+/g, " ");
    };

    const bindEdit = (el, key) => {
      if (!el) return;
      if (key) el.setAttribute("data-edit", key);
      else el.removeAttribute("data-edit");
    };

    const readBuildPhotos = (serviceId, fallbackPhoto) => {
      const grid = spotlightStage ? spotlightStage.querySelector('[data-service-grid="' + serviceId + '"]') : null;
      const cards = grid ? Array.from(grid.querySelectorAll("[data-service-build-card]")) : [];
      if (!cards.length) return [fallbackPhoto];
      return cards.map((card) => {
        const trigger = card.querySelector(".gallery-card__trigger");
        const bImg = card.querySelector("img");
        const bTitle = card.querySelector(".gallery-card__title");
        const rawSrc = bImg ? (bImg.getAttribute("src") || "") : "";
        const rawSrcset = bImg ? (bImg.getAttribute("srcset") || "") : "";
        const isOwnerPhoto = /^\/_ok\/|^blob:|^data:/i.test(rawSrc);
        const fullSrc = isOwnerPhoto ? rawSrc : ((trigger && trigger.getAttribute("data-lb-src")) || rawSrc);
        const thumb = rawSrc || fullSrc;
        const tText = bTitle ? bTitle.textContent.trim() : ((trigger && trigger.getAttribute("data-lb-title")) || "");
        return {
          src: fullSrc,
          srcset: isOwnerPhoto ? rawSrcset : "",
          thumb,
          photoKey: "",
          titleKey: "",
          title: tText,
          alt: (bImg && bImg.getAttribute("alt")) || tText,
          desc: (trigger && trigger.getAttribute("data-lb-desc")) || "",
          pos: (bImg && bImg.style.objectPosition) || "center center",
          hidden: !!(bImg && bImg.hasAttribute("hidden")),
        };
      });
    };

    const readService = (el) => {
      const img = el.querySelector(".service-feature__media img");
      const kicker = el.querySelector(".service-feature__body .kicker");
      const title = el.querySelector(".service-feature__title");
      const desc = el.querySelector(".service-feature__desc");
      const tagEls = Array.from(el.querySelectorAll(".service-feature__tags li"));
      const links = Array.from(el.querySelectorAll(".service-feature__foot a"));
      const leadSrc = img ? (img.getAttribute("src") || "") : "";
      const leadSrcset = img ? (img.getAttribute("srcset") || "") : "";
      const leadPhotoKey = img ? (img.getAttribute("data-edit") || "") : "";
      const leadPhoto = {
        src: leadSrc,
        srcset: leadSrcset,
        thumb: leadSrc,
        photoKey: leadPhotoKey,
        titleKey: "",
        title: title ? title.textContent.trim() : "",
        alt: img ? (img.getAttribute("alt") || "") : "",
        desc: img ? (img.getAttribute("alt") || "") : "",
        pos: img && img.style.objectPosition ? img.style.objectPosition : "center center",
        hidden: !!(img && img.hasAttribute("hidden")),
      };
      const photos = readBuildPhotos(el.id, leadPhoto);
      return {
        id: el.id,
        leadPhoto,
        kickerKey: kicker ? (kicker.getAttribute("data-edit") || "") : "",
        kicker: kicker ? kicker.textContent.trim() : "",
        titleKey: title ? (title.getAttribute("data-edit") || "") : "",
        title: title ? title.textContent.trim() : "",
        descKey: desc ? (desc.getAttribute("data-edit") || "") : "",
        desc: desc ? desc.textContent.replace(/\s+/g, " ").trim() : "",
        descHtml: desc ? normalizeHtml(desc.innerHTML) : "",
        tags: tagEls.map((li) => ({
          key: li.getAttribute("data-edit") || "",
          text: li.textContent.trim(),
        })),
        photos,
        inquireKey: links[0] ? (links[0].getAttribute("data-edit") || "") : "",
        inquireHref: links[0] ? links[0].getAttribute("href") : "contact.html",
        inquireText: links[0] ? links[0].textContent.trim() : "Request a Quote",
        photosKey: links[1] ? (links[1].getAttribute("data-edit") || "") : "",
        photosHref: links[1] ? links[1].getAttribute("href") : "gallery.html",
        photosText: links[1] ? links[1].textContent.trim() : "See Photos",
      };
    };

    const serviceData = targets.map(({ el }) => readService(el));
    const refreshServiceData = () => {
      for (let i = 0; i < targets.length; i++) {
        serviceData[i] = readService(targets[i].el);
      }
    };

    const spotLeadTrigger = spotlightStage ? spotlightStage.querySelector("[data-spot-lead-trigger]") : null;
    const spotImg = spotlightStage ? spotlightStage.querySelector("[data-spot-img]") : null;
    const spotKicker = spotlightStage ? spotlightStage.querySelector("[data-spot-kicker]") : null;
    const spotTitle = spotlightStage ? spotlightStage.querySelector("[data-spot-title]") : null;
    const spotDesc = spotlightStage ? spotlightStage.querySelector("[data-spot-desc]") : null;
    const spotTags = spotlightStage ? spotlightStage.querySelector("[data-spot-tags]") : null;
    const spotInquire = spotlightStage ? spotlightStage.querySelector("[data-spot-inquire]") : null;
    const spotGalleryName = spotlightStage ? spotlightStage.querySelector("[data-spot-gallery-name]") : null;
    const spotGalleryCount = spotlightStage ? spotlightStage.querySelector("[data-spot-gallery-count]") : null;
    const spotGalleryPlural = spotlightStage ? spotlightStage.querySelector("[data-spot-gallery-plural]") : null;
    const spotGallerySingle = spotlightStage ? spotlightStage.querySelector("[data-spot-gallery-single]") : null;
    const spotGrids = spotlightStage ? spotlightStage.querySelector("[data-spot-grids]") : null;
    const spotGridWraps = spotlightStage ? Array.from(spotlightStage.querySelectorAll("[data-service-grid-wrap]")) : [];
    const spotPrev = spotlightStage ? spotlightStage.querySelector("[data-spot-prev]") : null;
    const spotNext = spotlightStage ? spotlightStage.querySelector("[data-spot-next]") : null;

    const flipCard = flipStage ? flipStage.querySelector("[data-service-flip]") : null;
    const flipFront = flipStage ? flipStage.querySelector(".service-flip__front") : null;
    const flipBack = flipStage ? flipStage.querySelector(".service-flip__back") : null;
    const flipSlides = flipStage ? Array.from(flipStage.querySelectorAll("[data-flip-slide]")) : [];
    const flipSlideImgs = flipSlides.map((s) => s.querySelector("img"));
    const flipImgFallback = flipStage ? flipStage.querySelector("[data-flip-img]") : null;
    const flipNum = flipStage ? flipStage.querySelector("[data-flip-num]") : null;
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

    let activeServiceIdx = 0;
    let activePhotoIdx = 0;
    let isCardFlipped = false;

    /* 120fps Gesture-Driven Architectural Depth-Parallax Photo Engine (matches Home Hero) */
    const SVC_SPRING_K = 280;
    const SVC_SPRING_C = 33.5;
    const SVC_GLIDE_MS = 760;
    const predecodedUrls = new Set();
    const predecodedRefs = [];

    let curSlotIdx = 0;
    let loadedNextKey = "";
    let photoMode = "idle"; /* "idle" | "dragging" | "spring" | "auto" */
    let photoSignedP = 0;
    let photoSpringVel = 0;
    let photoSpringTarget = 0;
    let photoExplicitTarget = null; /* { serviceIdx, photoIdx } */
    let photoExplicitDir = 0;
    let photoAutoElapsed = 0;
    let photoAutoDir = 1;
    let photoRafId = null;
    let photoLastTs = 0;
    let lastShownMetaKey = "";
    let lastActiveThumbIdx = -1;
    let suppressFlipClickUntil = 0;

    const easeSvcArchGlide = (t) => {
      const c = Math.max(0, Math.min(1, t));
      return 1 - Math.pow(1 - c, 3) * (1 + 1.8 * c);
    };

    const wrapServiceIdx = (idx) => ((idx % serviceData.length) + serviceData.length) % serviceData.length;
    const wrapPhotoIdx = (idx, len) => ((idx % len) + len) % len;
    const targetKey = (t) => `${t.serviceIdx}:${t.photoIdx}`;

    const preloadUrl = (src) => {
      if (!src || predecodedUrls.has(src)) return;
      predecodedUrls.add(src);
      const im = new Image();
      im.src = src;
      if (typeof im.decode === "function") im.decode().catch(() => {});
      predecodedRefs.push(im);
    };

    const preloadServicePhotos = (svcIdx) => {
      if (!serviceData.length || window.innerWidth > 767) return;
      const item = serviceData[svcIdx];
      if (item && item.photos) item.photos.forEach((ph) => ph && preloadUrl(ph.src));
      /* Preload boundary neighbor photos so cross-category swipes never flash blank */
      const nextSvc = serviceData[wrapServiceIdx(svcIdx + 1)];
      if (nextSvc && nextSvc.photos && nextSvc.photos.length) preloadUrl(nextSvc.photos[0].src);
      const prevSvc = serviceData[wrapServiceIdx(svcIdx - 1)];
      if (prevSvc && prevSvc.photos && prevSvc.photos.length) {
        preloadUrl(prevSvc.photos[prevSvc.photos.length - 1].src);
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

    const syncCardFaceMeta = (svcIdx, photoIdx) => {
      const item = serviceData[svcIdx];
      if (!item || !item.photos.length) return;
      const key = `${svcIdx}:${photoIdx}`;
      if (lastShownMetaKey === key) return;
      lastShownMetaKey = key;
      const ph = item.photos[photoIdx];
      if (flipKicker) flipKicker.textContent = item.kicker;
      if (flipTitle) flipTitle.textContent = item.title;
      if (flipNum) {
        flipNum.textContent = item.photos.length > 1
          ? `Photo ${photoIdx + 1} / ${item.photos.length}`
          : `${String(svcIdx + 1).padStart(2, "0")} / ${String(serviceData.length).padStart(2, "0")}`;
      }
      if (flipPhotoTitle) {
        flipPhotoTitle.textContent = ph ? (ph.title || "") : "";
        bindEdit(flipPhotoTitle, ph ? ph.titleKey : "");
      }
    };

    /* Continuous non-looping category progression:
       swipe past the last photo -> next service Photo 1; swipe past Photo 1 -> prev service last photo */
    const resolveSwipeTarget = (sp) => {
      const item = serviceData[activeServiceIdx];
      const len = item && item.photos ? item.photos.length : 1;
      const dir = sp >= 0 ? 1 : -1;
      if (photoExplicitTarget !== null && photoExplicitDir === dir) {
        return photoExplicitTarget;
      }
      const nextPhoto = activePhotoIdx + dir;
      if (nextPhoto >= 0 && nextPhoto < len) {
        return { serviceIdx: activeServiceIdx, photoIdx: nextPhoto };
      }
      const nextSvc = wrapServiceIdx(activeServiceIdx + dir);
      const nextPhotos = serviceData[nextSvc].photos;
      return {
        serviceIdx: nextSvc,
        photoIdx: dir > 0 ? 0 : Math.max(0, nextPhotos.length - 1),
      };
    };

    const applyPhotoIdleLayout = (scrollThumb) => {
      const item = serviceData[activeServiceIdx];
      if (!item || !item.photos.length) return;
      const ph = item.photos[activePhotoIdx];
      if (flipSlides.length >= 2) {
        syncSlotImage(curSlotIdx, ph, item.title);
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
        syncSlotImage(0, ph, item.title);
      }
      if (flipKicker) flipKicker.style.opacity = "1";
      if (flipTitle) flipTitle.style.opacity = "1";
      if (flipPhotoTitle) {
        flipPhotoTitle.style.opacity = "1";
        flipPhotoTitle.style.transform = "translate3d(0, 0, 0)";
      }
      lastShownMetaKey = "";
      syncCardFaceMeta(activeServiceIdx, activePhotoIdx);
      lastActiveThumbIdx = -1;
      syncThumbHighlight(activePhotoIdx, Boolean(scrollThumb));
    };

    const renderPhotoTransition = () => {
      if (!serviceData.length || flipSlides.length < 2) return;
      const absP = Math.max(0, Math.min(1, Math.abs(photoSignedP)));
      if (absP < 0.0005) {
        applyPhotoIdleLayout(false);
        return;
      }
      const dir = photoSignedP >= 0 ? 1 : -1;
      const dest = resolveSwipeTarget(photoSignedP);
      const destItem = serviceData[dest.serviceIdx];
      if (!destItem || !destItem.photos.length) return;
      const nextSlotIdx = 1 - curSlotIdx;
      const key = targetKey(dest);

      if (loadedNextKey !== key) {
        loadedNextKey = key;
        syncSlotImage(nextSlotIdx, destItem.photos[dest.photoIdx], destItem.title);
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
      const shownSvcIdx = showIncoming ? dest.serviceIdx : activeServiceIdx;
      const shownPhotoIdx = showIncoming ? dest.photoIdx : activePhotoIdx;
      syncCardFaceMeta(shownSvcIdx, shownPhotoIdx);

      const dist = Math.abs(absP - 0.48);
      const capOp = Math.min(1, 0.12 + (dist / 0.22) * 0.88);
      const capY = showIncoming ? (1 - absP) * 3 : -absP * 3;
      const crossingService = dest.serviceIdx !== activeServiceIdx;
      if (flipKicker) flipKicker.style.opacity = crossingService ? capOp.toFixed(3) : "1";
      if (flipTitle) flipTitle.style.opacity = crossingService ? capOp.toFixed(3) : "1";
      if (flipPhotoTitle) {
        flipPhotoTitle.style.opacity = capOp.toFixed(3);
        flipPhotoTitle.style.transform = `translate3d(0, ${capY.toFixed(2)}px, 0)`;
      }
      if (!crossingService) {
        syncThumbHighlight(absP >= 0.5 ? dest.photoIdx : activePhotoIdx, false);
      }
    };

    const commitSwipeSettle = (dest, swappedFromIncoming) => {
      const target = typeof dest === "number"
        ? { serviceIdx: activeServiceIdx, photoIdx: dest }
        : dest;
      const targetItem = serviceData[target.serviceIdx];
      if (!targetItem || !targetItem.photos.length) return;
      const crossingService = target.serviceIdx !== activeServiceIdx;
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

      if (crossingService) {
        renderServiceView(target.serviceIdx, {
          scrollChip: true,
          updateHash: true,
          startPhotoIdx: target.photoIdx,
          preserveActiveSlot: Boolean(swappedFromIncoming),
        });
        return;
      }

      activePhotoIdx = wrapPhotoIdx(target.photoIdx, targetItem.photos.length);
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
          const dest = resolveSwipeTarget(photoAutoDir);
          commitSwipeSettle(dest, true);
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
            commitSwipeSettle(resolveSwipeTarget(photoSpringTarget), true);
          } else {
            commitSwipeSettle({ serviceIdx: activeServiceIdx, photoIdx: activePhotoIdx }, false);
          }
          return;
        }
        renderPhotoTransition();
      }

      ensurePhotoLoop();
    }

    const settleInFlightPhoto = () => {
      if (photoMode === "idle") return;
      const useTarget = Math.abs(photoSignedP) >= 0.48;
      const dest = useTarget
        ? resolveSwipeTarget(photoSignedP)
        : { serviceIdx: activeServiceIdx, photoIdx: activePhotoIdx };
      commitSwipeSettle(dest, useTarget && loadedNextKey === targetKey(dest));
    };

    const glideToTarget = (target, preferredDir) => {
      const destItem = serviceData[target.serviceIdx];
      if (!destItem || !destItem.photos.length) return;
      const clean = {
        serviceIdx: wrapServiceIdx(target.serviceIdx),
        photoIdx: wrapPhotoIdx(target.photoIdx, destItem.photos.length),
      };
      if (flipSlides.length < 2 || reducedMotion.matches) {
        commitSwipeSettle(clean, false);
        return;
      }
      if (photoMode !== "idle") {
        const curDest = resolveSwipeTarget(photoSignedP);
        if (curDest.serviceIdx === clean.serviceIdx && curDest.photoIdx === clean.photoIdx) {
          photoSpringTarget = photoSignedP >= 0 ? 1 : -1;
          photoMode = "spring";
          ensurePhotoLoop();
          return;
        }
        settleInFlightPhoto();
      }
      if (clean.serviceIdx === activeServiceIdx && clean.photoIdx === activePhotoIdx) return;
      const dir = preferredDir === 1 || preferredDir === -1
        ? preferredDir
        : (clean.serviceIdx === activeServiceIdx ? (clean.photoIdx > activePhotoIdx ? 1 : -1) : 1);
      photoExplicitTarget = clean;
      photoExplicitDir = dir;
      photoAutoDir = dir;
      photoAutoElapsed = 0;
      photoSignedP = dir * 0.001;
      photoMode = "auto";
      renderPhotoTransition();
      ensurePhotoLoop();
    };

    const glideToMobilePhoto = (targetIdx, preferredDir) => {
      glideToTarget({ serviceIdx: activeServiceIdx, photoIdx: targetIdx }, preferredDir);
    };

    const stepMobileGallery = (dir) => {
      if (photoMode !== "idle") {
        if (Math.sign(photoSignedP) !== dir) {
          photoSpringTarget = 0;
          photoMode = "spring";
          ensurePhotoLoop();
          return;
        }
        const curDest = resolveSwipeTarget(photoSignedP);
        commitSwipeSettle(curDest, loadedNextKey === targetKey(curDest));
      }
      glideToTarget(resolveSwipeTarget(dir), dir);
    };

    function setActiveChip(targetId, scrollChipIntoView) {
      serviceChips.forEach((c) => {
        const match = chipTargetId(c) === targetId;
        c.classList.toggle("is-active", match);
        c.setAttribute("aria-pressed", match ? "true" : "false");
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

    function renderActiveMobilePhoto(photoIdx) {
      commitSwipeSettle({ serviceIdx: activeServiceIdx, photoIdx }, false);
    }

    function syncActiveBuildsMeta() {
      const item = serviceData[activeServiceIdx];
      if (!item || !spotlightStage) return;
      const activeGrid = spotlightStage.querySelector('[data-service-grid="' + item.id + '"]');
      const count = activeGrid ? activeGrid.querySelectorAll("[data-service-build-card]").length : item.photos.length;
      if (activeGrid) {
        activeGrid.classList.toggle("is-pair", count === 2);
        activeGrid.classList.toggle("is-single", count === 1);
      }
      if (spotGalleryCount) spotGalleryCount.textContent = String(count);
      if (spotGalleryPlural) spotGalleryPlural.hidden = count === 1;
      if (spotGallerySingle) spotGallerySingle.hidden = count !== 1;
    }

    function renderServiceView(idx, opts) {
      if (!serviceData.length) return;
      refreshServiceData();
      const options = opts || {};
      activeServiceIdx = wrapServiceIdx(idx);
      const item = serviceData[activeServiceIdx];
      const initPhoto = typeof options.startPhotoIdx === "number"
        ? Math.max(0, Math.min(item.photos.length - 1, options.startPhotoIdx))
        : 0;
      activePhotoIdx = initPhoto;
      const lead = item.leadPhoto || item.photos[0];
      const padNum = `${String(activeServiceIdx + 1).padStart(2, "0")} / ${String(serviceData.length).padStart(2, "0")}`;

      /* 1. Desktop Focused Service Spotlight + Multi-Photo Project Gallery */
      if (spotlightStage && lead) {
        if (spotImg) {
          bindEdit(spotImg, lead.photoKey);
          if (lead.hidden) {
            spotImg.setAttribute("hidden", "");
            spotImg.style.display = "none";
          } else {
            spotImg.removeAttribute("hidden");
            spotImg.style.display = "";
          }
          spotImg.src = lead.src;
          if (lead.srcset) spotImg.setAttribute("srcset", lead.srcset);
          else spotImg.removeAttribute("srcset");
          spotImg.alt = lead.alt || lead.title || item.title;
          spotImg.style.objectPosition = lead.pos || "center center";
        }
        if (spotLeadTrigger) {
          spotLeadTrigger.setAttribute("aria-label", `Inspect ${item.title} full-screen`);
          if (lead.hidden) {
            spotLeadTrigger.removeAttribute("data-lb-src");
          } else {
            spotLeadTrigger.setAttribute("data-lb-src", lead.src);
          }
          spotLeadTrigger.setAttribute("data-lb-title", item.title);
          spotLeadTrigger.setAttribute("data-lb-cat", item.kicker);
          spotLeadTrigger.setAttribute("data-lb-desc", item.desc);
          spotLeadTrigger.setAttribute("data-lb-project", item.title);
          if (item.titleKey) spotLeadTrigger.setAttribute("data-lb-key-title", item.titleKey);
          else spotLeadTrigger.removeAttribute("data-lb-key-title");
          if (item.kickerKey) spotLeadTrigger.setAttribute("data-lb-key-cat", item.kickerKey);
          else spotLeadTrigger.removeAttribute("data-lb-key-cat");
          if (item.descKey) spotLeadTrigger.setAttribute("data-lb-key-desc", item.descKey);
          else spotLeadTrigger.removeAttribute("data-lb-key-desc");
        }
        if (spotKicker) {
          bindEdit(spotKicker, item.kickerKey);
          spotKicker.textContent = item.kicker;
        }
        if (spotTitle) {
          bindEdit(spotTitle, item.titleKey);
          spotTitle.textContent = item.title;
        }
        if (spotDesc) {
          bindEdit(spotDesc, item.descKey);
          spotDesc.innerHTML = item.descHtml;
        }
        if (spotTags) {
          spotTags.innerHTML = "";
          item.tags.forEach((tag) => {
            const li = document.createElement("li");
            bindEdit(li, tag.key);
            li.textContent = tag.text;
            spotTags.appendChild(li);
          });
        }
        if (spotInquire) {
          bindEdit(spotInquire, item.inquireKey);
          spotInquire.href = item.inquireHref;
          spotInquire.textContent = item.inquireText;
        }
        if (spotGalleryName) {
          bindEdit(spotGalleryName, item.titleKey);
          spotGalleryName.textContent = item.title;
        }
        spotGridWraps.forEach((wrap) => {
          wrap.hidden = wrap.getAttribute("data-service-grid-wrap") !== item.id;
        });
        syncActiveBuildsMeta();
        if (spotPrev) {
          const prevItem = serviceData[(activeServiceIdx - 1 + serviceData.length) % serviceData.length];
          const prevLabel = spotPrev.querySelector("[data-spot-prev-label]");
          if (prevLabel) {
            bindEdit(prevLabel, prevItem.titleKey);
            prevLabel.textContent = prevItem.title;
          } else {
            spotPrev.textContent = `← ${prevItem.title}`;
          }
        }
        if (spotNext) {
          const nextItem = serviceData[(activeServiceIdx + 1) % serviceData.length];
          const nextLabel = spotNext.querySelector("[data-spot-next-label]");
          if (nextLabel) {
            bindEdit(nextLabel, nextItem.titleKey);
            nextLabel.textContent = nextItem.title;
          } else {
            spotNext.textContent = `${nextItem.title} →`;
          }
        }
      }

      /* 2. Mobile Interactive Multi-Photo 3D Flip Stage */
      if (flipStage) {
        stopPhotoLoop();
        if (!options.preserveActiveSlot) curSlotIdx = 0;
        loadedNextKey = "";
        photoMode = "idle";
        photoSignedP = 0;
        photoSpringVel = 0;
        photoExplicitTarget = null;
        photoExplicitDir = 0;
        setCardFlipped(false);
        preloadServicePhotos(activeServiceIdx);
        if (flipKicker) {
          bindEdit(flipKicker, item.kickerKey);
          flipKicker.textContent = item.kicker;
        }
        if (flipTitle) {
          bindEdit(flipTitle, item.titleKey);
          flipTitle.textContent = item.title;
        }
        if (flipBackKicker) {
          bindEdit(flipBackKicker, item.kickerKey);
          flipBackKicker.textContent = item.kicker;
        }
        if (flipBackTitle) {
          bindEdit(flipBackTitle, item.titleKey);
          flipBackTitle.textContent = item.title;
        }
        if (flipDesc) {
          bindEdit(flipDesc, item.descKey);
          flipDesc.innerHTML = item.descHtml;
        }
        if (flipTags) {
          flipTags.innerHTML = "";
          item.tags.forEach((tag) => {
            const li = document.createElement("li");
            bindEdit(li, tag.key);
            li.textContent = tag.text;
            flipTags.appendChild(li);
          });
        }
        if (flipInquire) {
          bindEdit(flipInquire, item.inquireKey);
          flipInquire.href = item.inquireHref;
          flipInquire.textContent = item.inquireText || "Request Quote";
          flipInquire.setAttribute("aria-label", `${item.inquireText || "Request Quote"} for ${item.title}`);
        }
        if (flipPhotos) {
          bindEdit(flipPhotos, item.photosKey);
          flipPhotos.href = item.photosHref;
          flipPhotos.textContent = item.photosText || "See Photos";
          flipPhotos.setAttribute("aria-label", `${item.photosText || "See Photos"} of ${item.title}`);
        }
        if (flipThumbs) {
          flipThumbs.innerHTML = "";
          if (item.photos.length > 1) {
            flipThumbs.hidden = false;
            item.photos.forEach((ph, pIdx) => {
              const tBtn = document.createElement("button");
              tBtn.type = "button";
              tBtn.className = "service-flip__thumb" + (pIdx === initPhoto ? " is-active" : "");
              tBtn.setAttribute("aria-label", `View photo ${pIdx + 1}: ${ph.title}`);
              tBtn.setAttribute("aria-pressed", pIdx === initPhoto ? "true" : "false");
              const tImg = document.createElement("img");
              tImg.src = ph.thumb || ph.src;
              tImg.alt = "";
              tImg.loading = "lazy";
              tBtn.appendChild(tImg);
              tBtn.addEventListener("click", () => {
                if (isCardFlipped) {
                  setCardFlipped(false);
                  renderActiveMobilePhoto(pIdx);
                } else {
                  glideToMobilePhoto(pIdx);
                }
              });
              flipThumbs.appendChild(tBtn);
            });
          } else {
            flipThumbs.hidden = true;
          }
        }
        applyPhotoIdleLayout(initPhoto > 0);
        if (flipCounter) {
          flipCounter.textContent = item.photos.length > 1
            ? `${padNum} · Swipe photos or tap card`
            : `${padNum} · Swipe or tap card`;
        }
      }

      setActiveChip(item.id, Boolean(options.scrollChip));
      notifyOkRescan();
      if (options.updateHash && window.history && typeof window.history.replaceState === "function") {
        window.history.replaceState(null, "", "#" + item.id);
      }
      if (options.scrollTop && window.scrollY > 220) {
        window.scrollTo({ top: 0, behavior: reducedMotion.matches ? "auto" : "smooth" });
      }
      scheduleGeometryRefresh();
    }

    if (serviceData.length) {
      const hashId = (window.location.hash || "").replace(/^#/, "");
      const initIdx = hashId ? serviceData.findIndex((s) => s.id === hashId) : 0;
      renderServiceView(initIdx >= 0 ? initIdx : 0, { scrollChip: initIdx > 0 });

      if (spotGrids && window.MutationObserver) {
        let gridsQueued = false;
        new MutationObserver(() => {
          if (gridsQueued) return;
          gridsQueued = true;
          requestAnimationFrame(() => {
            gridsQueued = false;
            refreshServiceData();
            syncActiveBuildsMeta();
            scheduleGeometryRefresh();
          });
        }).observe(spotGrids, { childList: true, subtree: true });
      }
      if (spotPrev) {
        spotPrev.addEventListener("click", () => renderServiceView(activeServiceIdx - 1, { scrollChip: true, updateHash: true, scrollTop: true }));
      }
      if (spotNext) {
        spotNext.addEventListener("click", () => renderServiceView(activeServiceIdx + 1, { scrollChip: true, updateHash: true, scrollTop: true }));
      }

      if (flipStage) {
        flipStage.querySelectorAll("[data-flip-toggle]").forEach((el) => {
          el.addEventListener("click", (e) => {
            e.preventDefault();
            if (performance.now() < suppressFlipClickUntil) return;
            setCardFlipped(!isCardFlipped);
          });
          if (el.getAttribute("role") === "button") {
            el.addEventListener("keydown", (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setCardFlipped(!isCardFlipped);
              } else if (!isCardFlipped && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
                if (serviceData.length > 0) {
                  e.preventDefault();
                  stepMobileGallery(e.key === "ArrowRight" ? 1 : -1);
                }
              }
            });
          }
        });

        if (flipPrev) {
          flipPrev.addEventListener("click", () => renderServiceView(activeServiceIdx - 1, { scrollChip: true, updateHash: true }));
        }
        if (flipNext) {
          flipNext.addEventListener("click", () => renderServiceView(activeServiceIdx + 1, { scrollChip: true, updateHash: true }));
        }

        if (flipCard) {
          let pTracking = false;
          let pIsPhotoDrag = false;
          let pLock = null; /* null | "x" | "y" */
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
            if (reducedMotion.matches) {
              if (photoSignedP > 0.22 || vel > 1.2) {
                const dest = resolveSwipeTarget(1);
                commitSwipeSettle(dest, loadedNextKey === targetKey(dest));
              } else if (photoSignedP < -0.22 || vel < -1.2) {
                const dest = resolveSwipeTarget(-1);
                commitSwipeSettle(dest, loadedNextKey === targetKey(dest));
              } else {
                commitSwipeSettle({ serviceIdx: activeServiceIdx, photoIdx: activePhotoIdx }, false);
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

            pIsPhotoDrag = Boolean(!isCardFlipped && flipSlides.length >= 2 && serviceData.length > 0 && window.innerWidth <= 767);
            if (!pIsPhotoDrag) return;

            preloadServicePhotos(activeServiceIdx);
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
            if (!pTracking || !pIsPhotoDrag || !e.touches || !e.touches.length) return;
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
            const wasPhotoDrag = pIsPhotoDrag;
            const wasLockedX = pLock === "x";
            const wasCaught = pCaughtInFlight;
            pTracking = false;
            pIsPhotoDrag = false;
            pLock = null;
            pCaughtInFlight = false;

            if (wasPhotoDrag) {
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

      /* Handle clicks on Services dropdown or footer #anchor links while already on services.html */
      window.addEventListener("hashchange", () => {
        const nextId = (window.location.hash || "").replace(/^#/, "");
        const nextIdx = serviceData.findIndex((s) => s.id === nextId);
        if (nextIdx >= 0 && nextIdx !== activeServiceIdx) {
          renderServiceView(nextIdx, { scrollChip: true, scrollTop: true });
        }
      });
    }
  }

  /* ========================================================================
     7. GALLERY CATEGORY FILTERS + URL DEEP LINK (?cat=...)
     ======================================================================== */
  const galleryGrid = document.querySelector("[data-gallery-grid]");
  const filterBtns = Array.from(document.querySelectorAll("[data-gallery-filter]"));
  const galleryStatus = document.querySelector("[data-gallery-status]");
  /* The cards are read from the page each time (never cached): the owner's editor and the kit's list rewrite add and
     remove cards, and the status line and the chip counts must follow what is actually there. A card's kind is its
     category words ("Built-Ins" -> built-ins), else its data-cat; a kind no chip has counts under All Work only. */
  const galleryCardsNow = () => (galleryGrid ? Array.from(galleryGrid.querySelectorAll("[data-gallery-card]")) : []);
  const slugKind = (t) => String(t || "").trim().toLowerCase().replace(/&/g, " ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  function cardKind(card) {
    const words = card.querySelector(".gallery-card__cat");
    return slugKind(words && words.textContent) || card.getAttribute("data-cat") || "";
  }
  let activeCat = "all";

  function packGallerySlots(visibleCards, isFiltered) {
    if (!galleryGrid) return;
    const allCards = galleryCardsNow();
    allCards.forEach((c) => {
      c.removeAttribute("data-bento-slot");
      c.removeAttribute("data-bento-mob");
    });
    const n = visibleCards.length;
    galleryGrid.setAttribute("data-bento-packed", "1");
    if (!n) return;

    if (!isFiltered) {
      if (n === 1) {
        visibleCards[0].setAttribute("data-bento-slot", "full");
      } else if (n === 2) {
        visibleCards[0].setAttribute("data-bento-slot", "lead");
        visibleCards[1].setAttribute("data-bento-slot", "pair");
      } else if (n === 4) {
        visibleCards[0].setAttribute("data-bento-slot", "lead");
        visibleCards[1].setAttribute("data-bento-slot", "pair");
        visibleCards[2].setAttribute("data-bento-slot", "wide");
        visibleCards[3].setAttribute("data-bento-slot", "wide");
      } else if (n >= 5) {
        visibleCards[0].setAttribute("data-bento-slot", "lead");
        visibleCards[1].setAttribute("data-bento-slot", "pair");
        visibleCards[2].setAttribute("data-bento-slot", "wide");
        visibleCards[3].setAttribute("data-bento-slot", "wide");
        const rem = n - 4;
        if (rem === 1) {
          visibleCards[4].setAttribute("data-bento-slot", "full");
        } else if (rem === 2) {
          visibleCards[4].setAttribute("data-bento-slot", "wide");
          visibleCards[5].setAttribute("data-bento-slot", "wide");
        } else if (rem === 4) {
          visibleCards[4].setAttribute("data-bento-slot", "wide");
          visibleCards[5].setAttribute("data-bento-slot", "wide");
          visibleCards[6].setAttribute("data-bento-slot", "wide");
          visibleCards[7].setAttribute("data-bento-slot", "wide");
        } else if (rem % 3 === 2) {
          const wStart = rem >= 8 ? 10 : n - 2;
          visibleCards[wStart].setAttribute("data-bento-slot", "wide");
          visibleCards[wStart + 1].setAttribute("data-bento-slot", "wide");
        } else if (rem % 3 === 1) {
          if (rem >= 10) {
            visibleCards[10].setAttribute("data-bento-slot", "wide");
            visibleCards[11].setAttribute("data-bento-slot", "wide");
          } else {
            visibleCards[n - 4].setAttribute("data-bento-slot", "wide");
            visibleCards[n - 3].setAttribute("data-bento-slot", "wide");
          }
          visibleCards[n - 2].setAttribute("data-bento-slot", "wide");
          visibleCards[n - 1].setAttribute("data-bento-slot", "wide");
        }
      }
      /* Mobile 2-col rhythm (5n+1 is span 2): if last card would sit alone in a 2-col row, span full width */
      let col = 0;
      for (let i = 0; i < n; i++) {
        const wideMob = i % 5 === 0;
        if (wideMob) {
          col = 0;
        } else {
          col = (col + 1) % 2;
        }
      }
      if (col === 1) visibleCards[n - 1].setAttribute("data-bento-mob", "full");
    } else {
      if (n === 1) {
        visibleCards[0].setAttribute("data-bento-slot", "wide");
      } else if (n === 2) {
        visibleCards[0].setAttribute("data-bento-slot", "wide");
        visibleCards[1].setAttribute("data-bento-slot", "wide");
      } else if (n === 4) {
        for (let i = 0; i < 4; i++) visibleCards[i].setAttribute("data-bento-slot", "wide");
      } else if (n % 3 === 2) {
        visibleCards[n - 2].setAttribute("data-bento-slot", "wide");
        visibleCards[n - 1].setAttribute("data-bento-slot", "wide");
      } else if (n % 3 === 1) {
        for (let i = n - 4; i < n; i++) visibleCards[i].setAttribute("data-bento-slot", "wide");
      }
      if (n % 2 === 1) visibleCards[n - 1].setAttribute("data-bento-mob", "full");
    }
  }

  function applyFilter(cat) {
    if (!galleryGrid) return;
    activeCat = cat || "all";
    const isAll = activeCat === "all";
    const cards = galleryCardsNow();
    galleryGrid.classList.toggle("is-filtered", !isAll);
    const visibleCards = [];
    const counts = { all: cards.length };
    cards.forEach((card) => {
      const kind = cardKind(card);
      counts[kind] = (counts[kind] || 0) + 1;
      const match = isAll || kind === activeCat;
      card.classList.toggle("is-hidden", !match);
      if (match) visibleCards.push(card);
    });
    packGallerySlots(visibleCards, !isAll);
    filterBtns.forEach((btn) => {
      const key = btn.getAttribute("data-gallery-filter");
      const on = key === activeCat;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      const n = btn.querySelector(".rail-chip__count");
      const want = String(key === "all" ? counts.all : counts[key] || 0);
      if (n && n.textContent !== want) n.textContent = want;
    });
    if (galleryStatus) {
      const shownEl = galleryStatus.querySelector("[data-gallery-shown]");
      const totalEl = galleryStatus.querySelector("[data-gallery-total]");
      if (shownEl && totalEl) {
        const s = String(visibleCards.length);
        const t = String(cards.length);
        if (shownEl.textContent !== s) shownEl.textContent = s;
        if (totalEl.textContent !== t) totalEl.textContent = t;
      } else {
        const want = `Showing ${visibleCards.length} of ${cards.length} projects`;
        if (galleryStatus.textContent !== want) galleryStatus.textContent = want;
      }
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
    /* The page's static numbers are only the no-script fallback: correct them now, and again whenever the list changes. */
    applyFilter(activeCat);
    if (window.MutationObserver) {
      let queued = false;
      new MutationObserver((records) => {
        /* Repack immediately when Owner Kit reorders, adds, or removes items so slots snap cleanly */
        if (records.some((r) => r.type === "childList")) {
          applyFilter(activeCat);
          return;
        }
        if (queued) return;
        queued = true;
        requestAnimationFrame(() => { queued = false; applyFilter(activeCat); });
      }).observe(galleryGrid, { childList: true, subtree: true, characterData: true });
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

    const lbBar = lb.querySelector(".lightbox__bar");
    let items = [];
    let activeIdx = 0;
    let lbFocusReturn = null;
    let lbTouchX = 0;

    function clearLbBindings() {
      if (lbBar) {
        lbBar.removeAttribute("data-edit-collection");
        lbBar.removeAttribute("data-edit-item");
      }
      [lbCat, lbTitle, lbDesc].forEach((node) => {
        if (!node) return;
        node.removeAttribute("data-edit");
        node.removeAttribute("data-edit-field");
      });
    }

    function collectVisibleTriggers() {
      return Array.from(document.querySelectorAll("[data-lb-src]")).filter((el) => {
        if (el.closest("[hidden]")) return false;
        if (el.hasAttribute("data-spot-lead-trigger")) {
          const leadImg = el.querySelector("[data-spot-img]");
          if (leadImg && leadImg.hasAttribute("hidden")) return false;
        }
        const card = el.closest("[data-gallery-card]");
        return !card || !card.classList.contains("is-hidden");
      });
    }

    function renderLb(idx) {
      if (!items.length) return;
      activeIdx = (idx + items.length) % items.length;
      const el = items[activeIdx];
      const isSpotLead = el.hasAttribute("data-spot-lead-trigger");
      const spotLeadImg = isSpotLead ? el.querySelector("[data-spot-img]") : null;
      const itemEl = el.closest("[data-edit-item]");
      const listEl = itemEl ? itemEl.closest("[data-edit-list]") : null;
      const listName = listEl ? listEl.getAttribute("data-edit-list") : "";
      const itemId = itemEl ? itemEl.getAttribute("data-edit-item") : "";

      const src = (spotLeadImg && spotLeadImg.getAttribute("src")) || el.getAttribute("data-lb-src") || "";
      const liveTitleEl = isSpotLead
        ? document.querySelector("[data-spot-title]")
        : (itemEl ? itemEl.querySelector('[data-edit-field="title"]') : el.querySelector(".triptych__title"));
      const liveCatEl = isSpotLead
        ? document.querySelector("[data-spot-kicker]")
        : (itemEl ? itemEl.querySelector('[data-edit-field="category"]') : el.querySelector(".triptych__cat"));
      const liveDescEl = isSpotLead ? document.querySelector("[data-spot-desc]") : null;
      const title = (liveTitleEl && liveTitleEl.textContent.trim()) || el.getAttribute("data-lb-title") || "";
      const cat = (liveCatEl && liveCatEl.textContent.trim()) || el.getAttribute("data-lb-cat") || "";
      const desc = (liveDescEl && liveDescEl.textContent.replace(/\s+/g, " ").trim()) || el.getAttribute("data-lb-desc") || "";
      const proj = el.getAttribute("data-lb-project") || cat;

      clearLbBindings();
      if (listName && itemId && lbBar) {
        lbBar.setAttribute("data-edit-collection", listName);
        lbBar.setAttribute("data-edit-item", itemId);
        if (lbCat) lbCat.setAttribute("data-edit-field", "category");
        if (lbTitle) lbTitle.setAttribute("data-edit-field", "title");
        if (lbDesc) lbDesc.setAttribute("data-edit-field", "description");
      } else {
        const kCat = el.getAttribute("data-lb-key-cat");
        const kTitle = el.getAttribute("data-lb-key-title");
        const kDesc = el.getAttribute("data-lb-key-desc");
        if (lbCat && kCat) lbCat.setAttribute("data-edit", kCat);
        if (lbTitle && kTitle) lbTitle.setAttribute("data-edit", kTitle);
        if (lbDesc && kDesc) lbDesc.setAttribute("data-edit", kDesc);
      }

      if (lbImg) {
        lbImg.src = src;
        lbImg.alt = title;
      }
      if (lbCat) lbCat.textContent = cat;
      if (lbTitle) lbTitle.textContent = title;
      if (lbDesc) lbDesc.textContent = desc;
      if (lbCounter) lbCounter.textContent = `${String(activeIdx + 1).padStart(2, "0")} / ${String(items.length).padStart(2, "0")}`;
      if (lbCta) lbCta.href = `contact.html?project=${encodeURIComponent(proj)}`;
      notifyOkRescan();
    }

    function openLb(trigger) {
      if (trigger && trigger.hasAttribute("data-spot-lead-trigger")) {
        const leadImg = trigger.querySelector("[data-spot-img]");
        if (leadImg && leadImg.hasAttribute("hidden")) return;
      }
      items = collectVisibleTriggers();
      if (!items.length) return;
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
      clearLbBindings();
      document.body.classList.remove("is-locked");
      requestEnvSync();
      notifyOkRescan();
      if (lbFocusReturn && typeof lbFocusReturn.focus === "function") lbFocusReturn.focus();
    }

    document.addEventListener("click", (e) => {
      if (isInsideOwnerKit(e)) return;
      const trigger = e.target.closest("[data-lb-src]");
      if (trigger) {
        e.preventDefault();
        openLb(trigger);
      }
    });

    document.addEventListener("keydown", (e) => {
      if (isOkEditMode() || !lb.hidden) return;
      if (e.key !== "Enter" && e.key !== " ") return;
      const trigger = e.target && e.target.closest ? e.target.closest("[data-lb-src]") : null;
      if (trigger && trigger.tagName !== "BUTTON" && trigger.tagName !== "A") {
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
      if (isInsideOwnerKit(e) || (e.target && e.target.isContentEditable)) return;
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

  // The business email and phone number are owner-editable (Owner Kit). The contact page prints them in
  // elements marked data-edit; read the live value from the page so the mailto: and toasts always match
  // what the visitor sees. The second argument is the original value, used when the page has no such element.
  function okValue(key, fallback) {
    const el = document.querySelector('[data-edit="' + key + '"]');
    const txt = el && el.textContent.trim();
    return txt || fallback;
  }

  /* Keep every Call / Call-or-Text button's displayed phone number synced with business.phone
     while leaving each button with a single [data-edit] label binding for unified 1-click editing. */
  function syncLiveBusinessPhone() {
    const phoneNodes = Array.from(document.querySelectorAll('[data-edit="business.phone"]'));
    const active = phoneNodes.find((n) => n.isContentEditable && n.textContent.trim());
    const src = active || phoneNodes.find((n) => n.textContent.trim());
    const live = (src && src.textContent.trim()) || "785-829-0504";
    document.querySelectorAll("[data-live-phone]").forEach((el) => {
      if (el.textContent !== live) el.textContent = live;
    });
  }
  syncLiveBusinessPhone();
  window.addEventListener("ownerkit:content", syncLiveBusinessPhone);
  onOkEditChange(syncLiveBusinessPhone);
  if (window.MutationObserver) {
    const phoneMo = new MutationObserver(syncLiveBusinessPhone);
    document.querySelectorAll('[data-edit="business.phone"]').forEach((el) => {
      phoneMo.observe(el, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["contenteditable"] });
    });
  }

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
        if (isOkEditMode()) return;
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
      if (isOkEditMode()) return;
      const data = buildSummary();
      if (!data.name || !data.email || !data.email.includes("@")) {
        if (errorBox) {
          errorBox.textContent = "Please enter your name and a valid email address so KH Woodworks can reply.";
          errorBox.hidden = false;
        }
        return;
      }
      if (errorBox) errorBox.hidden = true;
      const mailto = `mailto:${okValue("business.email", "khwoodworksco@gmail.com")}?subject=${encodeURIComponent(data.subject)}&body=${encodeURIComponent(data.body)}`;
      window.location.href = mailto;
      showToast("Opening your email app with your project inquiry ready to send.");
    });

    if (copyBtn) {
      copyBtn.addEventListener("click", () => {
        const data = buildSummary();
        const ownerEmail = okValue("business.email", "khwoodworksco@gmail.com");
        const ownerPhone = okValue("business.phone", "785-829-0504");
        const text = `To: ${ownerEmail}\nSubject: ${data.subject}\n\n${data.body}`;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(
            () => showToast(`Project details copied — paste into email or text to ${ownerPhone}.`),
            () => showToast(`Ready to send to ${ownerEmail} or ${ownerPhone}.`)
          );
        } else {
          showToast(`Ready to send to ${ownerEmail} or ${ownerPhone}.`);
        }
      });
    }
  }
  /* ========================================================================
     Owner-editable labels: wrap a button's words only when they do not fit on one line.
     Short labels keep the one-line look the page was designed with.
     ======================================================================== */
  (function () {
    const sel = ".btn, .nav-cta, .mobile-dock__call, .mobile-dock__quote, .nav-link, .nav-drop-btn";
    const fit = () => {
      const els = document.querySelectorAll(sel);
      els.forEach((el) => el.classList.remove("is-wrapping"));
      els.forEach((el) => {
        if (!el.getClientRects().length) return;
        /* Words that touch the button's edge no longer fit; a few pixels inside the padding is the original look. */
        const box = el.getBoundingClientRect();
        const r = document.createRange();
        r.selectNodeContents(el);
        const words = r.getBoundingClientRect();
        if (words.width && (words.left < box.left + 4 || words.right > box.right - 4 || box.width > (el.matches(".nav-link, .nav-drop-btn") ? 220 : Math.min(window.innerWidth - 32, 560)))) el.classList.add("is-wrapping"); /* too wide for the screen also wraps: a very long label must not push the page sideways */
      });
    };
    let queued = false;
    const later = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; fit(); });
    };
    fit();
    window.addEventListener("load", later);
    window.addEventListener("resize", later);
    document.addEventListener("input", later, true);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(later);
    if (window.MutationObserver) {
      const mo = new MutationObserver(later);
      document.querySelectorAll(sel).forEach((el) => mo.observe(el, { childList: true, characterData: true, subtree: true }));
    }
  })();
})();
