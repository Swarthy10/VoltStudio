const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
class Element{
  constructor(){this.value="";this.style={};this.dataset={};this.classList={toggle(){}};this.attrs={};this.children=new Map();}
  append(){} replaceChildren(){} addEventListener(){} click(){this.onclick?.();}
  querySelector(k){if(!this.children.has(k))this.children.set(k,new Element());return this.children.get(k);}
  setAttribute(k,v){this.attrs[k]=String(v);}
}
const els=new Map(),get=id=>{if(!els.has(id))els.set(id,new Element());return els.get(id);};
get("example").value="blink";get("terrainType").value="floor";
const ctx={document:{getElementById:get,createElement:()=>new Element(),createElementNS:()=>new Element()},performance:{now:()=>0},requestAnimationFrame:()=>1,cancelAnimationFrame(){},console,setTimeout,Blob,URL};
ctx.window=ctx;vm.createContext(ctx);
for(const f of ["simulator.js","app.js","components.js","setups.js","connection-list.js","designer.js","vehicle.js"])vm.runInContext(fs.readFileSync(f,"utf8"),ctx,{filename:f});
const part=(id,kind,extra={})=>({id,kind,x:200+id*60,y:250,...extra});
async function load(parts,pairs,vehicle){
  const data={version:1,parts,wires:pairs.map(([a,b])=>({a,b})),vehicle};
  get("designFile").files=[{size:1000,text:async()=>JSON.stringify(data)}];
  await get("designFile").onchange();assert.match(get("designHint").textContent,/açıldı/);
}
(async()=>{
  await load([part(1,"nano"),part(2,"visionXY",{value:700,targetY:200,pressed:true}),part(3,"visionColor",{value:1023,color:"green"}),part(4,"irSharp",{auto:false,distance:20}),part(5,"irDigital",{auto:false,distance:20,threshold:30})],
    [["1:A0","2:x"],["1:A1","2:y"],["1:D2","2:det"],["1:A2","3:r"],["1:A3","3:g"],["1:A4","3:b"],["1:A5","4:out"],["1:D3","5:out"]]);
  assert.equal(ctx.designAnalog(14),700);assert.equal(ctx.designAnalog(15),200);assert.equal(ctx.designDigital(2),1);
  assert.equal(ctx.designAnalog(16),0);assert.equal(ctx.designAnalog(17),1023);assert.equal(ctx.designAnalog(18),0);
  assert.equal(ctx.designAnalog(19),400);assert.equal(ctx.designDigital(3),0);
  await load([part(1,"nano"),part(2,"lineArray8")],Array.from({length:8},(_,i)=>["1:A"+i,"2:s"+(i+1)]));
  ctx.trackArrayReflect8=i=>i*100;assert.equal(ctx.designAnalog(21),700);
  for(const [kind,ins,outs,vm] of [["drv",["AIN1","AIN2","BIN1","BIN2"],["AOUT1","AOUT2","BOUT1","BOUT2"],"VM"],["l9110",["A-IA","A-IB","B-IA","B-IB"],["OA1","OA2","OB1","OB2"],"VCC"]]){
    await load([part(1,"nano"),part(2,kind),part(3,"motor"),part(4,"motor"),part(5,"battery")],
      [["1:D5","2:"+ins[0]],["1:D9","2:"+ins[1]],["1:D6","2:"+ins[2]],["1:D10","2:"+ins[3]],
       ["2:"+outs[0],"3:a"],["2:"+outs[1],"3:b"],["2:"+outs[2],"4:a"],["2:"+outs[3],"4:b"],
       ["5:plus","2:"+vm],["5:minus","2:GND"]],{left:3,right:4,profile:kind});
    const levels=Array(20).fill(0);levels[5]=180;levels[10]=120;ctx.renderDesign(levels);
    assert.equal(ctx.vehicleDrive.left,180/255);assert.equal(ctx.vehicleDrive.right,-120/255);
    ctx.loadVehicleSetup(kind);get("run").click();assert.equal(get("status").textContent,"Çalışıyor");
    const demo=Array(20).fill(0);demo[5]=150;demo[6]=150;ctx.renderDesign(demo);
    assert.equal(ctx.vehicleDrive.left,150/255);assert.equal(ctx.vehicleDrive.right,150/255);
  }
  console.log("Yeni sensör ve motor sürücüsü testleri geçti.");
})().catch(e=>{console.error(e);process.exitCode=1;});
