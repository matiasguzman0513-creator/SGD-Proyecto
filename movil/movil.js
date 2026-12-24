(() => {
  const viewport = window.matchMedia("(max-width: 768px)");
  const sidebar = document.getElementById("sidebar");
  const toggle = document.getElementById("menuToggle");
  const scrim = document.getElementById("mobileScrim");
  const close = document.getElementById("mobileClose");
  const main = document.querySelector(".main-content");
  let drawerOpen = false;

  function syncDrawer() {
    const open = viewport.matches && sidebar.classList.contains("open");
    scrim.hidden = !open;
    main.inert = open;
    document.body.classList.toggle("mobile-menu-open", open);
    if (open) {
      sidebar.setAttribute("role", "dialog");
      sidebar.setAttribute("aria-modal", "true");
      sidebar.setAttribute("aria-label", "Menú lateral");
      if (!drawerOpen) close.focus();
    } else {
      sidebar.removeAttribute("role");
      sidebar.removeAttribute("aria-modal");
      sidebar.removeAttribute("aria-label");
      if (drawerOpen && viewport.matches &&
          (sidebar.contains(document.activeElement) || document.activeElement === document.body)) {
        toggle.focus();
      }
    }
    drawerOpen = open;
  }

  function closeDrawer() {
    if (sidebar.classList.contains("open")) {
      main.inert = false;
      toggle.click();
    }
  }

  sidebar.addEventListener("keydown", (event) => {
    if (!drawerOpen || event.key !== "Tab") return;
    const buttons = Array.from(sidebar.querySelectorAll("button:not([disabled])"));
    const target = event.shiftKey && document.activeElement === buttons[0]
      ? buttons.at(-1)
      : !event.shiftKey && document.activeElement === buttons.at(-1)
        ? buttons[0]
        : null;
    if (target) {
      event.preventDefault();
      target.focus();
    }
  });
  close.addEventListener("click", closeDrawer);
  scrim.addEventListener("click", closeDrawer);
  sidebar.addEventListener("click", (event) => {
    if (event.target.closest("[data-section], [data-view]")) main.inert = false;
  }, true);

  new MutationObserver(syncDrawer).observe(sidebar, {
    attributes: true,
    attributeFilter: ["class"],
  });
  const foldSections = Array.from(document.querySelectorAll(".mobile-fold, .mobile-history-filters"));
  function syncFolds() {
    foldSections.forEach((section) => {
      if (!viewport.matches) section.open = true;
    });
  }

  viewport.addEventListener("change", () => {
    if (!viewport.matches) closeDrawer();
    syncDrawer();
    syncFolds();
  });
  syncDrawer();
  syncFolds();

  document.querySelectorAll("table").forEach((table) => {
    if (!table.tHead || !table.tBodies.length) return;
    table.classList.add("mobile-table");
    table.setAttribute("role", "table");

    function updateLabels() {
      const headers = Array.from(table.tHead.rows[table.tHead.rows.length - 1].cells)
        .filter((cell) => !cell.hidden)
        .map((cell) => cell.textContent.trim());
      table.tHead.setAttribute("role", "rowgroup");
      for (const row of table.tHead.rows) {
        row.setAttribute("role", "row");
        for (const cell of row.cells) cell.setAttribute("role", "columnheader");
      }

      for (const group of table.tBodies) {
        group.setAttribute("role", "rowgroup");
        for (const row of group.rows) {
          row.setAttribute("role", "row");
          row.classList.toggle("mobile-empty-row", row.cells.length === 1 && row.cells[0].colSpan > 1);
          Array.from(row.cells).forEach((cell, index) => {
            cell.setAttribute("role", cell.tagName === "TH" ? "rowheader" : "cell");
            if (cell.colSpan === 1 && headers[index]) {
              cell.dataset.mobileLabel = headers[index];
            } else {
              delete cell.dataset.mobileLabel;
            }
          });
        }
      }
    }

    updateLabels();
    const observer = new MutationObserver(updateLabels);
    observer.observe(table, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });
  });
})();
