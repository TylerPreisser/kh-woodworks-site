(function () {
  "use strict";

  document.documentElement.classList.add("js-ready");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ========================================================================
     1. ADAPTIVE NAVBAR + LIVING SCROLL-REACTIVE AMBIENT GRADIENT ENGINE
     ======================================================================== */
  const navMode = document.body.getAttribute("data-nav-mode") || "light";
  const heroEl = document.querySelector("[data-hero]");
  const darkSections = Array.from(document.querySelectorAll("[data-dark-section]"));
  const ambientEls = Array.from(document.querySelectorAll("[data-ambient]"));
  const mobileDock = document.querySelector("[data-mobile-dock]");
  const closingCtaEl = document.querySelector(".closing-cta");
  const footerEl = document.querySelector(".site-footer");
  const quoteFormEl = document.getElementById("quoteForm");
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');

  const AMBIENT_MOODS = {
    plaster: {
      bg: [246, 242, 235],
      orb1: [216, 184, 144, 0.36],
      orb2: [148, 174, 168, 0.22],
      orb3: [255, 251, 244, 0.70],
      dark: 0,
    },
    "walnut-mist": {
      bg: [236, 229, 217],
      orb1: [176, 132, 88, 0.32],
      orb2: [222, 198, 168, 0.44],
      orb3: [104, 78, 58, 0.16],
      dark: 0,
    },
    "gallery-light": {
      bg: [245, 241, 233],
      orb1: [208, 174, 136, 0.34],
      orb2: [188, 176, 158, 0.26],
      orb3: [255, 252, 246, 0.68],
      dark: 0,
    },
    "kiln-dusk": {
      bg: [22, 20, 18],
      orb1: [152, 106, 66, 0.38],
      orb2: [194, 148, 96, 0.24],
      orb3: [72, 54, 40, 0.32],
      dark: 1,
    },
    twilight: {
      bg: [26, 23, 20],
      orb1: [138, 98, 64, 0.34],
      orb2: [92, 68, 51, 0.30],
      orb3: [186, 148, 108, 0.18],
      dark: 1,
    },
  };

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(t) {
    const c = Math.max(0, Math.min(1, t));
    return c * c * (3 - 2 * c);
  }

  function mixRgb(c1, c2, t) {
    return `rgb(${Math.round(lerp(c1[0], c2[0], t))}, ${Math.round(lerp(c1[1], c2[1], t))}, ${Math.round(lerp(c1[2], c2[2], t))})`;
  }

  function mixRgba(c1, c2, t) {
    return `rgba(${Math.round(lerp(c1[0], c2[0], t))}, ${Math.round(lerp(c1[1], c2[1], t))}, ${Math.round(lerp(c1[2], c2[2], t))}, ${lerp(c1[3], c2[3], t).toFixed(3)})`;
  }

  let ambientTicking = false;
  function syncEnvironment() {
    ambientTicking = false;
    const vh = window.innerHeight || 900;
    const sy = window.scrollY || 0;
    const docMax = Math.max(1, document.documentElement.scrollHeight - vh);
    const globalP = Math.max(0, Math.min(1, sy / docMax));

    if (navMode === "hero") {
      const heroThreshold = heroEl ? Math.max(120, heroEl.offsetHeight - 110) : 240;
      document.body.classList.toggle("is-scrolled", sy > heroThreshold);
    }

    let ambientDarkMix = 0;
    if (ambientEls.length) {
      const probeY = sy + vh * 0.44;
      const stops = ambientEls.map((el) => {
        const rect = el.getBoundingClientRect();
        const top = rect.top + sy;
        const moodKey = el.getAttribute("data-ambient") || "plaster";
        return {
          y: top + Math.min(rect.height * 0.28, vh * 0.35),
          mood: AMBIENT_MOODS[moodKey] || AMBIENT_MOODS.plaster,
        };
      });

      let a = stops[0].mood;
      let b = stops[0].mood;
      let t = 0;
      if (probeY <= stops[0].y) {
        a = b = stops[0].mood;
      } else if (probeY >= stops[stops.length - 1].y) {
        a = b = stops[stops.length - 1].mood;
      } else {
        for (let i = 0; i < stops.length - 1; i++) {
          if (probeY >= stops[i].y && probeY <= stops[i + 1].y) {
            a = stops[i].mood;
            b = stops[i + 1].mood;
            const span = Math.max(1, stops[i + 1].y - stops[i].y);
            t = smoothstep((probeY - stops[i].y) / span);
            break;
          }
        }
      }

      const root = document.documentElement.style;
      root.setProperty("--amb-bg", mixRgb(a.bg, b.bg, t));
      root.setProperty("--amb-orb1", mixRgba(a.orb1, b.orb1, t));
      root.setProperty("--amb-orb2", mixRgba(a.orb2, b.orb2, t));
      root.setProperty("--amb-orb3", mixRgba(a.orb3, b.orb3, t));

      if (!reducedMotion.matches) {
        const x1 = Math.sin(globalP * Math.PI * 2.2) * 10;
        const y1 = Math.cos(globalP * Math.PI * 1.6) * 8;
        const x2 = Math.cos(globalP * Math.PI * 2.0) * -11;
        const y2 = Math.sin(globalP * Math.PI * 1.8) * 9;
        const x3 = Math.sin(globalP * Math.PI * 2.6 + 1.1) * 9;
        const y3 = Math.cos(globalP * Math.PI * 2.1) * -7;
        root.setProperty("--amb-x1", `${x1.toFixed(2)}vw`);
        root.setProperty("--amb-y1", `${y1.toFixed(2)}vh`);
        root.setProperty("--amb-x2", `${x2.toFixed(2)}vw`);
        root.setProperty("--amb-y2", `${y2.toFixed(2)}vh`);
        root.setProperty("--amb-x3", `${x3.toFixed(2)}vw`);
        root.setProperty("--amb-y3", `${y3.toFixed(2)}vh`);
      }

      ambientDarkMix = lerp(a.dark, b.dark, t);
    }

    let overDark = ambientDarkMix >= 0.48;
    if (!overDark) {
      for (let i = 0; i < darkSections.length; i++) {
        const rect = darkSections[i].getBoundingClientRect();
        if (rect.top <= 68 && rect.bottom >= 44) {
          overDark = true;
          break;
        }
      }
    }
    document.body.classList.toggle("is-on-dark", overDark);

    /* Sync mobile browser chrome theme-color with live ambient tone */
    if (themeColorMeta) {
      const darkChrome = overDark || (navMode === "hero" && !document.body.classList.contains("is-scrolled"));
      const targetColor = darkChrome ? "#161412" : "#F6F2EB";
      if (themeColorMeta.getAttribute("content") !== targetColor) {
        themeColorMeta.setAttribute("content", targetColor);
      }
    }

    /* Mobile Thumb-Zone Dock Visibility */
    if (mobileDock) {
      const pastTop = navMode === "hero"
        ? sy > (heroEl ? heroEl.offsetHeight * 0.65 : 420)
        : sy > 200;
      const closingVisible = closingCtaEl ? closingCtaEl.getBoundingClientRect().top < vh - 90 : false;
      const footerVisible = footerEl ? footerEl.getBoundingClientRect().top < vh - 40 : false;
      const formVisible = quoteFormEl
        ? quoteFormEl.getBoundingClientRect().top < vh - 80 && quoteFormEl.getBoundingClientRect().bottom > 80
        : false;
      const showDock = pastTop && !closingVisible && !footerVisible && !formVisible && !document.body.classList.contains("is-locked");
      mobileDock.classList.toggle("is-visible", showDock);
    }
  }

  function requestEnvSync() {
    if (!ambientTicking) {
      ambientTicking = true;
      requestAnimationFrame(syncEnvironment);
    }
  }

  syncEnvironment();
  window.addEventListener("scroll", requestEnvSync, { passive: true });
  window.addEventListener("resize", requestEnvSync, { passive: true });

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
     3. FULL-SCREEN ARCHITECTURAL MENU OVERLAY (Mobile / Tablet)
     ======================================================================== */
  const menuOverlay = document.querySelector("[data-arch-menu]");
  const menuOpenBtn = document.querySelector("[data-menu-open]");
  const menuCloseBtn = document.querySelector("[data-menu-close]");
  let menuOpen = false;
  let lastFocused = null;

  function openMenu() {
    if (!menuOverlay || menuOpen) return;
    menuOpen = true;
    lastFocused = document.activeElement;
    menuOverlay.classList.add("is-open");
    menuOverlay.setAttribute("aria-hidden", "false");
    document.body.classList.add("is-locked");
    requestEnvSync();
    if (menuOpenBtn) menuOpenBtn.setAttribute("aria-expanded", "true");
    if (menuCloseBtn) menuCloseBtn.focus();
  }

  function closeMenu() {
    if (!menuOverlay || !menuOpen) return;
    menuOpen = false;
    menuOverlay.classList.remove("is-open");
    menuOverlay.setAttribute("aria-hidden", "true");
    document.body.classList.remove("is-locked");
    requestEnvSync();
    if (menuOpenBtn) menuOpenBtn.setAttribute("aria-expanded", "false");
    if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
  }

  if (menuOverlay && menuOpenBtn) {
    menuOpenBtn.addEventListener("click", openMenu);
    if (menuCloseBtn) menuCloseBtn.addEventListener("click", closeMenu);
    menuOverlay.querySelectorAll("a").forEach((a) => a.addEventListener("click", closeMenu));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && menuOpen) closeMenu();
    });
  }

  /* ========================================================================
     4. ACT I — FULL-VIEWPORT HERO VIDEO CONTROLLER (Autoplay + Pause Toggle)
     ======================================================================== */
  if (heroEl) {
    const heroVideo = heroEl.querySelector("[data-hero-video]");
    const videoToggle = heroEl.querySelector("[data-video-toggle]");

    if (heroVideo) {
      const mobilePoster = heroVideo.getAttribute("data-poster-mobile");
      const desktopPoster = heroVideo.getAttribute("data-poster-desktop");
      const chosenPoster = window.innerWidth < 768 ? mobilePoster : desktopPoster;
      if (chosenPoster) heroVideo.setAttribute("poster", chosenPoster);

      const ensureVideoSrc = () => {
        if (!heroVideo.getAttribute("src")) {
          const src = window.innerWidth >= 768
            ? heroVideo.getAttribute("data-src-desktop")
            : heroVideo.getAttribute("data-src-mobile");
          if (src) heroVideo.setAttribute("src", src);
        }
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

      if (reducedMotion.matches) {
        heroVideo.pause();
        syncToggleUi(true);
      } else {
        ensureVideoSrc();
        heroVideo.muted = true;
        heroVideo.defaultMuted = true;
        heroVideo.playsInline = true;
        heroVideo.addEventListener("playing", markPlaying, { once: true });
        heroVideo.addEventListener("timeupdate", markPlaying, { once: true });
        const playAttempt = heroVideo.play();
        if (playAttempt && typeof playAttempt.then === "function") {
          playAttempt.then(() => {
            markPlaying();
            syncToggleUi(false);
          }).catch(() => {
            syncToggleUi(true);
          });
        }
      }

      if (videoToggle) {
        videoToggle.addEventListener("click", () => {
          if (heroVideo.paused) {
            ensureVideoSrc();
            const p = heroVideo.play();
            if (p && typeof p.then === "function") {
              p.then(() => {
                heroVideo.classList.add("is-playing");
                syncToggleUi(false);
              }).catch(() => {});
            }
          } else {
            heroVideo.pause();
            syncToggleUi(true);
          }
        });
      }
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
  if (parallaxEls.length && !reducedMotion.matches) {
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
        const shift = Math.max(-28, Math.min(28, centerOffset * speed * 140));
        el.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0) scale(1.06)`;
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
     6. SERVICES JUMP RAIL ACTIVE SYNC
     ======================================================================== */
  const serviceChips = Array.from(document.querySelectorAll("[data-service-chip]"));
  if (serviceChips.length) {
    const targets = serviceChips
      .map((chip) => ({
        chip,
        el: document.querySelector(chip.getAttribute("href")),
      }))
      .filter((t) => t.el);

    function setActiveChip(href) {
      serviceChips.forEach((c) => {
        const match = c.getAttribute("href") === href;
        c.classList.toggle("is-active", match);
        c.setAttribute("aria-current", match ? "location" : "false");
      });
    }

    serviceChips.forEach((chip) => {
      chip.addEventListener("click", () => setActiveChip(chip.getAttribute("href")));
    });

    if ("IntersectionObserver" in window && targets.length) {
      const sio = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) setActiveChip("#" + entry.target.id);
          });
        },
        { rootMargin: "-20% 0px -60% 0px", threshold: 0.05 }
      );
      targets.forEach((t) => sio.observe(t.el));
      window.addEventListener("scroll", () => {
        if ((window.scrollY || 0) < 160 && targets[0]) {
          setActiveChip("#" + targets[0].el.id);
        }
      }, { passive: true });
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

    function collectVisibleTriggers() {
      return Array.from(document.querySelectorAll("[data-lb-src]")).filter((el) => {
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

      if (lbImg) {
        lbImg.src = src;
        lbImg.alt = title;
      }
      if (lbCat) lbCat.textContent = cat;
      if (lbTitle) lbTitle.textContent = title;
      if (lbDesc) lbDesc.textContent = desc;
      if (lbCounter) lbCounter.textContent = `${String(activeIdx + 1).padStart(2, "0")} / ${String(items.length).padStart(2, "0")}`;
      if (lbCta) lbCta.href = `contact.html?project=${encodeURIComponent(proj)}`;
    }

    function openLb(trigger) {
      items = collectVisibleTriggers();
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
