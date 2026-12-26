"use strict";
(() => {
  const board=$("breadboard"), pin=$("ledPin");
  for(let i=0;i<14;i++){const o=document.createElement("option");o.value=i;o.textContent="D"+i;pin.append(o);}
  pin.value="13";
  const circle=(x,y,r,fill,extra="")=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
  const line=(d,color,width=4)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const label=(x,y,t,fill="#a6b9c3",size=12)=>`<text x="${x}" y="${y}" fill="${fill}" font-family="Segoe UI,Arial,sans-serif" font-size="${size}" text-anchor="middle">${t}</text>`;
  function draw(){
    let s=`<defs><filter id="ledGlow"><feGaussianBlur stdDeviation="6"/></filter><linearGradient id="breadPlastic" x2="0" y2="1"><stop stop-color="#f2eee2"/><stop offset="1" stop-color="#d1cbbb"/></linearGradient></defs>
    <rect x="0" y="0" width="900" height="310" rx="12" fill="#101e28"/>
    <rect x="16" y="43" width="135" height="222" rx="10" fill="#087b83" stroke="#39a7ac" stroke-width="2"/>
    <rect x="27" y="59" width="31" height="28" rx="3" fill="#abb8be"/>
    ${label(85,106,"Arduino Uno","#e5ffff",15)}
    <rect x="178" y="37" width="697" height="238" rx="10" fill="url(#breadPlastic)" stroke="#b6b2a5"/>
    ${label(526,24,"Breadboard · 32 sütun")}
    <path d="M204 61H854 M204 84H854" stroke="#c74e49" stroke-width="2"/>
    <path d="M204 72H854 M204 252H854" stroke="#527eac" stroke-width="2"/>
    <path d="M204 241H854" stroke="#c74e49" stroke-width="2"/>
    <rect x="195" y="157" width="665" height="13" rx="4" fill="#b5af9f"/>
    `;
    for(let i=0;i<32;i++){
      const x=218+i*20;
      for(const y of [61,72,95,107,119,131,143,181,193,205,217,229,241,252])s+=circle(x,y,3.3,"#8d897f")+circle(x,y+0.6,1.9,"#514f48");
      if(i===0||i===4||i===9||i===14||i===19||i===24||i===29||i===31)s+=label(x,153,i+1,"#6c665c",8);
    }
    for(const [y,t] of [[95,"a"],[107,"b"],[119,"c"],[131,"d"],[143,"e"],[181,"f"],[193,"g"],[205,"h"],[217,"i"],[229,"j"]])s+=label(197,y+3,t,"#6c665c",8);
    s+=label(190,64,"+","#b83b35",13)+label(190,76,"−","#426d9a",13);
    const ledPin=Number(pin.value);
    const terminals=[[124,128,"5V","#db655c"],[124,158,"GND","#728b9a"],[124,188,"A0","#e5b85c"],[124,218,"D"+ledPin,"#6dcba4"]];
    for(const [x,y,t,c] of terminals){s+=circle(x,y,6,c)+label(82,y+4,t,"#e2f6f7",12);}
    // Fixed jumpers connect the Arduino terminals to the rails and component columns.
    s+=line("M130 128 H161 V61 H238","#db655c");
    s+=line("M130 158 H168 V72 H258","#728b9a");
    s+=line("M838 72 H861 V252 H838","#728b9a",3);
    s+=line("M130 188 H174 V193 H358 V143","#e5b85c");
    s+=line("M130 218 H165 V285 H518 V193","#6dcba4");
    s+=line("M338 143 V61","#db655c",3)+line("M378 143 V72","#728b9a",3);
    s+=line("M578 193 H588 V155 H598 V143","#6dcba4",3)+line("M618 143 V252","#728b9a",3);
    s+=line("M518 193 H533 M563 193 H578","#aaa79d",4);
    s+=`<rect x="532" y="186" width="32" height="14" rx="5" fill="#d8b88a" stroke="#a68862"/>
    <path d="M538 187V199 M544 187V199 M551 187V199 M558 187V199" stroke-width="3" stroke="#765333"/>
    ${label(548,218,"220 Ω","#625b4f",10)}`;
    s+=line("M598 143 V105 M618 143 V105","#a9a69c",4);
    s+=`<path id="externalLed" d="M588 104 V92 A20 20 0 0 1 628 92 V104 Z" fill="#662b29" stroke="#9a4d43" stroke-width="2"/>
    <rect x="584" y="102" width="48" height="6" rx="3" fill="#793730"/>
    <ellipse cx="599" cy="89" rx="4" ry="8" fill="#ffffff" opacity=".25"/>
    ${label(608,126,"LED","#625b4f",10)}`;
    s+=line("M338 143 V112 M358 143 V112 M378 143 V112","#a4a39a",4);
    s+=`<rect x="322" y="76" width="72" height="44" rx="7" fill="#3f6987" stroke="#315268"/>
    <circle cx="358" cy="91" r="24" fill="#263743" stroke="#8595a0" stroke-width="2"/>
    <g id="potDial" transform="rotate(0 358 91)"><circle cx="358" cy="91" r="18" fill="#425663"/><path d="M358 74 V85" stroke="#e9f4ef" stroke-width="3" stroke-linecap="round"/></g>
    ${label(358,133,"Pot 10 kΩ","#625b4f",10)}
    ${label(526,302,"Sabit bağlantı görünümü","#859ba8",11)}`;
    board.innerHTML=s;
    update();
  }
  function update(){
    const v=Number($("pot").value);
    $("potValue").textContent=v;
    const dial=$("potDial");if(dial)dial.setAttribute("transform",`rotate(${-135+270*v/1023} 358 91)`);
  }
  window.renderParts=levels=>{
    const n=levels[Number(pin.value)]||0, led=$("externalLed");
    if(led){led.setAttribute("fill",n?`rgb(${Math.round(110+145*n/255)},${Math.round(42+48*n/255)},35)`:"#662b29");led.style.filter=n?`drop-shadow(0 0 ${3+9*n/255}px #ff5538)`:"none";}
    $("ledState").textContent=n?(n===255?"LED yanıyor":`LED · PWM ${n}/255`):"LED sönük";
    $("ledState").className="status"+(n?" active":"");
  };
  $("pot").oninput=()=>{$("analog").value=$("pot").value;$("analogValue").textContent=$("pot").value;update();};
  $("analog").addEventListener("input",()=>{$("pot").value=$("analog").value;update();});
  pin.onchange=()=>{draw();window.renderParts(levels);};
  draw();window.renderParts(levels);
})();

