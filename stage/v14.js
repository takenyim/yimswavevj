const marks=[
'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8"/>',
'<path d="M2 11v2m4-6v10m4-14v18m4-13v8m4-11v14m4-9v4"/>',
'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M7 4v16M12 4v16M17 4v16M7 5v7m10-7v7" />',
'<path d="M10 17V5l11-2v12M10 9l11-2"/><ellipse cx="6.5" cy="17.5" rx="3.5" ry="3"/><ellipse cx="17.5" cy="15.5" rx="3.5" ry="3"/>']
function drawEntry(){
 const sky=$('.sky')
 let a=''
 for(let j=0;j<32;j++){
 let u=j/32,d=''
 for(let i=0;i<=120;i++){
 const x=i*12,y=330+165*Math.sin(i*.081+u*1.9)+110*Math.sin(i*.043-u*.9)+u*255+56*Math.cos(i*.175+u*3)
 d+=(i?'L':'M')+x+' '+Math.round(y)
 }
 a+='<path opacity="'+(.22+.48*Math.pow(Math.sin(u*5.3),2))+'" d="'+d+'"/>'
 }
 sky.innerHTML='<svg viewBox="0 0 1440 900" preserveAspectRatio="none"><defs><linearGradient id="r"><stop stop-color="#0da8a2"/><stop offset=".31" stop-color="#6188e3"/><stop offset=".55" stop-color="#9f95fb"/><stop offset=".87" stop-color="#f5789c"/><stop offset="1" stop-color="#f89954"/></linearGradient></defs><g stroke="url(#r)" fill="none" stroke-width="1">'+a+'</g></svg>'
}
const translations={'空间':'Space','空间强度':'Space amount','涡流':'Vortex','原画':'Original','交织':'Weave','高级输入设置':'Advanced input','增益匹配 · 5 秒':'Match gain · 5s','还原输入':'Reset input','恢复音频':'Resume audio','开门':'Attack','控制台':'Console','单屏':'Single','输出中':'Live','监看':'Preview','周期性':'Periodicity','人声音高':'Vocal pitch',
 '艺术滤镜':'Filter','滤镜强度':'Filter amount','光效强度':'FX amount','输入增益':'Input gain','节拍灵敏度':'Beat sensitivity','静音等待':'Silence delay','压缩':'Compression','色相偏移':'Hue shift','饱和度':'Saturation','曝光':'Exposure','对比度':'Contrast','亮度':'Brightness','色相':'Hue','配色方案':'Palette','色彩弥散':'Color spread','分频响应':'Band response','光栅数量':'Lines','线宽':'Line width','边缘圆润度':'Edge softness','画面响应强度':'Response','上下展开':'Expansion','低频':'Bass','高频':'Treble','中频':'Mids','背景亮度':'Background','背景响应':'BG response','起音':'Attack','释放':'Release','特效总量':'FX mix','音乐响应':'Reactivity','尺度':'Scale','影响范围':'Range','音频响应':'Audio response','余韵':'Decay','冲击':'Impact','全频':'Full range','极光':'Aurora','银白':'Silver','琥珀':'Amber','蓝紫':'Violet','恢复全部默认':'Reset all','保存':'Save','重置':'Reset','跟随屏幕':'Display rate','噪声门':'Noise gate','低切':'Low cut','七段响应':'Seven bands','动态与节拍':'Dynamics & rhythm','着色 · 跟随波纹':'Follow ripples','着色 · 原版渐变':'Original gradient','视觉动态压缩':'Compression','静音收束':'Release to silence','文件音量':'Playback level','按住看原图':'Hold to compare','驱动来源':'Source','触发方式':'Trigger','叠加方式':'Blend','瞬态响应':'Transient response','波形平滑':'Smoothing','文件画面提前':'Playback lead','现场画面延时':'Live delay','还原此段':'Reset band','还原七段':'Reset bands','实时':'Live','收束':'Collapse','自动 · 优先图形加速':'Auto · GPU first','处理器绘制':'CPU','展开 · 柔顺':'Smooth expansion','展开 · 原版':'Original expansion',
 '输出 ↗':'Output ↗','场景预览':'Gallery','音源':'Source','水纹':'Ripple','棱镜':'Prism','高级选项':'Advanced','保存到本机':'Save locally','还原场景':'Reset scene','节奏驱动':'Rhythm','渲染上限':'Quality','折光膜':'Refraction','潮汐线':'Tides','星尘':'Stardust','性能':'Output','高级选项':'Advanced','引擎专用控制':'Engine controls','绘制方式':'Renderer','渲染长边':'Resolution','帧率上限':'FPS cap','模拟精度':'Simulation','染料精度':'Dye resolution','渲染精度':'Render scale','低负载':'Low load',
 '光栅':'Raster','流体':'Fluid','点阵':'Dots','混合':'Hybrid','输入':'Input','音乐':'Music','黑场':'Blackout','全屏':'Fullscreen','设置':'Settings','收起':'Close','预览':'Gallery','场景':'Scenes','滤镜':'Filter','形变':'Shape','光效':'FX','频段':'Bands','运动':'Motion','画面':'Style','特效':'FX','色彩':'Color','声音':'Sound','强度':'Amount','完整设置':'All controls','选择音源':'Source','文件 / 麦克风':'File / Mic','返回画面':'Back','输入设备':'Device','通道':'Channel','增益':'Gain','刷新设备':'Refresh','测底噪':'Calibrate','启用输入':'Enable','断开 MIDI':'Unlink','连接 MIDI':'Link MIDI','选择音乐':'Browse','上一首':'Prev','下一首':'Next','循环':'Loop','共享系统音频':'Share system audio','无声预览　→':'Silent preview →','停止输入':'Stop','独立输入':'Native input','进入演出　→':'Start →','MIDI 设备':'MIDI device','关闭':'Close','高级设置':'Advanced','微澜':'Calm','长涌':'Surge','脉冲':'Pulse','翻卷':'Roll','裂浪':'Break','分频':'Bands','烟雾':'Smoke','水墨':'Ink','彩虹':'Rainbow','漩涡':'Vortex','星云':'Nebula','潮汐':'Tide','随机':'Random','轨道':'Orbit','挤压':'OP','绸带':'Silk','黑胶':'Vinyl','自动':'Auto','原图':'None','磨砂':'Frost','柔梦':'Dream','颗粒':'Grain','暗角':'Vignette','波普':'Pop','字符':'ASCII','矩阵':'Matrix','棱镜':'Prism','波纹玻璃':'Ripple','冰蓝':'Ice','暖金':'Amber','柔焦':'Soft','负片':'Invert','银盐':'Silver','半调':'Halftone','蚀刻':'Etch','磷光':'Phosphor','长曝光':'Exposure','剥离':'Peel','引力场':'Gravity','消隐':'Fade','编织':'Weave','衍射':'Diffract','断层':'Fault','时间切片':'Time slice','颗粒化':'Dust','辉光':'Glow','掠光':'Sweep','景深':'Depth','余晖':'Trail','色散':'Split','流速':'Speed','纵深':'Depth','翻涌':'Swell','弹性':'Spring','运动惯性':'Inertia','两侧黏滞':'Edge hold','弥散':'Diffusion','底鼓':'Kick','贝斯':'Bass','军鼓':'Snare','旋律':'Lead','中高频':'Presence','踩镲':'Hi-hat','镲片':'Cymbal','强度':'Amount','注入半径':'Radius','旋度':'Curl','染料消散':'Dye fade','流速衰减':'Flow fade','盘面尺寸':'Size','转速倍数':'Speed','点阵大小':'Dot size','折光膜':'Prism','潮汐线':'Tidal','星尘':'Dust'}
