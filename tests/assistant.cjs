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
  cancelAnimationFrame:id=>callbacks.delete(id),console,setTimeout,Blob,URL,location:{protocol:"file:"}};
ctx.window=ctx;vm.createContext(ctx);
for(const file of ["simulator.js","app.js","components.js","setups.js","connection-list.js","designer.js","vehicle.js","assistant.js"])vm.runInContext(fs.readFileSync(file,"utf8"),ctx,{filename:file});

get("setupSelect").value="line";get("loadSetup").click();
const original=get("code").value;
get("askExplain").click();assert.match(get("assistantLog").textContent,/PD/);
get("assistantQuestion").value="kp 45";get("assistantForm").onsubmit({preventDefault(){}});
assert.match(get("assistantCode").textContent,/int kp = 45/);
get("applySuggestion").click();assert.match(get("code").value,/int kp = 45/);
get("undoSuggestion").click();assert.equal(get("code").value,original);
get("code").value="void setup() {}";get("askFix").click();
assert.match(get("assistantLog").textContent,/loop/);
const {suggest}=require("../assistant-api.js");
(async()=>{
  let sent;
  const result=await suggest({question:"Kodu açıkla",code:original,context:{profile:"line"}},{
    key:"test-key",fetcher:async(url,options)=>{
      sent={url,body:JSON.parse(options.body)};
      return {ok:true,json:async()=>({status:"completed",output:[{content:[{type:"output_text",text:JSON.stringify({reply:"Açıklama",code:""})}]}]})};
    }
  });
  assert.equal(result.reply,"Açıklama");assert.equal(sent.body.text.format.type,"json_schema");
  assert.equal(sent.url,"https://api.openai.com/v1/responses");
  console.log("Asistan öneri, uygulama, geri alma ve API yanıt testleri geçti.");
})().catch(e=>{console.error(e);process.exitCode=1;});
