"use strict";
let climRange=[2016,2025],chartRows=[],chartTitle='',climMeta='',profSource='',chosenMonth=0;
const climateCache=new Map(),profileCache=new Map();
function locationUI(){
 const i=places.findIndex(p=>Math.abs(p[1]-pin[1])<.000001&&Math.abs(p[2]-pin[0])<.000001);
 return '<div class="where">'+icon('MapPin')+selectUI('city',[...places.map((p,i)=>[i,p[0]]),['x','自訂座標']],i<0?'x':i,'選擇城市')+btn('coords',loc(...pin)+icon('Pencil',14),'修改座標','coordBtn')+'</div>'
}
function wrapAnalysis(t,filter=''){
 return '<div class="analysisBody"><div class="aTitle"><h1>'+t+'</h1>'+btn('page:map',icon('Map',17)+'返回地圖','','outline')+'</div><div class="aBar">'+locationUI()+filter+'</div><div id="report"></div></div>'
}
function coordDialog(){
 modal('選擇分析位置','<div class="row"><label>緯度<input id="lat" type="number" min="-89.9" max="89.9" step="any" value="'+fmt(pin[1],4)+'" required></label><label>經度<input id="lon" type="number" min="-180" max="180" step="any" required value="'+fmt(pin[0],4)+'"></label></div><p>北緯及東經用正數，南緯及西經用負數。也可以返回地圖點選位置。</p>'+btn('acceptCoords','套用座標','','primary fullbtn'))
}
function failure(e){
 $('#report').innerHTML='<div class="paper error"><h2>未能取得這組資料</h2><p>'+esc(e.message==='Failed to fetch'?'連線中斷或供應商暫時未能回應。':e.message)+'</p><div class="row">'+btn('retry','重新載入','','outline')+btn('defaultChart','使用澳門內置個案','','primary')+'</div></div>'
}
function reportShell(title,meta,legend,details,tip,source){
 chartTitle=title;
 $('#report').innerHTML='<div class="sheetLayout"><article class="paper chart"><h2>'+esc(title)+'</h2><p class="note">'+esc(meta)+'</p><div class="series">'+legend.map(([name,col])=>'<span><i style="background:'+col+'"></i>'+name+'</span>').join('')+'</div><div id="plot"></div><div id="readChart"></div></article><section class="notes"><article class="paper">'+details+'</article><article class="hint"><h4>'+icon('Lightbulb',19)+'讀圖提示</h4><p>'+tip+'</p></article></section></div><article class="paper dataTable"><h3>數據表</h3><div class="scrollTable"><table>'+chartRows.map((r,i)=>'<tr>'+r.map(v=>i?'<td>'+esc(v)+'</td>':'<th>'+esc(v)+'</th>').join('')+'</tr>').join('')+'</table></div><p class="note">'+source+'</p></article>'
}
const stat=(k,t,b)=>'<div class="stat"><div><small>'+k+'</small><strong>'+t+'</strong></div><span>'+b+'</span></div>';
const salmon='#e46843',blue='#357fc2',mint='#007f76';
function svgInit(w,h){
 return d3.select('#plot').html('').append('svg').attr('xmlns','http://www.w3.org/2000/svg').attr('viewBox','0 0 '+w+' '+h).attr('width',w).attr('height',h).attr('role','img').attr('aria-label',chartTitle).style('font-family','Arial, sans-serif')
}
function graphText(svg,x,y,text,color='#4d6573',anchor='middle',size=13){
 return svg.append('text').attr('x',x).attr('y',y).attr('text-anchor',anchor).attr('fill',color).attr('font-size',size).text(text)
}
function segment(svg,x1,y1,x2,y2,color='#dfeaec',width=1){
 return svg.append('line').attr('x1',x1).attr('x2',x2).attr('y1',y1).attr('y2',y2).attr('stroke',color).attr('stroke-width',width)
}
function seriesPath(svg,data,x,y,col){
 const use=data.filter(d=>Number.isFinite(x(d))&&Number.isFinite(y(d)));
 svg.append('path').attr('d',d3.line().x(x).y(y)(use)).attr('fill','none').attr('stroke',col).attr('stroke-width',3).attr('stroke-linejoin','round');
 for(let a of use)svg.append('circle').attr('cx',x(a)).attr('cy',y(a)).attr('r',4.8).attr('fill','white').attr('stroke',col).attr('stroke-width',2.5)
}
function profileSelect(){
 return '<div class="filters">'+selectUI('pTime',frames.map((t,i)=>[i,stamp(t)+' '+zone()]),S.idx,'剖面時次')+'</div>'
}
async function profileView(){
 profileData=null;chartRows=[];$('#analysis').innerHTML=wrapAnalysis('單點剖面',profileSelect());
 let token=begin('整理各氣壓層資料…'),signal=loadAbort.signal;
 const [x,y]=pin,src=S.src,key=src+'|'+x+'|'+y+'|'+frames[0];
 try{
  if(src==='era5')throw Error('ERA5 區域資料只提供地面值。請在地圖切換預報模式或 NCEP 個案，再查看高空剖面。');
  let grids;
  if(isCase()){
   grids=await Promise.all(levels.map(l=>unpack(src,l)));
   profSource=mInfo()+' · 格點插值'
  }else{
   profSource=srcs[src]+' · Open-Meteo 單點模式格點';
   if(!profileCache.has(key)){
    let fields=Array.from(new Set(levels.flatMap(queryFields))),raw=await api(src,[[x,y]],fields,S.day,signal);profileCache.set(key,raw[0]);
   }
   const d=profileCache.get(key);
   grids=levels.map(l=>({level:l,w:2,h:2,world:false,dx:1,dy:1,x0:x,y0:y,arr:frames.map(ms=>readRemote(d,queryFields(l),ms,l).map(n=>[n,n,n,n]))}))
  }
  if(token!==task)return;
  let all=grids.map(g=>({...sample(g,S.idx,x,y),l:g.level})),sp=all[0].sp;
  profileData=all.map(a=>({...a,below:a.l>sp}));busy();profilePlot()
 }catch(e){if(token===task){busy();failure(e)}}
}
function profilePlot(){
 const d=profileData,rows=d.slice(1).filter(a=>!a.below),air=d[0];
 let a=d.find(r=>r.l===850),b=d.find(r=>r.l===500),wind=d3.greatest(rows,x=>x.speed);
 let shear=Math.hypot(a.u-b.u,a.v-b.v),title=pin[2]+'上空的氣溫與風速',meta=clock()+' '+zone()+' · '+profSource;
 chartRows=[['氣壓層','高度 (m)','氣溫 (°C)','濕度 (%)','風速 (m/s)','風向 (來向)','備註'],...d.map(r=>r.below?[at(r.l),'—','—','—','—','—','地面以下']:[at(r.l),r.l?fmt(r.z*10,0):'—',fmt(r.t),fmt(r.rh,0),fmt(r.speed),windName(r)+(r.speed>=.25?' '+Math.round(r.dir)%360+'°':''),!r.l?'地面氣壓 '+fmt(r.sp)+' hPa':''])];
 let details='<h3>垂直結構</h3>'+stat('近地面氣溫',fmt(air.t)+' °C',windName(air))+
 stat('所選氣壓層中風速最大',fmt(wind.speed)+' m/s',wind.l+' hPa')+
 (a.below||b.below?'<p class="note">850 或 500 hPa 位於地面以下，不計算兩層差值。</p>':stat('850 與 500 hPa 溫差',fmt(a.t-b.t)+' °C','下層減上層')+stat('兩層風向量差的大小',fmt(shear)+' m/s','850 至 500 hPa'));
 reportShell(title,meta,[['氣溫 °C · 下軸',salmon],['風速 m/s · 上軸',mint]],details,'沿左軸往上看，氣壓越低，位置越高。橙線向右表示氣溫較高，綠線向右表示風速較大。試點選不同高度讀數。','等壓面按氣壓對數排列。溫差與風向量差只概括垂直結構，不能單獨用來預測雷暴。資料來自 '+profSource+'。');
 let w=$('#plot').clientWidth<480?400:710,h=404,left=55,right=w-25,top=45,bottom=h-46;
 let svg=svgInit(w,h),ys=d3.scaleLog([1000,200],[bottom,top]),xt=d3.scaleLinear(d3.extent(rows,r=>r.t),[left,right]).nice(6),xw=d3.scaleLinear([0,d3.max(rows,r=>r.speed)+1],[left,right]).nice(5);
 graphText(svg,left-10,top-16,'hPa','#586f7a','end');
 for(let t of xt.ticks(w>500?7:4)){segment(svg,xt(t),top,xt(t),bottom,'#edf2f4');graphText(svg,xt(t),bottom+25,t,salmon)}
 for(let t of xw.ticks(5))graphText(svg,xw(t),top-16,t,mint);
 for(let r of d.slice(1)){
  let y=ys(r.l);segment(svg,left,y,right,y);graphText(svg,left-9,y+4,r.l,r.below?'#a4b4b9':'#455c69','end')
 }
 seriesPath(svg,rows,r=>xt(r.t),r=>ys(r.l),salmon);seriesPath(svg,rows,r=>xw(r.speed),r=>ys(r.l),mint);
 let highlight=segment(svg,left,0,right,0,'#006f6966',2).attr('stroke-dasharray','4 5');
 function show(r){
  highlight.attr('y1',ys(r.l)).attr('y2',ys(r.l));$('#readChart').textContent=r.l+' hPa   ·   '+fmt(r.z*10,0)+' m   ·   '+fmt(r.t)+' °C   ·   '+windName(r)+' '+fmt(r.speed)+' m/s'
 }
 show(rows.find(r=>r.l===(S.level||500))||rows[0]);
 svg.on('pointermove click',e=>{let y=d3.pointer(e)[1];show(d3.least(rows,d=>Math.abs(ys(d.l)-y)))})
}
const fullYear=new Date().getUTCFullYear()-1;
function climateSelect(){
 let years=d3.range(fullYear,1939,-1).map(y=>[y,y+' 年']);
 return '<div class="filters">'+selectUI('cStart',years,climRange[0],'起始年份')+'至'+selectUI('cEnd',years,climRange[1],'結束年份')+btn('calc','計算','','primary')+'</div>'
}
async function climateView(){
 climateData=null;chartRows=[];$('#analysis').innerHTML=wrapAnalysis('氣候統計',climateSelect());
 let token=begin('整理 ERA5 每日氣溫和降水…'),signal=loadAbort.signal;
 let [x,y]=pin,[start,end]=climRange;
 let local=places.some(p=>Math.abs(p[1]-y)<.000001&&Math.abs(p[2]-x)<.000001)&&start>=2016&&end<=2025,key=[x,y,local?'local':start+'-'+end].join('/');
 try{
  if(!climateCache.has(key)){
   let url=local?'data/cl-'+(+fmt(y,2))+','+(+fmt(x,2))+'.json':'https://archive-api.open-meteo.com/v1/archive?'+new URLSearchParams({latitude:fmt(y,4),longitude:fmt(x,4),start_date:start+'-01-01',end_date:end+'-12-31',daily:'temperature_2m_mean,temperature_2m_max,temperature_2m_min,precipitation_sum',models:'era5',timezone:'auto'});
   let d=await fetchJSON(url,signal);
   if(token!==task)return;climateCache.set(key,d)
  }
  let raw=climateCache.get(key),d=raw.daily,n=end-start+1;
  const months=d3.range(12).map((_,m)=>({m:m+1,temp:[],high:[],low:[],rain:0,wet:0}));
  d.time.forEach((date,i)=>{
   let year=+date.slice(0,4);if(year<start||year>end)return;
   let group=months[+date.slice(5,7)-1];
   let t=d.temperature_2m_mean[i],r=d.precipitation_sum[i],hi=d.temperature_2m_max[i],lo=d.temperature_2m_min[i];
   if(![t,r,hi,lo].every(Number.isFinite))throw Error('此處的 ERA5 資料缺測，請更換日期或位置。');
   group.temp.push(t);group.high.push(hi);group.low.push(lo);group.rain+=r;if(r>=1)group.wet++
  });
  if(d3.sum(months,r=>r.temp.length)!==(Date.UTC(end+1,0,1)-Date.UTC(start,0,1))/864e5)throw Error('資料未涵蓋整個統計期。');
  climateData=months.map(r=>({m:r.m,t:d3.mean(r.temp),hi:d3.mean(r.high),lo:d3.mean(r.low),pr:r.rain/n,wet:r.wet/n,count:r.temp.length}));
  climMeta=start+'–'+end+' 年 · ERA5 再分析 · '+raw.timezone+' · '+n+' 年';
  busy();climatePlot()
 }catch(e){if(token===task){busy();failure(e)}}
}
function climatePlot(){
 let r=climateData,hottest=d3.greatest(r,k=>k.t),wet=d3.greatest(r,k=>k.pr),cold=d3.least(r,k=>k.t),mean=d3.sum(r,k=>k.t*k.count)/d3.sum(r,k=>k.count);
 chartRows=[['月份','平均氣溫 (°C)','平均日最高溫 (°C)','平均日最低溫 (°C)','平均月降水 (mm)','平均降水日數 (≥1 mm)'],...r.map(a=>[a.m+' 月',fmt(a.t),fmt(a.hi),fmt(a.lo),fmt(a.pr),fmt(a.wet)])];
 let details='<h3>統計期摘要</h3>'+stat('期內平均氣溫',fmt(mean)+' °C',climRange[0]+'–'+climRange[1])+stat('平均每年降水量',fmt(d3.sum(r,k=>k.pr))+' mm','全年')+stat('最暖月份',fmt(hottest.t)+' °C',hottest.m+' 月')+stat('降水最多的月份',fmt(wet.pr)+' mm',wet.m+' 月');
 reportShell(pin[2]+'每月氣溫與降水',climMeta,[['月平均氣溫 °C · 左軸',salmon],['平均月降水量 mm · 右軸',blue]],details,'先沿橙線找出最暖和最冷的月份，再看藍色柱形。'+pin[2]+'最暖月和最冷月的平均氣溫相差 '+fmt(hottest.t-cold.t)+' °C。點月份可查看降水日數。','資料由 Open-Meteo 提供，使用 ERA5 再分析格點。每月氣溫取所有相應日期的平均，降水量為各年月累積量的平均。降水日以每日降水至少 1 mm 計。此為所選期間的統計，並非氣象站官方氣候常值。');
 let w=$('#plot').clientWidth<480?400:710,h=390,left=44,right=w-47,top=33,bottom=h-39,dx=(right-left)/12;
 const svg=svgInit(w,h),xt=m=>left+(m-.5)*dx,yt=d3.scaleLinear([Math.floor(cold.t/5)*5-5,Math.ceil(hottest.t/5)*5+5],[bottom,top]),yr=d3.scaleLinear([0,Math.max(1,wet.pr*1.13)],[bottom,top]).nice(5);
 for(let t of yt.ticks(6)){segment(svg,left,yt(t),right,yt(t));graphText(svg,left-10,yt(t)+4,t,salmon,'end')}
 for(let t of yr.ticks(5))graphText(svg,right+7,yr(t)+4,t,blue,'start');
 for(let a of r){
  let x=xt(a.m);svg.append('rect').attr('class','rain').attr('x',x-dx*.32).attr('width',dx*.64).attr('y',yr(a.pr)).attr('height',bottom-yr(a.pr)).attr('rx',4).attr('fill','#82beec');
  graphText(svg,x,bottom+23,a.m+(w>500?' 月':''))
 }
 seriesPath(svg,r,d=>xt(d.m),d=>yt(d.t),salmon);
 function show(m){
  chosenMonth=m;svg.selectAll('.rain').attr('fill',(_,i)=>i===m-1?blue:'#8cc6ee');
  let a=r[m-1];$('#readChart').textContent=a.m+' 月   ·   '+fmt(a.t)+' °C   ·   '+fmt(a.pr)+' mm   ·   降水 '+fmt(a.wet)+' 天'
 }
 show(chosenMonth||wet.m);svg.on('pointermove click',e=>show(clamp(1+Math.floor((d3.pointer(e)[0]-left)/dx),1,12)))
}
function analysisExport(){
 if(!chartRows.length)return toast('請先選擇有資料的位置和時期。');
 modal('匯出分析結果',btn('graphPng',icon('Image')+'下載圖表 PNG','','choice')+btn('graphCsv',icon('Table2')+'下載數據 CSV','','choice'))
}
function graphPng(){
 let chart=$('#plot svg'),svg=new XMLSerializer().serializeToString(chart),img=new Image(),url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
 img.onload=()=>{
  let cn=document.createElement('canvas'),w=img.width,h=img.height,c=makeCanvas(cn,w+40,h+155,3);c.fillStyle='#fff';c.fillRect(0,0,w+40,h+155);c.fillStyle='#102f3b';c.font='bold 19px sans-serif';c.fillText(chartTitle,20,32,w);
  c.font='14px sans-serif';c.fillText($('.chart .note').textContent+'  ·  '+loc(...pin),20,60,w);
  $$('.series span').forEach((el,i)=>{c.fillStyle=el.querySelector('i').style.background;c.fillText(el.textContent,20+i*w/2,88,w/2-5)});
  c.drawImage(img,20,104);c.fillStyle='#536a72';c.font='12px sans-serif';c.fillText('等壓線 ISOBAR   /   '+(page==='climate'?'Open-Meteo · ERA5 · CC BY 4.0':sourceNote()),20,h+132,w);
  cn.toBlob(blob=>saveFile(blob,chartTitle+'.png'));URL.revokeObjectURL(url)
 };img.src=url
}
const sourceNote=()=>isCase()?S.src==='ncep'?'NOAA PSL · NCEP/NCAR Reanalysis 1':'NOAA / NCEP GFS':'Open-Meteo · '+srcs[S.src]+' · CC BY 4.0';
function analysisAction(k){
 switch(k){
 case 'coords':coordDialog();break;
 case 'acceptCoords':if(!$('#lon').reportValidity()||!$('#lat').reportValidity())return;
  let x=+$('#lon').value,y=+$('#lat').value;pin=[x,y,labelPoint(x,y)];S.selected=null;$('#box').close();showPage(page);break;
 case 'calc':let a=+$('#cStart').value,b=+$('#cEnd').value;
  if(a>b)return toast('開始年份應早於或等於結束年份。');
  climRange=[a,b];climateView();break;
 case 'retry':showPage(page);break;
 case 'defaultChart':pin=[113.55,22.2,'澳門'];S.selected=null;climRange=[2016,2025];
  if(page==='profile')loadMap({src:'gfs',day:'',idx:0},true).then(()=>showPage('profile'));else showPage('climate');break;
 case 'graphPng':$('#box').close();graphPng();break;
 case 'graphCsv':$('#box').close();csvFile([[chartTitle,$('.chart .note').textContent,loc(...pin),page==='climate'?'ERA5 / Open-Meteo CC BY 4.0':sourceNote()],...chartRows],chartTitle);break
 }
}
function analysisChange(t){
 if(t.id==='city'){
  if(t.value==='x'){t.value=String(places.findIndex(p=>Math.abs(p[1]-pin[1])<.000001&&Math.abs(p[2]-pin[0])<.000001));if(!t.value)t.value='x';coordDialog();return}
  let [name,y,x]=places[+t.value];pin=[x,y,name];S.selected=null;showPage(page)
 }else if(t.id==='pTime'){S.idx=+t.value;profileView()}
}
let plotTimer;
window.addEventListener('resize',()=>{clearTimeout(plotTimer);plotTimer=setTimeout(()=>{if(!$('#plot'))return;if(page==='profile'&&profileData)profilePlot();if(page==='climate'&&climateData)climatePlot()},180)});

