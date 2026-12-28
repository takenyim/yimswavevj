let started=false,choice='',physical,sourceNode,bus,level,gate,split,selectedNodes=[],fileNode,midiAccess,midiPort,midiGain,playlist=[],songIndex=0,lang='zh',floor=0,gateOpen=true,lastHit=0,beatTimes=[],clockTicks=[],clockBpm=0
const tr=(zh,en)=>lang==='zh'?zh:en
const names14=()=>[tr('麦克风','Mic'),tr('线路','Line'),'MIDI',tr('音乐文件','Files')]
const trackList=$('#playlist'),channels=$('#channel')
function remember14(key,v){try{localStorage.setItem('resona14:'+key,v)}catch{}}
function recall14(key){try{return localStorage.getItem('resona14:'+key)}catch{return null}}
function audioGraph(){
 if(!context){
 context=new AudioContext({latencyHint:'interactive'})
 dest=context.createMediaStreamDestination();analyser=context.createAnalyser()
 analyser.fftSize=2048;analyser.smoothingTimeConstant=.36;bins=new Uint8Array(analyser.frequencyBinCount)
 edges=[30,80,200,500,1500,3500,7000,14000].map(h=>Math.min(bins.length,Math.round(h*2048/context.sampleRate)))
 bus=context.createGain();bus.connect(dest);bus.connect(analyser)
 fileNode=context.createMediaElementSource(player);fileNode.connect(context.destination);fileNode.connect(bus)
 media=context.createGain();level=context.createAnalyser();level.fftSize=1024
 highpass=context.createBiquadFilter();highpass.type="highpass";highpass.frequency.value=0;highpass.Q.value=-3;highpass.connect(media);gate=context.createGain();media.connect(level);media.connect(gate);gate.connect(bus)
 midiGain=context.createGain();midiGain.gain.value=.45;midiGain.connect(bus)
 }
 return context.resume()
}
function setLabels(){
 $('#source').textContent=kind==='file'?playlist[songIndex]?.name||'':kind==='mic'?names14()[0]:kind==='line'?names14()[1]:kind==='share'?tr('系统音频','System'):midiPort?'MIDI':kind==='demo'?tr('无声预演','Preview'):tr('输入已停止','Stopped')
 $('#audioBtn').textContent=tr('音源','Source');$('#audioBtn').title=$('#source').textContent
 $('#audioBtn').classList.toggle('on',!!feed);player.hidden=kind!=='file'
 $('#stop').hidden=!feed;$('#enter').hidden=!feed;$('#back').hidden=!started

}
function finishInput(){
 resetBeat()
 if(kind==='stop'||kind==='demo')kind=midiPort?'midi':'stop'
 const next=kind==='stop'?null:dest.stream
 const changed=feed!==next;feed=next
 if(!feed)port()?.release()
 if(feed&&started&&(changed||!port()?.isLinked(feed)))attach()
 setLabels()
}
function detachDevice(){
 let old=physical;physical=null
 old?.getTracks().forEach(t=>t.stop());sourceNode?.disconnect();sourceNode=null
 for(let n of selectedNodes)n.disconnect()
 selectedNodes=[];floor=0;gateOpen=true
 if(gate){gate.gain.cancelScheduledValues(context.currentTime);gate.gain.value=1}
 $('#liveInput').textContent='';$('#recover').hidden=true;activeDevice='';routedChannel='mix'
 $('#meter div').style.width='0%'
}
function clearPlayer(){
 player.pause()
 if(objectURL){player.removeAttribute('src');player.load();URL.revokeObjectURL(objectURL);objectURL=null}
}
function offMidi(){
 if(midiPort)midiPort.onmidimessage=null
 midiPort=null;clockTicks=[];clockBpm=0;$('#midiOff').hidden=true
 if(kind==='midi')kind='stop'
}
function stop(release=true){
 serial++;detachDevice();clearPlayer();offMidi();feed=null;kind='stop';beatTimes=[];lastHit=0
 if(release)port()?.release()
 setLabels();setInfo(tr('输入已停止','Input stopped'))
}
function dismiss(){
 if(!started)return
 panel.hidden=true;document.body.classList.remove('entering');startPainting()
}
function showEntrance(){
 panel.hidden=false;document.body.classList.add('entering');pro.hidden=$('#library').hidden=true
 setLabels()
}
async function begin(){
 resumeAudio();const first=!started;started=true;dismiss()
 if(first)await switchTo(0)

 setLabels()
}
function failAudio(e){
 const messages={NotAllowedError:tr('未获授权，请检查网站权限或重新选择共享窗口。','Permission denied. Check browser access.'),NotFoundError:tr('未找到可用设备，请检查连接。','No input found.'),NotReadableError:tr('设备忙，请检查其他程序。','Input is busy.'),OverconstrainedError:tr('设备已更换，请刷新设备列表。','Refresh the device list.')}
 setInfo(messages[e.name]||e.message)
}
async function list(){
 const version=++deviceListVersion
 if(!navigator.mediaDevices?.enumerateDevices)return
 const items=(await navigator.mediaDevices.enumerateDevices()).filter(x=>x.kind==='audioinput'&&x.deviceId&&x.deviceId!=='default')
 if(version!==deviceListVersion)return;let old=devices.value
 devices.replaceChildren(new Option(tr('系统默认','System default'),''))
 items.forEach((x,i)=>devices.add(new Option(x.label||tr('输入 ','Input ')+(i+1),x.deviceId)))
 if(items.some(x=>x.deviceId===old))devices.value=old
}
function route(){
 if(!sourceNode)return
 sourceNode.disconnect();selectedNodes.forEach(n=>n.disconnect());selectedNodes=[]
 if(channels.value==='mix')sourceNode.connect(highpass)
 else{
 let n=+channels.value
 split=context.createChannelSplitter(Math.max(2,n+1));sourceNode.connect(split);split.connect(highpass,n,0);selectedNodes=[split]
 }
 routedChannel=channels.value;if(activeDevice&&kind!=='share')remember14('route:'+activeDevice,routedChannel)
}
function gainChange(){
 const n=+$('#gain').value;$('#gain').nextElementSibling.textContent=n+' dB'
 if(media)media.gain.setTargetAtTime(10**(n/20),context.currentTime,.015)
}
let highpass,deviceListVersion=0,activeDevice='',routedChannel='mix',lastSignalTime=0,measurement=0
const appleTouch=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
const inputMode=()=>choice==='mic'||choice==='line'
function updateProcessing(){
 const threshold=+$('#threshold').value,cut=+$('#lowcut').value
 floor=threshold<=-80?0:10**(threshold/20)
 if(highpass)highpass.frequency.setTargetAtTime(cut,context.currentTime,.01)
 if(!floor&&gate){gateOpen=true;gate.gain.setTargetAtTime(1,context.currentTime,.008)}
 for(const [k,v] of [['threshold',floor?threshold+' dBFS':tr('关闭','Off')],['lowcut',cut?cut+' Hz':tr('关闭','Off')],['riseTime',$('#riseTime').value+' ms'],['fallTime',$('#fallTime').value+' ms']])$('#'+k).nextElementSibling.textContent=v
}
function resetProcessing(){
 measurement++
 for(const [id,value] of Object.entries({threshold:-80,lowcut:0,riseTime:10,fallTime:250,gain:0}))$('#'+id).value=value
 gainChange();updateProcessing()
}
function reconnectHint(text){
 $('#recover').hidden=false
 $('#recover').textContent=tr('恢复音频','Resume audio')
 setInfo(text)
}
function resumeAudio(){
 if(!feed&&!physical)return
 if(context?.state!=='running')context?.resume().catch(()=>{})
 port()?.resumeInput()
}
function watchInput(t,r){
 if(r>0.00001)lastSignalTime=t
 if(t-(watchInput.last||0)<250)return
 watchInput.last=t
 const track=physical.getAudioTracks()[0]
 const blocked=context.state!=='running'||track.muted||port()?.needsResume()
 const empty=t-lastSignalTime>2800
 $('#recover').hidden=!blocked&&!empty
 const msg=blocked?tr('音频已中断，点恢复音频','Audio interrupted. Tap Resume audio'):empty?tr('已连接，暂无信号。检查静音或通道，可点恢复音频。','Connected, no signal. Check mute or channel, or tap Resume.'):!gateOpen?tr('噪声门关闭中','Gate closed'):tr('输入中','Live')
 const db=r>0.00001?Math.round(20*Math.log10(r))+' dBFS':'−∞ dBFS'
 $('#liveInput').textContent=msg+' · '+db
}
async function openCapture(device,multi,seq){
 const audio=device?{deviceId:{exact:device}}:{}
 const clean={echoCancellation:false,noiseSuppression:false,autoGainControl:false}
 if(multi&&!appleTouch)audio.channelCount={ideal:10}
 try{return await navigator.mediaDevices.getUserMedia({audio:{...clean,...audio}})}
 catch(e){
 if(seq!==serial)throw e
 if(!['OverconstrainedError','TypeError','NotFoundError','NotReadableError','AbortError'].includes(e.name))throw e
 if(device&&['OverconstrainedError','NotFoundError'].includes(e.name))throw e
 return navigator.mediaDevices.getUserMedia({audio:device?{deviceId:{exact:device}}:true})
 }
}
async function acquire(type,force=false){
 const seq=++serial,device=devices.value
 measurement++
 let s
 try{
 if(!navigator.mediaDevices?.getUserMedia)throw Error(tr('请在安全网页中打开并允许音频输入','Open over HTTPS and allow audio input'))
 const ready=audioGraph().then(()=>true,()=>false)
 const upgrade=!appleTouch&&!device&&type==='line'&&kind==='mic'
 const reuse=!force&&!upgrade&&performance.now()-lastSignalTime<2800&&physical&&['mic','line'].includes(kind)&&type!=='share'&&device===activeDevice&&physical.getAudioTracks()[0]?.readyState==='live'&&!physical.getAudioTracks()[0].muted
 if(!reuse&&physical&&type!=='share'&&kind!=='share'){detachDevice();kind='stop';finishInput()}
 setInfo(tr('正在连接…','Connecting…'))
 s=reuse?physical:await (type==='share'?navigator.mediaDevices.getDisplayMedia({audio:true,video:true}):openCapture(device,type==='line'||!!device,seq))
 if(seq!==serial){if(s!==physical)s.getTracks().forEach(t=>t.stop());return}
 const track=s.getAudioTracks()[0]
 if(!track)throw Error(tr('共享时请勾选音频。','Select Share audio.'))
 s.getVideoTracks().forEach(t=>t.stop())
 if(context.state!=='running')context.resume().catch(()=>{})
 await Promise.race([ready,new Promise(resolve=>setTimeout(resolve,650))])
 if(seq!==serial){if(s!==physical)s.getTracks().forEach(t=>t.stop());return}
 if(track.readyState==='ended')throw Error(tr('设备已断开，请重新启用','Device disconnected. Retry.'))
 if(!reuse){
 const node=context.createMediaStreamSource(s)
 detachDevice();clearPlayer();physical=s;sourceNode=node;activeDevice=device
 }
 kind=type
 const params=track.getSettings?.()||{},count=Math.min(32,params.channelCount||1)
 channels.replaceChildren(new Option(tr('自动 / 混合','Auto / mix'),'mix'))
 for(let k=0;k<count;k++)channels.add(new Option('CH '+(k+1),String(k)))
 const saved=device&&type!=='share'?recall14('route:'+device):null
 channels.value=reuse?routedChannel:saved&&+saved<count?saved:'mix'
 if(!channels.value)channels.value='mix'
 route();gainChange();updateProcessing();lastSignalTime=performance.now()
 track.onended=()=>{if(physical===s){detachDevice();kind='stop';finishInput();say(tr('输入设备已断开','Input disconnected'));setInfo(tr('请重新启用输入','Enable input again'))}}
 track.onmute=()=>{if(physical===s)reconnectHint(tr('采集暂时中断','Input interrupted'))}
 track.onunmute=()=>{if(physical===s)resumeAudio()}
 finishInput()
 setInfo((track.label||type)+' · '+count+' CH · '+tr('无回放','No monitoring'))
 if(type==='share')begin()
 else list().catch(()=>{})
 }catch(e){if(s&&s!==physical)s.getTracks().forEach(t=>t.stop());if(seq===serial){failAudio(e);if(device&&['NotFoundError','OverconstrainedError'].includes(e.name)){devices.value='';setInfo(tr('设备已变化，已选系统默认，请再次启用','Device changed. Retry with system default.'))}}}
}
async function measureInput(match=false){
 if(!physical||!inputMode()){setInfo(tr('请先启用输入','Enable input first'));return}
 const id=++measurement,seq=serial,samples=[]
 setInfo(match?tr('请按正常音量演奏 5 秒…','Play normally for 5 seconds…'):tr('请保持安静 2 秒…','Keep quiet for 2 seconds…'))
 for(let i=0;i<(match?100:40);i++){await new Promise(r=>setTimeout(r,50));if(seq!==serial||id!==measurement||!physical)return;samples.push(rms())}
 const v=samples.sort((a,b)=>a-b)[match?90:32]
 if(v<.00001||physical.getAudioTracks()[0].muted||context.state!=='running'){setInfo(tr('信号不足，设置未变','No signal. Settings unchanged.'));return}
 const db=20*Math.log10(v)
 if(match){$('#gain').value=Math.round(+$('#gain').value-16-db);gainChange()}
 else{$('#threshold').value=Math.max(-79,Math.min(-20,Math.round(db+7)));updateProcessing()}
 setInfo(match?tr('增益已匹配，请复测底噪','Gain matched. Recheck noise floor.'):tr('已设置噪声门','Noise gate set'))
}
function inputEvents(){
 for(const k of ['threshold','lowcut','riseTime','fallTime'])$('#'+k).oninput=updateProcessing
 $('#resetInput').onclick=resetProcessing;$('#matchGain').onclick=()=>measureInput(true)
 $('#recover').onclick=()=>{
 resumeAudio()
 if(physical&&['mic','line'].includes(kind)){
 if(physical.getAudioTracks()[0].muted||(context.state==='running'&&performance.now()-lastSignalTime>2800)){devices.value=activeDevice;acquire(kind,true)}
 else attach()
 }
 }
 devices.onchange=()=>{serial++;if(physical&&devices.value!==activeDevice)setInfo(tr('点启用输入以切换设备','Enable input to switch devices'))}
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)resumeAudio()})
 addEventListener('pageshow',resumeAudio)
 document.addEventListener('pointerdown',resumeAudio,true)
 updateProcessing()
}


