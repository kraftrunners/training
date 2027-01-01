(function () {
  const T = window.TSP, el = T.el, S = T.S;
  let root, selKey = null, hint = "";
  const REST = /Ruhetag|Krank|Laufpause/;
  const clampWk = () => Math.max(0, Math.min(18, T.curIdx()));
  const dow = d => T.DAYN[(d.getDay() + 6) % 7];
  const isU = u => u === "A" || u === "B";
  const NS = "http://www.w3.org/2000/svg";

  // Ring als SVG: frac 0 bis 1, Mitte als HTML darüber
  function ring(size, w, frac, color, dashed) {
    const r = (size - w) / 2, c = 2 * Math.PI * r, svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 " + size + " " + size); svg.setAttribute("width", size); svg.setAttribute("height", size);
    const mk = (cls, extra) => { const e = document.createElementNS(NS, "circle"); e.setAttribute("cx", size / 2); e.setAttribute("cy", size / 2); e.setAttribute("r", r); e.setAttribute("fill", "none"); e.setAttribute("stroke-width", w); e.setAttribute("class", cls); Object.keys(extra || {}).forEach(k => e.setAttribute(k, extra[k])); svg.append(e); return e; };
    mk("rt", dashed ? { "stroke-dasharray": "2 4" } : {});
    if (frac > 0) { const a = mk("ra", { "stroke-linecap": "round", "stroke-dasharray": (Math.min(1, frac) * c) + " " + c, transform: "rotate(-90 " + size / 2 + " " + size / 2 + ")" }); a.style.stroke = color; }
    return svg;
  }
  function weekData() {
    const i = clampWk(), P = T.byDate(S.plan), C = T.byDate(S.checks), today = T.today();
    return T.weekDays(i).map((d, k) => {
      const key = T.key(d), p = P[key] || null, c = C[key] || [], pp = p || [];
      const soll = T.num(pp[5]) != null ? T.num(pp[5]) : (T.num(c[4]) || 0);
      return { d, k, key, p, c, rest: REST.test(pp[4] || ""), soll, ist: T.num(c[5]) || 0, past: d < today, today: key === T.key(today), i };
    });
  }
  const cur = wd => wd.find(x => x.key === selKey) || wd.find(x => x.today) || wd[0];

  function init(r) {
    root = r;
    root.innerHTML = `
      <header class="title"><div><h1>Heute</h1><p class="sub" id="hDate"></p></div><div id="hSync"></div></header>
      <div id="hSyncMsg" role="status"></div>
      <div class="dstrip" id="hStrip" role="group" aria-label="Tag wählen"></div>
      <section class="card hero sess" id="hHero" aria-live="polite"></section>
      <div class="rings" id="hRings"></div>
      <section class="card" id="hBody"></section>
      <section class="card" id="hWeek"></section>`;
    T.syncCta(T.$("hSync"), T.$("hSyncMsg"));
    update();
  }

  function strip(wd) {
    const box = T.$("hStrip"); box.replaceChildren();
    const sx = cur(wd);
    wd.forEach(x => {
      const b = el("button", "dd" + (x.key === sx.key ? " sel" : "") + (x.today ? " today" : "")); b.type = "button";
      b.setAttribute("aria-pressed", String(x.key === sx.key));
      const frac = x.ist && x.soll ? x.ist / x.soll : x.ist ? 1 : 0;
      const wrap = el("span", "rw"); wrap.append(ring(38, 3, frac, "var(--accent-ink)", x.rest && !x.ist), el("span", "n", String(x.d.getDate())));
      const v = el("small", "v" + (x.ist ? " ok" : ""), x.ist ? T.de(x.ist, x.ist >= 10 ? 0 : 1) : x.rest ? "–" : x.soll ? T.de(x.soll, 0) : "");
      b.append(el("small", "w", T.DAYN[x.k]), wrap, v);
      b.onclick = () => { selKey = x.key; render(); };
      box.append(b);
    });
  }

  function rings(wd) {
    const box = T.$("hRings"); box.replaceChildren();
    const x = cur(wd);
    let ws = 0, wi = 0; wd.forEach(y => { ws += y.soll; wi += y.ist; });
    const units = []; wd.forEach(y => { if (y.p && isU(y.p[7])) units.push(T.kraftState(y.i, y.p[7]) === "gemacht"); });
    const kd = units.filter(Boolean).length;
    const items = [
      { l: "Lauf", v: x.ist ? T.de(x.ist, x.ist >= 10 ? 0 : 1) : x.rest ? "–" : x.soll ? T.de(x.soll, 0) : "–", s: x.rest ? "Ruhetag" : x.soll ? (x.ist ? "von " + T.de(x.soll, 0) + " km" : "km geplant") : "", f: x.soll ? x.ist / x.soll : x.ist ? 1 : 0, c: "var(--accent-ink)", dim: !x.ist },
      { l: "Woche", v: wi ? T.de(wi, wi >= 100 ? 0 : 1) : "0", s: ws ? "von " + Math.round(ws) + " km" : "km", f: ws ? wi / ws : 0, c: wi > ws * 1.1 && ws ? "var(--warn)" : "var(--accent-ink)" },
      { l: "Kraft", v: units.length ? kd + "/" + units.length : "–", s: "diese Woche", f: units.length ? kd / units.length : 0, c: "var(--accent-ink)" }
    ];
    items.forEach(it => {
      const g = el("div", "rg"), w = el("div", "rw2");
      w.append(ring(76, 6, it.f, it.c), el("b", "mono" + (it.dim ? " dim" : ""), it.v));
      g.append(w, el("span", "rl", it.l), el("small", null, it.s));
      box.append(g);
    });
  }

  function kraftUnits(x, wd) {
    const out = [];
    if (x.p && isU(x.p[7])) out.push({ i: x.i, u: x.p[7], d: x.d, late: false });
    if (x.today) wd.forEach(y => {
      if (y.past && y.p && isU(y.p[7])) { const st = T.kraftState(y.i, y.p[7]); if (st !== "gemacht" && st !== "ausgefallen") out.push({ i: y.i, u: y.p[7], d: y.d, late: true }); }
    });
    return out;
  }
  function kraftRows(box, units) {
    units.forEach(k => {
      const st = T.kraftState(k.i, k.u), done = st === "gemacht";
      const row = el("div", "kr"), t = el("div", "t");
      t.append(el("b", null, "Kraft " + k.u + (k.late ? " · " + dow(k.d) + " " + T.fmt(k.d) : "")),
        el("small", null, done ? "Gemacht" : st === "ausgefallen" ? "Ausgelassen" : k.late ? "Offen aus dieser Woche" : "Offen"));
      const see = el("button", "link kex", "Übungen ansehen"); see.type = "button"; see.onclick = () => T.openKraft(k.u, T.key(k.d)); t.append(see);
      const act = el("div", "ka");
      if (st !== "ausgefallen" && !done) { const skip = el("button", "link", "Auslassen"); skip.type = "button"; skip.onclick = () => setK(k.i, k.u, "ausgefallen"); act.append(skip); }
      const sw = el("button", "sw"); sw.type = "button"; sw.setAttribute("role", "switch"); sw.setAttribute("aria-checked", String(done));
      sw.setAttribute("aria-label", "Kraft " + k.u + " gemacht"); sw.onclick = () => setK(k.i, k.u, done ? "" : "gemacht");
      act.append(sw); row.append(t, act); box.append(row);
    });
  }

  function hero(wd) {
    const x = cur(wd), p = x.p, box = T.$("hHero"); box.replaceChildren();
    const when = x.today ? "Heute" : x.past ? "Vergangen" : T.key(x.d) === T.key(new Date(T.today().getTime() + 864e5)) ? "Morgen" : dow(x.d);
    const lab = el("div", "lab", when + " · " + dow(x.d) + " " + T.fmt(x.d)); box.append(lab);
    if (!p) { box.append(el("div", "big", S.loaded ? "Noch nicht geplant" : "Lade Plan…")); if (S.error) box.append(el("p", "status err", S.error)); return; }
    const top = el("div", "stop"), tl = el("div", "tl");
    tl.append(el("div", "big", p[4] || "Noch nicht geplant"));
    const chips = el("div", "chips");
    if (p[3]) chips.append(el("span", "chip", p[3]));
    if (p[7]) chips.append(el("span", "chip", "Kraft " + p[7] + (p[7] === "C" ? " (ohne Fuß)" : "")));
    if (chips.childElementCount) tl.append(chips);
    top.append(tl);
    if (!x.rest && x.soll) { const km = el("div", "kmbig"); km.append(el("b", "mono", String(x.soll).replace(".", ",")), el("span", null, "km")); top.append(km); }
    box.append(top, statusRow(x));
    if (p[6]) box.append(el("p", "note", p[6]));
    const units = kraftUnits(x, wd);
    let tot = 0, dn = 0;
    if (!x.rest && x.soll) { tot++; if (x.ist) dn++; }
    units.filter(k => !k.late).forEach(k => { tot++; if (T.kraftState(k.i, k.u) === "gemacht") dn++; });
    if (tot) lab.textContent += " · " + dn + " von " + tot + " erledigt";
    kraftRows(box, units);
    if (hint) box.append(el("p", "hint", hint));
    const more = el("button", "link more", "Warum und Details in der Woche"); more.type = "button"; more.onclick = () => T.go("woche"); box.append(more);
    box.classList.toggle("is-done", !!x.ist && !x.rest);
  }

  function statusRow(x) {
    const row = el("div", "stat" + (x.rest ? " rest" : x.ist ? " done" : ""));
    const ic = el("span", "ring"); ic.setAttribute("aria-hidden", "true");
    ic.innerHTML = x.ist && !x.rest ? '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
      : x.rest ? '<svg viewBox="0 0 24 24"><path d="M9 6v12M15 6v12" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>' : "";
    const t = el("div", "st");
    if (x.rest) t.append(el("b", null, "Ruhetag"), el("small", null, x.ist ? "Trotzdem erfasst: " + T.de(x.ist) + " km" : "Keine Laufbelastung geplant"));
    else if (x.ist) {
      const diff = x.soll ? x.ist - x.soll : null;
      t.append(el("b", null, "Erledigt"), el("small", null, T.de(x.ist) + " km" + (x.soll ? " von " + T.de(x.soll) + " geplant" : "") + (x.c[7] ? " · " + x.c[7] + " /km" : "") + (diff != null && Math.abs(diff) >= 0.5 ? " · " + (diff > 0 ? "+" : "") + T.de(Math.round(diff * 10) / 10) + " km zum Plan" : "")));
    } else if (x.past && x.soll) t.append(el("b", null, "Nicht erfasst"), el("small", null, "Kein Lauf in den Daten. Evtl. Sync oder Uhr."));
    else t.append(el("b", null, "Offen"), el("small", null, x.today && x.soll ? "Noch kein Lauf erfasst. Falls schon gelaufen: Sync jetzt." : "Geplant"));
    row.append(ic, t); return row;
  }

  function setK(i, u, status) {
    S.kraftLog[T.wkId(i) + "-" + u] = { week: T.wkId(i), unit: u, status };
    render();
    T.setKraft(i, u, status).catch(e => { hint = T.api.msg(e) + " Der Haken ist noch nicht im Sheet."; render(); });
  }

  function body(wd) {
    const x = cur(wd), box = T.$("hBody"), c = x.c || [];
    const f = v => { const t = String(v == null ? "" : v).trim(); return t ? t.replace(".", ",") : ""; };
    const tiles = [["Schlaf", f(c[14]), "h", ""], ["HRV", f(c[17]), "ms", f(c[23])], ["Ruhe-HF", f(c[22]), "bpm", f(c[24])]];
    box.replaceChildren();
    box.append(el("div", "lab", "Körper · " + dow(x.d) + " " + T.fmt(x.d)));
    const g = el("div", "bgrid");
    tiles.forEach(([n, v, u, d]) => {
      const t = el("div", "bt" + (v ? "" : " nodata"));
      t.append(el("small", null, n), v ? el("b", "mono", v) : el("b", null, "keine Daten"));
      if (v) t.append(el("small", "dim", u + (d ? " · Δ " + d : "")));
      g.append(t);
    });
    box.append(g, el("p", "hint", "Δ gegen den 28-Tage-Schnitt. Orientierung, kein Befund. Lücken bleiben Lücken."));
  }

  function week(wd) {
    const box = T.$("hWeek"); box.replaceChildren();
    let soll = 0, ist = 0, mx = 1; wd.forEach(y => { soll += y.soll; ist += y.ist; mx = Math.max(mx, y.soll, y.ist); });
    const head = el("div", "wh"); head.append(el("div", "lab", T.wkId(wd[0].i) + " · km pro Tag"), el("b", "mono", T.de(ist) + " / " + Math.round(soll) + " km"));
    const bars = el("div", "bars"), sx = cur(wd);
    wd.forEach(y => {
      const col = el("button", "bc" + (y.key === sx.key ? " sel" : "") + (y.today ? " today" : "")); col.type = "button";
      const v = y.ist || y.soll, area = el("div", "ba");
      const plan = el("i", "bp"); plan.style.height = Math.round(y.soll / mx * 100) + "%";
      const act = el("i", "bi"); act.style.height = Math.round(y.ist / mx * 100) + "%";
      area.append(plan, act);
      col.append(el("small", "bv" + (y.ist ? " ok" : ""), v ? T.de(v, v >= 10 ? 0 : 1) : ""), area, el("small", "bd", T.DAYN[y.k]));
      col.onclick = () => { selKey = y.key; render(); };
      bars.append(col);
    });
    box.append(head, bars);
    if (soll && ist > soll * 1.1) box.append(el("p", "hint", "Über dem Soll. Wochenumfänge sind Obergrenzen, zusätzliche Kilometer werden nicht ausgeglichen."));
  }

  function render() { if (!root) return; const wd = weekData(); strip(wd); rings(wd); hero(wd); body(wd); week(wd); }

  function update() {
    if (!root) return;
    T.$("hDate").textContent = new Date().toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" }) + " · " + T.countdown();
    hint = ""; selKey = T.key(T.today());
    render();
  }

  T.register({ id: "heute", label: "Heute", init, update });
})();
