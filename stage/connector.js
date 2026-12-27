// Loaded only in same-origin embedded pages. All originals remain standalone.
;(()=>{
const id=+document.currentScript.dataset.engine
const raf=window.requestAnimationFrame.bind(window)
let active=true,held=null,linked=null,ready=false
window.requestAnimationFrame=function(fn){
 if(fn.name!==(id===0?'loop':'frame'))return raf(fn)
 return raf(ms=>{if(active)fn(ms);else held=fn})
}
function release(){
 if(id===0){song.pause();if(stream||ac)disconnect()}
 if(id===1){if(audio.ctx||audio.active){disconnectSource();audio.active=false;setMicStatus(false)}overlay.classList.remove('hidden')}
 if(id===2){audio.pause();stopMic()}
 linked=null;ready=false
}
window.stagePort={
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
 audio.micStream=s;audio.sourceNode=audio.ctx.createMediaStreamSource(s);audio.sourceNode.connect(audio.comp);setMonitor(false);audio.active=true;setMicStatus(true);overlay.classList.add('hidden')
 }else{
 await setup();if(!active||linked!==s)return
 stopTest();stream=s;resetAnalysis();live=ctx.createMediaStreamSource(s);live.connect(meter);sync()
 }
 ready=linked===s
 }catch(e){s.getTracks().forEach(t=>t.stop());throw e}
 finally{if(!active||linked!==s)s.getTracks().forEach(t=>t.stop())}
 },
 detached(){return ready&&linked&&(id===1?audio.micStream:stream)!==linked},
 native(){if(id===1)overlay.classList.remove('hidden');if(id===0){mode.value='file';setMode()}}
}
addEventListener('keydown',e=>{if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.key==='Escape')parent.clearBlack()})
})()
