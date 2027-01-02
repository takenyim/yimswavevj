const body=document.body,drawer=$('#inspector'),library=$('#library'),adv=$('#advanced')
const groups=['运动','声音','画面','特效','性能'],titles=['ORTHO','LIQUIDWAVE','LATTICE','HYBRID']
let editing=false,group='运动',selection='',tracks=[]
const create=(host,tag,name,fn)=>{const node=document.createElement(tag);node.textContent=name||'';if(fn)node.onclick=fn;host.append(node);return node}
try{adv.checked=localStorage.getItem('resona:advanced')==='1'}catch{}
adv.onchange=()=>{try{localStorage.setItem('resona:advanced',adv.checked?'1':'0')}catch{}renderStudio()}
function stageKey(k){
 if(k==='Escape'){clearBlack();closePanels();body.classList.remove('clean');return}
 if(k===' '&&kind==='file')player.paused?player.play():player.pause()
 if(k==='f')$('#full').click()
 if(k==='b')$('#curtain').hidden?$('#blackout').click():clearBlack()
}
addEventListener('keydown',e=>{if(panel.hidden&&e.key===' '&&!e.repeat&&!e.target.matches('button,input,select,audio,textarea')){e.preventDefault();stageKey(' ')}})
function openEditor(show){
 if(deskMode){editing=true;drawer.hidden=false;return}
 editing=show;drawer.hidden=!show;body.classList.toggle('monitoring',show&&group==='声音'&&engine!==3);body.classList.toggle('editing',editing)
 $('#inspectorBtn').textContent=show?tr('收起','Close'):tr('设置','Settings')
}
$('#foldStudio').onclick=()=>openEditor(false)
$('#inspectorBtn').onclick=()=>{if(deskMode){manualDesk();return}closePanels();openEditor(!editing);if(editing)renderStudio()}
$('#bankBtn').onclick=()=>{const show=library.hidden;closePanels();library.hidden=!show}
function scenes(){return engine===3?all('#scenes button').map((b,i)=>[i,b.textContent]):port().presets()}
function changePreset(key){if(engine===3)$('#scenes').querySelectorAll('button')[key].click();else port().choose(key);closePanels();renderStudio()}
function directRows(){
 if(engine!==3&&!port())return
 const host=$('#direct'),rows=engine===3?[['场景',scenes().map(([i,n])=>[n,scene===i,()=>changePreset(i)])]]:port().strips()
 const scroll=all('#direct .buttons').map(x=>x.scrollLeft)
 host.replaceChildren()
 rows.forEach(([title,choices,multi],i)=>{
 const row=create(host,'div');row.className='direct-row';row.dataset.type=title
 row.onpointermove=e=>{const b=row.getBoundingClientRect();row.style.setProperty('--x',e.clientX-b.x+'px');row.style.setProperty('--y',e.clientY-b.y+'px')}
 create(row,'span',title)
 const buttons=create(row,'div');buttons.className='buttons'
 choices.forEach(([name,on,select],j)=>{
 const btn=create(buttons,'button',name,()=>{
 closePanels()
 if(!on||multi)select()
 if(engine!==3){group=i===0?'运动':title==='频段'?'声音':'特效';if(title==='频段')bandPick[2]=j;renderStudio()}
 const b=host.children[i]?.querySelectorAll('button')[j]
 if(b){const c=b.parentElement,r=b.getBoundingClientRect(),box=c.getBoundingClientRect(),end=b.nextElementSibling?.matches('.micro')?b.nextElementSibling.getBoundingClientRect().right:r.right;if(end>box.right)c.scrollLeft+=end-box.right;else if(r.left<box.left)c.scrollLeft+=r.left-box.left}
 })
 btn.setAttribute('aria-pressed',String(on))
 if(on&&((title==='滤镜'&&j>0)||((title==='光效'||title==='空间')&&(engine!==1||j>0)))){
 const wrap=create(buttons,'div');wrap.className='micro'
 const r=create(wrap,'input'),v=create(wrap,'small')
 r.type='range';r.setAttribute('aria-label',name+' '+tr('强度','Strength'))
 function set(n){r.value=n;v.textContent=n+'%';r.style.setProperty('--v',n+'%')}
 if(engine===1&&(title==='光效'||title==='空间'))wrap.dataset.live='prism'
 set(port().strength(i,j));if(engine===1)r.dataset.initial=i===1?55:65
 r.oninput=()=>{set(port().strength(i,j,+r.value));for(let f of tracks)f()}
 r.onchange=()=>{if(editing&&engine!==1)renderEditor()}
 }
 })
 if(engine===1&&(title==='光效'||title==='空间')){
 const auto=create(buttons,'button',tr('自动','Auto'),()=>{const m=frames[1].contentWindow.fluidMotor;m.toggle('on',!m.opts.on);renderStudio()})
 auto.dataset.act=port().lens().AUTO&&port().lens().DRIVE===0?port().showState().act:-1;auto.id='autoPrism';auto.setAttribute('aria-pressed',String(frames[1].contentWindow.fluidMotor.opts.on))
 }
 buttons.scrollLeft=scroll[i]||0;if(!scroll[i])requestAnimationFrame(revealActive)
 })
}

