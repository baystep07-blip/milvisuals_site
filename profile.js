"use strict";

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const api = new URL($('meta[name="milvisuals-api"]')?.content || "https://milvisuals-support.baystep07.workers.dev", location.href).origin;
const tokenKey = "milvisuals_auth_token";
function loadSavedToken() {
  try {
    const saved = localStorage.getItem(tokenKey);
    if (saved) return saved;
    const legacy = sessionStorage.getItem(tokenKey) || "";
    if (legacy) {
      localStorage.setItem(tokenKey, legacy);
      sessionStorage.removeItem(tokenKey);
    }
    return legacy;
  } catch { return sessionStorage.getItem(tokenKey) || ""; }
}
const session = {token: loadSavedToken(), user: null, category: "all", filter: "", cropImage: null, cropUrl: "", cropOffset: {x: 0, y: 0}, dragging: false, objectUrl: ""};
const avatarCache = new Map();
const roleLabels = {player: "Игрок", premium: "Премиум", moderator: "Модератор", admin: "Администратор", developer: "Разработчик", beta_tester: "Бета-тестер"};
const planLabels = {premium: "Premium", beta: "Beta", supporter: "Supporter"};
const library = {
  animal: [["pug","Мопс"],["cat","Кошка"],["deer","Олень"],["fox","Лиса"],["wolf","Волк"],["panda","Панда"],["raccoon","Енот"],["tiger","Тигр"],["bear","Медведь"],["rabbit","Кролик"],["owl","Сова"]],
  minecraft: [["creeper","Крипер"],["enderman","Эндермен"],["piglin","Пиглин"],["allay","Эллей"],["villager","Житель"],["skeleton","Скелет"],["blaze","Блейз"],["slime","Слизень"],["axolotl","Аксолотль"],["bee","Пчела"],["wolf","Волк Minecraft"],["dragon","Дракон"],],
  space: [["saturn","Сатурн"],["mars","Марс"],["neptune","Нептун"],["earth","Земля"],["moon","Луна"],["comet","Комета"],["nebula","Туманность"],["spiral","Спиральная галактика"],["eclipse","Затмение"],["star","Звезда"]],
  minimal: [["orbit","Орбита"],["cube","Куб"],["wave","Волна"],["prism","Призма"],["hex","Гексагон"],["arc","Дуга"],["dot","Точки"],["line","Линия"],["leaf","Лист"],["mark","Знак"]],
  cyber: [["visor","Визор"],["android","Андроид"],["pilot","Пилот"],["mask","Маска"],["scout","Разведчик"],["neon","Неон"],["hacker","Хакер"],["drone","Дрон"],["synth","Синт"]],
  mil: [["emblem","Эмблема"],["monogram","Монограмма M"],["forest","Лес"],["aurora","Сияние"],["circuit","Контур"],["crown","Корона"],["rune","Руна"],["guardian","Страж"]],
};
const groups = Object.entries(library).flatMap(([category, items]) => items.map(([id, label]) => ({id: `${category}-${id}`, category, label})));
const statusLine = $("#profile-status");

function status(message = "", error = false, target = statusLine) {
  target.textContent = message;
  target.dataset.error = String(error);
}

function avatarPath(id, version = "") {
  if (id === "custom") return `${api}/api/profile/avatar?v=${encodeURIComponent(version || Date.now())}`;
  if (["mil", "mil-emblem", "mil-monogram"].includes(id || "mil")) return "assets/mark.svg?v=2";
  return `assets/avatars/${encodeURIComponent(id || "mil")}.png`;
}

function showAvatar(node, id, version = "") {
  if (!node) return;
  node.dataset.avatar = id || "mil";
  if (id !== "custom") {
    node.src = avatarPath(id, version);
  } else {
    const key = `custom:${version || "latest"}`;
    if (avatarCache.has(key)) node.src = avatarCache.get(key);
    else {
      node.src = "assets/mark.svg?v=2";
      request(`/api/profile/avatar?v=${encodeURIComponent(version || "latest")}`, undefined, {response: "blob"})
        .then(blob => {
          const objectUrl = URL.createObjectURL(blob);
          avatarCache.set(key, objectUrl);
          if (node.dataset.avatar === "custom") node.src = objectUrl;
        }).catch(() => {});
    }
  }
  node.onerror = () => { node.onerror = null; node.src = "assets/mark.svg?v=2"; };
}

