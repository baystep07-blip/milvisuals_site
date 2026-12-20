const cache='mil-1'
self.oninstall=e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(['./','icon.png','mark.svg','manifest.webmanifest',...['1.21.11','1.21.4','26.3'].flatMap(v=>['Mil-'+v+'.zip','Mil-'+v+'.mrpack']),...['Android','iOS'].flatMap(p=>[p+'-L.json',p+'-R.json'])])))
self.onfetch=e=>{if(e.request.method==='GET')e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))}
