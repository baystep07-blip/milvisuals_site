const $=id=>document.getElementById(id)
let api,busy=false,handledLogin=false
function closeMenu(){menu.hidden=true;pick.setAttribute('aria-expanded','false')}
function tab(s){closeMenu();front.hidden=s;settings.hidden=!s;homeBtn.classList.toggle('active',!s);settingsBtn.classList.toggle('active',s)}
homeBtn.onclick=()=>tab(false)
settingsBtn.onclick=who.onclick=()=>{tab(true);nick.focus()}
function refresh(){
 const n=nick.value.trim()
 username.textContent=n||'Указать'
 greeting.textContent=n?'С возвращением, '+n:'Добро пожаловать!'
 chosen.textContent='Minecraft '+version.value
 for(const b of menu.children)b.classList.toggle('selected',b.dataset.v===version.value)
}
function profile(d){
 nick.value=d.name||'';version.value=d.version||'26.2';ram.value=d.ram||4
 if(d.last)last.textContent=(d.world||'Minecraft '+d.played)+' · '+new Date(d.last).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'})
 refresh()
}
async function save(){
 const n=nick.value.trim()
 if(!/^[a-z0-9_]{3,16}$/i.test(n)){tab(true);info.textContent='Введи от 3 до 16 латинских букв, цифр или _';nick.focus();return false}
 if(api){if(!await api.configure(n,version.value,+ram.value))return false}
 else localStorage.spaceProfile=JSON.stringify({name:n,version:version.value,ram:ram.value})
 refresh();tab(false);return true
}
done.onclick=save
for(const option of version.options){
 const b=document.createElement('button');b.textContent=option.textContent;b.dataset.v=option.value
 b.onclick=()=>{version.value=option.value;refresh();closeMenu()};menu.append(b)
}
pick.onclick=()=>{menu.hidden=!menu.hidden;pick.setAttribute('aria-expanded',String(!menu.hidden))}
document.addEventListener('click',e=>{if(!e.target.closest('.picker'))closeMenu()})
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()})
profile(JSON.parse(localStorage.spaceProfile||'{}'))
play.onclick=async()=>{
 if(busy)return
 if(!api){statusText.textContent='Запуск доступен в приложении MilLauncher';return}
 if(await save()){busy=true;handledLogin=false;await api.launch()}
}
async function poll(){
 const s=await api.status()
 if(s.login&&welcome.hidden&&!handledLogin){handledLogin=true;authName='';accept({error:s.error||'Сессия истекла. Войдите снова.'})}
 else if(busy&&!s.busy)profile(await api.profile())
 busy=s.busy
 for(const el of [play,pick,done,nick,ram,changeAccount])el.disabled=busy
 statusText.textContent=s.status+(s.pct==null?'':' · '+s.pct+'%')
 bar.hidden=s.pct==null;bar.value=s.pct||0
 setTimeout(poll,350)
}
window.addEventListener('pywebviewready',async()=>{
 api=window.pywebview.api
 folder.hidden=false;folder.onclick=()=>api.folder()
 profile(await api.profile());poll();connect()
})
fetch('https://piston-meta.mojang.com/mc/game/version_manifest_v2.json').then(r=>r.json()).then(d=>{news.textContent='Последний релиз Minecraft Java · '+d.latest.release}).catch(()=>{})
