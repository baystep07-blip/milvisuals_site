"use strict";
const $=selector=>document.querySelector(selector);
const apiValue=$('meta[name="milvisuals-api"]')?.content.trim();
const api=apiValue?new URL(apiValue,location.href).origin:null;
const tokenKey='milvisuals_auth_token';
let token=sessionStorage.getItem(tokenKey)||'',mode=new URLSearchParams(location.search).get('register')==='1'?'register':'login',profile=null;
const unavailable='Сервер профилей ещё не подключён. Лаунчер можно скачать без регистрации.';
function status(message='',error=false,node=$('#profile-status')){node.textContent=message;node.dataset.error=String(error)}
function display(user){
  profile=user;$('#account').hidden=!user;$('#guest').hidden=!!user||!api;
  $('#account-name').textContent=user?`@${user.name}`:'MilVisuals';
  $('#overview-name').textContent=user?.displayName||user?.name||'';
  if(user){const form=$('#settings-form');form.elements.displayName.value=user.displayName||'';form.elements.avatar.value=user.avatar||'mil';form.elements.theme.value=user.theme||'forest'}
  preview(false);
}
function preview(draft){
  $('#account-avatar').dataset.avatar=draft?$('#settings-form').elements.avatar.value:profile?.avatar||'mil';
  $('#profile-card').dataset.theme=draft?$('#settings-form').elements.theme.value:profile?.theme||'forest';
}
function panel(name){for(const tab of document.querySelectorAll('[data-account-panel]')){const selected=tab.dataset.accountPanel===name;tab.setAttribute('aria-pressed',String(selected));document.getElementById(tab.dataset.accountPanel).hidden=!selected}preview(name==='settings')}
function setMode(next){mode=next;for(const tab of document.querySelectorAll('[data-mode]'))tab.setAttribute('aria-pressed',String(tab.dataset.mode===mode));$('#profile-submit').textContent=mode==='register'?'Создать профиль':'Войти';$('#password').autocomplete=mode==='register'?'new-password':'current-password';$('#password').minLength=mode==='register'?12:1;$('#password').type='password';$('#show-password').textContent='Показать';$('#password-hint').hidden=mode!=='register';status()}
async function request(path,body){
  if(!api)throw new Error(unavailable);const headers={};if(token)headers.Authorization=`Bearer ${token}`;
  if(body!==undefined)headers['Content-Type']='application/json';
  const response=await fetch(`${api}${path}`,{method:body===undefined?'GET':'POST',headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});
  const data=await response.json().catch(()=>({}));if(!response.ok)throw Object.assign(new Error(data.error||`Ошибка ${response.status}`),{status:response.status});return data;
}
document.querySelectorAll('[data-mode]').forEach(tab=>tab.addEventListener('click',()=>setMode(tab.dataset.mode)));
document.querySelectorAll('[data-account-panel]').forEach(tab=>tab.addEventListener('click',()=>panel(tab.dataset.accountPanel)));
$('#show-password').addEventListener('click',()=>{const input=$('#password'),show=input.type==='password';input.type=show?'text':'password';$('#show-password').textContent=show?'Скрыть':'Показать'});
$('#profile-form').addEventListener('submit',async event=>{
  event.preventDefault();const button=$('#profile-submit'),form=event.currentTarget;button.disabled=true;status(mode==='register'?'Создаём профиль…':'Входим…');
  try{const result=await request(`/api/auth/${mode}`,{name:form.elements.username.value,password:form.elements.password.value});token=result.token;sessionStorage.setItem(tokenKey,token);display((await request('/api/me')).user);panel('overview');form.reset();status('');}
  catch(e){status(e.message||unavailable,true)}finally{button.disabled=false}
});
$('#settings-form').addEventListener('input',event=>{if(event.target.type==='radio')preview(true);status('',false,$('#settings-status'))});
$('#settings-form').addEventListener('reset',event=>{event.preventDefault();display(profile);status('',false,$('#settings-status'))});
$('#settings-form').addEventListener('submit',async event=>{
  event.preventDefault();const form=event.currentTarget,button=form.querySelector('[type=submit]');button.disabled=true;status('Сохраняем настройки…',false,$('#settings-status'));
  try{const data=Object.fromEntries(new FormData(form));display((await request('/api/profile/settings',data)).user);status('Настройки сохранены.',false,$('#settings-status'))}
  catch(e){status(e.message||unavailable,true,$('#settings-status'));if(e.status===401){token='';sessionStorage.removeItem(tokenKey);display(null)}}finally{button.disabled=false}
});
$('#logout').addEventListener('click',async()=>{try{await request('/api/auth/logout',{});token='';sessionStorage.removeItem(tokenKey);display(null);setMode('login');status('Вы вышли из профиля.')}catch(e){status(e.message||unavailable,true)}});
setMode(mode);
async function init(){if(!api){status(unavailable,true);display(null);return}try{const health=await request('/health');if(!health.ok)throw new Error(unavailable);if(token){try{display((await request('/api/me')).user);status('')}catch{token='';sessionStorage.removeItem(tokenKey);display(null);status('Войдите в профиль.')}}else{display(null);status('Войдите или создайте профиль.')}}catch(e){display(null);status(e.message||unavailable,true)}}
init();
