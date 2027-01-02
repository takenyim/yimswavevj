function range(host,[name,ref],group){
 if(!ref)return
 const item=create(host,'div');item.className='param'
 if(Array.isArray(ref)||ref.tagName==='SELECT'){
 const l=create(item,'label',name),s=create(l,'select')
 const choices=Array.isArray(ref)?ref:[...ref.options]
 choices.forEach((o,i)=>{
 const opt=new Option(o.textContent.trim(),String(i))
 if(Array.isArray(ref)?o.classList.contains('active')||o.getAttribute('aria-pressed')==='true':ref.selectedIndex===i)opt.selected=true
 s.append(opt)
 })
 s.onchange=()=>{if(Array.isArray(ref))ref[s.selectedIndex].click();else{ref.selectedIndex=s.selectedIndex;ref.dispatchEvent(new Event('input',{bubbles:true}));ref.dispatchEvent(new Event('change',{bubbles:true}))}renderStudio()}
 return
 }
 const l=create(item,'label',name),o=create(l,'output'),r=create(item,'input')
 r.type='range';r.setAttribute('aria-label',name)
 for(let k of ['min','max','step'])if(ref[k])r[k]=ref[k]
 r.disabled=ref.disabled;if(ref.dataset.initial)r.dataset.initial=ref.dataset.initial
 if(engine===1){
  const win=frames[1].contentWindow
  r.dataset.initial=ref.dataset.initial??win.fluidDefaults?.[ref.dataset.config]??ref.value
  r.dataset.tip=ref.dataset.tip||''
  const followKey=({CURL:'curl',DENSITY_DISSIPATION:'fadeRate',FLOW_SPEED:'flow',HUE_SHIFT:'hue',INTENSITY:'ink',FILTER_STRENGTH:'filter'})[ref.dataset.config]
  if(followKey)o.dataset.follow=followKey
 }
 function sync(){
 r.value=ref.value;r.style.setProperty('--v',100*(+r.value-ref.min)/(ref.max-ref.min)+'%')
 let suffix=engine===1?'':engine===2&&name==='输入增益'?' dB':name==='线宽'?' px':name==='光栅数量'?' 条':name==='色相'?'°':'%'
 if(group==='特效'&&['起音','释放'].includes(name))suffix=' ms'
 if(ref.dataset.suffix!=null)suffix=ref.dataset.suffix
 o.textContent=r.disabled?'已关闭':name==='转速倍数'?[.25,.5,1,2,3,4][+r.value]+'×':r.value+suffix
 }
 r.oninput=()=>{if(group==='特效')requestAnimationFrame(directRows);ref.value=r.value;ref.dispatchEvent(new Event('input',{bubbles:true}));for(let update of tracks)update()}
 if(ref.dataset.config==='POST_STRENGTH')item.dataset.master='prism'
 r.onchange=()=>{if(engine!==1&&ref.dataset.config==='POST_STRENGTH')requestAnimationFrame(renderEditor);ref.dispatchEvent(new Event('change',{bubbles:true}));for(let update of tracks)update()}
 if(name!=='转速倍数'&&!r.disabled){
 o.title='点击输入数值';o.tabIndex=0
 o.onclick=()=>{
 if(l.querySelector('input'))return
 const v=create(l,'input');v.type='number';v.step=r.step||1;v.min=r.min;v.max=r.max;v.value=r.value;o.hidden=true
 v.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){v.value=r.value;v.blur()}if(e.key==='Enter')v.blur()}
 v.onblur=()=>{if(v.value!==''){r.value=v.value;r.oninput();r.onchange()}v.remove();o.hidden=false}
 v.focus();v.select()
 }
 o.onkeydown=e=>{if(e.key==='Enter')o.click()}
 }
 tracks.push(sync);sync()
}
// Bind controls to the running renderer. Never move the source DOM across documents.
const bandPick=[-1,-1,-1]
let bandViews=[],meterEngine=-1,lastBandUpdate=0
function updateBandBars(t){
 if(t-lastBandUpdate<32||engine!==meterEngine||!port())return
 lastBandUpdate=t
 const data=port().bandLevels()
 for(let i=0;i<bandViews.length;i++){
  const b=bandViews[i],v=Math.min(1,Math.max(0,data?.[i]||0))
  const val=Math.round(v*100)
  if(b.last===val)continue
  b.last=val;b.fill.style.transform='scaleX('+val/100+')'
  b.readout.textContent=val+'%'
 }
}
function makeBandBoard(host,doc,win){
 const active=bandPick[engine],info=port().bandInfo()
 const names=lang==='zh'?['超低频','低频','中低频','中频','中高频','高频','极高频']:['Sub','Low','Low mid','Mid','Hi mid','High','Air']
 const top=create(host,'div');top.className='bandHeader'
 create(top,'strong',tr('七段能量','Band levels'))
 create(top,'span',info.some(row=>row[2])?tr('分频配色','Band colors'):tr('双色电平','Dual tone'))
 const board=create(host,'div');board.className='bandBoard'
 const fluidRows=doc.querySelectorAll('#band-rows .band-row')
 const hz=x=>x>=1000?(x/1000)+'k':x
 bandViews=[];meterEngine=engine
 info.forEach(([lo,hi,color,enabled],i)=>{
  const row=create(board,'div');row.className='bandLine';row.classList.toggle('picked',i===active);row.classList.toggle('muted',!enabled)
  const name=names[i],freq=hz(lo)+'–'+hz(hi)
  const button=create(row,'button','',()=>{
   if(i!==active){
    if(engine===0){const sel=doc.querySelector('#whichBand');sel.selectedIndex=i;sel.dispatchEvent(new win.Event('change',{bubbles:true}))}
    if(engine===2)doc.querySelector('#meter').children[i].click()
   }
   bandPick[engine]=i===active?-1:i
   const offset=drawer.scrollTop
   renderEditor();drawer.scrollTop=offset
   $('#spectrum .bandBoard').children[i].querySelector('button').focus({preventScroll:true})
  })
  button.setAttribute('aria-expanded',String(active===i))
  button.title=name+' · '+freq+' Hz'
  create(button,'span',i===active?'−':'+')
  const label=create(button,'div')
  create(label,'b',engine===0&&win.braid.state.on?name+' · '+tr(['震波','舒展','摆动','牵引','翻转','细波','微纹'][i],['Shock','Spread','Sway','Pull','Twist','Ripple','Detail'][i]):engine===0&&win.traverse.state.on?name+' · '+tr(['冲击','空腔','偏航','转弯','扭转','细波','微纹'][i],['Shock','Cavity','Yaw','Turn','Twist','Ripple','Detail'][i]):engine===0&&win.billow.state.on?name+' · '+tr(['隆起','冲击','折弯','牵引','褶皱','颤动','飘边'][i],['Lift','Hit','Bend','Pull','Fold','Ripple','Edge'][i]):name);create(label,'small',freq+' Hz')
  const bar=create(button,'div');bar.className='bandTrack'
  const fill=create(bar,'i')
  if(color){fill.style.background=color;row.style.setProperty('--ink',color)}
  const readout=create(button,'span','0%')
  bandViews.push({fill,readout,last:-1})
  if(engine===1){
   const src=fluidRows[i],picker=src.querySelector('input[type=color]'),route=src.querySelector('select')
   const chip=create(row,'input');chip.type='color';chip.value=picker.value
   chip.setAttribute('aria-label',name+' '+tr('颜色','color'))
   chip.oninput=()=>{picker.value=chip.value;picker.dispatchEvent(new win.Event('input',{bubbles:true}));fill.style.background=chip.value}
   const sel=create(row,'select');sel.setAttribute('aria-label',name+' '+tr('效果','effect'))
   for(const opt of route.options)sel.add(new Option(opt.text,opt.value))
   sel.value=route.value;sel.title=sel.selectedOptions[0]?.text||name
   sel.onchange=()=>{route.value=sel.value;route.dispatchEvent(new win.Event('change',{bubbles:true}));bandPick[1]=i;renderEditor()}
  }else if(color){
   const chip=create(row,'i');chip.className='bandChip';chip.style.background=color;chip.title=color
  }
 })
 lastBandUpdate=-100;updateBandBars(performance.now())
 if(active<0)return null
 const detail=create(host,'div');detail.className='bandDetail'
 create(detail,'strong',names[active]+' · '+info[active].slice(0,2).join('–')+' Hz')
 return detail
}

