"use strict";
let land,coast,border,views=[],activeDraw=null,renderJob=0,windJob=0,lastWind=0;
const worldPromise=fetch('data/world.json').then(r=>r.json()).then(w=>{
 const path=d3.geoPath(null).digits(3);
 land=new Path2D(path(topojson.feature(w,w.objects.land)));
 coast=new Path2D(path(topojson.mesh(w,w.objects.countries,(a,b)=>a===b)));
 border=new Path2D(path(topojson.mesh(w,w.objects.countries,(a,b)=>a!==b)));
}).catch(()=>toast('底圖未能載入，請重新整理頁面。'));
const palette=[
 ['#805db8','#6a90e0','#55bfeb','#67d7d3','#b4e59e','#ffe78d','#ff9063','#db475e'],
 ['#fbf3c5','#c4f0c1','#79d4c8','#39abb7','#3169a4','#49387b'],
 ['#40327d','#386eb3','#54c8c5','#c5e784','#ffe28b','#ff9b4d','#eb5055','#ad3169'],
 ['#6b5ec9','#6da1ec','#86d9eb','#effafa','#fdebab','#f9a06a','#db5453']
];
function scaleFor(l,f=S.field,shared=true){
 let c=palette[f]||['#2655a0','#3d97d5','#b4dff7','#ffffff','#ffd7a0','#ee7a53','#ae2640'];
 if(S.palette===1)c=['#f2fafa','#cde9e6','#81c9c9','#349da7','#27618e','#3e356e'];
 if(S.palette===2)c=['#44216e','#38588c','#218d91','#43b379','#a1d951','#f4e740'];
 let d;
 if(f===0)d=({0:[-30,40],1000:[-30,40],925:[-30,40],850:[-30,40],700:[-40,30],500:[-50,20],300:[-70,0],200:[-90,-20]})[l];
 if(f===1)d=[0,100];if(f===2)d=l>=700||!l?[0,35]:[0,l===500?56:84];
 if(f===3)d=({0:[980,1040],1000:[-20,40],925:[40,100],850:[110,170],700:[260,320],500:[480,600],300:[840,1020],200:[1060,1300]})[l];
 if(f>=4)d=f===6?[-6,6]:[-12,12];
 if(shared&&S.compare&&(f===0||f===2)){
   let alt=scaleFor(l===S.level?S.other:S.level,f,false);
   d=[Math.min(d[0],alt.low),Math.max(d[1],alt.high)];
   if(f===0)d[0]=d[1]-Math.ceil((d[1]-d[0])/30)*30;
 }
 let [low,high]=d,colors=d3.interpolateRgbBasis(c);
 let lookup=Array.from({length:256},(_,i)=>d3.rgb(colors(i/255)));
 return {low,high,lookup,colors,ticks:d3.range((f===0||f===2?(S.compare&&f===0?6:7):f===1?5:6)+1).map((_,j,a)=>+(low+(high-low)*j/(a.length-1)).toFixed(1))}
}
function bounds(w,h){
 let ar=(w||1)/(h||1),ratio=Math.min(1,Math.max(.48,ar/1.24));
 let lon=S.span===360?360:S.span*ratio;
 let lat=clamp(lon/ar*Math.max(.65,Math.cos(S.cy*Math.PI/180)),lon*.46,lon*1.58);
 lat=Math.min(180,lat);let center=clamp(S.cy,-90+lat/2,90-lat/2);
 return {left:S.cx-lon/2,right:S.cx+lon/2,top:center+lat/2,bottom:center-lat/2}
}
function makeCanvas(c,w,h,d){
 c.width=Math.round(w*d);c.height=Math.round(h*d);let ctx=c.getContext('2d');ctx.setTransform(d,0,0,d,0,0);ctx.lineJoin='round';ctx.lineCap='round';return ctx
}
function geometry(w,h,l,dom,dpr){
 const b=bounds(w,h),sx=w/(b.right-b.left),sy=h/(b.top-b.bottom);
 return {w,h,l,dom,dpr,...b,sx,sy,scale:scaleFor(l),occupied:[],
 xy:(x,y)=>[(S.cx+wrap(x-S.cx)-b.left)*sx,(b.top-y)*sy],
 ll:(x,y)=>[b.left+x/sx,b.top-y/sy],point:(x,y)=>getPoint(l,b.left+x/sx,b.top-y/sy)}
}
function free(v,x,y,w,h,add=true){
 let r=[x-w/2,y-h/2,x+w/2,y+h/2];
 if(r[0]<1||r[2]>v.w-1||r[1]<0||r[3]>v.h||v.occupied.some(t=>r[0]<t[2]&&r[2]>t[0]&&r[1]<t[3]&&r[3]>t[1]))return false;
 if(add)v.occupied.push(r);return true
}
function halo(c,t,x,y,color,size,bold=600,stroke=3){
 c.font=bold+' '+size+'px "PingFang TC","Noto Sans CJK TC",Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineWidth=stroke;c.strokeStyle='rgba(255,255,255,.91)';c.strokeText(t,x,y);c.fillStyle=color;c.fillText(t,x,y)
}
function coastlines(v,c,fill){
 if(!land)return;
 c.save();c.scale(v.sx,-v.sy);c.translate(-v.left,-v.top);
 for(let turn=-1;turn<=1;turn++){
  if(v.right<-180+turn*360||v.left>180+turn*360)continue;
  c.save();c.translate(360*turn,0);
  if(fill){c.fillStyle='#fffefb';c.fill(land,'evenodd')}
  else{
   if(S.borders){c.lineWidth=.78/v.sx;c.strokeStyle='rgba(28,54,71,.48)';c.setLineDash([3/v.sx,2/v.sx]);c.stroke(border);c.setLineDash([])}
   c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=2/v.sx;c.stroke(coast);
   c.strokeStyle='rgba(20,47,67,.86)';c.lineWidth=.91/v.sx;c.stroke(coast);
  }c.restore()
 }
 c.restore();
}
function raster(v,c,fast){
 const {w,h,scale}=v;
 c.fillStyle='#eaf1f6';c.fillRect(0,0,w,h);coastlines(v,c,true);
 const k=fast?7:Math.max(1.45,w/820),nw=Math.ceil(w/k),nh=Math.ceil(h/k);
 let t=document.createElement('canvas');t.width=nw;t.height=nh;
 let ctx=t.getContext('2d'),img=ctx.createImageData(nw,nh),pixels=img.data;
 const {low,high,lookup}=scale;
 for(let j=0,i=0;j<nh;j++)for(let x=0;x<nw;x++,i+=4){
  const p=v.point((x+.5)*w/nw,(j+.5)*h/nh),q=val(p);
  if(!p||!Number.isFinite(q)){pixels.set([210,219,225,190],i);continue}
  if(p.below){pixels.set([224,224,220,224],i);continue}
  if(!S.shade)continue;
  let a=lookup[clamp(Math.round((q-low)/(high-low)*255),0,255)];
  pixels[i]=a.r;pixels[i+1]=a.g;pixels[i+2]=a.b;pixels[i+3]=255;
 }
 ctx.putImageData(img,0,0);c.globalAlpha=S.shade?S.opacity/100:1;c.imageSmoothingEnabled=true;c.drawImage(t,0,0,w,h);c.globalAlpha=1;
}
function grid(v,c){
 if(!S.grid)return;
 let step=[.2,.5,1,2,5,10,15,20,30,45,60,90].find(d=>d*v.sx>=82)||90;
 c.save();c.beginPath();let labels=[];
 for(let lon=Math.ceil(v.left/step)*step;lon<=v.right;lon+=step){
  let x=(lon-v.left)*v.sx;c.moveTo(x,0);c.lineTo(x,v.h);
  let a=wrap(lon);labels.push([x,12,+Math.abs(a).toFixed(1)+'°'+(Math.abs(a)<.01?'':a>0?'E':'W')])
 }
 for(let lat=Math.ceil(v.bottom/step)*step;lat<=v.top;lat+=step){
  let y=(v.top-lat)*v.sy;c.moveTo(0,y);c.lineTo(v.w,y);
  labels.push([19,y,+Math.abs(lat).toFixed(1)+'°'+(Math.abs(lat)<.01?'':lat>0?'N':'S')])
 }
 c.strokeStyle='rgba(32,58,83,.22)';c.lineWidth=.75;c.setLineDash([4,5]);c.stroke();c.setLineDash([]);
 for(let [x,y,t] of labels)if(free(v,x,y,34,17))halo(c,t,x,y,'#304a5e',11,500,2);
 c.restore()
}
function locations(v,c){
 if(!S.cities)return;
 let size=(v.w<520?12:13.5)*S.labels;
 for(let [name,lat,lon] of cities){
  let [x,y]=v.xy(lon,lat),mac=name==='澳門',z=size+(mac?1:0);
  if(!free(v,x,y-6,z*name.length+25,z+19))continue;
  c.fillStyle=mac?'#086259':'#24374c';c.strokeStyle='#fff';c.lineWidth=mac?2:1.4;c.beginPath();c.arc(x,y,mac?5:3,0,Math.PI*2);c.fill();c.stroke();
  halo(c,name,x,y-z*.55-5,mac?'#005951':'#132e43',z,mac?800:600,3.2);
 }
}
function contourField(v,step){
 let n=Math.ceil(v.w/step)+5,m=Math.ceil(v.h/step)+5;
 let z=new Float32Array(n*m),t=new Float32Array(n*m),mask=new Uint8Array(n*m);
 for(let y=0;y<m;y++)for(let x=0;x<n;x++){
  let a=v.point((x-2)*step,(y-2)*step),i=x+y*n;
  z[i]=a?.z??NaN;t[i]=a?.t??NaN;mask[i]=a&&!a.below?1:0
 }
 if(!isCase()){
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
   let k=j*n+i;
   if(Number.isFinite(z[k]))continue;
   let point=v.point(clamp((i-2)*step,.02,v.w-.02),clamp((j-2)*step,.02,v.h-.02));
   if(point){z[k]=point.z;t[k]=point.t}
  }
 }
 let blur=clamp((mapData[v.l].dx*v.sx)/step*.54,1.15,5.5);
 if(isCase()||!z.some(isNaN)){d3.blur2({data:z,width:n,height:m},blur);d3.blur2({data:t,width:n,height:m},blur*.85)}
 return {z,t,n,m,mask,step}
}
function lineSet(v,c,F,temp){
 const {n,m,step,mask}=F,values=temp?F.t:F.z;
 let [lo,hi]=d3.extent(values);if(!isFinite(lo))return;
 let delta=temp?4:S.spacing*(v.l&&v.l<=300?2:1);
 while((hi-lo)/delta>48)delta*=2;
 const levels=d3.range(Math.ceil(lo/delta)*delta,hi,delta);
 const contours=d3.contours().size([n,m]).thresholds(levels)(values);
 let labels=[];
 c.save();c.strokeStyle=temp?'rgba(177,51,51,.88)':S.shade?'rgba(23,57,83,.76)':'#264c77';
 if(temp)c.setLineDash([5,4]);
 for(let {value,coordinates} of contours){
  c.beginPath();c.lineWidth=temp?1:value%(delta*2)===0?1.4:1.02;
  for(let poly of coordinates)for(let line of poly){
   let prev=null,len=0,target=72+(Math.abs(value*17)%136);
   for(let [xx,yy] of line){
    let x=(xx-2.5)*step,y=(yy-2.5)*step;
    let i=(xx|0)+(yy|0)*n;
    if(xx<1||yy<1||xx>n-1||yy>m-1||!mask[i]||!mask[i-1]||!mask[i-n]||!mask[i+1]||!mask[i+n]){prev=null;continue}
    if(prev){
     c.lineTo(x,y);len+=Math.hypot(x-prev[0],y-prev[1]);
     if(len>target&&x>36&&x<v.w-25&&y>22&&y<v.h-22&&free(v,x,y,56,28)){
      let ang=Math.atan2(y-prev[1],x-prev[0]);if(Math.cos(ang)<0)ang+=Math.PI;
      labels.push([value,x,y,ang]);len=0;target=335;
     }
    }else c.moveTo(x,y);
    prev=[x,y]
   }
  }c.stroke()
 }
 c.setLineDash([]);
 for(let [t,x,y,a] of labels){
  c.save();c.translate(x,y);c.rotate(a);halo(c,t,0,.5,temp?'#9e3235':'#173e5d',11.7*S.labels,650,3.6);c.restore()
 }
 c.restore()
}
function centres(v,c,F){
 if(!S.centres)return;
 let {n,m,z,mask,step}=F,r=Math.max(3,Math.ceil(Math.min(v.w/10,63)/step)),candidates=[];
 for(let y=4;y<m-4;y++)for(let x=4;x<n-4;x++){
  let k=x+y*n,a=z[k];
  if(!mask[k]||!Number.isFinite(a))continue;
  let sign=a>=z[k+1]&&a>=z[k-1]&&a>=z[k+n]&&a>=z[k-n]?1:a<=z[k+1]&&a<=z[k-1]&&a<=z[k+n]&&a<=z[k-n]?-1:0;
  if(!sign)continue;
  let peak=true,range=0,count=0;
  for(let dy=-r;dy<=r&&peak;dy++)for(let dx=-r;dx<=r;dx++){
   if(dx*dx+dy*dy>r*r||y+dy<0||y+dy>=m||x+dx<0||x+dx>=n)continue;
   let diff=(a-z[k+dx+dy*n])*sign;if(diff<0){peak=false;break}
   if(isFinite(diff)){range+=diff;count++}
  }
  if(peak&&range/count>.28)candidates.push({x:(x-2)*step,y:(y-2)*step,a,sign,power:range/count})
 }
 let seen=[];
 for(let {x,y,a,sign} of candidates.sort((a,b)=>b.power-a.power)){
  if(seen.length>=6||seen.some(p=>Math.hypot(x-p.x,y-p.y)<123)||!free(v,x,y,54,56))continue;
  let color=sign>0?'#1752b5':'#ca303f';halo(c,sign>0?'H':'L',x,y-7,color,30,800,4);halo(c,Math.round(a),x,y+13,color,13,750,3);
  seen.push({x,y})
 }
}
function windVector(v,x,y){
 const p=v.point(x,y);if(!p||p.below||p.speed<.25)return null;
 let u=p.u*v.sx/Math.max(.15,Math.cos((v.top-y/v.sy)*Math.PI/180)),d=-p.v*v.sy;
 let q=Math.hypot(u,d);return [u/q,d/q,p.speed]
}
function windBarbs(v,c){
 const d=clamp(62/S.density,34,95);
 c.save();c.strokeStyle='#15384e';c.lineWidth=1.35;c.fillStyle='#15384e';
 for(let x=d*.55;x<v.w;x+=d)for(let y=d*.6;y<v.h;y+=d){
  let a=windVector(v,x,y);if(!a||!free(v,x,y,24,22,false))continue;
  c.save();c.translate(x,y);c.rotate(Math.atan2(a[1],a[0]));
  c.beginPath();c.moveTo(-11,0);c.lineTo(11,0);
  if(S.windtype==='arrows'){c.lineTo(5,3);c.moveTo(11,0);c.lineTo(5,-3)}
  else{
   let k=Math.round(a[2]*1.94384/5),x0=-11,side=(v.top-y/v.sy)>=0?-1:1;
   if(!k){c.beginPath();c.arc(0,0,3,0,Math.PI*2)}
   while(k>=10){c.moveTo(x0,0);c.lineTo(x0-2,9*side);c.lineTo(x0+4,0);c.fill();k-=10;x0+=5}
   while(k>0){c.moveTo(x0,0);c.lineTo(x0-(k===1?1.8:3),side*(k===1?5:9));x0+=3;k-=2}
  }c.stroke();c.restore()
 }
 c.restore()
}
function stationValues(v,c){
 let d=clamp(85/S.density,50,140);
 for(let y=35;y<v.h;y+=d*.76)for(let x=d*.75;x<v.w;x+=d){
  const p=v.point(x,y);if(!p||p.below||!free(v,x,y,62,40))continue;
  halo(c,fmt(p.t,0),x-13,y-8,'#aa2d31',12,650,2.6);halo(c,fmt(p.rh,0),x-13,y+8,'#146649',11);
  halo(c,fmt(p.z,0),x+14,y-8,'#203d67',11);halo(c,fmt(p.speed,0),x+14,y+8,'#284654',11);halo(c,'·',x,y,'#143b47',15)
 }
}
function drawMap(v,fast=false){
 const {w,h,l,dpr,dom}=v;
 let c=makeCanvas(dom.querySelector('.base'),w,h,dpr),f=makeCanvas(dom.querySelector('.front'),w,h,dpr);
 v.windctx=makeCanvas(dom.querySelector('.flow'),w,h,dpr);v.particles=[];
 let topbox=dom.querySelector('.corner').getBoundingClientRect();
 v.occupied=[[0,0,topbox.width+25,topbox.height+24],[w-61,h/2-78,w,h/2+78],[w/2-220,h-72,w/2+220,h]];
 raster(v,c,fast);grid(v,c);coastlines(v,c,false);
 if(!fast){
  let F=(S.contour||S.temp||S.centres)?contourField(v,Math.max(4.6,w/290)):null;
  centres(v,f,F);locations(v,f);
  if(S.contour)lineSet(v,c,F,false);
  if(S.temp)lineSet(v,c,F,true);
  if(S.wind&&S.windtype!=='flow')windBarbs(v,f);
  if(S.values)stationValues(v,f);
  if(S.wind&&S.windtype==='flow')flow(v,0,true);
 }
 for(let mark of S.marks)drawMark(v,f,mark);
 if(S.selected){
  let [x,y]=v.xy(...S.selected);f.strokeStyle='#fff';f.lineWidth=3;f.fillStyle='#006f68';f.beginPath();f.arc(x,y,6,0,2*Math.PI);f.fill();f.stroke()
 }
}
function flow(v,dt,fresh){
 const c=v.windctx,{w,h}=v;
 if(fresh){
  let seed=47,rand=()=>((seed=Math.imul(48271,seed)>>>0)/4294967296);
  let step=20/Math.sqrt(S.density);
  for(let y=0;y<h;y+=step)for(let x=0;x<w;x+=step){
   let px=x+rand()*step,py=y+rand()*step,q=windVector(v,px,py);if(!q)continue;
   let len=clamp(4+Math.sqrt(q[2])*5.5,6,34)*(.5+rand()*.74);
   let arr=[[px,py]];
   for(let i=0;i<len;i+=3){
    px-=q[0]*3;py-=q[1]*3;arr.unshift([px,py]);if(i%6===0)q=windVector(v,px,py)||q;
   }
   v.particles.push({arr,s:rand()*3,age:rand()*130,alpha:.3+rand()*.48})
  }
 }
 c.clearRect(0,0,w,h);c.lineWidth=1.4;
 for(let p of v.particles){
  let arr=p.arr,last=arr[arr.length-1];
  if(!fresh){
   let q=windVector(v,...last);p.age+=dt/34;
   if(!q||p.age>145||last[0]<0||last[0]>w||last[1]<0||last[1]>h){
    p.arr=[[Math.random()*w,Math.random()*h]];p.age=0;continue
   }
   let len=(.48+Math.sqrt(q[2])*.6)*dt/34;
   arr.push([last[0]+q[0]*len,last[1]+q[1]*len]);if(arr.length>9+p.s)arr.shift()
  }
  c.globalAlpha=p.alpha*Math.min(1,(145-p.age)/17,p.age/9);
  c.strokeStyle=S.shade&&S.opacity>50?'white':'#50879d';c.beginPath();c.moveTo(...arr[0]);
  for(let i=1;i<arr.length;i++)c.lineTo(...arr[i]);c.stroke();
 }
 c.globalAlpha=1
}
function animate(t){
 if(!windJob)return;
 if(t-lastWind>39){
  let dt=clamp(t-lastWind,15,55);lastWind=t;
  for(let v of views)flow(v,dt,false)
 }
 windJob=requestAnimationFrame(animate)
}
function refreshMap(fast=false){
 cancelAnimationFrame(windJob);windJob=0;if(page!=='map'||!frames.length)return;
 let ds=Array.from($('#panels').children);
 views=ds.map((dom,i)=>geometry(dom.clientWidth,dom.clientHeight,i?S.other:S.level,dom,Math.min(window.devicePixelRatio||1,2)));
 for(let v of views)if(v.w&&v.h)drawMap(v,fast);
 if(!fast&&S.wind&&S.windtype==='flow'&&!matchMedia('(prefers-reduced-motion:reduce)').matches)windJob=requestAnimationFrame(animate);
 if(!fast)placePopup();
}
function requestMap(fast=false){cancelAnimationFrame(renderJob);renderJob=requestAnimationFrame(()=>refreshMap(fast))}

