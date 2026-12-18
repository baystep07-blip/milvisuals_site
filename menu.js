(() => {
  document.querySelectorAll(".header .menu-toggle").forEach((button, index) => {
    const header = button.closest(".header");
    const nav = header?.querySelector("nav[aria-label='Site sections']");
    if (!nav) return;
    nav.id ||= `site-menu-${index + 1}`;
    nav.dataset.mobileOpen = "false";
    button.setAttribute("aria-controls", nav.id);
    button.setAttribute("aria-expanded", "false");
    const setOpen = open => {
      nav.dataset.mobileOpen = String(open);
      button.setAttribute("aria-expanded", String(open));
      button.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    };
    button.addEventListener("click", () => setOpen(nav.dataset.mobileOpen !== "true"));
    nav.addEventListener("click", event => {
      if (event.target.closest("a")) setOpen(false);
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape") setOpen(false);
    });
    document.addEventListener("click", event => {
      if (window.matchMedia("(max-width: 780px)").matches && !header.contains(event.target)) setOpen(false);
    });
  });
})();
