"use strict";
const $=id=>document.getElementById(id);
const examples={
blink:`// Blink — LED'i yakıp söndür
void setup() {
  pinMode(LED_BUILTIN, OUTPUT);
}

void loop() {
  digitalWrite(LED_BUILTIN, HIGH);
  delay(1000);
  digitalWrite(LED_BUILTIN, LOW);
  delay(1000);
}`,
button:`// D2 butonuna basınca D13 yanar
void setup() {
  pinMode(2, INPUT_PULLUP);
  pinMode(13, OUTPUT);
}

void loop() {
  if (digitalRead(2) == LOW) {
    digitalWrite(13, HIGH);
  } else {
    digitalWrite(13, LOW);
  }
  delay(20);
}`,
fade:`// A0 değerini seri monitörde izle
void setup() {
  Serial.begin(9600);
  pinMode(9, OUTPUT);
}

void loop() {
  int value = analogRead(A0);
  Serial.println(value);
  analogWrite(9, value / 4);
  delay(250);
}`
};
let levels=Array(20).fill(0), values=Array(20).fill(0), modes={}, iterator=null, running=false, due=0, started=0, clock=0, buffer="", partial="", frame=0, pausedDelay=0;
const pinEls=[];
for(let i=0;i<14;i++){const e=document.createElement("div");e.className="pin";e.textContent="D"+i;$("pins").append(e);pinEls.push(e);}
function render(){
  if(window.renderParts)window.renderParts(levels);
  if(window.renderDesign)window.renderDesign(levels);
  pinEls.forEach((e,i)=>{e.classList.toggle("on",!!values[i]);e.title=levels[i]>0 && levels[i]<255 ? "PWM: "+levels[i]+"/255" : values[i]?"HIGH":"LOW";e.style.opacity=levels[i]>0 ? 0.45+0.55*levels[i]/255 : 1;});
  $("boardLed").setAttribute("fill",values[13]?"#ffd15b":"#4f696a");
  $("boardLed").style.filter=values[13]?"drop-shadow(0 0 7px #ffcf54)":"none";
}
function status(s,cls=""){$("status").textContent=s;$("status").className="status "+cls;}
function flush(){ $("output").textContent=buffer+partial||"Simülasyon çıktısı burada görünecek."; $("output").scrollTop=$("output").scrollHeight; }
const io={
  mode(p,m){modes[p]=m;},
  write(p,v){if(p>=0&&p<20){values[p]=+!!v;levels[p]=v?255:0;render();}},
  pwm(p,v){if(p>=0&&p<20){levels[p]=Math.max(0,Math.min(255,Math.round(v)));values[p]=+!!levels[p];render();}},
  read(p){const input=window.designDigital?.(p);if(input!==undefined)return input;return p===2?($("button").checked?0:1):values[p]||((modes[p]===2)?1:0);},
  analog(p){const input=window.designAnalog?.(p);if(input!==undefined)return input;return p===14?Number($("analog").value):0;},
  pulseIn(p,timeout){return window.designPulseIn?.(p,timeout)??0;},
  print(s,n){partial+=s;if(n){buffer+=partial+"\n";partial="";}if(buffer.length>30000)buffer=buffer.slice(-20000);flush();},
  time(){return clock}
};
function stop(){
  if(running){clock=performance.now()-started;pausedDelay=Math.max(0,due-performance.now());}
  window.pauseVehicle?.();running=false;cancelAnimationFrame(frame);
  $("run").disabled=false;$("stop").disabled=true;$("resume").disabled=!iterator;
  $("vehicleResume").disabled=!iterator;status("Duraklatıldı");
}
function resumeSimulation(){
  if(running||!iterator)return;
  started=performance.now()-clock;due=performance.now()+pausedDelay;running=true;
  $("run").disabled=true;$("stop").disabled=false;$("resume").disabled=true;$("vehicleResume").disabled=true;
  status("Çalışıyor","active");frame=requestAnimationFrame(tick);
}
function reset(){window.resetVehicle?.();stop();iterator=null;pausedDelay=0;$("resume").disabled=true;$("vehicleResume").disabled=true;values.fill(0);levels.fill(0);modes={};clock=0;due=0;buffer="";partial="";render();flush();status("Hazır");}
function tick(now){
  if(!running)return;
  clock=now-started;
  if(now>=due){
    const limit=performance.now()+5;
    try{
      for(let i=0;i<500 && performance.now()<limit;i++){
        const step=iterator.next();
        if(step.done){iterator=null;stop();return;}
        if(step.value && typeof step.value==="object" && "delay" in step.value){due=now+step.value.delay;break;}
      }
    }catch(e){iterator=null;stop();status("Hata","error");io.print("Hata: "+e.message,true);return;}
  }
  window.stepVehicle?.(clock);
  frame=requestAnimationFrame(tick);
}
$("run").onclick=()=>{
  reset();
  try{
    const sketch=new Sketch($("code").value,io);
    iterator=sketch.execute();running=true;started=performance.now();due=started;
    $("run").disabled=true;$("stop").disabled=false;$("resume").disabled=true;$("vehicleResume").disabled=true;status("Çalışıyor","active");frame=requestAnimationFrame(tick);
  }catch(e){status("Hata","error");io.print("Hata: "+e.message,true);}
};
$("stop").onclick=stop;$("reset").onclick=reset;
$("resume").onclick=resumeSimulation;
$("clear").onclick=()=>{buffer="";partial="";flush();};
$("analog").oninput=()=>{$("analogValue").textContent=$("analog").value;};
function lines(){const n=$("code").value.split("\n").length;$("lines").textContent=Array.from({length:n},(_,i)=>i+1).join("\n");window.highlightSketch?.();}
$("code").oninput=lines;$("code").onscroll=()=>{$("lines").scrollTop=$("code").scrollTop;};
$("code").onkeydown=e=>{if(e.key==="Tab"){e.preventDefault();const t=e.target;t.setRangeText("  ",t.selectionStart,t.selectionEnd,"end");lines();}};
function selectExample(){reset();$("code").value=examples[$("example").value];lines();}
$("example").onchange=selectExample;selectExample();
const ns="http://www.w3.org/2000/svg";
function rect(parent,x,y,w,h,fill){const e=document.createElementNS(ns,"rect");for(const [k,v] of Object.entries({x,y,width:w,height:h,fill,rx:1}))e.setAttribute(k,v);$(parent).append(e);}
for(let i=0;i<18;i++){const x=102+i*14;rect("headers",x,37,11,15,"#263b43");rect("headers",x+3,40,5,7,"#8c9d9e");}
for(let i=0;i<14;i++){const x=110+i*17;rect("headers",x,204,13,16,"#263b43");rect("headers",x+4,208,5,7,"#8c9d9e");}
for(let i=0;i<13;i++){rect("chipPins",159+i*10,126,4,5,"#aebbc0");rect("chipPins",159+i*10,167,4,5,"#aebbc0");}

