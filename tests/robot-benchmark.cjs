const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
class Element {
  constructor(){this.value="";this.style={};this.dataset={};this.classList={toggle(){}};this.attrs={};this.children=new Map();this.handlers={};}
  append(){} replaceChildren(){} addEventListener(k,f){this.handlers[k]=f;}
  querySelector(k){if(!this.children.has(k))this.children.set(k,new Element());return this.children.get(k);}
  setAttribute(k,v){this.attrs[k]=String(v);}
  click(){this.onclick?.();}
}
const elements=new Map(),get=id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id);};
get("example").value="blink";get("terrainType").value="floor";get("brushSize").value="12";
let now=0,seq=0;const frames=new Map();
const ctx={document:{getElementById:get,createElement:()=>new Element(),createElementNS:()=>new Element()},
  performance:{now:()=>now},requestAnimationFrame:f=>{frames.set(++seq,f);return seq;},
  cancelAnimationFrame:id=>frames.delete(id),console,setTimeout,Blob,URL};
ctx.window=ctx;vm.createContext(ctx);
for(const file of ["simulator.js","app.js","components.js","setups.js","connection-list.js","designer.js","vehicle.js"])vm.runInContext(fs.readFileSync(file,"utf8"),ctx,{filename:file});
function step(){now+=16;const batch=[...frames.values()];frames.clear();for(const f of batch)f(now);}
function pose(){
  const m=get("vehicleIcon").attrs.transform.match(/translate\(([\d.-]+) ([\d.-]+)\) rotate\(([\d.-]+)\)/);
  return {x:+m[1],y:+m[2],angle:+m[3]};
}
function lineError(p){
  const x=Math.abs(p.x-320)-155,y=Math.abs(p.y-170)-50;
  return Math.abs(Math.hypot(Math.max(x,0),Math.max(y,0))+Math.min(Math.max(x,y),0)-45);
}
for(const profile of ["line","line5","line8","sumo"]){
  get("setupSelect").value=profile;get("loadSetup").click();
  let sum=0,onLine=0,outside=0,peak=0,travel=0,prev=pose();
  for(let i=0;i<3750;i++){
    step();const p=pose();travel+=Math.hypot(p.x-prev.x,p.y-prev.y);prev=p;
    if(profile==="line"||profile==="line5"||profile==="line8"){const e=lineError(p);sum+=e;peak=Math.max(peak,e);if(e<12)onLine++;}
    else if(Math.hypot(p.x-320,p.y-170)>120)outside++;
  }
  const result=profile==="line"||profile==="line5"||profile==="line8"?{meanError:+(sum/3750).toFixed(1),within12Pct:+(onLine/37.5).toFixed(1),peakError:+peak.toFixed(1),travel:+travel.toFixed(1)}
    :{outsidePct:+(outside/37.5).toFixed(1),opponent:get("opponentIcon").attrs.transform,travel:+travel.toFixed(1)};
  if(profile==="line"||profile==="line5"||profile==="line8"){
    assert.ok(result.meanError<5,"Çizgi ortalama hatası yüksek");
    assert.ok(result.within12Pct>90,"Çizgi takibi zayıf");
  }else{
    assert.ok(result.outsidePct<1,"Sumo robotu ring dışına çıkıyor");
    assert.notEqual(result.opponent,"translate(420 170)","Sumo rakibi itmiyor");
  }
  console.log(profile,JSON.stringify(result));get("vehicleStop").click();
}
