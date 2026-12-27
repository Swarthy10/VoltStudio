"use strict";
(() => {
  let pose={x:230,y:75,angle:0},last=null,trail=[],walls=[],history=[],mode="drive",draft=null;
  let terrain=new Map(),opponent=null,opponentStart=null,painting=false,contact=false,mazeArena=false;
  let customTypes=[];
  const cell=8,cols=80,rows=43,groundTypes=["floor","line","ring","border","outside"];
  const groundColors={line:"#202a30",ring:"#38434b",border:"#f6f6ef",outside:"#8e9ca4"};
  const custom=id=>customTypes.find(t=>t.id===id);
  const validType=id=>groundTypes.includes(id)||!!custom(id);
  function refreshTypes(){
    const select=$("terrainType"),previous=select.value;
    select.replaceChildren();
    for(const [id,name] of [["floor","Açık zemin"],["line","Siyah çizgi"],["ring","Sumo iç alanı"],["border","Beyaz sınır"],["outside","Dış alan"],...customTypes.map(t=>[t.id,t.name])]){
      const o=document.createElement("option");o.value=id;o.textContent=name;select.append(o);
    }
    select.value=validType(previous)?previous:"floor";
  }
  window.getTerrainTypes=()=>customTypes.map(t=>({...t}));
  function loadTypes(data){
    customTypes=[];const ids=new Set();
    if(Array.isArray(data))for(const t of data.slice(0,50)){
      if(!t||typeof t.id!=="string"||!/^custom[0-9]+$/.test(t.id)||ids.has(t.id)||typeof t.name!=="string"||!/^#[0-9a-f]{6}$/i.test(t.color)||!groundTypes.includes(t.kind))continue;
      ids.add(t.id);customTypes.push({id:t.id,name:t.name.slice(0,24),color:t.color,kind:t.kind});
    }
    refreshTypes();
  }
  const icon=$("vehicleIcon"),path=$("vehicleTrail"),state=$("vehicleStatus"),info=$("vehicleInfo");
  const surface=$("vehicleSvg"),wallLayer=$("trackWalls"),preview=$("trackPreview");
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function distance(p,w){
    const dx=w.x2-w.x1,dy=w.y2-w.y1;
    const t=clamp(((p.x-w.x1)*dx+(p.y-w.y1)*dy)/(dx*dx+dy*dy||1),0,1);
    return Math.hypot(p.x-w.x1-t*dx,p.y-w.y1-t*dy);
  }
  function segment(w,temporary=false){
    return `<line x1="${w.x1}" y1="${w.y1}" x2="${w.x2}" y2="${w.y2}" stroke="${temporary?"#f4c66c":"#8c9da8"}" stroke-width="9" stroke-linecap="round"/><line x1="${w.x1}" y1="${w.y1}" x2="${w.x2}" y2="${w.y2}" stroke="${temporary?"#fff0a3":"#566a77"}" stroke-width="3" stroke-linecap="round"/>`;
  }
  function paintWalls(){
    wallLayer.innerHTML=walls.map(w=>segment(w)).join("");
    preview.innerHTML=draft?segment(draft,true):"";
    $("trackUndo").disabled=!history.length;$("trackClear").disabled=!walls.length;
    paintTerrain();paintOpponent();
  }
  function paintTerrain(){
    const paths={};
    for(const [i,type] of terrain){
      const x=(i%cols)*cell,y=Math.floor(i/cols)*cell;
      paths[type]=(paths[type]||"")+`M${x} ${y}h8v8h-8Z`;
    }
    $("terrainLayer").innerHTML=Object.entries(paths).map(([t,d])=>`<path d="${d}" fill="${custom(t)?.color||groundColors[t]}"/>`).join("");
  }
  function paintOpponent(){
    const el=$("opponentIcon");el.style.display=opponent?"":"none";
    if(opponent)el.setAttribute("transform",`translate(${opponent.x} ${opponent.y})`);
  }
  function remember(){
    history.push({walls:walls.map(w=>({...w})),terrain:new Map(terrain),opponent:opponentStart?{...opponentStart}:null,mazeArena});
    if(history.length>60)history.shift();
  }
  function terrainAt(x,y){
    if(x<12||x>=628||y<12||y>=328)return "outside";
    const id=terrain.get(Math.floor(y/cell)*cols+Math.floor(x/cell))||"floor";
    return custom(id)?.kind||id;
  }
  function stamp(x,y){
    const type=$("terrainType").value,r=Number($("brushSize").value)/2;
    if(!validType(type))return;
    for(let cy=Math.max(2,Math.floor((y-r)/cell));cy<=Math.min(rows-3,Math.floor((y+r)/cell));cy++)
      for(let cx=Math.max(2,Math.floor((x-r)/cell));cx<=Math.min(cols-3,Math.floor((x+r)/cell));cx++){
        if(Math.hypot(cx*cell+cell/2-x,cy*cell+cell/2-y)<=r+2){
          const i=cy*cols+cx;if(type==="floor")terrain.delete(i);else terrain.set(i,type);
        }
      }
  }
  window.getTerrain=()=>Array.from(terrain.entries());
  window.getOpponent=()=>opponentStart?{...opponentStart}:null;
  window.setTerrain=(data,other,types)=>{
    loadTypes(types);
    terrain=new Map();
    if(Array.isArray(data))for(const entry of data.slice(0,cols*rows)){
      if(Array.isArray(entry)&&Number.isInteger(entry[0])&&entry[0]>=0&&entry[0]<cols*rows&&validType(entry[1])&&entry[1]!=="floor")terrain.set(entry[0],entry[1]);
    }
    opponentStart=other&&Number.isFinite(other.x)&&Number.isFinite(other.y)?{x:clamp(other.x,35,605),y:clamp(other.y,35,305)}:null;
    opponent=opponentStart?{...opponentStart}:null;history=[];paintWalls();
  };
  function makeMaze(randomized=false){
    const line=(x1,y1,x2,y2)=>({x1,y1,x2,y2});
    walls=[line(50,35,590,35),line(590,35,590,305),line(590,305,50,305),line(50,305,50,35),
      line(140,35,140,215),line(230,125,230,305),line(320,35,320,215),line(410,125,410,305),line(500,35,500,215)];
    if(randomized){
      const width=6,height=3,visited=new Set([0]),stack=[0],passages=new Set();
      const edge=(a,b)=>Math.min(a,b)+":"+Math.max(a,b);
      while(stack.length){
        const a=stack[stack.length-1],x=a%width,y=Math.floor(a/width);
        const choices=[[x-1,y],[x+1,y],[x,y-1],[x,y+1]].filter(([cx,cy])=>cx>=0&&cx<width&&cy>=0&&cy<height&&!visited.has(cy*width+cx));
        if(!choices.length){stack.pop();continue;}
        const [cx,cy]=choices[Math.floor(Math.random()*choices.length)],b=cy*width+cx;
        passages.add(edge(a,b));visited.add(b);stack.push(b);
      }
      walls=walls.slice(0,4);
      for(let y=0;y<height;y++)for(let x=0;x<width;x++){
        const a=y*width+x,l=50+x*90,t=35+y*90;
        if(x<width-1&&!passages.has(edge(a,a+1)))walls.push(line(l+90,t,l+90,t+90));
        if(y<height-1&&!passages.has(edge(a,a+width)))walls.push(line(l,t+90,l+90,t+90));
      }
    }
    terrain=new Map();opponentStart=null;opponent=null;mazeArena=true;
    for(let cy=29;cy<37;cy++)for(let cx=65;cx<73;cx++)terrain.set(cy*cols+cx,"line");
  }
  window.getTrackArena=()=>mazeArena?"maze":"free";
  window.setTrackArena=value=>{mazeArena=value==="maze";};
  window.applyTrackPreset=profile=>{
    walls=[];terrain=new Map();opponentStart=null;opponent=null;history=[];contact=false;
    mazeArena=false;
    if(profile==="distance"||profile==="bumper")walls=[{x1:410,y1:25,x2:410,y2:315}];
    if(profile==="maze")makeMaze();
    if(profile==="line"||profile==="line5"||profile==="line8"||profile==="sumo"){
      for(let cy=2;cy<rows-2;cy++)for(let cx=2;cx<cols-2;cx++){
        const x=cx*cell+4,y=cy*cell+4,i=cy*cols+cx;
        if(profile==="line"||profile==="line5"||profile==="line8"){
          const qx=Math.abs(x-320)-155,qy=Math.abs(y-170)-50;
          const sdf=Math.hypot(Math.max(qx,0),Math.max(qy,0))+Math.min(Math.max(qx,qy),0)-45;
          if(Math.abs(sdf)<8)terrain.set(i,"line");
        }else{
          const d=Math.hypot(x-320,y-170);
          terrain.set(i,d<120?"ring":d<130?"border":"outside");
        }
      }
      if(profile==="sumo"){opponentStart={x:420,y:170};opponent={...opponentStart};}
    }
    setMode("drive");paintWalls();
  };
  function localPoint(forward,side=0){
    return {x:pose.x+Math.cos(pose.angle)*forward-Math.sin(pose.angle)*side,
      y:pose.y+Math.sin(pose.angle)*forward+Math.cos(pose.angle)*side};
  }
  window.trackReflect=i=>{
    const p=localPoint(24,[-12,0,12][i]||0),type=terrainAt(p.x,p.y);
    return type==="line"||type==="ring"?0:1;
  };
  function arrayReflect(side){
    let sum=0;
    for(const offset of [-3,-1,1,3]){
      const p=localPoint(24,side+offset),type=terrainAt(p.x,p.y);
      sum+=type==="line"||type==="ring"?0:1023;
    }
    return Math.round(sum/4);
  }
  window.trackArrayReflect=i=>arrayReflect([-16,-8,0,8,16][i]??0);
  window.trackArrayReflect8=i=>arrayReflect([-21,-15,-9,-3,3,9,15,21][i]??0);
  window.trackLineTarget=()=>{
    let weight=0,position=0;
    for(let side=-32;side<=32;side+=4){const p=localPoint(28,side),t=terrainAt(p.x,p.y);
      if(t==="line"||t==="ring"){weight++;position+=side;}}
    return {found:weight>0,x:weight?Math.round((position/weight+32)*1023/64):512};
  };
  window.trackDistance=(direction="front")=>{
    for(let d=0;d<=200;d+=2){
      const angles=[0];
      for(const a of angles){
        const p=direction==="left"?localPoint(0,-22-d):direction==="right"?localPoint(0,22+d):localPoint(22+d*Math.cos(a),d*Math.sin(a));
        if(p.x<12||p.x>628||p.y<12||p.y>328||walls.some(w=>distance(p,w)<5)||(opponent&&Math.hypot(p.x-opponent.x,p.y-opponent.y)<20))return Math.max(2,d);
      }
    }
    return 200;
  };
  window.trackContact=false;
  function setMode(next){
    mode=next;draft=null;painting=false;last=null;paintWalls();
    for(const [id,m] of [["trackDrive","drive"],["trackWall","wall"],["trackErase","erase"],["terrainPaint","paint"],["moveOpponent","opponent"]])$(id).classList.toggle("toolactive",mode===m);
    surface.classList.toggle("track-edit",mode!=="drive");
    $("trackHint").textContent=mode==="wall"?"Fareyle sürükleyerek duvar çiz. Shift ile yatay veya dikey çiz.":mode==="erase"?"Silmek istediğin duvara dokun.":mode==="paint"?"Zemin türünü seçip parkuru boya.":mode==="opponent"?"Rakibi yerleştirmek için parkura dokun.":"Sürüş modu · Araç duvarlara çarpar.";
    status(mode==="drive"?(window.vehicleDrive?"Hazır":"Araç bekleniyor"):"Parkur düzenleme");
  }
  function position(e){
    const p=surface.createSVGPoint();p.x=e.clientX;p.y=e.clientY;
    const q=p.matrixTransform(surface.getScreenCTM().inverse());
    return {x:clamp(Math.round(q.x),17,623),y:clamp(Math.round(q.y),17,323)};
  }
  function safeMove(from,to){
    const steps=Math.max(1,Math.ceil(Math.hypot(to.x-from.x,to.y-from.y)/2));
    for(const w of walls){
      let previous=distance(from,w);
      for(let i=1;i<=steps;i++){
        const p={x:from.x+(to.x-from.x)*i/steps,y:from.y+(to.y-from.y)*i/steps};
        const d=distance(p,w);
        if(d<(window.vehicleDrive?.profile==="maze"?19:25)&&d<=previous+0.001)return false;
        previous=d;
      }
    }
    return true;
  }
  window.getTrackWalls=()=>walls.map(w=>({...w}));
  window.setTrackWalls=data=>{
    const valid=Array.isArray(data)?data.slice(0,300).filter(w=>w&&["x1","y1","x2","y2"].every(k=>Number.isFinite(w[k]))).map(w=>({
      x1:clamp(w.x1,17,623),y1:clamp(w.y1,17,323),x2:clamp(w.x2,17,623),y2:clamp(w.y2,17,323)
    })).filter(w=>Math.hypot(w.x2-w.x1,w.y2-w.y1)>=8):[];
    walls=valid;history=[];paintWalls();
  };
  $("trackDrive").onclick=()=>setMode("drive");
  $("trackWall").onclick=()=>setMode("wall");
  $("trackErase").onclick=()=>setMode("erase");
  $("terrainPaint").onclick=()=>setMode("paint");
  $("newTerrain").onclick=()=>{$("terrainForm").hidden=false;};
  $("cancelTerrain").onclick=()=>{$("terrainForm").hidden=true;};
  $("addTerrain").onclick=()=>{
    const name=$("terrainName").value.trim().slice(0,24),color=$("terrainColor").value,kind=$("terrainBehavior").value;
    if(!name||!/^#[0-9a-f]{6}$/i.test(color)||!groundTypes.includes(kind)||customTypes.length>=50)return;
    let n=1;while(custom("custom"+n))n++;
    const id="custom"+n;customTypes.push({id,name,color,kind});refreshTypes();$("terrainType").value=id;
    $("terrainForm").hidden=true;setMode("paint");
  };
  $("moveOpponent").onclick=()=>setMode("opponent");
  $("lineTerrain").onclick=()=>{remember();terrain.clear();
    for(let cy=2;cy<rows-2;cy++)for(let cx=2;cx<cols-2;cx++){
      const qx=Math.abs(cx*cell+4-320)-155,qy=Math.abs(cy*cell+4-170)-50;
      const d=Math.hypot(Math.max(qx,0),Math.max(qy,0))+Math.min(Math.max(qx,qy),0)-45;
      if(Math.abs(d)<8)terrain.set(cy*cols+cx,"line");
    }paintWalls();setMode("drive");};
  $("sumoTerrain").onclick=()=>{remember();terrain.clear();
    for(let cy=2;cy<rows-2;cy++)for(let cx=2;cx<cols-2;cx++){
      const d=Math.hypot(cx*cell+4-320,cy*cell+4-170);
      terrain.set(cy*cols+cx,d<120?"ring":d<130?"border":"outside");
    }opponentStart={x:420,y:170};opponent={...opponentStart};paintWalls();setMode("drive");};
  function loadMazeArena(randomized){
    remember();makeMaze(randomized);paintWalls();setMode("drive");
    if(typeof reset==="function")reset();else window.resetVehicle();
    $("trackHint").textContent="Labirent hazır · Kodunu Çalıştır ile başlat. Duvarları düzenleyebilirsin.";
  }
  $("mazeTerrain").onclick=()=>loadMazeArena(false);
  $("mazeRandom").onclick=()=>loadMazeArena(true);
  $("trackUndo").onclick=()=>{if(history.length){const prev=history.pop();walls=prev.walls;terrain=prev.terrain;mazeArena=prev.mazeArena;opponentStart=prev.opponent;opponent=opponentStart?{...opponentStart}:null;paintWalls();}};
  $("trackClear").onclick=()=>{if(walls.length){remember();walls=[];paintWalls();}};
  surface.addEventListener("pointerdown",e=>{
    if(mode==="drive"||e.button!==0)return;
    e.preventDefault();const p=position(e);
    if(mode==="paint"){remember();painting=p;stamp(p.x,p.y);paintTerrain();surface.setPointerCapture(e.pointerId);return;}
    if(mode==="opponent"){
      remember();opponentStart={x:clamp(p.x,35,605),y:clamp(p.y,35,305)};opponent={...opponentStart};paintOpponent();return;
    }
    if(mode==="erase"){
      let best=-1,dist=12;
      walls.forEach((w,i)=>{const d=distance(p,w);if(d<dist){dist=d;best=i;}});
      if(best>=0){remember();walls.splice(best,1);paintWalls();}return;
    }
    if(walls.length>=300){$("trackHint").textContent="En fazla 300 duvar eklenebilir.";return;}
    draft={x1:p.x,y1:p.y,x2:p.x,y2:p.y};surface.setPointerCapture(e.pointerId);paintWalls();
  });
  surface.addEventListener("pointermove",e=>{
    if(painting){
      const p=position(e),steps=Math.max(1,Math.ceil(Math.hypot(p.x-painting.x,p.y-painting.y)/4));
      for(let i=1;i<=steps;i++)stamp(painting.x+(p.x-painting.x)*i/steps,painting.y+(p.y-painting.y)*i/steps);
      painting=p;paintTerrain();return;
    }
    if(!draft)return;const p=position(e);
    if(e.shiftKey){if(Math.abs(p.x-draft.x1)>Math.abs(p.y-draft.y1))p.y=draft.y1;else p.x=draft.x1;}
    draft.x2=p.x;draft.y2=p.y;preview.innerHTML=segment(draft,true);
  });
  surface.addEventListener("pointerup",()=>{
    if(painting){painting=false;return;}
    if(!draft)return;
    if(Math.hypot(draft.x2-draft.x1,draft.y2-draft.y1)>=8){remember();walls.push({...draft});}
    draft=null;paintWalls();
  });
  surface.addEventListener("pointercancel",()=>{draft=null;painting=false;paintWalls();});
  function status(text,active=false){
    state.textContent=text;state.className="status"+(active?" active":"");
  }
  function paint(){
    icon.setAttribute("transform",`translate(${pose.x.toFixed(2)} ${pose.y.toFixed(2)}) rotate(${pose.angle*180/Math.PI})`);
    icon.style.display=window.vehicleDrive?"":"none";
    const profile=window.vehicleDrive?.profile,sensors=$("vehicleSensors");
    let marks="";
    if(profile==="line"||profile==="sumo")for(let i=0;i<3;i++){
      marks+=`<circle cx="18" cy="${[-10,0,10][i]}" r="3.2" fill="${window.trackReflect(i)?"#f4e1a0":"#14232c"}" stroke="#e0e8eb" stroke-width="1"/>`;
    }
    if(profile==="line5")for(let i=0;i<5;i++)marks+=`<circle cx="18" cy="${[-16,-8,0,8,16][i]}" r="2.6" fill="rgb(${Math.round(255*window.trackArrayReflect(i)/1023)},170,120)" stroke="#e0e8eb" stroke-width="1"/>`;
    if(profile==="line8")for(let i=0;i<8;i++)marks+=`<circle cx="18" cy="${[-21,-15,-9,-3,3,9,15,21][i]}" r="2.2" fill="rgb(${Math.round(255*window.trackArrayReflect8(i)/1023)},170,120)" stroke="#e0e8eb" stroke-width="1"/>`;
    if(profile==="line8")for(let i=0;i<8;i++)marks+=`<circle cx="18" cy="${[-21,-15,-9,-3,3,9,15,21][i]}" r="2.2" fill="rgb(${Math.round(255*window.trackArrayReflect8(i)/1023)},170,120)" stroke="#e0e8eb" stroke-width="1"/>`;
    if(profile==="distance"||profile==="sumo"||profile==="maze")marks+='<circle cx="15" cy="-5" r="2.8" fill="#b8cdd6"/><circle cx="15" cy="5" r="2.8" fill="#b8cdd6"/>';
    if(profile==="maze")marks+='<rect x="-7" y="-19" width="14" height="4" rx="2" fill="#b8cdd6"/>';
    if(profile==="bumper")marks+='<rect x="18" y="-13" width="4" height="26" rx="2" fill="#e8ad59"/>';
    sensors.innerHTML=marks;
    path.setAttribute("d",trail.length?trail.map((p,i)=>`${i?"L":"M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" "):"");
  }
  window.resetVehicle=()=>{
    pose=mazeArena?{x:95,y:80,angle:0}:window.vehicleDrive?.profile==="sumo"?{x:250,y:170,angle:0}:{x:230,y:75,angle:0};
    last=null;contact=false;window.trackContact=false;opponent=opponentStart?{...opponentStart}:null;paintOpponent();trail=[{x:pose.x,y:pose.y}];
    status(window.vehicleDrive?"Hazır":"Araç bekleniyor");
    info.textContent=window.vehicleDrive?"Konum başlangıçta.":"Araç örneğini yükleyerek başla.";
    paint();
  };
  window.pauseVehicle=()=>{last=null;status(window.vehicleDrive?"Duraklatıldı":"Araç bekleniyor");};
  window.stepVehicle=ms=>{
    if(mode!=="drive"){last=null;return;}
    const drive=window.vehicleDrive;
    if(!drive){status("Araç bekleniyor");return;}
    if(last===null){last=ms;paint();return;}
    const dt=clamp((ms-last)/1000,0,0.05);last=ms;
    const left=clamp(drive.left,-1,1)*100,right=clamp(drive.right,-1,1)*100;
    const velocity=(left+right)/2,omega=(left-right)/46;
    const mid=pose.angle+omega*dt/2;
    const nx=pose.x+velocity*Math.cos(mid)*dt,ny=pose.y+velocity*Math.sin(mid)*dt;
    let x=clamp(nx,35,605),y=clamp(ny,35,305);
    const edge=x!==nx||y!==ny;let hit=!safeMove(pose,{x,y});
    if(!hit&&opponent&&Math.hypot(x-opponent.x,y-opponent.y)<37&&Math.hypot(x-pose.x,y-pose.y)>0){
      const pushed={x:opponent.x+x-pose.x,y:opponent.y+y-pose.y};
      if(pushed.x>=35&&pushed.x<=605&&pushed.y>=35&&pushed.y<=305&&safeMove(opponent,pushed)){opponent=pushed;paintOpponent();}
      else hit=true;
    }
    const blocked=edge||hit;contact=hit||edge;window.trackContact=contact;
    if(hit){x=pose.x;y=pose.y;}
    pose.x=x;pose.y=y;pose.angle=(pose.angle+omega*dt)%(2*Math.PI);
    const prev=trail[trail.length-1];
    if(!prev||Math.hypot(x-prev.x,y-prev.y)>1.5){trail.push({x,y});if(trail.length>1600)trail.shift();}
    const goalReached=drive.profile==="maze"&&left===0&&right===0&&window.trackReflect(1)===0;
    status(goalReached?"Hedefe ulaştı":hit?"Duvara çarptı":edge?"Parkur sınırı":Math.abs(left)+Math.abs(right)>0?"Hareket ediyor":"Motorlar durdu",!blocked&&(Math.abs(left)+Math.abs(right)>0));
    const sensor=drive.profile==="line8"?` · Sensörler ${Array.from({length:8},(_,i)=>window.trackArrayReflect8(i)).join(" / ")}`:drive.profile==="line5"?` · Sensörler ${[0,1,2,3,4].map(i=>window.trackArrayReflect(i)).join(" / ")}`:drive.profile==="line"?` · Sensör ${[0,1,2].map(i=>window.trackReflect(i)).join("")}`:
      drive.profile==="maze"?` · Ön ${window.trackDistance()} cm · Sol ${window.trackDistance("left")} cm`:
      drive.profile==="sumo"||drive.profile==="distance"?` · Mesafe ${window.trackDistance()} cm`:
      drive.profile==="bumper"?` · Temas ${contact?"var":"yok"}`:"";
    info.textContent=`Sol PWM ${Math.round(drive.left*255)} · Sağ PWM ${Math.round(drive.right*255)}${sensor}`;
    paint();
  };
  $("vehicleRun").onclick=()=>{
    setMode("drive");
    if(!window.vehicleDrive)$("vehicleExample").click();
    if(!running){if(iterator)resumeSimulation();else $("run").click();}
  };
  $("vehicleStop").onclick=()=>{if(running)stop();window.pauseVehicle();};
  $("vehicleResume").onclick=()=>{setMode("drive");resumeSimulation();};
  $("vehicleReset").onclick=()=>window.resetVehicle();
  const setupDescriptions={
    line8:"Sekiz analog sensör Arduino Nano A0–A7 üzerinden okunur. PD kazançlarını koddan ayarlayabilirsin.",
    drv:"DRV8833 çift girişli sürücü. PWM D5/D9 ve D6/D10 üzerinden motorlara uygulanır.",
    l9110:"L9110S çift girişli sürücü. PWM D5/D9 ve D6/D10 üzerinden motorlara uygulanır.",
    square:"İki motor ve motor sürücüsüyle temel sürüş örneği.",
    distance:"Ön mesafe sensörü duvarı algıladığında araç döner.",
    bumper:"Temas sensörü duvara çarpınca aracı döndürür.",
    line:"Üç çizgi sensörüyle PD tabanlı çizgi takibi.",
    line5:"Beş analog çizgi sensörüyle ağırlıklı PD kontrolü. Kodda baseSpeed, kp ve kd değerlerini ayarlayabilirsin.",
    sumo:"Sınır sensörleri, ultrasonik ve IR yakınlık sensörüyle rakibi algılar ve sınırdan geri döner.",
    maze:"Ön ve sol mesafe sensörleriyle sol duvarı takip eder. Çizgi sensörü hedef şeridinde aracı durdurur. Dönüş süreleri koddan ayarlanabilir."
  };
  function describeSetup(){$("setupDetails").textContent=setupDescriptions[$("setupSelect").value]||"";}
  $("setupSelect").onchange=describeSetup;describeSetup();
  $("loadSetup").onclick=()=>{
    window.loadVehicleSetup($("setupSelect").value||"square");setMode("drive");$("run").click();
  };
  setMode("drive");
  window.resetVehicle();
  // Open the lab with the working vehicle demonstration.
  $("vehicleExample").click();$("run").click();
})();

