const pick=document.querySelector('#locale'),foxButton=document.querySelector('#fox')
foxButton.onclick=()=>{let heart=document.createElement('i');heart.textContent='♥';heart.setAttribute('aria-hidden','true');foxButton.append(heart);setTimeout(()=>heart.remove(),1250)}
document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>document.getElementById(b.dataset.open).showModal())
document.querySelectorAll('dialog').forEach(d=>d.onclick=e=>{if(e.target===d)d.close()})
const messages=[]
function add(selector,...english){
 document.querySelectorAll(selector).forEach((el,i)=>{
 let node=[...el.childNodes].find(n=>n.nodeType===3 && n.textContent.trim())
 if(node)messages.push([node,node.textContent,english[i]])
 })
}
add('nav a','Features','Questions','Contacts')
add('.intro p','Choose your sky, change the weather and add movement effects in Minecraft.')
add('.actions span','Download')
add('.actions b','Currently unavailable')
add('.go','Features ↓')
add('.down','↓　Scroll down')
add('section h2','Features','Questions')
add('article h3','Sky and weather','Friends')
add('article p','Choose a sky color and adjust the fog. Try six lighting presets on the island above.','Add friends by username and recognize their skins in the player list.')
add('summary','When can I download the launcher?','How do I change the sky on this page?','Which game is MilVisuals for?')
add('details p','The launcher is in development. We’ll announce its release on Telegram.','Select a thumbnail below the island. This only changes the appearance of this page.','We’re building MilVisuals for Minecraft Java Edition on desktop.')
add('.links h4:first-child','Help')
add('label','Language')
add('[data-open]','Support','Terms')
add('.base a','Back to top ↑')
add('dialog h3','Support','Terms of use')
add('#help p','Can’t download the launcher? Downloads are currently closed. We’ll announce the release on the MilVisuals channel.','If the sky does not change, refresh the page and select another thumbnail below the island.')
add('#terms h4','Server rules','Bans','Premium and refunds','User rights')
add('#terms p','Users are responsible for following server rules and checking which MilVisuals features are allowed.','Server administrators decide on bans. To the extent permitted by law, the MilVisuals team is not responsible for these decisions.','Premium purchases are non-refundable unless a refund is required by law or provided for by the payment terms.','MilVisuals is provided as is. All mandatory statutory user rights are preserved.')
const skies=[...group.querySelectorAll('button')],names=skies.map(b=>b.title)
pick.onchange=()=>{
 const en=pick.value==='en'
 document.documentElement.lang=pick.value
 document.title=en?'MilVisuals — Minecraft visuals':'MilVisuals — визуалы для Minecraft'
 messages.forEach(([node,ru,eng])=>node.textContent=en?eng:ru)
 skies.forEach((b,i)=>{b.title=en?['Mist','Sunset','Twilight','Polar night','Dawn','Moonlight'][i]:names[i];b.setAttribute('aria-label',b.title)})
 group.setAttribute('aria-label',en?'Choose a sky':'Выбери небо')
 group.querySelector('[aria-pressed=true]').click()
 foxButton.setAttribute('aria-label',en?'Pet the fox':'Погладить лису')
 document.querySelectorAll('dialog button').forEach(b=>b.setAttribute('aria-label',en?'Close':'Закрыть'))
 try{localStorage.setItem('milLang',pick.value)}catch{}
}
try{if(localStorage.getItem('milLang')==='en'){pick.value='en';pick.onchange()}}catch{}

