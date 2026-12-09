(function () {
  "use strict";

  var prefersReducedMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function $$(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  /* ========================================================================
     1. Floating Navbar Dropdown & Top-Anchored Mobile Sheet
     ======================================================================== */
  function initNavigation() {
    var dropdown = document.querySelector("[data-nav-dropdown]");
    var dropBtn = dropdown ? dropdown.querySelector("[data-nav-dropdown-btn]") : null;
    var mobileToggle = document.querySelector("[data-mobile-menu-toggle]");
    var mobileBackdrop = document.querySelector("[data-mobile-sheet-backdrop]");
    var mobileSheet = document.querySelector("[data-mobile-sheet]");

    function setDropdownOpen(open) {
      if (!dropdown || !dropBtn) return;
      dropdown.classList.toggle("is-open", open);
      dropBtn.setAttribute("aria-expanded", open ? "true" : "false");
    }

    function setMobileOpen(open) {
      if (!mobileToggle || !mobileBackdrop) return;
      mobileBackdrop.classList.toggle("is-open", open);
      mobileBackdrop.setAttribute("aria-hidden", open ? "false" : "true");
      mobileToggle.setAttribute("aria-expanded", open ? "true" : "false");
      mobileToggle.setAttribute(
        "aria-label",
        open ? "Close navigation menu" : "Open navigation menu"
      );
      document.body.style.overflow = open ? "hidden" : "";
    }

    if (dropBtn) {
      dropBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        var next = !dropdown.classList.contains("is-open");
        setDropdownOpen(next);
      });

      $$(".nav-dropdown__item", dropdown).forEach(function (link) {
        link.addEventListener("click", function () {
          setDropdownOpen(false);
        });
      });
    }

    if (mobileToggle && mobileBackdrop) {
      mobileToggle.addEventListener("click", function () {
        var next = !mobileBackdrop.classList.contains("is-open");
        setDropdownOpen(false);
        setMobileOpen(next);
      });

      mobileBackdrop.addEventListener("click", function (e) {
        if (mobileSheet && !mobileSheet.contains(e.target)) {
          setMobileOpen(false);
        }
      });

      $$("a", mobileBackdrop).forEach(function (link) {
        link.addEventListener("click", function () {
          setMobileOpen(false);
        });
      });
    }

    document.addEventListener("mousedown", function (e) {
      if (dropdown && dropdown.classList.contains("is-open") && !dropdown.contains(e.target)) {
        setDropdownOpen(false);
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        setDropdownOpen(false);
        setMobileOpen(false);
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth >= 1024 && mobileBackdrop && mobileBackdrop.classList.contains("is-open")) {
        setMobileOpen(false);
      }
    });
  }

  /* ========================================================================
     2. Hero Focus Card + Synced Showcase Hero Cross-Dissolve
     ======================================================================== */
  function initHero() {
    var root = document.querySelector("[data-hero-root]");
    if (!root) return;

    var slides = $$("[data-hero-slide]", root);
    var focusCard = root.querySelector("[data-hero-focus]");
    var segBtns = $$("[data-focus-seg]", root);
    var panels = $$("[data-focus-panel]", root);
    var mobBtns = $$("[data-hero-mob-btn]", root);
    var mobLabel = root.querySelector("[data-hero-mob-label]");

    if (!slides.length) return;

    var current = 0;
    var total = slides.length;
    var mobileTimer = null;

    function restartProgress(btn) {
      var fill = btn ? btn.querySelector(".hero-focus__seg-fill") : null;
      if (!fill) return;
      fill.style.animation = "none";
      void fill.offsetWidth;
      fill.style.animation = "";
    }

    function goTo(index) {
      current = ((index % total) + total) % total;

      slides.forEach(function (slide, i) {
        slide.classList.toggle("is-active", i === current);
      });

      segBtns.forEach(function (btn, i) {
        btn.classList.toggle("is-active", i === current);
        btn.classList.toggle("is-past", i < current);
        btn.setAttribute("aria-pressed", i === current ? "true" : "false");
        if (i === current) {
          restartProgress(btn);
        }
      });

      panels.forEach(function (panel, i) {
        var active = i === current;
        panel.classList.toggle("is-active", active);
        panel.setAttribute("aria-hidden", active ? "false" : "true");
        panel.tabIndex = active ? 0 : -1;
      });

      mobBtns.forEach(function (btn, i) {
        btn.classList.toggle("is-active", i === current);
        btn.setAttribute("aria-pressed", i === current ? "true" : "false");
      });

      if (mobLabel && segBtns[current]) {
        mobLabel.textContent = segBtns[current].getAttribute("data-slide-label") || "";
      }
    }

    segBtns.forEach(function (btn, i) {
      btn.addEventListener("click", function () {
        goTo(i);
      });

      var fill = btn.querySelector(".hero-focus__seg-fill");
      if (fill) {
        fill.addEventListener("animationend", function () {
          if (i === current && !prefersReducedMotion && window.innerWidth >= 1024) {
            goTo(current + 1);
          }
        });
      }
    });

    mobBtns.forEach(function (btn, i) {
      btn.addEventListener("click", function () {
        goTo(i);
        resetMobileTimer();
      });
    });

    if (focusCard) {
      focusCard.addEventListener("mouseenter", function () {
        focusCard.classList.add("is-paused");
      });
      focusCard.addEventListener("mouseleave", function () {
        focusCard.classList.remove("is-paused");
      });
      focusCard.addEventListener("focusin", function () {
        focusCard.classList.add("is-paused");
      });
      focusCard.addEventListener("focusout", function () {
        focusCard.classList.remove("is-paused");
      });
    }

    function resetMobileTimer() {
      if (mobileTimer) {
        window.clearInterval(mobileTimer);
        mobileTimer = null;
      }
      if (prefersReducedMotion) return;
      mobileTimer = window.setInterval(function () {
        if (window.innerWidth < 1024 && !document.hidden) {
          goTo(current + 1);
        }
      }, 5500);
    }

    goTo(0);
    resetMobileTimer();
  }

  /* ========================================================================
     3. Sticky Scroll-Choreographed 3-Pillar Craft Story (Desktop + Mobile Tabs)
     ======================================================================== */
  function initCraftStory() {
    var desktopTrack = document.querySelector("[data-story-desktop]");
    var mobileStory = document.querySelector("[data-story-mobile]");

    /* Desktop 240vh Sticky Choreography */
    if (desktopTrack) {
      var pillarBtns = $$("[data-story-btn]", desktopTrack);
      var panes = $$("[data-story-pane]", desktopTrack);
      var imgs = $$("[data-story-img]", desktopTrack);
      var dots = $$("[data-story-dot]", desktopTrack);
      var counter = desktopTrack.querySelector("[data-story-counter]");
      var progressFill = desktopTrack.querySelector("[data-story-progress]");
      var activeDesktop = 0;
      var ticking = false;

      function renderDesktopPillar(idx) {
        activeDesktop = idx;
        pillarBtns.forEach(function (btn, i) {
          btn.classList.toggle("is-active", i === idx);
          btn.setAttribute("aria-pressed", i === idx ? "true" : "false");
        });
        panes.forEach(function (pane, i) {
          var active = i === idx;
          pane.classList.toggle("is-active", active);
          pane.setAttribute("aria-hidden", active ? "false" : "true");
          $$("a", pane).forEach(function (a) {
            a.tabIndex = active ? 0 : -1;
          });
        });
        /* Zero-bleed cumulative dissolve: index 0 always stays visible; layers up to idx fade in above */
        imgs.forEach(function (img, i) {
          img.classList.toggle("is-visible", i === 0 || idx >= i);
        });
        dots.forEach(function (dot, i) {
          dot.classList.toggle("is-active", i === idx);
        });
        if (counter) {
          counter.textContent = "0" + (idx + 1) + " / 0" + pillarBtns.length;
        }
      }

      function syncFromScroll() {
        ticking = false;
        if (window.innerWidth < 1024) return;
        var rect = desktopTrack.getBoundingClientRect();
        var travel = Math.max(1, desktopTrack.offsetHeight - window.innerHeight);
        var progress = clamp(-rect.top / travel, 0, 1);

        if (progressFill) {
          progressFill.style.setProperty("--story-progress", String(Math.max(0.05, progress)));
        }

        var nextIdx = progress < 0.32 ? 0 : progress < 0.68 ? 1 : 2;
        if (nextIdx !== activeDesktop) {
          renderDesktopPillar(nextIdx);
        }
      }

      function scrollToDesktopPillar(idx) {
        renderDesktopPillar(idx);
        if (window.innerWidth < 1024) return;
        var rect = desktopTrack.getBoundingClientRect();
        var trackTop = window.scrollY + rect.top;
        var travel = Math.max(1, desktopTrack.offsetHeight - window.innerHeight);
        var targetFrac = idx === 0 ? 0.06 : idx === 1 ? 0.5 : 0.92;
        window.scrollTo({
          top: trackTop + targetFrac * travel,
          behavior: prefersReducedMotion ? "auto" : "smooth",
        });
      }

      pillarBtns.forEach(function (btn, i) {
        btn.addEventListener("click", function () {
          scrollToDesktopPillar(i);
        });
      });

      dots.forEach(function (dot, i) {
        dot.addEventListener("click", function () {
          scrollToDesktopPillar(i);
        });
      });

      window.addEventListener(
        "scroll",
        function () {
          if (!ticking) {
            ticking = true;
            window.requestAnimationFrame(syncFromScroll);
          }
        },
        { passive: true }
      );

      window.addEventListener("resize", syncFromScroll, { passive: true });
      renderDesktopPillar(0);
      syncFromScroll();
    }

    /* Mobile Segmented 3-Tab Selector (< 1024px) */
    if (mobileStory) {
      var mobTabs = $$("[data-story-mob-tab]", mobileStory);
      var mobImgs = $$("[data-story-mob-img]", mobileStory);
      var mobPanes = $$("[data-story-mob-pane]", mobileStory);
      var mobCounter = mobileStory.querySelector("[data-story-mob-counter]");

      function renderMobilePillar(idx) {
        mobTabs.forEach(function (tab, i) {
          var active = i === idx;
          tab.classList.toggle("is-active", active);
          tab.setAttribute("aria-selected", active ? "true" : "false");
        });
        mobImgs.forEach(function (img, i) {
          img.classList.toggle("is-visible", i === 0 || idx >= i);
        });
        mobPanes.forEach(function (pane, i) {
          var active = i === idx;
          pane.classList.toggle("is-active", active);
          pane.setAttribute("aria-hidden", active ? "false" : "true");
          $$("a", pane).forEach(function (a) {
            a.tabIndex = active ? 0 : -1;
          });
        });
        if (mobCounter) {
          mobCounter.textContent = "0" + (idx + 1) + " / 0" + mobTabs.length;
        }
      }

      mobTabs.forEach(function (tab, i) {
        tab.addEventListener("click", function () {
          renderMobilePillar(i);
        });
      });

      renderMobilePillar(0);
    }
  }

  /* ========================================================================
     4. Mobile Interactive Expanding Photo Deck (Bento Mobile)
     ======================================================================== */
  function initMobileBentoDeck() {
    var deck = document.querySelector("[data-bento-mobile]");
    if (!deck) return;

    var cards = $$("[data-deck-card]", deck);
    cards.forEach(function (card, idx) {
      var trigger = card.querySelector("[data-deck-trigger]");
      if (!trigger) return;
      trigger.addEventListener("click", function () {
        cards.forEach(function (c, i) {
          var open = i === idx;
          c.classList.toggle("is-expanded", open);
          var btn = c.querySelector("[data-deck-trigger]");
          if (btn) btn.setAttribute("aria-expanded", open ? "true" : "false");
        });
      });
    });
  }

  /* ========================================================================
     5. 4-Step Architectural Process Selector
     ======================================================================== */
  function initProcessSelector() {
    var root = document.querySelector("[data-process-root]");
    if (!root) return;

    var tabs = $$("[data-process-tab]", root);
    var imgs = $$("[data-process-img]", root);
    var panels = $$("[data-process-panel]", root);
    var pinEl = root.querySelector("[data-process-pin]");
    var kickerEl = root.querySelector("[data-process-kicker]");
    var summaryEl = root.querySelector("[data-process-summary]");

    function selectStep(idx) {
      tabs.forEach(function (tab, i) {
        var active = i === idx;
        tab.classList.toggle("is-active", active);
        tab.setAttribute("aria-selected", active ? "true" : "false");
      });

      imgs.forEach(function (img, i) {
        img.classList.toggle("is-visible", i === 0 || idx >= i);
      });

      panels.forEach(function (panel, i) {
        var active = i === idx;
        panel.classList.toggle("is-active", active);
        panel.setAttribute("aria-hidden", active ? "false" : "true");
      });

      var activeTab = tabs[idx];
      if (activeTab) {
        if (pinEl) pinEl.textContent = activeTab.getAttribute("data-pin") || "";
        if (kickerEl) kickerEl.textContent = activeTab.getAttribute("data-kicker") || "";
        if (summaryEl) summaryEl.textContent = activeTab.getAttribute("data-summary") || "";
      }
    }

    tabs.forEach(function (tab, i) {
      tab.addEventListener("click", function () {
        selectStep(i);
      });
    });

    selectStep(0);
  }

  /* ========================================================================
     6. Western Kansas Interactive Service Area Strip
     ======================================================================== */
  function initRegionSelector() {
    var root = document.querySelector("[data-region-root]");
    if (!root) return;

    var pills = $$("[data-region-pill]", root);
    var kicker = root.querySelector("[data-region-kicker]");
    var title = root.querySelector("[data-region-title]");
    var desc = root.querySelector("[data-region-desc]");
    var cta = root.querySelector("[data-region-cta]");

    function selectRegion(btn) {
      pills.forEach(function (p) {
        var active = p === btn;
        p.classList.toggle("is-active", active);
        p.setAttribute("aria-pressed", active ? "true" : "false");
      });

      if (kicker) kicker.textContent = btn.getAttribute("data-kicker") || "";
      if (title) title.textContent = btn.getAttribute("data-title") || "";
      if (desc) desc.textContent = btn.getAttribute("data-desc") || "";
      if (cta) {
        var city = btn.getAttribute("data-city") || "";
        cta.href = city ? "contact.html?city=" + encodeURIComponent(city) : "contact.html";
        cta.querySelector("span").textContent = city
          ? "Request a Quote in " + city
          : "Request a Quote";
      }
    }

    pills.forEach(function (btn) {
      btn.addEventListener("click", function () {
        selectRegion(btn);
      });
    });

    if (pills[0]) selectRegion(pills[0]);
  }

  /* ========================================================================
     7. Gallery Category Filtering & Full-Screen Accessible Lightbox
     ======================================================================== */
  function initGallery() {
    var root = document.querySelector("[data-gallery-root]");
    if (!root) return;

    var filterBtns = $$("[data-gallery-filter]", root);
    var grid = root.querySelector("[data-gallery-grid]");
    var cards = $$("[data-gallery-card]", root);
    var statusEl = root.querySelector("[data-gallery-status]");

    var lightbox = document.querySelector("[data-lightbox]");
    var lbImg = lightbox ? lightbox.querySelector("[data-lb-img]") : null;
    var lbTitle = lightbox ? lightbox.querySelector("[data-lb-title]") : null;
    var lbDesc = lightbox ? lightbox.querySelector("[data-lb-desc]") : null;
    var lbCounter = lightbox ? lightbox.querySelector("[data-lb-counter]") : null;
    var lbInquire = lightbox ? lightbox.querySelector("[data-lb-inquire]") : null;
    var lbPrev = lightbox ? lightbox.querySelector("[data-lb-prev]") : null;
    var lbNext = lightbox ? lightbox.querySelector("[data-lb-next]") : null;
    var lbClose = lightbox ? lightbox.querySelector("[data-lb-close]") : null;

    var visibleCards = cards.slice();
    var currentIndex = 0;
    var lastTrigger = null;

    function applyFilter(cat) {
      visibleCards = [];
      cards.forEach(function (card) {
        var cardCat = card.getAttribute("data-cat") || "";
        var match = cat === "all" || cardCat === cat;
        card.hidden = !match;
        if (match) visibleCards.push(card);
      });

      if (grid) {
        grid.classList.toggle("is-filtered", cat !== "all");
      }

      filterBtns.forEach(function (btn) {
        var active = btn.getAttribute("data-gallery-filter") === cat;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", active ? "true" : "false");
      });

      if (statusEl) {
        statusEl.textContent =
          "Showing " + visibleCards.length + " of " + cards.length + " projects";
      }
    }

    filterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyFilter(btn.getAttribute("data-gallery-filter") || "all");
      });
    });

    function showLightboxSlide(idx) {
      if (!visibleCards.length || !lightbox) return;
      currentIndex = ((idx % visibleCards.length) + visibleCards.length) % visibleCards.length;
      var card = visibleCards[currentIndex];
      var src = card.getAttribute("data-full") || "";
      var title = card.getAttribute("data-title") || "";
      var desc = card.getAttribute("data-desc") || "";
      var service = card.getAttribute("data-service") || "";

      if (lbImg) {
        lbImg.src = src;
        lbImg.alt = title;
      }
      if (lbTitle) lbTitle.textContent = title;
      if (lbDesc) lbDesc.textContent = desc;
      if (lbCounter) {
        lbCounter.textContent =
          String(currentIndex + 1).padStart(2, "0") +
          " / " +
          String(visibleCards.length).padStart(2, "0");
      }
      if (lbInquire) {
        lbInquire.href = service
          ? "contact.html?service=" + encodeURIComponent(service)
          : "contact.html";
      }
    }

    function openLightbox(card, triggerEl) {
      if (!lightbox) return;
      var idx = visibleCards.indexOf(card);
      if (idx === -1) return;
      lastTrigger = triggerEl || null;
      showLightboxSlide(idx);
      lightbox.classList.add("is-open");
      lightbox.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      if (lbClose) lbClose.focus();
    }

    function closeLightbox() {
      if (!lightbox || !lightbox.classList.contains("is-open")) return;
      lightbox.classList.remove("is-open");
      lightbox.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
      if (lastTrigger) lastTrigger.focus();
    }

    cards.forEach(function (card) {
      var trigger = card.querySelector("[data-gallery-trigger]");
      if (!trigger) return;
      trigger.addEventListener("click", function () {
        openLightbox(card, trigger);
      });
    });

    if (lbPrev) {
      lbPrev.addEventListener("click", function () {
        showLightboxSlide(currentIndex - 1);
      });
    }
    if (lbNext) {
      lbNext.addEventListener("click", function () {
        showLightboxSlide(currentIndex + 1);
      });
    }
    if (lbClose) {
      lbClose.addEventListener("click", closeLightbox);
    }
    if (lightbox) {
      lightbox.addEventListener("click", function (e) {
        if (e.target === lightbox) closeLightbox();
      });
    }

    document.addEventListener("keydown", function (e) {
      if (!lightbox || !lightbox.classList.contains("is-open")) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") showLightboxSlide(currentIndex - 1);
      if (e.key === "ArrowRight") showLightboxSlide(currentIndex + 1);
    });

    /* Support optional ?cat= query param */
    var params = new URLSearchParams(window.location.search);
    var initialCat = params.get("cat") || "all";
    var hasCat = filterBtns.some(function (b) {
      return b.getAttribute("data-gallery-filter") === initialCat;
    });
    applyFilter(hasCat ? initialCat : "all");
  }

  /* ========================================================================
     8. Smart Contact / Quote Form (mailto + Copy Brief Fallback)
     ======================================================================== */
  function initContactForm() {
    var form = document.querySelector("[data-quote-form]");
    var copyPhoneBtn = document.querySelector("[data-copy-phone]");

    if (copyPhoneBtn) {
      copyPhoneBtn.addEventListener("click", function () {
        copyText("785-829-0504", copyPhoneBtn, "Copied 785-829-0504");
      });
    }

    if (!form) return;

    var nameInput = form.querySelector("#q-name");
    var phoneInput = form.querySelector("#q-phone");
    var emailInput = form.querySelector("#q-email");
    var townInput = form.querySelector("#q-town");
    var serviceSelect = form.querySelector("#q-service");
    var woodInput = form.querySelector("#q-wood");
    var messageInput = form.querySelector("#q-message");
    var errorEl = form.querySelector("[data-form-error]");
    var resultBox = document.querySelector("[data-quote-result]");
    var previewEl = document.querySelector("[data-quote-preview]");
    var copyBriefBtn = document.querySelector("[data-copy-brief]");
    var directCopyBtn = form.querySelector("[data-direct-copy-brief]");
    var mailtoFallback = document.querySelector("[data-mailto-fallback]");

    /* Pre-fill from URL query parameters (?city= & ?service=) */
    var params = new URLSearchParams(window.location.search);
    var cityParam = params.get("city");
    var serviceParam = params.get("service");
    if (cityParam && townInput) {
      townInput.value = cityParam;
    }
    if (serviceParam && serviceSelect) {
      var opts = Array.prototype.slice.call(serviceSelect.options);
      var match = opts.find(function (o) {
        return o.value.toLowerCase() === serviceParam.toLowerCase();
      });
      if (match) serviceSelect.value = match.value;
    }

    /* Quick town chips */
    $$("[data-fill-town]", form).forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (townInput) {
          townInput.value = btn.getAttribute("data-fill-town") || "";
          townInput.focus();
        }
      });
    });

    function buildBrief() {
      var name = (nameInput ? nameInput.value : "").trim();
      var phone = (phoneInput ? phoneInput.value : "").trim();
      var email = (emailInput ? emailInput.value : "").trim();
      var town = (townInput ? townInput.value : "").trim();
      var service = (serviceSelect ? serviceSelect.value : "").trim();
      var wood = (woodInput ? woodInput.value : "").trim();
      var notes = (messageInput ? messageInput.value : "").trim();

      var lines = [
        "KH Woodworks — Project Quote Request",
        "------------------------------------",
        "Name: " + (name || "Not provided"),
        "Phone: " + (phone || "Not provided"),
        "Email: " + (email || "Not provided"),
        "Town / Community: " + (town || "Not provided"),
        "Project Type: " + (service || "Custom Cabinetry / Woodworking"),
      ];

      if (wood) {
        lines.push("Wood / Finish Ideas: " + wood);
      }

      lines.push("");
      lines.push("Project Details & Dimensions:");
      lines.push(notes || "Looking to schedule a consultation or estimate.");

      return {
        subject: "Quote Request — " + (service || "Custom Project") + (town ? " (" + town + ")" : ""),
        body: lines.join("\n"),
      };
    }

    function validate() {
      var name = (nameInput ? nameInput.value : "").trim();
      var phone = (phoneInput ? phoneInput.value : "").trim();
      var email = (emailInput ? emailInput.value : "").trim();

      if (!name) {
        showError("Please enter your name so we know who to reply to.");
        if (nameInput) nameInput.focus();
        return false;
      }
      if (!phone && !email) {
        showError("Please include either a phone number or an email address so we can reach you.");
        if (phoneInput) phoneInput.focus();
        return false;
      }
      showError("");
      return true;
    }

    function showError(msg) {
      if (!errorEl) return;
      errorEl.textContent = msg;
      errorEl.hidden = !msg;
    }

    function revealPreview(brief) {
      var mailtoHref =
        "mailto:khwoodworksco@gmail.com?subject=" +
        encodeURIComponent(brief.subject) +
        "&body=" +
        encodeURIComponent(brief.body);

      if (previewEl) previewEl.textContent = brief.body;
      if (mailtoFallback) mailtoFallback.href = mailtoHref;
      if (resultBox) resultBox.hidden = false;
      return mailtoHref;
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validate()) return;
      var brief = buildBrief();
      var mailtoHref = revealPreview(brief);
      window.location.href = mailtoHref;
    });

    if (directCopyBtn) {
      directCopyBtn.addEventListener("click", function () {
        if (!validate()) return;
        var brief = buildBrief();
        revealPreview(brief);
        copyText(brief.body, directCopyBtn, "Project Brief Copied");
      });
    }

    if (copyBriefBtn) {
      copyBriefBtn.addEventListener("click", function () {
        var brief = buildBrief();
        copyText(brief.body, copyBriefBtn, "Copied to Clipboard");
      });
    }
  }

  function copyText(text, button, successLabel) {
    var original = button.textContent;
    function markCopied() {
      button.textContent = successLabel;
      window.setTimeout(function () {
        button.textContent = original;
      }, 2400);
    }

    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(text).then(markCopied).catch(function () {
        fallbackCopy(text);
        markCopied();
      });
    } else {
      fallbackCopy(text);
      markCopied();
    }
  }

  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
    } catch (_err) {
      /* Ignore copy restriction */
    }
    document.body.removeChild(ta);
  }

  /* ========================================================================
     9. Services Jump Rail Active Sync (`services.html`)
     ======================================================================== */
  function initServiceJumpRail() {
    var rail = document.querySelector(".snap-rail");
    var links = rail ? $$('a[href^="#"]', rail) : [];
    if (!links.length) return;

    var pairs = [];
    links.forEach(function (link) {
      var href = link.getAttribute("href") || "";
      var id = href.slice(1);
      var target = id ? document.getElementById(id) : null;
      if (target) {
        pairs.push({ id: id, link: link, target: target });
      }
    });
    if (!pairs.length) return;

    var activeId = "";
    var clickLockUntil = 0;
    var ticking = false;

    function setActive(id, syncHorizontal) {
      if (!id || id === activeId) return;
      activeId = id;
      var activeLink = null;

      pairs.forEach(function (pair) {
        var isMatch = pair.id === id;
        pair.link.classList.toggle("is-active", isMatch);
        if (isMatch) {
          pair.link.setAttribute("aria-current", "location");
          activeLink = pair.link;
        } else {
          pair.link.removeAttribute("aria-current");
        }
      });

      if (syncHorizontal && activeLink && window.innerWidth < 1024 && typeof rail.scrollTo === "function") {
        var targetLeft = Math.max(0, activeLink.offsetLeft - 16);
        rail.scrollTo({
          left: targetLeft,
          behavior: prefersReducedMotion ? "auto" : "smooth",
        });
      }
    }

    function syncFromScroll() {
      ticking = false;
      if (Date.now() < clickLockUntil) return;

      var docEl = document.documentElement;
      var nearBottom =
        window.scrollY > 100 &&
        window.innerHeight + window.scrollY >= docEl.scrollHeight - 40;

      if (nearBottom) {
        setActive(pairs[pairs.length - 1].id, false);
        return;
      }

      var currentId = pairs[0].id;
      for (var i = 0; i < pairs.length; i++) {
        if (pairs[i].target.getBoundingClientRect().top <= 180) {
          currentId = pairs[i].id;
        }
      }
      setActive(currentId, false);
    }

    pairs.forEach(function (pair) {
      pair.link.addEventListener("click", function () {
        clickLockUntil = Date.now() + 750;
        setActive(pair.id, true);
      });
    });

    window.addEventListener("hashchange", function () {
      var hashId = (window.location.hash || "").slice(1);
      var match = pairs.some(function (p) {
        return p.id === hashId;
      });
      if (match) {
        clickLockUntil = Date.now() + 750;
        setActive(hashId, true);
      }
    });

    window.addEventListener(
      "scroll",
      function () {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(syncFromScroll);
        }
      },
      { passive: true }
    );

    var initialHash = (window.location.hash || "").slice(1);
    var hasInitial = pairs.some(function (p) {
      return p.id === initialHash;
    });
    if (hasInitial) {
      setActive(initialHash, true);
    } else {
      syncFromScroll();
    }
  }

  /* ========================================================================
     10. Progressive Scroll Reveals
     ======================================================================== */
  function initReveals() {
    var items = $$("[data-reveal]");
    if (!items.length) return;

    if (prefersReducedMotion || typeof IntersectionObserver !== "function") {
      items.forEach(function (el) {
        el.classList.add("is-visible");
      });
      return;
    }

    document.documentElement.classList.add("js-ready");

    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.08 }
    );

    items.forEach(function (el) {
      io.observe(el);
    });
  }

  /* ========================================================================
     11. Boot
     ======================================================================== */
  document.addEventListener("DOMContentLoaded", function () {
    initNavigation();
    initHero();
    initCraftStory();
    initMobileBentoDeck();
    initProcessSelector();
    initRegionSelector();
    initGallery();
    initServiceJumpRail();
    initContactForm();
    initReveals();
  });
})();
