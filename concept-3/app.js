(function () {
  "use strict";

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ========================================================================
     1. ARCHITECTURAL NAVBAR SCROLL & ADAPTIVE DARK-SECTION STATE
     ======================================================================== */
  const header = document.querySelector("[data-site-header]");
  const navMode = document.body.getAttribute("data-nav-mode") || "light";
  const darkSections = Array.from(document.querySelectorAll("[data-dark-section]"));

  function syncHeaderState() {
    if (!header) return;
    if (navMode === "hero") {
      const heroEl = document.querySelector("[data-hero]");
      const threshold = heroEl ? Math.max(120, heroEl.offsetHeight * 0.58) : 220;
      header.classList.toggle("is-scrolled", window.scrollY > threshold);
    }

    const onDark = darkSections.some((section) => {
      const rect = section.getBoundingClientRect();
      return rect.top <= 74 && rect.bottom > 36;
    });
    header.classList.toggle("is-on-dark", onDark);
  }

  if (header) {
    syncHeaderState();
    window.addEventListener("scroll", syncHeaderState, { passive: true });
    window.addEventListener("resize", syncHeaderState, { passive: true });
  }

  /* ========================================================================
     2. FULL-SCREEN ARCHITECTURAL OVERLAY MENU (#0B0B0D)
     ======================================================================== */
  const menuOverlay = document.querySelector("[data-arch-menu]");
  const menuOpenBtn = document.querySelector("[data-menu-open]");
  const menuCloseBtn = document.querySelector("[data-menu-close]");
  let isMenuOpen = false;
  let lastFocusedBeforeMenu = null;

  function setMenuPreview(slug, title, meta) {
    if (!menuOverlay) return;
    const imgs = menuOverlay.querySelectorAll("[data-menu-preview-img]");
    imgs.forEach((img) => {
      img.classList.toggle("is-active", img.getAttribute("data-menu-preview-img") === slug);
    });
    const capTitle = menuOverlay.querySelector("[data-menu-cap-title]");
    const capMeta = menuOverlay.querySelector("[data-menu-cap-meta]");
    if (capTitle && title) capTitle.textContent = title;
    if (capMeta && meta) capMeta.textContent = meta;
  }

  function resetMenuPreviewToActive() {
    if (!menuOverlay) return;
    const activeLink =
      menuOverlay.querySelector('[data-menu-link][aria-current="page"]') ||
      menuOverlay.querySelector("[data-menu-link]");
    if (!activeLink) return;
    setMenuPreview(
      activeLink.getAttribute("data-preview"),
      activeLink.getAttribute("data-preview-title"),
      activeLink.getAttribute("data-preview-meta")
    );
  }

  function openMenu() {
    if (!menuOverlay || isMenuOpen) return;
    isMenuOpen = true;
    lastFocusedBeforeMenu = document.activeElement;
    resetMenuPreviewToActive();
    menuOverlay.classList.add("is-open");
    menuOverlay.setAttribute("aria-hidden", "false");
    document.body.classList.add("is-menu-open");
    if (menuOpenBtn) menuOpenBtn.setAttribute("aria-expanded", "true");
    if (menuCloseBtn) menuCloseBtn.focus();
  }

  function closeMenu() {
    if (!menuOverlay || !isMenuOpen) return;
    isMenuOpen = false;
    menuOverlay.classList.remove("is-open");
    menuOverlay.setAttribute("aria-hidden", "true");
    document.body.classList.remove("is-menu-open");
    if (menuOpenBtn) menuOpenBtn.setAttribute("aria-expanded", "false");
    if (lastFocusedBeforeMenu && typeof lastFocusedBeforeMenu.focus === "function") {
      lastFocusedBeforeMenu.focus();
    }
  }

  if (menuOverlay && menuOpenBtn) {
    menuOpenBtn.addEventListener("click", openMenu);
    if (menuCloseBtn) menuCloseBtn.addEventListener("click", closeMenu);

    menuOverlay.querySelectorAll("[data-menu-link]").forEach((link) => {
      const update = () => {
        setMenuPreview(
          link.getAttribute("data-preview"),
          link.getAttribute("data-preview-title"),
          link.getAttribute("data-preview-meta")
        );
      };
      link.addEventListener("mouseenter", update);
      link.addEventListener("focus", update);
      link.addEventListener("click", () => {
        closeMenu();
      });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && isMenuOpen) {
        e.preventDefault();
        closeMenu();
      }
    });
  }

  /* ========================================================================
     3. ACT I — FULL-VIEWPORT FRANCL SWIPING / CROSSFADING HERO
     ======================================================================== */
  const hero = document.querySelector("[data-hero]");
  if (hero) {
    const SLIDE_DURATION = 6000;
    const slides = Array.from(hero.querySelectorAll("[data-hero-slide]"));
    const progressWrap = document.querySelector("[data-hero-progress]");
    const progressSegs = progressWrap
      ? Array.from(progressWrap.querySelectorAll("[data-hero-seg]"))
      : [];
    const mobileProgressWrap = hero.querySelector("[data-hero-mobile-progress]");
    const mobileDots = Array.from(hero.querySelectorAll("[data-hero-mobile-dot]"));
    const headlineBlock = hero.querySelector("[data-hero-headline]");
    const titleEl = hero.querySelector("[data-hero-title]");
    const labelEl = hero.querySelector("[data-hero-label]");
    const exploreEl = hero.querySelector("[data-hero-explore]");
    const counterEl = hero.querySelector("[data-hero-current]");
    const prevBtn = hero.querySelector("[data-hero-prev]");
    const nextBtn = hero.querySelector("[data-hero-next]");

    let activeIndex = 0;
    let timerId = null;
    let swapTimeoutId = null;
    let isPaused = false;
    let touchStartX = 0;
    let touchStartY = 0;

    function formatTwo(n) {
      return String(n).padStart(2, "0");
    }

    function restartProgressSegments(idx) {
      progressSegs.forEach((seg, i) => {
        seg.classList.remove("is-active", "is-done");
        seg.setAttribute("aria-current", i === idx ? "true" : "false");
        if (i < idx) {
          seg.classList.add("is-done");
        }
      });

      const activeSeg = progressSegs[idx];
      if (activeSeg) {
        // Force reflow so the 6s horizontal progress animation restarts cleanly
        void activeSeg.offsetWidth;
        activeSeg.classList.add("is-active");
      }

      mobileDots.forEach((dot, i) => {
        dot.classList.remove("is-active", "is-done");
        dot.setAttribute("aria-current", i === idx ? "true" : "false");
        if (i < idx) {
          dot.classList.add("is-done");
        }
      });

      const activeDot = mobileDots[idx];
      if (activeDot) {
        void activeDot.offsetWidth;
        activeDot.classList.add("is-active");
      }
    }

    function updateHeroCopy(slide) {
      const nextTitle = slide.getAttribute("data-title") || "";
      const nextLabel = slide.getAttribute("data-label") || "";
      const nextHref = slide.getAttribute("data-href") || "work.html";

      if (exploreEl) exploreEl.setAttribute("href", nextHref);

      if (!headlineBlock || prefersReducedMotion.matches) {
        if (titleEl) titleEl.textContent = nextTitle;
        if (labelEl) labelEl.textContent = nextLabel;
        return;
      }

      if (swapTimeoutId) window.clearTimeout(swapTimeoutId);
      headlineBlock.classList.add("is-swapping");
      swapTimeoutId = window.setTimeout(() => {
        if (titleEl) titleEl.textContent = nextTitle;
        if (labelEl) labelEl.textContent = nextLabel;
        headlineBlock.classList.remove("is-swapping");
      }, 220);
    }

    function scheduleNext() {
      if (timerId) window.clearTimeout(timerId);
      if (prefersReducedMotion.matches || isPaused || isMenuOpen || document.hidden) {
        if (progressWrap) progressWrap.classList.add("is-paused");
        if (mobileProgressWrap) mobileProgressWrap.classList.add("is-paused");
        return;
      }
      if (progressWrap) progressWrap.classList.remove("is-paused");
      if (mobileProgressWrap) mobileProgressWrap.classList.remove("is-paused");
      timerId = window.setTimeout(() => {
        goToSlide(activeIndex + 1, "next");
      }, SLIDE_DURATION);
    }

    function goToSlide(targetIdx, direction) {
      if (!slides.length) return;
      const nextIdx = (targetIdx + slides.length) % slides.length;
      if (nextIdx === activeIndex && slides[activeIndex].classList.contains("is-active")) {
        restartProgressSegments(activeIndex);
        scheduleNext();
        return;
      }

      const prevSlide = slides[activeIndex];
      const nextSlide = slides[nextIdx];

      slides.forEach((s) => {
        s.classList.remove("is-previous", "is-entering-next", "is-entering-prev");
      });

      if (prevSlide) {
        prevSlide.classList.remove("is-active");
        prevSlide.classList.add("is-previous");
        prevSlide.setAttribute("aria-hidden", "true");
      }

      if (!prefersReducedMotion.matches) {
        nextSlide.classList.add(direction === "prev" ? "is-entering-prev" : "is-entering-next");
        void nextSlide.offsetWidth;
      }

      nextSlide.classList.add("is-active");
      nextSlide.setAttribute("aria-hidden", "false");

      if (!prefersReducedMotion.matches) {
        window.requestAnimationFrame(() => {
          nextSlide.classList.remove("is-entering-next", "is-entering-prev");
        });
      }

      activeIndex = nextIdx;
      if (counterEl) counterEl.textContent = formatTwo(activeIndex + 1);
      updateHeroCopy(nextSlide);
      restartProgressSegments(activeIndex);
      scheduleNext();
    }

    // Bind segmented progress hairlines (desktop & mobile)
    progressSegs.forEach((seg, idx) => {
      seg.addEventListener("click", () => {
        goToSlide(idx, idx < activeIndex ? "prev" : "next");
      });
    });

    mobileDots.forEach((dot, idx) => {
      dot.addEventListener("click", () => {
        goToSlide(idx, idx < activeIndex ? "prev" : "next");
      });
    });

    if (prevBtn) {
      prevBtn.addEventListener("click", () => goToSlide(activeIndex - 1, "prev"));
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", () => goToSlide(activeIndex + 1, "next"));
    }

    // Pause cleanly while hovering hero controls or top progress bars
    const pauseTargets = [prevBtn, nextBtn, progressWrap, mobileProgressWrap].filter(Boolean);
    pauseTargets.forEach((el) => {
      el.addEventListener("mouseenter", () => {
        isPaused = true;
        scheduleNext();
      });
      el.addEventListener("mouseleave", () => {
        isPaused = false;
        restartProgressSegments(activeIndex);
        scheduleNext();
      });
    });

    // Touch swipe support on hero viewport
    hero.addEventListener(
      "touchstart",
      (e) => {
        if (e.touches.length !== 1) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      },
      { passive: true }
    );

    hero.addEventListener(
      "touchend",
      (e) => {
        if (!e.changedTouches.length) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) >= 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          if (dx < 0) {
            goToSlide(activeIndex + 1, "next");
          } else {
            goToSlide(activeIndex - 1, "prev");
          }
        }
      },
      { passive: true }
    );

    // Keyboard Left/Right navigation while hero is in view
    document.addEventListener("keydown", (e) => {
      if (isMenuOpen) return;
      const tag = document.activeElement ? document.activeElement.tagName : "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (window.scrollY > hero.offsetHeight * 0.6) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        goToSlide(activeIndex + 1, "next");
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goToSlide(activeIndex - 1, "prev");
      }
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        if (timerId) window.clearTimeout(timerId);
        if (progressWrap) progressWrap.classList.add("is-paused");
        if (mobileProgressWrap) mobileProgressWrap.classList.add("is-paused");
      } else {
        restartProgressSegments(activeIndex);
        scheduleNext();
      }
    });

    // Initialize first slide cleanly
    restartProgressSegments(0);
    scheduleNext();
  }

  /* ========================================================================
     4. ACT III MODULE A — "INSIDE THE JOINERY" CROSSFADE LOUPE
     ======================================================================== */
  const LOUPE_DATA = {
    dadoed: {
      title: "Dadoed carcasses built to stay square for decades.",
      summary:
        "Mass-market cabinets rely on particle board, butt joints, and plastic corner clips. Every KH Woodworks carcass is machined from Grade-A hardwood plywood with interlocking dado joints, wood glue, and hidden fasteners—paired with solid-wood dovetail boxes on upper-tier drawers.",
      specs: [
        ["Carcass Core", "Grade-A hardwood plywood & solid wood frames"],
        ["Box Joinery", "Precision dadoed joints, glued with hidden fasteners"],
        ["Drawer Boxes", "Dovetail joinery on upper-tier solid-wood drawers"],
        ["Hardware Fit", "Full-extension soft-close roll-outs tuned in shop"],
      ],
    },
    concealed: {
      title: "Walk-in pantries hidden cleanly inside the elevation.",
      summary:
        "When storage is custom-built to your room's exact framing, tall pantry doors align flush with surrounding cabinetry—concealing generous corner shelving and full-depth organization behind continuous grain-matched wood.",
      specs: [
        ["Door Integration", "Seamless full-height pantry doors matched to cabinets"],
        ["Interior Layout", "Custom-spaced shelves and heavy-duty pull-out trays"],
        ["Space Yield", "Zero dead filler strips or wasted standard increments"],
        ["Finish Continuity", "Stained or sprayed in one batch for exact tone match"],
      ],
    },
    millwork: {
      title: "Architectural trim and casings milled to any profile.",
      summary:
        "Whether matching a historic Ellis County residence or framing clean modern doorways, we mill unlimited profiles in solid hardwood and cut razor-tight miters—including custom-scribed mantel recesses over uneven rock and stone hearths.",
      specs: [
        ["Profiles", "Unlimited custom casing, base, crown, and mantel profiles"],
        ["Corner Fit", "Tightly mitered solid hardwood doors, jambs, and trim"],
        ["Stone Scribing", "Mantels custom-scribed directly to rock and stone hearths"],
        ["Material", "Solid domestic hardwoods selected for straight grain"],
      ],
    },
    liveedge: {
      title: "Solid hardwood tables & bench-built joinery sized to your room.",
      summary:
        "From sculptural pedestal dining tables and built-in banquette nooks to hand-debarked live-edge black walnut slabs, every freestanding piece is flattened, mortised, and hand-finished in our Catharine shop for generations of daily use.",
      specs: [
        ["Timber", "Kiln-dried domestic walnut, white oak, and figured hardwoods"],
        ["Table Joinery", "Architectural pedestal bases & hand-debarked live-edge slabs"],
        ["Top Finish", "Durable hand-rubbed satin coats built for daily dining"],
        ["Base & Scale", "Sized exactly for your dining room, nook, or conference table"],
      ],
    },
  };

  document.querySelectorAll("[data-loupe]").forEach((loupeEl) => {
    const tabs = Array.from(loupeEl.querySelectorAll("[data-loupe-tab]"));
    const imgs = Array.from(loupeEl.querySelectorAll("[data-loupe-img]"));
    const details = loupeEl.querySelector("[data-loupe-details]");
    const titleEl = loupeEl.querySelector("[data-loupe-title]");
    const summaryEl = loupeEl.querySelector("[data-loupe-summary]");
    const specsEl = loupeEl.querySelector("[data-loupe-specs]");
    let loupeTimer = null;

    function activateTab(key) {
      const entry = LOUPE_DATA[key];
      if (!entry) return;

      tabs.forEach((tab) => {
        const active = tab.getAttribute("data-loupe-tab") === key;
        tab.setAttribute("aria-selected", active ? "true" : "false");
        tab.tabIndex = active ? 0 : -1;
      });

      // Crossfade-through-black: dim active image briefly, then bring next up cleanly
      imgs.forEach((img) => {
        img.classList.toggle("is-active", img.getAttribute("data-loupe-img") === key);
      });

      if (loupeTimer) window.clearTimeout(loupeTimer);
      if (details && !prefersReducedMotion.matches) {
        details.classList.add("is-fading");
      }

      loupeTimer = window.setTimeout(
        () => {
          if (titleEl) titleEl.textContent = entry.title;
          if (summaryEl) summaryEl.textContent = entry.summary;
          if (specsEl) {
            specsEl.innerHTML = entry.specs
              .map(
                ([k, v]) =>
                  `<li><span class="spec-list__k">${k}</span><span class="spec-list__v">${v}</span></li>`
              )
              .join("");
          }
          if (details) details.classList.remove("is-fading");
        },
        prefersReducedMotion.matches ? 0 : 140
      );
    }

    tabs.forEach((tab, idx) => {
      tab.addEventListener("click", () => activateTab(tab.getAttribute("data-loupe-tab")));
      tab.addEventListener("keydown", (e) => {
        let nextIdx = null;
        if (e.key === "ArrowRight") nextIdx = (idx + 1) % tabs.length;
        if (e.key === "ArrowLeft") nextIdx = (idx - 1 + tabs.length) % tabs.length;
        if (e.key === "Home") nextIdx = 0;
        if (e.key === "End") nextIdx = tabs.length - 1;
        if (nextIdx !== null) {
          e.preventDefault();
          tabs[nextIdx].focus();
          activateTab(tabs[nextIdx].getAttribute("data-loupe-tab"));
        }
      });
    });
  });

  /* ========================================================================
     5. ACT III MODULE B — INTERACTIVE HARDWOOD & FINISH EXPLORER
     ======================================================================== */
  const WOOD_DATA = {
    "white-oak": {
      name: "White Oak",
      tone: "Warm Sand · Linear Architectural Grain",
      desc: "Calm, straight-grained hardwood that bridges modern minimalism and timeless Kansas warmth. Finished in water-clear matte or lightly toned custom stains without yellowing.",
      finish: "Clear satin conversion varnish or custom soft-driftwood stain",
      spaces: "Kitchen cabinetry, hearth built-ins, range hoods, and architectural vanities",
      briefValue: "White Oak",
    },
    "black-walnut": {
      name: "Black Walnut",
      tone: "Deep Espresso Heartwood · Organic Figure",
      desc: "Rich chocolate-brown domestic hardwood prized for unmistakable depth and natural variation. Ages gracefully into a warm burnished luster with minimal stain needed.",
      finish: "Hand-rubbed clear satin topcoat to showcase natural heartwood",
      spaces: "Statement bathroom vanities, wine bars, walk-in pantry walls, and river tables",
      briefValue: "Black Walnut",
    },
    "rustic-hickory": {
      name: "Rustic Hickory",
      tone: "High-Contrast Golden Sapwood & Dark Heartwood",
      desc: "One of the densest, hardest domestic timbers available. Dramatic grain character and natural mineral variation give family kitchens unmistakable Western Kansas personality.",
      finish: "Natural clear coat or warm amber stain paired with matte black accents",
      spaces: "Hard-working family kitchens, islands, pantry walls, and heavy-use mudrooms",
      briefValue: "Rustic Hickory",
    },
    "american-cherry": {
      name: "American Cherry",
      tone: "Warm Russet · Fine Silky Grain",
      desc: "Smooth, tight-pored hardwood with refined warmth that naturally deepens into rich amber tones as it sees daylight. Takes custom glaze and hand-wiped stains effortlessly.",
      finish: "Custom hand-wiped stain or clear satin protective coat",
      spaces: "Heirloom kitchens, fireplace mantels, library built-ins, and fine trim",
      briefValue: "American Cherry",
    },
    "hard-maple": {
      name: "Hard Maple",
      tone: "Creamy Pale Blonde · Ultra-Smooth Surface",
      desc: "Dense, fine, uniform grain that finishes silky smooth under both light natural clear coats and custom sprayed cabinetry paints—and our go-to choice for dovetail drawer boxes.",
      finish: "Natural clear coat, light blonde stain, or smooth opaque paint",
      spaces: "Laundry rooms, mudrooms, bright kitchens, and dovetail drawer interiors",
      briefValue: "Hard Maple",
    },
    "painted-shaker": {
      name: "Custom Painted Shaker",
      tone: "Color-Matched Architectural Enamel · Zero MDF",
      desc: "Any paint color you envision—warm linen white, deep spruce, or matte obsidian—sprayed in our shop over solid maple rails and Grade-A panels for a factory-smooth finish.",
      finish: "Catalyzed fine-sprayed custom paint matched to your architectural palette",
      spaces: "Architectural fireplace mantels, inset shaker perimeters, contrast islands, and vanities",
      briefValue: "Custom Painted Shaker",
    },
  };

  let selectWoodInBrief = null;

  document.querySelectorAll("[data-wood-explorer]").forEach((explorer) => {
    const swatches = Array.from(explorer.querySelectorAll("[data-wood-swatch]"));
    const imgs = Array.from(explorer.querySelectorAll("[data-wood-img]"));
    const infoEl = explorer.querySelector("[data-wood-info]");
    const nameEl = explorer.querySelector("[data-wood-name]");
    const toneEl = explorer.querySelector("[data-wood-tone]");
    const descEl = explorer.querySelector("[data-wood-desc]");
    const finishEl = explorer.querySelector("[data-wood-finish]");
    const spacesEl = explorer.querySelector("[data-wood-spaces]");
    const ctaEl = explorer.querySelector("[data-wood-cta]");
    let currentWoodKey = "white-oak";
    let woodTimer = null;

    function activateWood(key) {
      const entry = WOOD_DATA[key];
      if (!entry) return;
      currentWoodKey = key;

      swatches.forEach((btn) => {
        btn.setAttribute("aria-pressed", btn.getAttribute("data-wood-swatch") === key ? "true" : "false");
      });

      imgs.forEach((img) => {
        img.classList.toggle("is-active", img.getAttribute("data-wood-img") === key);
      });

      if (woodTimer) window.clearTimeout(woodTimer);
      if (infoEl && !prefersReducedMotion.matches) {
        infoEl.classList.add("is-fading");
      }

      woodTimer = window.setTimeout(
        () => {
          if (nameEl) nameEl.textContent = entry.name;
          if (toneEl) toneEl.textContent = entry.tone;
          if (descEl) descEl.textContent = entry.desc;
          if (finishEl) finishEl.textContent = entry.finish;
          if (spacesEl) spacesEl.textContent = entry.spaces;
          if (ctaEl) {
            const targetMode = ctaEl.getAttribute("data-wood-cta");
            if (targetMode === "inquire") {
              ctaEl.setAttribute("href", `inquire.html?wood=${encodeURIComponent(key)}`);
            } else {
              ctaEl.setAttribute("href", "#project-brief");
            }
          }
          if (infoEl) infoEl.classList.remove("is-fading");
        },
        prefersReducedMotion.matches ? 0 : 120
      );
    }

    swatches.forEach((btn) => {
      btn.addEventListener("click", () => activateWood(btn.getAttribute("data-wood-swatch")));
    });

    if (ctaEl && ctaEl.getAttribute("data-wood-cta") === "inline") {
      ctaEl.addEventListener("click", (e) => {
        if (typeof selectWoodInBrief === "function" && WOOD_DATA[currentWoodKey]) {
          e.preventDefault();
          selectWoodInBrief(WOOD_DATA[currentWoodKey].briefValue);
        }
      });
    }
  });

  /* ========================================================================
     6. WORK PAGE — STICKY LEFT FILTER RAIL + FULL-SCREEN DARKROOM LIGHTBOX
     ======================================================================== */
  const workIndex = document.querySelector("[data-work-index]");
  if (workIndex) {
    const filterBtns = Array.from(workIndex.querySelectorAll("[data-filter]"));
    const plates = Array.from(workIndex.querySelectorAll("[data-project-plate]"));
    const countBanner = workIndex.querySelector("[data-visible-count]");
    const lightbox = document.querySelector("[data-lightbox]");
    const lbImg = lightbox ? lightbox.querySelector("[data-lb-img]") : null;
    const lbTitle = lightbox ? lightbox.querySelector("[data-lb-title]") : null;
    const lbSub = lightbox ? lightbox.querySelector("[data-lb-sub]") : null;
    const lbCount = lightbox ? lightbox.querySelector("[data-lb-count]") : null;
    const lbInquire = lightbox ? lightbox.querySelector("[data-lb-inquire]") : null;
    const lbClose = lightbox ? lightbox.querySelector("[data-lb-close]") : null;
    const lbPrev = lightbox ? lightbox.querySelector("[data-lb-prev]") : null;
    const lbNext = lightbox ? lightbox.querySelector("[data-lb-next]") : null;

    let visiblePlates = plates.slice();
    let lbIndex = 0;
    let isLightboxOpen = false;
    let lastFocusedBeforeLb = null;

    function applyFilter(cat, updateHash) {
      const normalized = cat || "all";
      const hasMatch = filterBtns.some((b) => b.getAttribute("data-filter") === normalized);
      const activeCat = hasMatch ? normalized : "all";

      filterBtns.forEach((btn) => {
        btn.setAttribute(
          "aria-pressed",
          btn.getAttribute("data-filter") === activeCat ? "true" : "false"
        );
      });

      visiblePlates = [];
      plates.forEach((plate) => {
        const pCat = plate.getAttribute("data-category");
        const show = activeCat === "all" || pCat === activeCat;
        plate.hidden = !show;
        plate.classList.remove("project-plate--wide", "project-plate--offset");
        if (show) visiblePlates.push(plate);
      });

      // Apply calm architectural asymmetric rhythm on multi-item sets
      visiblePlates.forEach((plate, idx) => {
        if (visiblePlates.length === 1) {
          plate.classList.add("project-plate--wide");
        } else if (activeCat === "all" && idx % 5 === 0) {
          plate.classList.add("project-plate--wide");
        } else if (activeCat !== "all" && idx === 0 && visiblePlates.length >= 3) {
          plate.classList.add("project-plate--wide");
        } else {
          // Determine column slot among non-wide plates for quiet stagger
          const prevWasWide = idx > 0 && visiblePlates[idx - 1].classList.contains("project-plate--wide");
          if (!prevWasWide && idx % 2 === 1) {
            plate.classList.add("project-plate--offset");
          }
        }
      });

      if (countBanner) {
        countBanner.textContent = `${visiblePlates.length} ${
          visiblePlates.length === 1 ? "project" : "projects"
        }`;
      }

      if (updateHash && window.history && window.history.replaceState) {
        const nextUrl = activeCat === "all" ? window.location.pathname : `#${activeCat}`;
        window.history.replaceState(null, "", nextUrl);
      }
    }

    filterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        applyFilter(btn.getAttribute("data-filter"), true);
      });
    });

    // Honor deep-link hashes such as work.html#kitchens or work.html#built-ins
    const initialHash = window.location.hash.replace("#", "").toLowerCase();
    applyFilter(initialHash || "all", false);

    window.addEventListener("hashchange", () => {
      const nextHash = window.location.hash.replace("#", "").toLowerCase();
      applyFilter(nextHash || "all", false);
    });

    // Darkroom Lightbox Viewer
    function renderLightbox(index) {
      if (!lightbox || !visiblePlates.length) return;
      lbIndex = (index + visiblePlates.length) % visiblePlates.length;
      const plate = visiblePlates[lbIndex];
      const fullSrc = plate.getAttribute("data-full-src") || "";
      const title = plate.getAttribute("data-title") || "";
      const catLabel = plate.getAttribute("data-cat-label") || "";
      const note = plate.getAttribute("data-note") || "";
      const spaceParam = plate.getAttribute("data-space-param") || "";

      if (lbImg) {
        lbImg.src = fullSrc;
        lbImg.alt = title;
      }
      if (lbTitle) lbTitle.textContent = title;
      if (lbSub) lbSub.textContent = `${catLabel} — ${note}`;
      if (lbCount) {
        lbCount.textContent = `${String(lbIndex + 1).padStart(2, "0")} / ${String(
          visiblePlates.length
        ).padStart(2, "0")}`;
      }
      if (lbInquire) {
        lbInquire.setAttribute(
          "href",
          spaceParam ? `inquire.html?space=${encodeURIComponent(spaceParam)}` : "inquire.html"
        );
      }
    }

    function openLightbox(plate) {
      if (!lightbox) return;
      const idx = visiblePlates.indexOf(plate);
      if (idx === -1) return;
      lastFocusedBeforeLb = document.activeElement;
      isLightboxOpen = true;
      renderLightbox(idx);
      lightbox.classList.add("is-open");
      lightbox.setAttribute("aria-hidden", "false");
      document.body.classList.add("is-lightbox-open");
      if (lbClose) lbClose.focus();
    }

    function closeLightbox() {
      if (!lightbox || !isLightboxOpen) return;
      isLightboxOpen = false;
      lightbox.classList.remove("is-open");
      lightbox.setAttribute("aria-hidden", "true");
      document.body.classList.remove("is-lightbox-open");
      if (lastFocusedBeforeLb && typeof lastFocusedBeforeLb.focus === "function") {
        lastFocusedBeforeLb.focus();
      }
    }

    plates.forEach((plate) => {
      const trigger = plate.querySelector("[data-plate-open]");
      if (trigger) {
        trigger.addEventListener("click", () => openLightbox(plate));
      }
    });

    if (lbClose) lbClose.addEventListener("click", closeLightbox);
    if (lbPrev) lbPrev.addEventListener("click", () => renderLightbox(lbIndex - 1));
    if (lbNext) lbNext.addEventListener("click", () => renderLightbox(lbIndex + 1));

    if (lightbox) {
      lightbox.addEventListener("click", (e) => {
        if (e.target === lightbox || e.target.classList.contains("lightbox__stage")) {
          closeLightbox();
        }
      });

      document.addEventListener("keydown", (e) => {
        if (!isLightboxOpen) return;
        if (e.key === "Escape") {
          e.preventDefault();
          closeLightbox();
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          renderLightbox(lbIndex + 1);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          renderLightbox(lbIndex - 1);
        }
      });
    }
  }

  /* ========================================================================
     7. GUIDED 3-STEP PROJECT BRIEF CONFIGURATOR (Home & Inquire)
     ======================================================================== */
  const briefRoot = document.querySelector("[data-project-brief]");
  if (briefRoot) {
    const stepBtns = Array.from(briefRoot.querySelectorAll("[data-step-btn]"));
    const panes = Array.from(briefRoot.querySelectorAll("[data-step-pane]"));
    const backBtn = briefRoot.querySelector("[data-brief-back]");
    const nextBtn = briefRoot.querySelector("[data-brief-next]");

    const spaceTiles = Array.from(briefRoot.querySelectorAll("[data-space-choice]"));
    const woodTiles = Array.from(briefRoot.querySelectorAll("[data-wood-choice]"));
    const stageTiles = Array.from(briefRoot.querySelectorAll("[data-stage-choice]"));

    const nameInput = briefRoot.querySelector("[data-brief-name]");
    const contactInput = briefRoot.querySelector("[data-brief-contact]");
    const communityInput = briefRoot.querySelector("[data-brief-community]");
    const timelineInput = briefRoot.querySelector("[data-brief-timeline]");
    const notesInput = briefRoot.querySelector("[data-brief-notes]");

    const sumSpaces = briefRoot.querySelector("[data-sum-spaces]");
    const sumWood = briefRoot.querySelector("[data-sum-wood]");
    const sumStage = briefRoot.querySelector("[data-sum-stage]");
    const sumLocation = briefRoot.querySelector("[data-sum-location]");
    const sumTimeline = briefRoot.querySelector("[data-sum-timeline]");
    const sumContact = briefRoot.querySelector("[data-sum-contact]");

    const emailAction = briefRoot.querySelector("[data-brief-email]");
    const copyBtn = briefRoot.querySelector("[data-brief-copy]");
    const statusEl = briefRoot.querySelector("[data-brief-status]");
    const spaceHintEl = briefRoot.querySelector("[data-space-hint]");
    const preselectNoteEl = briefRoot.querySelector("[data-brief-preselect]");

    let currentStep = 1;
    const state = {
      spaces: [],
      wood: "White Oak",
      stage: "Remodel",
      name: "",
      contact: "",
      community: "Hays, KS",
      timeline: "Flexible / Exploring Options",
      notes: "",
    };

    function setStep(step) {
      currentStep = Math.max(1, Math.min(3, step));
      stepBtns.forEach((btn) => {
        const active = Number(btn.getAttribute("data-step-btn")) === currentStep;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-current", active ? "step" : "false");
      });
      panes.forEach((pane) => {
        const active = Number(pane.getAttribute("data-step-pane")) === currentStep;
        pane.classList.toggle("is-active", active);
      });
      if (backBtn) backBtn.hidden = currentStep === 1;
      if (nextBtn) {
        nextBtn.hidden = currentStep === 3;
        nextBtn.textContent = currentStep === 1 ? "Next: Material Direction" : "Next: Contact & Timeline";
      }
    }

    function buildFormattedBrief() {
      const lines = [
        "KH Woodworks — Project Inquiry Brief",
        "------------------------------------",
        `Spaces: ${state.spaces.length ? state.spaces.join(", ") : "Not yet selected"}`,
        `Wood / Finish Direction: ${state.wood || "Still deciding"}`,
        `Project Scope: ${state.stage || "Not specified"}`,
        `Community: ${state.community || "Hays / Ellis County area"}`,
        `Timeline: ${state.timeline || "Flexible"}`,
      ];
      if (state.name.trim()) lines.push(`Name: ${state.name.trim()}`);
      if (state.contact.trim()) lines.push(`Phone / Email: ${state.contact.trim()}`);
      if (state.notes.trim()) {
        lines.push("", "Project Notes & Dimensions:", state.notes.trim());
      }
      return lines.join("\n");
    }

    function syncSummary() {
      const hasSpaces = state.spaces.length > 0;
      if (sumSpaces) {
        sumSpaces.textContent = hasSpaces ? state.spaces.join(", ") : "Not yet selected";
        sumSpaces.classList.toggle("is-placeholder", !hasSpaces);
      }
      if (spaceHintEl) {
        spaceHintEl.textContent = hasSpaces
          ? "Select one or more categories — we often build whole-home cabinetry and millwork together."
          : "Select at least one space — pick any room or custom piece below.";
        spaceHintEl.classList.toggle("is-empty", !hasSpaces);
      }
      if (sumWood) sumWood.textContent = state.wood;
      if (sumStage) sumStage.textContent = state.stage;
      if (sumLocation) sumLocation.textContent = state.community || "Hays, KS";
      if (sumTimeline) sumTimeline.textContent = state.timeline || "Flexible";
      if (sumContact) {
        const parts = [state.name.trim(), state.contact.trim()].filter(Boolean);
        sumContact.textContent = parts.length ? parts.join(" · ") : "Add in Step 03 (optional)";
      }

      if (emailAction) {
        const subjectSpace = hasSpaces ? state.spaces[0] : "Custom Woodworking";
        const subject = `Project Inquiry: ${subjectSpace} — ${state.community || "Kansas"}`;
        const body = buildFormattedBrief();
        emailAction.setAttribute(
          "href",
          `mailto:khwoodworksco@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
        );
      }
    }

    function syncTileStates() {
      spaceTiles.forEach((tile) => {
        const val = tile.getAttribute("data-space-choice");
        tile.setAttribute("aria-pressed", state.spaces.includes(val) ? "true" : "false");
      });
      woodTiles.forEach((tile) => {
        const val = tile.getAttribute("data-wood-choice");
        tile.setAttribute("aria-pressed", state.wood === val ? "true" : "false");
      });
      stageTiles.forEach((tile) => {
        const val = tile.getAttribute("data-stage-choice");
        tile.setAttribute("aria-pressed", state.stage === val ? "true" : "false");
      });
    }

    selectWoodInBrief = function (woodLabel) {
      if (!woodLabel) return;
      state.wood = woodLabel;
      syncTileStates();
      syncSummary();
      setStep(1);
      if (preselectNoteEl) {
        preselectNoteEl.textContent = `Finish pre-selected (${woodLabel}) — pick your room(s) below`;
        preselectNoteEl.hidden = false;
      }
      const briefSection = briefRoot.closest(".brief-section") || briefRoot;
      if (window.history && window.history.replaceState && briefSection.id) {
        window.history.replaceState(null, "", `#${briefSection.id}`);
      }
      briefSection.scrollIntoView({
        behavior: prefersReducedMotion.matches ? "auto" : "smooth",
        block: "start",
      });
    };

    // Space multi-select tiles (every tile toggles freely with no deselect lock)
    spaceTiles.forEach((tile) => {
      tile.addEventListener("click", () => {
        const val = tile.getAttribute("data-space-choice");
        if (state.spaces.includes(val)) {
          state.spaces = state.spaces.filter((s) => s !== val);
        } else {
          state.spaces.push(val);
        }
        syncTileStates();
        syncSummary();
      });
    });

    // Wood single-select tiles
    woodTiles.forEach((tile) => {
      tile.addEventListener("click", () => {
        state.wood = tile.getAttribute("data-wood-choice");
        syncTileStates();
        syncSummary();
      });
    });

    // Project stage single-select tiles
    stageTiles.forEach((tile) => {
      tile.addEventListener("click", () => {
        state.stage = tile.getAttribute("data-stage-choice");
        syncTileStates();
        syncSummary();
      });
    });

    // Step buttons & nav
    stepBtns.forEach((btn) => {
      btn.addEventListener("click", () => setStep(Number(btn.getAttribute("data-step-btn"))));
    });
    if (backBtn) backBtn.addEventListener("click", () => setStep(currentStep - 1));
    if (nextBtn) nextBtn.addEventListener("click", () => setStep(currentStep + 1));

    // Form inputs live binding
    if (nameInput) {
      nameInput.addEventListener("input", () => {
        state.name = nameInput.value;
        syncSummary();
      });
    }
    if (contactInput) {
      contactInput.addEventListener("input", () => {
        state.contact = contactInput.value;
        syncSummary();
      });
    }
    if (communityInput) {
      communityInput.addEventListener("input", () => {
        state.community = communityInput.value;
        syncSummary();
      });
    }
    if (timelineInput) {
      timelineInput.addEventListener("change", () => {
        state.timeline = timelineInput.value;
        syncSummary();
      });
    }
    if (notesInput) {
      notesInput.addEventListener("input", () => {
        state.notes = notesInput.value;
        syncSummary();
      });
    }

    // Copy Brief to Text 785-829-0504
    if (copyBtn) {
      copyBtn.addEventListener("click", async () => {
        const text = buildFormattedBrief();
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(text);
          } else {
            const ta = document.createElement("textarea");
            ta.value = text;
            ta.setAttribute("readonly", "");
            ta.style.position = "fixed";
            ta.style.opacity = "0";
            document.body.appendChild(ta);
            ta.select();
            document.execCommand("copy");
            document.body.removeChild(ta);
          }
          if (statusEl) {
            statusEl.textContent =
              "Brief copied. Paste into a text to 785-829-0504 or send directly by email.";
          }
        } catch (_err) {
          if (statusEl) {
            statusEl.textContent =
              "Unable to access clipboard — use Email Inquiry above or call/text 785-829-0504.";
          }
        }
      });
    }

    // Apply ?wood= and ?space= query parameters on inquire.html
    const params = new URLSearchParams(window.location.search);
    const woodParam = params.get("wood");
    const spaceParam = params.get("space");

    if (woodParam && WOOD_DATA[woodParam]) {
      state.wood = WOOD_DATA[woodParam].briefValue;
      if (preselectNoteEl) {
        preselectNoteEl.textContent = `Finish pre-selected (${state.wood}) — pick your room(s) below`;
        preselectNoteEl.hidden = false;
      }
    }

    const SPACE_PARAM_MAP = {
      kitchens: "Kitchen Cabinets",
      millwork: "Millwork & Trim",
      "built-ins": "Built-In Furniture",
      bathrooms: "Bathroom Vanity",
      mantels: "Fireplace Mantel",
      laundry: "Laundry & Mudroom",
      commercial: "Commercial Space",
      tables: "Custom Table",
    };

    if (spaceParam && SPACE_PARAM_MAP[spaceParam]) {
      state.spaces = [SPACE_PARAM_MAP[spaceParam]];
    }

    syncTileStates();
    syncSummary();
    setStep(1);
  }
})();
