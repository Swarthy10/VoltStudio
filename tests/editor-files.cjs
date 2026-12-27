const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
class Element{
  constructor(){this.value="";this.style={};this.classList={toggle(){}};}
  append(){} setAttribute(){} click(){if(this.tag==="a")download=this.download;else this.onclick?.();}
}
const els=new Map(),get=id=>{if(!els.has(id))els.set(id,new Element());return els.get(id);};
get("example").value="blink";get("sketchName").value="sketch.ino";
let download,blob;
const ctx={window:{},document:{getElementById:get,createElement:tag=>Object.assign(new Element(),{tag}),createElementNS:()=>new Element()},
  performance:{now:()=>0},cancelAnimationFrame(){},setTimeout:f=>f(),Blob,
  URL:{createObjectURL:b=>{blob=b;return "blob:test";},revokeObjectURL(){}}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync("app.js","utf8"),ctx);
(async()=>{
  get("sketchName").value="Çizgi robotu";get("code").value="void setup() {}";
  get("saveFile").onclick();assert.equal(download,"Çizgi robotu.ino");assert.equal(await blob.text(),"void setup() {}");
  get("fileInput").files=[{name:"motor.cpp",text:async()=>"// motor\nvoid loop() {}"}];
  await get("fileInput").onchange();assert.equal(get("sketchName").value,"motor.cpp");assert.match(get("code").value,/motor/);
  get("saveFile").onclick();assert.equal(download,"motor.cpp");
  let prevented=false;await get("codeDrop").ondrop({preventDefault(){prevented=true;},dataTransfer:{files:[{name:"test.ino",text:async()=>"test"}]}});
  assert.ok(prevented);assert.equal(get("code").value,"test");assert.equal(get("sketchName").value,"test.ino");
  assert.equal(ctx.sketchDownloadName("../a:b"),".._a_b.ino");
  console.log("Kod dosyası açma, adlandırma ve kaydetme testleri geçti.");
})().catch(e=>{console.error(e);process.exitCode=1;});
