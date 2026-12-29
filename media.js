"use strict";
const configured=document.querySelector('meta[name="milvisuals-support-api"]')?.content.trim();
const api=configured?new URL(configured,location.href).origin:null;
const authForm=document.querySelector('#media-auth');
const applicationForm=document.querySelector('#media-application');
const authError=document.querySelector('#media-auth-error');
const status=document.querySelector('#media-status');
let token=sessionStorage.getItem('milvisuals_auth_token')||'';
let authMode='login';

async function call(path,options={}){
  if(!api)throw new Error('Сервис заявок пока не подключён. Напишите команде через поддержку.');
  const headers=new Headers(options.headers||{});
  if(token)headers.set('Authorization',`Bearer ${token}`);
  if(options.body)headers.set('Content-Type','application/json');
  const response=await fetch(api+path,{...options,headers});
  if(!response.ok){let message=`Ошибка ${response.status}`;try{message=(await response.json()).error||message}catch{}throw new Error(message)}
  return response.json();
}
function showAuth(message=''){
  authForm.hidden=false;applicationForm.hidden=true;authError.textContent=message;
  document.querySelector('#media-auth-submit').textContent=authMode==='login'?'Войти':'Создать профиль';
  document.querySelector('#media-auth-toggle').textContent=authMode==='login'?'Создать профиль':'Уже есть профиль? Войти';
}
function showApplication(){authForm.hidden=true;applicationForm.hidden=false}

document.querySelector('#media-auth-toggle').addEventListener('click',()=>{authMode=authMode==='login'?'register':'login';authError.textContent='';document.querySelector('#media-auth-submit').textContent=authMode==='login'?'Войти':'Создать профиль';document.querySelector('#media-auth-toggle').textContent=authMode==='login'?'Создать профиль':'Уже есть профиль? Войти'});
authForm.addEventListener('submit',async event=>{
  event.preventDefault();const button=document.querySelector('#media-auth-submit');button.disabled=true;authError.textContent='';
  try{const data=Object.fromEntries(new FormData(authForm));const result=await (await import('/email-login.mjs')).emailLogin(data,body=>call(`/api/auth/${authMode}`,{method:'POST',body:JSON.stringify(body)}));token=result.token;sessionStorage.setItem('milvisuals_auth_token',token);showApplication()}
  catch(error){authError.textContent=error.message}
  finally{button.disabled=false}
});
applicationForm.addEventListener('submit',async event=>{
  event.preventDefault();const button=document.querySelector('#media-submit');button.disabled=true;status.classList.remove('media-error');status.textContent='';
  try{
    const data=Object.fromEntries(new FormData(applicationForm));
    const username=data.username.trim().replace(/^@/,'');
    if(!/^[A-Za-z0-9._]{2,24}$/.test(username))throw new Error('Проверьте TikTok-ник: используйте буквы, цифры, точку или подчёркивание.');
    let profile;
    try{profile=new URL(data.profileUrl)}catch{throw new Error('Введите корректную ссылку на профиль TikTok.')}
    if(!['tiktok.com','www.tiktok.com','m.tiktok.com'].includes(profile.hostname.toLowerCase())||!profile.pathname.toLowerCase().startsWith('/@'))throw new Error('Ссылка должна вести на профиль в tiktok.com/@username.');
    const urlName=decodeURIComponent(profile.pathname.slice(2).split('/')[0]);
    if(urlName.toLowerCase()!==username.toLowerCase())throw new Error('Никнейм и ссылка должны вести на один профиль.');
    if(!data.acceptRequirements)throw new Error('Подтвердите согласие с условиями программы.');
    const description=[
      'Заявка на статус Media',
      `Имя пользователя TikTok: @${username}`,
      `Ссылка на профиль: ${profile.href}`,
      `Подготовлено видео: ${data.videos}`,
      'Условия подтверждены: 3–4 видео о MilVisuals, хештег #milvisuals и milvisuals.xyz в описании каждого видео.'
    ].join('\n');
    const result=await call('/api/tickets',{method:'POST',body:JSON.stringify({priority:'low',category:'other',title:`Заявка Media · @${username}`,description,minecraftVersion:'—',clientVersion:'Media application'})});
    applicationForm.reset();status.textContent=`Заявка отправлена: ${result.number}. Ответ появится в разделе «Мои обращения».`;
  }catch(error){status.classList.add('media-error');status.textContent=error.message;if(/авторизац|войти|сессия|token/i.test(error.message)){token='';sessionStorage.removeItem('milvisuals_auth_token');showAuth('Сессия завершилась. Войдите ещё раз, чтобы отправить заявку.')}}
  finally{button.disabled=false}
});

(async()=>{
  if(!api){showAuth('Сервис заявок пока не подключён.');return}
  if(!token){showAuth();return}
  try{await call('/api/me');showApplication()}
  catch{token='';sessionStorage.removeItem('milvisuals_auth_token');showAuth()}
})();
