const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const {highlightArduino}=require("../editor.js");
const html=highlightArduino('void setup() { pinMode(13, OUTPUT); }\n// <script>\nString s = "a & b";');
for(const token of ["syntax-type\">void","syntax-function\">setup","syntax-function\">pinMode","syntax-number\">13","syntax-constant\">OUTPUT","syntax-comment","syntax-string"])assert.ok(html.includes(token),token);
assert.ok(!html.includes("<script>"));assert.ok(html.includes("&lt;script&gt;"));
assert.ok(highlightArduino("/* one\ntwo */ int x;").includes('syntax-comment'));
class Element{
  constructor(){this.events={};this.attrs={};this.value="";this.classes=new Set();this.classList={add:c=>this.classes.add(c),remove:c=>this.classes.delete(c)};}
  addEventListener(n,f){this.events[n]=f;}setAttribute(n,v){this.attrs[n]=v;}focus(){this.focused=true;}
}
const nodes=Object.fromEntries(["codeEditor","code","codeHighlight","editorExpand"].map(n=>[n,new Element()]));
const doc=new Element();doc.body=new Element();doc.getElementById=n=>nodes[n];
const ctx={document:doc,window:{matchMedia:()=>({matches:true})},requestAnimationFrame:f=>f()};
vm.createContext(ctx);vm.runInContext(fs.readFileSync("editor.js","utf8"),ctx);
nodes.code.value="void loop() {}";nodes.code.events.input();assert.match(nodes.codeHighlight.innerHTML,/syntax-function/);
nodes.code.scrollTop=40;nodes.code.scrollLeft=20;nodes.code.events.scroll();assert.equal(nodes.codeHighlight.scrollTop,40);assert.equal(nodes.codeHighlight.scrollLeft,20);
nodes.editorExpand.events.click();assert.ok(nodes.codeEditor.classes.has("editor-fullscreen"));assert.equal(nodes.editorExpand.attrs["aria-pressed"],"true");
doc.events.keydown({key:"Escape",preventDefault(){}});assert.ok(!nodes.codeEditor.classes.has("editor-fullscreen"));assert.equal(nodes.editorExpand.attrs["aria-pressed"],"false");
console.log("Sözdizimi, kaydırma ve tam ekran testleri geçti.");
