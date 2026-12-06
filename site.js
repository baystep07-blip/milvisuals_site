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

const downloadButton = document.querySelector("#download-launcher");
const downloadNotice = document.querySelector("#download-notice");
const downloadMessage = document.querySelector("#download-message");
const downloadLogin = document.querySelector("#download-login");
const betaDate = document.querySelector(".beta-date time").textContent;

downloadButton.addEventListener("click", async () => {
  downloadButton.disabled = true;
  downloadButton.setAttribute("aria-expanded", "true");
  downloadNotice.hidden = false;
  downloadMessage.textContent = "Проверяем вход…";
  downloadLogin.hidden = true;
  try {
    const response = await fetch("api/profile", {credentials: "same-origin", cache: "no-store"});
    if (!response.ok) throw new Error("Профиль недоступен");
    const {user} = await response.json();
    downloadMessage.textContent = user ? `Бета-тест — ${betaDate}.` : "Сначала авторизуйтесь.";
    downloadLogin.hidden = Boolean(user);
  } catch {
    downloadMessage.textContent = `Сейчас не удалось проверить вход. Бета-тест — ${betaDate}.`;
  } finally {
    downloadButton.disabled = false;
  }
});