const drawTools={move:'移動及讀數',cold:'冷鋒',warm:'暖鋒',still:'靜止鋒',occluded:'錮囚鋒',trough:'槽線',high:'高壓',low:'低壓',pen:'自由繪畫',text:'文字標註'};
function drawMark(v,c,m){
 if(!m.pts.length)return;
 let pts=m.pts.map(p=>v.xy(...p)),[x,y]=pts[0],kind=m.type;
 c.save();
 if(['high','low','text'].includes(kind)){
  if(kind==='text')halo(c,m.text,x,y,m.color,17,700,4);
  else halo(c,kind==='high'?'H':'L',x,y,kind==='high'?'#164db7':'#d13037',36,800,4)
 }else{
  let blue='#155bc7',red='#d5363d',purple='#7729aa';
  let color=({cold:blue,warm:red,still:blue,occluded:purple,trough:'#852228'})[kind]||m.color;
  c.lineWidth=kind==='trough'?3.3:2.8;c.strokeStyle=color;if(kind==='trough')c.setLineDash([16,7]);
  c.beginPath();c.moveTo(x,y);
  for(let [a,b] of pts)c.lineTo(a,b);c.stroke();
  if(['cold','warm','still','occluded'].includes(kind)){
   let dist=13,idx=0;
   for(let i=1;i<pts.length;i++){
    let [a,b]=pts[i-1],[u,d]=pts[i],len=Math.hypot(u-a,d-b);
    while(dist<=len&&len){
     c.save();c.translate(a+(u-a)*dist/len,b+(d-b)*dist/len);c.rotate(Math.atan2(d-b,u-a));
     let warm=kind==='warm'||((kind==='still'||kind==='occluded')&&idx%2);
     if(kind==='still'&&warm){c.scale(1,-1);c.strokeStyle=red;c.beginPath();c.moveTo(-10,0);c.lineTo(10,0);c.stroke()}
     c.fillStyle=kind==='still'&&warm?red:color;c.beginPath();
     if(warm)c.arc(0,0,7.5,Math.PI,Math.PI*2);
     else{c.moveTo(-7,0);c.lineTo(0,-10.5);c.lineTo(7,0)}
     c.fill();c.restore();dist+=26;idx++
    }dist-=len
   }
  }
 }c.restore()
}
let pointers=new Map(),drag=null,pinch=null,zoomTimer,undoStack=[];
function zoom(f,x,y,v=views[0],quick=false){
 if(!v)return;
 let a=x??v.w/2,b=y??v.h/2,orig=v.ll(a,b);S.span=clamp(S.span*f,2,360);
 let lim=bounds(v.w,v.h);
 S.cx=wrap(orig[0]-(a/v.w-.5)*(lim.right-lim.left));
 S.cy=clamp(orig[1]+(b/v.h-.5)*(lim.top-lim.bottom),-87,87);
 if(S.span===360){S.cx=0;S.cy=0}
 changeRegionLabel();requestMap(quick);
 clearTimeout(zoomTimer);if(quick)zoomTimer=setTimeout(()=>requestMap(),160)
}
function changeRegionLabel(){
 S.region='自訂';if($('#region'))$('#region').value='自訂'
}
function chooseRegion(k){
 if(!regions[k])return;
 [S.cx,S.cy,S.span]=regions[k];S.region=k;S.selected=null;
 if(!isCase())loadMap({},true);else redraw();
}
function markStart(m){
 undoStack=[];S.marks.push(m);if(S.marks.length>250)S.marks.shift()
}
function touchPoint(e){
 let el=e.target.closest('.panel');if(!el)return;
 let i=Number(el.dataset.i),v=views[i];if(!v)return;
 let b=el.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;
 return {x,y,i,v,geo:v.ll(x,y)}
}
function events(){
 let area=$('#panels');
 area.addEventListener('wheel',e=>{
  if(e.target.closest('button,select'))return;
  let p=touchPoint(e);if(!p)return;e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-100,100)*.002),p.x,p.y,p.v,true)
 },{passive:false});
 area.addEventListener('pointerdown',e=>{
  if(e.target.closest('button,select,option')||e.button>0)return;
  let p=touchPoint(e);if(!p)return;
  stop();p.v.dom.setPointerCapture(e.pointerId);pointers.set(e.pointerId,p);
  if(pointers.size===2){let [a,b]=[...pointers.values()];pinch=Math.hypot(a.x-b.x,a.y-b.y);drag=null;activeDraw=null;return}
  if(pointers.size>2)return;
  drag={...p,cx:S.cx,cy:S.cy,moved:false,id:e.pointerId};
  if(draw!=='move'&&!['high','low','text'].includes(draw))activeDraw={type:draw,color:swatch,pts:[p.geo]};
  $('#point').hidden=true;S.selected=null
 });
 area.addEventListener('pointermove',e=>{
  if(!pointers.has(e.pointerId))return;
  let p=touchPoint(e);if(!p)return;pointers.set(e.pointerId,p);
  if(pointers.size===2&&pinch){
   let [a,b]=[...pointers.values()],ds=Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));zoom(pinch/ds,(a.x+b.x)/2,(a.y+b.y)/2,p.v,true);pinch=ds;return
  }
  if(!drag||drag.id!==e.pointerId)return;
  const dx=p.x-drag.x,dy=p.y-drag.y;if(Math.hypot(dx,dy)<4&&!drag.moved)return;drag.moved=true;
  if(draw==='move'){
   S.cx=wrap(drag.cx-dx/drag.v.sx);S.cy=clamp(drag.cy+dy/drag.v.sy,-87,87);changeRegionLabel();requestMap(true)
  }else if(activeDraw){
   let last=p.v.xy(...activeDraw.pts.at(-1));
   if(Math.hypot(last[0]-p.x,last[1]-p.y)<3)return;
   activeDraw.pts.push(p.geo);
   let cn=p.v.dom.querySelector('.sketch'),c=makeCanvas(cn,p.v.w,p.v.h,p.v.dpr);drawMark(p.v,c,activeDraw)
  }
 });
 function finish(e){
  if(!pointers.has(e.pointerId))return;
  let p=touchPoint(e)||pointers.get(e.pointerId);pointers.delete(e.pointerId);pinch=null;
  if(drag&&e.type==='pointerup'){
   if(activeDraw&&activeDraw.pts.length>1){markStart(activeDraw);renderTools()}
   else if(draw==='high'||draw==='low'){markStart({type:draw,pts:[p.geo]});renderTools()}
   else if(draw==='text'){textDialog(p.geo)}
   else if(draw==='move'&&!drag.moved){
    let [x,y]=p.geo;
    const city=cities.find(k=>{let [x1,y1]=p.v.xy(k[2],k[1]);return Math.hypot(x1-p.x,y1-p.y)<14});
    if(city&&S.cities){x=city[2];y=city[1]}
    if(!getPoint(p.v.l,x,y)){toast('此處超出抽樣範圍，請載入新區域。')}
    else{pin=[city&&S.cities?city[2]:wrap(x),y,city&&S.cities?city[0]:labelPoint(x,y)];S.selected=[pin[0],pin[1],p.i]}
   }
  }
  drag=activeDraw=null;for(let c of $$('.sketch'))c.width=1;requestMap()
 }
 area.addEventListener('pointerup',finish);area.addEventListener('pointercancel',finish)
}

