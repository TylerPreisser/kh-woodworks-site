/* ============================================================
   KH Woodworks — Concept 1: Workshop Tile System interactions
   - Canvas wood-grain sheen on floating glass pill navbar
   - Hover/tap light sweep on nav brand mark
   - Mobile opaque slide-over navigation drawer
   - Interactive Big-Box vs. KH Custom SVG comparison toggle
   - Horizontal "Real Kansas Homes" snap strip arrows + progress bar
   - Gallery category filter + full-screen keyboard lightbox
   - Contact quote builder (chips + mailto + copy brief)
   ============================================================ */
(function () {
  'use strict';

  var reduced = false;
  try {
    reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch (e) {
    reduced = false;
  }
  if (reduced) {
    document.documentElement.classList.add('reduced-motion');
  }

  function smoothstep(e0, e1, x) {
    if (e1 === e0) return x < e0 ? 0 : 1;
    var t = (x - e0) / (e1 - e0);
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    return t * t * (3 - 2 * t);
  }

  /* ------------------------------------------------------------
     1. Canvas wood-grain sheen on left 35% of the glass pill nav
        (plus subtle vertical accent strip on the mobile drawer)
     ------------------------------------------------------------ */
  function renderWoodGrainTexture(canvas, opts) {
    if (!canvas || !canvas.getContext) return;
    var o = opts || {};
    var rect = canvas.getBoundingClientRect();
    var cssW = o.width || rect.width || canvas.clientWidth;
    var cssH = o.height || rect.height || canvas.clientHeight;
    if (!cssW || !cssH) return;

    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = Math.max(1, Math.round(cssW * dpr));
    var H = Math.max(1, Math.round(cssH * dpr));
    canvas.width = W;
    canvas.height = H;

    var ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, W, H);

    var vertical = !!o.vertical;
    var fadeTo = typeof o.fadeTo === 'number' ? o.fadeTo : 0.36;
    var maxX = vertical ? W : Math.ceil(W * fadeTo);

    ctx.save();
    var lineCount = vertical ? 10 : 18;
    for (var i = 0; i < lineCount; i++) {
      var frac = (i + 0.5) / lineCount;
      ctx.beginPath();
      if (vertical) {
        var baseX = frac * W;
        for (var y = 0; y <= H; y += 6) {
          var ny = y / H;
          var wave = Math.sin(ny * 7.2 + i * 0.85) * 1.8 * dpr + Math.cos(ny * 15.0 + i * 0.4) * 0.7 * dpr;
          var px = baseX + wave;
          if (y === 0) ctx.moveTo(px, y);
          else ctx.lineTo(px, y);
        }
        ctx.strokeStyle = i % 3 === 0 ? 'rgba(27, 67, 50, 0.09)' : 'rgba(92, 74, 54, 0.08)';
        ctx.lineWidth = (i % 4 === 0 ? 1.15 : 0.75) * dpr;
        ctx.stroke();
      } else {
        var baseY = frac * H;
        var freq1 = 0.011 + (i % 5) * 0.0016;
        var freq2 = 0.024 + (i % 3) * 0.003;
        var amp1 = (2.6 + (i % 4) * 1.1) * dpr;
        var amp2 = (1.1 + (i % 3) * 0.5) * dpr;
        var phase = i * 0.72;

        for (var x = 0; x <= maxX; x += 4) {
          var ux = x / dpr;
          var dy = Math.sin(ux * freq1 + phase) * amp1 + Math.cos(ux * freq2 - phase * 0.6) * amp2;
          // Gentle cathedral bend near left edge
          var knotPull = Math.exp(-Math.pow((ux - 76) / 68, 2)) * (frac - 0.52) * 10 * dpr;
          var py = baseY + dy + knotPull;
          if (x === 0) ctx.moveTo(x, py);
          else ctx.lineTo(x, py);
        }

        // Subtle warm walnut / forest ash hairline with specular companion
        var grad = ctx.createLinearGradient(0, 0, maxX, 0);
        var edgeStrength = smoothstep(0, 0.16, frac) * smoothstep(0, 0.16, 1 - frac);
        var a0 = (i % 3 === 0 ? 0.135 : 0.105) * edgeStrength;
        var aMid = a0 * 0.52;
        if (i % 4 === 0) {
          grad.addColorStop(0, 'rgba(27, 67, 50, ' + a0.toFixed(4) + ')');
          grad.addColorStop(0.55, 'rgba(27, 67, 50, ' + aMid.toFixed(4) + ')');
          grad.addColorStop(1, 'rgba(27, 67, 50, 0)');
        } else {
          grad.addColorStop(0, 'rgba(110, 88, 66, ' + a0.toFixed(4) + ')');
          grad.addColorStop(0.55, 'rgba(110, 88, 66, ' + aMid.toFixed(4) + ')');
          grad.addColorStop(1, 'rgba(110, 88, 66, 0)');
        }
        ctx.strokeStyle = grad;
        ctx.lineWidth = (i % 5 === 0 ? 1.25 : 0.85) * dpr;
        ctx.stroke();

        // Whisper specular highlight shifted 1px below selected lines
        if (i % 2 === 0) {
          ctx.save();
          ctx.translate(0, 1.1 * dpr);
          var specGrad = ctx.createLinearGradient(0, 0, maxX, 0);
          var sa = (0.34 * edgeStrength).toFixed(4);
          specGrad.addColorStop(0, 'rgba(255, 255, 255, ' + sa + ')');
          specGrad.addColorStop(0.65, 'rgba(255, 255, 255, ' + (0.14 * edgeStrength).toFixed(4) + ')');
          specGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.strokeStyle = specGrad;
          ctx.lineWidth = 0.7 * dpr;
          ctx.stroke();
          ctx.restore();
        }
      }
    }
    ctx.restore();
  }

  var navEl = document.querySelector('header.nav');
  var navCanvas = navEl && navEl.querySelector('canvas.nav-texture');
  var drawerCanvas = document.querySelector('canvas.drawer-texture');

  function paintNavTexture() {
    if (navCanvas && navEl) {
      var rect = navEl.getBoundingClientRect();
      renderWoodGrainTexture(navCanvas, {
        width: rect.width,
        height: rect.height,
        fadeTo: 0.36
      });
    }
    if (drawerCanvas) {
      renderWoodGrainTexture(drawerCanvas, {
        width: 24,
        height: window.innerHeight || 720,
        vertical: true
      });
    }
  }
  paintNavTexture();
  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(paintNavTexture, 140);
  });

  /* ------------------------------------------------------------
     2. Hover / tap light sweep on nav brand mark
     ------------------------------------------------------------ */
  var navMark = document.querySelector('header.nav .nav-mark');
  var SWEEP_KEY = 'kh_c1_logo_sweep';
  var lastSweep = 0;

  function triggerSweep() {
    if (reduced || !navEl) return;
    var now = Date.now();
    if (now - lastSweep < 650) return;
    lastSweep = now;
    navEl.classList.remove('sweep-active');
    void navEl.offsetWidth;
    navEl.classList.add('sweep-active');
  }

  if (navMark && navEl) {
    var onHome = /(^|\/)index\.html$/.test(location.pathname) || /\/concept-1\/?$/.test(location.pathname);
    navMark.addEventListener('mouseenter', triggerSweep);
    navMark.addEventListener('click', function (e) {
      triggerSweep();
      if (onHome) {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
      } else {
        try { sessionStorage.setItem(SWEEP_KEY, '1'); } catch (err) {}
      }
    });
    if (onHome) {
      var armed = false;
      try {
        armed = sessionStorage.getItem(SWEEP_KEY) === '1';
        sessionStorage.removeItem(SWEEP_KEY);
      } catch (err) {}
      if (armed) {
        requestAnimationFrame(function () {
          requestAnimationFrame(triggerSweep);
        });
      }
    }
  }

  /* ------------------------------------------------------------
     3. Pill & circular button ripple / press feedback
     ------------------------------------------------------------ */
  function bindPressFX(el) {
    el.addEventListener('pointerdown', function (e) {
      if (reduced) return;
      el.classList.add('is-pressed');
      var rect = el.getBoundingClientRect();
      var span = document.createElement('span');
      span.className = 'ripple';
      var size = Math.max(rect.width, rect.height) * 1.45;
      span.style.width = size + 'px';
      span.style.height = size + 'px';
      span.style.left = (e.clientX - rect.left - size / 2) + 'px';
      span.style.top = (e.clientY - rect.top - size / 2) + 'px';
      el.appendChild(span);
      setTimeout(function () {
        if (span.parentNode) span.parentNode.removeChild(span);
      }, 490);
    });
    function release() {
      el.classList.remove('is-pressed');
    }
    el.addEventListener('pointerup', function () { setTimeout(release, 110); });
    el.addEventListener('pointerleave', release);
    el.addEventListener('pointercancel', release);
  }
  Array.prototype.slice.call(document.querySelectorAll('.pill, .arrow-btn, .filter-pill')).forEach(bindPressFX);

  /* ------------------------------------------------------------
     4. Mobile Slide-Over Navigation Drawer (Opaque #FFFFFF)
     ------------------------------------------------------------ */
  var menuBtn = document.getElementById('menuBtn');
  var drawer = document.getElementById('mobileDrawer');
  var drawerBackdrop = document.getElementById('drawerBackdrop');
  var drawerClose = document.getElementById('drawerClose');
  var drawerOpen = false;
  var drawerCloseTimer = 0;

  function openDrawer() {
    if (!drawer || !drawerBackdrop || drawerOpen) return;
    clearTimeout(drawerCloseTimer);
    drawerOpen = true;
    drawer.hidden = false;
    drawerBackdrop.hidden = false;
    document.body.style.overflow = 'hidden';
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'true');
    if (drawerCanvas) {
      renderWoodGrainTexture(drawerCanvas, { width: 24, height: window.innerHeight || 720, vertical: true });
    }
    requestAnimationFrame(function () {
      drawer.classList.add('is-open');
      drawerBackdrop.classList.add('is-open');
      if (drawerClose) drawerClose.focus();
    });
  }

  function closeDrawer(restoreFocus) {
    if (!drawer || !drawerBackdrop || !drawerOpen) return;
    drawerOpen = false;
    drawer.classList.remove('is-open');
    drawerBackdrop.classList.remove('is-open');
    document.body.style.overflow = '';
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
    drawerCloseTimer = setTimeout(function () {
      if (!drawerOpen) {
        drawer.hidden = true;
        drawerBackdrop.hidden = true;
      }
    }, reduced ? 20 : 370);
    if (restoreFocus && menuBtn) menuBtn.focus();
  }

  if (menuBtn) menuBtn.addEventListener('click', openDrawer);
  if (drawerClose) drawerClose.addEventListener('click', function () { closeDrawer(true); });
  if (drawerBackdrop) drawerBackdrop.addEventListener('click', function () { closeDrawer(true); });

  if (drawer) {
    Array.prototype.slice.call(drawer.querySelectorAll('a')).forEach(function (link) {
      link.addEventListener('click', function () {
        closeDrawer(false);
      });
    });
  }

  /* ------------------------------------------------------------
     5. Reveal-on-scroll + staggered ledger & commitment tiles
     ------------------------------------------------------------ */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if (!reduced && 'IntersectionObserver' in window && revealEls.length) {
    var revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          revealIO.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealEls.forEach(function (el) { revealIO.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in-view'); });
  }

  var ledgerEl = document.querySelector('.spec-ledger');
  var ledgerRows = Array.prototype.slice.call(document.querySelectorAll('.ledger-row'));
  if (ledgerEl && ledgerRows.length) {
    if (!reduced && 'IntersectionObserver' in window) {
      var ledgerIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            ledgerRows.forEach(function (row) { row.classList.add('in-view'); });
            ledgerIO.unobserve(entry.target);
          }
        });
      }, { threshold: 0.15 });
      ledgerIO.observe(ledgerEl);
    } else {
      ledgerRows.forEach(function (row) { row.classList.add('in-view'); });
    }
  }

  var commitCards = Array.prototype.slice.call(document.querySelectorAll('.commit-card'));
  if (commitCards.length) {
    if (!reduced && 'IntersectionObserver' in window) {
      var commitIO = new IntersectionObserver(function (entries) {
        var visible = entries.filter(function (en) { return en.isIntersecting; });
        visible.forEach(function (en, idx) {
          en.target.style.transitionDelay = (idx * 110) + 'ms';
          en.target.classList.add('in-view');
          commitIO.unobserve(en.target);
        });
      }, { threshold: 0.25 });
      commitCards.forEach(function (card) { commitIO.observe(card); });
    } else {
      commitCards.forEach(function (card) { card.classList.add('in-view'); });
    }
  }

  /* ------------------------------------------------------------
     6. Interactive Big-Box vs. KH Custom SVG Toggle (Home)
     ------------------------------------------------------------ */
  var compareBand = document.getElementById('fitCompare');
  if (compareBand) {
    var modeBtns = Array.prototype.slice.call(compareBand.querySelectorAll('[data-compare-mode]'));
    var pointsList = document.getElementById('comparePoints');
    var compareLive = document.getElementById('compareLive');

    var MODE_COPY = {
      custom: {
        announce: 'Showing KH Woodworks Custom cabinetry: wall-to-wall scribing, Grade-A plywood dadoed carcass, and solid hardwood dovetail drawer box.',
        points: [
          'Scribed wall-to-wall to your exact room width — zero wasted filler gaps.',
          '3/4" Grade-A plywood & solid wood boxes joined with dadoed, glued carcasses.',
          'Solid hardwood dovetail joinery on upper-tier drawers with custom finishes.'
        ]
      },
      bigbox: {
        announce: 'Showing Big-Box Stock cabinets: fixed 3-inch increment boxes leaving dead filler strips, thin MDF particleboard butt joints, and plastic corner clips.',
        points: [
          'Fixed 3-inch stock cabinet increments leave dead filler strips on both walls.',
          'Thin MDF or furniture-board carcasses rely on butt joints and plastic corner clips.',
          'Limited factory stock stains, door fronts, and long freight lead times.'
        ]
      }
    };

    function setCompareMode(mode) {
      var key = mode === 'bigbox' ? 'bigbox' : 'custom';
      compareBand.setAttribute('data-mode', key);
      modeBtns.forEach(function (btn) {
        var active = btn.getAttribute('data-compare-mode') === key;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      if (pointsList && MODE_COPY[key]) {
        pointsList.innerHTML = '';
        MODE_COPY[key].points.forEach(function (text) {
          var li = document.createElement('li');
          var dot = document.createElement('span');
          dot.className = 'mode-dot';
          dot.setAttribute('aria-hidden', 'true');
          var span = document.createElement('span');
          span.textContent = text;
          li.appendChild(dot);
          li.appendChild(span);
          pointsList.appendChild(li);
        });
      }
      if (compareLive && MODE_COPY[key]) {
        compareLive.textContent = MODE_COPY[key].announce;
      }
    }

    modeBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        setCompareMode(btn.getAttribute('data-compare-mode'));
      });
    });
  }

  /* ------------------------------------------------------------
     7. Horizontal "Real Kansas Homes" Snap Strip + Progress Bar
     ------------------------------------------------------------ */
  var stripScroll = document.getElementById('stripScroll');
  var stripPrev = document.getElementById('stripPrev');
  var stripNext = document.getElementById('stripNext');
  var stripThumb = document.getElementById('stripThumb');

  function updateStripTrack() {
    if (!stripScroll || !stripThumb) return;
    var maxScroll = stripScroll.scrollWidth - stripScroll.clientWidth;
    if (maxScroll <= 2) {
      stripThumb.style.width = '100%';
      stripThumb.style.transform = 'translateX(0)';
      return;
    }
    var visibleRatio = Math.max(0.14, Math.min(1, stripScroll.clientWidth / stripScroll.scrollWidth));
    var pctWidth = visibleRatio * 100;
    var progress = stripScroll.scrollLeft / maxScroll;
    var maxShift = 100 - pctWidth;
    stripThumb.style.width = pctWidth.toFixed(2) + '%';
    stripThumb.style.left = (progress * maxShift).toFixed(2) + '%';
  }

  function stepStrip(dir) {
    if (!stripScroll) return;
    var card = stripScroll.querySelector('.snap-card');
    var step = card ? (card.getBoundingClientRect().width + 20) : 380;
    stripScroll.scrollBy({
      left: dir * step,
      behavior: reduced ? 'auto' : 'smooth'
    });
  }

  if (stripScroll) {
    stripScroll.addEventListener('scroll', updateStripTrack, { passive: true });
    window.addEventListener('resize', updateStripTrack);
    updateStripTrack();

    if (stripPrev) stripPrev.addEventListener('click', function () { stepStrip(-1); });
    if (stripNext) stripNext.addEventListener('click', function () { stepStrip(1); });

    stripScroll.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepStrip(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepStrip(-1);
      }
    });
  }

  /* ------------------------------------------------------------
     8. Gallery Category Filters (gallery.html)
     ------------------------------------------------------------ */
  var filterBtns = Array.prototype.slice.call(document.querySelectorAll('[data-filter]'));
  var galleryTiles = Array.prototype.slice.call(document.querySelectorAll('.gallery-tile[data-cat]'));
  var filterCountEl = document.getElementById('filterCount');

  function applyGalleryFilter(cat) {
    if (!filterBtns.length || !galleryTiles.length) return;
    var target = (cat || 'all').toLowerCase();
    var valid = filterBtns.some(function (b) { return b.getAttribute('data-filter') === target; });
    if (!valid) target = 'all';

    var shown = 0;
    galleryTiles.forEach(function (tile) {
      var match = target === 'all' || tile.getAttribute('data-cat') === target;
      tile.hidden = !match;
      if (match) shown++;
    });

    filterBtns.forEach(function (btn) {
      var isOn = btn.getAttribute('data-filter') === target;
      btn.classList.toggle('is-active', isOn);
      btn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
    });

    if (filterCountEl) {
      filterCountEl.textContent = 'Showing ' + shown + ' of ' + galleryTiles.length + ' projects';
    }
  }

  if (filterBtns.length && galleryTiles.length) {
    filterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyGalleryFilter(btn.getAttribute('data-filter'));
      });
    });
    try {
      var initialCat = new URLSearchParams(window.location.search).get('cat');
      if (initialCat) applyGalleryFilter(initialCat);
    } catch (err) {}
  }

  /* ------------------------------------------------------------
     9. Shared Accessible Full-Screen Lightbox (Home + Gallery)
     ------------------------------------------------------------ */
  var lightbox = document.getElementById('lightbox');
  var lbImg = document.getElementById('lbImg');
  var lbCat = document.getElementById('lbCat');
  var lbTitle = document.getElementById('lbTitle');
  var lbDesc = document.getElementById('lbDesc');
  var lbCounter = document.getElementById('lbCounter');
  var lbCta = document.getElementById('lbCta');
  var lbClose = document.getElementById('lbClose');
  var lbPrev = document.getElementById('lbPrev');
  var lbNext = document.getElementById('lbNext');

  var lbTriggers = Array.prototype.slice.call(document.querySelectorAll('[data-lightbox-src]'));
  var lbActiveList = [];
  var lbIndex = 0;
  var lbLastFocused = null;
  var lbOpen = false;

  function getVisibleTriggers() {
    return lbTriggers.filter(function (el) {
      var tile = el.closest('.gallery-tile');
      return !tile || !tile.hidden;
    });
  }

  function renderLightboxItem() {
    if (!lbActiveList.length || !lbImg) return;
    var item = lbActiveList[lbIndex];
    var src = item.getAttribute('data-lightbox-src') || '';
    var title = item.getAttribute('data-lightbox-title') || '';
    var cat = item.getAttribute('data-lightbox-cat') || '';
    var desc = item.getAttribute('data-lightbox-desc') || '';
    var project = item.getAttribute('data-lightbox-project') || cat;

    lbImg.src = src;
    lbImg.alt = title;
    if (lbCat) lbCat.textContent = cat;
    if (lbTitle) lbTitle.textContent = title;
    if (lbDesc) {
      lbDesc.textContent = desc;
      lbDesc.hidden = !desc;
    }
    if (lbCounter) lbCounter.textContent = (lbIndex + 1) + ' / ' + lbActiveList.length;
    if (lbCta) {
      lbCta.href = 'contact.html?project=' + encodeURIComponent(project);
    }
  }

  function openLightbox(triggerEl) {
    if (!lightbox) return;
    lbActiveList = getVisibleTriggers();
    lbIndex = lbActiveList.indexOf(triggerEl);
    if (lbIndex < 0) lbIndex = 0;
    lbLastFocused = triggerEl;
    lbOpen = true;

    renderLightboxItem();
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(function () {
      lightbox.classList.add('is-open');
      if (lbClose) lbClose.focus();
    });
  }

  function closeLightbox() {
    if (!lightbox || !lbOpen) return;
    lbOpen = false;
    lightbox.classList.remove('is-open');
    document.body.style.overflow = '';
    setTimeout(function () {
      if (!lbOpen) lightbox.hidden = true;
    }, reduced ? 20 : 230);
    if (lbLastFocused && lbLastFocused.focus) lbLastFocused.focus();
  }

  function stepLightbox(delta) {
    if (!lbActiveList.length) return;
    lbIndex = (lbIndex + delta + lbActiveList.length) % lbActiveList.length;
    renderLightboxItem();
  }

  if (lightbox && lbTriggers.length) {
    lbTriggers.forEach(function (btn) {
      btn.addEventListener('click', function () {
        openLightbox(btn);
      });
    });
    if (lbClose) lbClose.addEventListener('click', closeLightbox);
    if (lbPrev) lbPrev.addEventListener('click', function () { stepLightbox(-1); });
    if (lbNext) lbNext.addEventListener('click', function () { stepLightbox(1); });
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox) closeLightbox();
    });
  }

  /* Global keyboard controls for drawer & lightbox */
  document.addEventListener('keydown', function (e) {
    if (lbOpen) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeLightbox();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepLightbox(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepLightbox(1);
      }
      return;
    }
    if (drawerOpen && e.key === 'Escape') {
      e.preventDefault();
      closeDrawer(true);
    }
  });

  /* ------------------------------------------------------------
     10. Toast Helper
     ------------------------------------------------------------ */
  var toastEl = document.getElementById('siteToast');
  var toastTimer = 0;

  function showToast(message) {
    if (!toastEl) return;
    clearTimeout(toastTimer);
    toastEl.textContent = message;
    toastEl.hidden = false;
    requestAnimationFrame(function () {
      toastEl.classList.add('is-visible');
    });
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('is-visible');
      setTimeout(function () {
        toastEl.hidden = true;
      }, 220);
    }, 3400);
  }

  /* ------------------------------------------------------------
     11. Contact Quote Builder (Chips + Mailto + Copy Brief)
     ------------------------------------------------------------ */
  var quoteForm = document.getElementById('quoteForm');
  if (quoteForm) {
    var roomChips = Array.prototype.slice.call(quoteForm.querySelectorAll('.room-chip'));
    var copyBtn = document.getElementById('copyBriefBtn');
    var feedbackEl = document.getElementById('formFeedback');

    roomChips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        var next = !chip.classList.contains('is-selected');
        chip.classList.toggle('is-selected', next);
        chip.setAttribute('aria-pressed', next ? 'true' : 'false');
      });
    });

    // Pre-select chip from ?project= query param
    try {
      var projParam = new URLSearchParams(window.location.search).get('project');
      if (projParam) {
        var needle = projParam.toLowerCase();
        var matched = false;
        roomChips.forEach(function (chip) {
          var label = (chip.getAttribute('data-room') || chip.textContent || '').toLowerCase();
          if (label.indexOf(needle) !== -1 || needle.indexOf(label.split(' ')[0]) !== -1) {
            chip.classList.add('is-selected');
            chip.setAttribute('aria-pressed', 'true');
            matched = true;
          }
        });
        if (!matched && roomChips.length) {
          roomChips[0].classList.add('is-selected');
          roomChips[0].setAttribute('aria-pressed', 'true');
        }
      }
    } catch (err) {}

    function getSelectedRooms() {
      var selected = roomChips
        .filter(function (c) { return c.classList.contains('is-selected'); })
        .map(function (c) { return c.getAttribute('data-room') || c.textContent.trim(); });
      return selected.length ? selected.join(', ') : 'Custom Cabinetry / Woodworking';
    }

    function buildProjectBrief() {
      var name = (quoteForm.elements.name && quoteForm.elements.name.value || '').trim();
      var email = (quoteForm.elements.email && quoteForm.elements.email.value || '').trim();
      var phone = (quoteForm.elements.phone && quoteForm.elements.phone.value || '').trim();
      var loc = (quoteForm.elements.location && quoteForm.elements.location.value || '').trim();
      var timeline = (quoteForm.elements.timeline && quoteForm.elements.timeline.value || '').trim();
      var notes = (quoteForm.elements.message && quoteForm.elements.message.value || '').trim();
      var rooms = getSelectedRooms();

      var lines = [
        'KH Woodworks — Project Quote Inquiry',
        '------------------------------------',
        'Name: ' + (name || '(not provided)'),
        'Email: ' + (email || '(not provided)'),
        'Phone: ' + (phone || '(not provided)'),
        'Location: ' + (loc || 'Hays / Western Kansas area'),
        'Project Type: ' + rooms,
        'Timeline: ' + (timeline || 'Flexible'),
        '',
        'Project Notes & Rough Dimensions:',
        notes || '(no additional notes provided yet)'
      ];
      return {
        name: name,
        email: email,
        rooms: rooms,
        subject: 'Quote Request — ' + rooms + (name ? ' (' + name + ')' : ''),
        body: lines.join('\n')
      };
    }

    function setFeedback(msg, isError) {
      if (!feedbackEl) return;
      feedbackEl.textContent = msg;
      feedbackEl.classList.toggle('is-error', !!isError);
      feedbackEl.hidden = false;
    }

    quoteForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var brief = buildProjectBrief();
      if (!brief.name || !brief.email) {
        setFeedback('Please enter your name and email address so KH Woodworks can reply to your quote request.', true);
        if (!brief.name && quoteForm.elements.name) quoteForm.elements.name.focus();
        else if (!brief.email && quoteForm.elements.email) quoteForm.elements.email.focus();
        return;
      }

      var mailtoUrl = 'mailto:khwoodworksco@gmail.com?subject=' +
        encodeURIComponent(brief.subject) +
        '&body=' + encodeURIComponent(brief.body);

      setFeedback('Opening your email app addressed to khwoodworksco@gmail.com. No desktop mail app? Click "Copy Project Brief" to paste directly into Gmail or a text to 785-829-0504.', false);
      showToast('Email draft ready for khwoodworksco@gmail.com');
      window.location.href = mailtoUrl;
    });

    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var brief = buildProjectBrief();
        var text = 'To: khwoodworksco@gmail.com\nSubject: ' + brief.subject + '\n\n' + brief.body;

        function onCopied() {
          var originalLabel = copyBtn.getAttribute('data-original-label') || 'Copy Project Brief';
          copyBtn.setAttribute('data-original-label', originalLabel);
          copyBtn.textContent = 'Copied Project Brief \u2713';
          setFeedback('Project brief copied to your clipboard. Paste it into an email to khwoodworksco@gmail.com or text it to 785-829-0504.', false);
          showToast('Project brief copied to clipboard');
          setTimeout(function () {
            copyBtn.textContent = originalLabel;
          }, 3000);
        }

        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(onCopied, function () {
            fallbackCopy(text, onCopied);
          });
        } else {
          fallbackCopy(text, onCopied);
        }
      });
    }

    function fallbackCopy(str, cb) {
      var ta = document.createElement('textarea');
      ta.value = str;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        if (cb) cb();
      } catch (err) {
        setFeedback('Could not access clipboard automatically — call or text 785-829-0504 directly.', true);
      }
      document.body.removeChild(ta);
    }
  }
})();
