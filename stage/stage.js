const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const player=$('audio'),panel=$('#input'),pro=$('#pro'),pages=['ortho/','liquid.html','dots.html'],frames=[],field=makeField($('#art'))
let engine=3,kind='demo',feed,context,media,dest,analyser,bins,edges,objectURL,serial=0,revision=0,notice,tick=0,scene=0
const defaults=[[85,63,36,46,58,65],[99,35,8,65,75,86],[14,55,98,39,79,68]],presets=defaults.map(p=>p.slice()),q=new Float32Array(7),devices=$('#device')
const setInfo=s=>$('#info').textContent=s
function say(s){$('#notice').hidden=false;$('#notice').textContent=s;clearTimeout(notice);notice=setTimeout(()=>$('#notice').hidden=true,3100)}
function closePanels(){panel.hidden=pro.hidden=$('#library').hidden=true}
function save(){try{localStorage.setItem('resona-v1',JSON.stringify({scene,presets,sel:all('#pro select').map(x=>x.selectedIndex)}));say('已保存混合设置')}catch{say('浏览器未允许存储')}}
try{let o=JSON.parse(localStorage.getItem('resona-v1'));if(o&&defaults[o.scene]){scene=o.scene;o.presets.forEach((p,i)=>{if(p.length===6&&p.every(v=>Number.isFinite(v)&&v>=0&&v<=100))presets[i]=p});all('#pro select').forEach((x,i)=>x.selectedIndex=o.sel[i])}}catch{}
function controls(){
 all('#scenes button').forEach((b,i)=>{b.classList.toggle('on',i===scene);b.onclick=()=>{scene=i;controls()}})
 $('#fine').replaceChildren();$('#faders').replaceChildren()
 ;['光栅','流体','点阵','流速','余韵','冲击'].forEach((n,i)=>{
 let el=document.createElement('div');el.innerHTML='<label for="f'+i+'">'+n+'<output></output></label><input type="range" id="f'+i+'" min="0" max="100">'
 const r=el.lastChild;r.value=presets[scene][i];r.oninput=()=>{presets[scene][i]=+r.value;el.querySelector('output').textContent=r.value+'%';r.style.setProperty('--v',r.value+'%')};r.oninput();$(i<4?'#faders':'#fine').append(el)
 })
}
controls();$('#keep').onclick=save;$('#reset').onclick=()=>{presets[scene]=defaults[scene].slice();controls()}
$('#edit').onclick=()=>{panel.hidden=true;pro.hidden=!pro.hidden}
all('[data-close]').forEach(b=>b.onclick=closePanels)
function clean(){if(deskMode){zoomPreview();return}if(!panel.hidden){dismiss();return}closePanels();document.body.classList.toggle("clean")}
$('#art').onclick=clean
$('#full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{say('请使用浏览器全屏或添加到主屏幕')}}
function clearBlack(){$('#curtain').hidden=true}
$('#curtain').onclick=clearBlack;$('#blackout').onclick=()=>{$('#curtain').hidden=false;$('#curtain').focus()}
window.addEventListener('keydown',e=>{if(!panel.hidden){if(e.key==='Escape')dismiss();return}if(e.key==='Escape'){if(deskMode)zoomPreview(false);clearBlack();closePanels();document.body.classList.remove('clean');return}
if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,select,audio'))return
let k=e.key.toLowerCase();if(k==='b')$('#curtain').hidden?$('#blackout').click():clearBlack();if(k==='f')$('#full').click()})
const port=()=>frames[engine]?.contentWindow.stagePort
function unload(i){frames[i]?.remove();frames[i]=null}
async function mount(i){
 if(frames[i])return frames[i].ready
 const el=frames[i]=document.createElement('iframe');el.title=['ORTHO','LiquidWave','LATTICE'][i];el.allow='microphone; midi; display-capture; fullscreen; autoplay';el.allowFullscreen=true
 el.ready=new Promise((ok,fail)=>{
 el.onload=async()=>{try{
 let d=el.contentDocument;if(!d.querySelector('canvas'))throw Error('页面未就绪')
 const sc=d.createElement('script');sc.dataset.engine=i
 const code=await fetch('./connector.js');if(!code.ok)throw Error('连接模块未加载')
 sc.textContent=await code.text();d.body.append(sc)
 if(!el.contentWindow.stagePort)throw Error('未能连接')
 if(i!==engine)el.contentWindow.stagePort.pause();ok()
 }catch(e){fail(e)}}
 })
 el.style.visibility='hidden';el.src=pages[i];$('main').append(el);fitOutput();return el.ready
}
async function attach(){
 let p=port();if(!p||!feed)return
 try{await p.link(feed,kind==='mic')}catch{say('共享输入未连接，可从顶部输入菜单重试')}
}
async function switchTo(i){
 if(engine===i){if(started)renderStudio();return}
 const rev=++revision;if(started)closePanels();document.body.classList.remove('clean','original')
 $('#inspector').hidden=true;$('#direct').replaceChildren()
 if(engine!==3){
 const old=frames[engine];if(!old?.contentWindow.stagePort||port().pause())unload(engine);else {old.style.visibility='hidden';old.hidden=true}
 }
 engine=i;document.body.classList.toggle('native',i!==3)
 all('nav button').forEach((b,j)=>b.classList.toggle('on',i===j))
 if(i===3){renderStudio();return}
 try{await mount(i);if(rev!==revision)return
 frames[i].hidden=false;port().wake();port().tools(false);await attach()
 if(rev!==revision)return
 renderStudio()
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
 if(rev===revision)frames[i].style.visibility='visible'
 }catch(e){console.warn(e);if(rev===revision){unload(i);switchTo(3);say('模式加载失败，请联网后重试')}}
}
all('nav button').forEach((b,i)=>b.onclick=()=>switchTo(i))
const bars=Array.from({length:7},()=>$('#meters').appendChild(document.createElement('i')))
const current=presets[scene].slice()
let previousTime=0
function animate(ms){
 if(!started||!panel.hidden){animationRunning=false;return}
 requestAnimationFrame(animate)
 if(engine!==3){if(feed&&port()?.detached()){stop(false);say('已切换到独立输入')}if(ms-tick>85){tick=ms;if(port()&&selection!==port().current())renderStudio()}return}
 if(feed)analyser.getByteFrequencyData(bins)
 for(let i=0;i<7;i++){
 let val=0
 if(feed){let s=0;for(let k=edges[i];k<edges[i+1];k++)s+=bins[k]**2
 val=Math.min(1,Math.sqrt(s/(edges[i+1]-edges[i]))/215)}
 else if(kind==='demo'){let t=ms*.001;val=.28+.14*Math.sin(t*1.4+i)+.48*Math.exp(-((t+i*.037)%(i===0?.64:1.28))*7)}
 q[i]=val;if(ms-tick>60)bars[i].style.height=2+val*22+'px'
 }
 if(ms-tick>60)tick=ms
 const amount=1-Math.exp(-Math.min(80,ms-previousTime)/145);previousTime=ms
 for(let i=0;i<current.length;i++){const d=presets[scene][i]-current[i];current[i]+=Math.abs(d)<.03?d:d*amount}
 field(ms,current,q,$('#tint').selectedIndex,$('#driver').selectedIndex,$('#quality').selectedIndex)
}
let animationRunning=false
function startPainting(){if(!animationRunning){animationRunning=true;requestAnimationFrame(animate)}}
window.addEventListener('pagehide',()=>stop())
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>setInfo('离线缓存不可用'))

window.previewMode=()=>kind==="demo"
