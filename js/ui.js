// Darstellung nach dem KRAFT UX Standard: Hell und Dunkel, gezeichnete Ecken, gleitende Markierung. Lädt im <head>, damit die Farben vor dem ersten Bild stehen.
(function () {
  const root = document.documentElement, light = matchMedia("(prefers-color-scheme: light)"), calm = matchMedia("(prefers-reduced-motion: reduce)");
  const read = () => { try { const v = localStorage.getItem("tsp.theme"); return ["dark", "light", "system"].includes(v) ? v : "dark"; } catch (e) { return "dark"; } };
  let theme = read();
  function apply() {
    const t = theme === "system" ? (light.matches ? "light" : "dark") : theme;
    root.dataset.theme = t;
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = t === "light" ? "#ffffff" : "#000000";
  }
  light.addEventListener("change", apply); apply();

  // Auswahl Dunkel, Hell, System
  function look() {
    const d = document.createElement("dialog"); d.className = "dialog"; d.setAttribute("aria-label", "Darstellung");
    d.innerHTML = '<h2>Darstellung</h2><div class="pill" role="group" aria-label="Farbmodus">' + [["dark", "Dunkel"], ["light", "Hell"], ["system", "System"]].map(([v, l]) => '<button type="button" data-v="' + v + '" aria-pressed="' + (theme === v) + '">' + l + "</button>").join("") + '</div><button type="button" class="primary" data-close>Fertig</button>';
    d.addEventListener("click", e => {
      const b = e.target.closest("[data-v]");
      if (b) { theme = b.dataset.v; try { localStorage.setItem("tsp.theme", theme); } catch (x) {} apply(); d.querySelectorAll("[data-v]").forEach(o => o.setAttribute("aria-pressed", String(o === b))); }
      if (e.target === d || e.target.closest("[data-close]")) d.close();
    });
    d.addEventListener("close", () => d.remove());
    document.body.append(d); d.showModal();
  }

  // Durchgehende Ecke (Squircle) als clip-path, weil border-radius nur Kreisbögen kann
  function curve(w, h, radius) {
    const r = Math.min(radius, w / 3.06, h / 3.06), P = [[1.52866, 0], [1.08849, 0], [.86841, 0], [.63149, .07491], [.37282, .16906], [.16906, .37282], [.07491, .63149], [0, .86841], [0, 1.08849], [0, 1.52866]].map(p => p.map(n => n * r));
    const n = v => +v.toFixed(2), corner = f => { const q = P.map(f).map(p => n(p[0]) + " " + n(p[1])); return q[0] + "C" + q.slice(1, 4).join(" ") + "C" + q.slice(4, 7).join(" ") + "C" + q.slice(7).join(" "); };
    return "M" + corner(([x, y]) => [w - x, y]) + "L" + corner(([x, y]) => [w - y, h - x]) + "L" + corner(([x, y]) => [x, h - y]) + "L" + corner(([x, y]) => [y, x]) + "Z";
  }
  const RADII = { ".card, .list": 18, ".side button": 11, ".primary, .page .row > button, .tools > button, .iconbtn, .wstrip .tile, .bt, .fz-item": 14, ".pill, #kMode": 12, ".thumb": 10 };
  const draw = el => { const w = el.offsetWidth, h = el.offsetHeight; if (w && h) { el.style.setProperty("--clip", 'path("' + curve(w, h, el._r) + '")'); el.setAttribute("data-clip", ""); } };
  const sizes = new ResizeObserver(es => es.forEach(e => draw(e.target)));
  function round(scope) { for (const sel in RADII) [...(scope.matches(sel) ? [scope] : []), ...scope.querySelectorAll(sel)].forEach(el => { if (!el._r) { el._r = RADII[sel]; sizes.observe(el); } }); }

  // Markierung als Fläche, die zum neuen Feld gleitet. Der letzte Platz bleibt gemerkt, auch wenn die Seite neu zeichnet
  const BOX = ".pill, #kMode, .tabs, .side", ON = '[aria-pressed="true"], [aria-current="page"], .on', last = {};
  function slide(box) {
    const on = [...box.children].find(el => el.matches(ON) && el.offsetWidth); let th = [...box.children].find(el => el.classList.contains("thumb"));
    if (!on) { if (th) { th.remove(); box.classList.remove("has-thumb"); } return; }
    if (!th) { th = document.createElement("span"); th.className = "thumb"; th.setAttribute("aria-hidden", "true"); box.append(th); }
    if (!box.classList.contains("has-thumb")) box.classList.add("has-thumb"); // sonst löst der Beobachter sich selbst aus
    const to = { left: on.offsetLeft + "px", top: on.offsetTop + "px", width: on.offsetWidth + "px", height: on.offsetHeight + "px" }, id = JSON.stringify(to), key = box.id || box.getAttribute("aria-label"), from = last[key];
    if (th._at === id) return;
    th._at = id; Object.assign(th.style, to);
    if (from && JSON.stringify(from) !== id && !calm.matches) th.animate([from, to], { duration: 420, easing: "cubic-bezier(.3,1.18,.4,1)" });
    last[key] = to;
  }
  const boxes = new ResizeObserver(es => es.forEach(e => slide(e.target)));
  function setup(scope) { round(scope); [...(scope.matches(BOX) ? [scope] : []), ...scope.querySelectorAll(BOX)].forEach(b => { if (!b._s) { b._s = true; boxes.observe(b); } }); }
  addEventListener("DOMContentLoaded", () => {
    window.TSP.ui = { look };
    setup(document.body);
    new MutationObserver(list => {
      const moved = new Set();
      list.forEach(c => {
        const b = c.target.closest && c.target.closest(BOX); if (b) moved.add(b);
        c.addedNodes.forEach(n => { if (n.nodeType === 1 && n.isConnected) setup(n); });
      });
      moved.forEach(slide);
    }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["aria-pressed", "aria-current", "class"] });
  });
  addEventListener("scroll", () => document.body.classList.toggle("scrolled", scrollY > 48), { passive: true });
})();
