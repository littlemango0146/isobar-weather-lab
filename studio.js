"use strict";
let playing=null,interval=1500,guidePage=0,modalTitle='',wide=false;
const chapters=[['layer','Layers','圖層'],['paint','PencilLine','標繪'],['style','SlidersHorizontal','樣式']];
const icoList=(list,active,prefix)=>list.map(([k,i,t])=>btn(prefix+':'+k,icon(i,18)+'<span>'+t+'</span>',t,k===active?'on':'')).join('');
function topbar(){
 $('#pages').innerHTML=icoList([['map','Map','天氣製圖'],['profile','ChartSpline','單點剖面'],['climate','ChartColumn','氣候統計']],page,'page');
 $('#actions').innerHTML=btn('guide',icon('BookOpen',18)+'<span>新手指南</span>','新手指南','guidebtn')+(page==='map'?btn('project',icon('FolderOpen',18)+'<span>專案</span>','專案','projbtn'):'')+btn('export',icon('Download',17)+'<span>匯出</span>','匯出','primary')
}
function selectUI(id,vals,value,title,cls=''){
 return '<div class="select '+cls+'"><select id="'+id+'" aria-label="'+title+'" title="'+title+'">'+options(vals,value)+'</select>'+icon('ChevronDown',15)+'</div>'
}
const lineIcon=(color,dash=false)=>'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="'+color+'" stroke-width="1.8" stroke-linecap="round" '+(dash?'stroke-dasharray="3 3"':'')+'><path d="M2 14C7 13 6 4 13 6S19 7 22 4M2 20C11 19 7 10 15 12S21 13 22 11"/></svg>';
function toggle(k,i,t,disable=false){
 return btn('toggle:'+k,'<span class="tiny">'+i+'</span><span>'+t+'</span><i class="switch"></i>',t,'toggle '+(S[k]?'checked':''),'aria-pressed="'+S[k]+'" '+(disable?'disabled':''))
}
const range=(k,t,a,b,step,fmtx='')=>'<label class="range"><span>'+t+'</span><input aria-label="'+t+'" type="range" min="'+a+'" max="'+b+'" step="'+step+'" value="'+S[k]+'" data-val="'+k+'"><output>'+S[k]+fmtx+'</output></label>';
const lead=(h,x='')=>'<div class="lead"><h3>'+h+'</h3>'+x+'</div>';
function drawIcon(k){
 let line='<path d="M2 14H32" stroke="currentColor" stroke-width="2.5"/>';
 if(k==='cold')line+='<path d="M5 14l5-8 5 8M19 14l5-8 5 8"/>';
 if(k==='warm')line+='<path d="M4 14a6 6 0 0112 0M18 14a6 6 0 0112 0"/>';
 if(k==='still')line+='<path d="M5 14l5-8 5 8"/><path d="M17 13h15v2h-2a6 6 0 01-12 0h-1" fill="#d64a4c"/>';
 if(k==='occluded')line+='<path d="M4 14a6 6 0 0112 0M18 14l5-8 5 8"/>';
 if(k==='trough')line='<path d="M5 21Q22 17 27 2" fill="none" stroke="currentColor" stroke-dasharray="8 3" stroke-width="3"/>';
 if(k==='high'||k==='low')return '<b style="font:800 23px Arial;color:'+(k==='high'?'#1452af':'#c82e43')+'">'+(k==='high'?'H':'L')+'</b>';
 if(['pen','move','text'].includes(k))return icon({pen:'PenLine',move:'Hand',text:'Type'}[k],21);
 return '<svg viewBox="0 0 34 24" width="34" height="24" style="color:'+({cold:'#145dcf',warm:'#d64a4c',still:'#145dcf',occluded:'#812f9f',trough:'#8d3030'})[k]+'" fill="currentColor">'+line+'</svg>'
}
function layerUI(){
 let shade=['Thermometer','Droplets','Wind','Gauge'],varBtns=[0,2,1,3].map(f=>btn('field:'+f,icon(shade[f],19)+(f===3?(S.level?'位勢高度':'氣壓'):f===1?'濕度':varLabels[f]),variable(S.level,f),'field f'+f+' '+(S.field===f&&S.shade?'active':''),'aria-pressed="'+(S.field===f&&S.shade)+'"')).join('');
 let model=srcs[S.src],from=S.src==='gfs'?'2026/12/20 00Z · 1°':S.src==='ncep'?'2024/07/01 · 2.5°':S.src==='era5'?S.day+' · 區域':'區域抽樣 · 17 × 13';
 let info=S.level?S.level+' hPa 大約在海拔 '+heights[levels.indexOf(S.level)].slice(2)+'。等高線越密，通常代表高空風越強。':'等壓線越密，代表相同距離內氣壓變化越大，風通常也越強。';
 if(S.field===1)info='相對濕度接近 100% 時，空氣接近飽和。還要有合適的上升及凝結條件，才可能降雨。';
 if(S.field===2)info='流線表示空氣移動的方向。點一下地圖，可以讀取當地的風速和風從哪裏吹來。';
 if(S.field>=4)info=diagnosticLabels[S.field-4][2];
 if(S.values)info='左上是氣溫 (°C)，左下是濕度 (%)，右上是'+(S.level?'位勢高度 (dam)':'氣壓 (hPa)')+'，右下是風速 (m/s)。';
 return '<section>'+lead('資料來源',btn('source',icon('RefreshCw',14)+'更新資料','載入預報或更換資料','textbtn'))+
 btn('source','<span class="dataicon">'+icon('Database',20)+'</span><span class="sourcecopy"><strong>'+model+'</strong><small>'+from+'</small></span>'+icon('ChevronDown',17),'選擇資料來源','source')+'</section>'+
 '<section>'+lead('填色圖層',ib('toggle:shade',S.shade?'Eye':'EyeOff',S.shade?'隱藏填色':'顯示填色','mini'))+'<div class="fields">'+varBtns+'</div>'+btn('diagnostic',icon('Activity',17)+(S.field>=4?'診斷 · '+variable():'天氣診斷')+icon('ChevronRight',16),'天氣診斷','diagBtn '+(S.field>=4?'active':''))+'</section>'+
 '<section class="toggles">'+lead('疊加圖層',btn('resetLayer','重設','重設圖層','textbtn muted'))+
 toggle('contour',lineIcon('#345576'),S.level?'等高線':'等壓線')+
 toggle('wind',icon('Wind',21),S.windtype==='flow'?'風場流線':S.windtype==='arrows'?'風向箭頭':'風羽')+
 toggle('centres','<b class="hl">H<i>L</i></b>',S.level?'高低值中心':'高低壓中心')+
 toggle('temp',lineIcon('#cb6260',true),'等溫線')+
 toggle('values',icon('Grid2x2',18),'格點數值')+'</section>'+
 '<article class="hint"><h4>'+icon('Lightbulb',18)+'讀圖提示'+ib('guide:1','CircleHelp','讀圖教學','mini')+'</h4><p>'+info+'</p></article>';
}
function paintUI(){
 return '<section>'+lead('天氣符號')+'<div class="drawTools">'+Object.keys(drawTools).map(k=>btn('draw:'+k,drawIcon(k)+drawTools[k],drawTools[k],draw===k?'active':'')).join('')+'</div></section><section>'+lead('畫筆與文字顏色')+'<div class="swatches">'+['#143d50','#1262cc','#de373d','#008572','#8f4399','#fc9b29'].map(col=>btn('color:'+col,col===swatch?icon('Check',16):'','選取顏色 '+col,'','style="background:'+col+'"')).join('')+'</div></section><section class="history">'+btn('undo',icon('Undo2',17)+'復原','復原','',' '+(!S.marks.length?'disabled':''))+btn('redo',icon('Redo2',17)+'重做','重做','',undoStack.length?'':'disabled')+btn('clear',icon('Trash2',16)+'清除','清除所有標記','',S.marks.length?'':'disabled')+'</section><article class="hint"><h4>'+icon('PencilLine',17)+'標繪方法</h4><p>拖曳畫出鋒線，反方向畫可翻轉符號。點一下放置中心或文字。標記會保留在各時次的同一地點。</p></article>'
}
function styleUI(){
 return '<section>'+lead('填色方案',btn('resetStyle','重設','','textbtn'))+[0,1,2].map(k=>btn('palette:'+k,['氣象色譜','海洋藍','色覺友善'][k]+'<i style="background:linear-gradient(90deg,'+(k===0?(palette[S.field]||['#275fa6','#fff','#c43c32']):k===1?['#f2fafa','#349da7','#3e356e']:['#44216e','#218d91','#f4e740']).join(',')+')"></i>'+(S.palette===k?icon('Check',16):''),'','pal '+(S.palette===k?'chosen':''))).join('')+range('opacity','不透明度',0,100,1,'%')+'</section>'+
 '<section>'+lead('線條與風場')+'<label class="pair">等值線間距'+selectUI('spacing',[2,4,5,6,8,10].map(v=>[v,v*(S.level&&S.level<=300?2:1)+(S.level?' dam':' hPa')]),S.spacing,'等值線間距')+'</label><label class="pair">風場樣式'+selectUI('windtype',[['flow','動態流線'],['arrows','風向箭頭'],['barbs','氣象風羽']],S.windtype,'選擇風場樣式')+'</label>'+range('density','符號密度',.5,1.8,.1,'×')+range('labels','地名大小',.8,1.5,.1,'×')+'</section><section>'+lead('底圖')+toggle('cities',icon('MapPin',18),'城市名稱')+toggle('grid',icon('Grid3x3',18),'經緯網格')+toggle('borders',icon('Map',18),'行政邊界')+'</section>'
}
function renderTools(){
 let st=$('#tools').scrollTop;
 $('#tabs').innerHTML=icoList(chapters,tab,'tab')+ib('closeSide','X','關閉工具','mobile');
 $('#tools').innerHTML=tab==='layer'?layerUI():tab==='paint'?paintUI():styleUI();$('#tools').scrollTop=st;
 $('#mobiletools').innerHTML=icoList(chapters,'','tab')+btn('source',icon('Database',18)+'資料','選擇資料來源');
 $('#panels').classList.toggle('drawing',draw!=='move');let hint=$('#drawingHint');hint.hidden=draw==='move';hint.innerHTML=drawTools[draw]+' · '+(['high','low','text'].includes(draw)?'點選放置':'拖曳繪製')+btn('undo',icon('Undo2',16),'復原')+btn('draw:move','完成')
}
function ribbon(){
 $('#ribbon').innerHTML=selectUI('mobileLevel',levels.map((v,i)=>[v,v?at(v)+' · '+heights[i]:'地面 · 近地面']),S.level,'氣壓層','mobileLevel')+'<div class="levs">'+levels.map((v,i)=>btn('level:'+v,v||'地面',at(v)+' · '+heights[i],S.level===v?'sel':'','aria-pressed="'+(S.level===v)+'"')).join('')+'<small>hPa</small></div><div class="mapActions">'+selectUI('region',[...Object.keys(regions).map(k=>[k,k]),['自訂','自訂範圍']],S.region,'地圖範圍','reg')+
 btn('compare',icon('Columns2',17)+'<span>對照</span>','雙圖對照',S.compare?'sel':'')+ib('wide',wide?'Minimize':'Maximize','切換全圖模式')+'</div>';
 $('#zoom').innerHTML=ib('zoomIn','Plus','放大')+ib('zoomOut','Minus','縮小')+ib('home','LocateFixed','回到東亞');
}
function overlay(){
 if(!frames.length)return;
 const top=(l,i)=>{
 let str=at(l)+(S.shade?' '+variable(l):' 天氣分析')+(S.contour&&(!S.shade||S.field!==3)?' · '+(l?'等高線':'等壓線'):'');
 let title=i?selectUI('other',levels.filter(x=>x!==S.level).map(x=>[x,at(x)+' '+(S.shade?variable(x):'分析')]),l,'對照氣壓層'):str;
 return '<div class="corner '+(i?'other':'')+'"><strong>'+title+'</strong><small>'+clock().replaceAll('-','/')+' <em>'+zone()+'</em></small></div>'
 };
 let ls=S.compare?[S.level,S.other]:[S.level];
 if($('#panels').childElementCount!==ls.length)$('#panels').innerHTML=ls.map((l,i)=>'<div class="panel" data-i="'+i+'"><canvas class="base"></canvas><canvas class="flow"></canvas><canvas class="front"></canvas><canvas class="sketch"></canvas><div class="meta"></div></div>').join('');
 $$('.meta').forEach((el,i)=>el.innerHTML=top(ls[i],i));
 let scales=ls.filter((l,i)=>!i||S.field===3&&S.shade);
 $('#legend').innerHTML=S.shade?scales.map(l=>{
 let a=scaleFor(l),color=d3.range(17).map(i=>a.colors(i/16)).join(',');
 return '<div class="scale"><b>'+(S.compare&&S.field===3?(l?l+' ':'地面 '):'')+variable(l)+' <em>'+unit(l)+'</em></b><div class="key"><i style="background:linear-gradient(90deg,'+color+')"></i><div>'+a.ticks.map(t=>'<span>'+t+'</span>').join('')+'</div></div></div>'
 }).join(''):'<div class="monoKey">'+(S.contour?lineIcon('#254465')+(S.level?'等高線 (dam)':'等壓線 (hPa)'):'')+(S.temp?lineIcon('#af4146',true)+'等溫線 (°C)':'')+(!S.contour&&!S.temp?'天氣分析':'')+'</div>';
 $('#mobileData').innerHTML=btn('source',mInfo()+' · '+(isCase()?'內置個案':'線上資料'),'查看資料來源');
}
function timeline(){
 let times=frames.map((t,i)=>{
 let a=stamp(t),day=a.slice(5,10).replace('-','/');
 return btn('frame:'+i,'<span>'+a.slice(11,16)+'</span><small>'+(!i||stamp(frames[i-1]).slice(0,10)!==a.slice(0,10)||i%2===0&&i&&stamp(frames[i-2]).slice(0,10)!==a.slice(0,10)&&window.innerWidth<=740?day:'')+'</small>',a+' '+zone(),i===S.idx?'current':'')
 }).join('');
 $('#timeline').innerHTML='<div class="playControls">'+ib('prev','SkipBack','上一時次')+ib('play',playing?'Pause':'Play',playing?'暫停':'播放','play')+ib('next','SkipForward','下一時次')+'</div><div id="scrub"><input aria-label="時間軸" type="range" min="0" max="8" step="1" value="'+S.idx+'" style="--pos:'+S.idx*12.5+'%"><div class="ticks">'+times+'</div></div><div class="timeOptions">'+btn('speed',({3000:'0.5×',1500:'1×',750:'2×',375:'4×'})[interval],'播放速度','speed')+btn('utc',S.utc?'UTC':'UTC+8','切換時區','utc')+'</div>'
}
function redraw(){
 if(page!=='map')return;
 ribbon();renderTools();overlay();timeline();requestMap()
}
function timeFrame(n,fromRange=false){
 S.idx=(n+9)%9;overlay();
 if(!fromRange)timeline();else{
 $('#scrub input').style.setProperty('--pos',S.idx*12.5+'%');$$('.ticks button').forEach((b,j)=>b.classList.toggle('current',j===S.idx))
 }
 requestMap()
}
function stop(){
 if(playing){clearInterval(playing);playing=null;timeline()}
}
function play(){if(playing)stop();else{playing=setInterval(()=>timeFrame(S.idx+1),interval);timeline()}}
function placePopup(){
 let el=$('#point');el.hidden=true;if(!S.selected)return;
 let [lon,lat,i]=S.selected,v=views[i]||views[0],l=v.l,p=getPoint(l,lon,lat);
 if(!p)return;let [x,y]=v.xy(lon,lat);
 if(x<0||y<0||x>v.w||y>v.h)return;
 let pos=loc(lon,lat),name=pin[2]||'自選位置';
 el.innerHTML='<div class="lead"><h3>'+esc(name)+' · '+at(l)+'</h3>'+ib('dismiss','X','關閉讀數','mini')+'</div><small>'+pos+'</small>'+
 (p.below?'<p>這個氣壓層位於地面以下，請改選較高的一層。</p>':'<div class="readout">'+[['氣溫',fmt(p.t)+' °C'],['相對濕度',fmt(p.rh,0)+' %'],[windName(p),fmt(p.speed)+' m/s'],[l?'位勢高度':'海平面氣壓',fmt(p.z)+' '+(l?'dam':'hPa')],...(S.field>=4?[[variable(l),fmt(p.diag,2)+' '+unit(l)]]:[])].map(([t,a])=>'<div><small>'+t+'</small><b>'+a+'</b></div>').join('')+'</div>')+
 '<div class="row">'+btn('page:profile',icon('ChartSpline',16)+'查看剖面','','primary')+btn('page:climate','氣候統計','','outline')+'</div>';
 el.hidden=false;let a=$('#maps');x+=v.dom.offsetLeft; y+=v.dom.offsetTop;
 el.style.left=clamp(x+el.offsetWidth+25<a.clientWidth?x+15:x-el.offsetWidth-15,8,a.clientWidth-el.offsetWidth-8)+'px';
 el.style.top=clamp(y-el.offsetHeight*.5,8,a.clientHeight-el.offsetHeight-8)+'px'
}
function modal(title,content,cls=''){
 let b=$('#box');modalTitle=title;stop();b.className=cls;
 b.innerHTML='<div class="modalHead"><h2>'+title+'</h2>'+ib('close','X','關閉')+'</div><div class="modalBody">'+content+'</div>';
 if(!b.open)b.showModal();b.scrollTop=0
}
function sourceDialog(){
 let cards=[['gfs','2026/12/20 00 UTC 起報 · 全球 1°','冬季'],['ncep','2024/07/01 00 UTC 起 · 全球 2.5°','夏季']];
 modal('選擇氣象資料','<h3>內置個案</h3><p>每組有 9 個時次，間隔 6 小時。可平移至全球各地，切換氣壓層或做雙圖對照。</p>'+cards.map(([k,d,s])=>btn('sourceCase:'+k,icon(k==='gfs'?'Snowflake':'Sun',22)+'<span><strong>'+srcs[k]+' · '+s+'</strong><small>'+d+'</small></span>'+icon(S.src===k?'CircleCheck':'ChevronRight',18),'','choice '+(S.src===k?'active':''))).join('')+
 btn('classic',icon('Map',17)+'套用傳統 500 hPa 分析圖','','textbtn')+'<hr><h3>線上區域資料</h3><p>以目前地圖範圍抽取 17 × 13 點，經插值製圖。放大地圖後可再次載入以增加局部細節。</p>'+
 selectUI('modelSelect',[['gfs_global','最新預報 · NOAA GFS'],['ecmwf_ifs025','最新預報 · ECMWF IFS 0.25°'],['cma_grapes_global','最新預報 · CMA GRAPES'],['era5','歷史地面 · ERA5 再分析']],isCase()?'gfs_global':S.src,'選擇模式','full')+
 '<div id="dateArea" '+(S.src==='era5'?'':'hidden')+'><label>起始日期（UTC）<input id="historyDay" type="date" min="1940-01-01" max="'+archiveMax()+'" value="'+(S.day||'2024-07-01')+'"></label></div><p class="note">預報由今日 00 UTC 開始。ERA5 地面資料可按日期查詢。Open-Meteo 免費接口有用量限制，建議先用內置個案練習。</p>'+
 '<div class="row">'+btn('credits','資料說明','','outline')+btn('remote',icon('CloudDownload',18)+'載入區域資料','','primary')+'</div>')
}
function credits(){
 modal('資料與讀圖說明',`<h3>固定個案</h3><p><a href="https://registry.opendata.aws/noaa-gfs-bdp-pds/" target="_blank" rel="noopener">NOAA / NCEP GFS</a> 取自 2026 年 12 月 20 日 00 UTC 起報的 1° 全球 GRIB2，第 0 至 48 小時，每 6 小時一幅。第 0 小時為分析場。</p>
 <p><a href="https://psl.noaa.gov/data/gridded/data.ncep.reanalysis.html" target="_blank" rel="noopener">NCEP/NCAR Reanalysis 1</a> 由美國 NOAA PSL（Boulder, Colorado）提供，2024 年 7 月 1 日至 3 日 00 UTC，2.5°。近地溫濕度和風取自 σ = 0.995，200 hPa 不提供濕度。</p>
 <h3>區域預報與氣候</h3><p>經 <a href="https://open-meteo.com/en/docs" target="_blank" rel="noopener">Open-Meteo</a> 查詢 NOAA GFS、ECMWF IFS、CMA GRAPES 預報及 <a href="https://open-meteo.com/en/docs/historical-weather-api" target="_blank" rel="noopener">ERA5</a> 再分析。氣候資料包含經修改的歐盟 Copernicus 氣候變化服務資料。資料採 <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>，免費接口供非商業使用。線上查詢會送出座標及日期。</p>
 <h3>計算方法與限制</h3><p>除 NCEP 個案外，地面圖顯示 2 m 溫濕度、10 m 風和海平面氣壓。高空圖用位勢高度，1 dam = 10 m。數值採雙線性插值，內置個案的等值線作平滑處理，H / L 代表視窗內局部極值。風速由東、北向分量合成，風向表示來向。灰色表示低於地面或超出取樣範圍。</p>
 <p>經緯度底圖由 <a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener">Natural Earth</a> 提供，經 world-atlas 及 D3 整理。底圖只作定位。放大插值圖不會提高原始資料解像度。教學用圖，請以當地氣象部門的預警為準。</p>`+btn('source','選擇氣象資料','','primary'))
}
function textDialog(pt){
 modal('新增文字','<label>標註內容<input id="markText" type="text" maxlength="45" placeholder="例如　冷空氣南下"></label>'+btn('placeText','放置文字','','primary fullbtn'));
 $('#markText').focus();$('#markText').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('#box [data-do=placeText]').click()};
 $('#box [data-do=placeText]').onclick=()=>{let s=$('#markText').value.trim();if(!s)return;markStart({type:'text',pts:[pt],text:s,color:swatch});$('#box').close();redraw()}
}
function guide(n=0){
 guidePage=n;
 const slides=[
 ['先從澳門開始','MapPin','在地圖上點一下澳門，讀出氣溫、相對濕度、風速和海平面氣壓。拖曳地圖可換位置，雙指或滾輪可以縮放。','試一試，點擊讀數卡上的「查看剖面」，看看澳門上空哪一層最冷。','定位澳門'],
 ['讀懂線條和顏色','Layers','底色對應下方色帶。地面圖的深色線連起相同海平面氣壓的位置。H 是局部高壓，L 是局部低壓。紅色虛線連起氣溫相同的地方。','在同一緯度找兩處等壓線疏密不同的地方，點選比較風速。地面摩擦也會影響風速。','觀察地面風速'],
 ['從地面看到高空','ChartSpline','氣壓隨高度增加而降低。500 hPa 圖顯示氣壓恰好是 500 hPa 的位置有多高。線上的 580 代表 5,800 米。','在對照圖比較地面和 500 hPa 的風向。下方按播放，兩張圖會同步改變。','開啟雙圖對照'],
 ['自己畫一張天氣圖','PencilLine','在「標繪」選冷鋒，沿冷暖空氣交界拖曳。藍色三角形指向冷空氣推進方向。暖鋒則用紅色半圓。畫反時可按復原，再反向拖曳。','看一看風向和溫度的變化再判斷鋒面位置。匯出 PNG 會保留標記，專案檔則可以重新編輯。','開始標繪'],
 ['天氣與氣候有何不同？','ChartColumn','一張天氣圖描繪某一刻的大氣。氣候統計會把多年的資料分月整理，更容易看出季節規律。','在澳門的月平均氣溫曲線與降雨柱形圖中，找出最暖和雨量最多的月份。兩者相同嗎？','查看澳門氣候']
 ];
 let [title,i,a,b,t]=slides[n];
 modal('新手指南','<div class="subtabs">'+slides.map((s,j)=>btn('guide:'+j,['讀數','圖層','高空','標繪','氣候'][j],'',j===n?'on':'')).join('')+'</div><div class="lesson">'+icon(i,30)+'<h2>'+title+'</h2><p>'+a+'</p><article class="hint"><h4>'+icon('Lightbulb',18)+'動手試一試</h4><p>'+b+'</p></article></div><div class="row">'+btn('credits','資料說明','','outline')+btn('try:'+n,t,'','primary')+'</div>')
}
async function lesson(n){
 $('#box').close();S.selected=null;pin=[113.55,22.2,'澳門'];
 if(n===4){climRange=[2016,2025];showPage('climate');return}
 page='map';$('#analysis').hidden=true;$('#studio').hidden=false;topbar();tab='layer';draw='move';
 await loadMap({...defaults,marks:S.marks,compare:n===2,field:n===1?2:0,selected:n===0?[113.55,22.2,0]:null},true);
 if(n===3){tab='paint';draw='cold';renderTools();document.body.classList.remove('showSide')}
}
function saveFile(content,name,type){
 let a=document.createElement('a');a.href=URL.createObjectURL(content instanceof Blob?content:new Blob([content],{type}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),9000)
}
function csvFile(rows,name){saveFile('\uFEFF'+rows.map(arr=>arr.map(s=>'"'+String(s??'').replaceAll('"','""')+'"').join(',')).join('\r\n'),name+'.csv','text/csv;charset=utf-8')}
const localKey='isobar-workspace-v1';
function projectData(){
 return {format:'isobar-1',settings:{...S,selected:null},region:viewBounds,saved:Date.now(),grids:isCase()?null:Object.fromEntries(Object.entries(mapData).map(([k,g])=>[k,{...g,arr:g.arr.map(a=>a.map(v=>Array.from(v)))}]))}
}
function projectDialog(){
 let saved;try{saved=JSON.parse(localStorage.getItem(localKey)||'null')}catch{}
 modal('我的專案','<p>儲存地圖範圍、時次、所有標繪和圖層設定。線上格點會一起存入，方便下次繼續。</p>'+btn('saveLocal',icon('Save')+'儲存到這部裝置','','choice')+btn('openLocal',icon('FolderOpen')+'<span>開啟上次儲存<small>'+(saved?new Date(saved.saved).toLocaleString('zh-Hant'):'這部裝置還沒有專案')+'</small></span>','','choice',!saved?'disabled':'')+'<hr>'+btn('saveProj',icon('FileDown')+'下載專案檔 (.json)','','choice')+btn('openProj',icon('FileUp')+'匯入專案檔','','choice')+(typeof offlineAssets==='undefined'?'<hr>'+btn('offline',icon('Download')+'<span>下載離線教學版<small>獨立 HTML · 約 30 MB，含兩組個案和七個城市的氣候資料</small></span>','','choice'):''))
}
const okXY=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&Math.abs(p[0])<=720&&Math.abs(p[1])<=90;
async function restoreProject(obj){
 try{
  const check=b=>{if(!b)throw Error('format')};
  let s=obj.settings;
  check(obj.format==='isobar-1'&&s&&typeof s==='object');
  let next={};for(let k in defaults){check(typeof s[k]===typeof defaults[k]);next[k]=s[k]}
  check(Object.keys(srcs).includes(s.src)&&[...Object.keys(regions),'自訂'].includes(s.region)&&levels.includes(s.level)&&levels.includes(s.other)&&(!s.compare||s.level!==s.other)&&[0,1,2,3,4,5,6].includes(s.field)&&[0,1,2].includes(s.palette)&&['flow','arrows','barbs'].includes(s.windtype)&&[2,4,5,6,8,10].includes(s.spacing));
  check(Number.isInteger(s.idx)&&s.idx>=0&&s.idx<=8&&s.span>=2&&s.span<=360&&Math.abs(s.cx)<=180&&Math.abs(s.cy)<=90&&s.opacity>=0&&s.opacity<=100&&s.labels>=.8&&s.labels<=1.5&&s.density>=.5&&s.density<=1.8&&(!s.day||/^\d{4}-\d{2}-\d{2}$/.test(s.day)));
  check(Array.isArray(s.marks)&&s.marks.length<=250&&s.marks.every(m=>Object.keys(drawTools).includes(m.type)&&Array.isArray(m.pts)&&m.pts.every(okXY)&&(!m.text||typeof m.text==='string'&&m.text.length<=45)&&(!m.color||/^#[\da-f]{6}$/i.test(m.color))));
  next.selected=null;undoStack=[];draw='move';tab='layer';
  if(isCase(next.src))await loadMap(next,true);
  else{
   let d={},box=obj.region;check(box.w===17&&box.h===13&&[box.dx,box.dy,box.x0,box.y0].every(Number.isFinite)&&box.dx>0&&box.dy>0);
   for(let [k,g] of Object.entries(obj.grids)){
    check(levels.includes(+k)&&g.times.length===9&&g.times.every(t=>Number.isFinite(t)&&Math.abs(t)<1e14)&&g.arr.length===9);
    d[k]={...box,level:+k,src:next.src,times:g.times,arr:g.arr.map(a=>{check(a.length===6);return a.map(v=>{check(v.length===221&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<2e4));return new Float32Array(v)})})}
   }
   check(d[next.level]&&(!next.compare||d[next.other]));mapData=d;S=next;viewBounds=box;frames=d[next.level].times;redraw()
  }
  toast('專案已開啟')
 }catch{toast('無法讀取此檔案，請選擇由等壓線匯出的專案。')}
}
function exportDialog(){
 if(page!=='map'){analysisExport();return}
 modal('匯出天氣圖','<p>'+clock()+' '+zone()+' · '+mInfo()+'</p>'+btn('png',icon('Image',23)+'<span>高解像度圖片 PNG<small>包含圖名、時次、色帶、標繪與資料來源</small></span>','','choice')+btn('csv',icon('Table2',23)+'<span>格點資料 CSV<small>主圖目前範圍內的原始格點與單位</small></span>','','choice')+btn('saveProj',icon('FileDown',23)+'<span>可編輯專案 JSON<small>保留設定和氣象標記</small></span>','','choice'))
}
function exportPng(){
 const w=$('#maps').clientWidth,h=$('#maps').clientHeight,fac=Math.min(4,Math.max(2,2200/w),4000/(h+160)),cn=document.createElement('canvas'),c=makeCanvas(cn,w,h+158,fac);
 c.fillStyle='white';c.fillRect(0,0,w,h+158);c.fillStyle='#133c46';c.font='bold '+(w<560?16:22)+'px sans-serif';
 c.fillText('等壓線  /  '+views.map(v=>at(v.l)+' '+(S.shade?variable(v.l):'分析圖')).join('   ·   '),16,28,w-30);
 c.font='13px sans-serif';c.fillText(clock()+' '+zone()+'    '+mInfo()+(S.contour?'    等值線 '+views.map(v=>S.spacing*(v.l&&v.l<=300?2:1)+' '+(v.l?'dam':'hPa')).join(' / '):'')+(S.temp?'    等溫線 4 °C':''),16,50,w-30);
 for(let v of views){
  let node=v.dom.cloneNode(true),out=geometry(v.w,v.h,v.l,node,fac);drawMap(out);
  for(let cn of node.querySelectorAll('canvas:not(.sketch)'))c.drawImage(cn,v.dom.offsetLeft,64+v.dom.offsetTop,v.w,v.h);
 }
 let vs=views.filter((v,i)=>!i||S.field===3);
 if(S.shade)vs.forEach((v,i)=>{
  let sc=v.scale,lw=(w-46)/vs.length,left=18+i*lw,y=h+89;
  c.fillStyle='#243945';c.font='bold 12px sans-serif';c.fillText(variable(v.l)+' ('+unit(v.l)+')',left,y-6);
  let g=c.createLinearGradient(left,0,left+lw-16,0);for(let i=0;i<=20;i++)g.addColorStop(i/20,sc.colors(i/20));
  c.fillStyle=g;c.fillRect(left,y,lw-16,10);c.fillStyle='#263643';c.textAlign='center';c.font='11px Arial';sc.ticks.forEach((t,n)=>c.fillText(t,left+n*(lw-16)/(sc.ticks.length-1),y+24));c.textAlign='left'
 });
 c.font='12px sans-serif';c.fillStyle='#415669';c.fillText((S.src==='gfs'?'NOAA / NCEP GFS 2026-12-20 00 UTC':S.src==='ncep'?'NCEP/NCAR Reanalysis 1 · NOAA PSL, Boulder, USA':'Open-Meteo · '+srcs[S.src]+' · CC BY 4.0')+'   /   Natural Earth   ·   教學用途',16,h+142,w-32);
 cn.toBlob(blob=>blob?saveFile(blob,'等壓線_'+clock().replaceAll(':','')+'.png'):toast('圖片輸出失敗，請縮小畫面後再試。'),'image/png')
}
function exportGrid(){
 let g=mapData[S.level],v=views[0],rows=[['來源','UTC','層','緯度','經度','氣溫 °C','相對濕度 %','東向風 m/s','北向風 m/s','風速 m/s',S.level?'位勢高度 dam':'海平面氣壓 hPa','地下層',...(S.field>=4?[variable()+' '+unit()]:[])]];
 for(let y=0;y<g.h;y++)for(let x=0;x<g.w;x++){
  let lon=g.x0+x*g.dx,lat=g.y0-y*g.dy,[a,b]=v.xy(lon,lat);
  if(a<-.01||b<-.01||a>v.w+.01||b>v.h+.01)continue;
  let p=getPoint(S.level,lon,lat);if(p)rows.push([mInfo(),new Date(frames[S.idx]).toISOString(),at(),fmt(lat,5),fmt(wrap(lon),5),fmt(p.t),fmt(p.rh,0),fmt(p.u,2),fmt(p.v,2),fmt(p.speed,2),fmt(p.z),p.below?'是':'否',...(S.field>=4?[fmt(p.diag,3)]:[])])
 }
 if(rows.length===1)return toast('範圍內沒有原始格點，請縮小地圖。');
 csvFile(rows,'等壓線_格點_'+S.level)
}
function closeSide(){document.body.classList.remove('showSide')}
function showPage(next){
 stop();cancelLoad();closeSide();page=next;wide=false;document.body.classList.remove('wide');
 $('#studio').hidden=page!=='map';$('#analysis').hidden=page==='map';topbar();
 if(page==='map'){if(!frames.length)loadMap();else redraw();return}cancelAnimationFrame(windJob);windJob=0;
 if(page==='profile')profileView();else climateView()
}
function setLayer(k){
 let reset=k==='resetLayer'?['shade','field','contour','temp','wind','centres','values']:['palette','opacity','windtype','spacing','labels','density','grid','cities','borders'];
 for(let j of reset)S[j]=defaults[j];redraw()
}
async function action(a){
 let [k,arg]=a.split(':'),n=Number(arg);
 switch(k){
  case 'page':showPage(arg);break;
  case 'tab':
   if(tab!==arg)$('#tools').scrollTop=0;
   tab=arg;if(tab!=='paint')draw='move';renderTools();document.body.classList.add('showSide');break;
  case 'closeSide':closeSide();break;
  case 'guide':guide(n||0);break;
  case 'try':lesson(n);break;
  case 'credits':credits();break;
  case 'close':$('#box').close();break;
  case 'source':if(page!=='map')showPage('map');sourceDialog();break;
  case 'classic':$('#box').close();closeSide();tab='layer';draw='move';loadMap({...classicCase,marks:S.marks},true);break;
  case 'sourceCase':
   $('#box').close();closeSide();loadMap({src:arg,idx:0,day:'',selected:null,shade:true,windtype:'flow',values:false,...(arg==='ncep'?{level:500,temp:true}:{level:0,temp:false})},true);break;
  case 'remote':{
   let src=$('#modelSelect').value,day=$('#historyDay').value;
   if(src==='era5'&&!$('#historyDay').checkValidity()||src==='era5'&&!day){$('#historyDay').reportValidity();return}
   $('#box').close();closeSide();loadMap({src,day,idx:0,selected:null},true);break
  }
  case 'cancel':cancelLoad();if(page!=='map')showPage('map');break;
  case 'level':if(S.src==='era5'&&n)return toast('ERA5 區域圖只提供地面資料。可從資料來源切換至 NCEP 高空個案。');loadMap({level:n});break;
  case 'toggle':S[arg]=!S[arg];redraw();break;
  case 'diagnostic':diagnostics();break;
  case 'field':
   if($('#box').open)$('#box').close();
   if(n===1&&S.src==='ncep'&&(S.level===200||S.compare&&S.other===200))return toast('NCEP 在 200 hPa 沒有提供相對濕度。');
   S.field=n;S.shade=true;redraw();closeSide();break;
  case 'resetLayer':case 'resetStyle':setLayer(k);break;
  case 'palette':S.palette=n;redraw();break;
  case 'draw':draw=arg;S.selected=null;renderTools();closeSide();requestMap();break;
  case 'color':swatch=arg;renderTools();break;
  case 'undo':if(S.marks.length)undoStack.push(S.marks.pop());redraw();break;
  case 'redo':if(undoStack.length)S.marks.push(undoStack.pop());redraw();break;
  case 'clear':undoStack.push(...S.marks.reverse());S.marks=[];redraw();break;
  case 'compare':if(S.src==='era5')return toast('請切換到提供高空資料的模式來比較氣壓層。');loadMap({compare:!S.compare,selected:null});break;
  case 'wide':wide=!wide;document.body.classList.toggle('wide',wide);redraw();break;
  case 'zoomIn':zoom(.74);break;
  case 'zoomOut':zoom(1.35);break;
  case 'home':chooseRegion('東亞');break;
  case 'prev':case 'next':case 'frame':stop();timeFrame(k==='frame'?n:S.idx+(k==='prev'?-1:1));break;
  case 'play':play();break;
  case 'speed':interval=interval===375?3000:interval/2;if(playing){stop();play()}else timeline();break;
  case 'utc':S.utc=!S.utc;timeline();overlay();break;
  case 'dismiss':S.selected=null;requestMap();break;
  case 'project':projectDialog();break;
  case 'offline':offlineCopy();break;
  case 'export':if(page==='map'&&!views.length)return;exportDialog();break;
  case 'saveLocal':try{localStorage.setItem(localKey,JSON.stringify(projectData()));$('#box').close();toast('已儲存到這部裝置')}catch{toast('瀏覽器無法儲存，請下載專案檔。')}break;
  case 'openLocal':$('#box').close();restoreProject(JSON.parse(localStorage.getItem(localKey)));break;
  case 'saveProj':$('#box').close();saveFile(JSON.stringify(projectData()),'等壓線_天氣圖.json','application/json');break;
  case 'openProj':$('#box').close();$('#importer').click();break;
  case 'png':case 'csv':$('#box').close();k==='png'?exportPng():exportGrid();break;
  default:if(k!=='placeText')analysisAction(k,arg);
 }
}
document.addEventListener('click',e=>{let b=e.target.closest('[data-do]');if(b&&!b.disabled)action(b.dataset.do)});
document.addEventListener('change',async e=>{
 let t=e.target;
 switch(t.id){
 case 'modelSelect':$('#dateArea').hidden=t.value!=='era5';break;
 case 'mobileLevel':if(S.src==='era5'){t.value=0;toast('ERA5 只提供地面資料，請切換模式。')}else loadMap({level:+t.value});break;
 case 'region':if(t.value!=='自訂')chooseRegion(t.value);else toast('拖曳或縮放地圖即可自訂範圍。');break;
 case 'windtype':S.windtype=t.value;S.wind=true;redraw();break;
 case 'spacing':S.spacing=+t.value;S.contour=true;redraw();break;
 case 'other':loadMap({other:+t.value});break;
 case 'importer':if(t.files[0]){try{if(t.files[0].size>9e6)throw Error();await restoreProject(JSON.parse(await t.files[0].text()))}catch{toast('無法開啟此專案。')}t.value=''}break;
 default:if(page!=='map')analysisChange(t)
 }
});
document.addEventListener('input',e=>{
 let t=e.target;if(t.matches('#scrub input')){if(playing){clearInterval(playing);playing=null;$('.play').innerHTML=icon('Play')}timeFrame(+t.value,true)}
 if(t.dataset.val){S[t.dataset.val]=+t.value;t.nextElementSibling.textContent=t.value+(t.dataset.val==='opacity'?'%':'×');requestMap()}
});
document.addEventListener('keydown',e=>{
 if($('#box').open||page!=='map'||['INPUT','SELECT','BUTTON'].includes(e.target.tagName))return;
 if(e.key==='Escape'){S.selected=null;closeSide();draw='move';if(wide)action('wide');redraw()}
 if(e.key==='ArrowLeft'||e.key==='ArrowRight')action(e.key==='ArrowLeft'?'prev':'next');
 if(e.code==='Space'){e.preventDefault();play()}
 if((e.ctrlKey||e.metaKey)&&e.key==='z'){e.preventDefault();action(e.shiftKey?'redo':'undo')}
});
$('#box').addEventListener('click',e=>{if(e.target===$('#box')){let b=e.target.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)e.target.close()}});
const classicCase={...defaults,src:'ncep',level:500,shade:false,temp:true,values:true,windtype:'barbs',density:.88,cy:30,cx:122,span:66};
window.addEventListener('hashchange',()=>{if(location.hash==='#500'){showPage('map');action('classic')}});
window.addEventListener('DOMContentLoaded',async()=>{
 if(location.hash==='#500')S={...classicCase};
 events();topbar();ribbon();renderTools();
 new ResizeObserver(()=>{if(page==='map')requestMap()}).observe($('#maps'));
 await Promise.all([worldPromise,loadMap()]);requestMap();
});

function diagnostics(){
 modal('天氣診斷','<p>按目前氣壓層的溫度與風場計算。選擇一項，便能在地圖查看顏色分布，點擊任意位置讀數。</p>'+
 diagnosticLabels.map(([title,unit,info],i)=>btn('field:'+(i+4),icon(['Orbit','Expand','ThermometerSun'][i],22)+'<span><strong>'+title+' · '+unit+'</strong><small>'+info+'</small></span>','','choice diag '+(S.field===i+4?'active':''))).join('')+
 '<p class="note">數值用球面格點差分估算，邊緣採單側差分。極區和接近地表的部分格點不計算。請留意原始格距對結果的影響。</p>'+btn('field:0','回到氣溫圖','','outline fullbtn'))
}


// Build a portable, self-contained classroom file with the two weather cases and seven ERA5 series.
async function offlineCopy(){
 $('#box').close();
 const token=begin('正在整理離線教學版…'),signal=loadAbort.signal;
 const text=async path=>{let r=await fetch(path,{signal});if(!r.ok)throw Error(path);return r.text()};
 try{
  let home=await text('index.html');
  let files=['data/world.json',...['gfs','ncep'].flatMap(k=>levels.map(l=>'data/'+k+'-'+l+'.bin')),...places.map(p=>'data/cl-'+p[1]+','+p[2]+'.json')];
  let packed={};
  for(let path of files){
   let r=await fetch(path,{signal});if(!r.ok)throw Error(path);
   const b=new Uint8Array(await r.arrayBuffer());let s='';
   for(let i=0;i<b.length;i+=16384)s+=String.fromCharCode(...b.subarray(i,i+16384));
   packed[path]=btoa(s);
   if(token!==task)return;
   busy('正在整理離線教學版 · '+Object.keys(packed).length+' / '+files.length)
  }
  const scripts=[...home.matchAll(/<script defer src="([^"]+)"><\/script>/g)];
  const values=await Promise.all(scripts.map(m=>text(m[1])));
  let logo='data:image/svg+xml;base64,'+btoa(await text('mark.svg')),css=await text('studio.css');
  home=home.replaceAll('mark.svg',logo).replace('<link rel="stylesheet" href="studio.css">',()=>'<style>'+css+'</style>').replace(/<link rel="preload"[^>]+>/g,'').replace(/<script defer src="[^"]+"><\/script>/g,'');
  let startup='<script>const offlineAssets='+JSON.stringify(packed)+';const onlineFetch=window.fetch.bind(window);window.fetch=async (p,o)=>{if(typeof p==="string"&&Object.hasOwn(offlineAssets,p)){let b=atob(offlineAssets[p]),u=new Uint8Array(b.length);for(let i=0;i<u.length;i++)u[i]=b.charCodeAt(i);return new Response(u)}return onlineFetch(p,o)};<\/script>';
  let code=values.map(s=>'<script>'+s.replace(/<\/script/ig,'<\\/script')+'\n<\/script>').join('\n');
  const notices=await Promise.all(['d3','lucide','topojson-client','world-atlas'].map(k=>text('lib/'+k+'-LICENSE.txt')));
  home=home.replace('</body>',()=>startup+code+'<!-- '+notices.join('\n').replaceAll('--','—')+' -->'+'</body>');
  if(token!==task)return;
  saveFile(home,'等壓線_離線教學版.html','text/html;charset=utf-8');busy();toast('教學版已建立，請用瀏覽器開啟 HTML。')
 }catch(e){if(token===task){busy();toast('離線資料未能完整下載，請在連線穩定時再試。')}}
}

