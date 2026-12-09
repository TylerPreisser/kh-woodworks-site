(function () {
  // Clear persistent clean-demo flag when clicking normal review links from the Hub
  document.querySelectorAll('a[data-exit-demo]').forEach((link) => {
    link.addEventListener("click", () => {
      try {
        sessionStorage.removeItem("kh-demo-mode");
      } catch (_) {}
    });
  });

  const PAIRS = [
    {
      slug: "millwork-trim",
      mode: "wipe",
      badge: "Same-Angle Cleanup · Drag Slider",
      title: "Custom Baseboard Millwork",
      shortNote: "Textured beige drywall → Venetian plaster",
      detail: "Exact KH stained mitered trim & hardwood floor preserved pixel-for-pixel; knock-down beige drywall refinished to smooth warm alabaster plaster in raking sunlight."
    },
    {
      slug: "green-island-kitchen",
      mode: "side-by-side",
      badge: "Uncropped Original → AI-Extended Wide",
      title: "Spruce Island Kitchen",
      shortNote: "Ceiling HVAC vent & clutter removed",
      detail: "Uncropped portrait original (showing the upper-right ceiling return vent, Keurig, and K-cup rack) extended to widescreen with the vent and counter clutter removed while keeping KH's real Shaker doors and spruce island."
    },
    {
      slug: "window-builtins",
      mode: "wipe",
      badge: "Same-Angle Cleanup · Drag Slider",
      title: "Symmetrical Window Built-Ins",
      shortNote: "Window stickers & outlet box cleared",
      detail: "Exact built-ins preserved pixel-for-pixel; yellow MARVIN stickers, mid-wall electrical box, and bare HardieBacker surround finished cleanly into honed limestone with subtle warm hearth glow."
    },
    {
      slug: "warm-oak-kitchen",
      mode: "wipe",
      badge: "Same-Angle Cleanup · Drag Slider",
      title: "Warm White-Oak Kitchen",
      shortNote: "Counter clutter cleared, daylight balanced",
      detail: "Exact kitchen framing preserved; small appliances, dish rack, and towel cleared while balancing the blown-out window to calm Kansas daylight."
    },
    {
      slug: "hickory-black-island",
      mode: "side-by-side",
      badge: "Uncropped Original → AI-Extended Wide",
      title: "Knotty Hickory & Black Island",
      shortNote: "Exposed wire cleared, widened to 16:9",
      detail: "Uncropped portrait jobsite photo (showing dangling range-hood wiring and night window) extended to widescreen with wiring cleared and balanced natural daylight."
    },
    {
      slug: "hidden-pantry",
      mode: "wipe",
      badge: "Same-Angle Cleanup · Drag Slider",
      title: "Concealed Walk-In Pantry",
      shortNote: "Interior shelves curated & softly lit",
      detail: "Exact dark-stained hidden-door cabinetry preserved pixel-for-pixel; open pantry shelves organized into clean glass dry-goods canisters with soft shelf lighting."
    },
    {
      slug: "commercial-reception",
      mode: "side-by-side",
      badge: "Uncropped Original → AI-Restaged Lobby",
      title: "Commercial Reception Desk",
      shortNote: "Lobby clutter, mat & trash cleared",
      detail: "Original photo of KH's two-tier custom reception desk and rolling file pedestal widened and cleared of trash bin, floor mat, fire extinguisher, and parked pickup."
    },
    {
      slug: "laundry-mudroom",
      mode: "side-by-side",
      badge: "Uncropped Original → AI-Restaged Elevation",
      title: "Laundry & Mudroom Cabinetry",
      shortNote: "Faucet fitted, camera straightened",
      detail: "Angled jobsite original (missing faucet hole and washer sticker) straightened into a clean architectural elevation with matte-black utility faucet and styled oak shelves."
    },
    {
      slug: "dark-bath-vanity",
      mode: "side-by-side",
      badge: "Uncropped Original → AI-Restaged Elevation",
      title: "Dark Stained Double Vanity",
      shortNote: "Straightened full-wall presentation",
      detail: "Tight angled jobsite snapshot straightened to showcase the complete dark-stained double vanity, twin mirrors, and matching arched wood door cleanly."
    },
    {
      slug: "live-edge-river-table",
      mode: "side-by-side",
      badge: "Shop Photo → AI-Staged Gallery Room",
      title: "Live-Edge Walnut River Table",
      shortNote: "Shop bay → architectural boardroom",
      detail: "KH Woodworks' real bookmatched black walnut epoxy river table and curved steel base staged from a dark shop bay into a sunlit architectural gallery room."
    }
  ];

  const stageEl = document.getElementById("compare-stage");
  const wipeEl = document.getElementById("compare-wipe");
  const sbsEl = document.getElementById("compare-sbs");
  const beforeImg = document.getElementById("compare-before-img");
  const afterImg = document.getElementById("compare-after-img");
  const sbsBeforeImg = document.getElementById("compare-sbs-before");
  const sbsAfterImg = document.getElementById("compare-sbs-after");
  const beforeWrap = document.getElementById("compare-before-wrap");
  const divider = document.getElementById("compare-divider");
  const handle = document.getElementById("compare-handle");
  const range = document.getElementById("compare-range");
  const capTitle = document.getElementById("compare-title");
  const capBadge = document.getElementById("compare-mode-badge");
  const capDetail = document.getElementById("compare-detail");
  const listEl = document.getElementById("lab-list");

  if (!stageEl || !beforeImg || !afterImg || !range || !listEl) return;

  const setPosition = (pct) => {
    const clamped = Math.max(2, Math.min(98, Number(pct)));
    beforeWrap.style.clipPath = `inset(0 ${100 - clamped}% 0 0)`;
    divider.style.left = `${clamped}%`;
    handle.style.left = `${clamped}%`;
    range.value = String(clamped);
  };

  const selectPair = (idx) => {
    const item = PAIRS[idx];
    if (!item) return;
    const beforeSrc = `assets/showcase/before/${item.slug}.webp`;
    const afterSrc = `assets/showcase/${item.slug}.webp`;

    const isSideBySide = item.mode === "side-by-side";
    stageEl.classList.toggle("is-side-by-side", isSideBySide);
    if (wipeEl) wipeEl.hidden = isSideBySide;
    if (sbsEl) sbsEl.hidden = !isSideBySide;

    if (isSideBySide && sbsBeforeImg && sbsAfterImg) {
      sbsBeforeImg.src = beforeSrc;
      sbsBeforeImg.alt = `Uncropped original photo: ${item.title}`;
      sbsAfterImg.src = afterSrc;
      sbsAfterImg.alt = `AI-enhanced showcase photo: ${item.title}`;
    } else {
      beforeImg.src = beforeSrc;
      beforeImg.alt = `Original photo before enhancement: ${item.title}`;
      afterImg.src = afterSrc;
      afterImg.alt = `Enhanced showcase photo: ${item.title}`;
      setPosition(50);
    }

    capTitle.textContent = item.title;
    if (capBadge) capBadge.textContent = item.badge;
    capDetail.textContent = item.detail;
    Array.from(listEl.querySelectorAll(".lab-thumb")).forEach((btn, i) => {
      const on = i === idx;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
  };

  PAIRS.forEach((item, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "lab-thumb" + (idx === 0 ? " is-active" : "");
    btn.setAttribute("aria-pressed", idx === 0 ? "true" : "false");
    btn.innerHTML = `
      <img src="assets/showcase/${item.slug}-sm.webp" alt="${item.title}" loading="lazy" decoding="async" />
      <span class="lab-thumb__title">${item.title}</span>
      <span class="lab-thumb__note">${item.shortNote}</span>
    `;
    btn.addEventListener("click", () => selectPair(idx));
    listEl.appendChild(btn);
  });

  range.addEventListener("input", (e) => setPosition(e.target.value));
  selectPair(0);
})();
