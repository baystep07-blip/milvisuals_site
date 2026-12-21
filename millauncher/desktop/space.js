const authServer='https://milvisuals-support.baystep07.workers.dev/api/'
let registering=false,authName=''
function mode(register){
 registering=register
 signIn.classList.toggle('active',!register);signUp.classList.toggle('active',register)
 secret.autocomplete=register?'new-password':'current-password'
 secret.minLength=register?12:1
 secret.placeholder=register?'Не менее 12 символов':'Введи пароль'
 message.textContent=register?'Ник от 3 до 16 символов · латиница, цифры, _':'Используй аккаунт с сайта MilVisuals'
 authHeading.textContent=register?'Создать аккаунт':'С возвращением'
 submitLogin.textContent=register?'Зарегистрироваться':'Войти'
}
function modal(show){
 welcome.hidden=!show
 document.querySelector('main').inert=show
 document.querySelector('aside').inert=show
 if(show)mode(false)
}
function accept(result){
 if(!result.name){modal(true);if(result.error)message.textContent=result.error;return}
 authName=result.name||''
 identity.textContent=authName?'MilVisuals · '+authName:'Аккаунт MilVisuals'
 changeAccount.textContent=authName?'Выйти из аккаунта':'Войти или зарегистрироваться'
 if(authName){nick.value=authName;refresh()}
 authBox.reset();modal(false);tab(false)
}
async function connect(){
 $('chrome').hidden=false
 mini.onclick=()=>api.minimize()
 quit.onclick=()=>api.close_app()
 modal(true)
 const saved=await api.account('restore');if(!authName)accept(saved)
}
signUp.onclick=()=>mode(true);signIn.onclick=()=>mode(false)
changeAccount.onclick=async()=>{
 if(api)await api.account('logout');else localStorage.removeItem('milvisuals_auth_token');authName='';nick.value='';refresh()
 modal(true)
}
authBox.onsubmit=async e=>{
 e.preventDefault()
 submitLogin.disabled=signIn.disabled=signUp.disabled=true
 message.textContent='Подключение…'
 try{
 const action=registering?'register':'login'
 const name=loginName.value.trim()
 let result
 if(api)result=await api.account(action,name,secret.value)
 else{
 const response=await fetch(authServer+'auth/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,password:secret.value})})
 const data=await response.json()
 if(response.ok&&data.user){localStorage.milvisuals_auth_token=data.token;result={name:data.user.name}}
 else result={error:data.error||'Не удалось войти'}
 }
 if(result.error)message.textContent=result.error
 else accept(result)
 }catch{message.textContent='Сервис временно недоступен'}
 finally{secret.value='';submitLogin.disabled=signIn.disabled=signUp.disabled=false}
}
modal(true)
const ctx=sky.getContext('2d')
const stars=Array.from({length:370},()=>[Math.random()-.5,Math.random()-.5,Math.random(),Math.random()])
let mx=0,my=0,x=0,y=0,prev=0
motion.checked=localStorage.skyMotion!=='0'
calm.checked=localStorage.skyCalm==='1'||matchMedia('(prefers-reduced-motion:reduce)').matches
depth.value=localStorage.skyDepth||58
function options(){
 localStorage.skyMotion=+motion.checked;localStorage.skyDepth=depth.value;localStorage.skyCalm=+calm.checked
 document.body.classList.toggle('calm',calm.checked)
}
options();motion.onchange=calm.onchange=depth.oninput=options
addEventListener('pointermove',e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5})
new ResizeObserver(()=>{sky.width=sky.clientWidth;sky.height=sky.clientHeight}).observe(sky)
function render(t){
 requestAnimationFrame(render)
 if(t-prev<14)return
 prev=t
 const w=sky.width,h=sky.height
 ctx.clearRect(0,0,w,h)
 if(!motion.checked||calm.checked||!welcome.hidden)return
 x+=(mx-x)*.035;y+=(my-y)*.035
 const strength=depth.value/100
 for(const [a,b,c,d] of stars){
 const z=1-((c+t*.000011*(.2+strength))%1)
 const scale=.4+z*1.25
 const px=w/2+(a*w-x*45*strength)/scale,py=h/2+(b*h-y*36*strength)/scale
 const r=(.3+d*.72)/scale
 ctx.fillStyle='rgba(255,255,255,'+(.58*Math.sin(z*Math.PI)*(.75+.25*Math.sin(t*.001+d*62)))+')'
 ctx.beginPath();ctx.arc(px,py,r,0,Math.PI*2);ctx.fill()
 }
}
requestAnimationFrame(render)
const phrases=['Твой взгляд.','Твой горизонт.','Твои краски.','Твоя атмосфера.','Твоя история.']
let phraseIndex=0
const line=$('phrase')
function fitLine(){
 const size=parseFloat(getComputedStyle(line.parentElement).fontSize)
 line.style.height=(size*1.24)+'px'
 line.style.fontSize=size+'px'
 if(line.scrollWidth>line.clientWidth&&line.clientWidth)line.style.fontSize=(size*line.clientWidth/line.scrollWidth*.98)+'px'
}
new ResizeObserver(fitLine).observe(line.parentElement)
document.fonts.ready.then(fitLine)
function setPhrase(i){
 phraseIndex=i
 line.textContent=phrases[i]
 fitLine()
 line.className='enter'
}
setInterval(()=>{
 if(document.hidden||!welcome.hidden||front.hidden)return
 if(calm.checked){if(phraseIndex)setPhrase(0);return}
 line.className='exit'
 setTimeout(()=>setPhrase((phraseIndex+1)%phrases.length),350)
},4300)
const glowToggle=$('aurora')
glowToggle.checked=localStorage.milAurora!=='off'
function tint(){
 document.body.classList.toggle('nebula',glowToggle.checked)
 localStorage.milAurora=glowToggle.checked?'on':'off'
}
glowToggle.onchange=tint
tint()
function still(){document.body.classList.toggle('still',!motion.checked||calm.checked)}
motion.addEventListener('change',still)
calm.addEventListener('change',still)
still()
for(const card of document.querySelectorAll('article')){
 card.addEventListener('pointermove',event=>{
  if(calm.checked||!motion.checked)return
  const box=card.getBoundingClientRect()
  const u=(event.clientX-box.left)/box.width,v=(event.clientY-box.top)/box.height
  card.style.transform='perspective(850px) rotateX('+((.5-v)*5)+'deg) rotateY('+((u-.5)*5)+'deg) translateY(-3px)'
 })
 card.addEventListener('pointerleave',()=>card.style.transform='')
}
// Wait for the native session and first complete frame before revealing the UI.
async function startDesktop(){
 const splash=$('boot')
 const sky=new Image()
 sky.src='space.png'
 const assets=Promise.allSettled([sky.decode(),document.fonts.ready,...Array.from(document.images,img=>img.decode())])
 async function openPlace(place){
  try{if(!await api.folder(place,version.value))throw Error()}catch{info.textContent='Не удалось открыть папку'}
 }
 const slow=setTimeout(()=>$('bootText').textContent='Проверяем вход в MilVisuals…',1800)
 try{
  api=window.pywebview.api
  $('places').hidden=false
  folder.onclick=()=>openPlace('root')
  $('worlds').onclick=()=>openPlace('saves')
  $('shots').onclick=()=>openPlace('screenshots')
  await Promise.all([api.profile().then(profile),assets])
  poll()
  await connect()
 }catch{
  modal(true)
  message.textContent='Не удалось восстановить профиль. Войдите снова.'
 }finally{
  clearTimeout(slow)
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   splash.classList.add('out')
   setTimeout(()=>splash.remove(),350)
  }))
 }
}
if(window.pywebview?.api?.profile)startDesktop()
else window.addEventListener('pywebviewready',startDesktop,{once:true})
if(!window.pywebview&&!['localhost','127.0.0.1'].includes(location.hostname)&&location.protocol.startsWith('http'))$('boot').remove()
setTimeout(()=>{
 if(!api && $('boot')){
  $('bootText').textContent='Нет связи с лаунчером'
  const retry=document.createElement('button')
  retry.textContent='Повторить'
  retry.onclick=()=>location.reload()
  $('bootText').append(retry)
 }
},15000)