$("openFile").onclick=()=>$("fileInput").click();
async function openSketchFile(file){
  if(!file)return;
  try{const source=await file.text();reset();$("code").value=source;$("sketchName").value=file.name;lines();}
  catch(e){status("Dosya açılamadı","error");}
}
$("fileInput").onchange=async()=>{
  try{await openSketchFile($("fileInput").files[0]);}
  finally{$("fileInput").value="";}
};
function sketchDownloadName(value){
  let name=String(value||"").trim().replace(/[<>:"/\\|?*\x00-\x1f]/g,"_").replace(/[. ]+$/g,"");
  if(!name||/^\.+$/.test(name))name="sketch";
  if(/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name))name="_"+name;
  if(!/\.[a-z0-9]{1,10}$/i.test(name))name+=".ino";
  return name;
}
$("saveFile").onclick=()=>{
  const name=sketchDownloadName($("sketchName").value);$("sketchName").value=name;
  const url=URL.createObjectURL(new Blob([$("code").value],{type:"text/plain;charset=utf-8"}));
  const a=document.createElement("a");a.href=url;a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
};
$("codeDrop").ondragover=e=>{if(e.dataTransfer?.types?.includes("Files")){e.preventDefault();e.dataTransfer.dropEffect="copy";}};
$("codeDrop").ondrop=async e=>{
  if(!e.dataTransfer?.files?.length)return;
  e.preventDefault();await openSketchFile(e.dataTransfer.files[0]);
};





