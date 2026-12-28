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
 r.disabled=ref.disabled
 function sync(){
 r.value=ref.value;r.style.setProperty('--v',100*(+r.value-ref.min)/(ref.max-ref.min)+'%')
 let suffix=engine===1?'':engine===2&&name==='输入增益'?' dB':name==='线宽'?' px':name==='光栅数量'?' 条':name==='色相'?'°':'%'
 if(group==='特效'&&['起音','释放'].includes(name))suffix=' ms'
 o.textContent=r.disabled?'已关闭':name==='转速倍数'?[.25,.5,1,2,3,4][+r.value]+'×':r.value+suffix
 }
 r.oninput=()=>{if(group==='特效')requestAnimationFrame(directRows);ref.value=r.value;ref.dispatchEvent(new Event('input',{bubbles:true}));for(let update of tracks)update()}
 r.onchange=()=>{ref.dispatchEvent(new Event('change',{bubbles:true}));for(let update of tracks)update()}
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
  create(label,'b',name);create(label,'small',freq+' Hz')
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
 if(deskMode)return renderDesk()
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
 for(let attr of ['min','max','step','placeholder','aria-label','maxlength'])if(src.hasAttribute(attr))node.setAttribute(attr,src.getAttribute(attr))
 if(tag==='select')for(const opt of src.options)node.add(new Option(opt.text,opt.value))
 node.disabled=src.disabled;node.value=src.value
 if(src.type==='checkbox')node.checked=src.checked; if(src.id==='tune-volume'){node.value=player.volume*100;node.disabled=kind!=='file'} if(src.dataset.config==='VOLUME'){node.value=player.volume;node.disabled=kind!=='file'}
 const sync=()=>{if(src.id==='tune-volume')src.value=player.volume*100;if(src.dataset.config==='VOLUME')src.value=player.volume;if(src.type==='range'){node.value=src.value;node.style.setProperty('--v',100*(+node.value-Number(node.min))/(Number(node.max||100)-Number(node.min))+'%')}}
 sync();tracks.push(sync)
 for(const type of ['input','change'])node.addEventListener(type,()=>{
 if(src.id==='tune-volume')player.volume=node.value/100;if(src.dataset.config==='VOLUME')player.volume=Number(node.value);src.value=node.value;if(src.type==='checkbox')src.checked=node.checked
 src.dispatchEvent(new win.Event(type,{bubbles:true}))
 if(type==='change'&&!['text','color'].includes(src.type))renderStudio()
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
 if(groupId===0){section('#spring,#standby');action('save');action('reset')}
 if(groupId===1)section('#switches,#dynamics')
 if(groupId===2){rows.push(...use('色彩'));section('#binding')}
 if(groupId===3){
 rows.push(...use('滤镜'))
 add('特效总量',find('#mix'))
 if((deskMode||adv.checked)){
 const compare=create(extra,'button',tr('按住看原图','Hold to compare'))
 const dry=on=>win.dispatchEvent(new win.KeyboardEvent(on?'keydown':'keyup',{code:'KeyV'}))
 compare.onpointerdown=e=>{compare.setPointerCapture(e.pointerId);dry(true)}
 compare.onlostpointercapture=()=>dry(false)
 section('#linkFX,#fxReset,#lanes')
 }else{
 create(host,'strong',port().effectName()+' · '+tr('参数','Parameters'))
 rows.unshift(...use('特效').slice(1))
 }
 }
 if(groupId===4){for(let [n,k] of [['绘制方式','backend'],['渲染长边','res'],['帧率上限','fps']])add(n,find('#'+k));action('safe');section('#timing')}
 }else if(engine===1){
 if(groupId===4){add('模拟精度',find('[data-config=SIM_RESOLUTION]'));add('染料精度',find('[data-config=DYE_RESOLUTION]'))}
 else if(groupId===3){
 add('艺术滤镜',list('#filters button[data-filter]'));add('滤镜强度',find('[data-config=FILTER_STRENGTH]'))
 add('光效',list('#post-fx button[data-post]'));add('光效强度',find('[data-config=POST_STRENGTH]'))
 }else rows.push(...use(groupId===2?'色彩':group))
 if((deskMode||adv.checked)){
 for(let r of list('[data-config]'))if(rows.some(x=>x[1]===r)||['MIC_GAIN','FLOW_SPEED','EXPOSURE','CONTRAST','SIM_RESOLUTION','DYE_RESOLUTION','SPLAT_RADIUS','CURL','DENSITY_DISSIPATION','VELOCITY_DISSIPATION'].includes(r.dataset.config))skip.add(r.closest('.ctrl')||r)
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
 if(engine===0&&row[0]==='流速')tempoSwitch(host.lastElementChild)
 }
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
 b.title=tr('跟随节拍 · 120 BPM 为基础流速','Follow tempo · base speed at 120 BPM')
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

