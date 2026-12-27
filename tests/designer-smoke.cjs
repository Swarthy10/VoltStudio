const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
class Element {
  constructor(){this.value="";this.dataset={};this.style={};this.handlers={};this.childrenBySelector=new Map();this.classList={toggle(){}};}
  append(){} replaceChildren(){} querySelector(s){if(!this.childrenBySelector.has(s))this.childrenBySelector.set(s,new Element());return this.childrenBySelector.get(s);}
  addEventListener(k,f){this.handlers[k]=f;} setAttribute(k,v){this[k]=v;} click(){}
  createSVGPoint(){return {x:0,y:0,matrixTransform(){return {x:this.x,y:this.y};}};}
  getScreenCTM(){return {a:1,inverse(){return {};}};}
  setPointerCapture(){}
}
const elements=new Map();
const get=id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id);};
const window={};
let flashDone;
const context={window,document:{createElement:()=>new Element()},$:get,levels:Array(20).fill(0),console,
  setTimeout:fn=>{flashDone=fn;return 1;},clearTimeout:()=>{}};
vm.createContext(context);
for(const file of ["connection-list.js","designer.js"])vm.runInContext(fs.readFileSync(file,"utf8"),context);
assert.equal(window.designAnalog(14),512);
assert.equal(window.designDigital(2),1);
assert.equal(window.designAnalog(15),undefined);
assert.match(get("designCount").textContent,/6 bileşen/);
get("resetDesign").onclick();
assert.equal(window.designAnalog(14),512);
get("zoomIn").onclick();
assert.equal(get("zoomLevel").textContent,"125%");
get("zoomFit").onclick();
assert.equal(get("zoomLevel").textContent,"100%");
const canvas=get("designSvg");
get("connectionList").onclick({target:{closest:s=>s==="[data-connection-group]"?{dataset:{connectionGroup:"0"}}:null}});
assert.match(canvas.innerHTML,/connection-wire-flash/);
flashDone();
assert.doesNotMatch(canvas.innerHTML,/connection-wire-flash/);
const blank={closest(){return null;}};
canvas.handlers.pointerdown({button:0,pointerId:1,clientX:1,clientY:1,target:blank});
canvas.handlers.pointermove({clientX:999,clientY:499});
canvas.handlers.pointerup({});
assert.match(get("inspector").textContent,/6 bileşen seçildi/);
get("deletePart").onclick();
assert.match(get("designCount").textContent,/0 bileşen/);
get("motorExample").onclick();
assert.equal(window.designAnalog(14),512);
assert.equal(window.designDigital(2),1);
assert.match(get("code").value,/analogWrite\(5, 180\)/);
const motorLevels=Array(20).fill(0);motorLevels[5]=180;motorLevels[7]=255;
window.renderDesign(motorLevels);
assert.match(canvas.querySelector('[data-rotor="3"]').style.animation,/motorSpin/);
assert.match(canvas.querySelector('[data-wheel="7"]').style.animation,/motorSpin/);
motorLevels[5]=0;window.renderDesign(motorLevels);
assert.equal(canvas.querySelector('[data-rotor="3"]').style.animation,"none");
assert.equal(canvas.querySelector('[data-wheel="7"]').style.animation,"none");
console.log("Devre tasarımı başlangıç testleri geçti.");
get("zoomFit").onclick();
const touch=(id,x,y)=>({pointerType:"touch",pointerId:id,button:0,clientX:x,clientY:y,target:blank,preventDefault(){}});
canvas.handlers.pointerdown(touch(1,100,100));
canvas.handlers.pointerdown(touch(2,200,100));
canvas.handlers.pointermove(touch(2,300,100));
assert.equal(get("zoomLevel").textContent,"200%","İki parmakla büyütme");
canvas.handlers.pointerup(touch(2,300,100));
canvas.handlers.pointermove(touch(1,120,100));
canvas.handlers.pointerup(touch(1,120,100));
get("panTool").onclick();
const before=canvas.viewBox;
canvas.handlers.pointerdown(touch(3,100,100));
canvas.handlers.pointermove(touch(3,150,120));
canvas.handlers.pointerup(touch(3,150,120));
assert.notEqual(canvas.viewBox,before,"Tek parmakla kaydırma");
get("selectTool").onclick();
console.log("Dokunmatik yakınlaştırma ve kaydırma testleri geçti.");
window.loadVehicleSetup("square");
assert.ok(canvas.innerHTML.indexOf('data-part="1"')<canvas.innerHTML.indexOf('data-wire="0"'));
assert.ok(canvas.innerHTML.indexOf('data-wire="0"')<canvas.innerHTML.indexOf('data-part="2"'),"Kablolar bileşenlerin altında olmalı");
get("zoomAll").onclick();assert.equal(canvas.viewBox,"0 0 3000 1500");
const tableTarget={closest:s=>s==="[data-part]"?{dataset:{part:"1"}}:null};
canvas.handlers.pointerdown({button:0,pointerId:1,clientX:195,clientY:250,target:tableTarget});
canvas.handlers.pointermove({clientX:1795,clientY:1000});canvas.handlers.pointerup({});
assert.match(canvas.innerHTML,/data-part="1" transform="translate\(2100 1000\)"/);
console.log("Geniş çalışma alanı ve kablo katmanı testleri geçti.");