function renderEditor(){
 tracks=[]
 if(engine===1&&group==='自动化'&&!deskMode){
  $('#extra').hidden=true;$('#spectrum').hidden=true;$('#knobs').replaceChildren();autoCenter($('#knobs'),frames[1].contentWindow);return
 }
 if(deskMode){if(engine===1)$('#knobs').replaceChildren();return renderDesk()}
 fillSection(group)
}
function fillSection(group,slot){
 const host=slot?.knobs||$('#knobs'),extra=slot?.extra||$('#extra'),win=engine===3?window:frames[engine].contentWindow,doc=win.document
 host.replaceChildren();extra.replaceChildren();extra.hidden=!(deskMode||adv.checked)
 const find=s=>doc.querySelector(s),list=s=>Array.from(doc.querySelectorAll(s))
 const use=k=>port().sliders(k)
 const rows=[]
 const add=(n,r)=>{if(r)rows.push([n,r])}
 const action=(key,name,root=extra)=>{const b=find('#'+key);if(b)create(root,'button',name||b.textContent,()=>{b.click();renderStudio()})}
 const skip=new Set();const groupId=groups.indexOf(group);
 const spectrum=slot?.spectrum||$('#spectrum')
 spectrum.replaceChildren();spectrum.hidden=groupId!==1||engine===3
 if(!spectrum.hidden){
   const detail=makeBandBoard(spectrum,doc,win);if(engine===1)addPitch(spectrum)
   if(engine===0){
    skip.add(find('#whichBand').parentElement)
    if(detail){copy(detail,find('#envelopes'),true);copy(detail,find('#resetBand').parentElement,true)}
    skip.add(find('#envelopes'));skip.add(find('#resetBand').parentElement)
   }else if(engine===1){
    skip.add(find('#band-rows'))
    if(detail)copy(detail,list('.band-detail')[bandPick[1]],true)
   }else if(detail){
    skip.add(find('#meter'));copy(detail,find('#mix'),true)
   }
 }
 
 if(engine===0&&groupId===1){
 const vol=find('#tune-volume');vol.value=player.volume*100;vol.oninput()
 }
 if(engine===1&&groupId===1){const vol=find('[data-config=VOLUME]');vol.value=player.volume;find('[data-value=VOLUME]').textContent=player.volume.toFixed(2)}
  if(engine===1&&groupId===1)create(extra,'small',tr('音量仅用于文件回放','Volume applies to file playback'))
 
 function copy(root,src,force=false){
 if(!src||skip.has(src))return
 if(src.nodeType===3){if(src.textContent.trim())root.append(src.textContent);return}
 if(src.nodeType!==1||src.matches('.bpm-readout,#vocal-note,.vocal-meter,.band-expand,script,style,canvas,svg,option,input[type=file],input[type=hidden],.params,.bar,#open-output,#back-sources,#compare,#meters,#lamps,#perf,#panel-close,#reset-settings,[data-lang]'))return
 const interactive=src.matches('input,button,select,textarea,[role=button],[tabindex],a')||!!src.onclick
 const tag=src.tagName.toLowerCase()
 const node=document.createElement(['input','select','label','button','span','output','small','b','h3','p','hr'].includes(tag)?tag:'div')
 if(src.hidden&&!force&&!src.matches('.detail'))node.hidden=true
 if(src.title)node.title=src.title
 if(src.id)node.dataset.key=src.id; if(src.id==='matchState')node.dataset.status='match'; if(src.matches(".band-row,.band-detail,.ctrl,.band-controls"))node.classList.add("block")
 if(src.matches('.row,.ctrl-row,.mini-ctrl-row,.tools,.selectLine'))node.className='eRow'
 if(src.matches('.mini-ctrl-val'))node.className='bandValue'
 if(src.matches('button,.on,.active,[aria-pressed=true]'))node.classList.toggle('on',src.matches('.on,.active,[aria-pressed=true]'))
 if(tag==='input'||tag==='select'){
 if(tag==='input')node.type=src.type
 if(engine===1&&src.type==='range'){
  node.dataset.initial=src.dataset.initial??win.fluidDefaults?.[src.dataset.config]??src.value
  node.dataset.tip=src.dataset.tip||''
 }
 for(let attr of ['min','max','step','placeholder','aria-label','maxlength'])if(src.hasAttribute(attr))node.setAttribute(attr,src.getAttribute(attr))
 if(tag==='select')for(const opt of src.options)node.add(new Option(opt.text,opt.value))
 node.disabled=src.disabled;node.value=src.value
 if(src.type==='checkbox')node.checked=src.checked; if(src.id==='tune-volume'){node.value=player.volume*100;node.disabled=kind!=='file'} if(src.dataset.config==='VOLUME'){node.value=player.volume;node.disabled=kind!=='file'}
 const sync=()=>{if(src.id==='tune-volume')src.value=player.volume*100;if(src.dataset.config==='VOLUME')src.value=player.volume;if(src.type==='range'){node.value=src.value;node.style.setProperty('--v',100*(+node.value-Number(node.min))/(Number(node.max||100)-Number(node.min))+'%')}}
 sync();tracks.push(sync)
 for(const type of ['input','change'])node.addEventListener(type,()=>{
 if(src.id==='tune-volume')player.volume=node.value/100;if(src.dataset.config==='VOLUME')player.volume=Number(node.value);src.value=node.value;if(src.type==='checkbox')src.checked=node.checked
 src.dispatchEvent(new win.Event(type,{bubbles:true}))
 if(type==='change'&&!['text','color'].includes(src.type)&&!(engine===1&&src.type==='range'))renderStudio()
 else{tracks.forEach(f=>f());if(group==='特效')directRows()}
 })
 }else if(interactive){
 node.textContent=src.textContent.trim()||src.title||src.getAttribute('aria-label')||''
 node.disabled=src.disabled
 if(tag!=='button'){node.tabIndex=0;node.setAttribute('role','button');node.onkeydown=e=>{if(e.key==='Enter')node.click()}}
 node.onclick=e=>{e.preventDefault();src.click();renderStudio()}
 }else if(!src.children.length){
 node.textContent=src.textContent
 if(tag==='output'||src.matches('[data-value],.ctrl-value,.mini-ctrl-val,.val'))tracks.push(()=>{if(node.textContent!==src.textContent)node.textContent=src.textContent})
 }else for(const child of src.childNodes)copy(node,child)
 if(node.childNodes.length||interactive||tag==='hr')root.append(node)
 }
 function section(sel){if((deskMode||adv.checked))for(const n of list(sel))copy(extra,n,true)}
 if(engine===3){
 const vals=['光栅','流体','点阵','流速','余韵','冲击']
 for(const i of [[3,5],[5],[0,1,2],[4],[ ]][groupId])add(vals[i],find('#f'+i))
 if(groupId===1)add('节奏驱动',find('#driver'))
 if(groupId===2)add('色彩',find('#tint'))
 if(groupId===4)add('渲染上限',find('#quality'))
 if(!deskMode||groupId===0){action('reset',null,extra);action('keep',null,extra)}
 }else if(engine===0){
 if(groupId<3)rows.push(...use(group))
 if(groupId===0){
 if(win.braid.state.on){create(host,'button',tr('恢复缠绕默认值','Reset braid'),()=>{win.braid.reset();renderStudio()})}else if(win.traverse.state.on){create(host,'button',tr('恢复穿行默认值','Reset traverse'),()=>{win.traverse.reset();renderStudio()})}else if(win.billow.state.on){
 create(host,'button',tr('恢复轻纱默认值','Reset billow'),()=>{for(let [,r] of rows){r.value=r.dataset.initial;r.oninput()}renderStudio()})
 }else{rows.unshift(['运动预设',find('#bank')]);section('#spring,#standby');action('save');action('reset')}
 }
 if(groupId===1)section('#switches,#dynamics')
 if(groupId===2){rows.push(...use('色彩'));section('#binding')}
 if(groupId===3){
 rows.push(...use('滤镜'))
 if(!win.billow.state.on){add('特效总量',find('#mix'))
 if((deskMode||adv.checked)){
 const compare=create(extra,'button',tr('按住看原图','Hold to compare'))
 const dry=on=>win.dispatchEvent(new win.KeyboardEvent(on?'keydown':'keyup',{code:'KeyV'}))
 compare.onpointerdown=e=>{compare.setPointerCapture(e.pointerId);dry(true)}
 compare.onlostpointercapture=()=>dry(false)
 section('#linkFX,#fxReset,#lanes')
 }else{
 create(host,'strong',port().effectName()+' · '+tr('参数','Parameters'))
 rows.unshift(...use('特效').slice(1))}
 }
 }
 if(groupId===4){for(let [n,k] of [['绘制方式','backend'],['渲染长边','res'],['帧率上限','fps']])add(n,find('#'+k));action('safe');section('#timing')}
 }else if(engine===1){
 if(groupId===4){add('模拟精度',find('[data-config=SIM_RESOLUTION]'));add('染料精度',find('[data-config=DYE_RESOLUTION]'))}
 else if(groupId===3){
 add('艺术滤镜',list('#filters button[data-filter]'));add('滤镜强度',find('[data-config=FILTER_STRENGTH]'))
 add('空间',list('#post-fx button[data-post]'));add('空间强度',find('[data-config=POST_STRENGTH]'))
 }else rows.push(...use(groupId===2?'色彩':group))
 if((deskMode||adv.checked)){
 for(let r of list('[data-config]'))if(rows.some(x=>x[1]===r)||['MIC_GAIN','FLOW_SPEED','EXPOSURE','CONTRAST','SIM_RESOLUTION','DYE_RESOLUTION','SPLAT_RADIUS','CURL','DENSITY_DISSIPATION','VELOCITY_DISSIPATION'].includes(r.dataset.config))skip.add(r.closest('.ctrl')||r)
 skip.add(find('#bg-import').closest('.ctrl'))
 const sections=list('.panel-body section')
 for(let i of [[6],[2,3,4,5],[1],[],[]][groupId])copy(extra,sections[i],true)
 if(groupId===0)action('reset-settings')
 }
 }else{
 if(groupId===4){
 const scale=doc.createElement('select')
 for(const v of [1,.85,.7,.5])scale.add(new win.Option(v*100+'%',String(v),false,v===(win.stageScale||1)))
 scale.onchange=()=>{win.stageScale=Number(scale.value);win.dispatchEvent(new win.Event('resize'))}
 add('渲染精度',scale)
 }else rows.push(...use(groupId===3?'强度':group))
 if(groupId===0){action('auto');action('reset')}
 
 if(groupId===3){
 const menu=port().strips()[1][1];const sel=doc.createElement('select')
 menu.forEach(([n,on,f],i)=>sel.add(new win.Option(n,String(i),false,on)))
 sel.onchange=()=>menu[sel.selectedIndex][2]();add('滤镜',sel)
 const r=doc.createElement('input');r.type='range';r.min=0;r.max=100;r.value=port().strength(1,1);r.oninput=()=>port().strength(1,1,+r.value);add('滤镜强度',r)
 }
 }
 if(groupId===4&&(engine===1||engine===2)){
 const cap=doc.createElement('select')
 for(const n of [0,24,30,50,60])cap.add(new win.Option(n?n+' FPS':tr('跟随屏幕','Display rate'),String(n),false,win.stageCap===n))
 cap.onchange=()=>{win.stageCap=+cap.value}
 add('帧率上限',cap)
 }
 if(groupId===1){const src=create(host,'button',tr('音源与噪声设置','Source & noise'),()=>$('#audioBtn').click());src.className='sourceLink'}
 for(const row of rows){
 if(engine===0&&row[0]==='配色方案'){paletteCards(host,row[1]);continue}
 range(host,row,group)
 if(engine===0&&['流速','风速','缠绕速度','推进速度'].includes(row[0]))tempoSwitch(host.lastElementChild)
 }

 if(engine===1&&(groupId===2||groupId===3))fluidTools(host,win,groupId,adv.checked||deskMode)
 if(engine===0&&groupId===2)inkEditor(host)
 if(lang==='en')for(const opt of drawer.querySelectorAll('option'))opt.text=translations[opt.text]||opt.text
 if(groupId===4&&!deskMode)create(host,'button',tr('打开输出窗口','Open output'),()=>$('#outBtn').click())
 if((deskMode||adv.checked)&&!extra.querySelector('button,input,select'))extra.replaceChildren();if(!deskMode&&adv.checked&&!extra.children.length)create(extra,'small',tr('本页已显示全部参数','All controls shown'))
}


