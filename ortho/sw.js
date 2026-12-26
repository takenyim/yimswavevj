const BUILD="33aa2f0083c28088",FILES={"voice-a0ee2d05e6-0.bin":"7d991f7988e3a79cc771fb4de8dbb7e854ebbc224bfc3c3f7a9c93d8bbb4aa89","voice-a0ee2d05e6-1.bin":"99b65a85d5c6937793cf36aa163791005a26eea6474c8eca616a8362d1125b82","voice-a0ee2d05e6-2.bin":"86051e46cc9e201bbd0e00fbd07721eb62ddc1a1084c72571b975a2cb402f138","voice-a0ee2d05e6-3.bin":"2ada145d0744ba10f82321aee962e38fd1eb3f7533d57dce4853856dc011c901","voice-a0ee2d05e6-4.bin":"e6c78d2d21c3e4abd97d04fb3e72493c7a236a554af03380e0120085392eb192","voice-a0ee2d05e6-5.bin":"44f0a7562c5e8e7bcc611c6e0a295fc77ea6895f5246be040bc7d15bce5065db","voice-a0ee2d05e6-6.bin":"6c9a8fd896b76766364bba59d4d1405260cf69223ced494dea4d419c22dac295","voice-a0ee2d05e6-7.bin":"32d744597c08d656ae3241b4ce14f6354217e3e5f81ac995e574c395130da0a3","voice-a0ee2d05e6-8.bin":"88558cca8b73b494e2a2b7730ad555e56f41355d7bd57c42f9cd52a154ae2779","voice-a0ee2d05e6-9.bin":"b96cb5f3c8cc315731fb55493c90c1670045d7a861b2dedf0b20374310b58245","voice-a0ee2d05e6-10.bin":"74d9def0e6c935bb5fbd6984d2849c970084583de5446dedd12959305e7fe7b5","index.html":"895ecd57679286ba8780f2cfad61ae05fc8cdbbab969361d7c67d60f78ce490e","app.webmanifest":"14debd26b1ab101e22884b39af001ff9074d70d3553e1dcb6f231482f1ee8be9","ortho-192.png":"1345f24c0a3b9bb06b80aedb82ff326453f04340b0b7d70a38a77a862c181082","ortho-512.png":"2293556afcc8524a9a3087e5c2000a7e68cb8503de7a50f301ff17edc535718b","ortho-180.png":"fd47edd444d340bc601c293f5954d07db012c2fef024f9bf73b1c1930b8e080b"}
// FILES and BUILD are injected by build101.
const root=self.registration.scope, prefix='ortho-pwa:'+root+':', key=prefix+BUILD
const voice=Object.keys(FILES).filter(x=>x.endsWith('.bin'))
const core=Object.keys(FILES).filter(x=>!voice.includes(x))
const url=f=>new URL(f,root).href
async function valid(r,f){
 if(!r||!r.ok)return false
 const hash=await crypto.subtle.digest('SHA-256',await r.clone().arrayBuffer())
 return Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('')===FILES[f]
}
const tasks=new Map()
async function ensure(f){
 if(tasks.has(f))return tasks.get(f)
 const task=(async()=>{
 const c=await caches.open(key)
 let r=await c.match(url(f))
 if(await valid(r,f))return r
 r=await fetch(url(f),{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(60000)})
 if(!await valid(r,f))throw Error('invalid '+f)
 await c.put(url(f),r.clone())
 return r
 })()
 tasks.set(f,task)
 try{return await task}finally{tasks.delete(f)}
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 await Promise.all(core.map(ensure))
 for(const old of await caches.keys())if(old.startsWith(prefix)&&old!==key){
 const c=await caches.open(old)
 for(const f of voice){
 const r=await c.match(url(f))
 if(await valid(r,f))await (await caches.open(key)).put(url(f),r)
 }
 }
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await self.clients.claim()
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==key)await caches.delete(k)
})()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return
 const u=new URL(e.request.url)
 const path=u.origin+u.pathname
 if(!path.startsWith(root))return
 const f=path.slice(root.length)||'index.html'
 if(!Object.hasOwn(FILES,f))return
 e.respondWith((async()=>{
 try{return (await ensure(f)).clone()}catch{return new Response('ORTHO offline resource unavailable',{status:503})}
 })())
})
self.addEventListener('message',e=>{
 const port=e.ports[0]
 if(!port||!['check','prepare'].includes(e.data))return
 e.waitUntil((async()=>{
 try{
 if(e.data==='prepare'){
 await Promise.all(core.map(ensure))
 for(let n=0;n<voice.length;n+=3){
 await Promise.all(voice.slice(n,n+3).map(ensure))
 port.postMessage({progress:Math.min(voice.length,n+3),total:voice.length})
 }
 }
 const c=await caches.open(key)
 let main=true,count=0
 for(const f of core)if(!await valid(await c.match(url(f)),f))main=false
 for(const f of voice)if(await valid(await c.match(url(f)),f))count++
 port.postMessage({main,count,total:voice.length})
 }catch{port.postMessage({error:true})}
 })())
})
