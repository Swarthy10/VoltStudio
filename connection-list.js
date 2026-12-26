"use strict";
// Group physical connections without joining the internal pins of components.
function buildConnectionRows(parts, wires, terminals, kinds) {
  const parent = new Map(), used = new Set();
  const byId = new Map(parts.map(p => [String(p.id), p]));
  const key = (p, n) => p.id + ":" + n;
  function root(k) {
    if (!parent.has(k)) parent.set(k, k);
    let r = k;
    while (parent.get(r) !== r) r = parent.get(r);
    while (parent.get(k) !== k) {
      const next = parent.get(k);
      parent.set(k, r);
      k = next;
    }
    return r;
  }
  function join(a, b) { parent.set(root(a), root(b)); }
  function use(a, b) { used.add(a); used.add(b); join(a, b); }
  for (const w of wires) use(w.a, w.b);
  for (const board of parts.filter(p => p.kind === "bread")) {
    const holes = terminals(board), strips = new Map();
    for (const [n] of holes) {
      const l = n[0], num = n.slice(1);
      const group = "abcde".includes(l) ? "u" + num : "fghij".includes(l) ? "l" + num : l;
      const k = key(board, n);
      if (strips.has(group)) join(k, strips.get(group));
      else strips.set(group, k);
    }
    for (const part of parts.filter(p => p.kind !== "bread" && p.kind !== "uno")) {
      for (const [n, x, y] of terminals(part)) {
        const hole = holes.find(([, hx, hy]) => Math.hypot(part.x + x - board.x - hx, part.y + y - board.y - hy) < 3.5);
        if (hole) use(key(part, n), key(board, hole[0]));
      }
    }
  }
  const groups = new Map();
  for (const k of used) {
    const [id, pin] = k.split(":");
    const part = byId.get(id);
    if (!part || !terminals(part).some(t => t[0] === pin)) continue;
    const r = root(k);
    if (!groups.has(r)) groups.set(r, []);
    groups.get(r).push({id: part.id, key:k, kind:part.kind, label: kinds[part.kind][0] + " #" + id + " · " + pin.toUpperCase()});
  }
  return [...groups.values()].filter(g => g.length > 1)
    .map(g => g.sort((a, b) => a.id - b.id || a.label.localeCompare(b.label)));
}
function connectionWireIndices(group, wires) {
  const keys = new Set(group.map(pin => pin.key));
  return wires.flatMap((wire, index) => keys.has(wire.a) || keys.has(wire.b) ? [index] : []);
}
if (typeof module !== "undefined" && module.exports) module.exports = {buildConnectionRows, connectionWireIndices};
