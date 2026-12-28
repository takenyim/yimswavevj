const key='resona-stage-01751-music-01'
const files=['./','light.css','desk.css','desk.js','shell.css','output.js','editor.js','v14.css','v14.js','sound.js','ortho/','ui.css','studio.css','studio.js','field.js','stage.js','connector.js','liquid.html','dots.html']
for(const [i,n] of [5,10,5].entries())for(let j=0;j<n;j++)files.push('thumbs/'+i+'-'+j+'.jpg')
files.push('index.html','ortho/app.webmanifest','ortho/ortho-180.png','ortho/ortho-192.png','ortho/ortho-512.png')
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(files.map(f=>new Request(new URL(f,self.registration.scope),{cache:'reload'}))))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(let k of await caches.keys())if(k.startsWith('resona-stage-')&&k!==key)await caches.delete(k);await clients.claim()})()))
self.addEventListener('fetch',e=>{let u=new URL(e.request.url);if(e.request.method!=='GET'||!u.href.startsWith(self.registration.scope))return
e.respondWith(caches.open(key).then(async c=>await c.match(e.request,{ignoreSearch:true})||fetch(e.request)))})
