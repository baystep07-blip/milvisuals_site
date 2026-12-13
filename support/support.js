"use strict";
const configured=document.querySelector('meta[name="milvisuals-support-api"]')?.content.trim();
const api=configured?new URL(configured,location.href).origin:null;
const $=selector=>document.querySelector(selector);
const panels=[...document.querySelectorAll('[data-panel]')];
const nav=[...document.querySelectorAll('[data-view]')];
const statusNames={open:'Открыто',ai_processing:'ИИ обрабатывает обращение',waiting_admin:'Ожидает администратора',in_progress:'В процессе решения',resolved:'Решено',closed:'Закрыто'};
const priorityNames={critical:'Критическая',normal:'Нормальная',low:'Низкая'};
let token=sessionStorage.getItem('milvisuals_auth_token')||'',user=null,authMode='login',currentTicket=null,knowledge=[],editingArticleId=null,refreshTimer=null;
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n}
function alertText(message){const box=$('#support-alert');box.textContent=message;box.hidden=!message}
function show(view){if(view!=='detail'&&refreshTimer){clearTimeout(refreshTimer);refreshTimer=null}panels.forEach(p=>p.hidden=p.dataset.panel!==view);nav.forEach(n=>n.classList.toggle('active',n.dataset.view===view||view==='detail'&&n.dataset.view==='mine'));if(view==='mine')loadMine();if(view==='knowledge')loadKnowledge();if(view==='admin')loadAdmin();}
async function call(path,options={}){
  if(!api)throw new Error('Сервис обращений ещё не подключён.');
  const headers=new Headers(options.headers||{});if(token)headers.set('Authorization',`Bearer ${token}`);
  if(options.body&&typeof options.body==='string')headers.set('Content-Type','application/json');
  const response=await fetch(api+path,{...options,headers});
  if(!response.ok){let message=`Ошибка ${response.status}`;try{message=(await response.json()).error||message}catch{}throw new Error(message)}
  return options.raw?response:response.json();
}
function authState(){const available=!!api;$('#auth-panel').hidden=!available||!!user;$('#ticket-form').hidden=!available||!user;$('.admin-only').hidden=!user?.admin;$('#auth-submit').textContent=authMode==='login'?'Войти':'Создать профиль';$('#auth-mode').textContent=authMode==='login'?'Создать профиль':'Уже есть профиль? Войти';}
async function init(){
  if(!api){$('#service-status').textContent='Сервис ещё не подключён';alertText('Система обращений готовится к запуску. Пока можно воспользоваться FAQ и Telegram.');return}
  try{const health=await call('/health');$('#service-status').textContent='Сервис обращений доступен';if(!health.attachments){const files=$('#support-files');files.disabled=true;$('#file-summary').textContent='Вложения пока недоступны. Опишите проблему текстом.'}if(!health.ai){document.querySelector('[data-panel=ai] .quiet-panel').textContent='Mil AI пока не подключён. Обращения передаются администратору.'}}catch{$('#service-status').textContent='Сервис обращений недоступен'}
  if(token){try{user=(await call('/api/me')).user}catch{token='';sessionStorage.removeItem('milvisuals_auth_token')}}authState();
}
nav.forEach(n=>n.addEventListener('click',()=>{alertText('');show(n.dataset.view)}));
$('#auth-mode').addEventListener('click',()=>{authMode=authMode==='login'?'register':'login';$('#auth-error').textContent='';authState()});
$('#auth-form').addEventListener('submit',async event=>{
  event.preventDefault();const form=event.currentTarget,d=Object.fromEntries(new FormData(form));$('#auth-error').textContent='';
  try{const result=await call(`/api/auth/${authMode}`,{method:'POST',body:JSON.stringify(d)});token=result.token;user=result.user;sessionStorage.setItem('milvisuals_auth_token',token);form.reset();authState();alertText(`Вы вошли как ${user.name}.`)}catch(e){$('#auth-error').textContent=e.message}
});
const fileInput=$('#support-files'),fileSummary=$('#file-summary');
function selectedFiles(){const files=[...fileInput.files],total=files.reduce((n,file)=>n+file.size,0);fileSummary.dataset.selected=String(files.length>0);fileSummary.textContent=files.length?`${files.length} файл(ов) · ${(total/1_000_000).toFixed(1)} МБ · ${files.map(f=>f.name).join(', ')}`:'Файлы не выбраны';return files}
fileInput.addEventListener('change',selectedFiles);
$('#ticket-form').addEventListener('submit',async event=>{
  event.preventDefault();const form=event.currentTarget,button=form.querySelector('[type=submit]');button.disabled=true;$('#form-error').textContent='';
  try{const files=selectedFiles();if(files.length>5)throw new Error('Выберите не более пяти файлов.');if(files.some(file=>file.size>10_000_000))throw new Error('Каждый файл должен быть не больше 10 МБ.');if(files.reduce((n,file)=>n+file.size,0)>20_000_000)throw new Error('Общий размер файлов — не больше 20 МБ.');const d=Object.fromEntries(new FormData(form));delete d.files;const result=await call('/api/tickets',{method:'POST',body:JSON.stringify(d)});let failed=0;
    for(const file of files){try{let type=file.type;if(file.name.endsWith('.log')||file.name.endsWith('.txt'))type='text/plain';if(file.size>10_000_000)throw new Error('Размер файла превышает 10 МБ');await call(`/api/tickets/${result.id}/attachments`,{method:'POST',headers:{'Content-Type':type,'X-Filename':file.name},body:file})}catch{failed++}}
    form.reset();selectedFiles();alertText(`Обращение ${result.number} создано.${failed?` Не удалось загрузить файлов: ${failed}.`:''}`);await openTicket(result.id);
  }catch(e){$('#form-error').textContent=e.message}finally{button.disabled=false}
});
async function loadMine(){const box=$('#ticket-list');box.replaceChildren(el('p','empty-state','Загрузка…'));if(!user){box.replaceChildren(el('p','empty-state','Войдите в профиль, чтобы видеть обращения.'));return}try{const data=await call('/api/tickets');renderTickets(box,data.tickets)}catch(e){box.replaceChildren(el('p','empty-state',e.message))}}
function renderTickets(box,tickets){box.replaceChildren();if(!tickets.length){box.append(el('p','empty-state','Обращений пока нет.'));return}for(const t of tickets){const row=el('button','ticket-row');row.type='button';row.append(el('strong','',`MV-${String(t.id).padStart(6,'0')} · ${t.title}`),el('small','',`${priorityNames[t.priority]||t.priority} · ${t.owner_name||new Date(t.updated_at*1000).toLocaleString()}`),el('span','status-pill',statusNames[t.status]||t.status));row.addEventListener('click',()=>openTicket(t.id));box.append(row)}}
async function openTicket(id){currentTicket=id;show('detail');const box=$('#ticket-detail');box.replaceChildren(el('p','empty-state','Загрузка…'));try{const data=await call(`/api/tickets/${id}`);renderTicket(box,data)}catch(e){box.replaceChildren(el('p','empty-state',e.message))}}
function renderTicket(box,{ticket:t,messages,attachments}){
  box.replaceChildren(el('h2','',`MV-${String(t.id).padStart(6,'0')} · ${t.title}`));const meta=el('div','ticket-meta');for(const text of [priorityNames[t.priority]||t.priority,statusNames[t.status]||t.status,`Minecraft ${t.minecraft_version}`,`MilVisuals ${t.client_version}`])meta.append(el('span','',text));box.append(meta);
  const list=el('div','message-list');for(const m of messages){const item=el('article','message');item.dataset.role=m.role;const header=el('header');header.append(el('span','',m.role==='ai'?'Mil AI':m.role==='admin'?'Администратор':'Пользователь'),el('time','',new Date(m.created_at*1000).toLocaleString()));item.append(header,el('p','',m.body));list.append(item)}if(t.status==='ai_processing')list.append(el('p','ai-typing','Mil AI проверяет базу знаний…'));box.append(list);
  if(refreshTimer){clearTimeout(refreshTimer);refreshTimer=null}if(t.status==='ai_processing')refreshTimer=setTimeout(()=>{if(currentTicket===t.id&&!document.querySelector('[data-panel=detail]').hidden)openTicket(t.id)},3500);
  if(attachments.length){const files=el('div','attachment-list');for(const a of attachments){const b=el('button','',`↓ ${a.filename}`);b.type='button';b.addEventListener('click',async()=>{try{const r=await call(`/api/tickets/${t.id}/attachments/${a.id}`,{raw:true});const blob=await r.blob(),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=a.filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}catch(e){alertText(e.message)}});files.append(b)}box.append(files)}
  if(user?.admin){const controls=el('div','admin-controls'),select=el('select');for(const [value,label] of Object.entries(statusNames)){const o=el('option','',label);o.value=value;select.append(o)}select.value=t.status;select.addEventListener('change',()=>patchTicket(t.id,{status:select.value}));const check=el('label','check-row'),input=document.createElement('input');input.type='checkbox';input.checked=!!t.ai_enabled;input.addEventListener('change',()=>patchTicket(t.id,{aiEnabled:input.checked}));check.append(input,document.createTextNode('Автоответы ИИ'));controls.append(select,check);box.append(controls)}
  if(t.status!=='closed'){const form=el('form','reply-form'),field=el('textarea');field.required=true;field.maxLength=4000;field.placeholder='Написать сообщение…';const submit=el('button','support-button','Отправить');submit.type='submit';form.append(field,submit);form.addEventListener('submit',async event=>{event.preventDefault();submit.disabled=true;try{await call(`/api/tickets/${t.id}/messages`,{method:'POST',body:JSON.stringify({body:field.value})});await openTicket(t.id)}catch(e){alertText(e.message)}finally{submit.disabled=false}});box.append(form)}
}
async function patchTicket(id,data){try{await call(`/api/admin/tickets/${id}`,{method:'PATCH',body:JSON.stringify(data)});await openTicket(id)}catch(e){alertText(e.message)}}
$('#back-to-list').addEventListener('click',()=>show(user?.admin?'admin':'mine'));
async function loadKnowledge(){const box=$('#knowledge-list');if(!user){box.replaceChildren(el('p','empty-state','Войдите в профиль, чтобы читать базу знаний.'));return}try{knowledge=(await call('/api/knowledge')).articles;renderKnowledge()}catch(e){box.replaceChildren(el('p','empty-state',e.message))}}
function renderKnowledge(){const box=$('#knowledge-list'),query=$('#knowledge-search').value.toLocaleLowerCase();box.replaceChildren();for(const a of knowledge.filter(x=>(x.title+' '+x.body).toLocaleLowerCase().includes(query))){const row=el('article','knowledge-row');row.append(el('strong','',a.title),el('p','',a.body));box.append(row)}if(!box.childElementCount)box.append(el('p','empty-state','Статей не найдено.'))}
$('#knowledge-search').addEventListener('input',renderKnowledge);
async function loadAdmin(){if(!user?.admin)return;try{const q=new URLSearchParams();if($('#filter-status').value)q.set('status',$('#filter-status').value);if($('#filter-priority').value)q.set('priority',$('#filter-priority').value);const [tickets,stats,articles]=await Promise.all([call(`/api/admin/tickets?${q}`),call('/api/admin/stats'),call('/api/admin/knowledge')]);renderTickets($('#admin-tickets'),tickets.tickets);$('#admin-stats').replaceChildren(...stats.stats.map(s=>el('span','',`${statusNames[s.status]||s.status}: ${s.count}`)));const box=$('#admin-knowledge');box.replaceChildren(...articles.articles.map(a=>{const row=el('article','knowledge-row'),edit=el('button','support-button subtle','Редактировать');edit.type='button';edit.addEventListener('click',()=>{const form=$('#knowledge-form');editingArticleId=a.id;form.elements.title.value=a.title;form.elements.body.value=a.body;form.elements.public.checked=!!a.public;form.querySelector('button[type=submit]').textContent='Обновить статью';form.scrollIntoView({behavior:'smooth',block:'center'})});row.append(el('strong','',a.title),el('p','',a.body),edit);return row}))}catch(e){alertText(e.message)}}
$('#filter-status').addEventListener('change',loadAdmin);$('#filter-priority').addEventListener('change',loadAdmin);
$('#knowledge-form').addEventListener('submit',async event=>{event.preventDefault();const form=event.currentTarget,d=Object.fromEntries(new FormData(form));d.public=form.elements.public.checked;try{await call(editingArticleId?`/api/admin/knowledge/${editingArticleId}`:'/api/admin/knowledge',{method:editingArticleId?'PUT':'POST',body:JSON.stringify(d)});editingArticleId=null;form.reset();form.querySelector('button[type=submit]').textContent='Сохранить статью';await loadAdmin()}catch(e){alertText(e.message)}});
init();
