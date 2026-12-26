const assert = require("node:assert/strict");
const {buildConnectionRows,connectionWireIndices} = require("../connection-list.js");
const kinds = {uno:["Arduino"], bread:["Breadboard"], resistor:["Direnç"], led:["LED"]};
const parts = [
  {id:1,kind:"uno",x:0,y:0},
  {id:2,kind:"bread",x:100,y:100},
  {id:3,kind:"resistor",x:300,y:300},
  {id:4,kind:"led",x:400,y:400}
];
const terminals = p => ({
  uno:[["D5",0,0],["GND",0,1]],
  bread:[["a1",0,0],["b1",0,9],["f1",0,20]],
  resistor:[["a",0,0],["b",1,0]],
  led:[["a",0,0],["k",1,0]]
})[p.kind];
const wires = [
  {a:"1:D5",b:"2:a1"},
  {a:"2:b1",b:"3:a"},
  {a:"3:b",b:"4:a"},
  {a:"1:GND",b:"4:k"}
];
const rows = buildConnectionRows(parts,wires,terminals,kinds);
assert.equal(rows.length,3);
assert(rows.some(r=>r.some(t=>t.label==="Arduino #1 · D5") && r.some(t=>t.label==="Direnç #3 · A")));
assert(!rows.some(r=>r.some(t=>t.label==="Direnç #3 · A") && r.some(t=>t.label==="Direnç #3 · B")));
assert.equal(buildConnectionRows(parts,[],terminals,kinds).length,0);
const boardGroup=rows.find(r=>r.some(t=>t.key==="1:D5"));
assert.deepEqual(connectionWireIndices(boardGroup,wires),[0,1]);
assert.deepEqual(connectionWireIndices(rows.find(r=>r.some(t=>t.key==="3:b")),wires),[2]);
console.log("Bağlantı listesi testleri geçti.");
