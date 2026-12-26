const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
class Element {
  constructor(){this.value="";this.style={};this.dataset={};this.classList={toggle(){}};this.attrs={};this.children=new Map();}
  append(){} replaceChildren(){} addEventListener(){}
  querySelector(k){if(!this.children.has(k))this.children.set(k,new Element());return this.children.get(k);}
  setAttribute(k,v){this.attrs[k]=String(v);} click(){this.onclick?.();}
}
const elements=new Map(),get=id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id);};
get("example").value="blink";get("terrainType").value="floor";get("brushSize").value="12";
let now=0,seq=0;const frames=new Map();
const ctx={document:{getElementById:get,createElement:()=>new Element(),createElementNS:()=>new Element()},
  performance:{now:()=>now},requestAnimationFrame:f=>{frames.set(++seq,f);return seq;},
  cancelAnimationFrame:id=>frames.delete(id),console,setTimeout,Blob,URL};
ctx.window=ctx;vm.createContext(ctx);
for(const file of ["simulator.js","app.js","components.js","setups.js","connection-list.js","designer.js","vehicle.js"])
  vm.runInContext(fs.readFileSync(file,"utf8"),ctx,{filename:file});
get("setupSelect").value="maze";get("loadSetup").click();
assert.equal(ctx.vehicleDrive.profile,"maze");assert.ok(ctx.getTrackWalls().length>=8);
let finished=false;
for(let i=0;i<6000;i++){
  now+=16;const batch=[...frames.values()];frames.clear();for(const f of batch)f(now);
  if(i>100&&ctx.vehicleDrive.left===0&&ctx.vehicleDrive.right===0){finished=true;break;}
  if(process.env.MAZE_TRACE&&i%625===0)console.log((now/1000).toFixed(1),get("vehicleIcon").attrs.transform,get("vehicleInfo").textContent);
}
console.log("Labirent",{finished,seconds:now/1000,pose:get("vehicleIcon").attrs.transform});
assert.ok(finished,"Robot hedefe ulaşmalı");
assert.equal(ctx.trackReflect(1),0,"Robot siyah hedef şeridinde durmalı");
