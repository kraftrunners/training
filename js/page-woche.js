(function () {
  const T = window.TSP, el = T.el, S = T.S;
  let root, offset = 0, selDay = null, rec = null, base = "";
  const WHY = [
    [/Back-to-back/, "Zwei Tage hintereinander lehren deinen Körper, mit müden Beinen weiterzulaufen. Das ist der Kern von TSP.", "Läufst du Tag 1 zu schnell, wird Tag 2 zur Belastungsprobe statt zum Training."],
    [/Longrun/, "Zeit auf den Beinen: Sehnen, Muskeln und Magen gewöhnen sich an lange Belastung. Tempo ist hier kein Ziel.", "Mehr Ermüdung und längere Erholung ohne Zusatznutzen für ein 6-Tage-Rennen. Du übst ein Tempo, das du bei TSP nie laufen wirst."],
    [/Intervall/, "Intervalle gehören gerade nicht zum Plan. Dein Ziel ist Verträglichkeit über sechs Tage.", "Schnelles Laufen belastet den Hamstring am stärksten."],
    [/Steady/, "Ein kontrollierter Reiz bei RPE 4 bis 5.", "Wird Steady zum Rennen, fehlt die Frische für Kraft und Longrun."],
    [/Locker/, "Aerobe Basis aufbauen und dabei erholen. RPE 2 bis 3, du sprichst in ganzen Sätzen.", "Aus einem Erholungstag wird ein Belastungstag. Die Müdigkeit summiert sich über die Woche."],
    [/Ruhetag/, "Anpassung passiert in der Erholung. Optional 20 Minuten Mobility oder Yoga.", "Ohne Ruhetag startest du die Woche mit Restmüdigkeit."],
    [/Krank/, "Gesund werden geht vor.", "Ein zu früher Einstieg verlängert oft die Pause."]
  ];
  const KRAFT_WHY = { A: "Kraft A (Dienstag): Beine und Rumpf schwer, dazu Sprünge. Baut Kraft für Bergauf und Bergab auf.", B: "Kraft B (Donnerstag): Beinbeuger, Quadrizeps, Waden und Zug. Hamstring und Soleus bekommen hier ihre Arbeit." };
  const idx = () => Math.max(0, Math.min(18, T.curIdx() + offset));

  function init(r) {
    root = r;
    root.innerHTML = `
      <header class="head">
        <div class="headrow"><div><div class="eyebrow" id="wRange"></div><h1 id="wTitle">Woche</h1></div><span class="phase" id="wPhase"></span></div>
        <div class="pill nav3" role="group" aria-label="Woche wählen"><button id="wPrev" type="button">‹ Zurück</button><button id="wNow" type="button">Diese Woche</button><button id="wNext" type="button">Weiter ›</button></div>
      </header>
      <section class="card hero" id="wMeter" aria-live="polite"></section>
      <div class="strip" id="wStrip" role="tablist" aria-label="Tage"></div>
      <section class="card" id="wDetail"></section>
      <div id="wSum"></div>
      <section class="card" id="wTest" hidden>
        <h2>Hamstring Test</h2>
        <p>Ein Test, einmal machen, 10 Minuten. Er zeigt den Unterschied zwischen links und rechts und macht die Hinweise im Körpermodell persönlicher.</p>
        <button class="cta slim" id="wTestGo" type="button"><span class="lbl">Zum Test</span><span class="go" aria-hidden="true">&gt;&gt;&gt;</span></button>
      </section>
      <section class="card" id="wFb" aria-labelledby="fbh">
        <h2 id="fbh">Kommentar zur Woche</h2>
        <textarea id="fbText" placeholder="Wie lief es? Schmerzen, Schlaf, Tempo, Verpflegung. Einsprechen oder tippen." aria-label="Kommentar"></textarea>
        <div class="row"><button class="mic" id="micBtn" type="button" hidden><span class="dot"></span><span id="micLbl">Einsprechen</span></button>
          <button class="primary" id="saveBtn" type="button">Speichern</button><span class="hint" id="fbStatus"></span></div>
        <p class="hint" id="micHint">Auf dem Handy über das Mikrofon der Tastatur diktieren.</p>
        <ul class="notes" id="notes"></ul>
        <p class="hint">Kommentare erscheinen nur in der laufenden Woche. Danach liegen sie im Sheet, Tab Feedback.</p>
      </section>
      <p class="status" id="wStatus"></p>`;
    T.$("wPrev").onclick = () => { offset--; update(); };
    T.$("wNext").onclick = () => { offset++; update(); };
    T.$("wNow").onclick = () => { offset = 0; selDay = null; update(); T.load(); };
    T.$("wTestGo").onclick = () => T.go("test");
    T.$("saveBtn").onclick = save;
    setupDictation();
    update();
  }

  // Diktat über die Spracherkennung des Browsers (falls vorhanden), sonst Mikrofon der Tastatur
  function setupDictation() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    T.$("micBtn").hidden = false; T.$("micHint").hidden = true;
    T.$("micBtn").onclick = () => {
      if (rec) { rec.stop(); return; }
      base = T.$("fbText").value.trim();
      rec = new SR(); rec.lang = "de-DE"; rec.interimResults = true; rec.continuous = false;
      rec.onresult = ev => { let t = ""; for (const r of ev.results) t += r[0].transcript; T.$("fbText").value = (base + " " + t).trim(); };
      rec.onend = () => { rec = null; T.$("micBtn").classList.remove("on"); T.$("micLbl").textContent = "Einsprechen"; };
      rec.onerror = () => { T.$("fbStatus").textContent = "Mikrofon nicht gestartet. Erneut versuchen oder tippen."; };
      try { rec.start(); T.$("micBtn").classList.add("on"); T.$("micLbl").textContent = "Stopp"; } catch (e) { rec = null; }
    };
  }

  let saving = false;
  async function save() {
    const text = T.$("fbText").value.trim();
    if (!text || saving) return;
    saving = true; T.$("saveBtn").disabled = true; T.$("fbStatus").textContent = "Speichere im Sheet…";
    try { await T.addFeedback(text); T.$("fbText").value = ""; base = ""; T.$("fbStatus").textContent = "Gespeichert im Sheet."; }
    catch (e) { T.$("fbStatus").textContent = T.api.msg(e) + " Text bleibt stehen."; }
    saving = false; T.$("saveBtn").disabled = false;
  }

  function dl(items) {
    const d = el("dl", "facts");
    items.forEach(([t, v, tag]) => {
      const box = el("div"); box.append(el("dt", null, t));
      const dd = el("dd"); if (tag) dd.append(el("span", "tag " + (tag.startsWith("belegt") ? "b" : "p"), tag));
      dd.append(document.createTextNode(v)); box.append(dd); d.append(box);
    });
    return d;
  }

  function detail(d, p, c) {
    const box = el("div", "dayd");
    const w = WHY.find(x => x[0].test(p[4] || ""));
    const items = [];
    if (w) items.push(["Wozu", w[1]]);
    if (p[6]) items.push(["Vorgabe", p[6]]);
    if (w) items.push(["Wenn du drüber gehst", w[2], /Intervall/.test(p[4]) ? "belegt für Sprints" : "plausibel"]);
    if (p[3] === "Entlastung" && !/Ruhetag|Krank/.test(p[4])) items.push(["Entlastungswoche", "Weniger Umfang, damit der Körper den Aufbau verarbeitet. Zusatzkilometer arbeiten gegen diesen Zweck."]);
    if (p[7] && KRAFT_WHY[p[7]]) { const a = T.kraftAdjusted(T.key(d)); items.push(["Kraft heute", a ? (a.home ? "Ohne Gym, 2 Sätze: " : "Angepasst, 2 Sätze, keine Sprünge: ") + a.filter(x => !x.alt).map(x => x.name).join(", ") + "." : KRAFT_WHY[p[7]]]); }
    const lim = T.limitOf(p), pace = T.toSec(c[7]), ist = T.num(c[5]), soll = T.num(p[5]);
    if (ist) {
      const t = [];
      if (soll) { const diff = ist - soll; t.push(Math.abs(diff) < 0.5 ? "Distanz passt." : (diff > 0 ? "+" : "") + T.de(diff) + " km zum Soll (" + Math.round(diff / soll * 100) + " %)."); }
      if (pace && lim) t.push(pace < lim ? c[7] + " /km: " + (lim - pace) + " s/km schneller als die Grenze " + T.mmss(lim) + ". Nächstes Mal einen Pace- oder HF-Alarm auf der Uhr nutzen." : c[7] + " /km: innerhalb der Grenze " + T.mmss(lim) + ".");
      if (t.length) items.push(["Deine Daten", t.join(" ")]);
    } else if (d > T.today()) items.push(["Noch offen", "Dieser Tag liegt in der Zukunft."]);
    box.append(dl(items));
    if (p[7]) { const b = el("button", null, "Kraft " + p[7] + " ansehen"); b.onclick = () => T.openKraft(p[7], T.key(d)); box.append(b); }
    return box;
  }

  function summary(i) {
    const P = T.byDate(S.plan), C = T.byDate(S.checks), now = T.key(T.today());
    let s = 0, a = 0; const missing = [];
    T.weekDays(i).forEach((d, n) => {
      const k = T.key(d); if (k > now) return;
      const p = P[k] || [], c = C[k] || [], x = T.num(c[5]), so = T.num(p[5]);
      if (x) a += x; if (so && (x || k < now)) s += so;
      if (so && !x && k < now) missing.push(T.DAYN[n]);
    });
    const ps = T.paceStats(i), box = el("div", "card");
    if (!s && !a) return null;
    const lines = [];
    lines.push("Bisher " + T.de(a) + " km bei " + T.de(s, 0) + " km Soll.");
    if (ps.runs) lines.push(ps.over + " von " + ps.runs + " Läufen waren schneller als die Grenze" + (ps.over ? ", im Schnitt " + ps.avg + " s/km." : "."));
    if (missing.length) lines.push("Kein Lauf erfasst: " + missing.join(", ") + ".");
    box.append(el("p", "callout", lines.join(" ")));
    if (ps.over >= 2) {
      box.append(el("p", null, "Warum das zählt: Locker heißt, die aerobe Basis aufzubauen und trotzdem zu erholen. Bei jedem Lauf über der Grenze wird die Erholung kürzer. Hypothese: Dein Hamstring links reagiert auf Tempo stärker als auf Umfang."));
      box.append(el("p", "hint", "Das ist Einschätzung, keine Diagnose. Unsicher: Ob die Uhr bei dir einen Pace-Alarm im Lauf anzeigt."));
    } else if (ps.runs && !ps.over) box.append(el("p", null, "Das Tempo passt. Genau so soll sich locker anfühlen."));
    else if (ps.runs) box.append(el("p", null, "Ein Lauf war zu schnell. Einmal ist kein Muster, achte auf den nächsten lockeren Lauf."));
    return box;
  }

  const REST = /Ruhetag|Krank|Laufpause/;
  function ticks(ist, soll) {
    const t = el("div", "ticks"); t.setAttribute("aria-hidden", "true");
    const N = 40, on = soll ? Math.min(N, Math.round(ist / soll * N)) : 0;
    for (let n = 0; n < N; n++) t.append(el("i", n < on ? "on" : ""));
    return t;
  }

  function update() {
    if (!root) return;
    const i = idx(), cur = T.curIdx(), days = T.weekDays(i), mon = days[0], sun = days[6];
    const w = S.weeks[i] || [];
    T.$("wTitle").textContent = T.wkId(i) + (i === cur ? " · jetzt" : "");
    T.$("wPhase").textContent = w[3] || "";
    T.$("wRange").textContent = T.fmt(mon) + " bis " + T.fmtFull(sun);
    T.$("wPrev").disabled = i <= 0; T.$("wNext").disabled = i >= 18;
    const st = T.$("wStatus");
    st.className = "status" + (S.error ? " err" : "");
    st.textContent = S.error || (S.loaded ? "Stand " + S.stamp.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) + " aus dem Google Sheet" + (S.fromCache ? " (Zwischenspeicher)" : "") : "Lade Daten aus dem Trainingsplan…");

    const P = T.byDate(S.plan), C = T.byDate(S.checks), keys = days.map(T.key), todayKey = T.key(T.today());
    if (!keys.includes(selDay)) selDay = keys.includes(todayKey) ? todayKey : keys[0];
    const strip = T.$("wStrip"); strip.replaceChildren();
    let soll = 0, ist = 0;
    days.forEach((d, k) => {
      const key = keys[k], p = P[key] || [], c = C[key] || [];
      const unit = p[4] || c[3] || "";
      const s = T.num(p[5]) != null ? T.num(p[5]) : (T.num(c[4]) || 0), a = T.num(c[5]);
      soll += s; if (a) ist += a;
      const b = el("button", "tile" + (key === selDay ? " sel" : "") + (key === todayKey ? " today" : "") + (REST.test(unit) ? " rest" : "") + (a ? " done" : ""));
      b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(key === selDay));
      b.append(el("span", "dn", T.DAYN[k]), el("span", "dd mono", String(d.getDate())), el("b", "dk mono", a ? String(Math.round(a)) : (s ? String(Math.round(s)) : "–")), el("i", "dot"));
      b.onclick = () => { selDay = key; update(); };
      strip.append(b);
    });

    const meter = T.$("wMeter"); meter.replaceChildren();
    meter.append(el("div", "lab", "Kilometer " + T.wkId(i)));
    const km = el("div", "kmbig"); km.append(el("b", "mono", ist ? T.de(ist) : "0"), el("span", null, soll ? "von " + Math.round(soll) + " km" : "km"));
    meter.append(km, ticks(ist, soll));

    const dk = days.findIndex((d, k) => keys[k] === selDay), d = days[dk], p = P[selDay] || [], c = C[selDay] || [];
    const unit = p[4] || c[3] || "Noch nicht geplant", box = T.$("wDetail"); box.replaceChildren();
    box.append(el("div", "lab", T.DAYN[dk] + " " + T.fmt(d) + (selDay === todayKey ? " · heute" : "")));
    box.append(el("div", "big", unit + (p[7] ? " + Kraft " + p[7] : "")));
    const s = T.num(p[5]) != null ? T.num(p[5]) : T.num(c[4]), a = T.num(c[5]);
    if (a != null || s) { const k2 = el("div", "kmbig sm"); k2.append(el("b", "mono", a != null ? T.de(a) : String(s).replace(".", ",")), el("span", null, a != null && s ? "km, Soll " + s : "km")); box.append(k2); }
    const chips = el("div", "chips");
    const add = (cls, t) => chips.append(el("span", "chip " + cls, t));
    if (c[7]) add("mono", c[7] + " /km");
    if (c[8]) add(c[8] === "zu schnell" ? "bad" : c[8] === "im Ziel" ? "good" : "", c[8]);
    if (c[9]) add("mono", "Ø " + c[9] + " bpm");
    if (c[13]) add("", "RPE " + c[13]);
    if (T.num(c[14]) != null) add(T.num(c[14]) < 6 ? "bad" : T.num(c[14]) < 7 ? "warn" : "", "Schlaf " + T.de(T.num(c[14])) + " h");
    if (c[17]) add("mono" + (T.num(c[23]) != null && T.num(c[23]) <= -5 ? " warn" : ""), "HRV " + c[17] + (c[23] ? " (" + c[23] + ")" : ""));
    if (c[22]) add("mono" + (T.num(c[24]) != null && T.num(c[24]) >= 5 ? " warn" : ""), "Ruhe-HF " + c[22] + (c[24] ? " (" + c[24] + ")" : ""));
    if (c[15]) add(T.num(c[15]) >= 5 ? "bad" : T.num(c[15]) >= 3 ? "warn" : "", "Schmerz " + c[15] + (c[16] ? " · " + c[16] : ""));
    if (c[18]) add("", "Kraft " + c[18]);
    if (chips.childElementCount) box.append(chips);
    if (p[4]) box.append(detail(d, p, c));

    const sum = T.$("wSum"); sum.replaceChildren();
    if (i <= cur) { const sm = summary(i); if (sm) sum.append(sm); }

    T.$("wTest").hidden = !T.testPending();
    const isCur = i === cur, list = T.$("notes");
    T.$("fbText").disabled = !isCur; T.$("saveBtn").disabled = !isCur || saving;
    T.$("fbText").placeholder = isCur ? "Wie lief es? Schmerzen, Schlaf, Tempo, Verpflegung. Einsprechen oder tippen." : "Kommentare schreibst du in der laufenden Woche.";
    list.replaceChildren();
    if (isCur) {
      const notes = T.notesForWeek(T.wkId(i));
      if (!notes.length) list.append(el("li", null, "Noch kein Kommentar für " + T.wkId(i) + "."));
      notes.forEach(n => { const li = el("li"); li.append(el("time", "mono", new Date(n.t).toLocaleString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })), document.createTextNode(n.text)); list.append(li); });
    } else list.append(el("li", null, i < cur ? "Die Kommentare dieser Woche sind archiviert. Du findest sie im Sheet, Tab Feedback." : "Diese Woche hat noch nicht begonnen."));
  }

  T.register({ id: "woche", label: "Woche", init, update });
})();