function tempoSwitch(item){
 const head=item.querySelector('label')
 const b=create(item,'button','BPM',()=>{
  const state=port().tempoState(b.getAttribute('aria-pressed')!=='true')
  b.setAttribute('aria-pressed',state.on)
 })
 b.id='tempoToggle'
 b.title=port().current()==='silk'?tr('跟随节拍调整拉扯间隔和回弹速度','Sync pull spacing and rebound to tempo'):tr('跟随节拍 · 120 BPM 为基础流速','Follow tempo · base speed at 120 BPM')
 b.setAttribute('aria-label',b.title)
 b.setAttribute('aria-pressed',port().tempoState().on)
 const value=create(b,'span',port().tempoState().scale.toFixed(2)+'×');value.id='tempoRatio'
 head.after(b);item.classList.add('speedRow')
}
function paletteCards(host,buttons){
 create(host,'strong',tr('配色方案','Palette'))
 const grid=create(host,'div');grid.className='palettes'
 const cards=buttons.map((ref,i)=>{
 const b=create(grid,'button','',()=>{ref.click();renderStudio()})
 create(b,'i');create(b,'span',tr(ref.textContent,['White','Analog','Duo','Spectrum'][i]))
 return b
 })
 const sync=()=>{cards.forEach((b,i)=>{
 const bg=buttons[i].firstChild.style.background
 if(b.firstChild.style.background!==bg)b.firstChild.style.background=bg
 b.setAttribute('aria-pressed',buttons[i].getAttribute('aria-pressed'))
 })}
 sync();tracks.push(sync)
}
function inkEditor(host){
 const p=port().palette()
 if(!p.mode)return
 const full=p.mode===3
 const top=create(host,'div');top.className='inkTop'
 create(top,'strong',tr('频段颜色','Band colors'))
 const reset=full&&create(top,'button',tr('还原七色','Reset colors'),()=>{port().setInk(-1,null);renderStudio()})
 const grid=create(host,'div');grid.className='inkGrid'
 const chips=(full?[0,1,2,3,4,5,6]:[0,3,6]).map(i=>{
 const label=create(grid,'div')
 const name=tr(['超低','低频','中低','中频','中高','高频','极高'][i],['Sub','Low','Lo mid','Mid','Hi mid','High','Air'][i])
 const chip=create(label,full?'input':'i')
 if(full){
 chip.type='color';chip.setAttribute('aria-label',name)
 chip.oninput=()=>{port().setInk(i,chip.value);for(const f of tracks)f()}
 chip.onchange=()=>{if(deskMode)renderStudio()}
 chip.ondblclick=()=>{port().setInk(i,null);renderStudio()}
 }
 create(label,'span',name)
 return {chip,i}
 })
 function sync(){
 const data=port().palette()
 if(reset)reset.disabled=!data.custom.some(Boolean)
 for(const {chip,i} of chips){
 if(full){if(chip.value!==data.hex[i])chip.value=data.hex[i];chip.title=data.hex[i];chip.classList.toggle('fixedInk',!!data.custom[i])}
 else chip.style.background=data.hex[i]
 }
 }
 tracks.push(sync);sync()
 if(full)create(host,'small',tr('自选颜色固定，色相仅调整其余频段。','Hue shifts only the unedited bands.'))
}