function localize(root){
 const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n
 while(n=w.nextNode()){
 if(n.parentElement.closest('script,style,svg,option,#trackName,#info,audio'))continue
 const v=n.nodeValue.trim(),other=lang==='en'?translations[v]:Object.keys(translations).find(k=>translations[k]===v)
 if(other&&other!==v)n.nodeValue=n.nodeValue.replace(v,other)
 }
}
function language(v){
 lang=v;remember14('language',v);document.documentElement.lang=tr('zh-CN','en');$('#lang').textContent=tr('EN','中文')
 $('.intro h1').innerHTML=tr('让声音流动<span>．</span>','Sound in motion<span>.</span>')
 $('#subtitle').textContent=tr('选择输入，随时切换画面','Choose a source. Switch visuals anytime.')
 const host=$('.sources');host.replaceChildren()
 names14().forEach((label,i)=>{
 const b=create(host,'button'),key=['mic','line','midi','file'][i]
 b.dataset.type=key;b.classList.toggle('picked',choice===key)
 b.innerHTML='<svg viewBox="0 0 24 24">'+marks[i]+'</svg><b>'+label+'</b><span>'+tr(['环境拾音','声卡 / 调音台','键盘 / 控制器','本地播放列表'][i],['Room audio','Audio interface','Keys / controller','Local playlist'][i])+'</span>'
 b.onclick=()=>chooseInput(key)
 })
 localize(document.body);setLabels();if(started&&typeof renderEditor==='function')renderStudio()
}
const drawTimes=[],bandHistory=new Float32Array(7)
let lastAt=0,lastStat=0,onsetMean=.025,lastBpm=0,drawMode=-1,holdUntil=0
function drawMark(){const t=performance.now();drawTimes.push(t);while(drawTimes.length>1&&t-drawTimes[0]>1250)drawTimes.shift()}
window.noteDraw=drawMark
function resetBeat(){lastHit=0;lastBpm=0;beatTimes=[];onsetMean=.025;bandHistory.fill(0);$('#bpmMark b').textContent='—'}
const waveform=new Float32Array(2048)
function measure(t){
 if(drawMode!==engine){drawMode=engine;drawTimes.length=0}
 if(engine!==3&&frames[engine]?.contentWindow&&!frames[engine].contentWindow.noteDraw)frames[engine].contentWindow.noteDraw=drawMark
 if(t-lastAt<15)return;lastAt=t
 if(physical){
 let r=rms()
 if(floor>0){
 if(r>floor)holdUntil=t+180
 const open=t<holdUntil
 if(open!==gateOpen){gateOpen=open;gate.gain.setTargetAtTime(open?1:0,context.currentTime,open?+$('#riseTime').value/1000:+$('#fallTime').value/1000)}
 }
 watchInput(t,r);if(!panel.hidden)$('#meter div').style.width=Math.min(100,r*400)+'%'
 }
 let peak=0,flux=0
 if(feed){
 analyser.getByteFrequencyData(bins)
 for(let j=0;j<7;j++){
 let sq=0
 for(let k=edges[j];k<edges[j+1];k++)sq+=bins[k]**2
 let b=Math.sqrt(sq/Math.max(1,edges[j+1]-edges[j]))/255
 peak=Math.max(b,peak);flux+=Math.max(0,b-bandHistory[j])*(j<3?1:.46);bandHistory[j]=b
 }
 onsetMean+=.05*(flux-onsetMean)
 if(peak>.12&&flux>Math.max(.07,onsetMean*2.05)&&t-lastHit>245){
 if(lastHit&&t-lastHit<1450){beatTimes.push(t-lastHit);if(beatTimes.length>16)beatTimes.shift()}
 lastHit=t
 }
 }
 if(!panel.hidden)return
 if(editing&&engine===1)refreshPitch(t)
 if(editing&&(deskMode||group==='声音')&&engine<3&&!body.classList.contains('clean'))updateBandBars(t)
 if(t-(measure.levelTime||0)>48){
 measure.levelTime=t
 let power=0
 if(feed){analyser.getFloatTimeDomainData(waveform);for(let x of waveform)power+=x*x}
 const pct=Math.max(0,Math.min(100,100+20*Math.log10(Math.max(1e-5,Math.sqrt(power/waveform.length)))*100/60))
 measure.level=Math.max(pct,(measure.level||0)*.83)
 const v=Math.round(measure.level)
 if(measure.prev!==v){$('#inputMark b').textContent=v+'%';$('#inputMark i').style.setProperty('--level',v+'%');measure.prev=v}
 }
 if(t-lastStat<350)return;lastStat=t

 let bpm=0,uncertain=false
 if(clockTicks.length&&t-clockTicks.at(-1)<650)bpm=clockBpm
 else if(beatTimes.length>=3&&t-lastHit<2000&&feed){
 const times=beatTimes.map(d=>d<340?d*2:d>900?d/2:d)
 let best=[]
 for(let d of times){const nearby=times.filter(v=>Math.abs(v-d)<.08*d);if(nearby.length>best.length)best=nearby}
 uncertain=best.length<5||best.length<times.length*.68;if(best.length>=Math.max(3,times.length*.35))bpm=Math.round(60000*best.length/best.reduce((a,b)=>a+b))
 }
 if(t-lastHit>2100)beatTimes=[]
 if(bpm&&lastBpm&&Math.abs(lastBpm-bpm)<3)bpm=lastBpm
 if(engine===0&&port()){
 if(bpm&&(!uncertain||(lastBpm&&Math.abs(lastBpm-bpm)<4)))port().tempo(bpm)
 const read=$('#tempoRatio')
 if(read)read.textContent=port().tempoState().scale.toFixed(2)+'×'
 }
 lastBpm=bpm
 $('#bpmMark b').textContent=bpm?(uncertain?'≈ ':'')+bpm:'—'
 const ms=drawTimes.length>1&&t-drawTimes.at(-1)<600?(drawTimes.at(-1)-drawTimes[0])/(drawTimes.length-1):0
 $('#frameMark').textContent=ms?Math.round(1000/ms)+' FPS　·　FT '+ms.toFixed(1)+' ms':'— FPS　·　FT —'
 const capture=physical?.getAudioTracks()[0]?.getSettings()?.latency
 const estimate=feed&&ms&&kind!=='midi'&&!(kind==='file'&&player.paused)&&(!physical||Number.isFinite(capture))?Math.round((capture||0)*1000+analyser.fftSize*500/context.sampleRate+ms/2):0
 $('#latMark').textContent=' ·　LAT '+(estimate?'≈ '+estimate+' ms':'—')
}
drawEntry();configure();language(recall14('language')==='en'?'en':'zh')
$('#lang').onclick=()=>language(lang==='zh'?'en':'zh')
showEntrance()
const remembered=recall14('last');if(remembered)$('[data-type='+remembered+']')?.classList.add('picked')
navigator.mediaDevices?.addEventListener?.('devicechange',()=>list().catch(()=>{}))
new MutationObserver(list=>{if(lang==='en')for(const m of list)for(let node of m.addedNodes){if(node.nodeType===1)localize(node);else if(node.nodeType===3&&translations[node.nodeValue])node.nodeValue=translations[node.nodeValue]}}).observe(document.body,{childList:true,subtree:true})
function poll(t){if(!started&&!feed){setTimeout(()=>requestAnimationFrame(poll),120);return}measure(t);requestAnimationFrame(poll)}requestAnimationFrame(poll)
