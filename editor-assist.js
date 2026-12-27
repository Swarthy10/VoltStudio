"use strict";
const bracketPairs={"(":")","[":"]","{":"}",'"':'"',"'":"'"};
const arduinoWords=[
  ..."void int long float double bool byte char unsigned const static volatile if else for while return break continue true false".split(" ").map(word=>({word,call:false})),
  ..."HIGH LOW INPUT OUTPUT INPUT_PULLUP LED_BUILTIN A0 A1 A2 A3 A4 A5 A6 A7".split(" ").map(word=>({word,call:false})),
  ...Object.entries({setup:"()",loop:"()",pinMode:"(pin, mode)",digitalWrite:"(pin, value)",digitalRead:"(pin)",analogWrite:"(pin, value)",analogRead:"(pin)",delay:"(ms)",delayMicroseconds:"(us)",millis:"()",micros:"()",pulseIn:"(pin, value, timeout)",constrain:"(x, min, max)",map:"(x, inMin, inMax, outMin, outMax)",tone:"(pin, frequency)",noTone:"(pin)",random:"(max)"}).map(([word,signature])=>({word,call:true,signature}))
];
function codeContext(text,pos){
  let state="code",quote="";
  for(let i=0;i<pos;i++){
    const c=text[i],n=text[i+1];
    if(state==="line"){if(c==="\n")state="code";continue;}
    if(state==="block"){if(c==="*"&&n==="/"){state="code";i++;}continue;}
    if(state==="string"){if(c==="\\"){i++;continue;}if(c===quote||c==="\n")state="code";continue;}
    if(c==="/"&&n==="/"){state="line";i++;}else if(c==="/"&&n==="*"){state="block";i++;}
    else if(c==='"'||c==="'"){state="string";quote=c;}
  }
  return {state,quote};
}
function pairedEdit(text,start,end,key){
  const context=codeContext(text,start),next=text[start];
  const edit=(a,b,insert,from,to=from)=>({start:a,end:b,text:insert,from,to});
  if(key==="Backspace"&&start===end&&start>0&&Object.hasOwn(bracketPairs,text[start-1])&&bracketPairs[text[start-1]]===next)
    return edit(start-1,start+1,"",start-1);
  if(start===end&&")]}\"'".includes(key)&&next===key&&(context.state==="code"||(context.state==="string"&&context.quote===key)))
    return edit(start,end,"",start+1);
  if(!Object.hasOwn(bracketPairs,key)||context.state!=="code")return null;
  const selected=text.slice(start,end);
  return edit(start,end,key+selected+bracketPairs[key],start+1,start+1+selected.length);
}
function completionList(text,pos,manual=false){
  if(codeContext(text,pos).state!=="code")return null;
  const prefix=text.slice(0,pos).match(/[A-Za-z_]\w*$/)?.[0]||"";
  if(!manual&&prefix.length<2)return null;
  const suffix=text.slice(pos).match(/^\w*/)?.[0]||"";
  const known=new Set(arduinoWords.map(w=>w.word));
  const custom=[...new Set(text.match(/\b[A-Za-z_]\w*\b/g)||[])].filter(w=>!known.has(w)&&w.length>1).map(word=>({word,call:false}));
  const items=[...arduinoWords,...custom].filter(w=>w.word.toLowerCase().startsWith(prefix.toLowerCase()))
    .sort((a,b)=>Number(b.word===prefix)-Number(a.word===prefix)).slice(0,8);
  return items.length?{start:pos-prefix.length,end:pos+suffix.length,items}:null;
}
function indentEdit(text,start,end){
  const lineStart=text.slice(0,start).lastIndexOf("\n")+1;
  const before=text.slice(lineStart,start),after=text.slice(end);
  const indent=before.match(/^[ \t]*/)[0];
  const opens=/\{\s*$/.test(before)&&codeContext(text,start).state==="code";
  const inner=indent+(opens?"  ":"");
  const split=opens&&/^\s*\}/.test(after)&&!/^\s*\n/.test(after);
  const insertion="\n"+inner+(split?"\n"+indent:"");
  const caret=start+1+inner.length;
  return {start,end,text:insertion,from:caret,to:caret};
}
if(typeof module!=="undefined"&&module.exports)module.exports={codeContext,pairedEdit,completionList,indentEdit};

