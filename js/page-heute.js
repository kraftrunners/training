(function () {
  const T = window.TSP, el = T.el, S = T.S;
  let root, sel = 0, hint = "";
  const REST = /Ruhetag|Krank|Laufpause/;
  const clampWk = () => Math.max(0, Math.min(18, T.curIdx()));
  const dow = d => T.DAYN[(d.getDay() + 6) % 7];
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

  function init(r) {
    root = r;
    root.innerHTML = `
      <header class="head">
        <div class="eyebrow" id="hDate"></div>
        <h1>Heute</h1>
      </header>
      <div class="pill" id="hPill" role="group" aria-label="Tag wählen"></div>
      <section class="card hero" id="hHero" aria-live="polite"></section>
      <section class="card hero" id="hWeek"></section>
      <section class="card" id="hKraft"></section>
      <div id="hSync"></div>`;
    T.syncCta(T.$("hSync"));
    update();
  }

  function days3() {
    const P = T.byDate(S.plan), C = T.byDate(S.checks), t = T.today();
    return [0, 1, 2].map(k => { const d = addDays(t, k), key = T.key(d); return { d, key, p: P[key] || null, c: C[key] || [] }; });
  }

  function hero() {
    const list = days3(), box = T.$("hHero"), pill = T.$("hPill");
    pill.replaceChildren();
    list.forEach((x, k) => {
      const b = el("button", null, k === 0 ? "Heute" : k === 1 ? "Morgen" : dow(x.d) + " " + T.fmt(x.d));
      b.type = "button"; b.setAttribute("aria-pressed", String(k === sel));
      b.onclick = () => { sel = k; hero(); };
      pill.append(b);
    });
    const x = list[sel], p = x.p;
    box.replaceChildren();
    box.append(el("div", "lab", (sel === 0 ? "Heute" : sel === 1 ? "Morgen" : "Übermorgen") + " · " + dow(x.d) + " " + T.fmt(x.d)));
    if (!p) { box.append(el("div", "big", S.loaded ? "Noch nicht geplant" : "Lade Plan…")); if (S.error) box.append(el("p", "status err", S.error)); return; }
    box.append(el("div", "big", p[4] || "Noch nicht geplant"));
    const rest = REST.test(p[4] || ""), soll = T.num(p[5]);
    if (!rest && soll) {
      const km = el("div", "kmbig"); km.append(el("b", "mono", String(soll).replace(".", ",")), el("span", null, "km"));
      box.append(km);
    }
    const ist = T.num(x.c[5]);
    if (ist) box.append(el("p", "callout", "Schon erfasst: " + T.de(ist) + " km" + (x.c[7] ? " bei " + x.c[7] + " /km" : "") + "."));
    if (p[6]) box.append(el("p", null, p[6]));
    const chips = el("div", "chips");
    if (p[7]) chips.append(el("span", "chip", "Kraft " + p[7] + (p[7] === "C" ? " (ohne Fuß)" : "")));
    if (p[3]) chips.append(el("span", "chip", p[3]));
    if (chips.childElementCount) box.append(chips);
    const more = el("button", "link", "Warum und Details in der Woche"); more.type = "button"; more.onclick = () => T.go("woche");
    box.append(more);
  }

  function week() {
    const i = clampWk(), box = T.$("hWeek"), P = T.byDate(S.plan), C = T.byDate(S.checks), now = T.key(T.today());
    let soll = 0, ist = 0;
    const dots = el("div", "dots");
    T.weekDays(i).forEach((d, k) => {
      const key = T.key(d), p = P[key] || [], c = C[key] || [], s = T.num(p[5]) != null ? T.num(p[5]) : (T.num(c[4]) || 0), a = T.num(c[5]);
      soll += s; if (a) ist += a;
      const cell = el("div"), dot = el("i", (a ? "done " : "") + (key === now ? "today " : "") + (REST.test(p[4] || "") ? "rest" : ""), a ? String(Math.round(a)) : (s ? String(Math.round(s)) : ""));
      if (!a && s) dot.style.color = "rgba(255,255,255,.55)";
      cell.append(dot, document.createTextNode(T.DAYN[k]));
      dots.append(cell);
    });
    box.replaceChildren();
    box.append(el("div", "lab", T.wkId(i) + " · diese Woche"));
    const km = el("div", "kmbig"); km.append(el("b", "mono", ist ? T.de(ist) : "0"), el("span", null, soll ? "von " + Math.round(soll) + " km" : "km"));
    box.append(km);
    const ticks = el("div", "ticks"); ticks.setAttribute("aria-hidden", "true");
    const N = 40, on = soll ? Math.min(N, Math.round(ist / soll * N)) : 0;
    for (let n = 0; n < N; n++) ticks.append(el("i", n < on ? "on" : ""));
    box.append(ticks, dots);
    if (soll && ist > soll * 1.1) box.append(el("p", "hint", "Über dem Soll. Wochenumfänge sind Obergrenzen, versäumte oder zusätzliche Kilometer werden nicht ausgeglichen."));
  }

  function setK(i, u, status) {
    S.kraftLog[T.wkId(i) + "-" + u] = { week: T.wkId(i), unit: u, status };
    kraft();
    T.setKraft(i, u, status).catch(e => { hint = T.api.msg(e) + " Der Haken ist noch nicht im Sheet."; kraft(); });
  }

  function kraft() {
    const i = clampWk(), box = T.$("hKraft"), P = T.byDate(S.plan);
    box.replaceChildren();
    box.append(el("div", "lab", "Kraft diese Woche"));
    ["A", "B"].forEach(u => {
      const d = T.weekDays(i).find(x => (P[T.key(x)] || [])[7] === u);
      const st = T.kraftState(i, u), done = st === "gemacht";
      const row = el("div", "tg"), t = el("div", "t");
      t.append(el("b", null, "Kraft " + u + (d ? " · " + dow(d) + " " + T.fmt(d) : "")),
        el("small", null, done ? "Gemacht" : st === "ausgefallen" ? "Ausgelassen" : "Offen"));
      const sw = el("button", "sw"); sw.type = "button"; sw.setAttribute("role", "switch"); sw.setAttribute("aria-checked", String(done));
      sw.setAttribute("aria-label", "Kraft " + u + " gemacht");
      sw.onclick = () => setK(i, u, done ? "" : "gemacht");
      row.append(t, sw); box.append(row);
      if (st !== "ausgefallen" && !done) {
        const skip = el("button", "link", "Ausgelassen markieren"); skip.type = "button"; skip.onclick = () => setK(i, u, "ausgefallen");
        box.append(skip);
      }
    });
    const go = el("button", "link", "Übungen und Animationen ansehen"); go.type = "button"; go.onclick = () => T.go("kraft");
    box.append(go);
    if (hint) box.append(el("p", "hint", hint));
  }

  function update() {
    if (!root) return;
    const t = new Date();
    T.$("hDate").textContent = t.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });
    hint = "";
    hero(); week(); kraft();
  }

  T.register({ id: "heute", label: "Heute", init, update });
})();
