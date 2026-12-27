"use strict";
(() => {
  const svg=$("designSvg"), palette=$("paletteItems"), inspector=$("inspector");
  const kinds={
    uno:["Arduino Uno",160,210], bread:["Breadboard",400,160],
    led:["LED",40,42], rgb:["RGB LED",48,45], resistor:["Direnç",52,25],
    pot:["Potansiyometre",52,50], button:["Buton",40,38],
    buzzer:["Buzzer",44,42], cap:["Kondansatör",32,40],
    ldr:["LDR",36,34], servo:["Servo",62,46],
    nano:["Arduino Nano",90,190], driver:["L298N sürücü",138,112],
    motor:["DC motor",64,48], vision:["Görüş sensörü",66,54], battery:["DC besleme",44,64],
    tb:["TB6612FNG sürücü",148,116], wheel:["Tekerlek",52,52], table:["Masa",620,310],
    ultrasonic:["HC-SR04 mesafe",64,40], bumper:["Temas sensörü",42,32],
    lineSensor:["3’lü çizgi sensörü",72,36], lineArray:["5’li analog çizgi sensörü",100,38], ir:["IR mesafe sensörü",44,34],
    visionXY:["Nesne takip kamerası",74,58], visionColor:["Renk algılama sensörü",60,46], visionLine:["Çizgi görüş sensörü",68,48],
    irDigital:["Dijital IR yakınlık",48,36], irSharp:["Analog IR mesafe",54,42],
    lineArray8:["8’li analog çizgi sensörü",150,42], drv:["DRV8833 sürücü",138,112], l9110:["L9110S sürücü",138,112]
  };
  let parts=[], wires=[], next=1, selected=null, selectedWire=null, tool="select", pending=null, drag=null, ghost=null, netCache=null;
  let selection=new Set(), marquee=null, pan=null, vehicle=null;
  let flashWires=new Set(), flashPins=new Set(), flashTimer=null, flashWireSignature="";
  const workspaceWidth=3000,workspaceHeight=1500,maxViewWidth=6000;
  let view={x:0,y:0,w:1000,h:500};
  const touches=new Map();let touchGesture=false,pinch=null;
  const col=12.4;
  const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;");
  const C=(x,y,r,f,extra="")=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${extra}/>`;
  const R=(x,y,w,h,f,r=3,extra="")=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${extra}/>`;
  const L=(d,c="#aeb9bd",w=3)=>`<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
  const T=(x,y,s,c="#dce8eb",z=10)=>`<text x="${x}" y="${y}" text-anchor="middle" font-family="Segoe UI,Arial" font-size="${z}" fill="${c}" pointer-events="none">${esc(s)}</text>`;
  const boardPins=Array.from({length:14},(_,i)=>["D"+i,66,-89+i*12]).concat(Array.from({length:6},(_,i)=>["A"+i,-66,-65+i*17]),[["5V",-66,48],["GND",-66,70]]);
  const nanoPins=Array.from({length:14},(_,i)=>["D"+i,36,-78+i*11]).concat(Array.from({length:8},(_,i)=>["A"+i,-36,-68+i*12]),[["5V",-36,36],["GND",-36,50]]);
  const driverPins=[["ENA",-59,-38],["IN1",-59,-22],["IN2",-59,-6],["IN3",-59,10],["IN4",-59,26],["ENB",-59,42],["OUT1",59,-34],["OUT2",59,-12],["OUT3",59,10],["OUT4",59,32],["VM",0,49],["GND",25,49]];
  const tbPins=driverPins.concat([["STBY",-42,49],["VCC",-20,49]]);
  const dualInputPins=driverPins.filter(([n])=>n!=="ENA"&&n!=="ENB");
  const driverAliases={drv:{IN1:"AIN1",IN2:"AIN2",IN3:"BIN1",IN4:"BIN2",OUT1:"AOUT1",OUT2:"AOUT2",OUT3:"BOUT1",OUT4:"BOUT2"},l9110:{IN1:"A-IA",IN2:"A-IB",IN3:"B-IA",IN4:"B-IB",OUT1:"OA1",OUT2:"OA2",OUT3:"OB1",OUT4:"OB2",VM:"VCC"}};
  function terminals(p){
    switch(p.kind){
      case "uno":return boardPins;
      case "nano":return nanoPins;
      case "driver":return driverPins;
      case "tb":return tbPins;
      case "drv":case "l9110":return dualInputPins.map(([n,x,y])=>[driverAliases[p.kind][n]||n,x,y]);
      case "motor":return [["a",-20,20],["b",20,20]];
      case "vision":return [["det",-24,25],["x",-8,25],["vcc",8,25],["gnd",24,25]];
      case "visionXY":return [["det",-30,27],["x",-15,27],["y",0,27],["vcc",15,27],["gnd",30,27]];
      case "visionColor":return [["r",-24,21],["g",-12,21],["b",0,21],["vcc",12,21],["gnd",24,21]];
      case "visionLine":return [["det",-24,22],["x",-8,22],["vcc",8,22],["gnd",24,22]];
      case "ultrasonic":return [["vcc",-24,18],["trig",-8,18],["echo",8,18],["gnd",24,18]];
      case "bumper":return [["a",-12,15],["b",12,15]];
      case "lineSensor":return [["l",-24,16],["c",-12,16],["r",0,16],["vcc",12,16],["gnd",24,16]];
      case "lineArray":return [["s1",-36,17],["s2",-24,17],["s3",-12,17],["s4",0,17],["s5",12,17],["vcc",24,17],["gnd",36,17]];
      case "lineArray8":return Array.from({length:8},(_,i)=>["s"+(i+1),-60+i*15,19]).concat([["vcc",60,19],["gnd",72,19]]);
      case "ir":return [["out",-12,15],["vcc",0,15],["gnd",12,15]];
      case "irDigital":case "irSharp":return [["out",-12,15],["vcc",0,15],["gnd",12,15]];
      case "battery":return [["plus",-12,-30],["minus",12,-30]];
      case "bread":{const a=[];for(let i=0;i<30;i++){const x=-180+i*col;for(let r=0;r<10;r++)a.push(["abcdefghij"[r]+(i+1),x,r<5?-46+r*9:11+(r-5)*9]);for(const [k,y] of [["p",-68],["n",-58],["q",58],["m",68]])a.push([k+(i+1),x,y]);}return a;}
      case "pot":return [["vcc",-col,20],["out",0,20],["gnd",col,20]];
      case "led":return [["a",-col/2,20],["k",col/2,20]];
      case "rgb":return [["r",-18.6,21],["g",-6.2,21],["b",6.2,21],["k",18.6,21]];
      case "resistor":case "cap":case "ldr":case "buzzer":return [["a",-18.6,10],["b",18.6,10]];
      case "button":return [["a",-col/2,18],["b",col/2,18]];
      case "servo":return [["sig",-col,22],["vcc",0,22],["gnd",col,22]];
    }return [];
  }
  const pinKey=(p,n)=>p.id+":"+(driverAliases[p.kind]?.[n]||n);
  function art(p){
    const k=p.kind;
    if(k==="ultrasonic")return R(-31,-19,62,34,"#356a92",4)+C(-16,-3,12,"#abb9c0")+C(16,-3,12,"#abb9c0")+C(-16,-3,7,"#465762")+C(16,-3,7,"#465762")+T(0,12,"HC-SR04","#d8e7ed",7);
    if(k==="bumper")return R(-20,-14,40,27,"#b0b8b9",4)+R(-17,-15,34,6,"#e1a44e",2)+C(0,1,7,"#40525e");
    if(k==="lineSensor")return R(-35,-17,70,31,"#2e765d",4)+[-22,0,22].map(x=>C(x,-3,7,"#1c2d36")+C(x,-3,3,"#94b4bc")).join("")+T(0,11,"L · C · R","#dcf1df",7);
    if(k==="lineArray")return R(-49,-18,98,33,"#27674f",4)+[-36,-18,0,18,36].map(x=>R(x-5,-13,10,12,"#17282e",2)+C(x,-7,3,"#a1bac0")).join("")+T(0,10,"QTR · 5","#dcf1df",8);
    if(k==="lineArray8")return R(-74,-20,148,37,"#286b54",4)+Array.from({length:8},(_,i)=>{const x=-61+i*17;return R(x-5,-15,10,14,"#18292f",2)+C(x,-8,3,"#a1bac0");}).join("")+T(0,12,"ÇİZGİ · 8","#dcf1df",8);
    if(k==="visionXY"||k==="visionLine"){
      const w=k==="visionXY"?36:33;
      return R(-w,-23,w*2,40,k==="visionXY"?"#3d5278":"#396c65",6)+C(0,-5,15,"#17252f")+C(0,-5,10,"#367396",`data-camera="${p.id}"`)+C(-3,-8,3,"#a9d4e5")+T(0,14,k==="visionXY"?"XY CAM":"LINE CAM","#e1f1f3",7);
    }
    if(k==="visionColor")return R(-29,-22,58,39,"#326e68",5)+R(-13,-15,26,24,"#202e38",3)+["#df6258","#63c37a","#599add"].map((c,i)=>C(-8+i*8,-3,3,c)).join("")+T(0,14,"RGB","#e1f1f3",8);
    if(k==="irDigital"||k==="irSharp")return R(-23,-17,46,31,k==="irDigital"?"#357361":"#3b6386",4)+C(-10,-4,8,"#202c36")+C(10,-4,8,"#283e4b")+T(0,12,k==="irDigital"?"IR DO":"IR AO","#e0edf1",7);
    if(k==="ir")return R(-21,-16,42,29,"#387764",4)+C(-9,-5,7,"#25343d")+C(9,-5,7,"#526b77")+T(0,10,"IR","#d4e9de",8);
    if(k==="table"){
      let a=R(-310,-149,620,304,"#513b2c",15)+R(-310,-155,620,300,"#9a704d",15,'stroke="#c49a6b" stroke-width="2"');
      for(let y=-130;y<140;y+=24)a+=L(`M-292 ${y}H292`,"#a67b56",1);
      return a+T(-255,-133,"Masa","#f0d9bb",12);
    }
    if(k==="wheel"){
      let a=`<g data-wheel="${p.id}">`+C(0,0,25,"#232a30",'stroke="#606b70" stroke-width="2"');
      for(let i=0;i<12;i++){
        const angle=i*Math.PI/6,x=Math.cos(angle)*22,y=Math.sin(angle)*22;
        a+=C(x,y,2.2,"#586168");
      }
      return a+C(0,0,15,"#d3ad63")+L("M-11 0H11 M0 -11V11","#7d612e",3)+C(0,0,4,"#48565d")+"</g>";
    }
    if(k==="nano"){
      let a=R(-43,-94,86,188,"#187c83",8,'stroke="#43b8b7"')+R(-16,-94,32,23,"#aab8bd")+R(-17,-19,34,37,"#202f38",3)+T(0,3,"MCU","#bdcbd1",8)+T(0,67,"NANO","#e2ffff",12);
      for(const [n,x,y] of nanoPins)a+=C(x,y,3,"#28363e")+T(x>0?23:-23,y+3,n,"#e0ffff",7);
      return a;
    }
    if(k==="driver"||k==="tb"||k==="drv"||k==="l9110"){
      let a=R(-72,-57,144,114,k==="tb"?"#69458b":k==="drv"?"#426b85":k==="l9110"?"#42755c":"#a33d37",7,'stroke="#839da5"')+R(-30,-35,60,69,"#25343b",3);
      for(let i=0;i<7;i++)a+=R(-26+i*8,-32,4,63,"#52646b",1);
      a+=T(0,-41,k==="tb"?"TB6612":k==="drv"?"DRV8833":k==="l9110"?"L9110S":"L298N","#ffe9d6",10);
      const aliases={ENA:"PWMA",IN1:"AIN1",IN2:"AIN2",IN3:"BIN1",IN4:"BIN2",ENB:"PWMB",OUT1:"AO1",OUT2:"AO2",OUT3:"BO1",OUT4:"BO2"};
      const dualAliases=k==="drv"?{IN1:"AIN1",IN2:"AIN2",IN3:"BIN1",IN4:"BIN2",OUT1:"AOUT1",OUT2:"AOUT2",OUT3:"BOUT1",OUT4:"BOUT2"}:k==="l9110"?{IN1:"A-IA",IN2:"A-IB",IN3:"B-IA",IN4:"B-IB",OUT1:"OA1",OUT2:"OA2",OUT3:"OB1",OUT4:"OB2",VM:"VCC"}:{};
      for(const [n,x,y] of k==="tb"?tbPins:k==="drv"||k==="l9110"?dualInputPins:driverPins)a+=C(x,y,3.5,"#d5b86d")+T(x< -50?-43:x>50?43:x,y+3,k==="tb"?(aliases[n]||n):(dualAliases[n]||n),"#fff1dc",7);
      return a;
    }
    if(k==="battery")return R(-21,-27,42,58,"#38546a",5)+R(-18,-23,36,13,"#d4a45e",2)+C(-12,-27,4,"#db6555")+C(12,-27,4,"#26343c")+T(0,9,"DC","#e2edf3",12)+T(0,21,"9V","#e2edf3",9);
    if(k==="motor")return L("M-20 20V8 M20 20V8","#aebbc0",3)+R(-30,-17,60,29,"#879ba4",8)+R(20,-12,12,19,"#5f7580",3)+
      `<g data-rotor="${p.id}">`+C(0,-3,12,"#425862")+L("M-8 -3H8 M0 -11V5","#d6e1e3",2)+"</g>";
    if(k==="vision")return L("M-24 25V10 M-8 25V10 M8 25V10 M24 25V10","#aebbc0",2.5)+R(-32,-26,64,40,"#334b63",6)+C(0,-6,15,"#111f2b")+C(0,-6,10,"#315c83",`data-vision="${p.id}"`)+C(-3,-9,3,"#9cc9dc")+C(24,-18,3,p.pressed?"#6ce5a1":"#536673",`data-detect="${p.id}"`)+
      T(-24,35,"DET","#b5c8d2",7)+T(-8,35,"X","#b5c8d2",7)+T(8,35,"V","#b5c8d2",7)+T(24,35,"G","#b5c8d2",7);
    if(k==="uno"){
      let a=R(-78,-105,156,210,"#087b83",10,'stroke="#40b2b4" stroke-width="2"')+R(-78,-94,30,35,"#a8b8bd")+R(-83,60,34,26,"#26353d")+R(-37,7,80,32,"#17262e")+T(0,27,"ATmega328P","#b9c9d0",8)+T(0,-50,"UNO","#e2ffff",21);
      for(const [n,x,y] of boardPins){a+=C(x,y,3.6,"#27343a")+T(x>0?49:-47,y+3,n,"#e0ffff",8);}
      return a;
    }
    if(k==="bread"){
      let a=R(-200,-80,400,160,"#e5dfd1",9,'stroke="#b5afa1"')+R(-190,-5,380,10,"#b7b0a0",2);
      for(const y of [-68,58])a+=L(`M-190 ${y}H190`,"#c6534b",1);
      for(const y of [-58,68])a+=L(`M-190 ${y}H190`,"#527fa5",1);
      for(const [,x,y] of terminals(p))a+=C(x,y,2.1,"#777368");
      return a;
    }
    if(k==="led")return L("M-6.2 20V1 M6.2 20V1","#aebbc0",3)+`<path d="M-15 3V-8 A15 15 0 0 1 15 -8 V3Z" fill="#762e2b" data-light="${p.id}"/>`+R(-18,2,36,5,"#8f3e35");
    if(k==="rgb")return L("M-18.6 21V0 M-6.2 21V0 M6.2 21V0 M18.6 21V0","#aebbc0",2.5)+C(0,-5,18,"#475965",`data-rgb="${p.id}"`);
    if(k==="resistor")return L("M-18.6 10V0H18.6V10","#aebbc0",3)+R(-14,-7,28,14,"#d1af7d",5)+L("M-8 -6V6 M-2 -6V6 M5 -6V6 M10 -6V6","#79502c",2);
    if(k==="pot")return L("M-12.4 20V0 M0 20V0 M12.4 20V0","#aebbc0",3)+R(-24,-25,48,37,"#356887",5)+C(0,-7,15,"#263741")+ `<g data-dial="${p.id}" transform="rotate(${-135+270*p.value/1023} 0 -7)">`+C(0,-7,11,"#506574")+L("M0 -17V-10","#f1f4eb",2)+"</g>";
    if(k==="button")return L("M-6.2 18V0 M6.2 18V0","#aebbc0",3)+R(-19,-18,38,30,"#a1adb0",4)+C(0,-3,10,p.pressed?"#239989":"#34434c",`data-button="${p.id}"`);
    if(k==="buzzer")return L("M-18.6 10V0 M18.6 10V0","#aebbc0",3)+C(0,-2,20,"#25333e",`data-buzzer="${p.id}"`)+C(0,-2,5,"#111c24");
    if(k==="cap")return L("M-18.6 10V0 M18.6 10V0","#aebbc0",3)+R(-12,-19,24,30,"#397fa3",8)+L("M6 -14V6","#b9d2dc",3);
    if(k==="ldr")return L("M-18.6 10V0 M18.6 10V0","#aebbc0",3)+C(0,-3,15,"#d2a66e")+L("M-9 -7L-5 2L0 -10L5 2L9 -7","#735332",2);
    if(k==="servo")return L("M-12.4 22V0 M0 22V0 M12.4 22V0","#aebbc0",3)+R(-29,-20,58,33,"#346a9a",5)+C(0,-5,10,"#d3dadd")+R(-3,-8,24,6,"#e4e8e7",3,`data-servo="${p.id}"`);
    return "";
  }
  function add(kind,x,y,extra={}){const p={id:next++,kind,x,y,value:512,pressed:false,...extra};parts.push(p);return p;}
  function get(id){return parts.find(p=>p.id===Number(id));}
  function point(key){const [id,n]=key.split(":");const p=get(id);if(!p)return null;const t=terminals(p).find(a=>a[0]===n);return t?{x:p.x+t[1],y:p.y+t[2]}:null;}
  function wire(a,b){if(a!==b&&point(a)&&point(b)&&!wires.some(w=>(w.a===a&&w.b===b)||(w.a===b&&w.b===a)))wires.push({a,b});}
  function seed(){
    parts=[];wires=[];next=1;selected=null;selectedWire=null;selection.clear();pending=null;tool="select";vehicle=null;
    const u=add("uno",102,240), b=add("bread",545,246);
    const bx=b.x-180, by=b.y-46;
    const pot=add("pot",bx+7*col,by+36-20);
    const led=add("led",bx+20*col+col/2,by+36-20);
    const res=add("resistor",bx+16.5*col,by+36-10);
    const btn=add("button",bx+11*col+col/2,b.y+29-18);
    wire(pinKey(u,"A0"),pinKey(pot,"out"));wire(pinKey(u,"5V"),pinKey(pot,"vcc"));wire(pinKey(u,"GND"),pinKey(pot,"gnd"));
    wire(pinKey(u,"D13"),pinKey(res,"a"));wire(pinKey(res,"b"),pinKey(led,"a"));wire(pinKey(led,"k"),pinKey(u,"GND"));
    wire(pinKey(u,"D2"),pinKey(btn,"a"));wire(pinKey(btn,"b"),pinKey(u,"GND"));
    draw();inspect();
  }
  function seedMotor(){
    parts=[];wires=[];next=1;setSelection([]);pending=null;tool="select";vehicle=null;
    const u=add("nano",245,240),d=add("driver",435,215),m=add("motor",640,175);
    const v=add("vision",735,320,{pressed:true}),b=add("battery",440,350);
    add("table",500,250);
    add("wheel",m.x+55,m.y-3,{motorId:m.id});
    for(const [a,c] of [
      [pinKey(u,"D5"),pinKey(d,"ENA")],[pinKey(u,"D7"),pinKey(d,"IN1")],
      [pinKey(u,"D8"),pinKey(d,"IN2")],[pinKey(d,"OUT1"),pinKey(m,"a")],
      [pinKey(d,"OUT2"),pinKey(m,"b")],[pinKey(b,"plus"),pinKey(d,"VM")],
      [pinKey(b,"minus"),pinKey(d,"GND")],[pinKey(u,"GND"),pinKey(d,"GND")],
      [pinKey(u,"D2"),pinKey(v,"det")],[pinKey(u,"A0"),pinKey(v,"x")],
      [pinKey(u,"5V"),pinKey(v,"vcc")],[pinKey(u,"GND"),pinKey(v,"gnd")]
    ])wire(a,c);
    if(typeof reset==="function")reset();
    $("code").value=`// Görüş sensörü hedef algıladığında motoru çalıştır
void setup() {
  pinMode(2, INPUT);
  pinMode(5, OUTPUT);
  pinMode(7, OUTPUT);
  pinMode(8, OUTPUT);
}

void loop() {
  if (digitalRead(2) == HIGH) {
    digitalWrite(7, HIGH);
    digitalWrite(8, LOW);
    analogWrite(5, 180);
  } else {
    analogWrite(5, 0);
  }
  delay(20);
}`;
    if(typeof lines==="function")lines();
    draw();inspect();$("designHint").textContent="Motor örneği yüklendi. Çalıştır’a bas, görüş sensörünü seçip hedef durumunu değiştir.";
  }
  function seedVehicle(profile="square"){
    if(!["square","distance","bumper","line","line5","line8","sumo","maze","drv","l9110"].includes(profile))profile="square";
    parts=[];wires=[];next=1;setSelection([]);pending=null;tool="select";
    add("table",500,250);
    const u=add("nano",250,245),d=add(profile==="drv"||profile==="l9110"?profile:"driver",460,235),b=add("battery",460,355);
    const l=add("motor",665,145),r=add("motor",665,340);
    add("wheel",720,142,{motorId:l.id});add("wheel",720,337,{motorId:r.id});
    vehicle={left:l.id,right:r.id,profile};
    const controls=profile==="drv"||profile==="l9110"?[
      [pinKey(u,"D5"),pinKey(d,"IN1")],[pinKey(u,"D9"),pinKey(d,"IN2")],
      [pinKey(u,"D6"),pinKey(d,"IN3")],[pinKey(u,"D10"),pinKey(d,"IN4")]
    ]:[
      [pinKey(u,"D5"),pinKey(d,"ENA")],[pinKey(u,"D7"),pinKey(d,"IN1")],
      [pinKey(u,"D8"),pinKey(d,"IN2")],[pinKey(u,"D6"),pinKey(d,"ENB")],
      [pinKey(u,"D9"),pinKey(d,"IN3")],[pinKey(u,"D10"),pinKey(d,"IN4")]
    ];
    for(const [a,c] of [...controls,
      [pinKey(d,"OUT1"),pinKey(l,"a")],[pinKey(d,"OUT2"),pinKey(l,"b")],
      [pinKey(d,"OUT3"),pinKey(r,"a")],[pinKey(d,"OUT4"),pinKey(r,"b")],
      [pinKey(b,"plus"),pinKey(d,"VM")],[pinKey(b,"minus"),pinKey(d,"GND")],
      [pinKey(u,"GND"),pinKey(d,"GND")]
    ])wire(a,c);
    if(profile==="distance"||profile==="sumo"||profile==="maze"){
      const s=add("ultrasonic",565,250);
      for(const [a,c] of [["5V","vcc"],["D11","trig"],["D12","echo"],["GND","gnd"]])wire(pinKey(u,a),pinKey(s,c));
    }
    if(profile==="maze"){
      const s=add("ultrasonic",565,305,{direction:"left"});
      for(const [a,c] of [["5V","vcc"],["D2","trig"],["D3","echo"],["GND","gnd"]])wire(pinKey(u,a),pinKey(s,c));
      const goal=add("lineSensor",760,245);
      for(const [a,c] of [["D4","l"],["D13","c"],["A0","r"],["5V","vcc"],["GND","gnd"]])wire(pinKey(u,a),pinKey(goal,c));
    }
    if(profile==="bumper"){
      const s=add("bumper",565,250);wire(pinKey(u,"D2"),pinKey(s,"a"));wire(pinKey(u,"GND"),pinKey(s,"b"));
    }
    if(profile==="line"||profile==="sumo"){
      const s=add("lineSensor",565,300);
      for(const [a,c] of [["D2","l"],["D3","c"],["D4","r"],["5V","vcc"],["GND","gnd"]])wire(pinKey(u,a),pinKey(s,c));
    }
    if(profile==="line5"){
      const s=add("lineArray",565,250);
      for(const [a,c] of [["A0","s1"],["A1","s2"],["A2","s3"],["A3","s4"],["A4","s5"],["5V","vcc"],["GND","gnd"]])wire(pinKey(u,a),pinKey(s,c));
    }
    if(profile==="line8"){
      const s=add("lineArray8",580,250);
      for(let i=0;i<8;i++)wire(pinKey(u,"A"+i),pinKey(s,"s"+(i+1)));
      wire(pinKey(u,"5V"),pinKey(s,"vcc"));wire(pinKey(u,"GND"),pinKey(s,"gnd"));
    }
    if(profile==="sumo"){
      // Keep the two sensor modules separate on the chassis.
      const s=parts.find(p=>p.kind==="ultrasonic");if(s){s.x=565;s.y=175;}
      const ir=add("ir",565,345);
      for(const [a,c] of [["A0","out"],["5V","vcc"],["GND","gnd"]])wire(pinKey(u,a),pinKey(ir,c));
    }
    if(typeof reset==="function")reset();
    $("code").value=`// İki motorlu araç · kare parkur
void setup() {
  pinMode(5, OUTPUT);
  pinMode(6, OUTPUT);
  pinMode(7, OUTPUT);
  pinMode(8, OUTPUT);
  pinMode(9, OUTPUT);
  pinMode(10, OUTPUT);
}

void loop() {
  int phase = millis() % 2050;
  digitalWrite(7, HIGH);
  digitalWrite(8, LOW);
  if (phase < 1500) {
    digitalWrite(9, HIGH);
    digitalWrite(10, LOW);
  } else {
    digitalWrite(9, LOW);
    digitalWrite(10, HIGH);
  }
  analogWrite(5, 170);
  analogWrite(6, 170);
  delay(20);
}`;
    if(window.setupSketch?.(profile))$("code").value=window.setupSketch(profile);
    if(typeof lines==="function")lines();
    draw();inspect();window.applyTrackPreset?.(profile);window.resetVehicle?.();
    $("designHint").textContent="Araç örneği yüklendi. Çalıştır düğmesi parkurdaki hareketi başlatır.";
  }
  function draw(){
    netCache=null;
    if(flashPins.size && flashWireSignature!==JSON.stringify(wires)){
      flashWires.clear();flashPins.clear();clearTimeout(flashTimer);flashTimer=null;
    }
    let s=`<defs><pattern id="designGrid" width="20" height="20" patternUnits="userSpaceOnUse"><circle class="design-grid-dot" cx="2" cy="2" r="1" fill="#304451"/></pattern></defs><rect class="design-grid-base" x="-100000" y="-100000" width="200000" height="200000" fill="#101e28"/><rect width="${workspaceWidth}" height="${workspaceHeight}" fill="url(#designGrid)"/><rect width="${workspaceWidth}" height="${workspaceHeight}" fill="none" stroke="#52707d" stroke-width="2" pointer-events="none"/>`;
    // Tables and breadboards sit below wires, which sit below components.
    const layer=p=>p.kind==="table"?-2:p.kind==="bread"?-1:0;
    const movingIds=new Set([...selection,...(drag?.items.map(p=>p.id)||[])]);
    const order=[...parts].sort((a,b)=>layer(a)-layer(b)||Number(movingIds.has(a.id))-Number(movingIds.has(b.id)));
    function drawPart(p){
      const [,w,h]=kinds[p.kind];
      s+=`<g data-part="${p.id}" transform="translate(${p.x} ${p.y})"><rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" fill="transparent" ${selection.has(p.id)?'stroke="#56d5d0" stroke-width="2" stroke-dasharray="5 3"':''}/>${art(p)}`;
      if(p.kind!=="uno")s+='<g class="partcaption">'+T(0,h/2+13,kinds[p.kind][0],"#b5c8d2",10)+'</g>';
      s+="</g>";
    }
    for(const p of order)if(layer(p)<0)drawPart(p);
    function drawTerminals(p){
      for(const [n,x,y] of terminals(p)){
        if(tool!=="wire"&&p.kind==="bread")continue;
        const active=pending===pinKey(p,n);
        s+=C(p.x+x,p.y+y,tool==="wire"?(p.kind==="bread"?3.8:5):2.8,active?"#fff192":tool==="wire"?"#58c8c8":"#b8c8cd",`data-terminal="${pinKey(p,n)}" stroke="#24343e" stroke-width="1"`);
        if(tool==="wire"&&["visionXY","visionColor","visionLine","irDigital","irSharp","lineArray8","drv","l9110"].includes(p.kind))s+=T(p.x+x,p.y+y+10,n.toUpperCase(),"#b5c8d2",7);
      }
    }
    for(const p of order)if(layer(p)<0)drawTerminals(p);
    for(let i=0;i<wires.length;i++){
      const w=wires[i],a=point(w.a),b=point(w.b);if(!a||!b)continue;
      const mid=(a.x+b.x)/2, color=["#e4b85b","#65d4a4","#e87769","#77a9e6"][i%4];
      const d=`M${a.x} ${a.y} C${mid} ${a.y},${mid} ${b.y},${b.x} ${b.y}`;
      s+=`<g data-wire="${i}"><path d="${d}" fill="none" stroke="transparent" stroke-width="12"/>`+L(d,i===selectedWire?"#ffffff":color,i===selectedWire?5:3);
      if(flashWires.has(i))s+=`<path class="connection-wire-flash" d="${d}" pointer-events="none"/>`;
      s+="</g>";
    }
    for(const p of order)if(layer(p)===0)drawPart(p);
    for(const p of order)if(layer(p)===0)drawTerminals(p);
    // Draw the selected connection above the circuit so it remains easy to see.
    if(flashPins.size){
      s+='<g class="connectionflash" pointer-events="none">';
      for(const key of flashPins){
        const p=point(key);if(p)s+=C(p.x,p.y,8,"none",'class="connection-pin-flash"');
      }
      s+="</g>";
    }
    if(ghost){const [,w,h]=kinds[ghost.kind];s+=R(ghost.x-w/2,ghost.y-h/2,w,h,"#4bc9c355",5,'pointer-events="none"');}
    if(marquee){
      const r=rectangle(marquee.start,marquee.end);
      s+=R(r.x,r.y,r.w,r.h,"#49c8c533",0,'stroke="#56d5d0" stroke-width="1.5" stroke-dasharray="5 3" pointer-events="none"');
    }
    svg.innerHTML=s;$("designCount").textContent=parts.length+" bileşen · "+wires.length+" kablo";
    $("selectTool").classList.toggle("toolactive",tool==="select");$("wireTool").classList.toggle("toolactive",tool==="wire");
    $("panTool").classList.toggle("toolactive",tool==="pan");$("panTool").setAttribute("aria-pressed",String(tool==="pan"));
    $("deletePart").disabled=selection.size===0&&selectedWire===null;
    renderConnectionList();
    updateLights(typeof levels!=="undefined"?levels:[]);
  }
  let connectionSignature="", connectionRenderKey="", connectionRows=[];
  function renderConnectionList(){
    const list=$("connectionList"), search=$("connectionSearch");
    const query=String(search.value||"").trim().toLocaleLowerCase("tr");
    const signature=JSON.stringify([parts.map(p=>[p.id,p.kind,p.x,p.y]),wires]);
    if(signature!==connectionSignature){
      connectionSignature=signature;
      connectionRows=buildConnectionRows(parts,wires,terminals,kinds);
    }
    $("connectionCount").textContent=connectionRows.length+" grup";
    const renderKey=signature+"|"+query;
    if(renderKey===connectionRenderKey)return;
    connectionRenderKey=renderKey;
    const rows=connectionRows.map((g,i)=>({g,i})).filter(({g})=>!query||g.some(t=>t.label.toLocaleLowerCase("tr").includes(query)));
    const pinButton=t=>'<button type="button" data-connection-part="'+t.id+'" title="Bağlantıyı çizimde parlat">'+esc(t.label)+'</button>';
    list.innerHTML=rows.length?'<div class="connectionlabels"><span>Pin</span><span></span><span>Bağlı uçlar</span></div>'+
      rows.map(({g,i})=>{
        const source=g.find(t=>t.kind==="uno"||t.kind==="nano")||g[0];
        return '<div class="connectionrow" data-connection-group="'+i+'"><div class="connectionsource">'+pinButton(source)+
          '</div><span class="connectionarrow" aria-hidden="true">→</span><div class="connectionpins">'+
          g.filter(t=>t!==source).map(pinButton).join("")+'</div></div>';
      }).join(""):'<p class="connectionempty">'+(query?"Aramayla eşleşen bağlantı yok.":"Henüz bağlantı yok. Kablo aracıyla uçları bağla.")+'</p>';
  }
  $("connectionSearch").oninput=renderConnectionList;
  $("connectionList").onclick=e=>{
    const row=e.target.closest("[data-connection-group]");if(!row)return;
    const group=connectionRows[Number(row.dataset.connectionGroup)];if(!group)return;
    clearTimeout(flashTimer);
    flashPins=new Set(group.map(pin=>pin.key));
    flashWires=new Set(connectionWireIndices(group,wires));
    flashWireSignature=JSON.stringify(wires);
    const button=e.target.closest("[data-connection-part]");
    if(button && get(Number(button.dataset.connectionPart))){
      setSelection([Number(button.dataset.connectionPart)]);tool="select";pending=null;
    }
    draw();inspect();
    flashTimer=setTimeout(()=>{flashWires.clear();flashPins.clear();flashTimer=null;draw();},2200);
    svg.scrollIntoView?.({block:"nearest",behavior:"smooth"});
  };
  function inspect(){
    inspector.replaceChildren();
    if(selection.size>1){inspector.textContent=selection.size+" bileşen seçildi. Birlikte taşımak için sürükle.";return;}
    const p=get(selected);if(!p){inspector.textContent=selectedWire!==null?"Kablo seçildi. Sil ile kaldırabilirsin.":"Bir bileşen seçerek ayarlarını görüntüle.";return;}
    const title=document.createElement("strong");title.textContent=kinds[p.kind][0]+" #"+p.id;inspector.append(title);
    function slider(label,min,max,value,change){
      const row=document.createElement("label"),input=document.createElement("input"),out=document.createElement("b");
      input.type="range";input.min=min;input.max=max;input.value=value;out.textContent=value;
      row.append(label+" ",input,out);inspector.append(row);
      input.oninput=()=>{const v=Number(input.value);out.textContent=v;change(v);};
    }
    function choice(label,items,value,change){
      const row=document.createElement("label"),select=document.createElement("select");row.append(label+" ",select);
      for(const [id,name] of items){const o=document.createElement("option");o.value=id;o.textContent=name;select.append(o);}
      select.value=value;select.onchange=()=>change(select.value);inspector.append(row);
    }
    if(p.kind==="visionXY"||p.kind==="visionLine"){
      if(p.kind==="visionLine")choice("Görüntü kaynağı",[["manual","Elle"],["auto","Arena"]],p.auto?"auto":"manual",v=>p.auto=v==="auto");
      slider("Hedef X",0,1023,p.value,v=>p.value=v);
      if(p.kind==="visionXY")slider("Hedef Y",0,1023,p.targetY??512,v=>p.targetY=v);
      const b=document.createElement("button");b.textContent=p.pressed?"Hedef var · kapat":"Hedefi algıla";inspector.append(b);
      b.onclick=()=>{p.pressed=!p.pressed;draw();inspect();};
    }
    if(p.kind==="visionColor"){
      choice("Algılanan renk",[["red","Kırmızı"],["green","Yeşil"],["blue","Mavi"],["yellow","Sarı"],["white","Beyaz"],["black","Siyah"]],p.color||"red",v=>{p.color=v;});
      slider("Parlaklık",0,1023,p.value,v=>p.value=v);
    }
    if(["ir","irDigital","irSharp"].includes(p.kind)){
      choice("Mesafe kaynağı",[["auto","Arena"],["manual","Elle"]],p.auto===false?"manual":"auto",v=>{p.auto=v==="auto";});
      slider("Elle mesafe (cm)",2,200,p.distance??50,v=>p.distance=v);
      choice("Sensör yönü",[["front","Ön"],["left","Sol"],["right","Sağ"]],p.direction||"front",v=>p.direction=v);
      if(p.kind==="irDigital")slider("Algılama eşiği (cm)",2,100,p.threshold??35,v=>p.threshold=v);
    }
    if(p.kind==="pot"||p.kind==="ldr"||p.kind==="vision"){
      const label=document.createElement("label"),input=document.createElement("input"),out=document.createElement("b");
      input.type="range";input.min=0;input.max=1023;input.value=p.value;out.textContent=p.value;
      label.append(p.kind==="pot"?"Konum ":p.kind==="vision"?"Hedef X ":"Işık ",input,out);inspector.append(label);
      input.oninput=()=>{p.value=Number(input.value);out.textContent=p.value;const d=svg.querySelector(`[data-dial="${p.id}"]`);if(d)d.setAttribute("transform",`rotate(${-135+270*p.value/1023} 0 -7)`);};
    }
    if(p.kind==="vision"){
      const b=document.createElement("button");b.textContent=p.pressed?"Hedef algılandı":"Hedef yok";inspector.append(b);
      b.onclick=()=>{p.pressed=!p.pressed;draw();inspect();};
    }
    if(p.kind==="ultrasonic"){
      const label=document.createElement("label"),select=document.createElement("select");
      label.append("Sensör yönü ",select);
      for(const [value,name] of [["front","Ön"],["left","Sol"],["right","Sağ"]]){
        const o=document.createElement("option");o.value=value;o.textContent=name;select.append(o);
      }
      select.value=p.direction||"front";select.onchange=()=>{p.direction=select.value;};inspector.append(label);
    }
    if(p.kind==="button"){
      const b=document.createElement("button");b.textContent=p.pressed?"Basılı · bırak":"Butona bas";inspector.append(b);
      b.onclick=()=>{p.pressed=!p.pressed;draw();inspect();};
    }
    if(p.kind==="wheel"){
      const label=document.createElement("label"),select=document.createElement("select");
      label.append("Bağlı motor ",select);
      const none=document.createElement("option");none.value="";none.textContent="Bağlı değil";select.append(none);
      for(const m of parts.filter(v=>v.kind==="motor")){
        const o=document.createElement("option");o.value=m.id;o.textContent="DC motor #"+m.id;select.append(o);
      }
      select.value=p.motorId?String(p.motorId):"";
      select.onchange=()=>{
        const m=get(select.value);p.motorId=m?.kind==="motor"?m.id:null;
        if(m&&m.kind==="motor"){p.x=clamp(m.x+(m.x>workspaceWidth-80?-55:55),26,workspaceWidth-26);p.y=clamp(m.y-3,26,workspaceHeight-41);}
        draw();inspect();
      };
      inspector.append(label);
    }
    const info=document.createElement("small");
    info.textContent=["ultrasonic","bumper","lineSensor","lineArray","lineArray8","ir","irDigital","irSharp","visionXY","visionLine","visionColor","drv","l9110"].includes(p.kind)
      ?"Uçlar · "+terminals(p).map(([n])=>n.toUpperCase()).join(" / ")
      :tool==="wire"?"Bağlantı uçlarını seç.":"Bağlantı için Kablo aracını kullan.";
    inspector.append(info);
  }
  function updateLights(vals){
    const map=connections();
    function signal(p,n){const pin=map.pin(pinKey(p,n));return pin&&pin[0]==="D"?(vals[Number(pin.slice(1))]||0):0;}
    function high(p,n){const pin=map.pin(pinKey(p,n));return pin==="5V"?255:signal(p,n);}
    const batteries=parts.filter(p=>p.kind==="battery");
    const drivers=parts.filter(p=>["driver","tb","drv","l9110"].includes(p.kind));
    function powered(p){
      const vm=pinKey(p,"VM"),gnd=pinKey(p,"GND");
      const positive=map.pin(vm)==="5V"||batteries.some(b=>map.same(vm,pinKey(b,"plus")));
      const negative=map.pin(gnd)==="GND"||batteries.some(b=>map.same(gnd,pinKey(b,"minus")));
      return positive&&negative;
    }
    function drive(p,ch){
      if(!powered(p))return 0;
      if(p.kind==="tb"&&(!high(p,"STBY")||!high(p,"VCC")))return 0;
      if(p.kind==="drv"||p.kind==="l9110")return (high(p,ch===1?"IN1":"IN3")-high(p,ch===1?"IN2":"IN4"))/255;
      const enable=high(p,ch===1?"ENA":"ENB")/255;
      const a=!!high(p,ch===1?"IN1":"IN3"),b=!!high(p,ch===1?"IN2":"IN4");
      return (Number(a)-Number(b))*enable;
    }
    function motorSpeed(p){
      if(!p||p.kind!=="motor")return 0;
      let speed=0;
      for(const d of drivers)for(const ch of [1,2]){
        const a=pinKey(p,"a"),b=pinKey(p,"b"),o1=pinKey(d,"OUT"+(ch*2-1)),o2=pinKey(d,"OUT"+(ch*2));
        if(map.same(a,o1)&&map.same(b,o2))speed=drive(d,ch);
        else if(map.same(a,o2)&&map.same(b,o1))speed=-drive(d,ch);
      }
      return speed;
    }
    for(const p of parts){
      if(p.kind==="led"){const v=signal(p,"a"),el=svg.querySelector(`[data-light="${p.id}"]`);if(el){el.setAttribute("fill",v?`rgb(${110+Math.round(145*v/255)},55,40)`:"#762e2b");el.style.filter=v?`drop-shadow(0 0 ${2+v/22}px #ff6146)`:"none";}}
      if(p.kind==="rgb"){const el=svg.querySelector(`[data-rgb="${p.id}"]`);if(el){const v=["r","g","b"].map(n=>signal(p,n));el.setAttribute("fill",v.some(Boolean)?`rgb(${v.join(",")})`:"#475965");}}
      if(p.kind==="buzzer"){const el=svg.querySelector(`[data-buzzer="${p.id}"]`);if(el)el.setAttribute("stroke",signal(p,"a")?"#56d5d0":"none");}
      if(p.kind==="servo"){const el=svg.querySelector(`[data-servo="${p.id}"]`);if(el)el.setAttribute("transform",`rotate(${signal(p,"sig")/255*180-90} 0 -5)`);}
      if(p.kind==="motor"){
        const speed=motorSpeed(p);
        const el=svg.querySelector(`[data-rotor="${p.id}"]`);
        if(el){el.style.transformOrigin="0px -3px";el.style.animation=speed?`motorSpin ${0.9/Math.abs(speed)}s linear infinite ${speed<0?"reverse":"normal"}`:"none";}
      }
      if(p.kind==="wheel"){
        const speed=motorSpeed(get(p.motorId)),el=svg.querySelector(`[data-wheel="${p.id}"]`);
        if(el){el.style.transformOrigin="0px 0px";el.style.animation=speed?`motorSpin ${0.9/Math.abs(speed)}s linear infinite ${speed<0?"reverse":"normal"}`:"none";}
      }
      if(p.kind==="vision"){
        const el=svg.querySelector(`[data-vision="${p.id}"]`);
        if(el)el.setAttribute("fill",p.pressed?"#40bfa6":"#315c83");
      }
      if(p.kind==="visionXY"||p.kind==="visionLine"){
        const el=svg.querySelector(`[data-camera="${p.id}"]`);if(el)el.setAttribute("fill",cameraTarget(p).found?"#40bfa6":"#367396");
      }
    }
    window.vehicleDrive=vehicle?{left:motorSpeed(get(vehicle.left)),right:motorSpeed(get(vehicle.right)),profile:vehicle.profile||"square"}:null;
  }
  // Wire continuity, breadboard strips and resistors share a logical signal.
  function connections(){
    if(netCache)return netCache;
    const parent=new Map();
    function root(k){if(!parent.has(k))parent.set(k,k);let r=k;while(parent.get(r)!==r)r=parent.get(r);while(parent.get(k)!==k){const n=parent.get(k);parent.set(k,r);k=n;}return r;}
    function join(a,b){parent.set(root(a),root(b));}
    for(const w of wires)join(w.a,w.b);
    for(const p of parts){
      if(p.kind==="resistor")join(pinKey(p,"a"),pinKey(p,"b"));
      if(p.kind==="bread"){
        const groups=new Map(),holes=terminals(p);
        for(const [n] of holes){const l=n[0],num=n.slice(1),g="abcde".includes(l)?"u"+num:"fghij".includes(l)?"l"+num:l;if(groups.has(g))join(pinKey(p,n),groups.get(g));else groups.set(g,pinKey(p,n));}
      }
    }
    // A component lead seated in a breadboard hole shares that hole's strip.
    for(const b of parts.filter(p=>p.kind==="bread")){
      const holes=terminals(b);
      for(const p of parts.filter(p=>p.kind!=="bread"&&p.kind!=="uno"))for(const [n,x,y] of terminals(p)){
      const h=holes.find(([,hx,hy])=>Math.hypot(p.x+x-b.x-hx,p.y+y-b.y-hy)<3.5);
        if(h)join(pinKey(p,n),pinKey(b,h[0]));
      }
    }
    const pins=new Map();
    for(const u of parts.filter(p=>p.kind==="uno"||p.kind==="nano"))for(const [n] of terminals(u)){const r=root(pinKey(u,n));if(!pins.has(r))pins.set(r,n);else if(pins.get(r)!==n)pins.set(r,"CONFLICT");}
    return netCache={pin:k=>pins.get(root(k)),same:(a,b)=>root(a)===root(b)};
  }
  window.renderDesign=updateLights;
  function sensorDistance(p){
    return p.auto===false?clamp(p.distance??50,2,200):(window.trackDistance?.(p.direction||"front")??200);
  }
  function cameraTarget(p){
    if(p.kind==="visionLine"&&p.auto)return window.trackLineTarget?.()??{found:false,x:512};
    return {found:p.pressed,x:p.value??512,y:p.targetY??512};
  }
  window.designAnalog=pnum=>{
    const net=connections();
    for(const p of parts){
      const analogPin=n=>net.pin(pinKey(p,n))==="A"+(pnum-14);
      if(p.kind==="lineArray8")for(let i=0;i<8;i++)if(analogPin("s"+(i+1)))return window.trackArrayReflect8?.(i)??1023;
      if(p.kind==="lineArray")for(let i=0;i<5;i++){
        if(analogPin("s"+(i+1)))return window.trackArrayReflect?.(i)??1023;
      }
      if(p.kind==="visionXY"||p.kind==="visionLine"){
        const target=cameraTarget(p);
        if(analogPin("x"))return target.x??512;
        if(p.kind==="visionXY"&&analogPin("y"))return target.y??512;
      }
      if(p.kind==="visionColor"){
        const colors={red:[1023,0,0],green:[0,1023,0],blue:[0,0,1023],yellow:[1023,850,0],white:[1023,1023,1023],black:[0,0,0]};
        const rgb=colors[p.color]||colors.red;
        for(const [i,n] of ["r","g","b"].entries())if(analogPin(n))return Math.round(rgb[i]*p.value/1023);
      }
      const output=p.kind==="pot"?"out":p.kind==="ldr"?"a":p.kind==="vision"?"x":null;
      if(output&&net.pin(pinKey(p,output))==="A"+(pnum-14))return p.value;
      if(p.kind==="ir"&&analogPin("out"))return Math.round(1023*(1-sensorDistance(p)/200));
      if(p.kind==="irSharp"&&analogPin("out"))return Math.round(8000/clamp(sensorDistance(p),10,80));
    }
  };
  window.designDigital=pnum=>{
    const net=connections();
    for(const p of parts)if(p.kind==="button"&&[net.pin(pinKey(p,"a")),net.pin(pinKey(p,"b"))].includes("D"+pnum))return p.pressed?0:1;
    for(const p of parts)if(p.kind==="vision"&&net.pin(pinKey(p,"det"))==="D"+pnum)return p.pressed?1:0;
    for(const p of parts)if((p.kind==="visionXY"||p.kind==="visionLine")&&net.pin(pinKey(p,"det"))==="D"+pnum)return cameraTarget(p).found?1:0;
    for(const p of parts)if(p.kind==="irDigital"&&net.pin(pinKey(p,"out"))==="D"+pnum)return sensorDistance(p)<(p.threshold??35)?0:1;
    for(const p of parts)if(p.kind==="bumper"&&[net.pin(pinKey(p,"a")),net.pin(pinKey(p,"b"))].includes("D"+pnum))return window.trackContact?0:1;
    for(const p of parts)if(p.kind==="lineSensor")for(const [i,n] of ["l","c","r"].entries()){
      if(net.pin(pinKey(p,n))==="D"+pnum)return window.trackReflect?.(i)??1;
    }
  };
  window.designPulseIn=(pnum,timeout)=>{
    const net=connections();
    const sensor=parts.find(p=>p.kind==="ultrasonic"&&net.pin(pinKey(p,"echo"))==="D"+pnum);
    if(sensor){
      const pulse=Math.round((window.trackDistance?.(sensor.direction||"front")??200)*58);
      return pulse<=timeout?pulse:0;
    }
  };
  function coords(e){const pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;return pt.matrixTransform(svg.getScreenCTM().inverse());}
  function clamp(v,min,max){return Math.max(min,Math.min(max,v));}
  function rectangle(a,b){return {x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),w:Math.abs(a.x-b.x),h:Math.abs(a.y-b.y)};}
  function setSelection(ids){
    selection=new Set(ids);selected=selection.size===1?[...selection][0]:null;selectedWire=null;
  }
  function applyView(){
    svg.setAttribute("viewBox",`${view.x} ${view.y} ${view.w} ${view.h}`);
    $("zoomLevel").textContent=Math.round(100000/view.w)+"%";
  }
  function zoom(factor,anchor={x:view.x+view.w/2,y:view.y+view.h/2}){
    const old=view.w, w=clamp(old/factor,125,maxViewWidth), h=view.h*w/old;
    view={x:anchor.x-(anchor.x-view.x)*w/old,y:anchor.y-(anchor.y-view.y)*w/old,w,h};applyView();
  }
  $("zoomIn").onclick=()=>zoom(1.25);
  $("zoomOut").onclick=()=>zoom(0.8);
  function fitView(){
    const ratio=view.h/view.w,h=Math.max(500,1000*ratio),w=h/ratio;
    view={x:(1000-w)/2,y:(500-h)/2,w,h};applyView();
  }
  $("zoomFit").onclick=fitView;
  $("zoomAll").onclick=()=>{
    const ratio=view.h/view.w,h=Math.max(workspaceHeight,workspaceWidth*ratio),w=h/ratio;
    view={x:(workspaceWidth-w)/2,y:(workspaceHeight-h)/2,w,h};applyView();
  };
  $("panTool").onclick=()=>{tool=tool==="pan"?"select":"pan";pending=null;draw();inspect();};
  function resizeView(){
    const b=svg.getBoundingClientRect?.();if(!b||!b.width||!b.height)return;
    const h=view.w*b.height/b.width;if(Math.abs(h-view.h)<0.5)return;
    view.y+=(view.h-h)/2;view.h=h;applyView();
  }
  if(typeof ResizeObserver!=="undefined")new ResizeObserver(resizeView).observe(svg);
  function touchPair(){
    const [a,b]=[...touches.values()];
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
  }
  function beginPinch(){
    touchGesture=true;pinch=touchPair();
    if(drag)for(const item of drag.items){const p=get(item.id);if(p){p.x=item.x;p.y=item.y;}}
    drag=null;marquee=null;pan=null;draw();inspect();
  }
  function updatePinch(){
    const next=touchPair();if(!pinch){pinch=next;return;}
    const before=coords({clientX:pinch.x,clientY:pinch.y}),after=coords({clientX:next.x,clientY:next.y});
    const w=clamp(view.w*pinch.d/next.d,125,maxViewWidth),scale=w/view.w;
    view={x:before.x-(after.x-view.x)*scale,y:before.y-(after.y-view.y)*scale,w,h:view.h*scale};
    pinch=next;applyView();
  }
  svg.addEventListener("wheel",e=>{
    e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-120,120)*0.0025),coords(e));
  },{passive:false});
  function place(kind,x,y){
    const [,w,h]=kinds[kind];const p=add(kind,clamp(x,w/2,workspaceWidth-w/2),clamp(y,h/2,workspaceHeight-13-h/2));setSelection([p.id]);tool="select";pending=null;draw();inspect();
  }
  const paletteButtons=[];
  for(const [kind,[name]] of Object.entries(kinds)){
    const b=document.createElement("button");b.className="paletteItem";b.type="button";
    b.innerHTML=`<svg viewBox="-90 -115 180 230" aria-hidden="true"><g></g></svg><span>${name}</span>`;
    const sample={id:0,kind,value:512,pressed:false};
    const box=kinds[kind], scale=Math.min(150/box[1],190/box[2]);
    b.querySelector("g").innerHTML=`<g transform="scale(${scale})">${art(sample)}</g>`;
    palette.append(b);
    paletteButtons.push({b,name,kind});
    const placeCenter=()=>place(kind,clamp(view.x+view.w/2,0,workspaceWidth),clamp(view.y+view.h/2,0,workspaceHeight));
    b.addEventListener("click",e=>{if(e.detail===0)placeCenter();});
    b.addEventListener("pointerdown",e=>{
      if(e.button!==0)return;
      const start={x:e.clientX,y:e.clientY};b.setPointerCapture(e.pointerId);
      const move=ev=>{if(Math.hypot(ev.clientX-start.x,ev.clientY-start.y)>5){const q=coords(ev);ghost={kind,x:q.x,y:q.y};draw();}};
      const end=ev=>{
        b.removeEventListener("pointermove",move);b.removeEventListener("pointerup",end);b.removeEventListener("pointercancel",cancel);
        const q=coords(ev),bounds=svg.getBoundingClientRect(),inside=ev.clientX>=bounds.left&&ev.clientX<=bounds.right&&ev.clientY>=bounds.top&&ev.clientY<=bounds.bottom&&q.x>=0&&q.x<=workspaceWidth&&q.y>=0&&q.y<=workspaceHeight;
        if(inside)place(kind,q.x,q.y);else if(Math.hypot(ev.clientX-start.x,ev.clientY-start.y)<5)placeCenter();
        ghost=null;draw();
      };
      const cancel=()=>{ghost=null;draw();b.removeEventListener("pointermove",move);b.removeEventListener("pointerup",end);b.removeEventListener("pointercancel",cancel);};
      b.addEventListener("pointermove",move);b.addEventListener("pointerup",end);b.addEventListener("pointercancel",cancel);
    });
  }
  const normalizeSearch=s=>String(s).toLocaleLowerCase("tr").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ı/g,"i");
  $("paletteSearch").oninput=()=>{
    const query=normalizeSearch($("paletteSearch").value.trim());
    for(const {b,name,kind} of paletteButtons)b.hidden=!normalizeSearch(name+" "+kind).includes(query);
  };
  svg.addEventListener("pointerdown",e=>{
    if(e.pointerType==="touch"){
      touches.set(e.pointerId,{x:e.clientX,y:e.clientY});svg.setPointerCapture(e.pointerId);
      if(touches.size>=2){beginPinch();e.preventDefault();return;}
      if(touchGesture)return;
    }
    if(e.button===1||(e.button===0&&tool==="pan")){
      e.preventDefault();const m=svg.getScreenCTM();
      pan={x:e.clientX,y:e.clientY,view:{...view},scale:m.a,id:e.pointerId};
      svg.setPointerCapture(e.pointerId);return;
    }
    if(e.button!==0)return;
    const terminal=e.target.closest("[data-terminal]");
    if(tool==="wire"&&terminal){const k=terminal.dataset.terminal;if(pending){wire(pending,k);pending=null;}else pending=k;draw();inspect();return;}
    if(tool==="wire")return;
    let hit=e.target.closest("[data-part]");const w=e.target.closest("[data-wire]");
    if(hit){
      const p=get(hit.dataset.part);
      if((p?.kind==="bread"||p?.kind==="table")&&!e.shiftKey){
        const q=coords(e),[,w,h]=kinds[p.kind],edge=Math.abs(q.x-p.x)>w/2-15||Math.abs(q.y-p.y)>h/2-15;
        if(!edge)hit=null;
      }
    }
    if(hit){
      const p=get(hit.dataset.part),q=coords(e);
      if(e.shiftKey){
        const ids=new Set(selection);if(ids.has(p.id))ids.delete(p.id);else ids.add(p.id);
        setSelection(ids);
      }else if(!selection.has(p.id))setSelection([p.id]);
      if(selection.has(p.id)){
        const moving=new Set(selection);
        for(const t of parts.filter(v=>v.kind==="table"&&moving.has(v.id))){
          for(const v of parts)if(v.id!==t.id&&v.kind!=="table"){
            const [,w,h]=kinds[v.kind];
            if(Math.abs(v.x-t.x)+w/2<=310&&Math.abs(v.y-t.y)+h/2<=155)moving.add(v.id);
          }
        }
        for(const v of parts)if(v.kind==="wheel"&&moving.has(v.motorId))moving.add(v.id);
        drag={start:q,items:parts.filter(v=>moving.has(v.id)).map(v=>({id:v.id,x:v.x,y:v.y}))};
        svg.setPointerCapture(e.pointerId);
      }
      draw();inspect();
    }else if(w){setSelection([]);selectedWire=Number(w.dataset.wire);draw();inspect();}
    else{
      const q=coords(e);marquee={start:q,end:q,base:e.shiftKey?new Set(selection):new Set(),clientX:e.clientX,clientY:e.clientY,moved:false};
      setSelection(marquee.base);svg.setPointerCapture(e.pointerId);draw();inspect();
    }
  });
  svg.addEventListener("pointermove",e=>{
    if(e.pointerType==="touch"&&touches.has(e.pointerId)){
      touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(touchGesture){if(touches.size>=2)updatePinch();return;}
    }
    if(pan){
      view.x=pan.view.x-(e.clientX-pan.x)/pan.scale;
      view.y=pan.view.y-(e.clientY-pan.y)/pan.scale;applyView();return;
    }
    if(marquee){
      if(Math.hypot(e.clientX-marquee.clientX,e.clientY-marquee.clientY)>4)marquee.moved=true;
      if(!marquee.moved)return;
      marquee.end=coords(e);const r=rectangle(marquee.start,marquee.end),ids=new Set(marquee.base);
      for(const p of parts){
        const [,w,h]=kinds[p.kind];
        if(p.x-w/2>=r.x&&p.x+w/2<=r.x+r.w&&p.y-h/2>=r.y&&p.y+h/2<=r.y+r.h)ids.add(p.id);
      }
      setSelection(ids);draw();inspect();return;
    }
    if(!drag)return;
    const q=coords(e);let dx=q.x-drag.start.x,dy=q.y-drag.start.y;
    let minX=-Infinity,maxX=Infinity,minY=-Infinity,maxY=Infinity;
    for(const item of drag.items){
      const p=get(item.id);if(!p)continue;const [,w,h]=kinds[p.kind];
      minX=Math.max(minX,w/2-item.x);maxX=Math.min(maxX,workspaceWidth-w/2-item.x);
      minY=Math.max(minY,h/2-item.y);maxY=Math.min(maxY,workspaceHeight-15-h/2-item.y);
    }
    dx=clamp(dx,minX,maxX);dy=clamp(dy,minY,maxY);
    if(Math.hypot(dx,dy)>2)for(const item of drag.items){
      const p=get(item.id);if(p?.kind==="wheel"&&!drag.items.some(v=>v.id===p.motorId))p.motorId=null;
    }
    for(const item of drag.items){const p=get(item.id);if(p){p.x=item.x+dx;p.y=item.y+dy;}}
    draw();
  });
  function endDrag(e){
    if(e?.pointerType==="touch"){
      touches.delete(e.pointerId);
      if(touchGesture){pinch=null;if(!touches.size)touchGesture=false;return;}
    }
    if(pan||marquee){pan=null;marquee=null;draw();inspect();return;}
    if(!drag)return;const p=drag.items.length===1?get(drag.items[0].id):null;drag=null;
    if(p&&p.kind!=="bread"&&p.kind!=="uno"){
      for(const b of parts.filter(v=>v.kind==="bread")){
        const first=terminals(p)[0];if(!first)continue;
        const h=terminals(b).map(t=>({t,d:Math.hypot(p.x+first[1]-b.x-t[1],p.y+first[2]-b.y-t[2])})).sort((a,c)=>a.d-c.d)[0];
        if(h&&h.d<10){p.x=b.x+h.t[1]-first[1];p.y=b.y+h.t[2]-first[2];break;}
      }
    }draw();
  }
  svg.addEventListener("pointerup",endDrag);svg.addEventListener("pointercancel",endDrag);
  $("selectTool").onclick=()=>{tool="select";pending=null;draw();inspect();$("designHint").textContent="Boş alanda sürükleyerek seçim yap. İki parmakla yakınlaş veya kaydır. Kaydır aracı tek parmakla görünümü taşır.";};
  $("wireTool").onclick=()=>{tool="wire";pending=null;draw();inspect();$("designHint").textContent="Kablo eklemek için iki bağlantı ucuna dokun. Kabloyu kaldırmak için Seç aracıyla seçip Sil düğmesine bas.";};
  function remove(){
    if(selectedWire!==null){wires.splice(selectedWire,1);selectedWire=null;draw();inspect();return;}
    if(!selection.size)return;
    parts=parts.filter(p=>!selection.has(p.id));
    if(vehicle&&(selection.has(vehicle.left)||selection.has(vehicle.right)))vehicle=null;
    for(const p of parts)if(p.kind==="wheel"&&selection.has(p.motorId))p.motorId=null;
    wires=wires.filter(w=>!selection.has(Number(w.a.split(":")[0]))&&!selection.has(Number(w.b.split(":")[0])));
    setSelection([]);pending=null;draw();inspect();
  }
  $("deletePart").onclick=remove;$("resetDesign").onclick=seed;
  $("motorExample").onclick=seedMotor;
  $("vehicleExample").onclick=()=>seedVehicle("square");
  window.loadVehicleSetup=profile=>seedVehicle(profile);
  window.getRobotContext=()=>({
    profile:vehicle?.profile||"devre",
    components:parts.map(p=>({id:p.id,type:kinds[p.kind][0]})),
    wires:wires.map(w=>({from:w.a,to:w.b}))
  });
  svg.addEventListener("keydown",e=>{if(e.key==="Delete"||e.key==="Backspace"){e.preventDefault();remove();}});
  $("saveDesign").onclick=()=>{
    const data={version:1,parts,wires,vehicle,arena:window.getTrackArena?.(),walls:window.getTrackWalls?.()||[],terrain:window.getTerrain?.(),terrainTypes:window.getTerrainTypes?.(),opponent:window.getOpponent?.(),sketch:$("code").value};
    const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
    const a=document.createElement("a");a.href=url;a.download="arduino-devre.json";a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  $("loadDesign").onclick=()=>$("designFile").click();
  $("designFile").onchange=async()=>{
    const file=$("designFile").files[0];if(!file)return;
    try{
      if(file.size>1000000)throw Error();
      const data=JSON.parse(await file.text());
      if(data.version!==1||!Array.isArray(data.parts)||!Array.isArray(data.wires)||data.parts.length>100||data.wires.length>500)throw Error();
      const ids=new Set();
      const loaded=data.parts.map(p=>{
        if(!p||!Object.hasOwn(kinds,p.kind)||!Number.isSafeInteger(p.id)||p.id<1||p.id>1000000||ids.has(p.id)||!Number.isFinite(p.x)||!Number.isFinite(p.y))throw Error();
        ids.add(p.id);const [,w,h]=kinds[p.kind];
        return {id:p.id,kind:p.kind,x:clamp(p.x,w/2,workspaceWidth-w/2),y:clamp(p.y,h/2,workspaceHeight-15-h/2),value:clamp(Number.isFinite(p.value)?p.value:512,0,1023),pressed:p.pressed===true,direction:["front","left","right"].includes(p.direction)?p.direction:"front",motorId:Number.isSafeInteger(p.motorId)?p.motorId:null,
          auto:typeof p.auto==="boolean"?p.auto:undefined,distance:clamp(Number.isFinite(p.distance)?p.distance:50,2,200),threshold:clamp(Number.isFinite(p.threshold)?p.threshold:35,2,100),targetY:clamp(Number.isFinite(p.targetY)?p.targetY:512,0,1023),color:["red","green","blue","yellow","white","black"].includes(p.color)?p.color:"red"};
      });
      if(data.wires.some(w=>!w||typeof w.a!=="string"||typeof w.b!=="string"))throw Error();
      parts=loaded;wires=[];for(const w of data.wires)wire(w.a,w.b);
      vehicle=data.vehicle&&get(data.vehicle.left)?.kind==="motor"&&get(data.vehicle.right)?.kind==="motor"?{left:data.vehicle.left,right:data.vehicle.right,profile:["square","distance","bumper","line","line5","line8","sumo","maze","drv","l9110"].includes(data.vehicle.profile)?data.vehicle.profile:"square"}:null;
      window.setTrackWalls?.(data.walls||[]);
      window.setTrackArena?.(data.arena??(vehicle?.profile==="maze"?"maze":"free"));
      window.setTerrain?.(data.terrain||[],data.opponent,data.terrainTypes);
      next=Math.max(0,...ids)+1;setSelection([]);pending=null;tool="select";
      if(typeof reset==="function")reset();
      if(typeof data.sketch==="string"){$("code").value=data.sketch;lines();}
      draw();inspect();window.resetVehicle?.();$("designHint").textContent="Devre dosyası açıldı.";
    }catch(e){$("designHint").textContent="Devre dosyası açılamadı. Geçerli bir VoltStudio JSON dosyası seçin.";}
    finally{$("designFile").value="";}
  };
  seed();
})();



