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
const faceIds = ['mil-emblem', 'mil-monogram', 'mil-forest', 'mil-aurora', 'mil-circuit'];
const groups=faceIds.map((id,index)=>({id,label:['Тень','Иней','Спираль','Луна','Лёд'][index],category:'all'}));
const cascade=location.hash.startsWith('#cascade=');
const params=new URLSearchParams(location.search);
const link=/^#(?:launch|approve|cascade)=(\d{4,5})-([a-f0-9]{48})(?:-(\d{4}))?$/.exec(location.hash);
if(link)history.replaceState(null,'',location.pathname);
let sending=false, finished=false;
const start=Number(params.get('ts'))*1000
const opened=new Date(start>0&&start<=Date.now()+30000?start:Date.now())
const expires=new Date(opened.getTime()+300000)
function requestApproval(user){
 if(!link||finished||sending)return;
 document.getElementById('approve')?.remove();
 const panel=document.createElement('dialog');
 panel.id='approve';
 panel.setAttribute('aria-labelledby','promptTitle');
 panel.innerHTML=`<style>
 #approve{margin:auto;width:min(410px,92vw);box-sizing:border-box;padding:28px;border-radius:24px;border:1px solid #b9dcff42;color:#eef7ff;background:linear-gradient(145deg,#1b334a,#0b1421 70%);box-shadow:0 20px 90px #0009;font:15px/1.5 system-ui;animation:appear .24s ease-out}
 #approve::backdrop{background:#05111dcc;backdrop-filter:blur(10px)}
 @keyframes appear{from{opacity:0;transform:translateY(9px)}}
 #approve h2{font:650 24px system-ui;margin:9px 0}
 #approve p{color:#b5c8db;margin:10px 0 18px}
 #approve b{color:#b1dbff;letter-spacing:2px;font-size:12px}
 #approve div{display:flex;gap:10px;justify-content:space-between;margin:10px 0}
 #approve button{font:600 14px system-ui;padding:13px 5px;border:0;border-radius:14px;background:#203244;color:white;flex:1;cursor:pointer;transition:filter .18s}
 #approve button:hover{filter:brightness(1.18)}
 #approve button:last-child{background:#b7ddff;color:#07131e}
 </style><b>MILLAUNCHER</b><h2 id="promptTitle">Подтвердить вход?</h2><p>Лаунчер получит ник и аватарку для офлайн-профиля. Пароль и доступ к аккаунту останутся в браузере.</p><div>Профиль<strong></strong></div><div>Устройство<strong>Этот ПК · Windows</strong></div><div>Время запроса<strong></strong></div><div>Код в лаунчере<strong></strong></div><div>IP браузера<strong>…</strong></div><div>Действует до<strong></strong></div><p class="caution">Если ты не открывал лаунчер или код отличается, отклони запрос.</p><div><button>Отклонить</button><button>Подтвердить</button></div>`;
 const fields=panel.querySelectorAll('strong');
 fields[0].textContent=user.name;
 fields[2].textContent=opened.toLocaleString('ru-RU');
 fields[3].textContent=link[3]||'Старая версия';
 fields[5].textContent=expires.toLocaleString('ru-RU')
 request('/api/launcher/context').then(data=>fields[4].textContent=data.ip||'—').catch(()=>fields[4].textContent='—')
 const checkExpiry=()=>{
   if(Date.now()<expires.getTime())return
   const confirm=panel.querySelector('button:last-child')
   confirm.disabled=true
   confirm.textContent='Срок истёк'
   panel.querySelector('.caution').textContent='Открой вход ещё раз в лаунчере.'
 }
 checkExpiry()
 const expiryTimer=setInterval(checkExpiry,1000)
 panel.onclose=()=>clearInterval(expiryTimer)
 const decide=allow=>{
   if(allow&&Date.now()>=expires.getTime()){checkExpiry();return}
   clearInterval(expiryTimer)
   if(!panel.open)return;
   panel.close();panel.remove();
   if(session.user!==user)return;
   if(!allow)finished=true;
   sendToLauncher(user,allow);
 };
 panel.oncancel=e=>{e.preventDefault();decide(false)};
 panel.querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>decide(i===1));
 document.body.append(panel);panel.showModal();
}

