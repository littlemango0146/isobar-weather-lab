"use strict";
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const clamp=(n,a,b)=>Math.min(Math.max(n,a),b), wrap=x=>((x+180)%360+360)%360-180;
const pad=x=>String(x).padStart(2,'0'), fmt=(v,k=1)=>Number.isFinite(v)?v.toFixed(k):'—';
const esc=x=>String(x??'').replace(/[&<>"']/g,a=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[a]));
const icon=(n,s=19)=>'<svg role="presentation" aria-hidden="true" width="'+s+'" height="'+s+'" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none">'+(ICONS[n]||'')+'</svg>';
const btn=(a,content,title='',cls='',more='')=>'<button class="'+cls+'" data-do="'+a+'" '+(title?'title="'+esc(title)+'" aria-label="'+esc(title)+'"':'')+' '+more+'>'+content+'</button>';
const ib=(a,i,t,c='')=>btn(a,icon(i),t,'iconbtn '+c);
const options=(pairs,cur)=>pairs.map(([k,v])=>'<option value="'+k+'" '+(String(cur)===String(k)?'selected':'')+'>'+v+'</option>').join('');
const places=[['澳門',22.2,113.55],['香港',22.3,114.17],['廣州',23.13,113.26],['台北',25.04,121.56],['北京',39.9,116.4],['東京',35.68,139.69],['上海',31.23,121.47]];
const cities=[places[0],...places.slice(3),['首爾',37.57,126.98],['札幌',43.06,141.35],['馬尼拉',14.6,120.98],['河內',21.03,105.83],['曼谷',13.75,100.5],['哈爾濱',45.8,126.5],['烏蘭巴托',47.9,106.9],['西安',34.34,108.94],['武漢',30.6,114.3],['成都',30.66,104.07],['昆明',25.04,102.71],['拉薩',29.65,91.1],['福岡',33.6,130.4],['沖繩',26.21,127.68],['海參崴',43.12,131.9],['海口',20.03,110.32],['烏魯木齊',43.83,87.6],['新加坡',1.29,103.85],['雅加達',-6.2,106.84],['胡志明市',10.82,106.63],['新德里',28.61,77.2],['仰光',16.8,96.16],['吉隆坡',3.14,101.69],['達卡',23.8,90.4],['孟買',19.07,72.88],['杜拜',25.2,55.27],['倫敦',51.51,-.13],['巴黎',48.86,2.35],['馬德里',40.42,-3.7],['柏林',52.52,13.4],['莫斯科',55.75,37.62],['羅馬',41.9,12.49],['開羅',30.04,31.24],['紐約',40.71,-74],['洛杉磯',34,-118.24],['三藩市',37.77,-122.42],['多倫多',43.65,-79.38],['溫哥華',49.3,-123.1],['芝加哥',41.88,-87.63],['墨西哥城',19.43,-99.13],['里約熱內盧',-22.9,-43.2],['利馬',-12,-77],['悉尼',-33.87,151.21],['墨爾本',-37.81,144.96],['奧克蘭',-36.85,174.76],['開普敦',-33.92,18.42],['內羅畢',-1.28,36.82],['檀香山',21.3,-157.8],places[1],places[2],['深圳',22.54,114.05],['珠海',22.27,113.57],['佛山',23.02,113.12],['南寧',22.82,108.32],['廈門',24.48,118.09],['福州',26.08,119.3],['長沙',28.2,112.94],['重慶',29.56,106.55],['杭州',30.25,120.16],['大連',38.92,121.6],['青島',36.07,120.38],['大阪',34.69,135.5],['高雄',22.63,120.3],['台中',24.15,120.68],['汕頭',23.36,116.68],['湛江',21.27,110.36],['桂林',25.27,110.29],['三亞',18.25,109.5]];
const regions={'東亞':[123,32,70],'華南':[113.8,23,22],'澳門周邊':[113.55,22.2,7],'西北太平洋':[141,23,90],'東南亞':[113,9,54],'歐洲':[14,50,67],'北美洲':[-103,42,90],'南半球':[80,-39,161],'全球':[0,0,360]};
const levels=[0,1000,925,850,700,500,300,200], heights=['近地面','約 110 m','約 750 m','約 1.5 km','約 3 km','約 5.6 km','約 9.2 km','約 11.8 km'];
const srcs={gfs:'GFS 全球預報',ncep:'NCEP 再分析',gfs_global:'GFS 全球預報',ecmwf_ifs025:'ECMWF IFS',cma_grapes_global:'CMA GRAPES',era5:'ERA5 再分析'};
const varLabels=['氣溫','相對濕度','風速','海平面氣壓','相對渦度','水平輻散','溫度平流'],units=['°C','%','m/s','hPa','10⁻⁵ s⁻¹','10⁻⁵ s⁻¹','°C/3 h'];
const defaults={src:'gfs',day:'',level:0,other:500,field:0,idx:0,region:'東亞',cx:123,cy:32,span:70,shade:true,contour:true,temp:false,wind:true,centres:true,values:false,grid:true,cities:true,borders:true,compare:false,opacity:94,palette:0,spacing:4,windtype:'flow',ws:1,density:1,labels:1,marks:[],selected:null,utc:false};
let S=structuredClone(defaults), page='map',tab='layer',draw='move',swatch='#143d50',pin=[113.55,22.2,'澳門'],mapData={},frames=[],viewBounds=null;
let task=0,loadAbort,toastTimer,climateData,profileData;
const isCase=(src=S.src)=>src==='gfs'||src==='ncep';
const at=(l=S.level)=>l?l+' hPa':'地面', variable=(l=S.level,f=S.field)=>f===3&&l?'位勢高度':varLabels[f], unit=(l=S.level,f=S.field)=>f===3&&l?'dam':units[f];
const loc=(x,y)=>fmt(Math.abs(y),2)+'°'+(y<0?'S':'N')+'  '+fmt(Math.abs(wrap(x)),2)+'°'+(wrap(x)<0?'W':'E');
const stamp=(t)=>new Date(t+(S.utc?0:288e5)).toISOString().slice(0,16).replace('T',' '), zone=()=>S.utc?'UTC':'澳門時間';
const clock=()=>stamp(frames[S.idx]||0), mInfo=()=>S.src==='gfs'?'GFS · 1°':S.src==='ncep'?'NCEP · 2.5°':srcs[S.src]+' · 抽樣';
const labelPoint=(x,y)=>cities.find(c=>Math.hypot(c[1]-y,wrap(c[2]-x))<.18)?.[0]||'自選位置';
const dirs=['北','東北','東','東南','南','西南','西','西北'];
const windName=p=>p.speed<.25?'靜風':dirs[Math.round(p.dir/45)%8]+'風';
const archiveMax=()=>new Date(Date.now()-864e6).toISOString().slice(0,10);
function toast(s,ms=3250){clearTimeout(toastTimer);$('#toast').textContent=s;$('#toast').hidden=false;toastTimer=setTimeout(()=>$('#toast').hidden=true,ms)}
function busy(msg=''){let el=$('#busy');el.hidden=!msg;el.querySelector('label').textContent=msg}
function begin(msg){loadAbort?.abort();loadAbort=new AbortController();busy(msg);return ++task}
function cancelLoad(){task++;loadAbort?.abort();busy()}
async function fetchJSON(url,signal){
 let r=await fetch(url,{signal});if(!r.ok)throw Error(r.status===429?'供應商暫時限流，請稍後再試。':'資料暫未能取得（'+r.status+'）。');return r.json()
}
const cache=new Map();
async function unpack(src,l){
 let key=src+'-'+l;
 if(cache.has(key))return cache.get(key);
 const req=fetch('data/'+key+'.bin').then(async r=>{
 if(!r.ok)throw Error('無法讀取內置個案。');
 let a=new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
 let w=src==='gfs'?360:144,h=w/2+1,n=w*h,d=w===360?1:2.5,fs=l?5:6;
 if(a.length!==2*9*n*fs)throw Error('格點檔案不完整');
 let grid={w,h,x0:-180,y0:90,dx:d,dy:d,world:true,level:l,src,times:[],arr:[]};
 for(let j=0,o=0;j<9;j++){
  grid.times.push(Date.parse(src==='gfs'?'2026-12-20T00:00Z':'2024-07-01T00:00Z')+j*216e5);
  let fields=[];
  for(let f=0;f<fs;f++){
   const p=new Float32Array(n),sc=[.1,1,.2,.2,.1,.1][f];
   for(let k=0,v=0;k<n;k++,o++){
    if(k%w===0)v=0;
    v+=((a[o]|(a[o+a.length/2]<<8))<<16)>>16;
    p[k]=(f===1&&v===-999)?NaN:v*sc;
   }
   fields.push(p)
  }
  grid.arr.push(fields)
 }
 return grid;
 });
 cache.set(key,req);try{return await req}catch(e){cache.delete(key);throw e}
}
function sample(g,j,x,y){
 const {w,h,x0,y0,dx,dy,world,level}=g;
 let px=(world?((x+180)%360+360)%360:x0+wrap(x-x0-(w-1)*dx/2)+(w-1)*dx/2-x0)/dx,py=(y0-y)/dy;
 if(!world&&(px<-.0001||py<-.0001||px>w-1+.0001||py>h-1+.0001))return null;
 py=clamp(py,0,h-1);if(!world)px=clamp(px,0,w-1);
 const ix=px|0,iy=py|0,k=iy*w+ix,r=ix<w-1?k+1:world?k-ix:k,b=iy<h-1?w:0,ax=px-ix,ay=py-iy;
 const calc=a=>(a[k]*(1-ax)+a[r]*ax)*(1-ay)+(a[k+b]*(1-ax)+a[r+b]*ax)*ay;
 const a=g.arr[j];if(!a)return null;
 const u=calc(a[2]),v=calc(a[3]),z=calc(a[4]),sp=a[5]?calc(a[5]):NaN;
 return {diag:S.field>=4?calc(diagnose(g,j,S.field)):null,t:calc(a[0]),rh:calc(a[1]),u,v,z,sp,speed:Math.hypot(u,v),dir:(Math.atan2(-u,-v)*180/Math.PI+360)%360};
}
function val(p,f=S.field){return !p?NaN:f===0?p.t:f===1?p.rh:f===2?p.speed:f===3?p.z:p.diag}
function onlineBox(){
 let {left,right,top,bottom}=bounds($('#maps').clientWidth,$('#maps').clientHeight);
 return {x0:left,y0:top,dx:(right-left)/16,dy:(top-bottom)/12,w:17,h:13,world:false}
}
function queryFields(l){
 if(!l)return ['temperature_2m','relative_humidity_2m','wind_speed_10m','wind_direction_10m','pressure_msl','surface_pressure'];
 return ['temperature','relative_humidity','wind_speed','wind_direction','geopotential_height'].map(x=>x+'_'+l+'hPa').concat('surface_pressure')
}
async function api(src,coords,fields,day,signal){
 const ar=src==='era5',q=new URLSearchParams({latitude:coords.map(p=>fmt(p[1],4)).join(','),longitude:coords.map(p=>fmt(wrap(p[0]),4)).join(','),hourly:fields.join(','),models:src,wind_speed_unit:'ms',cell_selection:'nearest',timezone:'GMT',temporal_resolution:'hourly_6'});
 if(ar){q.set('start_date',day);q.set('end_date',new Date(Date.parse(day)+1728e5).toISOString().slice(0,10))}else q.set('forecast_days','3');
 let raw=await fetchJSON('https://'+(ar?'archive-':'')+'api.open-meteo.com/v1/'+(ar?'archive':'forecast')+'?'+q,signal);
 return Array.isArray(raw)?raw:[raw]
}
function readRemote(obj,fields,ms,l){
 let hr=obj.hourly,idx=hr.time.indexOf(new Date(ms).toISOString().slice(0,16));
 if(idx===-1)throw Error('所選時段缺少資料，請重新載入。');
 let a=fields.map(k=>hr[k]?.[idx]);
 if(a.some(v=>!Number.isFinite(v)))throw Error('所選模式暫缺部分資料，請改用其他模式。');
 let dir=a[3]*Math.PI/180,spd=a[2];a[2]=-spd*Math.sin(dir);a[3]=-spd*Math.cos(dir);if(l)a[4]/=10;
 return a
}
async function online(src,l,box,day,signal){
 const {w,h,x0,y0,dx,dy}=box,n=w*h,ff=queryFields(l),g={...box,level:l,src,arr:[],times:[]};
 let coords=Array.from({length:n},(_,i)=>[x0+dx*(i%w),y0-dy*Math.floor(i/w)]);
 for(let i=0;i<n;i+=75){
  let chunk=coords.slice(i,i+75),raw=await api(src,chunk,ff,day,signal);
  if(raw.length!==chunk.length)throw Error('格點數目不足。');
  if(!i){
   g.times=raw[0].hourly.time.filter(t=>parseInt(t.slice(11))%6===0).slice(0,9).map(t=>Date.parse(t+'Z'));
   if(g.times.length!==9)throw Error('下載的時段不完整。');
   g.arr=g.times.map(()=>ff.map(()=>new Float32Array(n)));
  }
  raw.forEach((r,k)=>g.times.forEach((ms,j)=>readRemote(r,ff,ms,l).forEach((v,f)=>g.arr[j][f][i+k]=v)));
 }
 return g;
}
async function loadMap(changes={},refresh=false,custom=null){
 stop();let old=S,next={...S,...changes},src=next.src,stored=isCase(src);
 if(src==='era5'){next.level=0;next.compare=false}
 if(next.compare&&next.level===next.other)next.other=next.level===500?850:500;
 let token=begin(stored?'讀取全球格點…':'連接 Open-Meteo，載入區域格點…'),signal=loadAbort.signal;
 try{
 let box=stored?null:custom||((refresh||!viewBounds||src!==old.src)?onlineBox():viewBounds);
 let data=src===old.src&&!refresh?{...mapData}:{};
 for(let l of new Set([next.level,...stored?[0]:[],...next.compare?[next.other]:[]])){
  if(!data[l])data[l]=stored?await unpack(src,l):await online(src,l,box,next.day,signal);
  if(token!==task)return;
  if(!stored&&data[l].times[0]!==data[next.level].times[0])throw Error('資料已跨日，請重新載入整個區域。');
 }
 viewBounds=box;mapData=data;S=next;frames=data[S.level].times;
 if(S.field===1&&S.src==='ncep'&&(S.level===200||S.compare&&S.other===200)){S.field=0;toast('NCEP 200 hPa 缺濕度資料，已改用氣溫。')}
 if(!stored&&refresh&&src!=='era5'&&!custom)S.idx=clamp(Math.round((Date.now()-frames[0])/216e5),0,8);
 busy();redraw();if(refresh&&!stored)toast('區域資料已載入。地圖以 17 × 13 個抽樣格點插值。')
 }catch(e){if(token!==task)return;busy();toast((e.message==='Failed to fetch'?'無法連線至資料來源。':e.message)+' '+(frames.length?'已保留原圖。':'請重新載入頁面。'),5700)}
}
function getPoint(l,x,y,j=S.idx){
 let p=mapData[l]&&sample(mapData[l],j,x,y);if(!p)return null;
 if(l)p.below=(isFinite(p.sp)?p.sp:mapData[0]?sample(mapData[0],j,x,y)?.sp:NaN)<l;
 return p
}

// On a regular latitude/longitude grid the derivatives include the spherical metric terms.
const derivedCache=new WeakMap();
const diagnosticLabels=[
 ['相對渦度','10⁻⁵ s⁻¹','顏色表示空氣在水平方向的局部旋轉。紅色為正，代表從上方看逆時針旋轉，藍色為負，代表順時針旋轉。'],
 ['水平輻散','10⁻⁵ s⁻¹','藍色負值表示空氣水平匯聚，紅色正值表示向外散開。比較低層和高層，可尋找有利於上升運動的區域。'],
 ['溫度平流','°C/3 h','紅色表示風把較暖空氣帶來，藍色表示風把較冷空氣帶來。這是平流的瞬時貢獻換算至三小時，實際氣溫變化還受其他因素影響。']
];
function diagnose(g,j,f){
 const a=g.arr[j];let cache=derivedCache.get(a);
 if(!cache){cache={};derivedCache.set(a,cache)}
 if(cache[f])return cache[f];
 const {w,h,dx,dy,world,level,src}=g,R=6371000,rad=Math.PI/180,out=new Float32Array(w*h).fill(NaN);
 const sp=a[5]||mapData[0]?.arr[j][5];
 for(let y=0;y<h;y++){
  const lat=(g.y0-y*dy)*rad;if(Math.abs(lat)>85*rad)continue;
  const dl=dx*R*rad*Math.cos(lat),dp=dy*R*rad,curvature=Math.tan(lat)/R;
  for(let x=0;x<w;x++){
   const i=y*w+x,W=x?i-1:world?i+w-1:i,E=x+1<w?i+1:world?i-w+1:i,N=y?i-w:i,D=y<h-1?i+w:i;
   if(level&&sp&&Math.min(sp[i],sp[W],sp[E],sp[N],sp[D])<level)continue;
   const vx=(E===i||W===i?1:2)*dl,vy=(N===i||D===i?1:2)*dp;
   const u=a[2],v=a[3],t=a[0];
   out[i]=f===4?1e5*((v[E]-v[W])/vx-(u[N]-u[D])/vy+u[i]*curvature):f===5?1e5*((u[E]-u[W])/vx+(v[N]-v[D])/vy-v[i]*curvature):-10800*(u[i]*(t[E]-t[W])/vx+v[i]*(t[N]-t[D])/vy);
  }
 }
 cache[f]=out;return out
}

