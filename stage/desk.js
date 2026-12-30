let deskMode=false,savedDesk=null,manualMode=null,wasMax=false,geometryTimer,deskCount=0,lastPitch=0
const stage=$('main'),direct=$('#direct'),spectrumNode=$('#spectrum'),desk=$('#desk'),columns=$('#columns')
const monitor=create(document.body,'button');monitor.id='monitorZoom';monitor.hidden=true
monitor.onclick=()=>zoomPreview()
const pitchLabel=()=>tr('人声音高','Vocal pitch')
function addPitch(host){
 const pitch=document.createElement('div');pitch.id='pitchStrip'
 pitch.innerHTML='<div><span>'+pitchLabel()+'</span><b>—</b><small></small></div><div><span>'+tr('周期性','Periodicity')+'</span><i></i><small>—</small></div>'
 host.querySelector('.bandBoard').after(pitch)
 lastPitch=-100;refreshPitch(performance.now())
}
function refreshPitch(t){
 if(t-lastPitch<65)return
 lastPitch=t
 const el=$('#pitchStrip'),p=port()?.pitchState()
 if(!el||!p)return
 const set=(e,v)=>{if(e.textContent!==v)e.textContent=v}
 set(el.querySelector('b'),p.enabled?p.note:tr('关闭','Off'))
 set(el.querySelector('small'),p.hz?p.hz+' Hz':'')
 const value=p.enabled?p.confidence:0
 set(el.lastElementChild.querySelector('small'),value+'%')
 el.querySelector('i').style.setProperty('--e',value+'%')
}
function layoutCount(){return innerWidth>=2560?5:innerWidth>=1600?4:innerWidth>=1200?3:2}
function renderDesk(){
 const previous=Array.from(columns.children,c=>c.querySelector('.scroll')?.scrollTop||0)
 deskCount=layoutCount()
 columns.replaceChildren();columns.dataset.count=deskCount
 const structure={2:[[0,2,4],[1,3]],3:engine===0?[[0,2],[1],[4,3]]:[[0],[1],[2,3,4]],4:engine===0?[[0],[1],[2,4],[3]]:[[0],[1],[2],[3,4]],5:[[0],[1],[2],[3],[4]]}[deskCount]
 if(engine===1)structure[0].unshift(5)
 const slots=[]
 for(const [index,items] of structure.entries()){
  const col=create(columns,'div');col.className='stack'
  if(index===0){
   const frame=create(col,'div');frame.className='monitorFrame'
   const head=create(frame,'div');head.className='monitorHead'
   create(head,'span',titles[engine]+'  /  '+tr('监看','Preview'))
   create(head,'small').id='outSize'
   create(frame,'div').id='viewport'
  }
  const scroll=create(col,'div');scroll.className='scroll'
  for(const id of items){
   const card=create(scroll,'div');card.className='settingsCard';card.dataset.kind=id
   const heading=create(card,'div');heading.className='cardHead'
   create(heading,'span',id===5?tr('自动化','Automation'):groups[id]);create(heading,'small',['MOTION','AUDIO','IMAGE','FX','OUTPUT','AUTO'][id])
   if(engine===1){
    const key='fluid:fold:'+id
    const fold=v=>{card.classList.toggle('folded',v);heading.setAttribute('aria-expanded',String(!v))}
    fold(sessionStorage.getItem(key)==='1')
    heading.tabIndex=0;heading.setAttribute('role','button')
    heading.onclick=()=>{fold(!card.classList.contains('folded'));sessionStorage.setItem(key,card.classList.contains('folded')?'1':'0')}
    heading.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();heading.click()}}
   }
   if(id===1)card.append(spectrumNode)
   const knobs=create(card,'div');knobs.className='deskKnobs'
   const extra=create(card,'div');extra.className='deskExtra'
   slots[id]={knobs,extra,spectrum:id===1?spectrumNode:document.createElement('div')}
  }
 }
 // Build in engine order: ORTHO's color and film controls share its native image page.
 if(engine===1)autoCenter(slots[5].knobs,frames[1].contentWindow)
 for(const [i,name] of groups.entries())fillSection(name,slots[i])
 if(engine!==3){
  const detail=spectrumNode.querySelector('.bandDetail')
  if(detail)slots[1].knobs.before(detail)
 }
 all('#columns .scroll').forEach((s,i)=>s.scrollTop=previous[i]||0)
 requestAnimationFrame(fitOutput)
}
function zoomPreview(on=!body.classList.contains('zoomed')){
 if(!deskMode)return
 body.classList.toggle('zoomed',on);fitOutput()
}
function setDesk(on){
 if(on===deskMode)return
 deskMode=on
 if(on){
  savedDesk={editing,group,scroll:drawer.scrollTop,clean:body.classList.contains('clean')}
  body.classList.remove('clean','monitoring');body.classList.add('console')
  desk.hidden=false;drawer.hidden=false;editing=true
  $('#rack').append(direct)
  $('#deskToggle').textContent=tr('单屏','Single')
 }else{
  body.classList.remove('console','zoomed');desk.hidden=true
  $('#knobs').before(spectrumNode);columns.replaceChildren();stage.append(direct)
  editing=savedDesk.editing;group=savedDesk.group;drawer.hidden=!editing
  body.classList.toggle('clean',savedDesk.clean)
  $('#deskToggle').textContent=tr('控制台','Console')
 }
 renderStudio()
 if(!on)drawer.scrollTop=savedDesk.scroll
 fitOutput()
}
function manualDesk(){
 manualMode=!deskMode;setDesk(manualMode)
}
$('#deskToggle').onclick=manualDesk
function checkWindow(){
 const p=projector
 if(!p||p.closed)return
 const screen=p.screen
 const max=!!p.document.fullscreenElement||!!p.fullScreen||
  (p.outerWidth>=screen.availWidth-12&&p.outerHeight>=screen.availHeight-12&&screen.availWidth>0&&screen.availHeight>0)
 if(max!==wasMax){manualMode=null;wasMax=max}
 const capable=innerWidth>=900&&innerHeight>=500
 setDesk(capable&&(manualMode??max))
 $('#deskToggle').hidden=!capable
}
function queueGeometry(){
 clearTimeout(geometryTimer)
 geometryTimer=setTimeout(()=>{checkWindow();fitOutput()},85)
}
function endDesk(){clearBlack();
 clearTimeout(geometryTimer);manualMode=null;wasMax=false
 body.classList.remove('projecting');$('#deskToggle').hidden=true
 if(deskMode)setDesk(false)
 fitOutput()
}
function fitOutput(){
 const p=projector,live=body.classList.contains('projecting')&&p&&!p.closed
 const zoom=deskMode&&body.classList.contains('zoomed')
 monitor.hidden=!deskMode
 if(!live){
  for(const el of [$('#art'),...frames.filter(Boolean)])for(const k of ['width','height','transform','transform-origin','left','top'])el.style.removeProperty(k)
  for(const k of ['width','height','left','top'])stage.style.removeProperty(k)
  return
 }
 const w=Math.max(1,p.innerWidth),h=Math.max(1,p.innerHeight)
 if(deskMode){
  const area=$('#viewport');if(!area)return
  const r=zoom?{left:0,top:0,width:innerWidth,height:innerHeight}:area.getBoundingClientRect()
  for(const n of [stage,monitor])Object.assign(n.style,{top:r.top+'px',left:r.left+'px',width:r.width+'px',height:r.height+'px'})
  monitor.title=zoom?tr('缩小监看','Restore preview'):tr('放大监看','Expand preview')
  $('#outSize').textContent=w+' × '+h
 }else for(const k of ['width','height','left','top'])stage.style.removeProperty(k)
 const target=engine===3?$('#art'):frames[engine]
 if(!target)return
 const a=stage.clientWidth,b=stage.clientHeight,s=Math.min(a/w,b/h)
 Object.assign(target.style,{width:w+'px',height:h+'px',transformOrigin:'0 0',transform:'scale('+s+')',left:(a-w*s)/2+'px',top:(b-h*s)/2+'px'})
}
new ResizeObserver(()=>{if(body.classList.contains('projecting'))fitOutput()}).observe(stage)
addEventListener('resize',()=>{
 if(!body.classList.contains('projecting'))return
 checkWindow()
 if(deskMode&&deskCount!==layoutCount())renderStudio()
 fitOutput()
})
addEventListener('keydown',e=>{if(e.key==='Escape'&&deskMode)zoomPreview(false)})
new MutationObserver(()=>body.classList.toggle('mutedStage',!$('#curtain').hidden)).observe($('#curtain'),{attributes:true,attributeFilter:['hidden']})

