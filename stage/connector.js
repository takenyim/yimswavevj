// Loaded only in same-origin embedded pages. All originals remain standalone.
;(()=>{
const id=+document.currentScript.dataset.engine
const raf=window.requestAnimationFrame.bind(window)
let nextFrame=0;window.stageCap=0
let active=true,held=null,linked=null,ready=false
window.requestAnimationFrame=function(fn){
 if(fn.name!==(id===0?'loop':'frame'))return raf(fn)
 return raf(function step(ms){
 if(!active){held=fn;return}
 const cap=window.stageCap
 if(cap&&ms<nextFrame-1)return raf(step)
 nextFrame=cap?Math.max(ms-1000/cap,nextFrame)+1000/cap:0
 if(nextFrame<ms+1&&cap)nextFrame=ms+1000/cap
 fn(ms)
 })
}
function release(){
 if(id===0){song.pause();if(stream||ac)disconnect()}
 if(id===1){if(audio.ctx||audio.active){disconnectSource();audio.active=false;setMicStatus(false)}overlay.classList.add('hidden');document.documentElement.classList.remove('pick')}
 if(id===2){audio.pause();stopMic()}
 linked=null;ready=false
}
const dotLooks=[['原图','none'],['银盐','contrast(1.65) brightness(1.3)'],['冰蓝','sepia(1) hue-rotate(153deg) saturate(3.5) brightness(.95)'],['暖金','sepia(1) saturate(3.4) brightness(.94)'],['柔焦','blur(1.6px) brightness(1.55)'],['负片','invert(1)']]
let dotStrength=100,look=0,selectedFX=0
function dotLook(i){look=i;document.getElementById('view').style.filter=dotLooks[i][1].replace(/([\w-]+)\(([.\d]+)(deg|px)?\)/g,(_,k,n,u)=>{const base=['brightness','contrast','saturate'].includes(k)?1:0;return k+'('+(base+(n-base)*dotStrength/100)+(u||'')+')'})}
if(id===2){try{dotLook(+localStorage.getItem('resona01:dotLook')||0)}catch{dotLook(0)}}
window.stagePort={
 showState(){return show},changeAuto(v){lensAuto(v)},playTitle(){launchTitle()},resetTitle(){resetTitle()},
 lens(){return config},lensLimits:id===1?lensLimits:null,
 lensSet(k,v,commit){changeLens(k,v,commit)},lensReset(){if(currentPost!=='FACET')return resetLens();for(const k in lensLimits)if(k.startsWith('D_'))config[k]=DEFAULTS[k];saveSettings()},
 prismSelected(){return optical()},facet(){return currentPost==='FACET'},preview(node){lensPreview=node},photo(){return bgSourceCanvas},
 tempo(bpm){
 if(id===1){lensBpm=bpm;lensBeatAt=performance.now();return}
 if(id!==0||!tempoOn)return
 tempoTarget=Math.max(.55,Math.min(1.75,bpm/120));tempoAt=performance.now()
 },
 tempoState(toggle){if(id===0&&braid.state.on)return braid.tempoState(toggle);if(id===0&&traverse.state.on)return traverse.tempoState(toggle);if(id===0&&billow.state.on)return billow.tempoState(toggle);
 if(typeof toggle==='boolean'){tempoOn=toggle;tempoAt=-Infinity;try{localStorage.setItem('resona:flowBeat',toggle?'1':'0')}catch{}}
 return {on:tempoOn,scale:tempoScale}
 },
 palette(){return {mode:chroma.mode,hex:Array.from({length:7},(_,i)=>'#'+Array.from(bandColors.slice(i*3,i*3+3),n=>n.toString(16).padStart(2,'0')).join('')),custom:customInk.slice()}},
 setInk(i,color){saveBandInk(i,color)},
 pitchState(){
 if(id!==1)return null
 const singing=vocalSinging()
 return {enabled:!!config.VOCAL_ON, singing,note:singing?noteNameOf(vocal.note):'—',hz:singing?Math.round(vocal.f0):0,confidence:Math.round(vocal.evidence*100),env:vocal.env,y:singing?vocalY():null}
 },
 bandLevels(){
 if(id===0)return window.liveBandEnergy
 if(id===2)return levels
 return audio.bands.map(b=>b.level)
 },
 bandInfo(){
 return Array.from({length:7},(_,i)=>{
 if(id===1){const cfg=bandCfg[i];return [cfg.lo,cfg.hi,cfg.color,cfg.on]}
 const edges=id===0?audioCore.edges:core.edges
 const color=id===0&&chroma.mode&&chroma.sat&&chroma.react&&boundInk?'rgb('+Array.from(bandColors.slice(3*i,3*i+3),n=>Math.round(255+(n-255)*chroma.sat/100)).join(',')+')':''
 return [edges[i],edges[i+1],color,id===2?sound[i].on&&(solo===-1||solo===i):true]
 })
 },
 redraw(){if(id===0)forced=true},
 strength(row,j,value){
 if(id===0){
 const c=row===1?filmConfig:effects[j+3],key=row===1?'intensity':'strength'
 if(value!=null){c[key]=value;if(row===1){finishChange();const r=document.querySelector('#film input');if(r)r.value=value}else{const r=document.querySelector('#switch'+(j+3)).closest('.row').nextElementSibling.querySelector('input[type=range]');if(r){r.value=value;r.dispatchEvent(new Event('input',{bubbles:true}))}}}
 return c[key]
 }
 if(id===1){const r=document.querySelector('[data-config='+(row===1?'FILTER':'POST')+'_STRENGTH]');if(value!=null){r.value=value;r.dispatchEvent(new Event('input',{bubbles:true}))}return +r.value}
 if(value!=null){dotStrength=value;dotLook(look)}return dotStrength
 },
 locale(v){if(id===1&&currentLang!==v){currentLang=v;applyLanguage()}},
 strips(){
 const data=[['场景',this.presets().map(([key,n])=>[n,this.current()===key,()=>this.choose(key)])]]
 if(id===0){
 data.push(['滤镜',finishes.map((n,i)=>[n,filmConfig.kind===i,()=>{
 filmConfig.kind=i;resetFilm();finishChange();if(tab===2)build()
 }])])
 if(billow.state.on)return data;const fx=i=>[fxNames[i],effects[i].on,()=>{selectedFX=i;document.getElementById('quick'+i).click()}]
 data.push(['形变',[0,1,2,8,9,10,11,12].map(fx),true],['光效',[3,4,5,6,7].map(fx),true])
 }else if(id===1){
 const filters=[...document.querySelectorAll('#filters button[data-filter]')]
 data.push(['滤镜',filters.map((b,i)=>[['原图','柔梦','颗粒','波普','字符','水纹'][i],currentFilter===b.dataset.filter,()=>b.click()])])
 data.push(['空间',['NONE','FACET','PRISM'].map((key,j)=>[['原画','交织','棱镜'][j],(threeActs()?actNames[show.act]:currentPost)===key,()=>document.querySelector('[data-post='+(!threeActs()&&currentPost===key?'NONE':key)+']').click()]),true])
 }else{
 data.push(['滤镜',dotLooks.map(([n],i)=>[n,look===i,()=>{dotLook(i);try{localStorage.setItem('resona01:dotLook',String(i))}catch{}}])])
 data.push(['频段',names.map((n,i)=>[n,sound[i].on,()=>{selected=i;document.getElementById('enable').click()}]),true])
 }
 return data
 },
 effectName(){return fxNames[selectedFX]},
 release,
 pause(){active=false;release();return id===0&&!!document.getElementById('voicePanel')?.srcdoc},
 wake(){active=true;if(held){let f=held;held=null;window.requestAnimationFrame(f)}window.dispatchEvent(new Event('resize'))},
 async link(feed,isMic){
 release()
 const s=feed.clone();linked=s
 try{
 if(id===0){
 const old=inputs.acquire
 inputs.acquire=async()=>s
 try{mode.value=isMic?'mic':'line';setMode();await connect();if(stream!==s)throw Error('光栅输入连接失败')}finally{inputs.acquire=old}
 }else if(id===1){
 ensureAudioGraph();await audio.ctx.resume();if(!active||linked!==s)return
 audio.micStream=s;audio.sourceNode=audio.ctx.createMediaStreamSource(s);audio.sourceNode.connect(audio.comp);connectMusicMeter(audio.sourceNode);setMonitor(false);audio.active=true;setMicStatus(true);overlay.classList.add('hidden')
 }else{
 await setup();if(!active||linked!==s)return
 stopTest();stream=s;resetAnalysis();live=ctx.createMediaStreamSource(s);live.connect(meter);sync()
 }
 ready=linked===s
 }catch(e){s.getTracks().forEach(t=>t.stop());throw e}
 finally{if(!active||linked!==s)s.getTracks().forEach(t=>t.stop())}
 },
 isLinked(feed){return ready&&!!linked&&!this.detached()},
 resumeInput(){const c=id===0?ac:id===1?audio.ctx:ctx;if(c&&c.state!=='running'&&c.state!=='closed')c.resume().catch(()=>{})},
 needsResume(){const c=id===0?ac:id===1?audio.ctx:ctx;return !!linked&&!!c&&c.state!=='running'},
 detached(){return ready&&linked&&(id===1?audio.micStream:stream)!==linked},
 native(){if(id===1){document.documentElement.classList.add('pick');overlay.classList.remove('hidden')}if(id===0){mode.value='file';setMode()}},
 tools(on){
 const root=document.documentElement
 root.classList.toggle('expanded',on)
 if(!on)root.classList.remove('pick')
 document.body.classList.remove('clean','presenting')
 if(id===0)document.body.classList.toggle('fold',!on)
 if(id===1){overlay.classList.add('hidden');setPanelOpen(on)}
 if(id===2)document.getElementById('panel').hidden=!on
 window.dispatchEvent(new Event('resize'))
 },
 current(){return id===0?(braid.state.on?'braid':traverse.state.on?'traverse':billow.state.on?'silk':'wave'):id===1?currentMode:automatic?'auto':mode},
 presets(){
 if(id===0)return [['wave','行波'],['silk','轻纱'],['traverse','穿行'],['braid','缠绕']]
 if(id===1)return [...document.querySelectorAll('button[data-mode]')].map((b,i)=>[b.dataset.mode,['分频','烟雾','水墨','彩虹','漩涡','脉冲','星云','潮汐','混合','随机'][i]])
 return [['ORBIT','轨道'],['OP','挤压'],['SILK','绸带'],['VINYL','黑胶'],['auto','自动']]
 },
 choose(k){
 if(id===0){if(k==='silk'&&!localStorage.getItem('resona01:ortho11Color')){this.sliders('色彩')[0][1][0].click()}braid.select(k==='braid');traverse.select(k==='traverse');billow.select(k==='silk')}
 if(id===1)document.querySelector('button[data-mode='+k+']').click()
 if(id===2){if(automatic&&k!=='auto')setAutomatic(false);if(k!=='auto'||!automatic)document.getElementById(k).click()}
 },
 sliders(group){
 const find=s=>document.querySelector(s),list=s=>Array.from(document.querySelectorAll(s))
 if(id===0){
 if(group==='运动'&&braid.state.on)return braid.controls;if(group==='运动'&&traverse.state.on)return traverse.controls;if(group==='运动'&&billow.state.on)return billow.controls;if(group==='特效'){
 const detail=find('#switch'+selectedFX).closest('.row').nextElementSibling
 return [['特效总量',find('#mix')],...Array.from(detail.querySelectorAll('input[type=range]')).map(r=>[r.parentElement.firstChild.textContent.trim(),r])]
 }
 const n=group==='运动'?0:group==='声音'?1:2
 if(tab!==n)document.querySelector('nav').children[n+1].click()
 if(group==='滤镜')return [['艺术滤镜',find('#film select')],...(filmConfig.kind?list('#film input').map((r,i)=>[['强度',filmConfig.kind===9?'曝光时长':'尺度','音乐响应'][i],r]):[])]
 if(group==='色彩')return [['配色方案',list('#ink .inks button')],...list('#ink input').map((r,i)=>[['色相','饱和度','分频响应','色彩弥散'][i],r])]
 let names=n===0?defs.slice(0,6):n===1?[defs[6],...defs.slice(8,12)]:[defs[7],defs[16],...defs.slice(12,16)]
 let rows=list('#params > label input').map((r,i)=>[names[i]||'两侧黏滞',r])
 if(n===0&&find('#sideDrag')&&!rows.some(x=>x[1].id==='sideDrag'))rows.push(['两侧黏滞',find('#sideDrag')])
 return (braid.state.on||traverse.state.on||billow.state.on)&&group==='画面'?rows.filter((_,i)=>[0,2,3,4,5].includes(i)):rows
 }
 if(id===1){
 let keys={运动:'FLOW_SPEED CURL SPLAT_RADIUS DENSITY_DISSIPATION VELOCITY_DISSIPATION',声音:'BEAT_SENS SLEEP_DELAY COMPRESSION',色彩:'HUE_SHIFT SATURATION INTENSITY EXPOSURE CONTRAST',滤镜:'FILTER_STRENGTH'}[group]
 let labels={运动:['流速','涡流','注入半径','染料消散','流速衰减'],声音:['节拍灵敏度','静音等待','压缩'],色彩:['色相偏移','饱和度','强度','曝光','对比度'],滤镜:['滤镜强度']}[group]
 let rows=keys.split(' ').map((k,i)=>[labels[i],find('input[data-config='+k+']')])
 if(group==='滤镜'){rows.push(['空间强度',find('input[data-config=POST_STRENGTH]')]);rows.unshift(['艺术滤镜',list('button[data-filter]')],['后期处理',list('button[data-post]')])}
 return rows
 }
 const rows=list('#controls input').map((r,i)=>[defaults[i][1],r])
 return group==='运动'?rows.slice(0,3):group==='画面'?rows.slice(3,5):group==='声音'?[]:list('#strengths input').map((r,i)=>[['轨道','挤压','绸带','黑胶'][i],r])
 }
}
if(id===1){
 overlay.classList.add('hidden')
 document.getElementById('back-sources').addEventListener('click',()=>document.documentElement.classList.add('pick'))
 new MutationObserver(()=>{if(overlay.classList.contains('hidden'))document.documentElement.classList.remove('pick')}).observe(overlay,{attributes:true,attributeFilter:['class']})
}
document.addEventListener('keydown',e=>{
 if(e.target.matches('input,select,textarea')||document.documentElement.classList.contains('expanded'))return
 if(['b','f','escape',' '].includes(e.key.toLowerCase())){e.preventDefault();e.stopImmediatePropagation();parent.stageKey(e.key)}
},true)

let press=null,dragged=false
const clearUI=()=>parent.document.body.classList.contains('clean')
const isStage=e=>!document.documentElement.matches('.expanded,.pick')&&e.target.matches('canvas,body,html,#filter-overlay')
window.addEventListener('pointerdown',e=>{
 if(e.button!==0||!isStage(e))return
 press={x:e.clientX,y:e.clientY,id:e.pointerId,draw:clearUI()};dragged=false
 e.stopImmediatePropagation()
},true)
window.addEventListener('pointermove',e=>{
 if(!press||e.pointerId!==press.id)return
 if(!dragged&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>5){
 dragged=true
 if(id===1&&press.draw&&clearUI()&&active){
 const x=press.x/innerWidth,y=1-press.y/innerHeight
 pointers.set(e.pointerId,{x,y,prevX:x,prevY:y,color:pointerColor()})
 }
 }
 if(!dragged||!clearUI())e.stopImmediatePropagation()
},true)
window.addEventListener('pointerup',e=>{
 if(!press||e.pointerId!==press.id)return
 if(!dragged&&active&&press.draw===clearUI())parent.clean()
 press=null
},true)
window.addEventListener('pointercancel',()=>press=null,true)
window.addEventListener('blur',()=>{press=null;if(id===1)pointers.clear()})
document.addEventListener('click',e=>{if(e.isTrusted&&isStage(e)){e.preventDefault();e.stopImmediatePropagation()}},true)
addEventListener('keydown',e=>{if(e.key==='Escape')parent.stageKey('Escape')})
})()