$('#motionHub').onclick=()=>{
 if(engine!==1)return
 if(deskMode){const card=$('#autoCenter')?.closest('.settingsCard');if(card?.classList.contains('folded'))card.querySelector('.cardHead').click();card?.scrollIntoView({block:'start'});return}
 group='自动化';drawer.scrollTop=0;openEditor(true);renderStudio()
}
function renderStudio(){
 if(engine!==1&&group==='自动化')group='运动'
 $('#motionHub').textContent=tr('自动化','Automation')

 if(engine!==3&&!port())return
 port()?.locale(lang);body.classList.toggle('fluid',engine===1)
 const presets=scenes();selection=engine===3?scene:port().current()
 $('#model').textContent=titles[engine]
 $('#presetName').textContent=presets.find(([k])=>k===selection)?.[1]||selection
 $('#cards').replaceChildren()
 presets.forEach(([k,n],i)=>{
 const b=create($('#cards'),'button','',()=>changePreset(k));b.classList.toggle('on',k===selection)
 if(engine!==0&&i<[5,10,5,0][engine]){const pic=create(b,'img');pic.alt='';pic.src='thumbs/'+engine+'-'+i+'.jpg'}else create(b,'small',titles[engine])
 create(b,'span',n)
 })

 $('#panelTabs').replaceChildren()
 const tabs=engine===1?[...groups,'自动化']:groups
 for(const name of tabs){
  const b=create($('#panelTabs'),'button',name==='自动化'?tr('自动化','Auto'):name,()=>{group=name;drawer.scrollTop=0;renderStudio()})
  b.classList.toggle('on',name===group)
  b.setAttribute('aria-pressed',String(name===group))
  if(name==='自动化')b.title=tr('设置流体自动化，切换标签不会暂停运行。','Edit automation. It remains active across tabs.')
 }
 openEditor(editing);tracks=[];if(editing)renderEditor();directRows();fitOutput()
}


function revealActive(){
 for(const row of all('#direct .buttons')){
 const item=row.querySelector('.micro')||row.querySelector('[aria-pressed=true]')
 if(!item)continue
 const box=row.getBoundingClientRect(),r=item.getBoundingClientRect()
 if(r.right>box.right)row.scrollLeft+=r.right-box.right+4
 else if(r.left<box.left)row.scrollLeft+=r.left-box.left-4
 }
}
addEventListener('resize',()=>requestAnimationFrame(revealActive))

setInterval(()=>{
 if(engine!==1||!port()?.showState)return
 const win=frames[1].contentWindow,s=port().showState(),c=port().lens(),value=Math.round(s.value*s.fx)
 const motor=win.fluidMotor
 if(editing)for(const el of all('#inspector [data-follow]')){
  const k=el.dataset.follow,o=motor.opts,sec=Math.ceil((motor.touch[k]-win.performance.now())/1000)
  const label=!o.on||!o[k]?'':motor.lock[k]?tr('已锁定','Locked'):sec>0?tr('手动 ','Touch ')+sec+'s':tr('自动 ','Auto ')+(k==='hue'?Math.round((motor.hue%1+1)%1*360)+'°':k==='curl'?'+'+motor.curl.toFixed(1):motor[k].toFixed(2)+'×')
  if(el.dataset.statusText!==label)el.dataset.statusText=label
 }
 win.fluidMotor.sync();win.autoReadout?.();$('#motionHub').setAttribute('aria-pressed',String(win.fluidMotor.opts.on));win.introControls?.();win.showControls?.()
 const btn=$('#autoPrism')
 if(btn&&+btn.dataset.act!==(c.AUTO&&c.DRIVE===0?s.act:-1)&&!$('#direct input:active'))directRows()
 if(btn&&btn.getAttribute('aria-pressed')!==String(win.fluidMotor.opts.on))btn.setAttribute('aria-pressed',String(win.fluidMotor.opts.on))
 for(const el of all('[data-live=prism],[data-master=prism]')){
  const r=el.querySelector('input[type=range]')
  if(!r||r.matches(':active')||el.querySelector('input[type=number]'))continue
  const n=c.AUTO||s.duration||s.fx<1?value:c.POST_STRENGTH
  if(+r.value!==n){r.value=n;r.style.setProperty('--v',n+'%');el.querySelector('small,output').textContent=n+'%'}
 }
},100)