let signal=new Float32Array(1024)
function rms(){
 if(!physical)return 0
 level.getFloatTimeDomainData(signal);let v=0;for(const x of signal)v+=x*x
 return Math.sqrt(v/signal.length)
}
async function calibrate(){return measureInput(false)}
async function playAt(i){
 if(!playlist.length)return
 const seq=++serial
 try{
 await audioGraph();if(seq!==serial)return
 detachDevice();clearPlayer();songIndex=(i+playlist.length)%playlist.length;trackList.selectedIndex=songIndex
 player.src=objectURL=URL.createObjectURL(playlist[songIndex]);kind='file';finishInput()
 await player.play();if(seq!==serial)return
 setInfo(playlist[songIndex].name);await begin()
 }catch(e){if(seq===serial)failAudio(e)}
}
function midiMessage(e){
 const [s,n,v]=e.data,t=e.timeStamp||performance.now()
 if(s===248){if(t-clockTicks.at(-1)>300){clockTicks=[];clockBpm=0}clockTicks.push(t);if(clockTicks.length>49)clockTicks.shift();if(clockTicks.length>24&&t>clockTicks.at(-25))clockBpm=Math.round(60000/(t-clockTicks.at(-25)));return}
 if((s&240)!==144||!v||($('#midich').value!=='all'&&+$('#midich').value!==(s&15)))return
 // Short control pulses in an analysis-only bus. Never connected to the speakers.
 const tone=context.createOscillator(),env=context.createGain(),now=context.currentTime
 tone.frequency.value=440*2**((n-69)/12);env.gain.setValueAtTime(v/127,now);env.gain.exponentialRampToValueAtTime(.0001,now+.34)
 tone.connect(env);env.connect(midiGain);tone.start(now);tone.stop(now+.35)
}
function midiList(){
 const sel=$('#midis'),old=sel.value||recall14('midi')
 sel.replaceChildren();for(const p of midiAccess.inputs.values())sel.add(new Option(p.name,p.id))
 if(midiAccess.inputs.has(old))sel.value=old
 $('#midiOn').disabled=!sel.value
 if(midiPort&&!midiAccess.inputs.has(midiPort.id)){offMidi();finishInput()}
 if(!sel.value)setInfo(tr('尚未检测到 MIDI 输入。','No MIDI inputs found.'))
}
async function askMidi(){
 try{if(!navigator.requestMIDIAccess)throw Error(tr('当前浏览器不支持 Web MIDI。','Web MIDI unavailable.'))
 midiAccess=await navigator.requestMIDIAccess();midiAccess.onstatechange=midiList;midiList()
 }catch(e){$('#midiOn').disabled=true;setInfo(e.name==='NotAllowedError'?tr('MIDI 权限未获允许，请检查浏览器的网站权限。','MIDI permission denied. Check site permissions.'):e.message)}
}
async function bindMidi(){
 try{
 await audioGraph()
 const p=midiAccess?.inputs.get($('#midis').value);if(!p)return
 await p.open();offMidi();midiPort=p;remember14('midi',p.id);p.onmidimessage=midiMessage
 $('#midiOff').hidden=false;finishInput();setInfo(p.name+' · '+tr('音符 / 力度 / 时钟','Notes / velocity / clock'))
 }catch(e){failAudio(e)}
}
function chooseInput(type,request=true){
 if(choice!==type)serial++
 choice=type;remember14('last',choice)
 all('.sources button').forEach(b=>b.classList.toggle('picked',b.dataset.type===type))
 $('#options').hidden=false
 $('#route').hidden=!['mic','line'].includes(type);$('#midiRoute').hidden=type!=='midi';$('#fileRoute').hidden=type!=='file'
 setInfo('')
 if(!$('#route').hidden){devices.value=physical?activeDevice:'';list().catch(failAudio);setInfo(type==='mic'?tr('启用后可测量房间底噪。','Enable input to measure room noise.'):tr('授权后可选择设备和通道。','Choose a device and channel after permission.'))}
 if(type==='midi'&&request)askMidi()
 if(type==='file'&&request&&!playlist.length)$('#file').click()
}
function configure(){
 inputEvents()
 player.addEventListener('seeking',resetBeat)
 player.addEventListener('pause',resetBeat)
 $('#midiOn').disabled=true
 $('#refresh').onclick=()=>list().catch(failAudio);$('#calibrate').onclick=calibrate
 $('#gain').oninput=gainChange;channels.onchange=route;$('#connect').onclick=()=>acquire(choice)
 $('#midich').add(new Option(tr('全部','All'),'all'));for(let i=0;i<16;i++)$('#midich').add(new Option('CH '+(i+1),i))
 $('#midiOn').onclick=bindMidi;$('#midiOff').onclick=()=>{offMidi();finishInput()};$('#midiOff').hidden=true
 $('#file').onchange=e=>{let files=[...e.target.files];if(!files.length)return;playlist=files;trackList.replaceChildren(...files.map((f,i)=>new Option(f.name,i)));e.target.value='';playAt(0)}
 $('#other').onclick=()=>$('#file').click();$('#prev').onclick=()=>playAt(songIndex-1);$('#next').onclick=()=>playAt(songIndex+1)
 $('#loop').onclick=()=>$('#loop').classList.toggle('on',player.loop=!player.loop);trackList.onchange=()=>playAt(trackList.selectedIndex)
 player.onended=()=>{if(songIndex+1<playlist.length)playAt(songIndex+1)}
 $('#audioBtn').onclick=()=>{showEntrance();if(['file','midi','mic','line'].includes(kind))chooseInput(kind,false)}
 $('#stop').onclick=()=>stop();$('#back').onclick=dismiss;$('#enter').onclick=begin

 $('#demo').onclick=()=>{stop();kind='demo';started=true;dismiss();if(engine===3)renderStudio();else switchTo(3);setLabels()}
 $('#share').onclick=()=>acquire('share')
 if(!navigator.mediaDevices?.getDisplayMedia){$('#share').disabled=true;$('#share').title=tr('浏览器不支持','Unsupported browser')}
}