async function sendToLauncher(user,allow){
 if(!link||sending||Number(link[1])<1024||Number(link[1])>65535)return;
 sending=true;
 const banner=document.getElementById('bridge');
 banner.hidden=false;
 if(!allow){
   banner.textContent='Вход отклонён. Профиль не передан.';
   if(link[3])fetch('http://127.0.0.1:'+link[1]+'/'+link[2],{method:'POST',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',body:'DECLINE',signal:AbortSignal.timeout(5000)}).catch(()=>{});
   return;
 }

 let ticket=''
 if(cascade){
   banner.textContent='Отправляем код на почту…'
   try{
     let r=await request('/api/launcher/start',{})
     if(r.needEmail){
       const {promptMail}=await import('/email-login.mjs?v=2')
       const email=await promptMail(false)
       r=await request('/api/launcher/start',{email})
     }
     if(!/^[0-9a-f]{64}$/.test(r.challenge))throw Error('Попробуй снова.')
     ticket=r.challenge
   }catch(e){
     sending=false;banner.textContent=e.message+' '
     const retry=document.createElement('button');retry.textContent='Повторить';retry.onclick=()=>requestApproval(user);banner.append(retry)
     return
   }
 }
 banner.textContent='Передаём запрос…';
 try{
 const idx=faceIds.indexOf(user.avatar);
 const res=await fetch('http://127.0.0.1:'+link[1]+'/'+link[2],{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:AbortSignal.timeout(10000),body:ticket||user.name+'|'+(idx<0?4:idx)});
 if(!res.ok)throw Error();
 banner.textContent=cascade?'Теперь введи код из письма в лаунчере. Эту вкладку можно закрыть.':'Профиль передан. Эту вкладку можно закрыть.';
 setTimeout(()=>window.close(),500);
 }catch{
   sending=false;
   if(session.user!==user)return;
   banner.textContent='Нет связи с лаунчером. Скопируй запрос в окно входа. ';
   const copy=document.createElement('button'),retry=document.createElement('button');
   const code=ticket||'MV-'+user.name+'-'+(faceIds.includes(user.avatar)?faceIds.indexOf(user.avatar)+1:5);
   copy.textContent=ticket?'Скопировать запрос':'Скопировать '+code;
   copy.onclick=async()=>{try{await navigator.clipboard.writeText(code);copy.textContent='Скопировано'}catch{window.prompt('Скопируй код профиля',code)}};
   retry.textContent='Повторить';
   retry.onclick=()=>requestApproval(user);
   for(const button of [copy,retry]){
     button.type='button';
     button.style.cssText='padding:8px 12px;margin:4px;border-radius:10px;background:#dfedff;color:#12243a;cursor:pointer';
     banner.append(button);
   }
 }
}
const statusLine = $("#profile-status");

function status(message = "", error = false, target = statusLine) {
  target.textContent = message;
  target.dataset.error = String(error);
}

function avatarPath(id) {return '/connect/face'+(faceIds.includes(id)?faceIds.indexOf(id):4)+'.jpg'}
function showAvatar(node,id){node.dataset.avatar=id;node.src=avatarPath(id)}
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
  form.elements.avatar.value = faceIds.includes(user.avatar)?user.avatar:faceIds[4];
  form.elements.theme.value = user.theme || "forest";
  form.elements.profileColor.value = user.profileColor || "#c8c8c8";
  form.elements.frame.value = user.frame || "none";
  form.elements.banner.value = user.banner || "none";
  form.elements.bio.value = user.bio || "";
  form.elements.publicProfile.checked = Boolean(user.publicProfile);
}

function show(user) {
  session.user = user;
 document.body.classList.toggle('signed',!!user);
  if(user)requestApproval(user);else{document.getElementById('approve')?.remove();document.getElementById('bridge').hidden=true;}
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
      cache: "no-store",signal:AbortSignal.timeout(15000),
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

let mode = params.get("register") === "1" ? "register" : "login";
function setMode(next) {
  mode = next;
 document.body.dataset.mode=mode;
 $('#heading').textContent=mode==='register'?'Новый профиль':'Войти в аккаунт';
 $('#pick').hidden=mode!=='register';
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
    const register=mode==='register',selected=choice;
    const result = await (await import('/email-login.mjs')).emailLogin({name:form.elements.username.value.trim(),password:form.elements.password.value},body=>request(`/api/auth/${mode}`,body));
    session.user = acceptSession(result);
    let user=(await request("/api/me")).user;
    let notice="Профиль подключён.";
    if(register && user.avatar!==selected){
      fillSettings(user);
      const data=Object.fromEntries(new FormData($('#settings-form')));
      data.avatar=selected;data.publicProfile=!!user.publicProfile;
      try{user=(await request('/api/profile/settings',data)).user||user;if(user.avatar!==selected)throw Error()}catch{notice="Профиль создан. Выбери аватар ещё раз в настройках."}
    }
    show(user);panel("overview");form.reset();status(notice);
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
    if(!faceIds.includes(data.avatar))throw Error("Выбери один из пяти аватаров.");const result = await request("/api/profile/settings", data);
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
  if (!session.token) { show(null); status(""); return; }
  try { show((await request("/api/me")).user); status(""); }
  catch (error) { if(error.status===401)clearSession(); show(null); status(error.message || "Сессия завершилась. Войди снова.", true); }
}

let choice=faceIds[0];
groups.forEach(({id,label},i)=>{
 const b=document.createElement('button');b.type='button';b.title=label;b.setAttribute('aria-pressed',String(i===0));
 const img=new Image();img.src=avatarPath(id);img.alt=label;b.append(img);$('#faces').append(b);
 b.onclick=()=>{choice=id;for(const el of $('#faces button'))el.setAttribute('aria-pressed',String(b===el))}
});
setMode(mode);restoreSession();



