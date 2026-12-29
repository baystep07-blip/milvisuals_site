export async function emailLogin(data,send){
 let result=await send(data)
 if(result.needEmail){
   data.email=await promptMail(false)
   result=await send(data)
 }
 if(!result.challenge)return result
 const deadline=Date.now()+600000
 let error=''
 for(let i=0;i<5&&Date.now()<deadline;i++){
   const code=await promptMail(true,error)
   try{return await send({...data,challenge:result.challenge,code})}
   catch(e){if(!/код неверный/i.test(e.message))throw e;error='Проверь код из последнего письма.'}
 }
 throw Error('Запроси новый код.')
}
export function promptMail(verify,error){
 return new Promise((resolve,reject)=>{
 const box=document.createElement('dialog')
 box.id='mailCheck'
 box.innerHTML=`<style>
 #mailCheck{margin:auto;padding:26px;width:min(400px,92vw);box-sizing:border-box;border-radius:24px;background:linear-gradient(140deg,#1a3149,#0d1624);color:white;border:1px solid #adc9eb44;font:15px system-ui;animation:mailIn .24s ease-out}
 @keyframes mailIn{from{opacity:0;transform:translateY(8px)}}
 #mailCheck::backdrop{background:#050d1bba;backdrop-filter:blur(12px)}
 #mailCheck form{display:grid;gap:15px}
 #mailCheck strong{font-size:22px}
 #mailCheck span{color:#c2d3e8;line-height:1.5}
 #mailCheck input,#mailCheck button{box-sizing:border-box;width:100%;background:#0b1b2d;color:white;padding:13px;border:1px solid #93bcdf50;border-radius:12px;font:16px system-ui}
 #mailCheck input[inputmode=numeric]{font-size:25px;letter-spacing:7px;text-align:center}
 #mailCheck button{cursor:pointer}
 #mailCheck button[type=submit]{color:#0d192f;background:#cbe6ff;font-weight:650}
 </style><form><strong></strong><span></span><input required><button type="submit"></button><button type="button">Отмена</button></form>`
 const input=box.querySelector('input')
 box.querySelector('strong').textContent=verify?'Проверь почту':'Привяжи почту'
 box.querySelector('span').textContent=error||(verify?'Введи шесть цифр из письма MilVisuals. Код действует 10 минут.':'На этот адрес будут приходить коды подтверждения при входе.')
 box.querySelector('button').textContent=verify?'Подтвердить':'Получить код'
 input.type=verify?'text':'email';input.autocomplete=verify?'one-time-code':'email'
 input.placeholder=verify?'000000':'name@example.com';input.setAttribute('aria-label',verify?'Код из письма':'Электронная почта')
 if(verify){input.inputMode='numeric';input.maxLength=6;input.pattern='[0-9]{6}'}
 box.querySelector('form').onsubmit=e=>{e.preventDefault();resolve(input.value.trim());box.close()}
 box.querySelector('button[type=button]').onclick=()=>box.close()
 box.onclose=()=>{box.remove();reject(Error('Подтверждение отменено.'))}
 document.body.append(box);box.showModal();input.focus()
 })
}

