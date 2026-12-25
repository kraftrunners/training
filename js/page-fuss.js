(function () {
  const T = window.TSP, el = T.el, S = T.S, NS = "http://www.w3.org/2000/svg";
  let root, view = "a";
  const fz = {}, fw = {}, ex = {}, gr = { sw: null, br: null }, selId = { a: "a1", i: "i1" };

  const css = `
.fz-svgbox{background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:8px}
.fz-svgbox svg{display:block;width:100%;height:auto;max-height:430px}
.fz-skin{fill:var(--surface);stroke:var(--muted);stroke-width:2}
.fz-feat{fill:none;stroke:var(--line);stroke-width:2}
.fz-lbl{font:600 11px var(--f-body);fill:var(--muted);letter-spacing:.06em;text-transform:uppercase}
.fz-pt{cursor:pointer;outline:none}
.fz-hit{fill:transparent}
.fz-halo{fill:none;stroke:var(--muted);stroke-width:1.5;stroke-dasharray:3 3;pointer-events:none}
.fz-pt.bone .fz-halo{stroke:var(--bad);stroke-width:2}
.fz-dot{fill:var(--surface);stroke:var(--fg);stroke-width:2}
.fz-num{font:700 11px var(--f-mono);fill:var(--fg);text-anchor:middle;dominant-baseline:central;pointer-events:none}
.fz-pt.s0 .fz-dot{fill:var(--good-soft);stroke:var(--good)}
.fz-pt.s1 .fz-dot{fill:var(--warn-soft);stroke:var(--warn)}
.fz-pt.s2 .fz-dot{fill:var(--bad-soft);stroke:var(--bad)}
.fz-pt.sel .fz-dot,.fz-pt:focus-visible .fz-dot{stroke:var(--accent);stroke-width:4}
.fz-list{display:flex;flex-direction:column;gap:6px}
.fz-item{display:flex;justify-content:space-between;align-items:center;gap:8px;text-align:left;width:100%}
.fz-item[aria-current="true"]{border-color:var(--accent);background:var(--accent-soft)}
.fz-res{border-radius:12px;padding:12px 14px;border:1px solid var(--line);background:var(--bg)}
.fz-res.good{background:var(--good-soft);border-color:transparent}
.fz-res.warn{background:var(--warn-soft);border-color:transparent}
.fz-res.bad{background:var(--bad-soft);border-color:transparent}
.fz-res b{display:block;font-size:16px;margin-bottom:4px}
.fz-res ul{margin:6px 0 0;padding-left:18px}
.fz-chk{display:flex;gap:10px;align-items:flex-start;font-size:14px;min-height:40px;cursor:pointer}
.fz-chk input{width:22px;height:22px;margin-top:1px;flex:none}
.fz-3d{position:relative;height:min(56vh,370px);touch-action:none;border-radius:8px;overflow:hidden}
.fz-3d canvas{width:100%;height:100%;display:block;touch-action:none;cursor:grab}
.fz-msg{position:absolute;inset:0;display:grid;place-items:center;color:var(--muted);font-size:13px;pointer-events:none;text-align:center;padding:12px}
.fz-scale{display:grid;grid-template-columns:repeat(11,1fr);gap:4px;margin:8px 0}
.fz-scale button{min-height:44px;padding:0;font:700 14px var(--f-mono);border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--fg)}
.fz-scale button[aria-pressed="true"]{border-width:2px}
.fz-scale button[aria-pressed="true"].l0{background:var(--good-soft);border-color:var(--good)}
.fz-scale button[aria-pressed="true"].l1{background:var(--warn-soft);border-color:var(--warn)}
.fz-scale button[aria-pressed="true"].l2{background:var(--bad-soft);border-color:var(--bad)}
.fz-ends{display:flex;justify-content:space-between;font-size:12px;color:var(--muted);margin:0 0 6px}
.fz-note{width:100%;min-height:96px;box-sizing:border-box;font:inherit;font-size:15px;padding:10px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--fg);resize:vertical}
.fz-sub{font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);font-weight:600;margin:0}
`;
  const st = document.createElement("style"); st.textContent = css; document.head.append(st);

  // Druckpunkte. k: bone = Knochenpunkt (Ottawa), soft = Band oder Sehne, high = hoher Bandbereich
  const PTS = {
    a: [
      { id: "a1", p: [-0.0424, 0.0533, -0.0099], k: "bone", n: "Außenknöchel", x: 172, y: 200, r: 19,
        how: "Mit dem Daumen auf die Hinterkante des Außenknöchels drücken, dann auf die Spitze, dann an der Hinterkante des Wadenbeins etwa 6 cm nach oben. Immer zuerst links zum Vergleich.",
        why: "Schmerz direkt am Knochen (Hinterkante oder Spitze) ist ein Ottawa Kriterium für ein Röntgenbild, Verdacht auf Wadenbeinbruch." },
      { id: "a2", p: [-0.0519, 0.0135, 0.0353], k: "bone", n: "Basis 5. Mittelfußknochen", x: 262, y: 240, r: 14,
        how: "Am Fußaußenrand den Knochenhöcker ertasten, der etwa in der Mitte nach außen vorsteht. Fest drücken, auch von oben.",
        why: "Ottawa Kriterium für den Mittelfuß. Abrissbrüche an dieser Stelle kommen beim Umknicken vor und werden oft übersehen." },
      { id: "a3", p: [-0.0244, 0.056, 0.0175], k: "soft", n: "Band vorne (Lig. fibulotalare anterius)", x: 208, y: 206, r: 12,
        how: "Weiche Grube direkt vor dem Außenknöchel, leicht schräg nach vorne unten. Fuß locker lassen, mit der Fingerkuppe drücken.",
        why: "Das am häufigsten betroffene Band beim Umknicken nach innen. Druckschmerz plus Schwellung passt zu Zerrung oder Teilriss." },
      { id: "a4", p: [-0.0308, 0.0277, -0.0193], k: "soft", n: "Band unten (Lig. calcaneofibulare)", x: 150, y: 232, r: 12,
        how: "Von der Spitze des Außenknöchels schräg nach hinten unten Richtung Ferse drücken.",
        why: "Ist es zusätzlich zum vorderen Band betroffen, spricht das eher für Grad II. Gehört in die Untersuchung beim Physio." },
      { id: "a5", p: [-0.0454, 0.0717, -0.028], k: "soft", n: "Peroneussehnen", x: 136, y: 194, r: 11,
        how: "Hinter und knapp unter dem Außenknöchel drücken. Dann den Fuß nach außen gegen Widerstand drücken: schmerzt es dort?",
        why: "Die Sehnen können überdehnt oder angerissen sein. Das ist eine Sache für die Untersuchung, nicht für Selbsttests." },
      { id: "a6", p: [-0.0398, 0.1003, -0.0091], k: "high", n: "Hoher Bandbereich (Syndesmose)", x: 176, y: 122, r: 13,
        how: "Etwa 5 bis 8 cm über der Spitze des Außenknöchels zwischen Schienbein und Wadenbein drücken.",
        why: "Ein Schaden an der Syndesmose heilt langsamer und braucht Abklärung. Laufen vorher nicht." }
    ],
    i: [
      { id: "i1", p: [0.0353, 0.0695, 0.0005], k: "bone", n: "Innenknöchel", x: 165, y: 188, r: 19,
        how: "Mit dem Daumen auf die Hinterkante des Innenknöchels drücken, dann auf die Spitze, dann an der Hinterkante des Schienbeins etwa 6 cm nach oben.",
        why: "Knochennaher Schmerz am Innenknöchel ist ein Ottawa Kriterium für ein Röntgenbild." },
      { id: "i2", p: [0.0298, 0.0394, 0.0309], k: "bone", n: "Kahnbein", x: 115, y: 224, r: 13,
        how: "Am Fußinnenrand etwa 3 cm vor und unter dem Innenknöchel den Knochenhöcker ertasten und fest drücken.",
        why: "Ottawa Kriterium für den Mittelfuß. Schmerz hier ist ein Grund für ein Röntgenbild." },
      { id: "i3", p: [0.026, 0.045, -0.008], k: "soft", n: "Innenband (Deltaband)", x: 162, y: 228, r: 11,
        how: "Direkt unter dem Innenknöchel in die weiche Zone drücken.",
        why: "Beim Umknicken nach innen selten betroffen. Schmerz hier spricht für eine stärkere oder zusätzliche Verletzung." }
    ]
  };
  const ALL = PTS.a.concat(PTS.i);
  const NUMS = {}; Object.keys(PTS).forEach(v => PTS[v].forEach((p, k) => NUMS[p.id] = k + 1));
  const KIND = { bone: "Knochen, Ottawa", soft: "Band oder Sehne", high: "Hoher Bandbereich" };
  // Schmerz 0 bis 10 (NRS, 0 kein Schmerz, 10 schlimmster vorstellbarer). Farbstufe: 0 grün, 1 bis 4 gelb, 5 bis 10 rot.
  const lv = v => v == null ? null : v === 0 ? 0 : v <= 4 ? 1 : 2;
  const WHEN = { d: "nur beim Drücken", g: "auch beim Gehen oder Belasten", r: "auch in Ruhe" };
  const SW = ["keine", "leicht", "mäßig", "stark"], BR = ["keiner", "ganz leicht", "deutlich", "bis Fußsohle oder Zehen"];
  const desc = p => p.n + ": " + fz[p.id] + " von 10" + (fz[p.id] > 0 && fw[p.id] ? ", " + WHEN[fw[p.id]] : "");
  const EXTRA = [
    { id: "walk", lvl: "red", n: "Ich kann nicht vier Schritte hintereinander ohne deutliches Hinken gehen", r: "Vier Schritte ohne starkes Hinken nicht möglich" },
    { id: "numb", lvl: "red", n: "Taubheit, Kribbeln oder kalte, blasse Zehen", r: "Gefühlsstörung oder Durchblutung am Fuß" },
    { id: "form", lvl: "red", n: "Sichtbare Fehlstellung oder der Knöchel fühlt sich verrutscht an", r: "Fehlstellung" },
    { id: "squeeze", lvl: "amber", n: "Wade in der Unterschenkelmitte zusammendrücken: Schmerz am Knöchel (Squeeze Test)", r: "Squeeze Test positiv, Syndesmose abklären" }
  ];

  const s = (tag, a, parent) => { const e = document.createElementNS(NS, tag); Object.keys(a || {}).forEach(k => e.setAttribute(k, a[k])); if (parent) parent.append(e); return e; };

  function init(r) {
    root = r;
    root.innerHTML = `<section class="card"><h1 style="font-size:32px">Fuß Check rechts</h1>
      <p class="callout">Das ist eine Orientierung nach den Ottawa Ankle Rules, keine Diagnose. Sie sagt nur, ob ein Röntgenbild naheliegt. Die Bänder prüft danach der Physio oder die Orthopädie.</p>
      <p class="hint">Mit Daumen oder Fingerkuppe fest drücken, ohne Ruck. Zuerst die gesunde linke Seite zum Vergleich. Punkt antippen, dann Schmerz von 0 bis 10 eintragen. Abbrechen, wenn es stark weh tut.</p></section>
      <section class="card"><div class="seg" id="fzSeg"></div><div class="fz-svgbox"><div class="fz-3d" id="fz3d"><div class="fz-msg" id="fz3dMsg">Lade 3D Modell…</div></div><div id="fzSvg" hidden></div></div><div class="seg" id="fzTog"></div><p class="hint" id="fz3dHint">Ziehen dreht den Fuß, zwei Finger zoomen, eine Zahl antippt den Punkt. Die Zahlen liegen etwa 7 mm außerhalb des Knochens, dort wo du auf der Haut drückst.</p><div class="chips" id="fzLeg"></div><p class="hint">Knochen: BodyParts3D, The Database Center for Life Science, CC BY SA 2.1 Japan, vereinfacht und angepasst. Bänder und Sehnen sind vereinfachte Röhren zwischen typischen Ansatzpunkten, keine echten Daten. Achillessehne aus demselben Datensatz.</p></section>
      <section class="card" id="fzDetail"></section>
      <section class="card"><h2>Weitere Fragen</h2><p class="hint">Haken setzen, wenn es zutrifft.</p><div id="fzEx"></div><div id="fzGr"></div><p class="fz-sub" style="margin-top:14px">Eigene Beobachtungen</p><textarea class="fz-note" id="fzNote" placeholder="z.B. Schwellung außen, ganz leichter Bluterguss, Schmerz beim Auftreten, Kribbeln, was dir sonst auffällt"></textarea></section>
      <section class="card"><h2>Einordnung</h2><div id="fzRes"></div><div class="row"><button class="primary" id="fzSave">Ergebnis speichern</button><button id="fzCopy">Für den Check-in kopieren</button><button id="fzFb">Als Feedback ins Sheet</button><button id="fzReset">Zurücksetzen</button></div><span class="hint" id="fzStatus"></span></section>`;
    const seg = T.$("fzSeg");
    [["a", "Außenseite"], ["i", "Innenseite"]].forEach(x => {
      const b = el("button", null, x[1]); b.type = "button"; b.dataset.v = x[0];
      b.onclick = () => { view = x[0]; if (viewer) viewer.look(view); update(); }; seg.append(b);
    });
    const leg = T.$("fzLeg");
    [["chip", "Roter gestrichelter Ring: Knochenpunkt"], ["chip good", "Kein Schmerz (0)"], ["chip warn", "Schmerz 1 bis 4"], ["chip bad", "Schmerz 5 bis 10"]].forEach(x => leg.append(el("span", x[0], x[1])));
    const tog = T.$("fzTog");
    [["lig", "Bänder"], ["tend", "Sehnen"]].forEach(x => {
      const b = el("button", null, x[1]); b.type = "button"; b.setAttribute("aria-pressed", "true");
      b.onclick = () => { const on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", on ? "true" : "false"); if (viewer) viewer.layer(x[0], on); };
      tog.append(b);
    });
    mount3d();
    const exb = T.$("fzEx");
    EXTRA.forEach(e => {
      const lab = el("label", "fz-chk"), c = el("input"); c.type = "checkbox";
      c.onchange = () => { ex[e.id] = c.checked; refresh(); };
      lab.append(c, el("span", null, e.n)); exb.append(lab);
    });
    const grb = T.$("fzGr");
    [["sw", "Schwellung", SW], ["br", "Bluterguss", BR]].forEach(g => {
      const lb = el("p", "fz-sub", g[1]); lb.style.margin = "12px 0 6px"; grb.append(lb);
      const seg = el("div", "seg"); seg.dataset.g = g[0];
      g[2].forEach((t, k) => { const b = el("button", null, t); b.type = "button"; b.setAttribute("aria-pressed", "false"); b.onclick = () => { gr[g[0]] = gr[g[0]] === k ? null : k; refresh(); }; seg.append(b); });
      grb.append(seg);
    });
    T.$("fzNote").oninput = () => { result(); };
    T.$("fzSave").onclick = save; T.$("fzCopy").onclick = copy; T.$("fzFb").onclick = sendFb;
    T.$("fzReset").onclick = () => { Object.keys(fz).forEach(k => delete fz[k]); Object.keys(fw).forEach(k => delete fw[k]); gr.sw = gr.br = null; T.$("fzNote").value = ""; Object.keys(ex).forEach(k => delete ex[k]); exb.querySelectorAll("input").forEach(c => c.checked = false); T.$("fzStatus").textContent = ""; refresh(); };
    update();
  }

  const THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js";
  const GL_URL = "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js";
  const MODEL = "models/foot.glb";
  let viewer = null, fallback = false;
  const loadScript = (src, ready) => new Promise((res, rej) => {
    if (ready()) return res();
    const have = document.querySelector('script[src="' + src + '"]');
    if (have) { let n = 0; const t = setInterval(() => { if (ready()) { clearInterval(t); res(); } else if (++n > 300) { clearInterval(t); rej(new Error(src)); } }, 50); return; }
    const e = document.createElement("script"); e.src = src; e.onload = res; e.onerror = () => rej(new Error(src)); document.head.append(e);
  });
  async function mount3d() {
    const host = T.$("fz3d"), msg = T.$("fz3dMsg");
    try {
      await loadScript(THREE_URL, () => !!window.THREE);
      await loadScript(GL_URL, () => !!(window.THREE && window.THREE.GLTFLoader));
      const THREE = window.THREE, V3 = THREE.Vector3;
      const gltf = await new Promise((res, rej) => new THREE.GLTFLoader().load(MODEL, res, undefined, rej));
      const canvas = document.createElement("canvas"); host.prepend(canvas);
      const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.02, 5);
      scene.add(new THREE.HemisphereLight(0xffffff, 0x887777, 0.8));
      const dl = new THREE.DirectionalLight(0xffffff, 0.8); dl.position.set(-1, 2, 2); scene.add(dl);
      const dl2 = new THREE.DirectionalLight(0xffeedd, 0.4); dl2.position.set(2, 1, -2); scene.add(dl2);
      const COL = { bone: 0xe9e1cf, lig: 0xc84b3f, tend: 0xe2a257 }, layers = { bone: [], lig: [], tend: [] };
      gltf.scene.traverse(o => {
        if (!o.isMesh) return;
        if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
        const n = String(o.name), k = n.startsWith("lig_") ? "lig" : n.startsWith("tendon_") ? "tend" : "bone";
        o.material = new THREE.MeshStandardMaterial({ color: COL[k], roughness: 0.62, metalness: 0, side: THREE.DoubleSide });
        layers[k].push(o);
      });
      scene.add(gltf.scene);
      // Punkte als Zahlen-Sprites
      const cache = {}, FILL = ["#DDF3E2", "#FBF0D6", "#FBE1E1"], STK = ["#2B8A3E", "#B7791F", "#C92A2A"];
      const tex = (num, sv, bone, sel) => {
        const key = num + "|" + sv + "|" + bone + "|" + sel; if (cache[key]) return cache[key];
        const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
        g.beginPath(); g.arc(64, 64, 40, 0, 7); g.fillStyle = sv == null ? "#FFFFFF" : FILL[sv]; g.fill(); g.lineWidth = 6; g.strokeStyle = sv == null ? "#151A21" : STK[sv]; g.stroke();
        if (bone) { g.beginPath(); g.setLineDash([8, 7]); g.arc(64, 64, 52, 0, 7); g.lineWidth = 5; g.strokeStyle = "#C92A2A"; g.stroke(); g.setLineDash([]); }
        if (sel) { g.beginPath(); g.arc(64, 64, 59, 0, 7); g.lineWidth = 7; g.strokeStyle = "#D9480F"; g.stroke(); }
        g.fillStyle = "#151A21"; g.font = "700 48px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(num), 64, 68);
        const t = new THREE.CanvasTexture(c); return cache[key] = t;
      };
      const sprites = ALL.map(p => {
        const m = new THREE.SpriteMaterial({ map: tex(NUMS[p.id], null, p.k === "bone", false), depthTest: false, transparent: true });
        const sp = new THREE.Sprite(m); sp.position.set(...p.p); sp.scale.set(0.028, 0.028, 1); sp.renderOrder = 10;
        sp.userData = { id: p.id, side: p.p[0] < 0 ? -1 : 1, bone: p.k === "bone" }; scene.add(sp); return sp;
      });
      const tgt = new V3(0, 0.07, 0.045), sph = { th: -Math.PI / 2 + 0.35, ph: Math.PI / 2 - 0.12, d: 0.58 };
      const VIEW = { a: [-Math.PI / 2 + 0.35, 0.58], i: [Math.PI / 2 - 0.35, 0.58] };
      let need = true, anim = null;
      const size = () => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); need = true; };
      const ro = new ResizeObserver(size); ro.observe(host); size();
      const render = () => {
        cam.position.set(tgt.x + sph.d * Math.sin(sph.ph) * Math.sin(sph.th), tgt.y + sph.d * Math.cos(sph.ph), tgt.z + sph.d * Math.sin(sph.ph) * Math.cos(sph.th)); cam.lookAt(tgt);
        sprites.forEach(s => { s.visible = s.userData.side * (cam.position.x - tgt.x) > 0.03; });
        r.render(scene, cam);
      };
      const step = now => {
        if (!anim) return; const u = Math.min(1, (now - anim.t0) / 520), e = u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u);
        let dth = anim.th - anim.f.th; while (dth > Math.PI) dth -= 2 * Math.PI; while (dth < -Math.PI) dth += 2 * Math.PI;
        sph.th = anim.f.th + dth * e; sph.d = anim.f.d + (anim.d - anim.f.d) * e; sph.ph = anim.f.ph + (anim.ph - anim.f.ph) * e;
        if (u >= 1) anim = null; need = true;
      };
      const raf = requestAnimationFrame(function loop(now) { requestAnimationFrame(loop); step(now); if (need) { need = false; render(); } });
      const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
      const pick = ev => {
        const b = canvas.getBoundingClientRect(); v2.set((ev.clientX - b.left) / b.width * 2 - 1, -((ev.clientY - b.top) / b.height) * 2 + 1);
        ray.setFromCamera(v2, cam); const h = ray.intersectObjects(sprites.filter(s => s.visible), false); return h.length ? h[0].object.userData.id : null;
      };
      const pts = new Map(); let last = null, moved = 0, pinch = 0;
      canvas.style.touchAction = "none";
      canvas.addEventListener("pointerdown", e => { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); last = [e.clientX, e.clientY]; moved = 0; anim = null; if (pts.size === 2) { const a = [...pts.values()]; pinch = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); } });
      canvas.addEventListener("pointermove", e => {
        if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
        if (pts.size === 2) { const a = [...pts.values()], d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); if (pinch) sph.d = Math.max(0.22, Math.min(1.1, sph.d * pinch / d)); pinch = d; moved = 99; need = true; return; }
        const dx = e.clientX - last[0], dy = e.clientY - last[1]; moved += Math.abs(dx) + Math.abs(dy); last = [e.clientX, e.clientY];
        sph.th -= dx * 0.008; sph.ph = Math.max(0.15, Math.min(Math.PI - 0.15, sph.ph - dy * 0.006)); need = true;
      });
      const up = e => { const was = pts.size === 1 && moved < 6; pts.delete(e.pointerId); pinch = 0; if (pts.size === 1) last = [...pts.values()][0]; if (was && e.type === "pointerup") { const id = pick(e); if (id) { view = id[0] === "a" ? "a" : "i"; selId[view] = id; update(); } } };
      canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
      canvas.addEventListener("wheel", e => { e.preventDefault(); sph.d = Math.max(0.22, Math.min(1.1, sph.d * (1 + e.deltaY * 0.0012))); need = true; }, { passive: false });
      canvas.addEventListener("contextmenu", e => e.preventDefault());
      viewer = {
        look(v) { const t = VIEW[v]; anim = { t0: performance.now(), f: { th: sph.th, ph: sph.ph, d: sph.d }, th: t[0], ph: Math.PI / 2 - 0.12, d: t[1] }; need = true; },
        layer(k, on) { layers[k].forEach(o => o.visible = on); need = true; },
        refresh() { sprites.forEach(s => { const id = s.userData.id, sel = selId[id[0] === "a" ? "a" : "i"] === id; s.material.map = tex(NUMS[id], lv(fz[id]), s.userData.bone, sel); s.material.needsUpdate = true; const k = sel ? 0.034 : 0.028; s.scale.set(k, k, 1); }); need = true; },
        _dbg: { sph, cam, tgt }
      };
      msg.remove(); T.$("fzSvg").hidden = true; viewer.look(view); viewer.refresh();
    } catch (err) {
      console.error(err); fallback = true; host.hidden = true; T.$("fzSvg").hidden = false; T.$("fz3dHint").textContent = "Das 3D Modell konnte nicht geladen werden. Hier die einfache Skizze."; update();
    }
  }

  function draw() {
    const box = T.$("fzSvg"); box.replaceChildren();
    const svg = s("svg", { viewBox: "0 0 360 300", role: "img", "aria-label": view === "a" ? "Rechter Fuß von außen mit Druckpunkten" : "Rechter Fuß von innen mit Druckpunkten" }, box);
    const OUT = "M135 8 L215 8 C217 70 220 115 226 150 C250 165 285 185 315 203 C336 214 342 232 332 246 C324 258 300 262 270 262 L128 262 C104 262 92 246 92 224 C92 196 106 176 116 160 C127 146 131 100 135 8 Z";
    const txt = (x, y, t, anchor) => { const e = s("text", { x, y, class: "fz-lbl", "text-anchor": anchor }, svg); e.textContent = t; };
    if (view === "a") {
      s("path", { d: OUT, class: "fz-skin" }, svg);
      s("ellipse", { cx: 172, cy: 196, rx: 16, ry: 26, class: "fz-feat" }, svg);
      txt(176, 26, "Unterschenkel", "middle"); txt(92, 286, "Ferse", "start"); txt(332, 286, "Zehen", "end");
    } else {
      const g = s("g", { transform: "translate(360 0) scale(-1 1)" }, svg);
      s("path", { d: OUT, class: "fz-skin" }, g);
      s("ellipse", { cx: 165, cy: 186, rx: 15, ry: 24, class: "fz-feat" }, svg);
      txt(184, 26, "Unterschenkel", "middle"); txt(268, 286, "Ferse", "end"); txt(28, 286, "Zehen", "start");
    }
    PTS[view].forEach(p => {
      const sv = lv(fz[p.id]);
      const g = s("g", { class: "fz-pt " + p.k + (sv != null ? " s" + sv : "") + (selId[view] === p.id ? " sel" : ""), tabindex: 0, role: "button", "aria-label": NUMS[p.id] + " " + p.n + ", " + (fz[p.id] != null ? fz[p.id] + " von 10" : "nicht geprüft") }, svg);
      s("circle", { cx: p.x, cy: p.y, r: p.r, class: "fz-halo" }, g);
      s("circle", { cx: p.x, cy: p.y, r: Math.max(p.r, 18), class: "fz-hit" }, g);
      s("circle", { cx: p.x, cy: p.y, r: 10, class: "fz-dot" }, g);
      const t = s("text", { x: p.x, y: p.y, class: "fz-num" }, g); t.textContent = NUMS[p.id];
      const pick = () => { selId[view] = p.id; update(); };
      g.addEventListener("click", pick);
      g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
    });
  }

  function listAndDetail() {
    const sel = ALL.find(p => p.id === selId[view]);
    const d = T.$("fzDetail"); d.replaceChildren();
    const list = el("div", "fz-list");
    PTS[view].forEach(p => {
      const b = el("button", "fz-item"); b.type = "button";
      if (p.id === selId[view]) b.setAttribute("aria-current", "true");
      const v = fz[p.id], sv = lv(v);
      b.append(el("span", null, NUMS[p.id] + "  " + p.n), el("span", "chip" + (sv === 0 ? " good" : sv === 1 ? " warn" : sv === 2 ? " bad" : ""), v != null ? v + " von 10" + (v > 0 && fw[p.id] === "r" ? ", Ruhe" : "") : "offen"));
      b.onclick = () => { selId[view] = p.id; update(); };
      list.append(b);
    });
    d.append(el("p", "fz-sub", "Punkte dieser Seite"), list);
    d.append(el("h2", null, NUMS[sel.id] + "  " + sel.n), el("span", "tag " + (sel.k === "bone" ? "a" : "p"), KIND[sel.k]));
    const how = el("p"); how.append(el("b", null, "So drückst du: "), document.createTextNode(sel.how));
    const why = el("p"); why.append(el("b", null, "Was es heißt: "), document.createTextNode(sel.why));
    d.append(how, why);
    d.append(el("p", "fz-sub", "Schmerz beim Drücken"));
    const sc = el("div", "fz-scale");
    for (let k = 0; k <= 10; k++) {
      const b = el("button", "l" + lv(k), String(k)); b.type = "button"; b.setAttribute("aria-pressed", fz[sel.id] === k ? "true" : "false"); b.setAttribute("aria-label", "Schmerz " + k + " von 10");
      b.onclick = () => { if (fz[sel.id] === k) { delete fz[sel.id]; delete fw[sel.id]; } else { fz[sel.id] = k; if (k === 0) delete fw[sel.id]; } refresh(); };
      sc.append(b);
    }
    const ends = el("div", "fz-ends"); ends.append(el("span", null, "0 kein Schmerz"), el("span", null, "10 schlimmster vorstellbar"));
    d.append(sc, ends);
    if (fz[sel.id] > 0) {
      d.append(el("p", "fz-sub", "Wann tut es weh?"));
      const seg = el("div", "seg");
      Object.keys(WHEN).forEach(k => {
        const b = el("button", null, WHEN[k][0].toUpperCase() + WHEN[k].slice(1)); b.type = "button"; b.setAttribute("aria-pressed", fw[sel.id] === k ? "true" : "false");
        b.onclick = () => { if (fw[sel.id] === k) delete fw[sel.id]; else fw[sel.id] = k; refresh(); };
        seg.append(b);
      });
      d.append(seg, el("p", "hint", "Schmerz in Ruhe oder nachts ohne Druck ist ein Warnzeichen und wird in der Einordnung höher gewichtet."));
    }
  }

  function evaluate() {
    const bones = ALL.filter(p => p.k === "bone"), done = bones.filter(p => fz[p.id] != null).length;
    const reds = [], ambers = [];
    bones.forEach(p => { if (fz[p.id] > 0) reds.push(desc(p)); });
    EXTRA.forEach(e => { if (ex[e.id]) (e.lvl === "red" ? reds : ambers).push(e.r); });
    ALL.filter(p => p.k === "high").forEach(p => { if (fz[p.id] > 0) ambers.push(desc(p)); });
    const soft = [];
    ALL.filter(p => p.k === "soft" && fz[p.id] > 0).forEach(p => { if (fz[p.id] >= 7 || fw[p.id] === "r") ambers.push(desc(p)); else soft.push(desc(p)); });
    if (gr.sw === 3) ambers.push("Starke Schwellung");
    if (gr.br === 3) ambers.push("Bluterguss bis in Fußsohle oder Zehen");
    if (reds.length) return { lvl: "bad", title: "Röntgen heute abklären lassen", text: "Notaufnahme oder Orthopädie, am besten heute. Nicht laufen, Fuß entlasten, hochlagern, kühlen.", why: reds.concat(ambers, soft), done };
    if (ambers.length) return { lvl: "warn", title: "Innerhalb von 24 Stunden untersuchen lassen", text: "Ein hoher Bandschaden oder eine Begleitverletzung ist möglich. Kein Lauftraining.", why: ambers.concat(soft), done };
    if (soft.length) return { lvl: "warn", title: "Bandverletzung wahrscheinlich", text: "Physio oder Orthopädie in 2 bis 3 Tagen mit Stabilitätstest. Laufpause bis dahin.", why: soft, done };
    if (done === bones.length) return { lvl: "good", title: "Nach den Ottawa Regeln kein Röntgenbild nötig", text: "Das ersetzt keine Untersuchung der Bänder. Mit Schwellung bleibt die Laufpause, Abklärung beim Physio in den nächsten Tagen.", why: [], done };
    return { lvl: "", title: "Noch nicht genug geprüft", text: "Prüfe zuerst alle vier Knochenpunkte (roter gestrichelter Ring) auf beiden Seiten und die weiteren Fragen.", why: [], done };
  }

  function result() {
    const r = evaluate(), box = T.$("fzRes"); box.replaceChildren();
    const c = el("div", "fz-res " + r.lvl);
    c.append(el("b", null, r.title), el("p", null, r.text));
    if (r.why.length) { const u = el("ul"); r.why.forEach(x => u.append(el("li", null, x))); c.append(u); }
    c.append(el("p", "hint", "Knochenpunkte geprüft: " + r.done + " von 4"));
    box.append(c);
  }

  function summary() {
    const r = evaluate(), now = new Date(), lines = [];
    lines.push("Fuß Check rechts, " + T.fmtFull(now) + ": " + r.title + ".");
    const pts = ALL.filter(p => fz[p.id] != null).map(p => p.n + " " + fz[p.id] + " von 10" + (fz[p.id] > 0 && fw[p.id] ? " (" + WHEN[fw[p.id]] + ")" : ""));
    if (pts.length) lines.push("Punkte: " + pts.join(", ") + ".");
    const e = EXTRA.filter(x => ex[x.id]).map(x => x.r);
    if (e.length) lines.push("Weitere: " + e.join(", ") + ".");
    if (gr.sw != null) lines.push("Schwellung: " + SW[gr.sw] + ".");
    if (gr.br != null) lines.push("Bluterguss: " + BR[gr.br] + ".");
    const note = ((T.$("fzNote") || {}).value || "").trim();
    if (note) lines.push("Eigene Beobachtung: " + note);
    return lines.join(" ");
  }

  async function copy() {
    const t = summary(), st = T.$("fzStatus");
    try { await navigator.clipboard.writeText(t); st.textContent = "Kopiert."; } catch (e) { st.textContent = t; }
  }

  async function sendFb() {
    const st = T.$("fzStatus");
    if (!T.addFeedback) { st.textContent = "Feedback ist hier nicht verfügbar. Nutze Kopieren."; return; }
    T.$("fzFb").disabled = true; st.textContent = "Sende…";
    try { await T.addFeedback("Fuß Check: " + summary()); st.textContent = "Im Tab Feedback gespeichert."; }
    catch (e) { st.textContent = "Nicht gespeichert (" + ((e && e.code) || "Fehler") + "). Nutze Kopieren."; }
    T.$("fzFb").disabled = false;
  }

  async function save() {
    const st = T.$("fzStatus"), db = S.db;
    if (!db) { st.textContent = "Speichern ist in dieser Ansicht nicht verfügbar. Nutze Kopieren."; return; }
    const now = Date.now(), r = evaluate();
    T.$("fzSave").disabled = true; st.textContent = "Speichere…";
    try {
      await db.collection("fusscheck").doc(String(now)).set({ createdAt: now, date: T.key(new Date()), side: "rechts", points: Object.assign({}, fz), when: Object.assign({}, fw), swelling: gr.sw, bruise: gr.br, note: ((T.$("fzNote") || {}).value || "").trim(), scale: "nrs10", extra: Object.assign({}, ex), level: r.lvl || "offen", text: summary() });
      st.textContent = "Gespeichert.";
    } catch (e) { st.textContent = "Nicht gespeichert (" + ((e && e.code) || "Fehler") + "). Nutze Kopieren."; }
    T.$("fzSave").disabled = false;
  }

  function refresh() { ["sw", "br"].forEach(k => { const sg = document.querySelector("#fzGr [data-g=" + k + "]"); if (sg) [...sg.children].forEach((b, i) => b.setAttribute("aria-pressed", gr[k] === i ? "true" : "false")); }); if (viewer) viewer.refresh(); else if (fallback) draw(); listAndDetail(); result(); T.$("fzSeg").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === view ? "true" : "false")); }
  function update() { if (!root) return; refresh(); }
  T.register({ id: "fuss", label: "Fuß", init, update });
})();
