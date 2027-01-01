(function () {
  const T = window.TSP = { pages: {}, order: [], cur: null, ev: {} };
  T.SID = "1kh6-oa0xnyINEVQRPxLk9_3LDQJrPGM9qfQd7HE8jRo";
  T.PLAN_START = new Date(2026, 10, 9);
  T.RACE = new Date(2027, 2, 22);
  T.DAYN = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
  T.S = { plan: [], checks: [], weeks: [], kraftSheet: [], feedback: [], kraftLog: {}, tests: [], testsLoaded: false, loaded: false, error: null, db: null, mcp: null, stamp: null };

  const $ = T.$ = id => document.getElementById(id);
  T.el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  T.pd = s => { const m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})/.exec(String(s || "")); return m ? new Date(+m[3], +m[2] - 1, +m[1]) : null; };
  T.key = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  T.fmt = d => String(d.getDate()).padStart(2, "0") + "." + String(d.getMonth() + 1).padStart(2, "0") + ".";
  T.fmtFull = d => T.fmt(d) + d.getFullYear();
  T.num = s => { const n = parseFloat(String(s == null ? "" : s).replace(",", ".")); return isNaN(n) ? null : n; };
  T.toSec = s => { const m = /^(\d+):(\d\d)/.exec(String(s || "")); return m ? +m[1] * 60 + +m[2] : null; };
  T.mmss = s => Math.floor(s / 60) + ":" + String(Math.round(s % 60)).padStart(2, "0");
  T.de = (n, d) => n.toFixed(d == null ? 1 : d).replace(".", ",");
  T.today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  T.curIdx = () => { const t = T.today(); return Math.floor((Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) - Date.UTC(2026, 10, 9)) / 864e5 / 7); };
  T.wkId = i => "W" + String(i + 1).padStart(2, "0");
  T.weekDays = i => Array.from({ length: 7 }, (_, k) => new Date(2026, 10, 9 + i * 7 + k));
  T.byDate = rows => { const o = {}; rows.forEach(r => { const d = T.pd(r[0]); if (d) o[T.key(d)] = r; }); return o; };
  T.limitOf = p => { const m = /nicht schneller als (\d:\d\d)/.exec(String((p || [])[6] || "")); return m ? T.toSec(m[1]) : null; };
  T.on = (e, f) => { (T.ev[e] = T.ev[e] || []).push(f); };
  T.emit = e => (T.ev[e] || []).forEach(f => { try { f(); } catch (x) { console.error(x); } });
  T.esc = s => String(s == null ? "" : s);

  function values(res) {
    const p = res && (res.payload != null ? res.payload : res);
    const v = p && (p.values || (p.content && p.content.values));
    return Array.isArray(v) ? v : [];
  }

  // ---------- Daten aus dem Sheet (über die Web App) ----------
  function apply(j) {
    const S = T.S;
    S.plan = j.plan || []; S.checks = j.checks || []; S.weeks = j.weeks || []; S.kraftSheet = j.kraft || []; S.feedback = j.feedback || [];
    S.kraftLog = {}; S.tests = []; S.fuss = [];
    (j.appdata || []).forEach(x => {
      if (x.c === "kraft") S.kraftLog[x.d.week + "-" + x.d.unit] = x.d;
      else if (x.c === "hamtest") S.tests.push(x.d);
      else if (x.c === "fusscheck") S.fuss.push(x.d);
    });
    S.tests.sort((a, b) => b.createdAt - a.createdAt); S.fuss.sort((a, b) => b.createdAt - a.createdAt);
    S.loaded = true; S.testsLoaded = true; S.stamp = new Date(j.stamp || Date.now()); S.lastSync = j.lastSync || "";
  }
  T.load = async function () {
    const S = T.S;
    S.error = null; S.db = S.db || makeDb();
    if (!S.loaded) { const c = T.api.cache.read(); if (c) { apply(c); S.fromCache = true; T.emit("data"); } }
    if (!T.api.configured()) { S.error = T.api.msg({ code: "setup" }); S.setup = true; T.emit("data"); return; }
    try {
      const j = await T.api.call("get");
      apply(j); S.fromCache = false; T.api.cache.write(j);
    } catch (e) { S.error = T.api.msg(e); }
    T.emit("data");
  };
  T.watchDb = function () { T.S.db = T.S.db || makeDb(); };
  // Kleine Ablage mit der Schnittstelle der früheren Datenbank: collection(name).doc(id).set(data)
  function makeDb() {
    return {
      collection(name) {
        return { doc(id) { return { async set(data) {
          await T.api.call("put", { collection: name, id: String(id), data });
          const S = T.S;
          if (name === "kraft") S.kraftLog[data.week + "-" + data.unit] = data;
          else if (name === "hamtest") { S.tests = S.tests.filter(x => String(x.createdAt) !== String(id)); S.tests.unshift(data); S.tests.sort((a, b) => b.createdAt - a.createdAt); }
          else if (name === "fusscheck") { S.fuss = S.fuss || []; S.fuss.unshift(data); }
          T.emit("data"); T.buildNav();
        } }; }, onSnapshot() {} };
      }
    };
  }

  // ---------- Kommentare im Sheet ----------
  T.addFeedback = async function (text) {
    const S = T.S, now = new Date(), wk = T.wkId(Math.max(0, T.curIdx()));
    await T.api.call("feedback", { text, week: wk });
    S.feedback.push(["f-" + now.getTime(), T.fmtFull(now), wk, text, "App"]);
    T.emit("data");
  };
  T.notesForWeek = wk => T.S.feedback.filter(r => r[2] === wk && r[3]).map(r => ({ t: +String(r[0]).replace(/\D/g, ""), text: r[3], date: r[1] })).sort((a, b) => b.t - a.t);

  T.setKraft = async function (i, u, status) {
    const db = T.S.db; if (!db) throw { code: "no_db" };
    await db.collection("kraft").doc(T.wkId(i) + "-" + u).set({ week: T.wkId(i), unit: u, status: status || "", updatedAt: Date.now() });
  };
  T.kraftState = function (i, u) {
    const own = T.S.kraftLog[T.wkId(i) + "-" + u];
    if (own && own.status) return own.status;
    if (own && own.status === "") return null;
    const P = T.byDate(T.S.plan), C = T.byDate(T.S.checks);
    for (const d of T.weekDays(i)) {
      const p = P[T.key(d)] || [], c = C[T.key(d)] || [];
      if (p[7] === u) { const v = String(c[18] || "").trim().toLowerCase(); if (v === "ja") return "gemacht"; if (v === "nein") return "ausgefallen"; }
    }
    return null;
  };

  // ---------- Auswertungen ----------
  const SIDE = { l: /links|linke/i, r: /rechts|rechte/i };
  T.sideHit = (text, s) => { if (!s) return true; const l = SIDE.l.test(text), r = SIDE.r.test(text); return (!l && !r) || (s === "l" ? l : r); };
  // Meldungen zu einem Körperbereich (Kommentare im Sheet und Check-ins). Gibt nur Daten zurück, keine Texte.
  T.mentions = function (kw, side, days) {
    const since = Date.now() - (days || 21) * 864e5, out = [];
    T.S.feedback.forEach(r => { const t = +String(r[0]).replace(/\D/g, ""); if (t >= since && kw.test(r[3] || "") && T.sideHit(r[3] || "", side)) out.push(t); });
    T.S.checks.forEach(c => {
      const d = T.pd(c[0]); const text = [c[16], c[21]].filter(Boolean).join(". ");
      if (d && d.getTime() >= since && d.getTime() <= Date.now() && kw.test(text) && T.sideHit(text, side)) out.push(d.getTime());
    });
    const days_ = [...new Set(out.map(t => T.fmt(new Date(t))))];
    return days_;
  };
  T.paceStats = function (i) {
    const P = T.byDate(T.S.plan), C = T.byDate(T.S.checks), now = T.today();
    let runs = 0, over = 0, sum = 0;
    T.weekDays(i).forEach(d => {
      if (d > now) return;
      const p = P[T.key(d)] || [], c = C[T.key(d)] || [], l = T.limitOf(p), pc = T.toSec(c[7]);
      if (l && pc) { runs++; if (pc < l) { over++; sum += l - pc; } }
    });
    return { runs, over, avg: over ? Math.round(sum / over) : 0 };
  };
  T.lastTest = () => T.S.tests[0] || null;

  // ---------- Router und Menü ----------
  const ICON = {
    heute: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.2 2"/>',
    woche: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    kraft: '<path d="M3 9v6M6 7v10M18 7v10M21 9v6M6 12h12"/>',
    koerper: '<circle cx="12" cy="5" r="2.2"/><path d="M12 8v6M7 10l5-1.5 5 1.5M12 14l-3.5 7M12 14l3.5 7"/>',
    verlauf: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    fuss: '<path d="M9 3v9c0 2-3 3-3 6 0 2 1 3 3 3h9c2 0 3-1 3-3 0-2-2-3-4-4l-2-2V3z"/>',
    test: '<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4h6v3H9zM9 12l2 2 4-4"/>'
  };
  T.register = function (p) { T.pages[p.id] = p; T.order.push(p.id); T.order.sort((a, b) => ["heute", "woche", "kraft", "koerper", "verlauf", "fuss", "test"].indexOf(a) - ["heute", "woche", "kraft", "koerper", "verlauf", "fuss", "test"].indexOf(b)); };
  T.go = id => { if (location.hash.slice(1) === id) route(); else location.hash = id; };
  T.testPending = () => !!(T.S.db && T.S.testsLoaded && !T.S.tests.length);

  const MAIN = ["heute", "woche", "kraft"], DOTS = '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>';
  const GROUPS = [["Auswertung", ["koerper", "verlauf"]], ["Checks", ["fuss", "test"]]];
  const INFO = { koerper: "Muskeln, Sehnen und Bänder in 3D", verlauf: "Wochenkilometer und Tempo gegen Grenze", fuss: "Skizze, Druckpunkte und Einordnung", test: "Hamstring links und rechts, einmal machen" };
  const shown = id => T.pages[id] && !(T.pages[id].hidden && T.pages[id].hidden());
  const badge = id => !!(T.pages[id].badge && T.pages[id].badge());
  const svg = d => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + "</svg>";
  T.countdown = () => { const left = Math.ceil((T.RACE - T.today()) / 864e5); return left > 0 ? "noch " + left + " Tage bis zum Start (Annahme 22.03.)" : "Rennwoche"; };
  function link(id, icon, label, current, mark) {
    const b = T.el("button"); b.type = "button"; b.innerHTML = svg(icon); b.append(T.el("span", null, label));
    if (current) b.setAttribute("aria-current", "page");
    if (mark) { const i = T.el("i", "badge"); i.setAttribute("role", "img"); i.setAttribute("aria-label", "offen"); b.append(i); }
    b.onclick = () => T.go(id); return b;
  }
  T.buildNav = function () {
    const rest = GROUPS.flatMap(g => g[1]).filter(shown), nav = $("tabs"), side = $("side");
    nav.replaceChildren(...MAIN.map(id => link(id, ICON[id], T.pages[id].label, T.cur === id, badge(id))),
      link("mehr", DOTS, "Mehr", T.cur === "mehr" || rest.includes(T.cur), rest.some(badge)));
    const brand = T.el("a", "brand"); brand.href = "#heute"; brand.append(T.el("b", null, "KRAFT"), " Training");
    const out = [brand, ...MAIN.map(id => link(id, ICON[id], T.pages[id].label, T.cur === id, badge(id)))];
    GROUPS.forEach(([name, ids]) => { const on = ids.filter(shown); if (on.length) out.push(T.el("div", "group", name), ...on.map(id => link(id, ICON[id], T.pages[id].label, T.cur === id, badge(id)))); });
    const push = T.el("div", "push"), look = T.el("button"); look.type = "button"; look.innerHTML = svg(LOOK); look.append(T.el("span", null, "Darstellung")); look.onclick = () => T.ui.look();
    side.replaceChildren(...out, push, look, T.el("div", "me", T.countdown()));
  };
  const LOOK = '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>', HELP = '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.4 2.3c-.6.3-.9.8-.9 1.6M12 16.6h.01"/>';
  // Seite Mehr: gleiche Gruppen wie die Seitenleiste
  let moreRoot;
  function moreUpdate() {
    if (!moreRoot) return;
    const row = (icon, label, info, fn, mark) => {
      const li = T.el("li"), b = T.el("button", "morerow"); b.type = "button"; b.innerHTML = svg(icon);
      const t = T.el("span", "t"); t.append(T.el("b", null, label), T.el("small", null, info)); b.append(t);
      if (mark) b.append(T.el("span", "chip warn", "Offen"));
      b.append(T.el("span", "go", "›")); b.onclick = fn; li.append(b); return li;
    };
    const out = [T.el("h1", null, "Mehr")];
    const group = (name, rows) => { if (!rows.length) return; const ul = T.el("ul", "list"); ul.append(...rows); const g = T.el("section"); g.append(T.el("h2", null, name), ul); out.push(g); };
    GROUPS.forEach(([name, ids]) => group(name, ids.filter(shown).map(id => row(ICON[id], T.pages[id].label, INFO[id], () => T.go(id), badge(id)))));
    group("App", [row(LOOK, "Darstellung", "Dunkel, Hell oder wie das System", () => T.ui.look()), row(HELP, "Hilfe", "So findest du dich zurecht", () => $("helpBtn").click())]);
    moreRoot.replaceChildren(...out);
  }
  T.pages.mehr = { id: "mehr", label: "Mehr", init: r => { moreRoot = r; moreUpdate(); }, update: moreUpdate };

  function route() {
    let id = location.hash.slice(1);
    if (!T.pages[id]) id = "heute";
    if (T.cur && T.pages[T.cur] && T.pages[T.cur].hide) T.pages[T.cur].hide();
    T.cur = id;
    const views = $("views"), p = T.pages[id];
    [...views.children].forEach(c => c.hidden = true);
    let box = $("view-" + id);
    if (!box) {
      box = T.el("section", "page"); box.id = "view-" + id; views.append(box); p.init(box);
      if (GROUPS.some(g => g[1].includes(id))) { const back = T.el("button", "back", "‹ Mehr"); back.type = "button"; back.onclick = () => T.go("mehr"); box.prepend(back); } p._dirty = false;
    }
    box.hidden = false;
    document.querySelector(".app").classList.toggle("wide", !!p.wide);
    if (p._dirty && p.update) { p.update(); p._dirty = false; }
    if (p.show) p.show();
    T.buildNav(); $("barTitle").textContent = p.label;
    window.scrollTo(0, 0);
  }
  T.route = route;

  T.on("data", () => {
    T.order.concat("mehr").forEach(id => { const p = T.pages[id]; if (!$("view-" + id)) return; if (T.cur === id && p.update) p.update(); else p._dirty = true; });
    T.buildNav();
    document.body.classList.toggle("loading", !T.S.loaded && !T.S.error);
  });

  T.help = [
    "Unten wechselst du die Seite, am Desktop links. Heute ist der Start: Sync, nächstes Training, Kraft abhaken, Wochenkilometer.",
    "Woche: Plan der Woche. Tag antippen zeigt Zweck, Grenze und deine Daten. Unten schreibst du Kommentare.",
    "Kraft: Haken für Kraft A und B, dazu jede Übung als Animation mit Ausführung.",
    "Körper: 3D Modell. Ziehen dreht, zwei Finger zoomen, Muskel antippen zeigt Nutzen und deinen persönlichen Hinweis.",
    "Verlauf: Wochenkilometer und Tempo gegen Grenze.",
    "Fuß: Skizze des rechten Fußes außen und innen. Punkt antippen, drücken, Schmerz eintragen. Unten die Einordnung nach den Ottawa Regeln.",
    "Mehr: Körper, Verlauf, Fuß Check, Hamstring Test und Darstellung (Dunkel, Hell, System).",
    "Kommentare einer Woche verschwinden danach aus der Ansicht und bleiben im Sheet, Tab Feedback."
  ];
})();