if(typeof document!=="undefined")(() => {
  const code=document.getElementById("code"),pair=document.getElementById("autoPair"),complete=document.getElementById("autoComplete"),popup=document.getElementById("codeSuggestions"),editor=document.getElementById("codeEditor");
  if(!code||!pair||!complete||!popup||!editor)return;
  const storageKey="voltstudio-editor-settings-v1";
  try{const saved=JSON.parse(localStorage.getItem(storageKey)||"{}");pair.checked=saved.pair!==false;complete.checked=saved.complete!==false;}catch{}
  let current=null,index=0,editing=false;
  const mirror=document.createElement("div");mirror.className="completionmirror";mirror.setAttribute("aria-hidden","true");editor.append(mirror);
  function hide(){current=null;popup.hidden=true;code.removeAttribute("aria-activedescendant");}
  function apply(edit){
    editing=true;
    code.setRangeText(edit.text,edit.start,edit.end,"end");code.setSelectionRange(edit.from,edit.to??edit.from);
    code.dispatchEvent(new Event("input",{bubbles:true}));editing=false;
  }
  function position(){
    if(!current||popup.hidden)return;
    const style=getComputedStyle(code),rect=code.getBoundingClientRect();
    for(const prop of ["font","lineHeight","padding","letterSpacing","tabSize"])mirror.style[prop]=style[prop];
    mirror.textContent=code.value.slice(0,code.selectionStart);
    const marker=document.createElement("span");marker.textContent="\u200b";mirror.append(marker);
    const m=mirror.getBoundingClientRect(),p=marker.getBoundingClientRect();
    const x=rect.left+p.left-m.left-code.scrollLeft,y=rect.top+p.top-m.top-code.scrollTop;
    const width=popup.offsetWidth,height=popup.offsetHeight,line=parseFloat(style.lineHeight)||24;
    popup.style.left=Math.max(8,Math.min(x,window.innerWidth-width-8))+"px";
    popup.style.top=(y+line+height<window.innerHeight?y+line:Math.max(8,y-height))+"px";
  }
  function select(i){
    if(!current)return;index=(i+current.items.length)%current.items.length;
    [...popup.children].forEach((el,j)=>el.setAttribute("aria-selected",String(j===index)));
    code.setAttribute("aria-activedescendant","codeSuggestion"+index);
  }
  function accept(i){
    if(!current)return;const item=current.items[i],start=current.start,end=current.end;
    let value=item.word,caret=start+value.length;
    if(item.call&&code.value.slice(end).trimStart()[0]!=="("){value+="()";caret++;}
    hide();apply({start,end,text:value,from:caret});hide();code.focus();
  }
  function show(manual=false){
    if(code.selectionStart!==code.selectionEnd||(!complete.checked&&!manual)){hide();return;}
    const list=completionList(code.value,code.selectionStart,manual);if(!list){hide();return;}
    current=list;index=0;popup.replaceChildren();
    list.items.forEach((item,i)=>{
      const option=document.createElement("div");option.id="codeSuggestion"+i;option.setAttribute("role","option");
      option.textContent=item.word+(item.signature||"");option.onmousedown=e=>e.preventDefault();option.onclick=()=>accept(i);popup.append(option);
    });
    popup.hidden=false;select(0);position();
  }
  for(const input of [pair,complete])input.addEventListener("change",()=>{
    try{localStorage.setItem(storageKey,JSON.stringify({pair:pair.checked,complete:complete.checked}));}catch{}
    hide();
  });
  code.setAttribute("aria-controls","codeSuggestions");code.setAttribute("aria-autocomplete","list");
  code.addEventListener("beforeinput",e=>{
    if(editing||e.isComposing)return;
    if(e.inputType==="insertLineBreak"||e.inputType==="insertParagraph"){
      e.preventDefault();hide();apply(indentEdit(code.value,code.selectionStart,code.selectionEnd));return;
    }
    if(!pair.checked)return;
    const key=e.inputType==="deleteContentBackward"?"Backspace":e.inputType==="insertText"?e.data:null;
    if(!key)return;
    const change=pairedEdit(code.value,code.selectionStart,code.selectionEnd,key);
    if(change){e.preventDefault();apply(change);}
  });
  code.addEventListener("input",e=>{if(!e.isComposing&&!editing)show();else if(!e.isComposing)hide();});
  code.addEventListener("compositionend",()=>show());
  code.addEventListener("keydown",e=>{
    if(e.isComposing)return;
    if(e.ctrlKey&&e.code==="Space"){e.preventDefault();show(true);return;}
    if(e.key==="Enter"&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
      e.preventDefault();e.stopImmediatePropagation();hide();
      apply(indentEdit(code.value,code.selectionStart,code.selectionEnd));return;
    }
    if(!current)return;
    if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();e.stopImmediatePropagation();select(index+(e.key==="ArrowDown"?1:-1));return;}
    if(e.key==="Tab"){e.preventDefault();e.stopImmediatePropagation();accept(index);return;}
    if(e.key==="Escape"){e.preventDefault();e.stopImmediatePropagation();hide();return;}
    if(["ArrowLeft","ArrowRight","Home","End"].includes(e.key))hide();
  },true);
  code.addEventListener("click",hide);code.addEventListener("blur",hide);
  code.addEventListener("scroll",position);window.addEventListener("resize",position);
})();