function paintPreview(user = session.user, draft = false) {
  const form = $("#settings-form");
  const avatar = draft ? form.elements.avatar.value : user?.avatar || "mil";
  const version = draft ? session.user?.avatarVersion : user?.avatarVersion;
  const profileColor = draft ? form.elements.profileColor.value : user?.profileColor || "#c8c8c8";
  const frame = draft ? form.elements.frame.value : user?.frame || "none";
  const banner = draft ? form.elements.banner.value : user?.banner || "none";
  for (const node of [$("#account-avatar"), $("#profile-avatar-preview")]) {
    showAvatar(node, avatar, version);
    node.dataset.frame = frame;
    node.style.setProperty("--profile-accent", profileColor);
  }
  $("#profile-card").dataset.theme = draft ? form.elements.theme.value : user?.theme || "forest";
  $("#profile-card").dataset.banner = banner;
  $("#profile-card").style.setProperty("--profile-accent", profileColor);
}

function fillSettings(user = session.user) {
  if (!user) return;
  const form = $("#settings-form");
  form.elements.displayName.value = user.displayName || "";
  form.elements.avatar.value = user.avatar || "mil";
  form.elements.theme.value = user.theme || "forest";
  form.elements.profileColor.value = user.profileColor || "#c8c8c8";
  form.elements.frame.value = user.frame || "none";
  form.elements.banner.value = user.banner || "none";
  form.elements.bio.value = user.bio || "";
  form.elements.publicProfile.checked = Boolean(user.publicProfile);
}

function show(user) {
  session.user = user;
  $("#account").hidden = !user;
  $("#guest").hidden = Boolean(user) || !api;
  $("#account-name").textContent = user ? (user.displayName || `@${user.name}`) : "MilVisuals";
  $("#overview-name").textContent = user?.name || "";
  $("#overview-status").textContent = user?.status === "active" ? "Активен" : "Не подтверждён";
  $("#overview-role").textContent = roleLabels[user?.role] || "Игрок";
  const subscription = user?.subscription;
  $("#overview-subscription").textContent = subscription ? `${planLabels[subscription.plan] || subscription.plan}${subscription.expiresAt ? ` · до ${subscription.expiresAt}` : ""}` : "Нет активной подписки";
  const badgeNames = Array.isArray(user?.badges) ? user.badges.map(item => typeof item === "string" ? item : item?.name).filter(Boolean) : [];
  $("#overview-badges").textContent = badgeNames.length ? badgeNames.join(" · ") : "Нет значков";
  $("#overview-bio").textContent = user?.bio || "Не заполнено";
  fillSettings(user);
  paintPreview(user, false);
}

async function request(path, body, options = {}) {
  const headers = new Headers(options.headers || {});
  if (session.token) headers.set("Authorization", `Bearer ${session.token}`);
  if (body !== undefined && !options.raw) headers.set("Content-Type", "application/json");
  let response;
  try {
    response = await fetch(`${api}${path}`, {
      method: options.method || (body === undefined ? "GET" : "POST"),
      headers,
      body: options.raw ? body : body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new Error("Сервер профилей недоступен. Проверь подключение к интернету.");
  }
  if (options.response === "blob") {
    if (!response.ok) throw Object.assign(new Error("Не удалось загрузить аватар."), {status: response.status});
    return response.blob();
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data.error || `Ошибка ${response.status}`), {status: response.status});
  return data;
}

function acceptSession(data) {
  if (!data?.token || !/^[a-f0-9]{64}$/.test(data.token) || !data.user?.name) throw new Error("Сервер вернул неполные данные профиля.");
  session.token = data.token;
  try { localStorage.setItem(tokenKey, session.token); } catch {}
  return data.user;
}

function clearSession() {
  session.token = "";
  try { localStorage.removeItem(tokenKey); } catch {}
  sessionStorage.removeItem(tokenKey);
}

function panel(name) {
  for (const tab of $$('[data-account-panel]')) {
    const selected = tab.dataset.accountPanel === name;
    tab.setAttribute("aria-pressed", String(selected));
    document.getElementById(tab.dataset.accountPanel).hidden = !selected;
  }
  paintPreview(session.user, name === "settings");
  if (name === "settings") history.replaceState(null, "", "#settings");
}

let mode = new URLSearchParams(location.search).get("register") === "1" ? "register" : "login";
function setMode(next) {
  mode = next;
  for (const tab of $$('[data-mode]')) tab.setAttribute("aria-pressed", String(tab.dataset.mode === mode));
  const password = $("#password"), submit = $("#profile-submit");
  submit.textContent = mode === "register" ? "Создать профиль" : "Войти";
  password.autocomplete = mode === "register" ? "new-password" : "current-password";
  password.minLength = mode === "register" ? 12 : 1;
  password.type = "password";
  $("#show-password").textContent = "Показать";
  $("#password-hint").hidden = mode !== "register";
  status();
}

for (const tab of $$('[data-mode]')) tab.addEventListener("click", () => setMode(tab.dataset.mode));
for (const tab of $$('[data-account-panel]')) tab.addEventListener("click", () => panel(tab.dataset.accountPanel));
$("#show-password").addEventListener("click", () => {
  const input = $("#password"), reveal = input.type === "password";
  input.type = reveal ? "text" : "password";
  $("#show-password").textContent = reveal ? "Скрыть" : "Показать";
});

$("#profile-form").addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.currentTarget, button = $("#profile-submit");
  button.disabled = true;
  status(mode === "register" ? "Создаём профиль…" : "Входим…");
  try {
    const result = await request(`/api/auth/${mode}`, {name: form.elements.username.value.trim(), password: form.elements.password.value});
    session.user = acceptSession(result);
    show((await request("/api/me")).user);
    panel("overview");
    form.reset();
    status("Профиль подключён.");
  } catch (error) { status(error.message, true); }
  finally { button.disabled = false; }
});

