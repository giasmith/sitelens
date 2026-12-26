(function(){
'use strict';
const D=id=>document.getElementById(id);
const cityLayer='https://gisweb.charlottesville.org/gisweb/rest/services/LayersProWeb/MapServer/12';
const aerial='https://gisweb.charlottesville.org/arcgis/rest/services/aerials_2022_world_mercator_expanded/MapServer';
const street='https://tile.openstreetmap.org';
const R=20037508.342789244;
const finitePair=p=>Array.isArray(p)&&p.length>=2&&typeof p[0]==='number'&&typeof p[1]==='number'&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&Math.abs(p[0])<=180&&Math.abs(p[1])<=85.05113;
function normalize(geometry){
if(!geometry)return [];
const polygons=geometry.type==='Polygon'?[geometry.coordinates]:geometry.type==='MultiPolygon'?geometry.coordinates:[];
return (Array.isArray(polygons)?polygons:[]).map(poly=>Array.isArray(poly)?poly.map(r=>Array.isArray(r)?r.filter(finitePair).map(p=>[p[0],p[1]]):[]).filter(r=>r.length>=4):[]).filter(p=>p.length);
}
function importGeometry(geometry,address){const polys=normalize(geometry);return polys.length?{polys,address:typeof address==='string'?address:null,source:'Regrid imported geometry'}:null}
async function loadCity(parcel,signal){
const safe=String(parcel).replaceAll("'","''");
async function request(field){
const q=new URLSearchParams({where:field+" = '"+safe+"'",outFields:'ParcelID,Area_PIN,Address',returnGeometry:'true',outSR:'4326',f:'geojson',resultRecordCount:'20'});
const response=await fetch(cityLayer+'/query?'+q,{signal,credentials:'omit'});if(!response.ok)throw Error('Geometry request failed');const j=await response.json();if(j.error||!Array.isArray(j.features))throw Error('Geometry unavailable');return j.features;
}
let fs=await request('ParcelID');if(!fs.length)fs=await request('Area_PIN');
const polys=fs.flatMap(f=>normalize(f.geometry));if(!polys.length)return null;
const address=fs.map(f=>f.properties?.Address).find(a=>typeof a==='string'&&a.trim());
return {polys,address:address??null,source:'City of Charlottesville parcel area layer'};
}
let loc=null,mode='street',isCity=false,center=null,zoom=15,fitZoom=15,fitCenter=null,mapCanvas=null,ctx=null,frame=null,serial=0,drag=null,resize=null;
const images=new Map();
function pr(p,z){const s=256*Math.pow(2,z);const lat=Math.max(-85.05112878,Math.min(85.05112878,p[1]))*Math.PI/180;return [(p[0]+180)/360*s,(1-Math.asinh(Math.tan(lat))/Math.PI)/2*s]}
function unpr(p,z){const s=256*Math.pow(2,z);return [p[0]/s*360-180,180/Math.PI*Math.atan(Math.sinh(Math.PI*(1-2*p[1]/s)))]}
function minmax(polys){let xmin=Infinity,ymin=Infinity,xmax=-Infinity,ymax=-Infinity;for(const poly of polys)for(const ring of poly)for(const p of ring){const [x,y]=pr(p,0);xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);ymin=Math.min(ymin,y);ymax=Math.max(ymax,y)}return [xmin,ymin,xmax,ymax]}
function computeFit(){if(!loc||!mapCanvas)return;const b=minmax(loc.polys),w=mapCanvas.clientWidth||500,h=mapCanvas.clientHeight||340;fitCenter=unpr([(b[0]+b[2])/2,(b[1]+b[3])/2],0);const spanX=Math.max(b[2]-b[0],.0000001),spanY=Math.max(b[3]-b[1],.0000001);fitZoom=Math.max(2,Math.min(19,Math.floor(Math.log2(Math.min((w-60)/spanX,(h-60)/spanY)))));center=fitCenter.slice();zoom=fitZoom;if(mode==='aerial')zoom=Math.max(12,Math.min(21,zoom));}
function queue(){if(frame!==null)return;frame=requestAnimationFrame(()=>{frame=null;draw()})}
function tileURL(z,x,y){if(mode==='aerial')return aerial+'/tile/'+(z-12)+'/'+y+'/'+x;return street+'/'+z+'/'+x+'/'+y+'.png'}
function cached(url){if(images.has(url))return images.get(url);const entry={img:new Image(),state:'pending'};entry.img.onload=()=>{entry.state='ready';queue()};entry.img.onerror=()=>{entry.state='error';queue()};entry.img.src=url;images.set(url,entry);if(images.size>180)images.delete(images.keys().next().value);return entry}
function draw(){if(!loc||!center||!ctx||D('mappedLocation').classList.contains('hidden'))return;
const w=mapCanvas.clientWidth,h=mapCanvas.clientHeight;if(!w||!h)return;const dpr=Math.min(devicePixelRatio||1,2);if(mapCanvas.width!==Math.round(w*dpr)||mapCanvas.height!==Math.round(h*dpr)){mapCanvas.width=Math.round(w*dpr);mapCanvas.height=Math.round(h*dpr)}ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#e4e9e1';ctx.fillRect(0,0,w,h);
const c=pr(center,zoom),left=c[0]-w/2,top=c[1]-h/2,world=Math.pow(2,zoom);let ready=0,pending=0,failed=0;
for(let ty=Math.floor(top/256);ty<=Math.floor((top+h)/256);ty++){for(let tx=Math.floor(left/256);tx<=Math.floor((left+w)/256);tx++){if(ty<0||ty>=world)continue;const wx=((tx%world)+world)%world;const item=cached(tileURL(zoom,wx,ty));const x=tx*256-left,y=ty*256-top;if(item.state==='ready'){ctx.drawImage(item.img,x,y,256,256);ready++}else if(item.state==='error'){failed++}else pending++;}}
ctx.lineJoin='round';ctx.lineCap='round';for(const poly of loc.polys){ctx.beginPath();for(const ring of poly){ring.forEach((p,i)=>{const q=pr(p,zoom),x=q[0]-left,y=q[1]-top;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.closePath()}ctx.fillStyle='rgba(25,162,102,.24)';ctx.fill('evenodd');ctx.strokeStyle='#ffffff';ctx.lineWidth=5;ctx.stroke();ctx.strokeStyle='#0c6945';ctx.lineWidth=2.7;ctx.stroke()}
const target=pr(fitCenter,zoom);ctx.beginPath();ctx.arc(target[0]-left,target[1]-top,4.5,0,Math.PI*2);ctx.fillStyle='#114b35';ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=1.8;ctx.stroke();
const mpp=156543.03392804097*Math.cos(center[1]*Math.PI/180)/Math.pow(2,zoom);let dist=Math.pow(10,Math.floor(Math.log10(80*mpp)));if(dist*5<=100*mpp)dist*=5;else if(dist*2<=100*mpp)dist*=2;const bar=dist/mpp;ctx.fillStyle='#ffffffd9';ctx.fillRect(10,h-35,bar+14,30);ctx.strokeStyle='#21392f';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(17,h-15);ctx.lineTo(17,h-10);ctx.lineTo(17+bar,h-10);ctx.lineTo(17+bar,h-15);ctx.stroke();ctx.font='11px system-ui';ctx.fillStyle='#21392f';ctx.fillText(dist>=1000?(dist/1000)+' km':dist+' m',17,h-19);
D('mapIndicator').textContent='Parcel boundary · '+(mode==='aerial'?'2022 imagery':'street map')+(pending?' · Loading context…':failed?(ready?' · Some context unavailable':' · Basemap unavailable'):'');}
function setMode(m){if(!loc||m==='aerial'&&!isCity)return;mode=m;D('streetMap').setAttribute('aria-pressed',m==='street');D('aerialMap').setAttribute('aria-pressed',m==='aerial');zoom=Math.max(m==='aerial'?12:2,Math.min(m==='aerial'?21:19,zoom));D('mapAttribution').replaceChildren(document.createTextNode('Parcel: '+loc.source+' · '));const a=document.createElement('a');a.target='_blank';a.rel='noopener';a.href=m==='aerial'?aerial:'https://www.openstreetmap.org/copyright';a.textContent=m==='aerial'?'City of Charlottesville · 2022 aerials':'© OpenStreetMap contributors';D('mapAttribution').append(a);queue()}
function init(){if(mapCanvas)return;mapCanvas=D('parcelMap');ctx=mapCanvas.getContext('2d');D('streetMap').onclick=()=>setMode('street');D('aerialMap').onclick=()=>setMode('aerial');D('mapIn').onclick=()=>changeZoom(1);D('mapOut').onclick=()=>changeZoom(-1);D('mapFit').onclick=()=>{computeFit();queue()};mapCanvas.addEventListener('pointerdown',e=>{if(!center)return;drag={x:e.clientX,y:e.clientY,start:pr(center,zoom)};mapCanvas.setPointerCapture(e.pointerId)});mapCanvas.addEventListener('pointermove',e=>{if(!drag)return;center=unpr([drag.start[0]-(e.clientX-drag.x),drag.start[1]-(e.clientY-drag.y)],zoom);queue()});for(const t of ['pointerup','pointercancel'])mapCanvas.addEventListener(t,()=>{drag=null});resize=new ResizeObserver(()=>{if(loc){queue()}});resize.observe(mapCanvas);}
function changeZoom(n){if(!loc)return;zoom=Math.max(mode==='aerial'?12:2,Math.min(mode==='aerial'?21:19,zoom+n));queue()}
function clear(){loc=null;center=null;serial++;if(frame!==null){cancelAnimationFrame(frame);frame=null}if(D('mappedLocation'))D('mappedLocation').classList.add('hidden');}
function show(location,provider){clear();D('locationAddress').textContent='';D('locationUnavailable').classList.toggle('hidden',!!location?.polys?.length);if(!location?.polys?.length){D('locationUnavailable').textContent='Parcel geometry is unavailable for this record. No directions or boundary have been invented.';return}
loc=location;isCity=provider.startsWith('City of Charlottesville');mode='street';D('locationAddress').textContent=loc.address?(loc.address+(isCity?', Charlottesville, VA':'')):'Parcel geometry supplied; street address unavailable';D('mappedLocation').classList.remove('hidden');D('aerialMap').classList.toggle('hidden',!isCity);init();computeFit();
const coords=fitCenter[1].toFixed(6)+','+fitCenter[0].toFixed(6);D('locationCoords').textContent='Map reference point: '+coords+' · Drag to explore or use zoom controls.';D('directions').href='https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(coords);D('viewMapLink').href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(coords);setMode('street');}
window.SiteParcelMap={loadCity,importGeometry,show,clear};
})();
