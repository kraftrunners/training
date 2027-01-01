// Kraft an jedem Tag eintragen: ganze Einheit aus dem Plan (A, B) oder einzelne Bereiche.
// Freie Einträge liegen in der Sammlung kraft, ID ist das Datum: { week, unit: Datum, date, parts, status: "frei" }
(function () {
  const T = window.TSP, el = T.el, S = T.S;
  const PARTS = T.PARTS = { beine: "Beine", ober: "Oberkörper", rumpf: "Rumpf" };
  const LEGS = ["quad", "hamstring", "waden", "soleus", "adduktoren", "gesaess", "huefte"];
  T.kraftPart = n => /Plank/.test(n) ? "rumpf" : ((T.EX[n] || {}).m || []).some(k => LEGS.includes(k)) ? "beine" : "ober";
  T.partNames = ps => { const a = Object.keys(PARTS).filter(k => ps.includes(k)).map(k => PARTS[k]); return a.length > 1 ? a.slice(0, -1).join(", ") + " und " + a[a.length - 1] : a[0] || ""; };
  const dayOf = k => new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10));
  const idxOf = k => { const d = dayOf(k); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 10, 9)) / 864e5 / 7); };
  const plus = (k, n) => { const d = dayOf(k); d.setDate(d.getDate() + n); return T.key(d); };
  const dn = k => T.DAYN[(dayOf(k).getDay() + 6) % 7];
  T.kraftFree = key => { const x = S.kraftLog[T.wkId(idxOf(key)) + "-" + key]; return x && x.parts && x.parts.length ? x : null; };
  // Einheiten, die in der Woche im Plan stehen, mit geplantem Tag
  T.kraftUnits = i => { const P = T.byDate(S.plan); return T.weekDays(i).map(T.key).filter(k => P[k] && /^[AB]$/.test(P[k][7] || "")).map(k => ({ u: P[k][7], key: k })); };
  T.kraftDate = (i, u) => (S.kraftLog[T.wkId(i) + "-" + u] || {}).date || null;
  // Freie Bereiche zählen für die geplante Einheit derselben Woche: der erste Eintrag für die erste Einheit, der zweite für die zweite
  T.kraftCovered = function (i, u) {
    const n = T.kraftUnits(i).findIndex(x => x.u === u), out = {}; if (n < 0) return out;
    const free = T.weekDays(i).map(T.key).map(k => T.kraftFree(k)).filter(Boolean);
    Object.keys(PARTS).forEach(p => { const hit = free.filter(x => x.parts.includes(p))[n]; if (hit) out[p] = hit.date; });
    return out;
  };
  // Wirkung auf den Laufplan. Oberkörper und Rumpf ändern nichts, Beine hängen vom nächsten langen Lauf oder Rennen ab
  T.kraftEffect = function (parts, key, unit) {
    const P = T.byDate(S.plan), name = k => (P[k] || [])[4] || "";
    if (unit && (P[key] || [])[7] === unit) return ["good", "Wie geplant. Der Laufplan bleibt."];
    if (!unit && !parts.includes("beine")) return ["good", "Kein Einfluss auf den Laufplan."];
    for (let n = 1; n <= 6; n++) if (/Marathon|HK100/.test(name(plus(key, n)))) return ["bad", "In " + n + (n === 1 ? " Tag" : " Tagen") + " ist " + name(plus(key, n)).replace("Longrun ", "").replace(" Run/Walk", "") + ". Jetzt keine Beinkraft mehr."];
    if (/Longrun|Back-to-back/.test(name(plus(key, 1)))) return ["warn", "Am Tag danach steht " + name(plus(key, 1)) + ". Beine besser verschieben oder nur leicht."];
    if (/Longrun|Back-to-back/.test(name(key))) return ["warn", "An diesem Tag steht " + name(key) + ". Beine nur danach und leicht."];
    return ["good", "Passt. Lauf am Tag danach bewusst locker."];
  };

  T.kraftDialog = function (key0, unit0) {
    const today = T.key(T.today()), days = [today, plus(today, -1), plus(today, -2)]; if (key0 && !days.includes(key0) && key0 < today) days.push(key0);
    let key = days.includes(key0) ? key0 : today, unit = unit0 || null, parts = [], busy = false, err = "";
    const d = el("dialog", "dialog"); d.setAttribute("aria-label", "Kraft eintragen");
    const load = () => { const f = T.kraftFree(key); parts = f ? f.parts.slice() : []; if (parts.length && !unit0) unit = null; };
    function save() {
      const i = idxOf(key), week = T.wkId(i), had = T.kraftFree(key);
      busy = true; err = ""; draw();
      const put = (id, data) => S.db.collection("kraft").doc(week + "-" + id).set(Object.assign({ week, unit: id, updatedAt: Date.now() }, data));
      (unit ? put(unit, { status: "gemacht", date: key }) : put(key, { date: key, parts, status: parts.length ? "frei" : "" }))
        .then(() => d.close()).catch(e => { busy = false; err = T.api.msg(e) + " Nichts gespeichert."; draw(); });
    }
    function group(title, items) {
      const g = el("div", "dgrp"), c = el("div", "chips"); g.append(el("small", null, title)); c.setAttribute("role", "group"); c.setAttribute("aria-label", title);
      items.forEach(([label, on, fn]) => { const b = el("button", "chip kday", label); b.type = "button"; b.disabled = busy; b.setAttribute("aria-pressed", String(on)); b.onclick = () => { fn(); draw(); }; c.append(b); });
      g.append(c); return g;
    }
    function draw() {
      d.replaceChildren(el("h2", null, "Kraft eintragen"));
      d.append(group("Wann", days.map((k, n) => [n === 0 ? "Heute" : n === 1 ? "Gestern" : dn(k) + " " + T.fmt(dayOf(k)), k === key, () => { key = k; load(); if (unit && !T.kraftUnits(idxOf(k)).some(x => x.u === unit)) unit = null; }])));
      d.append(group("Was", Object.keys(PARTS).map(p => [PARTS[p], !unit && parts.includes(p), () => { unit = null; parts = parts.includes(p) ? parts.filter(x => x !== p) : parts.concat(p); }])));
      const open = T.kraftUnits(idxOf(key)).filter(x => T.kraftState(idxOf(key), x.u) !== "gemacht" || x.u === unit);
      if (open.length) d.append(group("Oder die ganze Einheit dieser Woche", open.map(x => ["Kraft " + x.u + ", geplant " + dn(x.key), unit === x.u, () => { unit = unit === x.u ? null : x.u; }])));
      if (unit || parts.length) { const [cls, t] = T.kraftEffect(parts, key, unit), p = el("p", "effect " + cls); p.append(el("i", "lamp"), el("span", null, t)); d.append(p); }
      if (err) d.append(el("p", "hint err", err));
      const had = T.kraftFree(key), b = el("button", "primary", busy ? "Speichere…" : !unit && !parts.length && had ? "Eintrag löschen" : "Eintragen"); b.type = "button";
      b.disabled = busy || (!unit && !parts.length && !had); b.onclick = save; d.append(b);
      const x = el("button", "link", "Abbrechen"); x.type = "button"; x.onclick = () => d.close(); d.append(x);
    }
    d.addEventListener("click", e => { if (e.target === d) d.close(); }); d.addEventListener("close", () => d.remove());
    load(); draw(); document.body.append(d); d.showModal();
  };
})();