function renderGallery() {
  const query = $("#avatar-search").value.trim().toLocaleLowerCase("ru");
  const items = groups.filter(item => (session.category === "all" || item.category === session.category) && (!query || item.label.toLocaleLowerCase("ru").includes(query) || item.id.includes(query)));
  const grid = $("#avatar-grid");
  grid.replaceChildren();
  for (const avatar of items) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "avatar-choice";
    button.setAttribute("role", "option");
    button.setAttribute("aria-selected", String($("#settings-form").elements.avatar.value === avatar.id));
    button.title = avatar.label;
    const image = document.createElement("img");
    image.src = avatarPath(avatar.id);
    image.alt = "";
    image.loading = "lazy";
    const label = document.createElement("span");
    label.textContent = avatar.label;
    button.append(image, label);
    button.addEventListener("click", () => {
      $("#settings-form").elements.avatar.value = avatar.id;
      $("#settings-form").elements.avatar.dispatchEvent(new Event("input", {bubbles: true}));
      paintPreview(session.user, true);
      $("#avatar-dialog").close();
      status("Аватар выбран. Нажми «Сохранить изменения».", false, $("#settings-status"));
    });
    grid.append(button);
  }
  if (!items.length) grid.innerHTML = '<p class="avatar-empty">Ничего не найдено.</p>';
}

$("#choose-avatar").addEventListener("click", () => {
  session.category = "all";
  $("#avatar-search").value = "";
  $$('[data-avatar-category]').forEach(button => button.setAttribute("aria-pressed", String(button.dataset.avatarCategory === "all")));
  renderGallery();
  $("#avatar-dialog").showModal();
});
$("#avatar-search").addEventListener("input", renderGallery);
for (const button of $$('[data-avatar-category]')) button.addEventListener("click", () => {
  session.category = button.dataset.avatarCategory;
  $$('[data-avatar-category]').forEach(item => item.setAttribute("aria-pressed", String(item === button)));
  renderGallery();
});
for (const button of $$('[data-close-dialog]')) button.addEventListener("click", () => document.getElementById(button.dataset.closeDialog).close());
for (const input of $$("#settings-form input, #settings-form select, #settings-form textarea")) input.addEventListener("input", () => {
  paintPreview(session.user, true);
  status("", false, $("#settings-status"));
});

const upload = $("#avatar-upload"), crop = $("#crop-canvas"), cropContext = crop.getContext("2d", {alpha: false});
function drawCrop() {
  if (!session.cropImage) return;
  const image = session.cropImage, zoom = Number($("#crop-zoom").value), base = Math.max(crop.width / image.width, crop.height / image.height), scale = base * zoom;
  const width = image.width * scale, height = image.height * scale;
  const minX = crop.width - width, minY = crop.height - height;
  session.cropOffset.x = Math.min(0, Math.max(minX, session.cropOffset.x));
  session.cropOffset.y = Math.min(0, Math.max(minY, session.cropOffset.y));
  cropContext.fillStyle = "#10111a";
  cropContext.fillRect(0, 0, crop.width, crop.height);
  cropContext.drawImage(image, (crop.width - width) / 2 + session.cropOffset.x, (crop.height - height) / 2 + session.cropOffset.y, width, height);
}
upload.addEventListener("change", () => {
  const file = upload.files?.[0];
  upload.value = "";
  if (!file) return;
  if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 12 * 1024 * 1024) {
    status("Выбери PNG, JPG или WebP размером до 12 МБ.", true, $("#settings-status"));
    return;
  }
  if (session.cropUrl) URL.revokeObjectURL(session.cropUrl);
  session.cropUrl = URL.createObjectURL(file);
  const image = new Image();
  image.onload = () => {
    if (image.naturalWidth > 4096 || image.naturalHeight > 4096) { status("Размер фото должен быть не больше 4096×4096.", true, $("#settings-status")); return; }
    session.cropImage = image;
    session.cropOffset = {x: 0, y: 0};
    $("#crop-zoom").value = "1";
    drawCrop();
    $("#crop-dialog").showModal();
  };
  image.onerror = () => status("Не удалось прочитать изображение.", true, $("#settings-status"));
  image.src = session.cropUrl;
});
$("#crop-zoom").addEventListener("input", drawCrop);
crop.addEventListener("pointerdown", event => { session.dragging = true; session.lastPointer = {x: event.clientX, y: event.clientY}; crop.setPointerCapture(event.pointerId); });
crop.addEventListener("pointermove", event => {
  if (!session.dragging) return;
  session.cropOffset.x += event.clientX - session.lastPointer.x;
  session.cropOffset.y += event.clientY - session.lastPointer.y;
  session.lastPointer = {x: event.clientX, y: event.clientY};
  drawCrop();
});
crop.addEventListener("pointerup", () => { session.dragging = false; });
crop.addEventListener("pointercancel", () => { session.dragging = false; });

