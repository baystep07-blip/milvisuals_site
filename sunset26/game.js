const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s));
const paths={grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',plane:'M21 3 3 10q-2 1 0 2l5 1.5L18 7l-7.8 8 6.9 5q1 .7 1.5-.9L22 4q.2-1.5-1-1Z',user:'M4 21v-1a8 6 0 0 1 16 0v1M12 3a4 4 0 1 1 0 8 4 4 0 1 1 0-8',menu:'M3 6h18M3 12h18M3 18h18',mouse:'M5 9a7 7 0 0 1 14 0v6a7 7 0 0 1-14 0zM12 7v4',sun:'M2 17h20M5 21h14M6 14a6 6 0 0 1 12 0M12 2v3M3 6l2 2M21 6l-2 2M1 12h2M21 12h2',box:'M12 2 2 7v10l10 5 10-5V7zM2 7l10 5 10-5M12 12v10',crown:'M2 6l5 5 5-8 5 8 5-5-3 11H5zM6 21h12',video:'M2 6h13v12H2zM15 10l7-4v12l-7-4',arrow:'M4 12h16m-7-7 7 7-7 7',star:'m12 2 3.1 6.4 7 1-5 4.8 1.2 7-6.3-3.3-6.3 3.3 1.2-7-5-4.8 7-1Z',gear:'M3 6h5m5 0h8M3 18h8m5 0h5M8 6a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M11 18a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0',search:'M10 3a7 7 0 1 0 0 14 7 7 0 1 0 0-14M15 15l6 6',close:'M5 5l14 14M19 5 5 19',expand:'M3 9V3h6M15 3h6v6M3 15v6h6M15 21h6v-6',reset:'M3 4v6h6M4 9a9 9 0 1 1 0 7',screen:'M2 4h20v13H2zM12 17v4m-4 0h8',eye:'M1 12Q12-4 23 12 12 28 1 12ZM9 12a3 3 0 1 1 6 0 3 3 0 1 1-6 0',sword:'M3 3l4 1 12 13-2 2L4 7zM14 20l6-6m-2 4 4 4M3 21l8-8m4-4 6-6M4 14l6 6',key:'M2 5h20v14H2zM6 10h.1m4 0h.1m4 0h.1m4 0h.1M8 15h8',down:'M5 9l7 7 7-7',pin:'M12 22S4 14 4 10a8 8 0 0 1 16 0c0 4-8 12-8 12ZM9 10a3 3 0 1 1 6 0 3 3 0 1 1-6 0',folder:'M2 5h8l2 3h10v12H2z',play:'M6 3v18l15-9Z',plus:'M2 12h20M12 2v20',heart:'M12 21 3 12C-2 5 7 0 12 6c5-6 14-1 9 6Z',shirt:'M8 3a4 4 0 0 0 8 0l7 4-3 5-3-1v10H7V11l-3 1-3-5Z'};
const svg=n=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[n]+'"/></svg>',ic=n=>'<i>'+svg(n)+'</i>';
$$('[data-i]').forEach(el=>el.innerHTML=svg(el.dataset.i));
$('#sparks').innerHTML=Array.from({length:42},(_,j)=>'<b style="width:'+(1+j%3)+'px;aspect-ratio:1;left:'+j*73%100+'%;bottom:'+j*37%53+'%;animation-delay:-'+j*.83+'s"></b>').join('');
function scrollNav(){ $('header').classList.toggle('scroll',scrollY>45);let current=['home','gui','plans','news','support'].filter(id=>$('#'+id).getBoundingClientRect().top<innerHeight*.39).pop();if(scrollY+innerHeight>=document.documentElement.scrollHeight-5)current='support';$$('nav a').forEach(a=>a.classList.toggle('on',a.hash==='#'+current))}
addEventListener('scroll',scrollNav,{passive:true});scrollNav();
$('#menu').onclick=()=>$('#menu').setAttribute('aria-expanded',$('nav').classList.toggle('open'));$('header').addEventListener('click',e=>{if(e.target.closest('a')){$('nav').classList.remove('open');$('#menu').setAttribute('aria-expanded','false')}});

const grid=$('#content'),client=$('#client'),query=$('#search'),key='milvisuals.sunset.1';
let tab=4,db={},binding=null;
try{db=JSON.parse(localStorage.getItem(key))||{}}catch{}
const save=()=>{try{localStorage.setItem(key,JSON.stringify(db))}catch{}};
const tabs=[[0,'Все','grid'],[4,'HUD','screen'],[3,'Визуалы','eye'],[2,'Утилиты','gear'],[5,'Серверы','key'],[13,'Косметика','shirt'],[1,'Бой','sword'],[12,'Конфиги','folder'],[14,'Друзья','heart'],[18,'Метки','pin'],[11,'Избранное','star'],[10,'Настройки','gear'],[19,'Поиск','search']];
const icon=n=>'<i>'+svg(n)+'</i>',button=(attr,t)=>'<button '+attr+'>'+t+'</button>';
const group=c=>c>=15?3:c;
const order=['Target HUD','Watermark','Cooldowns','Potions','Keybinds','Inventory HUD','BPC','Music HUD'];
const desc=['Сведения о выбранной цели','Логотип, FPS и задержка','Время восстановления предметов','Действующие эффекты зелий','Активные функции и назначенные клавиши','Содержимое инвентаря','Скорость передвижения','Текущий трек из Windows'];
const hint={'Стиль':'Внешний вид панели','Голова отдельно':'Отдельный блок аватара','Матовый фон':'Плотная подложка','Размер HUD':'Размер элемента','Размер':'Размер элемента','Положение':'Расположение панели','Обложка':'Изображение трека'};
const english=['All','HUD','Visuals','Utilities','Servers','Cosmetics','Combat','Configs','Friends','Markers','Favorites','Settings','Search'];
const tr=(a,b)=>db.en?b:a;
function navigation(){
 $('#side').innerHTML=tabs.map(([k,t,i],j)=>{
 const count=catalog.filter(c=>k===0||group(c[1])===k).length;
 return (j===0?'<small>'+tr('Категории','Categories')+'</small>':j===6?'<small>'+tr('Функции','Functions')+'</small>':j===11?'<hr>':'')+button('data-tab="'+k+'"',icon(i)+tr(t,english[j])+(k===4?'<span class="move" title="Порядок HUD">✥</span>':'')+(count?'<b>'+count+'</b>':''))
 }).join('')+'<a href="/profile.html" class="player"><img src="sunset26/assets/mark.svg" alt=""><div>Orion<br><span>'+tr('Локальный мир','Local world')+'</span></div></a>';
 $('#locale').textContent=tr('RU','EN');
}
const main=$('#content');
let prev,sortHUD=false;
function render(){
 const scroll=prev===tab?Array.from(grid.children,c=>c.scrollTop):[];prev=tab;
 navigation();$$('[data-tab]').forEach(b=>b.classList.toggle('sel',+b.dataset.tab===tab));
 grid.replaceChildren();grid.className='';
 if(tab===14||tab===18){
 const list=db['list'+tab]||[];
 grid.innerHTML='<div class="tile list"><form><input maxlength="36" required placeholder="'+(tab===14?'Ник друга':'Название и координаты')+'"><button>Добавить</button></form></div>';
 grid.querySelector('form').onsubmit=e=>{e.preventDefault();const text=e.target.elements[0].value.trim();if(text){db['list'+tab]=[...list,text];save();render()}};
 list.forEach((v,i)=>{const b=document.createElement('button');b.textContent=v+' ×';b.onclick=()=>{list.splice(i,1);save();render()};grid.firstChild.append(b)});return
 }
 if(tab===4&&sortHUD){
 grid.innerHTML='<div class="tile list">Порядок HUD <button data-end>Готово</button></div>';
 const seq=db.order||order.slice();seq.forEach((v,i)=>{const b=document.createElement('button');b.textContent='↑ '+v;b.onclick=()=>{if(i){[seq[i],seq[i-1]]=[seq[i-1],seq[i]];db.order=seq;save();render()}};grid.firstChild.append(b)});return
 }
 if(tab===13){for(let i=0;i<26;i++)grid.insertAdjacentHTML('beforeend',button('class="look '+(db.look===i?'sel':'')+'" data-look="'+i+'"','<img loading="lazy" alt="Образ '+(i+1)+'" src="sunset26/assets/look'+i+'.png">'));return}
 if(tab===12){for(let i=1;i<=3;i++)grid.insertAdjacentHTML('beforeend','<div class="tile">Конфиг '+i+'<div class="row">'+button('data-store="'+i+'"','Сохранить')+button('data-load="'+i+'" '+(db['slot'+i]?'':'disabled'),'Загрузить')+'</div></div>');return}
 if(tab===10){grid.innerHTML='<div class="tile">Настройки демо<label class="row">Компактные карточки<input type="checkbox" id="dense" '+(db.dense?'checked':'')+'></label></div>';return}

 grid.className='columns';
 const cols=Array.from({length:3},()=>grid.appendChild(document.createElement('section')));
 let pos=0;
 catalog.map(([n,c,o],i)=>[n,group(c),o,i]).filter(([n,c,o,i])=>(tab===11?db['fav'+i]??['Watermark','Inventory HUD'].includes(n):!tab||tab===c)&&n.toLowerCase().includes(query.value.trim().toLowerCase())).sort((a,b)=>tab===4?(db.order||order).indexOf(a[0])-(db.order||order).indexOf(b[0]):0).forEach(([name,cat,opts,i])=>{
 const card=document.createElement('div'),num=order.indexOf(name),on=db['on'+i]??(cat===4),fav=db['fav'+i]??[1,5].includes(num);
 card.className='tile module';card.dataset.id=i;
 const folded=!!db.dense!==!!db['fold'+i];
 card.innerHTML='<div class="cap"><div class="row">'+icon(tabs.find(t=>t[0]===cat)[2])+'<strong>'+name+'</strong>'+button('data-fold aria-expanded="'+!folded+'" title="Настройки"',icon('down'))+button('data-bind title="Назначить клавишу"',binding===i?'…':(db['key'+i]||icon('key')))+button('data-fav aria-pressed="'+fav+'" title="Избранное" class="'+(fav?'sel':'')+'"',icon('star'))+button('role="switch" aria-label="'+name+'" aria-checked="'+on+'"','')+'</div><p>'+ (desc[num]||opts.map(o=>o[0]).slice(0,3).join(' · ')||'Переключение модуля')+'</p></div>';
 if(!folded)opts.forEach(([title,list,def],k)=>{
 if(cat===4&&title==='Размытие')return;
 if(cat===4&&title==='Прозрачность'){title='Матовый фон';list=['Да','Нет'];def=0}
 const id=i+'_'+k+(title==='Матовый фон'?'matte':''),label=document.createElement('label'),idx=db[id]??def;
 label.innerHTML='<span></span><small></small>';label.firstChild.textContent=title;label.lastChild.textContent=title==='Стиль'?(['Внешний вид панели','Внешний вид панели','Стиль откатов предметов','Стиль списка зелий','Стиль списка биндов','Мини-инвентарь на экране'][num]||hint[title]):hint[title]||'';
 const check=list.join()==='Да,Нет',range=list.length>4&&list.every(x=>/^-?\d/.test(x));
 const input=document.createElement(check||range?'input':'select');
 if(check){input.type='checkbox';input.checked=idx===0;label.className='check'}
 else if(range){input.type='range';input.min=0;input.max=list.length-1;input.value=idx;label.append(document.createElement('output'))}
 else{list.forEach((v,j)=>input.add(new Option(v,j)));input.selectedIndex=idx}
 function update(){const v=check?+!input.checked:+input.value;if(range){label.querySelector('output').textContent=list[v];input.style.setProperty('--pct',v*100/input.max+'%')}return v}
 update();input.oninput=()=>{db[id]=update();save()};label.append(input);card.append(label)
 });
 card.style.order=pos;cols[pos++%3].append(card)
 });
 if(!pos)grid.textContent=tab===11?'Добавляй модули в избранное с помощью звёздочки.':'Модули не найдены';
 cols.forEach((el,i)=>el.scrollTop=scroll[i]||0)
}

function changeTab(t){sortHUD=false;tab=t;binding=null;query.value='';grid.scrollTop=0;prev=null;render()}
client.onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset,id=Number(b.closest('.tile')?.dataset.id);
 if(b.id==='locale'){db.en=!db.en;save();render();return}
 if('end'in d){sortHUD=false;render();return}
 if(e.target.closest('.move')){changeTab(4);sortHUD=true;render();return}
 if(d.tab==='19'){changeTab(0);query.focus();return}
 if('tab'in d)return changeTab(+d.tab);
 if('fold'in d||'fav'in d||b.getAttribute('role')==='switch'){let k=('fold'in d?'fold':'fav'in d?'fav':'on')+id;db[k]=k.startsWith('on')?b.getAttribute('aria-checked')!=='true':k.startsWith('fav')?!b.classList.contains('sel'):!db[k]}
 else if('bind'in d)binding=id;
 else if('look'in d)db.look=+d.look===db.look?null:+d.look;
 else if('store'in d){db['slot'+d.store]=Object.fromEntries(Object.entries(db).filter(([k])=>!k.startsWith('slot')));b.textContent='Сохранено';save();return}
 else if('load'in d){db={...Object.fromEntries(Object.entries(db).filter(([k])=>k.startsWith('slot'))),...db['slot'+d.load]};save();return changeTab(0)}
 else return;
 save();render()
};
grid.onchange=e=>{if(e.target.id==='dense'){db.dense=e.target.checked;save()}};
for(const type of ['contextmenu','mousedown'])grid.addEventListener(type,e=>{
 const c=e.target.closest('[data-id]');if(!c||e.target.closest('select')||type==='mousedown'&&e.button!==1)return;
 e.preventDefault();c.querySelector(type==='contextmenu'?'[data-fold]':'[data-bind]').click()
});
query.oninput=()=>{tab=0;grid.scrollTop=0;prev=null;render()};
document.addEventListener('keydown',e=>{
 if(binding!==null){e.preventDefault();if(e.key!=='Escape')db['key'+binding]=e.code.replace(/^Key/,'').slice(0,6);binding=null;save();render()}
 else if(e.key==='Escape')client.classList.remove('wide');
 else if(e.key==='/'&&e.target!==query){e.preventDefault();$('#reopen button').click();query.focus()}
});
$('#expand').onclick=()=>client.classList.toggle('wide');
$('#close').onclick=()=>{binding=null;client.classList.remove('wide');client.hidden=true;$('#reopen').hidden=false};
$('#reopen button').onclick=()=>{client.hidden=false;$('#reopen').hidden=true};
$$('a[href="#gui"]').forEach(a=>a.onclick=()=>$('#reopen button').click());
$('#reset').onclick=()=>{if(confirm('Сбросить настройки демо? Сохранённые конфиги останутся.')){db=Object.fromEntries(Object.entries(db).filter(([k])=>k.startsWith('slot')));save();changeTab(4)}};
$('#checkGlow').onclick=()=>{$('#reopen button').click();query.value='Target Glow';query.oninput();location.hash='gui'};
$$('[data-doc]').forEach(b=>b.onclick=()=>location.href='/'+b.dataset.doc+'.html');
render();

