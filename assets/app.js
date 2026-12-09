(function () {
  "use strict";

  document.documentElement.classList.add("js-ready");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ========================================================================
     1. ADAPTIVE LIQUID-GLASS WOOD-GRAIN NAVBAR STATE
     ======================================================================== */
  const navMode = document.body.getAttribute("data-nav-mode") || "light";
  const heroEl = document.querySelector("[data-hero]");
  const darkSections = Array.from(document.querySelectorAll("[data-dark-section]"));

  function syncNavbar() {
    if (navMode === "hero") {
      const heroThreshold = heroEl ? Math.max(120, heroEl.offsetHeight - 110) : 240;
      document.body.classList.toggle("is-scrolled", window.scrollY > heroThreshold);
    }

    let overDark = false;
    for (let i = 0; i < darkSections.length; i++) {
      const rect = darkSections[i].getBoundingClientRect();
      if (rect.top <= 68 && rect.bottom >= 44) {
        overDark = true;
        break;
      }
    }
    document.body.classList.toggle("is-on-dark", overDark);
  }

  syncNavbar();
  window.addEventListener("scroll", syncNavbar, { passive: true });
  window.addEventListener("resize", syncNavbar, { passive: true });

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
    if (menuOpenBtn) menuOpenBtn.setAttribute("aria-expanded", "true");
    if (menuCloseBtn) menuCloseBtn.focus();
  }

  function closeMenu() {
    if (!menuOverlay || !menuOpen) return;
    menuOpen = false;
    menuOverlay.classList.remove("is-open");
    menuOverlay.setAttribute("aria-hidden", "true");
    document.body.classList.remove("is-locked");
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
     4. ACT I — FULL-SCREEN CYCLING & ZOOMING ARCHITECTURAL HERO
     ======================================================================== */
  if (heroEl) {
    const SLIDE_MS = 6200;
    const slides = Array.from(heroEl.querySelectorAll("[data-hero-slide]"));
    const segs = Array.from(heroEl.querySelectorAll("[data-hero-seg]"));
    const progressWrap = heroEl.querySelector("[data-hero-progress]");
    const copyBlock = heroEl.querySelector("[data-hero-copy]");
    const kickerEl = heroEl.querySelector("[data-hero-kicker]");
    const titleEl = heroEl.querySelector("[data-hero-title]");
    const subEl = heroEl.querySelector("[data-hero-sub]");
    const tagEl = heroEl.querySelector("[data-hero-tag]");
    const counterEl = heroEl.querySelector("[data-hero-current]");
    const prevBtn = heroEl.querySelector("[data-hero-prev]");
    const nextBtn = heroEl.querySelector("[data-hero-next]");

    let current = 0;
    let timer = null;
    let swapTimer = null;
    let paused = false;
    let touchX = 0;
    let touchY = 0;

    function fmt2(n) {
      return String(n).padStart(2, "0");
    }

    function syncProgress(idx) {
      segs.forEach((seg, i) => {
        seg.classList.remove("is-active", "is-done");
        seg.setAttribute("aria-current", i === idx ? "true" : "false");
        if (i < idx) seg.classList.add("is-done");
      });
      const active = segs[idx];
      if (active) {
        void active.offsetWidth;
        active.classList.add("is-active");
      }
    }

    function updateCopy(slide) {
      const k = slide.getAttribute("data-kicker") || "";
      const t = slide.getAttribute("data-title") || "";
      const s = slide.getAttribute("data-sub") || "";
      const tag = slide.getAttribute("data-tag") || "";

      if (!copyBlock || reducedMotion.matches) {
        if (kickerEl) kickerEl.textContent = k;
        if (titleEl) titleEl.textContent = t;
        if (subEl) subEl.textContent = s;
        if (tagEl) tagEl.textContent = tag;
        return;
      }

      if (swapTimer) clearTimeout(swapTimer);
      copyBlock.classList.add("is-swapping");
      swapTimer = setTimeout(() => {
        if (kickerEl) kickerEl.textContent = k;
        if (titleEl) titleEl.textContent = t;
        if (subEl) subEl.textContent = s;
        if (tagEl) tagEl.textContent = tag;
        copyBlock.classList.remove("is-swapping");
      }, 210);
    }

    function schedule() {
      if (timer) clearTimeout(timer);
      if (reducedMotion.matches || paused || menuOpen || document.hidden) {
        if (progressWrap) progressWrap.classList.add("is-paused");
        return;
      }
      if (progressWrap) progressWrap.classList.remove("is-paused");
      timer = setTimeout(() => goTo(current + 1, "next"), SLIDE_MS);
    }

    function goTo(target, dir) {
      if (!slides.length) return;
      const next = (target + slides.length) % slides.length;
      if (next === current && slides[current].classList.contains("is-active")) {
        syncProgress(current);
        schedule();
        return;
      }

      const prevSlide = slides[current];
      const nextSlide = slides[next];

      slides.forEach((s) => s.classList.remove("is-previous", "is-entering-next", "is-entering-prev"));
      if (prevSlide) {
        prevSlide.classList.remove("is-active");
        prevSlide.classList.add("is-previous");
        prevSlide.setAttribute("aria-hidden", "true");
      }

      if (!reducedMotion.matches) {
        nextSlide.classList.add(dir === "prev" ? "is-entering-prev" : "is-entering-next");
        void nextSlide.offsetWidth;
      }

      nextSlide.classList.add("is-active");
      nextSlide.setAttribute("aria-hidden", "false");

      if (!reducedMotion.matches) {
        requestAnimationFrame(() => {
          nextSlide.classList.remove("is-entering-next", "is-entering-prev");
        });
      }

      current = next;
      if (counterEl) counterEl.textContent = fmt2(current + 1);
      updateCopy(nextSlide);
      syncProgress(current);
      schedule();
    }

    segs.forEach((seg, idx) => {
      seg.addEventListener("click", () => goTo(idx, idx < current ? "prev" : "next"));
    });
    if (prevBtn) prevBtn.addEventListener("click", () => goTo(current - 1, "prev"));
    if (nextBtn) nextBtn.addEventListener("click", () => goTo(current + 1, "next"));

    [prevBtn, nextBtn, progressWrap].filter(Boolean).forEach((el) => {
      el.addEventListener("mouseenter", () => {
        paused = true;
        schedule();
      });
      el.addEventListener("mouseleave", () => {
        paused = false;
        syncProgress(current);
        schedule();
      });
    });

    heroEl.addEventListener("touchstart", (e) => {
      if (!e.touches.length) return;
      touchX = e.touches[0].clientX;
      touchY = e.touches[0].clientY;
    }, { passive: true });

    heroEl.addEventListener("touchend", (e) => {
      if (!e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - touchX;
      const dy = e.changedTouches[0].clientY - touchY;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        goTo(dx < 0 ? current + 1 : current - 1, dx < 0 ? "next" : "prev");
      }
    }, { passive: true });

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) syncProgress(current);
      schedule();
    });

    syncProgress(0);
    schedule();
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
    const lbPrev = lb.querySelector("[data-lb-prev]");
    const lbNext = lb.querySelector("[data-lb-next]");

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
      renderLb(idx);
      if (lbClose) lbClose.focus();
    }

    function closeLb() {
      if (lb.hidden) return;
      lb.hidden = true;
      document.body.classList.remove("is-locked");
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
    if (lbPrev) lbPrev.addEventListener("click", () => renderLb(activeIdx - 1));
    if (lbNext) lbNext.addEventListener("click", () => renderLb(activeIdx + 1));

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
