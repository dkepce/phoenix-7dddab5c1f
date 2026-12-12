/* Phoenix — Maps (step 5): vector maps in the style of old hand-drawn fantasy maps (parchment, ink, ripple lines along the coast).
   A map is a world card of type "map"; its drawing lives in card.map = { w, h, bg, bgOp, showBg, frame, compass, items: [] }.
   Item kinds: land / lake (closed point lists), river / road / border (open point lists; all smoothed when drawn),
   mount / hill / tree (stamps: x, y, s), label (x, y, t, st: region | city | water, s, rot), pin (x, y, loc = Location card id, t, pk: city | town | place, pos). */
(function (PX) {
  const U = PX.U, $ = id => document.getElementById(id);
  const M = (PX.maps = {});
  const INK = "#3a2c1e", SEA = "#e8d9b5", LAND = "#f6ecd3", WATER = "#3d5a6e", ROAD = "#7a4a2a", BORDER = "#8f1d22";
  const FONT = "'Palatino Linotype','Book Antiqua',Palatino,Georgia,serif";
  const CLOSED = { land: 1, lake: 1 }, LINE = { land: 1, lake: 1, river: 1, road: 1, border: 1 }, STAMP = { mount: 1, hill: 1, tree: 1 };
  M.blank = () => ({ w: 1000, h: 750, bg: "", bgOp: 0.45, showBg: true, frame: true, compass: true, items: [] });

  /* ---------- drawing (an SVG string, used by the editor, the card and the card list) ---------- */
  const r1 = v => Math.round(v * 10) / 10, P = q => r1(q[0]) + "," + r1(q[1]);
  function smooth(p, closed) {                       // Catmull-Rom through the points, as cubic curves
    const n = p.length; if (n < 2) return ""; if (n === 2) return "M" + P(p[0]) + "L" + P(p[1]);
    const at = i => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]);
    let d = "M" + P(p[0]);
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = at(i - 1), b = at(i), c = at(i + 1), e = at(i + 2);
      d += "C" + P([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6]) + " " + P([c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6]) + " " + P(c);
    }
    return d + (closed ? "Z" : "");
  }
  M.smooth = smooth;
  const esc = s => U.esc(String(s == null ? "" : s));
  function stamp(i) {
    const x = i.x, y = i.y, s = i.s, a = ' data-i="' + i.id + '"';
    if (i.k === "mount") {
      const h = s * 1.3; let hatch = "";
      [0.3, 0.55, 0.8].forEach(t => { const px = x + s * t, py = y - h * (1 - t); hatch += "M" + P([px - s * 0.04, py + h * 0.1]) + "L" + P([px - s * 0.22, y - h * 0.02]); });
      return '<g' + a + '><path d="M' + P([x - s, y]) + "L" + P([x, y - h]) + "L" + P([x + s, y]) + 'Z" fill="' + LAND + '"/><path d="M' + P([x - s, y]) + "L" + P([x, y - h]) + "L" + P([x + s, y]) + '" fill="none" stroke="' + INK + '" stroke-width="1.2" stroke-linejoin="round"/><path d="' + hatch + '" stroke="' + INK + '" stroke-width=".7" opacity=".75"/></g>';
    }
    if (i.k === "hill") return '<g' + a + '><path d="M' + P([x - s, y]) + "Q" + P([x, y - s * 1.1]) + " " + P([x + s, y]) + 'Z" fill="' + LAND + '"/><path d="M' + P([x - s, y]) + "Q" + P([x, y - s * 1.1]) + " " + P([x + s, y]) + '" fill="none" stroke="' + INK + '" stroke-width="1.1"/><path d="M' + P([x + s * 0.35, y - s * 0.35]) + "L" + P([x + s * 0.25, y - s * 0.05]) + '" stroke="' + INK + '" stroke-width=".7"/></g>';
    return '<g' + a + '><path d="M' + P([x, y - s * 0.1]) + "L" + P([x, y + s * 0.3]) + '" stroke="' + INK + '" stroke-width=".9"/><ellipse cx="' + r1(x) + '" cy="' + r1(y - s * 0.6) + '" rx="' + r1(s * 0.5) + '" ry="' + r1(s * 0.62) + '" fill="' + LAND + '" stroke="' + INK + '" stroke-width="1"/></g>';
  }
  const pinName = i => { const c = i.loc && PX.D.world.find(x => x.id === i.loc); return c ? c.name : i.t || ""; };
  function pin(i) {
    const a = ' data-i="' + i.id + '"', n = pinName(i), pos = i.pos || "right", fs = i.s || 12;
    const dot = i.pk === "town" ? '<circle cx="' + r1(i.x) + '" cy="' + r1(i.y) + '" r="2.8" fill="' + INK + '"/>'
      : i.pk === "place" ? '<path d="M' + P([i.x - 3, i.y - 3]) + "L" + P([i.x + 3, i.y + 3]) + "M" + P([i.x + 3, i.y - 3]) + "L" + P([i.x - 3, i.y + 3]) + '" stroke="' + INK + '" stroke-width="1.4"/>'
        : '<circle cx="' + r1(i.x) + '" cy="' + r1(i.y) + '" r="4.6" fill="' + LAND + '" stroke="' + INK + '" stroke-width="1.3"/><circle cx="' + r1(i.x) + '" cy="' + r1(i.y) + '" r="1.8" fill="' + INK + '"/>';
    const o = { right: [8, fs * 0.35, "start"], left: [-8, fs * 0.35, "end"], above: [0, -8, "middle"], below: [0, fs + 4, "middle"] }[pos] || [8, 4, "start"];
    return '<g class="pin"' + a + ">" + dot + (n ? '<text x="' + r1(i.x + o[0]) + '" y="' + r1(i.y + o[1]) + '" text-anchor="' + o[2] + '" font-size="' + fs + '" font-family="' + FONT + '" fill="' + INK + '" stroke="' + SEA + '" stroke-width="3" paint-order="stroke" stroke-opacity=".7">' + esc(n) + "</text>" : "") + "</g>";
  }
  function label(i) {
    const st = i.st || "region", s = i.s || 22, rot = i.rot ? ' transform="rotate(' + i.rot + " " + r1(i.x) + " " + r1(i.y) + ')"' : "";
    const look = st === "region" ? 'fill="' + INK + '" opacity=".82" letter-spacing="' + r1(s * 0.32) + '"' : st === "water" ? 'fill="' + WATER + '" font-style="italic" letter-spacing="' + r1(s * 0.18) + '"' : 'fill="' + INK + '"';
    const t = st === "region" ? String(i.t || "").toUpperCase() : i.t;
    return '<text data-i="' + i.id + '" x="' + r1(i.x) + '" y="' + r1(i.y) + '" text-anchor="middle" dominant-baseline="middle" font-size="' + s + '" font-family="' + FONT + '" ' + look + rot + ">" + esc(t) + "</text>";
  }
  function compass(m) {
    const x = m.w - 75, y = m.h - 90, R = 34, r = 7;
    const pts = a => [[x + Math.sin(a) * R, y - Math.cos(a) * R], [x + Math.sin(a + Math.PI / 2) * r, y - Math.cos(a + Math.PI / 2) * r], [x, y], [x + Math.sin(a - Math.PI / 2) * r, y - Math.cos(a - Math.PI / 2) * r]];
    let g = '<g class="compass"><circle cx="' + x + '" cy="' + y + '" r="' + (R * 0.62) + '" fill="none" stroke="' + INK + '" stroke-width=".8"/>';
    [0, Math.PI / 2, Math.PI, Math.PI * 1.5].forEach(a => { const p = pts(a); g += '<path d="M' + P(p[0]) + "L" + P(p[1]) + "L" + P(p[2]) + 'Z" fill="' + INK + '"/><path d="M' + P(p[0]) + "L" + P(p[3]) + "L" + P(p[2]) + 'Z" fill="' + LAND + '" stroke="' + INK + '" stroke-width=".8"/>'; });
    return g + '<text x="' + x + '" y="' + (y - R - 6) + '" text-anchor="middle" font-size="14" font-family="' + FONT + '" fill="' + INK + '">N</text></g>';
  }
  /* o: { edit, sel, draft: {k, pts}, preview } */
  M.svg = function (c, o) {
    o = o || {}; const m = c.map || M.blank(), id = "m" + c.id + (o.preview ? "p" : ""), it = m.items;
    const of = k => it.filter(i => i.k === k), dOf = k => of(k).filter(i => i.pts.length > 2).map(i => smooth(i.pts, true)).join(" ");
    const lands = dOf("land"), lakes = dOf("lake");
    const s = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + m.w + " " + m.h + '" class="pxmap" preserveAspectRatio="xMidYMid meet">',
      '<defs><radialGradient id="' + id + 'v" cx="50%" cy="50%" r="75%"><stop offset="55%" stop-color="#7a5626" stop-opacity="0"/><stop offset="100%" stop-color="#7a5626" stop-opacity=".28"/></radialGradient>' +
      (lakes ? '<clipPath id="' + id + 'l"><path d="' + lakes + '"/></clipPath>' : "") + '<clipPath id="' + id + 'c"><rect width="' + m.w + '" height="' + m.h + '"/></clipPath></defs><g clip-path="url(#' + id + 'c)">',
      '<rect width="' + m.w + '" height="' + m.h + '" fill="' + SEA + '"/>'];
    if (lands) {
      [15, 10, 5.5].forEach(r => s.push('<path d="' + lands + '" fill="none" stroke="' + INK + '" stroke-opacity=".3" stroke-width="' + (r * 2 + 1.1) + '" stroke-linejoin="round"/><path d="' + lands + '" fill="none" stroke="' + SEA + '" stroke-width="' + r * 2 + '" stroke-linejoin="round"/>'));
      s.push('<path d="' + lands + '" fill="' + LAND + '" stroke="' + INK + '" stroke-width="1.7" stroke-linejoin="round"/>');
    }
    if (lakes) {
      s.push('<path d="' + lakes + '" fill="' + SEA + '"/><g clip-path="url(#' + id + 'l)">');
      [8, 4.5].forEach(r => s.push('<path d="' + lakes + '" fill="none" stroke="' + INK + '" stroke-opacity=".3" stroke-width="' + (r * 2 + 1.1) + '"/><path d="' + lakes + '" fill="none" stroke="' + SEA + '" stroke-width="' + r * 2 + '"/>'));
      s.push('</g><path d="' + lakes + '" fill="none" stroke="' + INK + '" stroke-width="1.3"/>');
    }
    if (o.edit) it.filter(i => CLOSED[i.k]).forEach(i => s.push('<path data-i="' + i.id + '" d="' + smooth(i.pts, true) + '" fill="transparent" stroke="none"/>'));
    of("border").forEach(i => s.push('<path data-i="' + i.id + '" d="' + smooth(i.pts) + '" fill="none" stroke="' + BORDER + '" stroke-opacity=".65" stroke-width="1.6" stroke-dasharray="7 3 1.5 3"/>'));
    of("river").forEach(i => s.push('<path data-i="' + i.id + '" d="' + smooth(i.pts) + '" fill="none" stroke="' + WATER + '" stroke-width="' + (i.s ? i.s / 10 : 1.4) + '" stroke-linecap="round"/>'));
    of("road").forEach(i => s.push('<path data-i="' + i.id + '" d="' + smooth(i.pts) + '" fill="none" stroke="' + ROAD + '" stroke-width="1.2" stroke-dasharray="4 3" stroke-linecap="round"/>'));
    if (o.edit) it.filter(i => LINE[i.k] && !CLOSED[i.k]).forEach(i => s.push('<path data-i="' + i.id + '" d="' + smooth(i.pts) + '" fill="none" stroke="transparent" stroke-width="10"/>'));
    it.filter(i => STAMP[i.k]).sort((a, b) => a.y - b.y).forEach(i => s.push(stamp(i)));
    s.push('<rect width="' + m.w + '" height="' + m.h + '" fill="url(#' + id + 'v)" pointer-events="none"/>');
    of("label").forEach(i => s.push(label(i)));
    of("pin").forEach(i => s.push(pin(i)));
    if (m.compass) s.push(compass(m));
    if (m.frame) s.push('<rect x="6" y="6" width="' + (m.w - 12) + '" height="' + (m.h - 12) + '" fill="none" stroke="' + INK + '" stroke-width="2.2" pointer-events="none"/><rect x="12" y="12" width="' + (m.w - 24) + '" height="' + (m.h - 24) + '" fill="none" stroke="' + INK + '" stroke-width=".8" pointer-events="none"/>');
    if (o.edit && m.bg && m.showBg && PX.img.url(m.bg)) s.push('<image href="' + PX.img.url(m.bg) + '" width="' + m.w + '" height="' + m.h + '" opacity="' + m.bgOp + '" pointer-events="none" preserveAspectRatio="none"/>');
    if (o.edit && o.sel) { const i = it.find(x => x.id === o.sel); if (i) s.push(selMark(i)); }
    if (o.draft && o.draft.pts.length) s.push('<path d="' + (o.draft.pts.length > 1 ? "M" + o.draft.pts.map(P).join("L") : "") + '" fill="none" stroke="#d2691e" stroke-width="1.5" stroke-dasharray="4 3"/>' + '<circle cx="' + r1(o.draft.pts[0][0]) + '" cy="' + r1(o.draft.pts[0][1]) + '" r="5" fill="none" stroke="#d2691e" stroke-width="1.5"/>');
    s.push("</g></svg>");
    return s.join("");
  };
  function selMark(i) {
    if (LINE[i.k]) return '<path d="' + smooth(i.pts, !!CLOSED[i.k]) + '" fill="none" stroke="#d2691e" stroke-width="2" stroke-dasharray="5 4" pointer-events="none"/>' + i.pts.map(p => '<circle cx="' + r1(p[0]) + '" cy="' + r1(p[1]) + '" r="3" fill="#fff" stroke="#d2691e" pointer-events="none"/>').join("");
    const b = { x: i.x - 20, y: i.y - 20, w: 40, h: 40 };
    return '<rect x="' + r1(b.x) + '" y="' + r1(b.y) + '" width="' + b.w + '" height="' + b.h + '" fill="none" stroke="#d2691e" stroke-width="1.5" stroke-dasharray="4 3" pointer-events="none"/>';
  }

  /* ---------- the editor (a full-window dialog) ---------- */
  const TOOLS = [
    ["select", "Select", "Click a thing to select it, drag to move it, drag a point of a line to reshape it. Delete removes it. Double-click a label or pin to change it."],
    ["land", "Land", "Click point by point around a coast, or hold the mouse and draw. Finish: click the first point, double-click, or Enter. Esc cancels."],
    ["lake", "Lake", "Like land: draw around the lake and close it."],
    ["river", "River", "Click or draw along the river, double-click or Enter to finish."],
    ["road", "Road", "Click or draw along the road, double-click or Enter to finish."],
    ["border", "Border", "Click or draw the border line, double-click or Enter to finish."],
    ["mount", "Mountains", "Click to place a mountain, hold and drag to paint a range. Size slider sets how big."],
    ["hill", "Hills", "Click or drag to place hills."],
    ["tree", "Forest", "Click or drag to plant trees."],
    ["label", "Label", "Click where the name goes. Pick Region / City / Water style first."],
    ["pin", "Place", "Click to place a town or place. It links to a Location card (made if it does not exist)."],
    ["erase", "Erase", "Click or drag over things to remove them."],
    ["hand", "Move view", "Drag to move the view (also: middle mouse button or hold Space). Mouse wheel zooms."]];
  const ui = { tool: "select", size: 14, st: "region", pk: "city", sel: "", draft: null, undo: [], redo: [], view: null, space: false };
  let card = null, dlg = null, stage = null;
  function build() {
    dlg = document.createElement("dialog"); dlg.id = "dlgMap";
    dlg.innerHTML = '<div class="mp-bar"><b id="mpName"></b><span class="mp-tools">' + TOOLS.map(t => '<button type="button" data-tool="' + t[0] + '" title="' + esc(t[2]) + '">' + t[1] + "</button>").join("") + "</span>" +
      '<span class="mp-opt"><label title="Size of mountains, hills, trees, labels and river width">Size <input type="range" id="mpSize" min="4" max="48" value="14"></label>' +
      '<select id="mpSt" title="Label style"><option value="region">Region</option><option value="city">City</option><option value="water">Water</option></select>' +
      '<select id="mpPk" title="Place marker"><option value="city">City ◉</option><option value="town">Town •</option><option value="place">Place ×</option></select></span>' +
      '<span class="grow"></span><button type="button" data-a="undo" title="Undo (Ctrl+Z)">↶</button><button type="button" data-a="redo" title="Redo (Ctrl+Y)">↷</button>' +
      '<button type="button" data-a="more">Map ▾</button><button type="button" data-a="close" class="primary">Done</button></div>' +
      '<div class="mp-more" id="mpMore" hidden><button type="button" data-a="bg">Trace over a picture…</button><label>Picture <input type="range" id="mpBgOp" min="0" max="100"></label><label><input type="checkbox" id="mpBgOn"> show picture</label>' +
      '<label><input type="checkbox" id="mpFrame"> frame</label><label><input type="checkbox" id="mpCompass"> compass</label><label>Width <input type="number" id="mpW" min="200" max="4000" step="50"></label><label>Height <input type="number" id="mpH" min="200" max="4000" step="50"></label>' +
      '<button type="button" data-a="fit">Fit to window</button><button type="button" data-a="svg">Save as SVG</button></div>' +
      '<div class="mp-stage" id="mpStage"></div><div class="mp-hint" id="mpHint"></div>';
    document.body.appendChild(dlg); stage = $("mpStage");
    dlg.addEventListener("click", onBar); dlg.addEventListener("cancel", e => { e.preventDefault(); if (ui.draft) { ui.draft = null; draw(); } else if (ui.sel) { ui.sel = ""; draw(); } else close(); });
    $("mpSize").oninput = e => { ui.size = +e.target.value; const i = selItem(); if (i && (STAMP[i.k] || i.k === "label" || i.k === "pin" || i.k === "river")) { push(); i.s = i.k === "pin" ? Math.max(8, Math.round(ui.size * 0.9)) : i.k === "river" ? ui.size : ui.size; draw(); save(); } };
    $("mpSt").onchange = e => { ui.st = e.target.value; const i = selItem(); if (i && i.k === "label") { push(); i.st = ui.st; draw(); save(); } };
    $("mpPk").onchange = e => { ui.pk = e.target.value; const i = selItem(); if (i && i.k === "pin") { push(); i.pk = ui.pk; draw(); save(); } };
    $("mpBgOp").oninput = e => { card.map.bgOp = e.target.value / 100; draw(); save(); };
    $("mpBgOn").onchange = e => { card.map.showBg = e.target.checked; draw(); save(); };
    $("mpFrame").onchange = e => { card.map.frame = e.target.checked; draw(); save(); };
    $("mpCompass").onchange = e => { card.map.compass = e.target.checked; draw(); save(); };
    ["mpW", "mpH"].forEach(k => $(k).onchange = e => { const v = Math.max(200, Math.min(4000, +e.target.value || 1000)); card.map[k === "mpW" ? "w" : "h"] = v; fit(); draw(); save(); });
    stage.addEventListener("pointerdown", down); stage.addEventListener("pointermove", move); stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up);
    stage.addEventListener("dblclick", dbl); stage.addEventListener("wheel", wheel, { passive: false });
    stage.addEventListener("contextmenu", e => e.preventDefault());
    document.addEventListener("keydown", key, true); document.addEventListener("keyup", e => { if (e.code === "Space") ui.space = false; }, true);
    window.addEventListener("resize", () => { if (dlg.open) draw(); });
  }
  const selItem = () => card && card.map.items.find(i => i.id === ui.sel);
  const save = U.debounce ? U.debounce(() => { if (card) { card.modified = Date.now(); PX.saveSoon(); } }, 250) : () => { card.modified = Date.now(); PX.saveSoon(); };
  function push() { ui.undo.push(JSON.stringify(card.map.items)); if (ui.undo.length > 80) ui.undo.shift(); ui.redo = []; }
  function setTool(t) {
    if (ui.draft) finish(); ui.tool = t; if (t !== "select") ui.sel = "";
    dlg.querySelectorAll("[data-tool]").forEach(b => b.classList.toggle("on", b.dataset.tool === t));
    $("mpHint").textContent = (TOOLS.find(x => x[0] === t) || [])[2] || ""; stage.dataset.tool = t; draw();
  }
  M.open = function (c) {
    if (!dlg) build();
    card = c; c.map = c.map || M.blank(); ui.sel = ""; ui.draft = null; ui.undo = []; ui.redo = [];
    $("mpName").textContent = c.name || "Map"; dlg.showModal(); fit(); setTool(c.map.items.length ? "select" : "land"); syncMore();
    if (c.map.bg) PX.img.warm().then(draw);
  };
  function syncMore() { const m = card.map; $("mpBgOp").value = Math.round(m.bgOp * 100); $("mpBgOn").checked = !!m.showBg; $("mpFrame").checked = !!m.frame; $("mpCompass").checked = !!m.compass; $("mpW").value = m.w; $("mpH").value = m.h; }
  function close() { if (ui.draft) finish(); dlg.close(); card.modified = Date.now(); PX.save(); if (M.onClose) M.onClose(card); }
  function fit() { ui.view = { x: 0, y: 0, z: 1 }; }
  function draw() {
    if (!card) return; const m = card.map, v = ui.view;
    stage.innerHTML = M.svg(card, { edit: true, sel: ui.sel, draft: ui.draft });
    const svg = stage.firstChild; svg.setAttribute("viewBox", r1(v.x) + " " + r1(v.y) + " " + r1(m.w / v.z) + " " + r1(m.h / v.z));
  }
  function pt(e) { const svg = stage.firstChild, p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(svg.getScreenCTM().inverse()); return [q.x, q.y]; }
  const unit = () => { const svg = stage.firstChild, r = svg.getBoundingClientRect(); return Math.max(card.map.w / ui.view.z / r.width, card.map.h / ui.view.z / r.height); };   // map units per screen pixel
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const newId = () => U.uid();
  let drag = null;
  function down(e) {
    if (!card) return; const p = pt(e);
    if (e.button === 2) { if (ui.draft) finish(); return; }                          // right click finishes a line
    if (e.button === 1 || ui.space || ui.tool === "hand") { drag ={ pan: true, sx: e.clientX, sy: e.clientY, v: Object.assign({}, ui.view) }; stage.setPointerCapture(e.pointerId); return; }
    if (e.button !== 0) return;
    const t = ui.tool;
    if (LINE[t]) {
      if (!ui.draft) ui.draft = { k: t, pts: [p] };
      else if (CLOSED[t] && ui.draft.pts.length > 2 && dist(p, ui.draft.pts[0]) < 9 * unit()) { finish(); return; }
      else ui.draft.pts.push(p);
      drag = { line: true, last: p }; stage.setPointerCapture(e.pointerId); draw(); return;
    }
    if (STAMP[t]) { push(); addStamp(t, p); drag = { stamp: true, last: p }; stage.setPointerCapture(e.pointerId); draw(); save(); return; }
    if (t === "label") { const s = prompt("Label text:", ""); if (s && s.trim()) { push(); const i = { id: newId(), k: "label", x: p[0], y: p[1], t: s.trim(), st: ui.st, s: ui.st === "city" ? Math.max(9, Math.round(ui.size * 0.9)) : ui.size + 8 }; card.map.items.push(i); ui.sel = i.id; setTool("select"); save(); } return; }
    if (t === "pin") { addPin(p); return; }
    const hit = e.target.closest && e.target.closest("[data-i]"), hid = hit ? hit.dataset.i : "";
    if (t === "erase") { if (hid) { push(); removeItem(hid); draw(); save(); } drag = { erase: true, pushed: !!hid }; stage.setPointerCapture(e.pointerId); return; }
    // select
    const cur = selItem();
    if (cur && LINE[cur.k]) { const k = cur.pts.findIndex(q => dist(q, p) < 7 * unit()); if (k >= 0) { push(); drag = { vert: k, item: cur }; stage.setPointerCapture(e.pointerId); return; } }
    ui.sel = hid; draw(); syncSel();
    if (hid) { push(); drag = { moving: true, item: selItem(), last: p, moved: false }; stage.setPointerCapture(e.pointerId); }
  }
  function move(e) {
    if (!drag) return;
    if (drag.pan) { const r = stage.firstChild.getBoundingClientRect(), k = Math.max(card.map.w / ui.view.z / r.width, card.map.h / ui.view.z / r.height); ui.view.x = drag.v.x - (e.clientX - drag.sx) * k; ui.view.y = drag.v.y - (e.clientY - drag.sy) * k; draw(); return; }
    const p = pt(e);
    if (drag.line && ui.draft) { if (dist(p, drag.last) > 5 * unit()) { ui.draft.pts.push(p); drag.last = p; drag.free = true; draw(); } return; }
    if (drag.stamp) { if (dist(p, drag.last) > ui.size * 1.15) { addStamp(ui.tool, p); drag.last = p; draw(); } return; }
    if (drag.erase) { const el = document.elementFromPoint(e.clientX, e.clientY), h = el && el.closest && el.closest("[data-i]"); if (h) { if (!drag.pushed) { push(); drag.pushed = true; } removeItem(h.dataset.i); draw(); save(); } return; }
    if (drag.vert != null) { drag.item.pts[drag.vert] = p; draw(); return; }
    if (drag.moving && drag.item) { const dx = p[0] - drag.last[0], dy = p[1] - drag.last[1], i = drag.item; if (i.pts) i.pts = i.pts.map(q => [q[0] + dx, q[1] + dy]); else { i.x += dx; i.y += dy; } drag.last = p; drag.moved = true; draw(); }
  }
  function up() {
    if (!drag) return; const d = drag; drag = null;
    if (d.line && d.free && ui.draft && !CLOSED[ui.draft.k] && ui.draft.pts.length > 8) { /* a long freehand stroke stays open for more */ }
    if (d.moving && !d.moved) ui.undo.pop();
    if (d.moving || d.vert != null || d.stamp) save();
  }
  function dbl(e) {
    if (ui.draft) { finish(); return; }
    const i = selItem(); if (!i) return;
    if (i.k === "label") { const s = prompt("Label text:", i.t); if (s != null && s.trim()) { push(); i.t = s.trim(); draw(); save(); } }
    else if (i.k === "pin") pinMenu(i);
    else if (i.k === "river" || i.k === "road" || i.k === "border" || CLOSED[i.k]) { const p = pt(e), k = nearestSeg(i, p); if (k >= 0) { push(); i.pts.splice(k + 1, 0, p); draw(); save(); } }
  }
  function nearestSeg(i, p) { let best = -1, bd = 12 * unit(); for (let k = 0; k < i.pts.length - (CLOSED[i.k] ? 0 : 1); k++) { const a = i.pts[k], b = i.pts[(k + 1) % i.pts.length], d = segDist(p, a, b); if (d < bd) { bd = d; best = k; } } return best; }
  function segDist(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0; return dist(p, [a[0] + t * dx, a[1] + t * dy]); }
  function finish() {
    const d = ui.draft; ui.draft = null; if (!d) return;
    const pts = simplify(d.pts, 1.2 * unit()), ok = CLOSED[d.k] ? pts.length > 2 : pts.length > 1;
    if (ok) { push(); const i = { id: newId(), k: d.k, pts: pts.map(q => [r1(q[0]), r1(q[1])]) }; if (d.k === "river") i.s = 14; card.map.items.push(i); save(); }
    draw();
  }
  function simplify(pts, tol) { const out = [pts[0]]; for (let k = 1; k < pts.length; k++) if (dist(pts[k], out[out.length - 1]) > tol) out.push(pts[k]); return out; }
  function addStamp(k, p) { const j = ui.size * 0.25; card.map.items.push({ id: newId(), k, x: r1(p[0] + (Math.random() - 0.5) * j), y: r1(p[1] + (Math.random() - 0.5) * j), s: r1(ui.size * (0.85 + Math.random() * 0.3)) }); }
  function removeItem(id) { card.map.items = card.map.items.filter(i => i.id !== id); if (ui.sel === id) ui.sel = ""; }
  function addPin(p) {
    const name = prompt("Name of the place (links to its Location card; a new card is made if there is none):", ""); if (!name || !name.trim()) return;
    push(); const loc = PX.world.linkTo ? PX.world.linkTo("location", name.trim(), card.doc) : "";
    const i = { id: newId(), k: "pin", x: p[0], y: p[1], loc, t: name.trim(), pk: ui.pk, pos: "right", s: 12 };
    card.map.items.push(i); ui.sel = i.id; setTool("select"); save();
  }
  function pinMenu(i) {
    const s = prompt("Where does the name sit? right / left / above / below\n(or type \"open\" to open the Location card)", i.pos || "right"); if (s == null) return;
    const v = s.trim().toLowerCase();
    if (v === "open") { if (i.loc && PX.world.open) { PX.world.tmp.stack = []; PX.world.open(i.loc); } return; }
    if (["right", "left", "above", "below"].includes(v)) { push(); i.pos = v; draw(); save(); }
  }
  function syncSel() { const i = selItem(); if (!i) return; if (i.s) $("mpSize").value = i.k === "label" && i.st !== "city" ? i.s - 8 : i.s; if (i.k === "label") $("mpSt").value = i.st || "region"; if (i.k === "pin") $("mpPk").value = i.pk || "city"; }
  function wheel(e) {
    e.preventDefault(); const p = pt(e), v = ui.view, z = Math.max(0.5, Math.min(12, v.z * (e.deltaY < 0 ? 1.15 : 1 / 1.15)));
    const m = card.map, fx = (p[0] - v.x) / (m.w / v.z), fy = (p[1] - v.y) / (m.h / v.z);
    v.z = z; v.x = p[0] - fx * (m.w / z); v.y = p[1] - fy * (m.h / z); draw();
  }
  function key(e) {
    if (!dlg || !dlg.open || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.code === "Space") { ui.space = true; e.preventDefault(); return; }
    if (e.key === "Enter" && ui.draft) { e.preventDefault(); finish(); return; }
    if ((e.key === "Delete" || e.key === "Backspace") && ui.sel) { e.preventDefault(); push(); removeItem(ui.sel); draw(); save(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); undo(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") { e.preventDefault(); redo(); }
  }
  function undo() { if (ui.draft) { ui.draft = null; draw(); return; } if (!ui.undo.length) return; ui.redo.push(JSON.stringify(card.map.items)); card.map.items = JSON.parse(ui.undo.pop()); ui.sel = ""; draw(); save(); }
  function redo() { if (!ui.redo.length) return; ui.undo.push(JSON.stringify(card.map.items)); card.map.items = JSON.parse(ui.redo.pop()); ui.sel = ""; draw(); save(); }
  const bgIn = document.createElement("input"); bgIn.type = "file"; bgIn.accept = "image/*"; bgIn.hidden = true; document.body.appendChild(bgIn);
  bgIn.addEventListener("change", async () => {
    const f = bgIn.files[0]; bgIn.value = ""; if (!f || !card) return;
    const p = await PX.images.prepare(f); if (!p) { PX.toast("That file could not be read as a picture."); return; }
    const rec = await PX.img.add(p.blob, p.name, p.w, p.h); if (!rec) return;
    const m = card.map; m.bg = rec.id; m.showBg = true; m.h = Math.round(m.w * p.h / p.w); syncMore(); fit(); draw(); save();
  });
  function onBar(e) {
    const t = e.target.closest("[data-tool]"); if (t) { setTool(t.dataset.tool); return; }
    const b = e.target.closest("[data-a]"); if (!b) return; const a = b.dataset.a;
    if (a === "close") close(); else if (a === "undo") undo(); else if (a === "redo") redo();
    else if (a === "more") $("mpMore").hidden = !$("mpMore").hidden;
    else if (a === "bg") bgIn.click();
    else if (a === "fit") { fit(); draw(); }
    else if (a === "svg") { const blob = new Blob([M.svg(card)], { type: "image/svg+xml" }), u = URL.createObjectURL(blob), l = document.createElement("a"); l.href = u; l.download = (card.name || "map").replace(/[\\/:*?"<>|]+/g, "_") + ".svg"; l.click(); setTimeout(() => URL.revokeObjectURL(u), 2000); }
  }
})(window.PX);
