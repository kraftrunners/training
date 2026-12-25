(function () {
  // 3D-Ansicht für Sehnen, Bänder und weitere Haltestrukturen (Modell joints.glb: Becken, Beine, Füße).
  const T = window.TSP;
  const VIEWS = { vorne: [0, .08], hinten: [Math.PI, .08], seite: [Math.PI / 2, .08], schraeg: [Math.PI * .22, .14] };
  const DEF = { target: [0, .52, -.03], dist: 2.55 };
  const BONE = 0xcbc1a8, CTX = 0xcf948a, GREY = 0xb9b9b9, ORANGE = 0xea580c;

  async function mount(host, opt) {
    const data = await T.Anatomy.load(opt.onProgress, "joints");
    const THREE = window.THREE, canvas = document.createElement("canvas");
    host.prepend(canvas);
    const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .03, 30);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x887777, .8));
    const dl = new THREE.DirectionalLight(0xffffff, .8); dl.position.set(1.5, 3, 3); scene.add(dl);
    const dl2 = new THREE.DirectionalLight(0xffeedd, .5); dl2.position.set(-2, 1, -3); scene.add(dl2);
    const V3 = THREE.Vector3, meshes = [], sel = { id: null, side: "l" }, layers = { bones: true, ctx: false };
    let need = true, anim = null, off = false;
    const root = new THREE.Group(); scene.add(root);
    data.parts.forEach(p => {
      const kind = p.kind, md = T.STRUCT_BY_ID[p.id];
      if ((kind === "t" || kind === "m") && !md) return;
      const col = new THREE.Color(kind === "b" ? BONE : kind === "x" ? CTX : md.col);
      const op = kind === "b" ? 1 : kind === "x" ? .13 : md.op;
      const o = new THREE.Mesh(T.Anatomy.geometry(p), new THREE.MeshStandardMaterial({ color: col, roughness: kind === "b" ? .8 : .55, metalness: 0, side: THREE.DoubleSide }));
      o.userData = { id: p.id, md, kind, side: p.side, base: col.clone(), op };
      root.add(o); meshes.push(o);
    });
    root.updateMatrixWorld(true);
    const spherical = { th: VIEWS.schraeg[0], ph: Math.PI / 2 - VIEWS.schraeg[1], d: DEF.dist }, tgt = new V3(...DEF.target);
    let shift = 0, shiftNow = 0;
    const render = () => {
      const s = spherical, W = host.clientWidth, H = host.clientHeight;
      if (W && H) { if (Math.abs(shiftNow) > .0005) cam.setViewOffset(W, H, 0, H * shiftNow, W, H); else cam.clearViewOffset(); }
      cam.position.set(tgt.x + s.d * Math.sin(s.ph) * Math.sin(s.th), tgt.y + s.d * Math.cos(s.ph), tgt.z + s.d * Math.sin(s.ph) * Math.cos(s.th)); cam.lookAt(tgt);
      r.render(scene, cam);
    };
    const size = () => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); need = true; };
    const ro = new ResizeObserver(size); ro.observe(host); size();
    const flyTo = (t, d, th, ph) => { anim = { t0: performance.now(), dur: 520, from: { x: tgt.x, y: tgt.y, z: tgt.z, d: spherical.d, th: spherical.th, ph: spherical.ph }, to: { x: t[0], y: t[1], z: t[2], d, th: th == null ? spherical.th : th, ph: ph == null ? spherical.ph : ph } }; need = true; };
    function stepAnim(now) {
      if (Math.abs(shift - shiftNow) > .0005) { shiftNow += (shift - shiftNow) * .2; need = true; } else if (shiftNow !== shift) { shiftNow = shift; need = true; }
      if (!anim) return; const u = Math.min(1, (now - anim.t0) / anim.dur), e = u < .5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u), f = anim.from, t = anim.to;
      let dth = t.th - f.th; while (dth > Math.PI) dth -= 2 * Math.PI; while (dth < -Math.PI) dth += 2 * Math.PI;
      tgt.set(f.x + (t.x - f.x) * e, f.y + (t.y - f.y) * e, f.z + (t.z - f.z) * e); spherical.d = f.d + (t.d - f.d) * e; spherical.th = f.th + dth * e; spherical.ph = f.ph + (t.ph - f.ph) * e;
      if (u >= 1) anim = null; need = true;
    }
    let raf = requestAnimationFrame(function loop(now) { raf = requestAnimationFrame(loop); if (off) return; stepAnim(now); if (need) { need = false; render(); } });

    const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
    const visibleMeshes = () => meshes.filter(m => m.visible && m.userData.kind !== "x");
    // Liefert die Struktur unter dem Finger. Knochen davor verdecken: dann ist das Ergebnis null.
    function pick(ev) {
      const b = canvas.getBoundingClientRect(); v2.set((ev.clientX - b.left) / b.width * 2 - 1, -((ev.clientY - b.top) / b.height) * 2 + 1);
      ray.setFromCamera(v2, cam);
      for (const x of ray.intersectObjects(visibleMeshes(), false)) {
        if (x.object.userData.kind === "b") { if (!sel.id) return null; continue; } // ohne Auswahl verdeckt der Knochen, mit Auswahl ist er durchsichtig
        return x.object;
      }
      return null;
    }
    const isOn = m => !!sel.id && m.userData.id === sel.id && (!m.userData.side || m.userData.side === sel.side);
    function paint() {
      const has = !!sel.id;
      meshes.forEach(m => {
        const u = m.userData, M = m.material; let on = false, op = u.op, vis = true;
        if (u.kind === "b") { vis = layers.bones; op = has ? .3 : 1; M.color.copy(u.base); }
        else if (u.kind === "x") { vis = layers.ctx; op = has ? .1 : .13; M.color.copy(u.base); }
        else if (u.kind === "m") { on = isOn(m); vis = on || layers.ctx; if (on) { op = 1; M.color.setHex(ORANGE); } else { op = has ? .1 : .13; M.color.setHex(CTX); } } // Muskeln mit Sehnen: nur bei Auswahl, sonst Umriss
        else { on = isOn(m); if (on) { op = 1; M.color.setHex(ORANGE); } else if (has) { op = .18; M.color.setHex(GREY); } else M.color.copy(u.base); }
        m.visible = vis; M.emissive.setHex(on ? 0xc2410c : 0x000000); M.emissiveIntensity = on ? .35 : 0;
        M.opacity = op; M.transparent = op < 1; M.depthWrite = op >= .8; M.needsUpdate = true;
        m.renderOrder = on ? 3 : u.kind === "b" ? 1 : u.kind === "x" || u.kind === "m" ? 4 : 2;
      }); need = true;
    }
    function focus() {
      const list = meshes.filter(isOn); if (!list.length) return;
      const box = new THREE.Box3(); list.forEach(m => box.expandByObject(m));
      const c = box.getCenter(new V3()), sz = box.getSize(new V3()), ext = Math.max(sz.x, sz.y, sz.z), md = list[0].userData.md, sx = Math.abs(c.x) < .02 ? 0 : Math.sign(c.x);
      let th = sx * .5, ph = Math.PI / 2 - .12; if (md.v === "h") th = Math.PI - sx * .5; else if (md.v === "a") th = sx * (Math.PI / 2 - .3); else if (md.v === "u") { th = sx * .45; ph = Math.PI / 2 + .95; }
      flyTo([c.x, c.y, c.z], Math.max(.55, Math.min(2.6, ext * 2.7 + .32)), th, ph);
    }
    function select(id, side, o) {
      sel.id = id || null; sel.side = side || sel.side || "l"; paint();
      if (sel.id && (!o || o.fly !== false)) focus();
    }
    let moved = 0, last = null, mid = null; const pts = new Map(); let pinch = 0;
    canvas.addEventListener("pointerdown", e => { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); last = [e.clientX, e.clientY]; moved = 0; anim = null; if (pts.size === 2) { const a = [...pts.values()]; pinch = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); mid = [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2]; } });
    const panBy = (dx, dy) => { const k = spherical.d * 2 * Math.tan(cam.fov * Math.PI / 360) / (host.clientHeight || 400), rt = new V3().setFromMatrixColumn(cam.matrixWorld, 0), upv = new V3().setFromMatrixColumn(cam.matrixWorld, 1); tgt.addScaledVector(rt, -dx * k).addScaledVector(upv, dy * k); need = true; };
    canvas.addEventListener("pointermove", e => {
      if (!pts.has(e.pointerId)) { if (opt.onHover && e.pointerType === "mouse") { const m = pick(e); canvas.style.cursor = m ? "pointer" : "grab"; opt.onHover(m && m.userData); } return; }
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { const a = [...pts.values()], d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]), m2 = [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2]; if (pinch) spherical.d = Math.max(.35, Math.min(5, spherical.d * pinch / d)); if (mid) panBy(m2[0] - mid[0], m2[1] - mid[1]); pinch = d; mid = m2; moved = 99; need = true; return; }
      const dx = e.clientX - last[0], dy = e.clientY - last[1]; moved += Math.abs(dx) + Math.abs(dy); last = [e.clientX, e.clientY];
      if (e.shiftKey || e.buttons === 2) panBy(dx, dy);
      else { spherical.th -= dx * .008; spherical.ph = Math.max(.05, Math.min(Math.PI - .05, spherical.ph - dy * .006)); need = true; }
    });
    const up = e => { const was = pts.size === 1 && moved < 6; pts.delete(e.pointerId); pinch = 0; mid = null; if (pts.size === 1) last = [...pts.values()][0]; if (was && e.type === "pointerup") { const m = pick(e); if (m) opt.onSelect(m.userData.id, m.userData.side); else opt.onSelect(null, null); } };
    canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("wheel", e => { e.preventDefault(); spherical.d = Math.max(.35, Math.min(5, spherical.d * (1 + e.deltaY * .0012))); need = true; }, { passive: false });
    canvas.addEventListener("contextmenu", e => e.preventDefault());
    canvas.style.touchAction = "none";
    paint();
    return {
      el: canvas, select, setShift(f) { shift = f; need = true; }, setActive(a) { off = !a; canvas.style.display = a ? "" : "none"; if (a) { size(); need = true; } },
      setLayers(o) { Object.assign(layers, o); paint(); }, layers,
      clear() { sel.id = null; paint(); }, reset() { sel.id = null; paint(); flyTo(DEF.target, DEF.dist, VIEWS.schraeg[0], Math.PI / 2 - VIEWS.schraeg[1]); },
      zoom(f) { flyTo([tgt.x, tgt.y, tgt.z], Math.max(.35, Math.min(5, spherical.d * f))); },
      view(n) { const v = VIEWS[n]; flyTo([tgt.x, tgt.y, tgt.z], spherical.d, v[0], Math.PI / 2 - v[1]); },
      resize: size, dispose() { cancelAnimationFrame(raf); ro.disconnect(); r.dispose(); canvas.remove(); },
      _dbg: { spherical, tgt, cam, meshes, sel }
    };
  }
  T.Joint3D = { mount };
})();
