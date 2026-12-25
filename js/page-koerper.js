(function () {
  const T = window.TSP, el = T.el;
  let root, body = null, loading = false, mode = "muscle", cur = null, openReg = null; // cur: {id, side}
  let bodyS = null, loadingS = false, curS = null, openRegS = null; const layers = { bones: true, ctx: false }; // Ansicht Sehnen und Bänder
  const V = () => (mode === "struct" ? bodyS : body);
  const URL3 = "https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js";
  const loadThree = () => window.THREE ? Promise.resolve() : new Promise((res, rej) => { const s = document.createElement("script"); s.src = URL3; s.onload = res; s.onerror = () => rej(new Error("three")); document.head.append(s); });
  const first = t => { const m = /^(.+?[.!?])(\s+.+?[.!?])?(\s|$)/.exec(t); return m ? (m[0].length <= 170 ? m[0].trim() : m[1]) : t; };
  const chainOf = id => { const m = T.muscById(id); return m ? m.c : null; };
  const members = c => T.MUSC.filter(m => m.c === c);

  function init(r) {
    root = r;
    root.innerHTML = `<section class="card"><h1 style="font-size:32px">Körper</h1>
      <p>Ein Finger dreht, zwei Finger zoomen und verschieben (Maus: Rad zoomt, rechte Taste verschiebt). Tippe auf einen Muskel oder eine Struktur. Mit dem Schalter siehst du Muskeln einzeln, als zusammenhängende Kette oder Sehnen und Bänder.</p>
      <div class="row" id="kMode" role="group" aria-label="Ansicht"></div>
      <div class="row" id="kLayers" role="group" aria-label="Ebenen" hidden></div>
      <div class="kgrid"><div><div class="stage" id="stage"><div class="lbl" id="kLbl" hidden></div><div class="msg" id="kMsg">Lade 3D-Modell…</div>
        <div class="tip" id="kTip" hidden></div></div>
        <div class="tools" id="kTools"></div></div>
        <div id="kInfo" class="card"><p class="hint">Noch nichts gewählt.</p></div></div>
      <h2 id="kListH"></h2><div class="glist" id="gList"></div>
      <p class="hint">Sehnen und Bänder: Modell aus Z-Anatomy (Gauthier Kervyn, CC BY SA 4.0) auf Basis von BodyParts3D (© DBCLS, CC BY SA 2.1 Japan), vereinfacht und von mir zusammengestellt. Patellasehne und die seitlichen Bänder des Sprunggelenks fehlen im Quellmodell und sind schematisch ergänzt. Die Texte sind Lernhilfen, keine medizinische Beratung.</p>
      <p class="hint">3D-Modell Muskeln: BodyParts3D (© DBCLS, CC BY SA 2.1 Japan) und Z-Anatomy (Gauthier Kervyn, CC BY SA 4.0), aufbereitet im Projekt Body Explorer, von mir neu ausgerichtet und komprimiert. Das Modell steht weiter unter CC BY SA.</p></section>`;
    const md = T.$("kMode");
    [["muscle", "Einzelne Muskeln"], ["chain", "Zusammenhängende Gruppen"], ["struct", "Sehnen und Bänder"]].forEach(([k, t]) => { const b = el("button", null, t); b.dataset.m = k; b.onclick = () => setMode(k); md.append(b); });
    const ly = T.$("kLayers");
    [["bones", "Knochen"], ["ctx", "Muskeln als Umriss"]].forEach(([k, t]) => { const b = el("button", null, t); b.dataset.l = k; b.onclick = () => { layers[k] = !layers[k]; if (bodyS) bodyS.setLayers(layers); syncLayers(); }; ly.append(b); });
    const tools = T.$("kTools"); tools.className = "tools row";
    [["+", () => V() && V().zoom(.75), "Hineinzoomen"], ["−", () => V() && V().zoom(1.33), "Herauszoomen"], ["Vorne", () => V() && V().view("vorne")], ["Hinten", () => V() && V().view("hinten")], ["Seite", () => V() && V().view("seite")], ["Gesamt", () => { if (mode === "struct") curS = null; else cur = null; render(); V() && V().reset(); }]].forEach(([t, f, a]) => { const b = el("button", null, t); if (a) b.setAttribute("aria-label", a); b.onclick = f; tools.append(b); });
    render();
  }
  function syncLayers() { root.querySelectorAll("#kLayers button").forEach(b => { b.className = layers[b.dataset.l] ? "primary" : ""; b.setAttribute("aria-pressed", String(!!layers[b.dataset.l])); }); }
  function setMode(m) {
    if (m === mode) return;
    const was = mode; mode = m;
    if (m === "struct") { if (body) body.setActive(false); T.$("kMsg").hidden = !!bodyS; if (bodyS) { bodyS.setActive(true); } else mountStruct(); render(); applyS(true); return; }
    if (was === "struct") { if (bodyS) bodyS.setActive(false); if (body) body.setActive(true); T.$("kMsg").hidden = !!body; if (!body) show(); }
    if (body) body.setColor(m === "chain" ? "chain" : "muscle");
    render(); apply(true);
  }
  function chooseS(id, side) {
    if (!id) { curS = null; render(); if (bodyS) bodyS.clear(); return; }
    curS = { id, side: side || (curS && curS.side) || "l" };
    render(); applyS(true);
  }
  function applyS(fly) { if (!bodyS) return; if (!curS) bodyS.clear(); else bodyS.select(curS.id, curS.side, { fly }); }
  async function mountStruct() {
    if (loadingS) return; loadingS = true; const msg = T.$("kMsg"); msg.hidden = false; msg.textContent = "Lade 3D-Modell…";
    try {
      await loadThree();
      bodyS = await T.Joint3D.mount(T.$("stage"), { onProgress: p => { msg.textContent = "Lade 3D-Modell… " + Math.round(p * 100) + " %"; }, onSelect: (id, s) => chooseS(id, s), onHover: u => { if (curS || mode !== "struct") return; const l = T.$("kLbl"); if (u && u.md) { l.hidden = false; l.textContent = u.md.n.split(" (")[0]; } else l.hidden = true; } });
      bodyS.setLayers(layers); bodyS.setActive(mode === "struct"); msg.hidden = true; if (mode === "struct") { render(); applyS(true); }
    } catch (e) { msg.textContent = "3D-Modell konnte nicht geladen werden. Die Liste unten funktioniert trotzdem."; }
    loadingS = false;
  }
  function choose(id, side) {
    if (!id) { cur = null; render(); if (body) body.clear(); return; }
    cur = { id, side: side || (cur && cur.side) || "l" };
    render(); apply(true);
  }
  function apply(fly) {
    if (!body) return;
    if (!cur) { body.clear(); return; }
    if (mode === "muscle" || !chainOf(cur.id)) body.selectIds([cur.id], cur.side, { fly });
    else body.selectIds(members(chainOf(cur.id)).map(m => m.id), cur.side, { fly, both: true });
  }
  function personalLines() {
    const m = T.muscById(cur.id);
    if (mode === "muscle" || !m.c) return T.personal(m.g, cur.side).map(t => [null, t]);
    const out = []; T.CHAINS[m.c].g.forEach(g => T.personal(g, cur.side).forEach(t => out.push([T.MUSCLES[g].name, t])));
    return out;
  }
  function renderS() {
    const gl = T.$("gList"); gl.replaceChildren(); gl.className = "reglist";
    T.$("kListH").textContent = "Alle Sehnen und Bänder nach Körperbereich";
    T.STRUCT_REGIONS.forEach(([k, name]) => {
      const ss = T.STRUCTS.filter(x => x.r === k), det = el("details", "reg"); det.open = !!(curS && ss.some(x => x.id === curS.id)) || openRegS === k; det.ontoggle = () => { if (det.open) openRegS = k; };
      det.append(el("summary", null, name + " (" + ss.length + ")"));
      const row = el("div", "glist"); ss.forEach(x => { const b = el("button", curS && curS.id === x.id ? "primary" : "", x.n.split(" (")[0]); b.onclick = () => chooseS(x.id, curS ? curS.side : "l"); row.append(b); });
      det.append(row); gl.append(det);
    });
    const box = T.$("kInfo"), tip = T.$("kTip"), lbl = T.$("kLbl"); box.replaceChildren(); tip.replaceChildren();
    if (!curS) { box.append(el("p", "hint", "Noch nichts gewählt. Tippe auf eine Sehne oder ein Band im Modell oder nimm die Liste. Mit den Schaltern oben blendest du Knochen und Muskeln ein oder aus.")); tip.hidden = true; lbl.hidden = true; if (bodyS) bodyS.setShift(0); return; }
    if (bodyS) bodyS.setShift(.15);
    const s = T.STRUCT_BY_ID[curS.id], paired = curS.id !== "symphyse", pl = T.personal(s.g, paired ? curS.side : null);
    lbl.hidden = false; lbl.textContent = s.n; tip.hidden = false;
    const x = el("button", "x", "×"); x.setAttribute("aria-label", "Schließen"); x.onclick = () => chooseS(null);
    tip.append(x, el("strong", null, s.n), el("p", null, first(s.info)));
    if (pl.length) { const p = el("p", "me"); p.append(el("b", null, "Für dich: "), document.createTextNode(first(pl[0]))); tip.append(p); }
    const more = el("button", null, "Mehr Details"); more.onclick = () => box.scrollIntoView({ behavior: "smooth", block: "start" }); tip.append(more);
    box.append(el("h2", null, s.n));
    const chips = el("div", "chips"); chips.append(el("span", "chip", s.t), el("span", "chip", T.STRUCT_REGIONS.find(q => q[0] === s.r)[1])); box.append(chips);
    if (paired) { const row = el("div", "row"); ["l", "r"].forEach(sd => { const b = el("button", curS.side === sd ? "primary" : "", sd === "l" ? "Links" : "Rechts"); b.onclick = () => chooseS(curS.id, sd); row.append(b); }); box.append(row); }
    const f = el("dl", "facts"); const add = (t, v) => { const d = el("div"); d.append(el("dt", null, t), el("dd", null, v)); f.append(d); };
    add("Was ist das", s.info); add("Beim Laufen", s.run); add("Warnzeichen und Vorbeugung", s.watch); add("Fachbegriff", s.la); if (s.note) add("Hinweis zum Modell", s.note);
    box.append(f);
    const p = el("div", "callout"); p.append(el("strong", null, "Für dich" + (paired ? (curS.side === "l" ? " (links)" : " (rechts)") : "") + ":"));
    pl.forEach(t => p.append(el("p", null, t)));
    box.append(p, el("p", "hint", "Persönliche Hinweise nutzen deine Angaben und Daten. Das sind Einschätzungen, keine Diagnose. Bei anhaltendem Schmerz zum Physio oder in die Sportmedizin."));
  }
  function render() {
    root.querySelectorAll("#kMode button").forEach(b => { b.className = b.dataset.m === mode ? "primary" : ""; b.setAttribute("aria-pressed", String(b.dataset.m === mode)); });
    T.$("kLayers").hidden = mode !== "struct"; syncLayers();
    if (mode === "struct") return renderS();
    const gl = T.$("gList"); gl.replaceChildren();
    T.$("kListH").textContent = mode === "muscle" ? "Alle Muskeln nach Körperbereich" : "Alle Ketten"; gl.className = mode === "muscle" ? "reglist" : "glist";
    if (mode === "muscle") {
      const REG = [["Oberschenkel", ["quad", "hamstring", "adduktoren"]], ["Hüfte und Gesäß", ["gesaess", "huefte"]], ["Knie, Unterschenkel und Fuß", ["knie", "waden", "soleus", "tibialis", "fuss"]], ["Rumpf und Rücken", ["bauch", "ruecken", "obererruecken"]], ["Schulter und Arme", ["schulter", "oberarm", "unterarm"]], ["Weitere", ["sonst"]]];
      REG.forEach(([name, gs]) => {
        const ms = gs.flatMap(g => g === "sonst" ? [T.muscById("sonst")] : T.MUSC.filter(m => m.g === g)).filter(Boolean);
        const det = el("details", "reg"); det.open = !!(cur && ms.some(m => m.id === cur.id)) || openReg === name; det.ontoggle = () => { if (det.open) openReg = name; };
        det.append(el("summary", null, name + " (" + ms.length + ")"));
        const row = el("div", "glist"); ms.forEach(m => { const b = el("button", cur && cur.id === m.id ? "primary" : "", m.n.split(" (")[0]); b.onclick = () => choose(m.id, cur ? cur.side : "l"); row.append(b); });
        det.append(row); gl.append(det);
      });
    } else Object.keys(T.CHAINS).forEach(k => { const b = el("button", cur && chainOf(cur.id) === k ? "primary" : "", T.CHAINS[k].name); b.onclick = () => choose(members(k)[0].id, cur ? cur.side : "l"); gl.append(b); });
    const box = T.$("kInfo"), tip = T.$("kTip"), lbl = T.$("kLbl"); box.replaceChildren(); tip.replaceChildren();
    if (!cur) { box.append(el("p", "hint", "Noch nichts gewählt. Tippe auf einen Muskel oder nimm die Liste.")); tip.hidden = true; lbl.hidden = true; if (body) body.setShift(0); return; }
    if (body) body.setShift(.15);
    const m = T.muscById(cur.id), grp = T.MUSCLES[m.g], ch = m.c ? T.CHAINS[m.c] : null, pl = personalLines();
    const cm = mode === "chain" && !!ch, title = cm ? ch.name : m.n;
    lbl.hidden = false; lbl.textContent = title;
    tip.hidden = false;
    const x = el("button", "x", "×"); x.setAttribute("aria-label", "Schließen"); x.onclick = () => choose(null);
    tip.append(x, el("strong", null, title), el("p", null, cm ? first(ch.text) : first(m.i || grp.info)));
    if (pl.length) { const p = el("p", "me"); p.append(el("b", null, "Für dich: "), document.createTextNode(first(pl[0][1]))); tip.append(p); }
    const more = el("button", null, "Mehr Details"); more.onclick = () => box.scrollIntoView({ behavior: "smooth", block: "start" }); tip.append(more);
    box.append(el("h2", null, title));
    const row = el("div", "row"); ["l", "r"].forEach(s => { const b = el("button", cur.side === s ? "primary" : "", s === "l" ? "Links" : "Rechts"); b.onclick = () => choose(cur.id, s); row.append(b); }); box.append(row);
    const f = el("dl", "facts"); const add = (t, v) => { const d = el("div"); d.append(el("dt", null, t), el("dd", null, v)); f.append(d); };
    if (!cm) {
      add("Beim Laufen", m.i || grp.info); add("Gehört zur Gruppe", grp.name + ". " + grp.info); add("Wichtig für TSP", grp.need); add("Training", grp.train);
      if (ch) { const d = el("div"); d.append(el("dt", null, "Gehört zur Kette")); const dd = el("dd"); const b = el("button", null, ch.name); b.onclick = () => setMode("chain"); dd.append(b, document.createTextNode(" Diese Muskeln arbeiten zusammen und werden zusammen trainiert.")); d.append(dd); f.append(d); }
    } else {
      add("Warum zusammen", ch.text); add("Training zusammen", ch.train);
      const d = el("div"); d.append(el("dt", null, "Muskeln in der Kette")); const dd = el("dd");
      members(m.c).forEach(q => { const b = el("button", "chip", q.n.split(" (")[0]); b.onclick = () => { mode = "muscle"; if (body) body.setColor("muscle"); choose(q.id, cur.side); }; dd.append(b, document.createTextNode(" ")); });
      d.append(dd); f.append(d);
    }
    box.append(f);
    const p = el("div", "callout"); p.append(el("strong", null, "Für dich" + (cur.side === "l" ? " (links)" : " (rechts)") + ":"));
    pl.forEach(([g, t]) => { const q = el("p"); if (g) q.append(el("b", null, g + ": ")); q.append(document.createTextNode(t)); p.append(q); });
    box.append(p, el("p", "hint", "Persönliche Hinweise nutzen deine Angaben und Daten. Das sind Einschätzungen, keine Diagnose."));
  }
  async function show() {
    if (T.focusMuscle) { const id = T.focusMuscle, mm = T.MUSC.find(q => q.g === id); T.focusMuscle = null; if (mm) { if (mode === "struct") { mode = "muscle"; if (bodyS) bodyS.setActive(false); } cur = { id: mm.id, side: "l" }; render(); } }
    if (mode === "struct") { if (bodyS) { bodyS.resize(); applyS(true); } else mountStruct(); return; }
    if (body || loading) { if (body) { body.setActive(true); body.resize(); apply(true); } return; }
    loading = true;
    try {
      await loadThree();
      body = await T.Body3D.mount(T.$("stage"), { onProgress: p => { T.$("kMsg").textContent = "Lade 3D-Modell… " + Math.round(p * 100) + " %"; }, onSelect: (id, s) => choose(id, s), onHover: u => { if (cur) return; const l = T.$("kLbl"); if (u && u.md) { l.hidden = false; l.textContent = u.md.n.split(" (")[0]; } else l.hidden = true; } });
      T.$("kMsg").hidden = true; if (mode === "chain") body.setColor("chain"); apply(true);
    } catch (e) { T.$("kMsg").textContent = "3D-Modell konnte nicht geladen werden. Die Liste unten funktioniert trotzdem."; }
    loading = false;
  }
  T.register({ id: "koerper", label: "Körper", init, show, update: () => { if (mode === "struct" ? curS : cur) render(); }, wide: true });
})();
