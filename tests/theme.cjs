const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const document={documentElement:{dataset:{theme:"dark"}}};
const button={attrs:{},setAttribute(k,v){this.attrs[k]=v;},addEventListener(k,fn){this[k]=fn;}};
document.getElementById=()=>button;
const saved={};
vm.runInNewContext(fs.readFileSync("theme.js","utf8"),{
  document,localStorage:{setItem:(k,v)=>saved[k]=v}
});
assert.equal(button.attrs["aria-pressed"],"false");
button.click();
assert.equal(document.documentElement.dataset.theme,"light");
assert.equal(button.attrs["aria-pressed"],"true");
assert.equal(saved["voltstudio-theme"],"light");
button.click();
assert.equal(document.documentElement.dataset.theme,"dark");
console.log("Tema geçişi testleri geçti.");
