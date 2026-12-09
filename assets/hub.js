(function () {
  const PAIRS = [
    {
      slug: "millwork-trim",
      title: "Custom Baseboard Millwork",
      shortNote: "Textured beige drywall → Venetian plaster",
      detail: "Exact KH stained mitered trim & hardwood floor preserved; knock-down beige drywall transformed to smooth warm alabaster plaster in raking sunlight."
    },
    {
      slug: "green-island-kitchen",
      title: "Spruce Island Kitchen",
      shortNote: "Ceiling HVAC vent & clutter removed",
      detail: "Upper-right ceiling return vent, Keurig coffee maker, K-cup rack, and harsh glare removed while preserving every custom Shaker door and drawer."
    },
    {
      slug: "window-builtins",
      title: "Symmetrical Window Built-Ins",
      shortNote: "Window stickers & outlet box cleared",
      detail: "Yellow MARVIN stickers, mid-wall electrical box, and bare HardieBacker surround finished cleanly into honed limestone with subtle warm hearth glow."
    },
    {
      slug: "warm-oak-kitchen",
      title: "Warm White-Oak Kitchen",
      shortNote: "Counter clutter cleared, daylight balanced",
      detail: "Small appliances, dish rack, and floor mat cleared; blown-out window balanced to warm Kansas greenery showcasing KH's white-oak Shaker cabinetry."
    },
    {
      slug: "dark-bath-vanity",
      title: "Dark Stained Double Vanity",
      shortNote: "Painter's tape & glare removed",
      detail: "Blue painter's tape between mirrors and plastic soap bottle removed; blown-out overhead glare balanced into calm warm architectural lighting."
    },
    {
      slug: "laundry-mudroom",
      title: "Laundry & Mudroom Cabinetry",
      shortNote: "Faucet added, floor & sticker cleaned",
      detail: "Matte-black gooseneck utility faucet fitted cleanly into the empty hole; drywall floor dust and yellow washer sticker removed; floating oak shelves styled."
    },
    {
      slug: "fireplace-mantel-white",
      title: "Stepped-Crown White Mantel",
      shortNote: "Glass reflections & basket removed",
      detail: "Cluttered room reflections inside the black fireplace glass replaced with natural warm hearth flames; right-edge basket and upper TV edge cleared."
    },
    {
      slug: "live-edge-river-table",
      title: "Live-Edge Walnut River Table",
      shortNote: "Gallery boardroom lighting upgrade",
      detail: "KH Woodworks' real bookmatched black walnut epoxy river table elevated from a dark concrete bay into a sunlit limewash conference room."
    },
    {
      slug: "hidden-pantry",
      title: "Concealed Walk-In Pantry",
      shortNote: "Interior shelves curated & softly lit",
      detail: "Exact walnut hidden-door cabinetry preserved; messy grocery packaging inside organized into neat glass dry-goods canisters and warm shelf lighting."
    },
    {
      slug: "commercial-reception",
      title: "Commercial Reception Desk",
      shortNote: "Lobby clutter & mat cleared",
      detail: "Real two-tier custom wood reception desk and rolling file pedestal showcased in a clean, architecturally lit brick-and-concrete commercial lobby."
    }
  ];

  const beforeImg = document.getElementById("compare-before-img");
  const afterImg = document.getElementById("compare-after-img");
  const beforeWrap = document.getElementById("compare-before-wrap");
  const divider = document.getElementById("compare-divider");
  const handle = document.getElementById("compare-handle");
  const range = document.getElementById("compare-range");
  const capTitle = document.getElementById("compare-title");
  const capDetail = document.getElementById("compare-detail");
  const listEl = document.getElementById("lab-list");

  if (!beforeImg || !afterImg || !range || !listEl) return;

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
    beforeImg.src = `assets/showcase/before/${item.slug}.webp`;
    beforeImg.alt = `Original photo before enhancement: ${item.title}`;
    afterImg.src = `assets/showcase/${item.slug}.webp`;
    afterImg.alt = `4K enhanced showcase photo: ${item.title}`;
    capTitle.textContent = item.title;
    capDetail.textContent = item.detail;
    Array.from(listEl.querySelectorAll(".lab-thumb")).forEach((btn, i) => {
      const on = i === idx;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    setPosition(50);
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