$("#save-crop").addEventListener("click", async () => {
  if (!session.token || !session.cropImage) return;
  const button = $("#save-crop");
  button.disabled = true;
  status("Загружаем аватар…", false, $("#settings-status"));
  try {
    const blob = await new Promise((resolve, reject) => crop.toBlob(value => value ? resolve(value) : reject(new Error("Не удалось обработать изображение.")), "image/webp", .9));
    if (blob.size > 512_000) throw new Error("После обрезки файл всё ещё больше 500 КБ.");
    await request("/api/profile/avatar", blob, {method: "PUT", raw: true, headers: {"Content-Type": blob.type}});
    const result = await request("/api/me");
    session.user = result.user;
    $("#settings-form").elements.avatar.value = "custom";
    const previewUrl = URL.createObjectURL(blob);
    session.objectUrl && URL.revokeObjectURL(session.objectUrl);
    session.objectUrl = previewUrl;
    for (const image of [$("#account-avatar"), $("#profile-avatar-preview")]) image.src = previewUrl;
    $("#crop-dialog").close();
    status("Фото загружено. Сохрани настройки профиля.", false, $("#settings-status"));
  } catch (error) { status(error.message || "Не удалось загрузить аватар.", true, $("#settings-status")); }
  finally { button.disabled = false; }
});

$("#settings-form").addEventListener("reset", event => {
  event.preventDefault();
  fillSettings(session.user);
  paintPreview(session.user, false);
  status("", false, $("#settings-status"));
});
$("#settings-form").addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const controls = $$("input, select, textarea, button", form);
  try {
    // FormData omits disabled controls, so snapshot values before locking the form.
    const data = Object.fromEntries(new FormData(form));
    const publicOption = form.elements.namedItem("publicProfile");
    if (!publicOption || !("checked" in publicOption)) throw new Error("Не удалось прочитать настройку видимости профиля.");
    data.publicProfile = publicOption.checked;
    controls.forEach(control => control.disabled = true);
    status("Сохраняем профиль…", false, $("#settings-status"));
    const result = await request("/api/profile/settings", data);
    show(result.user);
    status("Профиль сохранён и синхронизирован.", false, $("#settings-status"));
  } catch (error) {
    status(error.message || "Не удалось сохранить профиль.", true, $("#settings-status"));
    if (error.status === 401) { clearSession(); show(null); setMode("login"); }
  } finally { controls.forEach(control => control.disabled = false); }
});

$("#logout").addEventListener("click", async () => {
  const button = $("#logout");
  button.disabled = true;
  try { await request("/api/auth/logout", {}); clearSession(); show(null); setMode("login"); status("Вы вышли из профиля."); }
  catch (error) { status(error.message, true); }
  finally { button.disabled = false; }
});

async function restoreSession() {
  if (!session.token) { show(null); status("Войди или создай профиль."); return; }
  try { show((await request("/api/me")).user); status(""); }
  catch (error) { clearSession(); show(null); status(error.message || "Сессия завершилась. Войди снова.", true); }
}

setMode(mode);
restoreSession();


async function loadPublicProfiles() {
  const container = document.getElementById("people");
  try {
    const response = await fetch(api + "/api/profiles/highlights");
    if (!response.ok) throw new Error();
    const {profiles} = await response.json();
    if (!profiles.length) container.textContent = "No public profiles yet.";
    for (const member of profiles) {
      const row = document.createElement("div");
      const avatar = document.createElement("img");
      avatar.alt = "";
      avatar.loading = "lazy";
      avatar.onerror = () => {
        avatar.onerror = null;
        avatar.src = "/assets/avatars/mil.png";
      };
      avatar.src = member.avatar === "custom"
        ? api + "/api/profiles/public-avatar/" + encodeURIComponent(member.name)
        : "/assets/avatars/" + encodeURIComponent(member.avatar || "mil") + ".png";
      const name = document.createElement("strong");
      name.textContent = member.displayName || member.name;
      row.append(avatar, name);
      container.append(row);
    }
  } catch {
    container.textContent = "Could not load profiles.";
  }
}
loadPublicProfiles();
