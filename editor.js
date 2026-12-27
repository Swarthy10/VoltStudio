"use strict";
// Escape every token before inserting it into the visual layer.
function highlightArduino(source){
  const escape=s=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
  const types=new Set("void int long short float double bool boolean byte char unsigned signed const static volatile uint8_t uint16_t uint32_t int8_t int16_t String auto".split(" "));
  const keywords=new Set("if else for while do switch case default break continue return struct class public private enum new delete sizeof true false".split(" "));
  const constants=new Set("HIGH LOW INPUT OUTPUT INPUT_PULLUP LED_BUILTIN PI true false".split(" "));
  const builtins=new Set("setup loop pinMode digitalWrite digitalRead analogWrite analogRead delay delayMicroseconds millis micros pulseIn tone noTone constrain map min max abs random attachInterrupt noInterrupts interrupts".split(" "));
  const tokens=/\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|"(?:\\.|[^"\\\n])*(?:"|$)|'(?:\\.|[^'\\\n])*(?:'|$)|#[^\n]*|\b(?:0[xX][\da-fA-F]+|\d+(?:\.\d+)?)(?:[uUlLfF]+)?\b|[A-Za-z_]\w*|[\s\S]/g;
  let result="",m;
  while((m=tokens.exec(source))){
    const token=m[0];let kind="";
    if(token.startsWith("//")||token.startsWith("/*"))kind="comment";
    else if(token[0]==='"'||token[0]==="'")kind="string";
    else if(token[0]==="#")kind="directive";
    else if(/^\d/.test(token))kind="number";
    else if(constants.has(token)||/^A[0-7]$/.test(token))kind="constant";
    else if(types.has(token))kind="type";
    else if(keywords.has(token))kind="keyword";
    else if(builtins.has(token)||(/^[A-Za-z_]\w*$/.test(token)&&/^\s*\(/.test(source.slice(tokens.lastIndex))))kind="function";
    const safe=escape(token);result+=kind?`<span class="syntax-${kind}">${safe}</span>`:safe;
  }
  return result;
}
function indentationGuides(source){
  return source.split("\n").map(line=>{
    let columns=0;
    for(const c of line){
      if(c===" ")columns++;
      else if(c==="\t")columns+=2-columns%2;
      else break;
    }
    const width=Math.ceil(columns/2)*2;
    return '<div class="indent-guide-row">'+(columns?'<span style="width:'+width+'ch"></span>':"")+'</div>';
  }).join("");
}
if(typeof module!=="undefined"&&module.exports)module.exports={highlightArduino,indentationGuides};

if(typeof document!=="undefined")(() => {
  const editor=document.getElementById("codeEditor"),code=document.getElementById("code"),layer=document.getElementById("codeHighlight"),button=document.getElementById("editorExpand");
  if(!editor||!code||!layer||!button)return;
  const guides=document.getElementById("indentGuideLines");
  let lastSource=null;
  function sync(){
    layer.scrollTop=code.scrollTop;layer.scrollLeft=code.scrollLeft;
    if(guides)guides.style.transform="translate("+(-code.scrollLeft||0)+"px,"+(-code.scrollTop||0)+"px)";
  }
  function highlight(){
    if(lastSource!==code.value){
      lastSource=code.value;layer.innerHTML=highlightArduino(code.value)+"\n";
      if(guides)guides.innerHTML=indentationGuides(code.value);
    }
    sync();
  }
  window.highlightSketch=highlight;
  code.addEventListener("input",highlight);code.addEventListener("scroll",sync);
  editor.classList.add("syntax-ready");highlight();
  let expanded=false,nativeActive=false;
  function closeEditor(exitNative=true){
    expanded=false;editor.classList.remove("editor-fullscreen");document.body.classList.remove("editor-open");
    button.textContent="⛶ Tam ekran";button.setAttribute("aria-pressed","false");button.setAttribute("aria-label","Editörü tam ekrana al");
    if(exitNative&&document.fullscreenElement===editor)document.exitFullscreen().catch(()=>{});
    button.focus({preventScroll:true});requestAnimationFrame(sync);
  }
  button.addEventListener("click",()=>{
    if(expanded){closeEditor();return;}
    expanded=true;editor.classList.add("editor-fullscreen");document.body.classList.add("editor-open");
    button.textContent="⛶ Tam ekrandan çık";button.setAttribute("aria-pressed","true");button.setAttribute("aria-label","Tam ekrandan çık");
    if(editor.requestFullscreen)editor.requestFullscreen().catch(()=>{});
    if(window.matchMedia("(pointer: fine)").matches)code.focus({preventScroll:true});
    requestAnimationFrame(sync);
  });
  document.addEventListener("fullscreenchange",()=>{
    if(document.fullscreenElement===editor){nativeActive=true;if(!expanded)document.exitFullscreen().catch(()=>{});}
    else if(nativeActive){nativeActive=false;if(expanded)closeEditor(false);}
  });
  document.addEventListener("keydown",e=>{if(expanded&&e.key==="Escape"){e.preventDefault();closeEditor();}});
})();
