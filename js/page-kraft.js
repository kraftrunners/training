(function () {
  const T = window.TSP, el = T.el, S = T.S;
  let root, sess = "A", hint = "";
  const norm = s => String(s || "").toLowerCase().replace(/\s+/g, " ").trim();
  const EXN = () => Object.keys(T.EX).reduce((o, k) => (o[norm(k)] = k, o), {});
  function sheetPlan() {
    const map = EXN(), out = { A: [], B: [] }; let cur = null;
    (S.kraftSheet || []).forEach(r => {
      const joined = (r || []).join(" ");
      const m = /(?:STR|Kraft)\s*([AB])\b/i.exec(joined);
      let hit = null; (r || []).forEach(c => { if (map[norm(c)]) hit = map[norm(c)]; });
      if (m && !hit) { cur = m[1].toUpperCase(); return; }
      if (hit && cur) { const rest = (r || []).filter(c => c && map[norm(c)] !== hit && norm(c) !== norm(hit)).join(" · "); out[cur].push({ name: hit, info: rest }); }
    });
    if (!out.A.length && !out.B.length) {
      out.A = ["Kniebeuge (Back Squat)", "Kreuzheben", "Ausfallschritt rückwärts", "Wadenheben (Multipresse)", "Pogo Hops", "Side Hops", "Countermovement Jumps (Box)", "Plank", "Side Plank"].map(n => ({ name: n, info: "" }));
      out.B = ["Latzug", "Klimmzüge", "Beinbeuger (Leg Curls)", "Leg Extension (liegend)", "Soleus-Wadenheben einbeinig", "Kabelrudern V-Griff", "Military Press"].map(n => ({ name: n, info: "" }));
      out.fallback = true;
    }
    return out;
  }
  function init(r) {
    root = r;
    root.innerHTML = `
      <header class="head"><div class="eyebrow">Kraft</div><h1 id="kTitle">Kraft A</h1></header>
      <div class="pill" id="kTabs" role="group" aria-label="Einheit wählen"></div>
      <section class="card hero" id="kHero"></section>
      <section class="card" id="kWhy"><details><summary>Warum Kraft?</summary><p>Sie macht Sehnen, Waden und Gesäß belastbar für sechs Tage. Lässt du sie aus, trägt beim Laufen mehr Last auf Sehnen und Hamstring. Das ist plausibel, im Einzelnen nicht sicher belegt.</p></details><p class="hint" id="kHint"></p></section>
      <div id="kList" class="acc"></div>`;
    update();
  }
  function setK(wk, u, status) {
    S.kraftLog[T.wkId(wk) + "-" + u] = { week: T.wkId(wk), unit: u, status, updatedAt: Date.now() };
    hint = ""; update();
    T.setKraft(wk, u, status).catch(e => { hint = T.api.msg(e) + " Der Haken ist noch nicht im Sheet."; update(); });
  }
  const opened = new Set();
  function update() {
    if (!root) return;
    const plan = sheetPlan(), tabs = T.$("kTabs"); tabs.replaceChildren();
    ["A", "B"].forEach(k => { const b = el("button", null, "Kraft " + k + (k === "A" ? " · Di" : " · Do")); b.type = "button"; b.setAttribute("aria-pressed", String(k === sess)); b.onclick = () => { sess = k; update(); }; tabs.append(b); });
    T.$("kTitle").textContent = "Kraft " + sess;
    T.$("kHint").textContent = plan.fallback ? "Hinweis: Übungsliste aus dem Standardprogramm, der Tab Kraft konnte nicht gelesen werden." : "Übungen und Sätze aus dem Tab Kraft im Sheet.";
    const wk = Math.max(0, Math.min(18, T.curIdx())), st = T.kraftState(wk, sess), done = st === "gemacht", hero = T.$("kHero");
    hero.replaceChildren();
    hero.append(el("div", "lab", T.wkId(wk) + " · diese Woche"), el("div", "big", done ? "Gemacht" : st === "ausgefallen" ? "Ausgelassen" : "Offen"));
    const row = el("div", "tg"), t = el("div", "t"); t.append(el("b", null, "Kraft " + sess + " gemacht"), el("small", null, plan[sess].length + " Übungen"));
    const sw = el("button", "sw"); sw.type = "button"; sw.setAttribute("role", "switch"); sw.setAttribute("aria-checked", String(done)); sw.setAttribute("aria-label", "Kraft " + sess + " gemacht");
    sw.onclick = () => setK(wk, sess, done ? "" : "gemacht");
    row.append(t, sw); hero.append(row);
    if (st !== "ausgefallen" && !done) { const sk = el("button", "link", "Ausgelassen markieren"); sk.type = "button"; sk.onclick = () => setK(wk, sess, "ausgefallen"); hero.append(sk); }
    if (hint) hero.append(el("p", "hint err", hint));

    const list = T.$("kList"); list.replaceChildren();
    plan[sess].forEach(({ name, info }, n) => {
      const ex = T.EX[name]; if (!ex) return;
      const d = el("details", "ex-acc"), key = sess + name; d.open = opened.has(key);
      const sm = el("summary"); sm.append(el("span", "no mono", String(n + 1).padStart(2, "0")), el("span", "nm", name), el("span", "go", "›"));
      d.append(sm);
      const inner = el("div", "inner"); d.append(inner);
      let built = false;
      const build = () => {
        if (built) return; built = true;
        const fig = el("div", "fig fig3"); inner.append(fig); T.Ex3D.mount(fig, ex.fig, ex);
        inner.append(el("p", "hint legend", "Orange: Zielmuskeln. Grau: nicht beteiligt. Ziehen dreht die Figur."));
        if (info) inner.append(el("p", "mono hint", info));
        const mu = el("div", "chips"); (ex.m || []).forEach(k => mu.append(el("span", "chip", (T.MUSCLES && T.MUSCLES[k] ? T.MUSCLES[k].name : k)))); inner.append(mu);
        inner.append(el("p", null, ex.why));
        if (ex.tag) inner.append(el("span", "tag " + (ex.tag === "belegt" ? "b" : "p"), ex.tag));
        const ol = el("ol"); ex.steps.forEach(s => ol.append(el("li", null, s))); inner.append(el("h3", null, "Ablauf"), ol);
        const ul = el("ul"); ex.mistakes.forEach(s => ul.append(el("li", null, s))); inner.append(el("h3", null, "Typische Fehler"), ul);
        const b = el("button", "link big", "Im Körpermodell zeigen ›"); b.type = "button"; b.onclick = () => { T.focusMuscle = (ex.m || [])[0]; T.go("koerper"); }; inner.append(b);
      };
      d.addEventListener("toggle", () => { if (d.open) { opened.add(key); build(); } else opened.delete(key); });
      if (d.open) build();
      list.append(d);
    });
  }
  T.register({ id: "kraft", label: "Kraft", init, update });
})();
