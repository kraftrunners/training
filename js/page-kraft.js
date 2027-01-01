(function () {
  const T = window.TSP, el = T.el, S = T.S;
  let root, sess = "A", hint = "", pick = null; // pick: gewählter Tag (Schlüssel), "base" oder null für automatisch
  const norm = s => String(s || "").toLowerCase().replace(/\s+/g, " ").trim();
  const EXN = () => Object.keys(T.EX).reduce((o, k) => (o[norm(k)] = k, o), {});
  function sheetPlan() {
    const map = EXN(), out = { A: [], B: [], adj: null }; let cur = null;
    (S.kraftSheet || []).forEach(r => {
      const joined = (r || []).join(" ");
      // Block "KRAFT BIS … (gilt bis TT.MM.JJJJ)": Beinübungen für einzelne Tage, Spalte E nennt die Tage
      if (/^\s*Kraft bis\b/i.test((r || [])[0] || "")) {
        const u = /gilt bis (\d{1,2}\.\d{1,2}\.\d{4})/i.exec(joined), until = u && T.pd(u[1]);
        out.adj = { title: String(r[0]).replace(/\s*\(gilt bis.*$/i, ""), until, rule: "", items: [] }; cur = "adj"; return;
      }
      if (cur === "adj") {
        const name = map[norm(r[1])];
        if (name) { // "Ersatz: Name, Name" in der Spalte Ausführung: gleichwertige Geräte, falls das erste belegt ist
          const alt = /Ersatz:\s*([^.]+)/i.exec(r[5] || "");
          out.adj.items.push({ name, sets: [r[2], r[3]].filter(Boolean).join(" · "), info: [r[2], r[3], r[5]].filter(Boolean).join(" · "), days: r[4] || "", alt: alt ? alt[1].split(",").map(a => map[norm(a)]).filter(Boolean) : [] }); return; }
        if (/^Regel/i.test(r[0] || "")) { out.adj.rule = r[0]; return; }
      }
      const m = /(?:STR|Kraft)\s*([AB])\b/i.exec(joined);
      let hit = null; (r || []).forEach(c => { if (map[norm(c)]) hit = map[norm(c)]; });
      if (m && !hit) { cur = m[1].toUpperCase(); return; }
      if (hit && cur && cur !== "adj") { const rest = (r || []).filter(c => c && map[norm(c)] !== hit && norm(c) !== norm(hit)).join(" · "); out[cur].push({ name: hit, info: rest }); }
    });
    if (!out.A.length && !out.B.length) {
      out.A = ["Kniebeuge (Back Squat)", "Kreuzheben", "Ausfallschritt rückwärts", "Wadenheben (Multipresse)", "Pogo Hops", "Side Hops", "Countermovement Jumps (Box)", "Plank", "Side Plank"].map(n => ({ name: n, info: "" }));
      out.B = ["Latzug", "Klimmzüge", "Beinbeuger (Leg Curls)", "Leg Extension (liegend)", "Soleus-Wadenheben einbeinig", "Kabelrudern V-Griff", "Military Press"].map(n => ({ name: n, info: "" }));
      out.fallback = true;
    }
    if (out.adj && (!out.adj.until || out.adj.until < T.today())) out.adj = null;
    return out;
  }
  // Angepasste Einheit für einen Tag: neue Beinübungen plus Oberkörper und Rumpf aus dem Grundprogramm mit 2 Sätzen
  const LEG = ["quad", "hamstring", "waden", "soleus", "adduktoren"];
  const isLeg = n => (T.EX[n].m || []).some(k => LEG.includes(k));
  // Zusatz "(ohne Gym)" am Tag: nur Plank und Side Plank statt Oberkörper an Geräten
  const HOME = ["Plank", "Side Plank"];
  function dayPlan(plan, u, key) {
    if (!plan.adj || !plan[u]) return null;
    const d = key.slice(8, 10) + "." + key.slice(5, 7) + ".", out = []; let home = false;
    plan.adj.items.forEach(x => {
      const i = x.days.indexOf(d); if (i < 0) return;
      const m = /^\s*\(([^)]+)\)/.exec(x.days.slice(i + d.length));
      if (m && /ohne Gym/i.test(m[1])) home = true;
      out.push({ name: x.name, info: (m ? m[1].charAt(0).toUpperCase() + m[1].slice(1) + " · " : "") + x.info });
      x.alt.forEach(a => out.push({ name: a, alt: x.name, info: "Ersatz für " + x.name + ", nicht zusätzlich · " + x.sets }));
    });
    if (!out.length) return null;
    return Object.assign(out.concat(plan[u].filter(x => home ? HOME.includes(x.name) : !isLeg(x.name)).map(x => ({ name: x.name, info: x.info.replace(/\b\d(?:-\d)?×/, "2×") }))), { home });
  }
  const dayOf = key => new Date(+key.slice(0, 4), +key.slice(5, 7) - 1, +key.slice(8, 10));
  const wkOf = key => { const d = dayOf(key); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 10, 9)) / 864e5 / 7); };
  // Tage dieser Woche und danach, an denen die Einheit im Plan steht und angepasst ist
  function adjDays(plan, u) {
    const P = T.byDate(S.plan), from = T.curIdx();
    return Object.keys(P).sort().filter(k => P[k][7] === u && wkOf(k) >= from && dayPlan(plan, u, k));
  }
  T.kraftAdjusted = key => { const p = T.byDate(S.plan)[key]; return p && p[7] ? dayPlan(sheetPlan(), p[7], key) : null; };
  T.openKraft = (u, key) => { if (u === "A" || u === "B") sess = u; pick = key || null; const k = T.pages.kraft; if (document.getElementById("view-kraft")) k._dirty = true; T.go("kraft"); };
  function init(r) {
    root = r;
    root.innerHTML = `
      <header class="head"><h1 id="kTitle">Kraft A</h1></header>
      <div class="pill" id="kTabs" role="group" aria-label="Einheit wählen"></div>
      <section class="card hero" id="kHero"></section>
      <div id="kList" class="acc"></div>
      <section class="folds" id="kMore"></section>`;
    update();
  }
  function setK(wk, u, status) {
    S.kraftLog[T.wkId(wk) + "-" + u] = { week: T.wkId(wk), unit: u, status, updatedAt: Date.now() };
    hint = ""; update();
    T.setKraft(wk, u, status).catch(e => { hint = T.api.msg(e) + " Der Haken ist noch nicht im Sheet."; update(); });
  }
  // Haken je Übung liegen nur auf dem Gerät. Ist alles abgehakt, geht die Einheit als gemacht ins Sheet
  const TK = "tsp.ex", ticks = () => { try { return JSON.parse(localStorage.getItem(TK)) || {}; } catch (e) { return {}; } };
  const tickKey = (wk, u, day) => T.wkId(wk) + "-" + u + (day ? "-" + day : "");
  function saveTicks(k, arr) { const a = ticks(); a[k] = arr; Object.keys(a).sort().slice(0, -8).forEach(x => delete a[x]); try { localStorage.setItem(TK, JSON.stringify(a)); } catch (e) {} }
  T.kraftCount = (u, key) => { const plan = sheetPlan(), adj = dayPlan(plan, u, key), all = (adj || plan[u]).filter(x => !x.alt); return [(ticks()[tickKey(wkOf(key), u, adj ? key : "")] || []).length, all.length]; };
  const opened = new Set();
  function update() {
    if (!root) return;
    const plan = sheetPlan(), tabs = T.$("kTabs"); tabs.replaceChildren();
    ["A", "B"].forEach(k => { const b = el("button", null, "Kraft " + k); b.type = "button"; b.setAttribute("aria-pressed", String(k === sess)); b.onclick = () => { sess = k; pick = null; update(); }; tabs.append(b); });
    const days = adjDays(plan, sess), day = pick === "base" ? null : days.includes(pick) ? pick : days[0] || null;
    const list_ = day ? dayPlan(plan, sess, day) : plan[sess];
    T.$("kTitle").textContent = "Kraft " + sess;
    const wk = day ? wkOf(day) : Math.max(0, Math.min(18, T.curIdx())), st = T.kraftState(wk, sess), done = st === "gemacht", hero = T.$("kHero");
    hero.replaceChildren();
    hero.append(el("div", "lab", day ? T.wkId(wk) + " · " + T.DAYN[(dayOf(day).getDay() + 6) % 7] + " " + T.fmt(dayOf(day)) : T.wkId(wk) + " · diese Woche"), el("div", "big", done ? "Gemacht" : st === "ausgefallen" ? "Ausgelassen" : "Offen"));
    const row = el("div", "tg"), t = el("div", "t"); t.append(el("b", null, "Kraft " + sess + " gemacht"), el("small", null, list_.filter(x => !x.alt).length + " Übungen"));
    const sw = el("button", "sw"); sw.type = "button"; sw.setAttribute("role", "switch"); sw.setAttribute("aria-checked", String(done)); sw.setAttribute("aria-label", "Kraft " + sess + " gemacht");
    sw.onclick = () => setK(wk, sess, done ? "" : "gemacht");
    row.append(t, sw); hero.append(row);
    const cov = T.kraftCovered(wk, sess), covP = Object.keys(cov);
    if (covP.length && !done) hero.append(el("p", "note", T.partNames(covP) + " hast du diese Woche schon frei trainiert. Das zählt hier mit."));
    const other = () => { if (done || wk !== T.curIdx()) return; const b = el("button", "link", "An einem anderen Tag gemacht"); b.type = "button"; b.onclick = () => T.kraftDialog(null, sess); hero.append(b); };
    const skip = () => { if (st === "ausgefallen" || done) return; const sk = el("button", "link", "Ausgelassen markieren"); sk.type = "button"; sk.onclick = () => setK(wk, sess, "ausgefallen"); hero.append(sk); };
    if (hint) hero.append(el("p", "hint err", hint));
    if (plan.adj) {
      const planned = T.weekDays(wk).some(d => (T.byDate(S.plan)[T.key(d)] || [])[7] === sess);
      if (!day && !planned) hero.append(el("p", "note", "Kraft " + sess + " steht diese Woche nicht im Plan. Unten siehst du das Grundprogramm."));
      if (days.length) {
        const ch = el("div", "chips"); ch.setAttribute("role", "group"); ch.setAttribute("aria-label", "Version wählen");
        days.map(k => [k, T.DAYN[(dayOf(k).getDay() + 6) % 7] + " " + T.fmt(dayOf(k))]).concat([["base", "Grundprogramm"]]).forEach(([k, t]) => {
          const b = el("button", "chip kday", t); b.type = "button"; b.setAttribute("aria-pressed", String(k === (day || "base"))); b.onclick = () => { pick = k; update(); }; ch.append(b);
        });
        hero.append(ch);
      }
      if (day) hero.append(el("p", "note", list_.home ? "Angepasst: kurze Einheit ohne Gym, 2 Sätze." : "Angepasst: neue Beinübungen, 2 Sätze, keine Sprünge."));
    }
    other(); skip();

    const mo = T.$("kMore"); mo.replaceChildren();
    if (plan.adj && plan.adj.rule) mo.append(T.fold("Regeln für diese Übungen", "", [plan.adj.rule.replace(/^Regeln?:\s*/i, "")], "k-rule"));
    mo.append(T.fold("Warum Kraft", "", ["Sie macht Sehnen, Waden und Gesäß belastbar für sechs Tage. Lässt du sie aus, trägt beim Laufen mehr Last auf Sehnen und Hamstring. Das ist plausibel, im Einzelnen nicht sicher belegt."], "k-why"));
    if (plan.fallback) mo.append(el("p", "hint", "Übungsliste aus dem Standardprogramm, der Tab Kraft konnte nicht gelesen werden."));
    const tk = tickKey(wk, sess, day || ""), ticked = new Set(ticks()[tk] || []), need = list_.filter(x => !x.alt && T.EX[x.name]).map(x => x.name);
    const list = T.$("kList"); list.replaceChildren();
    list_.forEach(({ name, info, alt }) => {
      const ex = T.EX[name]; if (!ex) return;
      const d = el("details", "ex-acc"), key = sess + (day || "") + name; d.open = opened.has(key);
      const sm = el("summary"); const nm = el("span", "nm", name); if (alt) nm.append(el("small", "kalt", "Ersatz, falls " + alt + " belegt ist"));
      if (alt) sm.append(el("span", "no", "oder"));
      else {
        const on = done || ticked.has(name) || !!cov[T.kraftPart(name)], ck = el("button", "ck" + (on ? " on" : "")); ck.type = "button"; ck.setAttribute("role", "checkbox"); ck.setAttribute("aria-checked", String(on)); ck.setAttribute("aria-label", name + " gemacht"); ck.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
        ck.onclick = e => {
          e.preventDefault(); e.stopPropagation();
          if (!done && cov[T.kraftPart(name)]) return; // schon frei gemacht, ändern über Kraft eintragen
          const set = new Set(done ? need : ticked); if (on) set.delete(name); else set.add(name);
          saveTicks(tk, [...set]);
          if (need.every(n => set.has(n) || cov[T.kraftPart(n)])) setK(wk, sess, "gemacht"); else if (done) setK(wk, sess, ""); else update();
        };
        sm.append(ck);
        const sets = (String(info || "").match(/\d(?:-\d)?×[^·,]+/) || [""])[0].trim(); if (sets) nm.append(el("small", "kalt", sets));
      }
      sm.append(nm, el("span", "go", "›"));
      d.append(sm);
      const inner = el("div", "inner"); d.append(inner);
      let built = false;
      const build = () => {
        if (built) return; built = true;
        const fig = el("div", "fig fig3"); inner.append(fig); T.Ex3D.mount(fig, ex.fig, ex);
        if (info) inner.append(el("p", "hint", info));
        const mu = el("div", "chips"); (ex.m || []).forEach(k => { const b = el("button", "chip", (T.MUSCLES && T.MUSCLES[k] ? T.MUSCLES[k].name : k) + " ›"); b.type = "button"; b.onclick = () => { T.focusMuscle = k; T.go("koerper"); }; mu.append(b); }); inner.append(mu);
        const ol = el("ol"); ex.steps.forEach(s => ol.append(el("li", null, s)));
        const ul = el("ul"); ex.mistakes.forEach(s => ul.append(el("li", null, s)));
        const why = [el("p", null, ex.why)]; if (ex.tag) why.push(el("span", "tag " + (ex.tag === "belegt" ? "b" : "p"), ex.tag));
        inner.append(T.fold("Ablauf", "", [ol], "x-ablauf"), T.fold("Typische Fehler", "", [ul], "x-fehler"), T.fold("Wozu", "", why, "x-wozu"));
      };
      d.addEventListener("toggle", () => { if (d.open) { opened.add(key); build(); } else opened.delete(key); });
      if (d.open) build();
      list.append(d);
    });
  }
  T.register({ id: "kraft", label: "Kraft", init, update });
})();
