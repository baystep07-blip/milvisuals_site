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
const betaDownload = document.querySelector("#beta-download");
const betaOpens = Date.parse("2026-12-07T00:00:00+04:00");
const betaRelease = "https://api.github.com/repos/baystep07-blip/milvisuals_site/releases/tags/v1.0.0-beta";

downloadButton.addEventListener("click", async () => {
  downloadButton.disabled = true;
  downloadButton.setAttribute("aria-expanded", "true");
  downloadNotice.hidden = false;
  downloadLogin.hidden = true;
  betaDownload.hidden = true;
  try {
    if (Date.now() < betaOpens) {
      downloadMessage.textContent = `Бета-тест начнётся ${betaDate}. Скачивание пока закрыто.`;
      return;
    }
    downloadMessage.textContent = "Проверяем доступность беты…";
    const response = await fetch(betaRelease, {cache: "no-store"});
    if (!response.ok) throw new Error("Бета недоступна");
    const release = await response.json();
    if (release.draft || !release.assets.some(asset => asset.browser_download_url === betaDownload.href))
      throw new Error("Файл беты недоступен");
    downloadMessage.textContent = "MilLauncher 1.0.0-beta доступен.";
    betaDownload.hidden = false;
  } catch {
    downloadMessage.textContent = "Скачивание пока недоступно. Проверьте позже.";
  } finally {
    downloadButton.disabled = false;
  }
});
