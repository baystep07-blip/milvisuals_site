(()=>{
const scene=document.querySelector('.scene'),main=document.querySelector('main')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function make(parent,cls,style=''){
 const el=document.createElement('span')
 el.setAttribute('aria-hidden','true')
 el.className=cls;el.style.cssText=style;parent.append(el);return el
}
const aura=make(document.body,'aura')
for(let i=0;i<33;i++)make(scene,'glint','left:'+Math.random()*97+'%;top:'+Math.random()*36+'%;width:'+(3+Math.random()*7)+'px;animation-delay:-'+Math.random()*7+'s')
for(let i=0;i<2;i++)make(scene,'comet','left:'+(41+i*24)+'%;top:'+(8+i*4)+'%;animation-delay:'+(1+i*6)+'s')
let prev=0,lastX=0,lastY=0,timer,frame
function sparkle(x,y,radius){
 const star=make(document.body,'trail')
 const angle=Math.random()*Math.PI*2
 star.style.left=x+'px';star.style.top=y+'px';star.style.width=(4+Math.random()*8)+'px'
 star.style.setProperty('--tx',Math.cos(angle)*radius+'px')
 star.style.setProperty('--ty',Math.sin(angle)*radius+10+'px')
 setTimeout(()=>star.remove(),810)
}
function hide(){aura.style.opacity=0;scene.style.translate=''}
function light(e){
 if(reduced.matches)return
 const x=e.clientX,y=e.clientY
 aura.style.transform='translate3d('+(x-190)+'px,'+(y-190)+'px,0)'
 aura.style.opacity=1;clearTimeout(timer);timer=setTimeout(hide,1300)
}
window.addEventListener('pointermove',e=>{
 if(reduced.matches||e.pointerType==='touch'||frame)return
 frame=requestAnimationFrame(()=>{
 frame=0;light(e)
 const x=e.clientX,y=e.clientY,now=performance.now()
 if(now-prev>45&&Math.hypot(x-lastX,y-lastY)>16){
 sparkle(x+3,y+5,17);prev=now;lastX=x;lastY=y
 }
 if(main.contains(e.target))scene.style.translate=(.5-x/innerWidth)*22+'px '+(.5-y/innerHeight)*14+'px'
 const card=e.target.closest('article')
 if(card){let r=card.getBoundingClientRect();card.style.setProperty('--px',x-r.left+'px');card.style.setProperty('--py',y-r.top+'px')}
 })
},{passive:true})
document.addEventListener('pointerleave',hide)
window.addEventListener('pointerdown',e=>{
 if(reduced.matches)return
 light(e)
 for(let i=0;i<7;i++)sparkle(e.clientX,e.clientY,24+Math.random()*36)
},{passive:true})
if(!reduced.matches&&'IntersectionObserver' in window){
 const io=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{
 if(!isIntersecting)return
 io.unobserve(target)
 if(!reduced.matches)target.animate([{opacity:0,transform:'translateY(22px)'},{opacity:1,transform:'none'}],{duration:700,easing:'cubic-bezier(.18,.74,.2,1)'})
 }),{threshold:.08})
 document.querySelectorAll('section h2,article,details,.wrap').forEach(el=>io.observe(el))
}
reduced.addEventListener('change',hide)
})()
