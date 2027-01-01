(function () {
  const T = window.TSP, el = T.el, S = T.S;
  let root, hint = "";
  const isU = u => u === "A" || u === "B";
  const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

  function init(r) {
    root = r;
    root.innerHTML = `
      <header class="title"><div><h1>Heute</h1><p class="sub" id="hDate"></p></div><div id="hSync"></div></header>
      <div id="hSyncMsg" role="status"></div>
      <section class="card" id="hCoach" aria-live="polite"></section>
      <section class="card" id="hTodo"></section>
      <section class="card" id="hNext"></section>
      <section class="folds" id="hMore"></section>`;
    T.syncCta(T.$("hSync"), T.$("hSyncMsg"));
    update();
  }

  // 1. Wie stehe ich da
  function coach(a, c) {
    const box = T.$("hCoach"); box.replaceChildren();
    if (!S.loaded) { box.append(el("p", "state", S.error ? "Keine Daten" : "Lade Plan…")); if (S.error) box.append(el("p", "status err", S.error)); return; }
    const row = (cls, name, word, text) => { const d = el("div", "st2 " + cls); const t = el("div", "t"); t.append(el("small", null, name), el("b", null, word)); if (text) t.append(el("p", null, text)); d.append(el("i", "lamp"), t); return d; };
    box.append(row(a.cls, "Diese Woche", a.word, T.de(a.ist, 0) + " von " + T.de(a.total, 0) + " km" + (a.soll ? ", bis jetzt geplant " + T.de(a.soll, 0) : "")));
    if (c && c.ziel) box.append(row(["good", "warn", "bad"].includes(c.ziel.level) ? c.ziel.level : "warn", "Ziel TSP", c.ziel.wort, c.ziel.text));
    const list = a.hints.concat((c && !c.old && c.achten) || []).slice(0, 3);
    if (list.length) { const w = el("div", "watch"), ul = el("ul"); w.append(el("b", null, "Darauf achten")); list.forEach(t => ul.append(el("li", null, t))); w.append(ul); box.append(w); }
    box.append(el("p", "hint", c && c.day ? "Einschätzung von Claude vom " + T.fmt(c.day) + (c.old ? " Sie ist veraltet, frag im Chat nach einer neuen." : "") : "Noch keine Einschätzung von Claude für diese Woche."));
  }

  // 2. Was ist heute dran
  function facts(p) {
    const t = String(p[6] || ""), out = [], l = T.limitOf(p), st = /Stopp nach ([\d.,]+ (?:km|min)(?: oder [\d:]+(?: min)?)?)/.exec(t);
    if (/Zwei Läufe/i.test(t)) out.push("2 Läufe"); else if (st) out.push("Stopp nach " + st[1]);
    if (l) out.unshift("nicht schneller als " + T.mmss(l));
    return out.join(" · ");
  }
  function todo(wd) {
    const box = T.$("hTodo"), x = wd.find(y => y.today) || wd[0], p = x.p; box.replaceChildren();
    box.append(el("h2", null, "Training heute"));
    if (!p) { box.append(el("p", null, "Noch nicht geplant.")); return; }
    const ul = el("ul", "todo");
    const item = (state, title, sub, onCheck, label, onOpen) => {
      const li = el("li", state), ck = el(onCheck ? "button" : "span", "ck"); ck.innerHTML = state === "rest" ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7v10M15 7v10"/></svg>' : CHECK;
      if (onCheck) { ck.type = "button"; ck.setAttribute("role", "checkbox"); ck.setAttribute("aria-checked", String(state === "done")); ck.setAttribute("aria-label", label); ck.onclick = onCheck; }
      const t = el(onOpen ? "button" : "div", "t"); if (onOpen) { t.type = "button"; t.onclick = onOpen; }
      t.append(el("b", null, title), el("small", null, sub)); li.append(ck, t); if (onOpen) li.append(el("span", "go", "›")); ul.append(li);
    };
    if (x.rest) item("rest", p[4], x.ist ? "Trotzdem gelaufen: " + T.de(x.ist) + " km" : "Erholung ist heute dein Training");
    else if (x.soll) item(x.ist ? "done" : "", p[4] + " " + String(x.soll).replace(".", ",") + " km", x.ist ? "Erledigt: " + T.de(x.ist) + " km" + (x.c[7] ? " in " + x.c[7] + " /km" : "") : facts(p) || "Hakt sich nach dem Sync selbst ab");
    const units = [];
    if (isU(p[7])) units.push({ u: p[7], d: x.d });
    wd.forEach(y => { if (y.past && y.p && isU(y.p[7]) && !T.kraftState(y.i, y.p[7])) units.push({ u: y.p[7], d: y.d, late: true }); });
    units.forEach(k => {
      const st = T.kraftState(x.i, k.u), done = st === "gemacht", [n, all] = T.kraftCount(k.u, T.key(k.d)), cov = Object.keys(T.kraftCovered(x.i, k.u)), on = T.kraftDate(x.i, k.u);
      const left = Object.keys(T.PARTS).filter(p => !cov.includes(p));
      item(done ? "done" : "", "Kraft " + k.u + (k.late ? " von " + T.DAYN[(k.d.getDay() + 6) % 7] : ""), done ? "Gemacht" + (on && on !== x.key ? " am " + T.fmt(T.pd(on.split("-").reverse().join("."))) : "") : st === "ausgefallen" ? "Ausgelassen" : cov.length ? (left.length ? "Bleibt: " + T.partNames(left) : "Alles diese Woche schon gemacht, abhaken") : n ? n + " von " + all + " Übungen gemacht" : all + " Übungen, Kreis antippen zum Abhaken",
        () => setK(x.i, k.u, done ? "" : "gemacht"), "Kraft " + k.u + " gemacht", () => T.openKraft(k.u, T.key(k.d)));
    });
    // Heute gemacht, aber nicht für heute geplant
    T.kraftUnits(x.i).forEach(k => { if (k.key > x.key && T.kraftDate(x.i, k.u) === x.key && T.kraftState(x.i, k.u) === "gemacht") item("done", "Kraft " + k.u, "Vorgezogen, geplant war " + T.DAYN[(T.pd(k.key.split("-").reverse().join(".")).getDay() + 6) % 7], () => setK(x.i, k.u, ""), "Kraft " + k.u + " gemacht", () => T.openKraft(k.u, k.key)); });
    const fr = T.kraftFree(x.key);
    if (fr) item("done", "Kraft: " + T.partNames(fr.parts), T.kraftEffect(fr.parts, x.key)[1], null, "", () => T.kraftDialog(x.key));
    box.append(ul);
    if (!fr) { const b = el("button", "link add", "+ Kraft eintragen"); b.type = "button"; b.onclick = () => T.kraftDialog(x.key); box.append(b); }
    if (hint) box.append(el("p", "hint err", hint));
    const nx = new Date(T.today()); nx.setDate(nx.getDate() + 1);
    const q = T.byDate(S.plan)[T.key(nx)];
    if (q) { const km = T.num(q[5]); box.append(el("p", "sub", "Morgen: " + q[4] + (km ? " " + String(km).replace(".", ",") + " km" : "") + (isU(q[7]) ? " und Kraft " + q[7] : ""))); }
  }

  // 3. Wie geht es weiter
  function next(a, c) {
    const box = T.$("hNext"), i = T.clampWk(), rows = []; box.replaceChildren();
    for (let n = Math.max(0, i - 2); n <= Math.min(18, i + 3); n++) {
      const w = S.weeks[n] || [], race = S.plan.some(p => p[2] === T.wkId(n) && /Marathon|HK100/.test(p[4] || "") );
      rows.push({ n, soll: T.num(w[5]), ist: n === i ? a.ist : T.num(w[6]), race });
    }
    const mx = Math.max(1, ...rows.map(r => Math.max(r.soll || 0, r.n <= i ? r.ist || 0 : 0))), cur = rows.find(r => r.n === i), nx = rows.find(r => r.n === i + 1);
    box.append(el("h2", null, "So geht es weiter"));
    const g = el("div", "wbars"); g.setAttribute("role", "img");
    g.setAttribute("aria-label", rows.map(r => T.wkId(r.n) + (r.n < i ? " gelaufen " + Math.round(r.ist || 0) : " geplant " + (r.soll == null ? "offen" : Math.round(r.soll))) + " km").join(", "));
    rows.forEach(r => {
      const past = r.n < i, v = past ? r.ist || 0 : r.soll, col = el("div", "wb" + (r.n === i ? " now" : past ? " past" : "")), area = el("div", "wa");
      const bar = el("i", "pl"); bar.style.height = Math.max(3, (v || 0) / mx * 100) + "%"; area.append(bar);
      if (r.n === i && r.ist) { const b = el("i", "ac"); b.style.height = Math.min(100, r.ist / mx * 100) + "%"; area.append(b); }
      col.append(el("b", null, v == null ? "offen" : String(Math.round(v))), area, el("small", null, r.n === i ? "jetzt" : T.wkId(r.n)), el("small", "rc", r.race ? "Rennen" : ""));
      g.append(col);
    });
    box.append(g);
    if (nx && nx.soll != null && cur.soll != null) { const d = Math.round(nx.soll - cur.soll); box.append(el("p", null, "Nächste Woche " + Math.round(nx.soll) + " km, " + (d > 0 ? d + " km mehr als diese Woche geplant." : d < 0 ? -d + " km weniger als diese Woche geplant." : "gleich viel wie diese Woche geplant."))); }
    else box.append(el("p", null, "Die nächste Woche ist noch nicht geplant."));
    if (c && c.kurz) { const p = el("p"); p.append(el("b", null, "Warum: "), document.createTextNode(c.kurz)); box.append(p); }
  }

  // 4. Hintergrund, nur auf Tipp
  function more(wd, a, c) {
    const box = T.$("hMore"), x = wd.find(y => y.today) || wd[0], k = x.c || []; box.replaceChildren();
    if (!S.loaded) return;
    if (c && c.warum) box.append(T.fold("Mehr zum Plan", "", [c.warum].concat(c.naechste ? [el("h3", null, "Nächste Woche"), c.naechste] : []), "h-warum"));
    const f = v => String(v == null ? "" : v).trim().replace(".", ","), g = el("div", "bgrid");
    [["Schlaf", f(k[14]), "h", ""], ["HRV", f(k[17]), "ms", f(k[23])], ["Ruhe-HF", f(k[22]), "bpm", f(k[24])]].forEach(([n, v, u, d]) => {
      const t = el("div", "bt" + (v ? "" : " nodata")); t.append(el("small", null, n), el("b", "mono", v || "keine Daten")); if (v) t.append(el("small", null, u + (d ? ", " + d : ""))); g.append(t);
    });
    box.append(T.fold("Schlaf und Erholung", f(k[14]) ? f(k[14]) + " h" : "keine Daten", [g, el("p", "hint", "Die zweite Zahl ist die Abweichung vom 28-Tage-Schnitt. Orientierung, kein Befund.")], "h-body"));
    if (x.p && x.p[6]) box.append(T.fold("Ganze Vorgabe für heute", "", [x.p[6]], "h-vorgabe"));
  }

  function setK(i, u, status) {
    S.kraftLog[T.wkId(i) + "-" + u] = { week: T.wkId(i), unit: u, status }; hint = ""; render();
    T.setKraft(i, u, status).catch(e => { hint = T.api.msg(e) + " Der Haken ist noch nicht im Sheet."; render(); });
  }
  function render() { if (!root) return; const wd = T.weekData(T.clampWk()), a = T.assess(), c = T.coach(); coach(a, c); todo(wd); next(a, c); more(wd, a, c); }
  function update() {
    if (!root) return;
    const n = Math.ceil((T.RACE - T.today()) / 864e5);
    T.$("hDate").textContent = new Date().toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "long" }) + (n > 0 ? " · noch ca. " + n + " Tage" : "");
    render();
  }
  T.register({ id: "heute", label: "Heute", init, update });
})();