function fluidTools(host,win,id,advanced){
 const p=win.stagePort,doc=win.document,state=p.lens()
 const text=(zh,en)=>tr(zh,en)
 function menu(k,label,items){
  const s=doc.createElement('select')
  items.forEach((name,i)=>s.add(new win.Option(name,i,false,state[k]===i)))
  s.onchange=()=>p.lensSet(k,s.selectedIndex,true)
  range(host,[label,s],'')
  host.lastElementChild.dataset.lens=k
 }
 const controls={}
 function slider(k,label,unit='%'){
  const el=doc.createElement('input'),[a,b]=p.lensLimits[k]
  el.type='range';el.step=a%1||k==="COOL" ? .1 : 1;el.min=a;el.max=b;el.value=state[k];el.dataset.initial=win.fluidDefaults[k];el.dataset.suffix=unit
  el.oninput=()=>{p.lensSet(k,+el.value,false);for(const key in controls)controls[key].value=state[key]}
  el.onchange=()=>p.lensSet(k,+el.value,true)
  controls[k]=el
  range(host,[label,el],'')
  host.lastElementChild.dataset.lens=k
 }
 const block=()=>{const b=create(host,'div');b.className='lensBlock';return b}
 if(id===2){
  const box=block(),head=create(box,'div');head.className='lensHead'
  create(head,'strong',text('图片','Image'))
  const status=create(head,'small')
  const bar=create(box,'div');bar.className='lensButtons'
  const button=(key,zh,en)=>create(bar,'button',text(zh,en),()=>{doc.getElementById(key).click();if(key==='bg-extract')renderStudio()})
  button('bg-import','导入图片','Import image')
  const extract=button('bg-extract','提取七频段颜色','Extract colors'),clear=button('bg-clear','清除','Clear')
  const refresh=()=>{
   const src=p.photo()
   extract.disabled=clear.disabled=!src
   status.textContent=src?src.width+' × '+src.height:text('未导入','No image')
  }
  refresh();win.onPhotoUpdate=()=>{if(box.isConnected)refresh()}
  menu('PHOTO_ON',text('图片用途','Image use'),[text('仅取色','Palette only'),text('持续流体背景','Fluid backdrop'),text('开场溶解','Dissolve intro'),text('静态背景','Static backdrop')])
  if(state.PHOTO_ON===2){
   const pane=block(),label=create(pane,'small'),actions=create(pane,'div')
   actions.className='lensButtons'
   const launch=create(actions,'button',text('预演 / 立即开始','Preview / Start'),()=>p.playTitle())
   const reset=create(actions,'button',text('重置开场','Reset intro'),()=>p.resetTitle())
   win.introControls=()=>{
    if(!pane.isConnected)return
    const s=p.showState(),ready=!!p.photo()
    launch.disabled=reset.disabled=!ready
    label.textContent=!ready?text('请先导入图片','Import an image first'):({
     armed:text('等待音乐 · 自动触发一次','Waiting for music · one shot'),
     playing:text('开场转场中','Dissolving title'),done:text('已结束 · 重置后再次待命','Finished · reset to arm')
    })[s.phase]||''
   }
   win.introControls()
   slider('INTRO_TIME',text('开场溶解时间','Intro duration'),' s')
   slider('WARP',text('笔画流动','Ink motion'))
   slider('FX_TIME',text('特效渐入','FX fade'),' s')
   slider('TRIGGER',text('开场触发电平','Intro trigger'))
   create(pane,'small',text('默认保留七频段配色。预演后请重置，现场有持续收音时请留意触发电平。','Palette retained. Reset after preview. Check the input threshold.'))
  }


  if(state.PHOTO_ON)menu('PHOTO_FIT',text('屏幕适配','Image fit'),[text('拉伸铺满','Stretch'),text('等比铺满','Cover')])
  return
 }
 if(id===9){
 if(!p.prismSelected())return
 const yes=[text('关闭','Off'),text('开启','On')]
 const sec=(k,zh,en)=>slider(k,text(zh,en),' s')
 const card=block()
 const row=create(card,'div');row.className='lensHead'
 create(row,'strong',text('音乐调度','Sequencer'))
 const toggle=create(row,'button','',()=>{p.changeAuto(!state.AUTO);renderStudio()})
 toggle.className='showToggle';toggle.hidden=true
 const meter=create(card,'small')
 const graph=id!==9&&state.AUTO&&(state.DRIVE===0||state.DRIVE===3)?create(card,'canvas'):null
 if(graph){graph.className='dynamicTrace';graph.width=600;graph.height=114}
 win.showControls=()=>{
  if(!card.isConnected||!card.offsetWidth)return
  const s=p.showState()
  toggle.textContent=yes[+!!state.AUTO];toggle.setAttribute('aria-pressed',String(!!state.AUTO))
  meter.textContent=(state.AUTO&&state.DRIVE===0?[text('原画 ','Original '),text('交织 ','Weave '),text('棱镜 ','Prism ')][s.act]:p.facet()?text('交织 ','Weave '):text('当前棱镜 ','Prism '))+Math.round(s.value*s.fx)+'% · '+(state.AUTO?(s.waiting?text('等待稳定节拍','Waiting for beat'):text('能量 ','Energy ')+Math.round((state.DRIVE===0?s.drive:s.level)*100)+'%'):text('手动','Manual'))
  if(graph&&state.AUTO){
   const g=graph.getContext('2d'),b=(state.SENS-50)*.004
   const high=Math.max(.05,Math.min(.99,state.HIGH/100-b)),low=Math.max(.01,Math.min(high-.01,state.LOW/100-b))
   g.clearRect(0,0,600,114)
   for(const [y,c] of [[high,'#b3546d'],[low,'#238a83']]){
    g.fillStyle=c;g.fillRect(0,(1-y)*110,600,2)
   }
   g.strokeStyle='#393878';g.lineWidth=3;g.beginPath()
   s.curve.forEach((v,i)=>g.lineTo(598-(s.curve.length-i-1)*3.75,110*(1-v)+2));g.stroke()
   const label=s.duration&&state.DRIVE===0?text('变形中','Morphing'):s.duration?(s.target>s.from?text('渐入','In'):text('渐出','Out')):s.cooling>0?text('冷却 ','Rest ')+s.cooling.toFixed(1)+'s':s.high?text('保持 ','Hold ')+Math.floor(s.held)+'s':text('待命','Ready')
   meter.textContent+=' · '+label
   graph.title=text('进入 ','Enter ')+Math.round(high*100)+'% / '+text('退出 ','Exit ')+Math.round(low*100)+'%'
  }
 }
 win.showControls()
 if(state.AUTO){
 menu('DRIVE',text('切换依据','Trigger'),[text('三段音乐动态','Three stages'),text('节拍周期 · 4/4','Bars · 4/4'),text('时间循环','Timer'),text('单效果动态','Single effect')])
 menu('SHAPE',text('过渡方式','Transition'),[text('光学叠化','Crossfade'),text('空间展开','Radial reveal')])
 if(state.DRIVE===1)slider('BARS',text('间隔小节','Bars per switch'),'')
 if(state.DRIVE===2)sec('CYCLE','切换间隔','Interval')
 slider('MIN_FX',text('最低强度','Minimum'));slider('MAX_FX',text('最高强度','Maximum'))
 sec('UP','渐入时间','Fade in');sec('DOWN','渐出时间','Fade out');sec('HOLD','最短保持','Minimum hold')
 if((state.DRIVE===0||state.DRIVE===3)){
 slider('SENS',text('触发灵敏度','Sensitivity'))
 slider('PACE',text('切换频繁度','Switch frequency'))
 sec('LIMIT','最长保持','Maximum hold')
 sec('COOL','退出后冷却','Cooldown')
 }
 if(advanced&&(state.DRIVE===0||state.DRIVE===3)){
 slider('HIGH',text('进入阈值','High threshold'));slider('LOW',text('退出阈值','Low threshold'))
 sec('LOUD','持续强音','Loud duration');sec('QUIET','持续弱音','Quiet duration')
 }
 }

 return
 }
 if(!p.prismSelected())return
 if(p.facet()){
 menu('D_SHAPE',text('镜面形态','Shape'),[text('自动交织','Alternate'),text('平行','Parallel'),text('菱形','Diamond')])
 menu('D_MODE',text('音乐驱动','Music drive'),[text('固定','Fixed'),'BPM',text('低频','Bass'),text('混合','Hybrid')])
 slider('D_COUNT',text('镜面数量','Panel count'),'')
 slider('D_SPIN',text('旋转速度','Rotation'),'°/s')
 slider('D_PUSH',text('推进强度','Depth'))
 slider('D_VIEW',text('独立取景','Full image'))
 if(advanced){
  menu('D_PATH',text('开合路径','Path'),[text('连续交织','Forward'),text('往返开合','Return')])
  slider('D_ANGLE',text('起始角度','Orientation'),'°')
  const dual=block(),caption=create(dual,'div')
  const pair=create(dual,'div')
  pair.style.cssText='display:grid;align-items:center;height:30px'
  const bounds=['D_MIN','D_MAX'].map(k=>{
   const input=create(pair,'input')
   input.type='range';input.min=1;input.max=32;input.value=state[k];input.dataset.initial=win.fluidDefaults[k]
   input.className='weaveHandle'
   input.setAttribute('aria-label',k==='D_MIN'?text('最少面数','Minimum panels'):text('最多面数','Maximum panels'))
   input.oninput=()=>{input.value=k==='D_MIN'?Math.min(+input.value,state.D_MAX):Math.max(+input.value,state.D_MIN);p.lensSet(k,+input.value,false);label()}
   input.onchange=()=>p.lensSet(k,+input.value,true)
   return input
  })
  function label(){
   caption.textContent=text('自动面数范围　','Panel range  ')+state.D_MIN+' – '+state.D_MAX
   bounds[0].style.zIndex=state.D_MAX===32&&state.D_MIN===32?'2':'0'
   pair.style.background='linear-gradient(#75aaa9,#75aaa9) center/100% 3px no-repeat'
  }
  label()
  const sel=doc.createElement('select')
  for(let i=1;i<=4;i++)sel.add(new win.Option(i+text(' 小节',i===1?' bar':' bars'),i,false,i===state.D_BARS))
  sel.onchange=()=>p.lensSet('D_BARS',+sel.value,true)
  range(host,[text('切换周期','Interval'),sel],'')
  slider('D_ELASTIC',text('低频弹性','Elasticity'))
 }

 create(block(),'button',text('重置交织','Reset weave'),()=>{p.lensReset();renderStudio()})
 return
 }
 menu('P_MODE',text('旋转模式','Rotation'),[text('自动旋转','Auto'),text('手动角度','Manual'),text('BPM 同步','BPM sync')])
 if(state.P_MODE!==1)slider('P_SPEED',text('旋转速度','Speed'))
 else slider('P_ANGLE',text('手动角度','Angle'),'°')
 slider('P_RANGE',text('采样范围','Sample range'))
 if(advanced){
  const box=block()
  create(box,'small',text('拖动取色中心 · 仅控制端可见','Drag the sample center · controls only'))
  const c=create(box,'canvas');c.width=256;c.height=144;c.className='sampleWindow'
  c.setAttribute('aria-label',text('棱镜取色预览','Prism sampling preview'))
  slider('P_X',text('采样中心 X','Center X'));slider('P_Y',text('采样中心 Y','Center Y'))
  const move=e=>{
   const r=c.getBoundingClientRect()
   controls.P_X.value=Math.round((e.clientX-r.left)/r.width*100)
   controls.P_Y.value=Math.round((r.bottom-e.clientY)/r.height*100)
   controls.P_X.oninput();controls.P_Y.oninput();for(const f of tracks)f()
  }
  c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);move(e)}
  c.onpointermove=e=>{if(c.hasPointerCapture(e.pointerId))move(e)}
  c.onlostpointercapture=()=>controls.P_X.onchange()
  p.preview(c)
  slider('P_COUNT',text('对称组数','Symmetry pairs'),'')
  slider('P_REPEAT',text('径向重复','Radial repeat'))
  slider('P_RGB',text('色散强度','Dispersion'))
  if(state.P_MODE!==1)slider('P_ANGLE',text('初始角度','Angle offset'),'°')
 }
 create(block(),'button',text('恢复原版棱镜','Restore original prism'),()=>{p.lensReset();renderStudio()})
}


