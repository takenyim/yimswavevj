function makeField(canvas){
 const g=canvas.getContext('2d',{alpha:false}),W=128,H=54,N=W*H,arr=()=>new Float32Array(N)
 let z=arr(),v=arr(),a=arr(),b=arr(),ink=arr(),mist=arr(),t=0,acc=0,last=0,vol=0,hit=0,prev=0,cool=0,events=[],frames=0,clock=0,sim=0
 const {sin,cos,exp,min,max,PI,hypot}=Math,cl=x=>max(0,min(1,x)),levels=new Float32Array(7)
 const tones=[['#47d7dc','#b7b1ff','#ffdeba'],['#cc6350','#ffc68a','#fff3db'],['#76899e','#e9f4ff','#bacadd'],['#4773f6','#a475ff','#ffcde7']]
 function sample(f,x,y){x=max(0,min(W-1.001,x));y=max(0,min(H-1.001,y));let i=(y|0)*W+(x|0),u=x%1,r=y%1;return (f[i]*(1-u)+f[i+1]*u)*(1-r)+(f[i+W]*(1-u)+f[i+W+1]*u)*r}
 function update(p){
 let flow=p[1]*.01,rate=.35+p[3]*.014
 t+=.01667*rate
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
 let k=y*W+x,r=y/H,h=sin(.09*x-t*1.4+sin(t*.7)),l=cos(7*r+t*.84),sx=x-rate*(.22+flow*.17*h*l),sy=y-flow*.25*cos(.09*x-t*1.4+sin(t*.7))*sin(7*r+t*.84)
 for(let e of events){
 const dx=x-e.x,dy=y-e.y,d=dx*dx+dy*dy
 if(d<750){let m=flow*e.s*exp(-d/170-e.age*2)*.14;sx+=dy*m;sy-=dx*m}
 }
 a[k]=sample(z,sx,sy);b[k]=sample(v,sx,sy);mist[k]=sample(ink,sx,sy)*(.92+.077*p[4]/100)
 }
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
 const k=y*W+x,lap=a[k-1]+a[k+1]+a[k-W]+a[k+W]-4*a[k]
 v[k]=(.914+p[4]*.00076)*b[k]+.245*lap-.007*a[k];z[k]=a[k]+v[k];ink[k]=mist[k]
 }
 for(let e of events){if(e.age<.12){
 for(let y=max(1,Math.floor(e.y-12));y<min(H-1,e.y+12);y++)for(let x=max(1,Math.floor(e.x-17));x<min(W-1,e.x+17);x++){
 let f=exp(-((x-e.x)**2/47+(y-e.y)**2/19))*e.s*(1-e.age/.12)
 v[y*W+x]+=f*.046;ink[y*W+x]+=Math.abs(f)*.64
 }}
 e.x+=rate*.25;e.age+=1/60}
 events=events.filter(e=>e.age<1.45)
 }
 function draw(ms,p,q,tint,drive,quality){
 if(ms-last<(quality===1?32:15))return
 let dt=min(.075,(ms-last)/1000);last=ms;window.noteDraw?.()
 for(let i=0;i<7;i++)levels[i]+=(q[i]-levels[i])*(1-exp(-dt*(q[i]>levels[i]?22:6)))
 let low=levels[0]*.68+levels[1]*.32,mid=(levels[2]+levels[3]+levels[4])/3,hi=(levels[5]+levels[6])*.5
 let amp=cl((low*.34+mid*.46+hi*.2)*1.65),pulse=[low*.73+mid*.27,low,mid,hi][drive]
 vol+=(amp-vol)*(1-exp(-dt*(amp>vol?5:2.8)))
 cool-=dt;let delta=pulse-prev;prev+=(pulse-prev)*(1-exp(-dt*5))
 if(delta>.069&&cool<=0){cool=.158;hit=cl(delta*3);events.push({age:0,x:10+Math.random()*102,y:9+Math.random()*36,s:(Math.random()>.5?1:-1)*(.4+1.2*hit)*p[5]/60})}
 hit*=exp(-dt*4);acc+=dt;while(acc>=1/60){update(p);acc-=1/60}
 const w=canvas.clientWidth,h=canvas.clientHeight,r=min(devicePixelRatio,quality===1?1280/max(w,h):quality===2?1920/max(w,h):2200/max(w,h)),width=Math.round(w*r),height=Math.round(h*r)
 if(!width||!height)return
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
 g.setTransform(r,0,0,r,0,0);g.fillStyle='#04060c';g.fillRect(0,0,w,h)
 const lines=p[0]/100,fluid=p[1]/100,dots=p[2]/100,cols=tones[tint],rows=quality===1?47:75,steps=quality===1?128:240
 const clean=document.body.classList.contains('clean')
 const middle=h*(clean?.5:w<=760?.325:.445),spread=h*(clean?.77:w<=760?.51:.69)*Math.sqrt(vol),uScale=min(1,w/h*1.16)
 const pins=Array.from({length:7},()=>new Path2D())
 let grad=g.createLinearGradient(0,0,w,0);cols.forEach((c,i)=>grad.addColorStop(i/2,c))
 g.globalCompositeOperation='lighter';g.strokeStyle=grad;g.fillStyle=grad
 if(vol<.002){g.globalAlpha=.55;g.fillRect(0,middle,w,1)}
 else for(let j=0;j<=rows;j++){
 let u=j/rows-.5,edge=1-3.8*u*u,light=.5+.5*cos(12*u+t*1.1),shade=.19+.81*light*light
 g.beginPath()
 for(let i=0;i<=steps;i++){
 const x=i/steps,xx=x*w,ix=1+x*(W-3),iy=1+(u+.5)*(H-3),m=sample(ink,ix,iy),d=sample(z,ix,iy)
 const phase=7*x-t+u*1.8+fluid*.87*sin(x*10-t*1.4+u*6)
 const base=.105*sin(phase)+.054*sin(phase*1.74+u*3+t*.33)+fluid*.074*cos(u*7-4*x+t*.7)
 const yy=middle+spread*(u*(.80+.10*sin(x*6-t)+hit*.095)+uScale*(base*(.53+edge*.55)+.16*Math.tanh(d)*(1+.38*fluid)+hi*.014*sin(phase*3.4+u*14)))
 if(i===0)g.moveTo(xx,yy);else g.lineTo(xx,yy)
 if(dots>0&&i%2===0&&j%2===0){
 let f=cl(.24+.35*cos(x*12-t*1.8+u*5)+.27*hi+.27*m+.3*light)
 if(f>.04){let rad=(.75+2.4*dots*f)*min(1,w/760+.36);pins[Math.floor(f*6)].rect(xx-rad/2,yy-rad/2,rad,rad)}
 }
 }
 if(fluid>.01&&j%2===0){g.lineWidth=5+12*fluid;g.globalAlpha=fluid*(.013+.039*shade);g.stroke()}
 if(lines>0){g.lineWidth=.55+lines*(.7+light*.64);g.globalAlpha=lines*(.24+.7*shade);g.stroke()}
 }
 if(dots>0)for(let k=0;k<pins.length;k++){g.globalAlpha=cl(dots*(k+.45)*.285);g.fill(pins[k])}
 g.globalAlpha=1;g.globalCompositeOperation='source-over'
 if(!clock)clock=ms;frames++;if(ms-clock>650){document.querySelector('#fps').textContent=Math.round(frames*1000/(ms-clock))+' FPS';frames=0;clock=ms}
 }
 return draw
}
