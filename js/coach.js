// Kurzeinschätzung: Status der Woche rechnet die App aus den Daten, Ziel, Hinweise und Begründung schreibt Claude in den Tab AppDaten (Sammlung coach, ID ist die Woche)
(function () {
  const T = window.TSP, S = T.S;
  const REST = T.REST = /Ruhetag|Krank|Laufpause/;
  T.clampWk = () => Math.max(0, Math.min(18, T.curIdx()));
  T.weekData = function (i) {
    const P = T.byDate(S.plan), C = T.byDate(S.checks), today = T.today();
    return T.weekDays(i).map((d, k) => {
      const key = T.key(d), p = P[key] || null, c = C[key] || [], pp = p || [], rest = REST.test(pp[4] || "");
      return { d, k, i, key, p, c, rest, soll: T.num(pp[5]) != null ? T.num(pp[5]) : (T.num(c[4]) || 0), ist: T.num(c[5]) || 0, past: d < today, today: key === T.key(today) };
    });
  };
  // Letzter Eintrag von Claude, nicht aus einer künftigen Woche
  T.coach = function () {
    const now = T.wkId(T.clampWk()), ids = Object.keys(S.coach || {}).filter(k => k <= now).sort();
    if (!ids.length) return null;
    const c = S.coach[ids[ids.length - 1]], d = /^(\d{4})-(\d\d)-(\d\d)$/.exec(c.stand || ""), day = d ? new Date(+d[1], +d[2] - 1, +d[3]) : null;
    return Object.assign({}, c, { day, old: !day || (T.today() - day) / 864e5 > 8 || ids[ids.length - 1] !== now });
  };
  // Regeln: Schmerz (Skala 1 bis 10, 1 ist kein Schmerz), Umfang, Tempo, Schlaf, Ruhe-HF. Lücken zählen nicht als gut, sie werden genannt
  T.assess = function () {
    const wk = T.weekData(T.clampWk()), today = T.today(), C = T.byDate(S.checks), P = T.byDate(S.plan), hints = [];
    const back = n => Array.from({ length: n }, (_, k) => { const d = new Date(today); d.setDate(d.getDate() - k); return { d, c: C[T.key(d)] || [], p: P[T.key(d)] || [] }; });
    const name = d => { const n = Math.round((today - d) / 864e5); return n === 0 ? "Heute" : n === 1 ? "Gestern" : T.DAYN[(d.getDay() + 6) % 7]; };
    let soll = 0, ist = 0, total = 0, missed = 0, level = 0;
    wk.forEach(x => { total += x.soll; ist += x.ist; if (x.past || (x.today && x.ist)) { soll += x.soll; if (x.past && x.soll && !x.ist) missed++; } });
    const up = (l, t) => { level = Math.max(level, l); hints.push({ l, t }); };
    const pain = back(3).find(x => T.num(x.c[15]) >= 3);
    if (pain) { const v = T.num(pain.c[15]); up(v >= 4 ? 2 : 1, name(pain.d) + " Schmerz " + v + " von 10" + (pain.c[16] ? " (" + pain.c[16] + ")" : "") + ". Umfang senken, bei verändertem Laufstil stoppen."); }
    if (ist > soll * 1.15 && ist - soll >= 4) up(1, T.de(ist - soll, 0) + " km über Plan. Nichts mehr dazupacken.");
    const gap = x => { const l = T.limitOf(x.p), v = T.toSec(x.c[7]); return l && v ? l - v : 0; }, fast = back(7).filter(x => gap(x) >= 10);
    if (fast.length) up(fast.length > 1 || gap(fast[0]) >= 20 ? 1 : 0, name(fast[0].d) + " " + fast[0].c[7] + " statt höchstens " + T.mmss(T.limitOf(fast[0].p)) + " gelaufen. Nächster Lauf bewusst langsamer.");
    const sl = back(3).map(x => T.num(x.c[14])).filter(v => v != null), av = sl.length ? sl.reduce((a, b) => a + b, 0) / sl.length : null;
    if (av != null && av < 6.5) up(1, "Im Schnitt nur " + T.de(av) + " h Schlaf in den letzten Nächten.");
    const hr = back(2).map(x => T.num(x.c[24])).find(v => v != null);
    if (hr != null && hr >= 5) up(1, "Ruhe-HF " + T.de(hr, 0) + " über deinem Schnitt. Heute ruhig angehen.");
    if (missed >= 2) up(1, missed + " Läufe nicht erfasst. Nicht nachholen.");
    if (hints.filter(h => h.l).length >= 3) level = 2;
    hints.sort((a, b) => b.l - a.l);
    const word = ["Auf Kurs", "Aufpassen", "Bremsen"][level], cls = ["good", "warn", "bad"][level];
    return { level, word, cls, hints: hints.map(h => h.t), soll, ist, total, sleep: av, hr };
  };
  // Aufklappbare Zeile: Titel, kurzer Wert, Inhalt erst auf Tipp
  const open = new Set();
  T.fold = function (title, value, body, key) {
    const k = key || title, d = T.el("details", "fold"), s = T.el("summary"); s.append(T.el("span", "nm", title));
    if (value) s.append(T.el("span", "val", value));
    s.append(T.el("span", "go", "›")); d.append(s);
    const inner = T.el("div", "inner"); inner.append(...[].concat(body).map(x => typeof x === "string" ? T.el("p", null, x) : x)); d.append(inner);
    d.open = open.has(k); d.addEventListener("toggle", () => { if (d.open) open.add(k); else open.delete(k); });
    return d;
  };
})();