let autoFocus=''
function autoCenter(host,win){
 const m=win.fluidMotor,o=m.opts,t=tr
 const root=create(host,'div');root.id='autoCenter'
 const updates=[]
 const row=(parent,cls='')=>{const r=create(parent,'div');r.className='acRow '+cls;return r}
 const pill=(r,name,on,fn)=>{const b=create(r,'button',name,fn);b.className='acPill';b.setAttribute('aria-pressed',String(on));return b}
 const repaint=()=>{m.save();renderStudio()}
 const toggle=(r,key,name)=>{const b=pill(r,name,o[key],()=>{m.toggle(key,!o[key]);repaint()});b.dataset.toggle=key;return b}
 const top=row(root,'acMaster')
 create(top,'strong',t('自动化总控','Automation'))
 toggle(top,'on',o.on?t('运行中','Running'):t('已暂停','Paused'))
 const drawCurve=energyChart(root,m,win);updates.push(drawCurve)
 const modes=row(root,'acModes')
 ;[t('克制','Subtle'),t('均衡','Balanced'),t('活跃','Vivid'),t('自定义','Custom')].forEach((n,i)=>pill(modes,n,o.preset===i,()=>{
  if(i<3){
   const [deg,f1,f2,v1,v2]=[[55,82,112,76,110],[360,65,150,55,145],[360,45,210,35,190]][i]
   o.ranges={curl:[0,[8,18,32][i]],fadeRate:[f1,[115,145,175][i]],breath:[[75,45,25][i],[115,150,195][i]],pulse:[[70,40,20][i],[120,155,210][i]],hue:[0,deg],flow:[f1,f2],ink:[v1,v2],filter:[20,[65,100,155][i]]}
   o.mode=[1,0,2][i];o.bars=[8,4,2][i];m.lock={}
  }
  o.preset=i;repaint()
 }))
 const labels=[t('原画','Original'),t('交织','Weave'),t('棱镜','Prism')]
 const setCustom=()=>{o.preset=3;m.save();[...modes.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===3)))}
 const choose=(r,items,current,fn)=>{
  const s=create(r,'select');items.forEach((n,i)=>s.add(new Option(n,i,false,i===current)))
  s.onchange=()=>{fn(s.selectedIndex);setCustom()}
 }
 const fx={Firework:'爆裂',Thud:'重击',InkDrop:'重墨',Swell:'涌动',Rain:'粒子雨',Crack:'裂响',Shockwave:'冲击波',Pluck:'拨弦',Aurora:'极光帘',Spark:'火花',Sizzle:'嘶鸣',Lattice:'点阵',Mist:'雾气'}
 for(const [key,name,col] of [['hue',t('色相','Hue'),'#af74dd'],['flow',t('流速','Flow'),'#407add'],['ink',t('墨水量','Ink'),'#13a995'],['curl',t('涡流','Vortex'),'#5b92d4'],['fadeRate',t('染料消散','Dye fade'),'#24aeac'],['breath',t('呼吸','Breath'),'#a38ada'],['pulse',t('脉冲','Pulse'),'#e88372'],['voice',t('人声配色','Vocal color'),'#cf8341'],['optics',t('空间','Space'),'#ff9057'],['filter',t('滤镜','Filter'),'#da6ea7'],['bands',t('七频段','Bands'),'#7390b4']]){
  const box=create(root,'div');box.className='acBox';box.style.setProperty('--ac',col)
  const head=row(box),expanded=autoFocus===key
  const keyBtn=create(head,'button',name,()=>{autoFocus=expanded?'':key;renderEditor()});keyBtn.className='acKey';keyBtn.setAttribute('aria-expanded',expanded)
  const value=create(head,'small')
  if(key==='voice'){
   const list=[t('独立','Independent'),t('跟随色相','Follow hue'),t('画面对比','Contrast')]
   choose(head,list,o.voice,i=>{o.voice=i;m.contrast=null})
   if(expanded)create(box,'small',t('独立保留人声选色，跟随同步全局色相，对比根据画面主色取互补色。人声墨量独立。','Keep vocal color, follow hue, or contrast with the image. Vocal ink stays independent.'))
   continue
  }
  toggle(head,key,o[key]?t('开启','On'):t('关闭','Off'))
  updates.push(()=>{value.textContent=o.on&&o[key]&&win.performance.now()<m.touch[key]&&!m.lock[key]?t('手动接管','Touch'):key==='optics'?labels[m.trail.at(-1)??0]:key==='bands'?m.active()?o.mask.filter(Boolean).length+' / 7':t('限分频场景','Bands scene only'):key==='hue'?Math.round(((m.hue%1+1)%1)*360)+'°':key==='curl'?'+'+m.curl.toFixed(1):m[key].toFixed(2)+'×'})
  if(!expanded)continue
  if(key==='optics'){
   if(o.on&&o.optics)fluidTools(box,win,9,adv.checked||deskMode)
   else create(box,'small',t('开启总控与空间后设置切换规则。','Enable automation and space to edit transitions.'))
   continue
  }
  if(key==='bands'){
   create(box,'small',t('每个乐句只轮换一个活跃频段。取消勾选可保留手动特效。','One active band per phrase. Uncheck to keep its manual effect.'))
   o.mask.forEach((v,i)=>{
    const line=create(box,'label');line.className='acRow acBandChoice'
    const input=create(line,'input');input.type='checkbox';input.checked=v
    input.onchange=()=>{o.mask[i]=input.checked;m.save()}
    const label=t(['超低频','低频','中低频','中频','中高频','高频','极高频'][i],['Sub','Bass','Low mid','Mid','Presence','High','Air'][i])
    input.setAttribute('aria-label',label);create(line,'span',label)
    const state=create(line,'small');updates.push(()=>{const n=m.names()[i];state.textContent=t(fx[n]||n,n)})
   })
  }
  if(key==='filter'){
   choose(row(box),[t('当前滤镜','Current filter'),t('五种轮换 · 每两乐句','Cycle five every two phrases')],+!!o.cycle,i=>{o.cycle=!!i})
   const l=create(box,'small')
   updates.push(()=>{l.textContent=t('当前 ','Now ')+t(({DREAM:'柔梦',GRAIN:'颗粒',POP:'波普',NONE:'原图',ASCII:'字符',RIPPLE:'水纹'})[m.view]||'原图',m.view||'None')})
  }
  if(key==='hue')choose(row(box),[t('单向漂移','Drift'),t('呼吸往复','Breathe'),t('乐句换色','Phrase'),t('能量演进','Energy')],o.mode,v=>o.mode=v)
  if(key==='hue'||key==='bands'||key==='filter'){
   const line=row(box);create(line,'small',t('共用乐句长度','Phrase length'))
   choose(line,[2,4,8,16].map(x=>x+t(' 小节',' bars')),[2,4,8,16].indexOf(o.bars),i=>o.bars=[2,4,8,16][i])
  }
  if(key==='bands')continue
  const endpoints=row(box),label=create(endpoints,'small')
  pill(endpoints,m.lock[key]?t('解锁','Unlock'):t('锁定','Lock'),!!m.lock[key],()=>{m.lock[key]=!m.lock[key];renderEditor()})
  const rail=create(box,'div');rail.className='acRail';rail.title=t('拖动两端设置范围，双击恢复默认区间。','Drag the ends to set the range. Double-click to reset.')
  const dot=create(rail,'i'),a=o.ranges[key],max=key==='hue'?360:key==='curl'?50:220
  rail.resetBoth=()=>{o.ranges[key]=({curl:[0,18],fadeRate:[65,145],breath:[45,150],pulse:[40,155],hue:[0,360],flow:[65,150],ink:[55,145],filter:[20,100]})[key];setCustom();renderEditor()}
  const paint=()=>{
   label.textContent=a.map(v=>key==='hue'?v+'°':key==='curl'?'+'+v:(v/100).toFixed(2)+'×').join(' – ')
   rail.style.setProperty('--lo',100*a[0]/max+'%');rail.style.setProperty('--hi',100*a[1]/max+'%')
  }
  for(let i=0;i<2;i++){
   const r=create(rail,'input');r.type='range';r.min=0;r.max=max;r.value=a[i];r.setAttribute('aria-label',name+(i?t('上限',' max'):t('下限',' min')))
   r.oninput=()=>{a[i]=i?Math.max(a[0]+5,+r.value):Math.min(a[1]-5,+r.value);r.value=a[i];paint()}
   r.onchange=setCustom
  }
  paint()
  updates.push(()=>dot.style.left=Math.min(100,key==='hue'?((m.hue%1+1)%1)*100:key==='curl'?m.curl*100/max:m[key]*10000/max)+'%')
  create(box,'small',({curl:t('低频与能量在手动值上增加涡流，最高 50。','Bass and energy add up to a total of 50.'),fadeRate:t('能量和画面亮度越高，染料消散越快。','Energy and brightness speed up fading.'),breath:t('持续能量调节呼吸幅度，沿用节拍和静音门限。','Sustained energy scales gated breathing.'),pulse:t('起音和能量调节节拍脉冲，保留静音门限。','Attacks and energy scale gated pulses.'),hue:t('相对手动配色旋转，保留频段色差。','Offset from your manual palette.'),ink:t('依据能量和画面亮度调整新注入量。','New ink follows energy and frame brightness.'),flow:t('BPM 与持续能量共同调节基础流速。','Tempo and energy scale base speed.'),filter:t('跟随能量调节所选滤镜，原图不受影响。','Modulates the selected filter only.')})[key])
 }
 create(root,'small',t('手动调整基础参数后暂停跟随 6 秒。','Manual edits suspend modulation for 6s.'))
 win.autoReadout=()=>{if(root.isConnected)updates.forEach(fn=>fn())};win.autoReadout()
}

