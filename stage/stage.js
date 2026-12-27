const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const player=$('audio'),panel=$('#input'),pro=$('#pro'),pages=['../ortho/','liquid.html','dots.html'],frames=[],field=makeField($('#art'))
let engine=3,kind='demo',feed,context,media,dest,analyser,bins,edges,objectURL,serial=0,revision=0,notice,tick=0,scene=0
const defaults=[[85,63,36,46,58,65],[99,35,8,65,75,86],[14,55,98,39,79,68]],presets=defaults.map(p=>p.slice()),q=new Float32Array(7),devices=$('#device')
const setInfo=s=>$('#info').textContent=s
function say(s){$('#notice').hidden=false;$('#notice').textContent=s;clearTimeout(notice);notice=setTimeout(()=>$('#notice').hidden=true,3100)}
function closePanels(){panel.hidden=pro.hidden=true}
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
function clean(){if(engine!==3)return;closePanels();document.body.classList.toggle('clean')}
$('#clean').onclick=$('#art').onclick=clean
$('#full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{say('请使用浏览器全屏或添加到主屏幕')}}
function clearBlack(){$('#curtain').hidden=true}
$('#curtain').onclick=clearBlack;$('#blackout').onclick=()=>{$('#curtain').hidden=false;$('#curtain').focus()}
window.addEventListener('keydown',e=>{if(e.key==='Escape'){clearBlack();closePanels();document.body.classList.remove('clean');return}
if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,select,audio'))return
let k=e.key.toLowerCase();if(k==='b')$('#curtain').hidden?$('#blackout').click():clearBlack();if(k==='h')clean();if(k==='f')$('#full').click()})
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
 el.src=pages[i];$('main').append(el);return el.ready
}
async function attach(){
 let p=port();if(!p||!feed)return
 try{await p.link(feed,kind==='mic')}catch{say('共享输入未连接，可从顶部输入菜单重试')}
}
async function switchTo(i){
 if(engine===i)return
 const rev=++revision;closePanels();document.body.classList.remove('clean')
 if(engine!==3){
 const old=frames[engine];if(!old?.contentWindow.stagePort||port().pause())unload(engine);else old.hidden=true
 }
 engine=i;document.body.classList.toggle('native',i!==3)
 all('nav button').forEach((b,j)=>b.classList.toggle('on',i===j))
 if(i===3)return
 try{await mount(i);if(rev!==revision)return
 frames[i].hidden=false;port().wake();await attach()
 }catch(e){console.warn(e);if(rev===revision){unload(i);switchTo(3);say('模式加载失败，请联网后重试')}}
}
all('nav button').forEach((b,i)=>b.onclick=()=>switchTo(i))
async function list(){
 try{let d=await navigator.mediaDevices.enumerateDevices(),old=devices.value;devices.length=1
 d.filter(e=>e.kind==='audioinput'&&e.deviceId&&e.deviceId!=='default').forEach((e,i)=>devices.add(new Option(e.label||'输入 '+(i+1),e.deviceId)));if([...devices.options].some(o=>o.value===old))devices.value=old}catch{}
}
$('#audioBtn').onclick=()=>{pro.hidden=true;panel.hidden=!panel.hidden;if(!panel.hidden)list()}
function show(k,label){kind=k;$('#source').textContent=label;setInfo(label);$('#audioBtn').textContent=k==='mic'?'麦克风':k==='file'?'音乐':'输入';$('#audioBtn').classList.toggle('on',!!feed);player.hidden=k!=='file'}
function stop(release=true){
 serial++;if(release)port()?.release();player.pause();if(objectURL){player.removeAttribute('src');player.load();URL.revokeObjectURL(objectURL);objectURL=null}
 if(kind==='mic')feed?.getTracks().forEach(t=>t.stop());feed=null;media?.disconnect();media=null;show('stop','输入已停止')
}
async function start(file){
 stop();const seq=serial
 try{
 if(!context){context=new AudioContext({latencyHint:'interactive'});dest=context.createMediaStreamDestination();analyser=context.createAnalyser();analyser.fftSize=2048;analyser.smoothingTimeConstant=.41;bins=new Uint8Array(analyser.frequencyBinCount);edges=[30,80,200,500,1500,3500,7000,14000].map(h=>Math.round(h*2048/context.sampleRate))
 let src=context.createMediaElementSource(player);src.connect(context.destination);src.connect(dest)}
 await context.resume();if(seq!==serial)return
 if(file){objectURL=URL.createObjectURL(file);player.src=objectURL;feed=dest.stream;show('file',file.name);await player.play()}
 else{
 const s=await navigator.mediaDevices.getUserMedia({audio:{...(devices.value?{deviceId:{exact:devices.value}}:{}),echoCancellation:false,noiseSuppression:false,autoGainControl:false}})
 if(seq!==serial){s.getTracks().forEach(t=>t.stop());return}
 feed=s;s.getAudioTracks()[0].onended=()=>{if(feed===s){stop();say('设备已断开')}};show('mic','麦克风 · 无回放');list()
 }
 if(seq!==serial)return;media=context.createMediaStreamSource(feed);media.connect(analyser);await attach()
 }catch(e){if(seq===serial){stop();setInfo('连接失败 · '+e.message);say('请检查输入权限、设备或文件格式')}}
}
$('#mic').onclick=()=>start();$('#fileBtn').onclick=()=>$('#file').click();$('#file').onchange=e=>{if(e.target.files[0])start(e.target.files[0]);e.target.value=''}
$('#stop').onclick=()=>stop();$('#native').onclick=()=>{stop();port()?.native();closePanels()}
$('#demo').onclick=()=>{stop();show('demo','无声预演');switchTo(3);closePanels()}
const bars=Array.from({length:7},()=>$('#meters').appendChild(document.createElement('i')))
const current=presets[scene].slice()
let previousTime=0
function animate(ms){
 requestAnimationFrame(animate)
 if(engine!==3){if(feed&&port()?.detached()){stop(false);say('已切换到独立输入')}return}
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
requestAnimationFrame(animate)
window.addEventListener('pagehide',()=>stop())
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>setInfo('离线缓存不可用'))
