"use strict";

const showcase = document.querySelector("[data-showcase]");
const tabs = [...showcase.querySelectorAll("button[aria-controls]")];
showcase.querySelector(".screen-controls").setAttribute("role", "tablist");

function selectScreen(index, focus = false) {
  tabs.forEach((tab, position) => {
    const active = position === index;
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    const panel = document.getElementById(tab.getAttribute("aria-controls"));
    panel.setAttribute("role", "tabpanel");
    panel.hidden = !active;
  });
  if (focus) tabs[index].focus();
}

tabs.forEach((tab, index) => {
  tab.addEventListener("click", () => selectScreen(index));
  tab.addEventListener("keydown", (event) => {
    const destinations = {ArrowLeft: (index + tabs.length - 1) % tabs.length,
      ArrowRight: (index + 1) % tabs.length, Home: 0, End: tabs.length - 1};
    if (!Object.hasOwn(destinations, event.key)) return;
    event.preventDefault();
    selectScreen(destinations[event.key], true);
  });
});
selectScreen(0);
