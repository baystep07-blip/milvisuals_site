"use strict";

const statusLine = document.querySelector("#profile-status");
const account = document.querySelector("#account");
const guest = document.querySelector("#guest");
const form = document.querySelector("#profile-form");
const password = document.querySelector("#password");
const submit = document.querySelector("#profile-submit");
const logout = document.querySelector("#logout");
const settingsForm = document.querySelector("#settings-form");
const settingsStatus = document.querySelector("#settings-status");
const profileCard = document.querySelector("#profile-card");
const accountAvatar = document.querySelector("#account-avatar");
const accountTabs = [...document.querySelectorAll("[data-account-panel]")];
const passwordToggle = document.querySelector("#show-password");
const tabs = [...document.querySelectorAll("[data-mode]")];
// GitHub Pages serves static files only. Configure a real profile API before
// showing sign-in controls; otherwise registration would always fail.
const apiAddress = document.querySelector('meta[name="milvisuals-profile-api"]')?.content?.trim();
const route = apiAddress ? new URL(apiAddress, location.href) : null;
const unavailable = "Профили пока недоступны: сервер входа не подключён. Скачать клиент можно без регистрации.";
let mode = "login";
let profile = null;

function status(message = "", error = false, line = statusLine) {
  line.textContent = message;
  line.dataset.error = String(error);
}

function previewAppearance(draft) {
  accountAvatar.dataset.avatar = (draft ? settingsForm.elements.avatar.value : profile?.avatar) || "mil";
  profileCard.dataset.theme = (draft ? settingsForm.elements.theme.value : profile?.theme) || "forest";
}

function fillSettings() {
  if (!profile) return;
  settingsForm.elements.username.value = profile.username;
  settingsForm.elements.avatar.value = profile.avatar ?? "mil";
  settingsForm.elements.theme.value = profile.theme ?? "forest";
}

function show(user) {
  profile = user;
  account.hidden = !user;
  guest.hidden = Boolean(user);
  document.querySelector("#account-name").textContent = user ? `@${user.username}` : "MilVisuals";
  document.querySelector("#overview-name").textContent = user?.username ?? "";
  fillSettings();
  previewAppearance(false);
}

function selectPanel(panel) {
  for (const tab of accountTabs) {
    const selected = tab.dataset.accountPanel === panel;
    tab.setAttribute("aria-pressed", String(selected));
    document.getElementById(tab.dataset.accountPanel).hidden = !selected;
  }
  previewAppearance(panel === "settings");
}

function revealPassword(showPassword) {
  password.type = showPassword ? "text" : "password";
  passwordToggle.textContent = showPassword ? "Скрыть" : "Показать";
}

function setMode(next) {
  mode = next;
  const register = mode === "register";
  for (const tab of tabs) tab.setAttribute("aria-pressed", String(tab.dataset.mode === mode));
  submit.textContent = register ? "Создать профиль" : "Войти";
  password.autocomplete = register ? "new-password" : "current-password";
  password.minLength = register ? 12 : 1;
  revealPassword(false);
  document.querySelector("#password-hint").hidden = !register;
  status();
}

async function request(action = "", body) {
  if (!route) throw new Error(unavailable);
  const options = body === undefined ? {} : {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify(body),
  };
  const response = await fetch(action ? `${route}/${action}` : route, {...options, cache: "no-store", credentials: "same-origin"});
  if (!response.headers.get("Content-Type")?.startsWith("application/json")) throw new Error(unavailable);
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.error || unavailable);
    error.status = response.status;
    throw error;
  }
  return data.user;
}

for (const tab of tabs) tab.addEventListener("click", () => setMode(tab.dataset.mode));
for (const tab of accountTabs) tab.addEventListener("click", () => selectPanel(tab.dataset.accountPanel));
passwordToggle.addEventListener("click", () => revealPassword(password.type === "password"));
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const action = mode;
  for (const tab of tabs) tab.disabled = true;
  submit.disabled = true;
  status(action === "register" ? "Создаём профиль…" : "Входим…");
  try {
    show(await request(action, {username: data.get("username"), password: data.get("password")}));
    selectPanel("overview");
    form.reset();
    revealPassword(false);
    status();
    accountTabs[0].focus();
  } catch (error) {
    status(error instanceof TypeError ? unavailable : error.message, true);
  } finally {
    for (const tab of tabs) tab.disabled = false;
    submit.disabled = false;
  }
});

settingsForm.addEventListener("input", (event) => {
  if (event.target.type === "radio") previewAppearance(true);
  status("", false, settingsStatus);
});
settingsForm.addEventListener("reset", (event) => {
  event.preventDefault();
  fillSettings();
  previewAppearance(false);
  status("", false, settingsStatus);
});
settingsForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(settingsForm));
  const controls = [...settingsForm.querySelectorAll("input, button")];
  for (const control of controls) control.disabled = true;
  status("Сохраняем настройки…", false, settingsStatus);
  try {
    show(await request("settings", data));
    status("Настройки сохранены.", false, settingsStatus);
  } catch (error) {
    if (error.status === 401) {
      show(null);
      setMode("login");
      status(error.message, true);
    } else {
      status(error instanceof TypeError ? unavailable : error.message, true, settingsStatus);
    }
  } finally {
    for (const control of controls) control.disabled = false;
  }
});

logout.addEventListener("click", async () => {
  logout.disabled = true;
  try {
    show(await request("logout", {}));
    setMode("login");
    status("", false, settingsStatus);
    status("Вы вышли из профиля.");
    form.elements.username.focus();
  } catch (error) {
    status(error instanceof TypeError ? unavailable : error.message, true);
  } finally {
    logout.disabled = false;
  }
});

if (route) request().then((user) => { show(user); status(); }).catch(() => status(unavailable, true));
else status(unavailable, true);
