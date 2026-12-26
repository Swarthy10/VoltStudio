const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
class Element{
  constructor(){this.value="";this.style={};this.dataset={};this.classList={toggle(){}};this.attrs={};this.children=new Map();this.handlers={};}
  append(){} replaceChildren(){} addEventListener(n,f){this.handlers[n]=f;}
  querySelector(s){if(!this.children.has(s))this.children.set(s,new Element());return this.children.get(s);}
  setAttribute(k,v){this.attrs[k]=String(v);}
  createSVGPoint(){return {x:0,y:0,matrixTransform(){return {x:this.x,y:this.y};}};}
  getScreenCTM(){return {inverse(){return {};}};}
  setPointerCapture(){}
  click(){this.onclick?.();}
}
const els=new Map(),get=id=>{if(!els.has(id))els.set(id,new Element());return els.get(id);};
get("example").value="blink";get("terrainType").value="floor";get("brushSize").value="12";
let now=0,seq=0;const callbacks=new Map();
const ctx={document:{getElementById:get,createElement:()=>new Element(),createElementNS:()=>new Element()},
  performance:{now:()=>now},requestAnimationFrame:f=>{callbacks.set(++seq,f);return seq;},
  cancelAnimationFrame:id=>callbacks.delete(id),console,setTimeout,Blob,URL};
ctx.window=ctx;vm.createContext(ctx);
for(const file of ["simulator.js","app.js","components.js","setups.js","connection-list.js","designer.js","vehicle.js"])vm.runInContext(fs.readFileSync(file,"utf8"),ctx,{filename:file});
assert.equal(get("status").textContent,"Çalışıyor");
assert.ok(ctx.vehicleDrive);
const start=get("vehicleIcon").attrs.transform;
for(let i=0;i<600;i++){
  now+=16;const batch=[...callbacks.values()];callbacks.clear();for(const f of batch)f(now);
}
assert.notEqual(get("vehicleIcon").attrs.transform,start);
assert.ok(get("vehicleTrail").attrs.d.length>30);
assert.notEqual(get("vehicleStatus").textContent,"Parkur sınırı");
get("vehicleStop").click();assert.equal(get("status").textContent,"Duraklatıldı");
get("vehicleReset").click();assert.equal(get("vehicleIcon").attrs.transform,start);
get("trackWall").click();
const surface=get("vehicleSvg"),event=(x,y)=>({button:0,pointerId:1,clientX:x,clientY:y,preventDefault(){}});
surface.handlers.pointerdown(event(260,40));surface.handlers.pointermove(event(260,120));surface.handlers.pointerup();
assert.equal(ctx.getTrackWalls().length,1);
for(const profile of ["square","distance","bumper","line","sumo"]){
  get("setupSelect").value=profile;get("loadSetup").click();
  assert.equal(get("status").textContent,"Çalışıyor",profile);
  let turning=false,collision=false,seenLine=false;
  for(let i=0;i<500;i++){
    now+=16;const batch=[...callbacks.values()];callbacks.clear();for(const f of batch)f(now);
    if(ctx.vehicleDrive?.left*ctx.vehicleDrive?.right<0)turning=true;
    if(ctx.trackContact)collision=true;
    if(ctx.trackReflect(0)===0||ctx.trackReflect(1)===0||ctx.trackReflect(2)===0)seenLine=true;
  }
  assert.equal(get("status").textContent,"Çalışıyor",profile+" kod hatası");
  if(profile==="distance"||profile==="bumper")assert.ok(turning,profile+" dönmeli");
  if(profile==="bumper")assert.ok(collision,"Temas algılanmalı");
  if(profile==="line"||profile==="sumo")assert.ok(ctx.getTerrain().length>0);
  if(profile==="line")assert.ok(seenLine,"Çizgi sensörü siyah zemini okumalı");
  if(profile==="sumo")assert.notEqual(get("opponentIcon").attrs.transform,"translate(420 170)","Sumo robotu rakibi itmeyi denemeli");
  get("vehicleStop").click();const before=get("vehicleIcon").attrs.transform;
  now+=5000;get("vehicleResume").click();
  now+=16;const batch=[...callbacks.values()];callbacks.clear();for(const f of batch)f(now);
  assert.equal(get("vehicleIcon").attrs.transform,before,profile+" konum korunmalı");
  get("vehicleStop").click();
}
get("setupSelect").value="square";get("loadSetup").click();
ctx.setTrackWalls([{x1:260,y1:40,x2:260,y2:120}]);
get("trackDrive").click();get("run").click();
let hit=false;
for(let i=0;i<50;i++){
  now+=16;const batch=[...callbacks.values()];callbacks.clear();for(const f of batch)f(now);
  if(get("vehicleStatus").textContent==="Duvara çarptı")hit=true;
}
assert.ok(hit,"Araç duvara çarpmalı");
get("trackErase").click();surface.handlers.pointerdown(event(260,80));
assert.equal(ctx.getTrackWalls().length,0);
get("trackUndo").click();assert.equal(ctx.getTrackWalls().length,1);
get("terrainType").value="line";get("brushSize").value="24";
get("terrainPaint").click();surface.handlers.pointerdown(event(254,75));surface.handlers.pointerup();
assert.equal(ctx.trackReflect(1),0);
get("trackUndo").click();assert.equal(ctx.trackReflect(1),1);
get("terrainName").value="Mavi çizgi";get("terrainColor").value="#3366aa";get("terrainBehavior").value="line";
get("addTerrain").click();
assert.equal(ctx.getTerrainTypes().length,1);
surface.handlers.pointerdown(event(254,75));surface.handlers.pointerup();
assert.equal(ctx.trackReflect(1),0);
const savedGround=ctx.getTerrain(),savedTypes=ctx.getTerrainTypes();
ctx.setTerrain(savedGround,null,savedTypes);
assert.equal(ctx.trackReflect(1),0);
console.log("Araç skeci çalıştı, hareket izi oluştu ve durdurma/sıfırlama doğrulandı.");