function energyChart(root,m,w){
 const box=create(root,'div');box.className='energy191'
 const head=create(box,'div'),num=create(head,'b'),bpm=create(head,'small')
 const c=create(box,'canvas');c.width=800;c.height=206
 const g=c.getContext('2d')
 const caption=create(box,'div')
 const labels=[tr('输入能量','Input'),tr('调度','Drive'),tr('低频','Bass')]
 const colors=['#237d82','#7c56cb','#cb7437']
 labels.forEach((name,i)=>{create(caption,'span','● '+name).style.color=colors[i]})
 const timing=create(caption,'small','−30 s')
 const status=create(box,'div');status.className='stage193'
 const excitation=create(box,'small');excitation.style.cssText='display:block;margin-top:5px;color:#526590'
 const stage=create(status,'b'),detail=create(status,'small'),bar=create(box,'progress')
 bar.max=1;bar.setAttribute('aria-label',tr('当前阶段进度','Stage progress'))
 let cursor=null
 c.onpointermove=e=>{const b=c.getBoundingClientRect();cursor=Math.max(0,Math.min(119,Math.round(((e.clientX-b.left)*800/b.width-9)/6)));draw()}
 c.onpointerleave=()=>{cursor=null;draw()}
 function draw(){
  const rows=m.trace.slice(-120),a=rows.at(-1),s=w.stagePort.lens(),p=w.stagePort.showState()
  const ix=cursor===null?119:cursor,r=rows[ix-120+rows.length]
  num.textContent=tr('调度能量 ','Drive ')+Math.round((r?.[1]??a?.[1]??0)*100)+'%'
  bpm.textContent=(r?.[3]?Math.round(r[3]):'—')+' BPM · '+(cursor===null?tr('实时','Live'):'−'+((119-ix)*.25).toFixed(2)+' s')
  const bias=(s.SENS-50)*.004,hi=Math.max(.05,Math.min(.99,s.HIGH/100-bias)),lo=Math.max(.01,Math.min(hi-.01,s.LOW/100-bias))
  const tri=s.DRIVE===0,b=p.balance||{},age=(tri?b.age:p.held)||0,active=tri?!!p.act:p.high
  const rate=2**((50-s.PACE)/50),loud=s.LOUD*rate,quiet=s.QUIET*rate
  const now=[tr('原画','Original'),tr('交织','Weave'),tr('棱镜','Prism')][m.trail.at(-1)??0]
  const show=(name,v=0,total=0,unit='s')=>{
   stage.textContent=now+' · '+name
   bar.hidden=!total;bar.style.display=total?'block':'none';bar.value=total?Math.max(0,Math.min(1,v/total)):0
   detail.textContent=total?Math.min(v||0,total).toFixed(1)+' / '+total.toFixed(1)+' '+unit:''
  }
  const down=tri?b.quiet:p.below
  excitation.textContent=''
  if(m.opts.on&&m.opts.optics&&s.AUTO&&(tri||s.DRIVE===3)&&!m.resetHue&&!p.duration){
   const fmt=(v,max)=>Math.min(v||0,max).toFixed(1)+' / '+max.toFixed(1)+' s'
   const ready=tri?tr('蓄能 ','Build ')+fmt(p.build,loud)+' · ':''
   excitation.textContent=active&&down>0?tr('回落判定 ','Release ')+fmt(down,quiet):ready+tr('强能激发 ','High ')+fmt(p.above,loud)
   if(active&&s.DRIVE===3&&!down)excitation.textContent=tr('回落判定 ','Release ')+fmt(0,quiet)
  }
  if(!m.opts.on||!m.opts.optics||!s.AUTO)show(tr('手动','Manual'))
  else if(p.duration>0)show(tr('变形中','Transition'),p.time,p.duration)
  else if(p.waiting&&s.DRIVE===1)show(tr('等待稳定节拍','Waiting for beat'))
  else if(s.DRIVE===1)show(tr('小节计数','Counting'),p.bars,s.BARS,tr('小节','bars'))
  else if(s.DRIVE===2)show(tr('循环','Cycle'),age,s.CYCLE)
  else if(m.resetHue)show(tr('静音待命','Silent'))
  else if(age<(tri||active?s.HOLD:s.COOL))show(tri||active?tr('最短保持','Hold'):tr('冷却','Cooldown'),age,tri||active?s.HOLD:s.COOL)
  else if(active&&down>0)show(tr('能量回落','Releasing'),down,quiet)
  else if(active)show(age>=s.LIMIT-Math.min(4,s.LIMIT*.17)&&tri?tr('等待重拍或到时退出','Beat or timeout'):tr('保持中','Holding'),age,s.LIMIT)
  else if(p.above>=loud)show(tr('已蓄满 · 等待调度','Charged · pending'))
  else if(p.above>0)show(tr('强能激发','High energy'),p.above,loud)
  else if(tri&&p.build>0)show(p.build>=loud?tr('已蓄能 · 等待调度','Ready · pending'):tr('持续蓄能','Building'),p.build,loud)
  else show(tr('等待能量','Waiting for energy'),tri?p.drive:p.level,tri?lo+.32*(hi-lo):hi,'')
  if(stage.textContent.endsWith(tr('能量回落','Releasing')))excitation.textContent=''
  if(stage.textContent.includes(tr('等待能量','Waiting for energy')))detail.textContent=Math.round(100*(tri?p.drive:p.level)||0)+'% / '+Math.round(100*(tri?lo+.32*(hi-lo):hi))+'%'
  const y=v=>190-174*Math.min(1,Math.max(0,v||0))
  g.clearRect(0,0,800,206);g.font='21px system-ui';g.lineWidth=1.5
  for(const x of [9,188,366,545,723]){g.strokeStyle='#33466619';g.beginPath();g.moveTo(x,14);g.lineTo(x,190);g.stroke()}
  for(const [v,col] of [[1,'#617689'],[hi,'#ad507a'],[lo,'#167f79'],[0,'#617689']]){
   g.setLineDash([7,7]);g.strokeStyle=col+'66';g.beginPath();g.moveTo(9,y(v));g.lineTo(723,y(v));g.stroke()
   g.fillStyle=col;g.fillText(Math.round(v*100)+'%',733,y(v)+7)
  }
  g.setLineDash([])
  for(const j of [2,0,1]){
   g.beginPath();rows.forEach((r,i)=>g.lineTo(9+6*(120-rows.length+i),y(r[j])))
   g.lineWidth=j===1?4:2.6;g.strokeStyle=colors[j];g.stroke()
   if(j===1&&rows.length){g.lineTo(723,190);g.lineTo(9+6*(120-rows.length),190);g.fillStyle=colors[j]+'16';g.fill()}
   caption.children[j].textContent='● '+labels[j]+' '+Math.round(100*(r?.[j]??a?.[j]??0))+'%'
  }
  if(r){g.fillStyle='#24375488';g.fillRect(9+6*ix,13,2,178)}
  timing.textContent=tr('30 秒','30 s')
 }
 c.title=tr('最近 30 秒。虚线为进入和退出参考阈值，移动指针查看历史。','Last 30 seconds. Dashed marks indicate high and low thresholds. Hover to inspect.')
 return draw
}
const extraHints191={
 '柔梦':['柔化高光，增加梦幻光晕。','Softens highlights with a luminous haze.'],
 '颗粒':['叠加细小的动态颗粒。','Adds a fine moving grain.'],
 '波普':['用半调网点重新组织色块。','Adds halftone dots to the image.'],
 '字符':['按流体亮度转换成字符。','Maps brightness to glyphs.'],
 '水纹':['像波纹玻璃一样折射流体。','Refracts the fluid like rippled glass.'],
 '原图':['移除滤镜，保留空间。','Remove the filter while keeping optics.'],
 '原画':['退出光学变形，继续显示流体。','Release optical distortion.'],
 '交织':['在平行镜面与旋转菱形间变形。','Morph between strips and rotating diamonds.'],
 '棱镜':['将取景区域折射成放射状镜像。','Fold the sampled area into radial mirrors.'],
 '运动':['调节速度、涡流和墨水消散。','Adjust flow, curl and ink dissipation.'],
 '声音':['查看七频段能量和音频响应。','Inspect band levels and audio response.'],
 '画面':['调整配色、背景和图像。','Edit the palette, background and image.'],
 '特效':['手动选择滤镜和镜面效果。','Pick filters and space manually.'],
 '性能':['调整渲染精度及输出性能。','Tune rendering and output quality.'],
 '锁定':['保持当前自动化倍率或角度。','Hold the current amount or angle.'],
 '解锁':['恢复音乐驱动。','Resume music control.']
}
const hints191={
 motionHub:['设置各轨道的音乐响应和自动切换。','Edit music response and transitions.'],
 inspectorBtn:['展开或收起当前视觉的编辑面板。','Show or hide the editor.'],
 audioBtn:['切换输入设备、增益和降噪。','Change source, gain and noise control.'],
 outBtn:['将当前视觉送到独立输出窗口。','Open a separate projection window.'],
 autoPrism:['快速启停流体自动化总控。','Toggle all enabled fluid tracks.'],
 blackout:['临时遮黑输出，音乐继续运行。','Black out the picture without stopping audio.'],
 full:['切换全屏显示。','Toggle full screen.'],
 advanced:['显示精细参数和触发阈值。','Reveal advanced controls and thresholds.'],
 bankBtn:['浏览并切换场景预设。','Browse scene presets.'],
 foldStudio:['收起左侧编辑栏。','Close the editor.'],
 gain:['调整输入电平。','Adjust input level.'],threshold:['抑制低于阈值的环境声。','Gate signals below this level.'],
 riseTime:['设置声音通过噪声门的速度。','Set noise gate attack.'],fallTime:['调整噪声门关闭所需时间。','Set gate release.'],lowcut:['衰减低频环境噪声。','Reduce low frequency rumble.']
}
const trackTips191={
 hue:['围绕基础配色转动色相，静音后回正。','Rotate the palette and return on silence.'],
 flow:['节拍与持续能量控制流动速度。','Tempo and sustained energy change speed.'],
 ink:['用能量和画面亮度调整注墨量。','Adjust ink by energy and brightness.'],
 optics:['设置原画、交织和棱镜的切换。','Schedule Original, Weave and Prism.'],
 filter:['调节滤镜强度或按乐句轮换。','Modulate intensity or rotate filters.'],
 bands:['每个乐句轮换一个活跃频段。','Change one active band per phrase.'],
 on:['暂停或恢复所有启用的自动化轨道。','Pause or resume enabled tracks.']
}
document.addEventListener('pointerover',e=>{
 if(engine!==1)return
 const el=e.target.closest('button,select,input,.cardHead,[role=button],.acTrail')
 if(!el)return
 const key=el.closest('.acBox')?.querySelector('[data-toggle]')?.dataset.toggle
 const tip=frames[1]?.contentWindow?.fluidTips?.[el.dataset.tip]
 const item=el.closest('.param'),label=el.getAttribute('aria-label')||item?.querySelector('label')?.firstChild?.textContent||el.textContent.trim()
 const hkey=Object.keys(extraHints191).find(k=>k===label||typeof translations!=='undefined'&&translations[k]===label)
 const hint=extraHints191[hkey]||hints191[el.id]||trackTips191[el.dataset.toggle||key]
 const range=el.type==='range'
 let desc=tip?tr(tip[1],tip[0]):hint?tr(...hint):el.matches('.cardHead')?tr('点击折叠或展开此栏。','Collapse or expand this section.'):el.matches('.acTrail')?tr('最近 90 秒的空间分布。','Last 90 seconds of optics.'):el.matches('select')?tr('选择','Select ')+label:el.matches('#direct button')?tr('切换至','Switch to ')+label:el.matches('#panelTabs button,nav button')?tr('打开','Open ')+label:el.matches('.acModes button')?tr('应用自动化范围和乐句长度。','Set automation ranges and phrase length.'):el.title||label
 if(range)desc=(desc||'').split(' · ')[0]+tr(' · 双击恢复默认值',' · Double-click to reset')
 if(desc)el.title=desc
})
document.addEventListener('dblclick',e=>{
 if(engine!==1)return
 const el=e.target,rail=el.closest('.acRail')
 if(rail?.resetBoth){rail.resetBoth();return}
 if(!el.matches('input[type=range]'))return
 const v=el.dataset.initial??el.defaultValue
 if(v===''||!Number.isFinite(+v))return
 e.preventDefault();e.stopPropagation()
 el.value=v
 for(const type of ['input','change'])el.dispatchEvent(new Event(type,{bubbles:true}))
},true)

