(function () {
  // Subtle, collapsible review switcher for comparing the 3 KH Woodworks concepts on kh-woodworks.pages.dev.
  // Automatically stays hidden across the entire tab session when ?demo=1 is passed (pass ?demo=0 to exit clean demo mode).
  // Defaults collapsed into a tiny bottom-right corner badge so it NEVER obscures hero checklists, forms, or copy.
  const DEMO_KEY = "kh-demo-mode";
  const params = new URLSearchParams(window.location.search);
  if (params.get("demo") === "1") {
    sessionStorage.setItem(DEMO_KEY, "1");
    return;
  }
  if (params.get("demo") === "0") {
    sessionStorage.removeItem(DEMO_KEY);
  }
  if (sessionStorage.getItem(DEMO_KEY) === "1") return;

  const path = window.location.pathname;
  const active = path.includes("/concept-1")
    ? "1"
    : path.includes("/concept-2")
    ? "2"
    : path.includes("/concept-3")
    ? "3"
    : "hub";

  const activeShort = active === "1" ? "01" : active === "2" ? "02" : active === "3" ? "03" : "Hub";

  const STORAGE_KEY = "kh-review-bar-expanded";
  // Default collapsed across all viewports unless user explicitly expanded it in this session
  const isExpanded = sessionStorage.getItem(STORAGE_KEY) === "1";

  const style = document.createElement("style");
  style.textContent = `
    .kh-review-dock {
      position: fixed;
      right: 14px;
      bottom: calc(14px + env(safe-area-inset-bottom, 0px));
      z-index: 9990;
      font-family: "Inter", -apple-system, BlinkMacSystemFont, sans-serif;
      display: flex;
      align-items: center;
      gap: 4px;
      padding: 4px;
      border-radius: 999px;
      background: rgba(17, 17, 19, 0.86);
      backdrop-filter: blur(18px) saturate(160%);
      -webkit-backdrop-filter: blur(18px) saturate(160%);
      border: 1px solid rgba(255, 255, 255, 0.16);
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.24);
      color: #f5f5f7;
      font-size: 12px;
      line-height: 1;
      transition: transform 0.2s ease, opacity 0.2s ease, background 0.2s ease;
    }
    .kh-review-dock a,
    .kh-review-dock button {
      all: unset;
      box-sizing: border-box;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      height: 30px;
      padding: 0 11px;
      border-radius: 999px;
      font-weight: 600;
      letter-spacing: 0.01em;
      color: rgba(245, 245, 247, 0.82);
      transition: background 0.15s ease, color 0.15s ease;
      white-space: nowrap;
    }
    .kh-review-dock a:hover,
    .kh-review-dock button:hover {
      color: #ffffff;
      background: rgba(255, 255, 255, 0.12);
    }
    .kh-review-dock a.is-current {
      background: #ffffff;
      color: #111113;
    }
    .kh-review-dock .kh-sep {
      width: 1px;
      height: 16px;
      background: rgba(255, 255, 255, 0.16);
      margin: 0 2px;
    }
    .kh-review-dock .kh-hide-btn {
      width: 30px;
      padding: 0;
      color: rgba(245, 245, 247, 0.68);
    }
    .kh-review-dock.is-collapsed {
      padding: 3px;
      background: rgba(17, 17, 19, 0.78);
    }
    .kh-review-dock.is-collapsed a,
    .kh-review-dock.is-collapsed .kh-sep {
      display: none;
    }
    .kh-review-dock.is-collapsed .kh-hide-btn {
      width: auto;
      height: 28px;
      padding: 0 11px;
      font-size: 11.5px;
      color: #f5f5f7;
    }
    .kh-review-dock .kh-pill-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #c8a26a;
      display: inline-block;
      flex-shrink: 0;
    }
    .kh-review-dock a:focus-visible,
    .kh-review-dock button:focus-visible {
      outline: 2px solid #c8a26a;
      outline-offset: 2px;
    }
    .kh-label-short { display: none; }
    @media (max-width: 640px) {
      .kh-review-dock:not(.is-collapsed) {
        left: 50%;
        right: auto;
        transform: translateX(-50%);
        max-width: calc(100vw - 16px);
        gap: 2px;
        padding: 4px;
        font-size: 11px;
      }
      .kh-review-dock:not(.is-collapsed) a,
      .kh-review-dock:not(.is-collapsed) button {
        height: 28px;
        padding: 0 8px;
      }
      .kh-review-dock:not(.is-collapsed) .kh-hide-btn {
        width: 28px;
        padding: 0;
      }
      .kh-review-dock .kh-label-full { display: none; }
      .kh-review-dock .kh-label-short { display: inline; }
      .kh-review-dock.is-collapsed {
        right: 10px;
        bottom: calc(10px + env(safe-area-inset-bottom, 0px));
      }
    }
  `;
  document.head.appendChild(style);

  const dock = document.createElement("aside");
  dock.className = "kh-review-dock" + (isExpanded ? "" : " is-collapsed");
  dock.setAttribute("aria-label", "Concept review switcher");

  const items = [
    { id: "hub", label: "All Concepts", shortLabel: "Hub", href: "../index.html" },
    { id: "1", label: "01 Duffer", shortLabel: "01 Duffer", href: "../concept-1/index.html" },
    { id: "2", label: "02 Classic", shortLabel: "02 Classic", href: "../concept-2/index.html" },
    { id: "3", label: "03 Atelier", shortLabel: "03 Atelier", href: "../concept-3/index.html" },
  ];

  items.forEach((item, idx) => {
    const a = document.createElement("a");
    a.href = item.href;
    a.innerHTML = `<span class="kh-label-full">${item.label}</span><span class="kh-label-short">${item.shortLabel}</span>`;
    if (item.id === active) {
      a.className = "is-current";
      a.setAttribute("aria-current", "page");
    }
    dock.appendChild(a);
    if (idx === 0) {
      const sep = document.createElement("span");
      sep.className = "kh-sep";
      sep.setAttribute("aria-hidden", "true");
      dock.appendChild(sep);
    }
  });

  const sep2 = document.createElement("span");
  sep2.className = "kh-sep";
  sep2.setAttribute("aria-hidden", "true");
  dock.appendChild(sep2);

  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "kh-hide-btn";
  const syncToggleLabel = () => {
    const collapsed = dock.classList.contains("is-collapsed");
    if (collapsed) {
      toggle.innerHTML = `<span class="kh-pill-dot" aria-hidden="true"></span><span>${activeShort} · Switch</span>`;
    } else {
      toggle.textContent = "×";
    }
    toggle.setAttribute("aria-expanded", collapsed ? "false" : "true");
    toggle.setAttribute("aria-label", collapsed ? "Expand concept switcher" : "Collapse concept switcher");
    toggle.title = collapsed ? "Switch between concepts or return to Review Hub" : "Collapse switcher";
  };
  syncToggleLabel();
  toggle.addEventListener("click", () => {
    dock.classList.toggle("is-collapsed");
    sessionStorage.setItem(STORAGE_KEY, dock.classList.contains("is-collapsed") ? "0" : "1");
    syncToggleLabel();
  });
  dock.appendChild(toggle);

  document.body.appendChild(dock);
})();
