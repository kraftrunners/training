(function () {
  const T = window.TSP, el = T.el, S = T.S;
  let root;
  function init(r) {
    root = r;
    root.innerHTML = `
      <header class="head"><h1>Verlauf</h1></header>
      <section class="card"><h2>Wochenkilometer</h2>
        <p>Ursprungsplan, aktueller Soll und was du gelaufen bist.</p>
        <div class="legend"><span><i style="background:var(--line)"></i>Ursprungsplan</span><span><i style="background:var(--muted)"></i>Soll aktuell</span><span><i style="background:var(--accent-ink)"></i>Ist</span></div>
        <div class="hist" id="hist"></div></section>
      <section class="card"><h2>Tempo gegen Grenze</h2>
        <p>Jeder Lauf mit Grenze im Plan. Balken nach links heißt schneller als erlaubt. Die Mitte ist die Grenze.</p>
        <div class="pace" id="pace"></div>
        <p class="hint">Warum das zählt: Locker ist Aufbau mit Erholung. Dauerhaft über der Grenze verschiebt den Plan Richtung Dauerbelastung.</p></section>`;
    update();
  }
  function hist() {
    const W = 640, H = 170, pad = { l: 30, r: 8, t: 10, b: 24 }, rows = Array.from({ length: 19 }, (_, i) => S.weeks[i] || []);
    const max = Math.max(120, ...rows.map(r => Math.max(T.num(r[4]) || 0, T.num(r[5]) || 0, T.num(r[6]) || 0)));
    const bw = (W - pad.l - pad.r) / 19, y = v => pad.t + (H - pad.t - pad.b) * (1 - v / max);
    const ns = "http://www.w3.org/2000/svg", svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("role", "img"); svg.setAttribute("aria-label", "Wochenkilometer Plan und Ist");
    const add = (t, a) => { const e = document.createElementNS(ns, t); for (const k in a) e.setAttribute(k, a[k]); svg.append(e); return e; };
    [0, 40, 80, 120].filter(v => v <= max).forEach(v => { add("line", { x1: pad.l, x2: W - pad.r, y1: y(v), y2: y(v), stroke: "var(--line)" }); add("text", { x: pad.l - 6, y: y(v) + 4, "text-anchor": "end", "font-size": 10, fill: "var(--muted)", "font-family": "var(--f-mono)" }).textContent = v; });
    const cur = T.curIdx();
    rows.forEach((r, i) => {
      const x = pad.l + i * bw, o = T.num(r[4]) || 0, s = T.num(r[5]), a = T.num(r[6]);
      add("rect", { x: x + 2, y: y(o), width: bw - 4, height: y(0) - y(o), fill: "var(--line)", rx: 2 });
      if (s != null) add("rect", { x: x + bw * .3, y: y(s), width: bw * .4, height: y(0) - y(s), fill: "var(--muted)", rx: 1 });
      if (a) add("rect", { x: x + bw * .38, y: y(a), width: bw * .24, height: y(0) - y(a), fill: "var(--accent-ink)", rx: 1 });
      add("text", { x: x + bw / 2, y: H - 8, "text-anchor": "middle", "font-size": 9.5, fill: "var(--muted)", "font-weight": i === cur ? 700 : 400, "font-family": "var(--f-mono)" }).textContent = i + 1;
    });
    return svg;
  }
  function update() {
    if (!root) return;
    T.$("hist").replaceChildren(hist());
    const P = T.byDate(S.plan), box = T.$("pace"); box.replaceChildren();
    const rows = [];
    S.checks.forEach(c => { const d = T.pd(c[0]); if (!d) return; const p = P[T.key(d)] || [], l = T.limitOf(p), pc = T.toSec(c[7]); if (l && pc && d >= new Date(2026, 10, 21)) rows.push({ d, unit: p[4], pc, l }); });
    if (!rows.length) { box.append(el("span", "hint", "Noch keine Läufe mit Grenze.")); return; }
    rows.slice(-14).forEach(r => {
      const delta = r.pc - r.l, w = Math.min(50, Math.abs(delta) / 40 * 50);
      box.append(el("span", "mono", T.fmt(r.d)));
      const tr = el("div", "track"); tr.append(el("i", "mid"));
      const f = el("i", "fill"); f.style.background = delta < 0 ? "var(--bad)" : "var(--good)"; f.style.width = w + "%"; f.style.left = delta < 0 ? (50 - w) + "%" : "50%"; tr.append(f); box.append(tr);
      box.append(el("span", "mono", (delta > 0 ? "+" : "") + delta + " s/km"));
    });
  }
  T.register({ id: "verlauf", label: "Verlauf", init, update });
})();
