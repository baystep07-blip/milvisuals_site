"use strict";

const showcase = document.querySelector("[data-showcase]");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const profileTicker = document.querySelector("[data-profile-ticker]");
if (profileTicker) {
  const tickerEmpty = document.querySelector("[data-profile-ticker-empty]");
  const carousel = profileTicker.closest("[data-profile-carousel]");
  const tickerTrack = profileTicker.querySelector(".profile-ticker-track");
  const previous = carousel.querySelector("[data-profile-previous]");
  const next = carousel.querySelector("[data-profile-next]");
  const pause = carousel.querySelector("[data-profile-pause]");
  const roles = {player: "Игрок", premium: "Премиум", moderator: "Модератор", admin: "Администратор", developer: "Разработчик", beta_tester: "Бета-тестер"};
  const apiOrigin = "https://milvisuals-support.baystep07.workers.dev";
  let autoRotate = false;
  let userPaused = false;
  let idleUntil = 0;
  let previousFrame = 0;
  let cycleWidth = 0;
  let profilesCount = 0;
  const cardStep = () => {
    const card = tickerTrack.querySelector(".profile-ticker-card");
    return card ? card.getBoundingClientRect().width + 12 : profileTicker.clientWidth * .8;
  };
  const pauseForInteraction = () => { idleUntil = Date.now() + 6000; };
  const scrollCards = direction => {
    pauseForInteraction();
    profileTicker.scrollBy({left: cardStep() * direction, behavior: reducedMotion.matches ? "instant" : "smooth"});
  };
  previous.addEventListener("click", () => scrollCards(-1));
  next.addEventListener("click", () => scrollCards(1));
  pause.addEventListener("click", () => {
    userPaused = !userPaused;
    autoRotate = profilesCount > 4 && !reducedMotion.matches && !userPaused;
    pause.setAttribute("aria-pressed", String(!autoRotate));
    pause.textContent = autoRotate ? "Пауза" : "Продолжить";
    idleUntil = 0;
  });
  profileTicker.addEventListener("pointerdown", pauseForInteraction, {passive: true});
  profileTicker.addEventListener("wheel", pauseForInteraction, {passive: true});
  profileTicker.addEventListener("focusin", pauseForInteraction);
  carousel.addEventListener("mouseenter", pauseForInteraction);
  carousel.addEventListener("mouseleave", () => { idleUntil = 0; });
  const rotate = time => {
    if (previousFrame && autoRotate && Date.now() >= idleUntil && !document.hidden && !reducedMotion.matches && cycleWidth > 0) {
      const elapsed = Math.min(50, time - previousFrame);
      profileTicker.scrollLeft += elapsed * .012; // about 12 px/s; touch and buttons temporarily pause it
      if (profileTicker.scrollLeft >= cycleWidth) profileTicker.scrollLeft -= cycleWidth;
    }
    previousFrame = time;
    window.setTimeout(() => requestAnimationFrame(rotate), 50);
  };
  requestAnimationFrame(rotate);
  const loadPublicProfiles = async () => {
    try {
      const response = await fetch(`${apiOrigin}/api/profiles/highlights`, {cache: "no-store"});
      if (!response.ok) throw new Error("Profiles unavailable");
      const data = await response.json();
      const profiles = Array.isArray(data.profiles) ? data.profiles : [];
      profilesCount = profiles.length;
      tickerTrack.replaceChildren();
      tickerEmpty.hidden = profiles.length > 0;
      carousel.hidden = profiles.length === 0;
      profileTicker.setAttribute("aria-busy", "false");
      profileTicker.setAttribute("aria-live", "off");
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
      if (profiles.length > 4) {
        for (const card of [...tickerTrack.children]) {
          const clone = card.cloneNode(true);
          clone.setAttribute("aria-hidden", "true");
          tickerTrack.append(clone);
        }
        cycleWidth = tickerTrack.scrollWidth / 2;
        autoRotate = !reducedMotion.matches && !userPaused;
      } else {
        cycleWidth = 0;
        autoRotate = false;
      }
      pause.hidden = profiles.length <= 4 || reducedMotion.matches;
      pause.setAttribute("aria-pressed", String(!autoRotate));
      pause.textContent = autoRotate ? "Пауза" : "Продолжить";
      const canScroll = tickerTrack.scrollWidth > profileTicker.clientWidth + 4;
      previous.hidden = next.hidden = !canScroll;
      carousel.dataset.profileCount = String(profilesCount);
    } catch {
      carousel.hidden = true;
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

