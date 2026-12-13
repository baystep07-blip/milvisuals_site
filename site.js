"use strict";

const showcase = document.querySelector("[data-showcase]");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const profileTicker = document.querySelector("[data-profile-ticker]");
if (profileTicker) {
  const tickerEmpty = document.querySelector("[data-profile-ticker-empty]");
  const tickerTrack = profileTicker.querySelector(".profile-ticker-track");
  const roles = {player: "Игрок", premium: "Премиум", moderator: "Модератор", admin: "Администратор", developer: "Разработчик", beta_tester: "Бета-тестер"};
  const apiOrigin = "https://milvisuals-support.baystep07.workers.dev";
  const loadPublicProfiles = async () => {
    try {
      const response = await fetch(`${apiOrigin}/api/profiles/highlights`, {cache: "no-store"});
      if (!response.ok) throw new Error("Profiles unavailable");
      const data = await response.json();
      const profiles = Array.isArray(data.profiles) ? data.profiles : [];
      tickerTrack.replaceChildren();
      tickerEmpty.hidden = profiles.length > 0;
      profileTicker.hidden = profiles.length === 0;
      profileTicker.setAttribute("aria-busy", "false");
      for (const profile of profiles) {
        const card = document.createElement("article");
        card.className = "profile-ticker-card";
        const image = document.createElement("img");
        image.alt = "";
        image.loading = "lazy";
        image.src = profile.avatar === "custom" && typeof profile.avatarUrl === "string"
          ? profile.avatarUrl : `assets/avatars/${encodeURIComponent(profile.avatar || "mil")}.png`;
        image.onerror = () => { image.onerror = null; image.src = "assets/avatars/mil.png"; };
        const copy = document.createElement("span");
        const name = document.createElement("strong");
        name.textContent = profile.displayName || profile.name || "Игрок";
        const role = document.createElement("small");
        role.textContent = roles[profile.role] || "Игрок";
        copy.append(name, role);
        const marker = document.createElement("i");
        marker.setAttribute("aria-hidden", "true");
        card.append(image, copy, marker);
        tickerTrack.append(card);
      }
      if (profiles.length > 4 && !reducedMotion.matches) {
        for (const card of [...tickerTrack.children]) {
          const clone = card.cloneNode(true);
          clone.setAttribute("aria-hidden", "true");
          tickerTrack.append(clone);
        }
        tickerTrack.classList.add("is-moving");
      } else tickerTrack.classList.remove("is-moving");
    } catch {
      profileTicker.hidden = true;
      tickerEmpty.hidden = false;
      tickerEmpty.textContent = "Лента профилей временно недоступна.";
      profileTicker.setAttribute("aria-busy", "false");
    }
  };
  loadPublicProfiles();
  window.setInterval(loadPublicProfiles, 120000);
}
if (showcase) {
const tabs = [...showcase.querySelectorAll("button[aria-controls]")];
let selectedScreen = -1;
showcase.querySelector(".screen-controls").setAttribute("role", "tablist");

function selectScreen(index, focus = false) {
  if (index === selectedScreen) return;
  tabs.forEach((tab, position) => {
    const active = position === index;
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    const panel = document.getElementById(tab.getAttribute("aria-controls"));
    panel.setAttribute("role", "tabpanel");
    panel.hidden = !active;
    if (active && selectedScreen !== -1 && !reducedMotion.matches) {
      panel.animate([
        {opacity: 0, transform: "translateY(8px) scale(.985)"},
        {opacity: 1, transform: "translateY(0) scale(1)"},
      ], {duration: 260, easing: "cubic-bezier(.2,.7,.2,1)"});
    }
  });
  selectedScreen = index;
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
}

const moduleBrowser = document.querySelector("[data-module-browser]");
if (moduleBrowser) {
  const moduleTabs = [...moduleBrowser.querySelectorAll('[role="tab"]')];
  let selectedModule = 0;
  function selectModule(index, focus = false) {
    if (index === selectedModule && !focus) return;
    moduleTabs.forEach((tab, position) => {
      const active = position === index;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      const panel = document.getElementById(tab.getAttribute("aria-controls"));
      panel.hidden = !active;
      if (active && index !== selectedModule && !reducedMotion.matches) {
        panel.animate([
          {opacity: 0, transform: "translateY(10px)"},
          {opacity: 1, transform: "translateY(0)"},
        ], {duration: 240, easing: "cubic-bezier(.2,.7,.2,1)"});
      }
    });
    selectedModule = index;
    if (focus) {
      moduleTabs[index].focus();
      moduleTabs[index].scrollIntoView({block: "nearest", inline: "nearest", behavior: reducedMotion.matches ? "instant" : "smooth"});
    }
  }
  moduleTabs.forEach((tab, index) => {
    tab.addEventListener("click", () => selectModule(index));
    tab.addEventListener("keydown", event => {
      const destinations = {ArrowLeft: (index + moduleTabs.length - 1) % moduleTabs.length,
        ArrowRight: (index + 1) % moduleTabs.length, Home: 0, End: moduleTabs.length - 1};
      if (!Object.hasOwn(destinations, event.key)) return;
      event.preventDefault();
      selectModule(destinations[event.key], true);
    });
  });
}
