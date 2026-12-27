// Reuse the existing renderer. The projector never opens an audio device.
let projector=null,outputStream,outputSource,outputTimer,fxWatch
function releaseOutput(){
 endDesk();clearInterval(outputTimer);fxWatch?.disconnect()
 outputStream?.getTracks().forEach(t=>t.stop());outputSource=outputStream=null
 $('#outBtn').classList.remove('on')
}
function updateOutput(){
 if(!projector||projector.closed){releaseOutput();return}
 checkWindow();const d=projector.document,v=d.querySelector('video'),fx=d.querySelector('#fx')
 d.body.classList.toggle('black',!$('#curtain').hidden)
 const sourceDoc=frames[engine]?.contentDocument
 const source=engine===3?$('#art'):(engine===0&&sourceDoc?.querySelector('#gl:not([hidden])'))||sourceDoc?.querySelector('canvas:not([hidden])')
 if(!source||engine!==3&&!port()){v.style.visibility='hidden';fx.hidden=true;return}
 if(source===outputSource)return
 fxWatch?.disconnect()
 let stream
 try{stream=source.captureStream()}catch{say(tr('浏览器无法镜像画布，请使用净屏投屏','Canvas sharing unavailable'));releaseOutput();projector.close();return}
 outputStream?.getTracks().forEach(t=>t.stop())
 if(engine===0)port().redraw();outputStream=stream;outputSource=source;v.srcObject=stream;v.style.visibility='visible';v.play().catch(()=>{})
 const filter=engine===1?source.ownerDocument.querySelector('#filter-overlay'):null
 const sync=()=>{
 v.style.filter=source.style.filter||'none';fx.hidden=!filter
 if(filter){
 fx.dataset.filter=filter.dataset.filter;fx.style.cssText=filter.style.cssText
 }
 }
 const css=d.querySelector('#effects')
 css.textContent=filter?[...source.ownerDocument.styleSheets].flatMap(sheet=>[...sheet.cssRules].filter(r=>r.selectorText?.startsWith('.filter-overlay')).map(r=>r.cssText)).join('\n'):''
 fxWatch=new MutationObserver(sync)
 fxWatch.observe(filter||source,{attributes:true,attributeFilter:['style','data-filter']});sync()
}
$('#outBtn').onclick=()=>{
 if(projector&&!projector.closed){projector.focus();return}
 projector=window.open('','_blank','popup,width=1152,height=648')
 if(!projector){say(tr('请允许弹出窗口，或使用全屏投屏','Allow popups or mirror fullscreen'));return}
 const d=projector.document
 d.open();d.write('<!doctype html><meta name="viewport" content="width=device-width"><title>RESONA · OUTPUT</title><style>body{margin:0;background:#000;overflow:hidden;cursor:none}video{position:fixed;inset:0;width:100%;height:100%;object-fit:fill}.black>*{visibility:hidden!important}</style><style id="effects"></style><video muted autoplay playsinline></video><div class="filter-overlay" id="fx"></div>');d.close()
 const full=()=>{if(d.fullscreenElement)d.exitFullscreen();else d.documentElement.requestFullscreen?.().catch(()=>{})}
 d.ondblclick=full;d.onkeydown=e=>{if(e.key.toLowerCase()==='f')full();if(e.key.toLowerCase()==='b'&&!e.repeat)stageKey('b')}
 const opened=projector
 opened.addEventListener('pagehide',()=>{if(projector===opened)releaseOutput()},{once:true})
 opened.addEventListener('resize',queueGeometry)
 d.addEventListener('fullscreenchange',queueGeometry)
 $('#deskToggle').hidden=false;body.classList.add('projecting')
 fitOutput()
 $('#outBtn').classList.add('on');outputTimer=setInterval(updateOutput,120);updateOutput()
 say(tr('输出窗口已开启 · 双击窗口全屏','Double-click the output to enter fullscreen'))
}
new MutationObserver(()=>{if(projector&&!projector.closed)updateOutput()}).observe($('#curtain'),{attributes:true,attributeFilter:['hidden']})
addEventListener('pagehide',()=>{releaseOutput();projector?.close()})

