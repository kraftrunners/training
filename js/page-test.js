(function () {
  const T = window.TSP, el = T.el, S = T.S;
  let root, redo = false;
  const TESTS = [
    { id: "bruecke", fig: "test-bruecke", n: "Einbeinige Brücke auf Erhöhung", unit: "Wiederholungen", how: "Rückenlage, Ferse auf einer Kiste oder Bank (ideal 60 cm, jedes Mal gleich), Knie fast gestreckt, Arme auf der Brust. Hüfte heben bis sie gestreckt ist, kurz ablegen. So viele saubere Wiederholungen wie möglich." },
    { id: "halten", n: "Brücke halten mit langem Hebel", unit: "Sekunden (max. 30)", how: "Ferse am Boden, Knie ca. 30° gebeugt, anderes Bein in der Luft. Hüfte knapp über dem Boden halten." },
    { id: "streck", n: "Aktive Kniestreckung", unit: "fehlende Grad", how: "Rückenlage, Oberschenkel senkrecht mit den Händen halten. Knie langsam strecken bis zum deutlichen Dehngefühl. Schätze oder miss mit dem Handy, wie viele Grad zur Streckung fehlen. Kein Schwung." },
    { id: "rdl", fig: "test-rdl", n: "Einbeiniges Rumänisches Kreuzheben", unit: "Kontrolle 1 bis 5 (5 = stabil)", how: "8 langsame Wiederholungen ohne Gewicht, Knie leicht gebeugt, Becken gerade. Bewerte, wie ruhig du bleibst." },
    { id: "curl", n: "Optional: Beinbeuger einbeinig an der Maschine", unit: "kg für 6 Wdh", how: "Gewicht, mit dem du 6 saubere Wiederholungen schaffst und noch 2 übrig hättest." }
  ];
  T.TESTS = TESTS;
  function init(r) {
    root = r;
    root.innerHTML = `<header class="head"><h1>Hamstring Test</h1></header>
      <section class="card" id="tIntro">
      <p>Einmal machen, dann verschwindet die Seite aus dem Menü. Der Test vergleicht links mit rechts. Am besten an einem frischen Tag, nicht nach Lauf oder Beintraining. Du kannst ihn montags am Ruhetag machen.</p>
      <p class="callout">Abbrechen bei stechendem Schmerz oder Schmerz ab 4 (Skala 1 bis 10, 1 = kein Schmerz). Bei akuten Beschwerden nicht testen. Das ist eine Vorsichtsregel, kein Befund.</p>
      <p class="hint">5 Minuten locker aufwärmen. Erst rechts, dann links, gleiche Ausführung. Der Brückentest misst nicht zuverlässig die Maximalkraft. Er taugt für den Vergleich und den Verlauf.</p></section>
      <section class="card" id="tForm"><div id="tests"></div>
        <div class="row"><button class="primary" id="tSave">Test speichern</button><span class="hint" id="tStatus"></span></div></section>
      <section class="card" id="tRes" hidden></section>`;
    TESTS.forEach(t => {
      const box = el("div", "test"); box.append(el("h3", null, t.n));
      if (t.fig && T.Ex3D) { const f = el("div", "fig fig3"); box.append(f); T.Ex3D.mount(f, t.fig, { m: ["hamstring", "gesaess"] }); }
      box.append(el("p", null, t.how));
      const head = el("div", "lr"); head.append(el("span", null, t.unit), el("span", null, "Links"), el("span", null, "Rechts"));
      const fld = (id, label) => { const i = el("input"); i.id = id; i.type = "text"; i.inputMode = "decimal"; i.setAttribute("aria-label", label); return i; };
      const v = el("div", "lr"); v.append(el("span", null, "Ergebnis"), fld(t.id + "_l", t.n + " links"), fld(t.id + "_r", t.n + " rechts"));
      const p = el("div", "lr"); p.append(el("span", null, "Schmerz 1 bis 10"), fld(t.id + "_pl", "Schmerz links"), fld(t.id + "_pr", "Schmerz rechts"));
      box.append(head, v, p); T.$("tests").append(box);
    });
    T.$("tSave").onclick = save;
    update();
  }
  async function save() {
    const db = S.db; if (!db) { T.$("tStatus").textContent = "Speichern ist in dieser Ansicht nicht verfügbar."; return; }
    const results = {};
    TESTS.forEach(t => { const r = {}; ["l", "r", "pl", "pr"].forEach(k => { const v = T.$(t.id + "_" + k).value.trim(); if (v) r[k] = v; }); if (Object.keys(r).length) results[t.id] = r; });
    if (!Object.keys(results).length) { T.$("tStatus").textContent = "Noch keine Werte eingetragen."; return; }
    T.$("tSave").disabled = true; T.$("tStatus").textContent = "Speichere…";
    const now = Date.now();
    try {
      await db.collection("hamtest").doc(String(now)).set({ createdAt: now, date: T.key(new Date()), results });
      document.querySelectorAll("#tests input").forEach(x => x.value = ""); redo = false;
      T.$("tStatus").textContent = "Gespeichert.";
      if (T.cur === "test") setTimeout(() => T.go("koerper"), 900);
    } catch (e) { T.$("tStatus").textContent = "Nicht gespeichert (" + ((e && e.code) || "Fehler") + "). Werte bleiben stehen."; }
    T.$("tSave").disabled = false;
  }
  function update() {
    if (!root) return;
    const last = T.lastTest(), res = T.$("tRes");
    T.$("tForm").hidden = !!last && !redo; T.$("tIntro").hidden = !!last && !redo;
    res.hidden = !last || redo; res.replaceChildren();
    if (!last || redo) return;
    res.append(el("h2", null, "Dein Test"), el("p", "hint", "Gemacht am " + T.fmtFull(new Date(last.createdAt)) + ". Die Auswertung fließt in die Hinweise im Körpermodell ein."));
    const tb = el("table", "tbl"), hr = el("tr"); ["Test", "L", "R", "Unterschied"].forEach(x => hr.append(el("th", null, x))); tb.append(hr);
    TESTS.forEach(t => {
      const r = (last.results || {})[t.id]; if (!r) return;
      const l = T.num(r.l), rr = T.num(r.r); let diff = "keiner";
      if (l != null && rr) diff = t.id === "streck" || t.id === "rdl" ? (l - rr > 0 ? "+" : "") + (l - rr) : Math.round((l - rr) / rr * 100) + " %";
      const tr = el("tr"); [t.n, r.l || "offen", r.r || "offen", diff].forEach(x => tr.append(el("td", null, x))); tb.append(tr);
    });
    res.append(tb);
    const b = el("button", null, "Test wiederholen"); b.onclick = () => { redo = true; update(); }; res.append(b);
    const g = el("button", "primary", "Zum Körpermodell"); g.onclick = () => T.go("koerper"); res.append(g);
  }
  T.register({ id: "test", label: "Test", init, update, hidden: () => !T.testPending() && T.cur !== "test", badge: () => T.testPending() });
})();
