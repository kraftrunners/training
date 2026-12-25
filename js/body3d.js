(function () {
  const T = window.TSP;
  const VIEWS = { vorne: [0, .08], hinten: [Math.PI, .08], seite: [Math.PI / 2, .08], schraeg: [Math.PI * .22, .14] };
  const DEF = { target: [0, .78, 0], dist: 3.5 };
  const CH = { hinten: 0xb8453c, vorne: 0xd98b3a, fuss: 0xc7a24a, becken: 0xa8587a, arme: 0xb86f58 };
  const GL = "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js";
  const loadScript = src => new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = () => rej(new Error(src)); document.head.append(s); });

  async function mount(host, opt) {
    const data = await T.Anatomy.load(opt.onProgress);
    const THREE = window.THREE, canvas = document.createElement("canvas");
    host.prepend(canvas);
    const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .05, 30);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x887777, .75));
    const dl = new THREE.DirectionalLight(0xffffff, .85); dl.position.set(1.5, 3, 3); scene.add(dl);
    const dl2 = new THREE.DirectionalLight(0xffeedd, .45); dl2.position.set(-2, 1, -3); scene.add(dl2);
    const meshes = [], sel = { ids: null, side: null, both: false }, state = { color: "muscle" };
    const V3 = THREE.Vector3;
    const MUSCLE = 0xc4564c, TENDON = 0xf1e9d9, SONST = 0xcf948a, ORANGE = 0xea580c;
    let need = true, anim = null, off = false;
    const root = new THREE.Group(); scene.add(root);
    const hash = s => { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) | 0; return ((h >>> 0) % 1000) / 1000; };
    data.parts.forEach(p => {
      const md = T.muscById(p.id); if (!md) return;
      const col = new THREE.Color(p.tendon || p.bone ? TENDON : p.id === "sonst" ? SONST : MUSCLE);
      if (!p.tendon && !p.bone) col.offsetHSL(0, 0, (hash(p.id) - .5) * .07);
      const o = new THREE.Mesh(T.Anatomy.geometry(p), new THREE.MeshStandardMaterial({ color: col, roughness: .62, metalness: 0, side: THREE.DoubleSide }));
      o.userData = { id: p.id, md, g: md.g, c: md.c, side: p.side, tendon: p.tendon || p.bone, base: col.clone() };
      root.add(o); meshes.push(o);
    });
    root.updateMatrixWorld(true);
    const gcenter = new THREE.Box3().setFromObject(root).getCenter(new V3());
    const spherical = { th: VIEWS.schraeg[0], ph: Math.PI / 2 - VIEWS.schraeg[1], d: DEF.dist }, tgt = new V3(...DEF.target);
    let shift = 0, shiftNow = 0;
    const render = () => {
      const s = spherical;
      const W = host.clientWidth, H = host.clientHeight; if (W && H) { if (Math.abs(shiftNow) > .0005) cam.setViewOffset(W, H, 0, H * shiftNow, W, H); else cam.clearViewOffset(); }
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
    function pick(ev) {
      const b = canvas.getBoundingClientRect(); v2.set((ev.clientX - b.left) / b.width * 2 - 1, -((ev.clientY - b.top) / b.height) * 2 + 1);
      ray.setFromCamera(v2, cam);
      const h = ray.intersectObjects(meshes, false); return h.length ? h[0].object : null;
    }
    const isOn = m => !!sel.ids && sel.ids.includes(m.userData.id) && (sel.both || !m.userData.side || !sel.side || m.userData.side === sel.side);
    function paint() {
      meshes.forEach(m => {
        const on = isOn(m), dim = !!sel.ids && !on, u = m.userData, M = m.material;
        if (on) M.color.setHex(u.tendon ? 0xffd6b0 : ORANGE);
        else if (dim) M.color.setHex(0xb9b9b9);
        else if (state.color === "chain" && u.c && !u.tendon) M.color.setHex(CH[u.c]); else M.color.copy(u.base);
        M.emissive.setHex(on ? 0xc2410c : 0x000000); M.emissiveIntensity = on ? .35 : 0;
        M.transparent = dim; M.opacity = dim ? .3 : 1; M.depthWrite = !dim; M.needsUpdate = true;
        m.renderOrder = dim ? 1 : 0;
      }); need = true;
    }
    function focus(list) {
      const box = new THREE.Box3(); list.forEach(m => box.expandByObject(m));
      const c = box.getCenter(new V3()), sz = box.getSize(new V3()), ext = Math.max(sz.x, sz.y, sz.z);
      const back = c.z < gcenter.z - .012, sideX = list.length && !sel.both ? Math.sign(c.x) : 0;
      flyTo([c.x, c.y, c.z], Math.max(.9, Math.min(3.4, ext * 2.3 + .55)), (back ? Math.PI : 0) + sideX * (back ? .4 : -.4), Math.PI / 2 - .1);
    }
    function selectIds(ids, side, opts) {
      sel.ids = ids; sel.side = side || null; sel.both = !!(opts && opts.both); paint();
      if (ids && (!opts || opts.fly !== false)) { const list = meshes.filter(isOn); if (list.length) focus(list); }
    }
    let dragging = false, moved = 0, last = null, mid = null; const pts = new Map(); let pinch = 0;
    canvas.addEventListener("pointerdown", e => { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); last = [e.clientX, e.clientY]; moved = 0; dragging = true; anim = null; if (pts.size === 2) { const a = [...pts.values()]; pinch = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); mid = [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2]; } });
    const panBy = (dx, dy) => { const k = spherical.d * 2 * Math.tan(cam.fov * Math.PI / 360) / (host.clientHeight || 400), rt = new V3().setFromMatrixColumn(cam.matrixWorld, 0), upv = new V3().setFromMatrixColumn(cam.matrixWorld, 1); tgt.addScaledVector(rt, -dx * k).addScaledVector(upv, dy * k); need = true; };
    canvas.addEventListener("pointermove", e => {
      if (!pts.has(e.pointerId)) { if (opt.onHover && e.pointerType === "mouse") { const m = pick(e); canvas.style.cursor = m ? "pointer" : "grab"; opt.onHover(m && m.userData); } return; }
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { const a = [...pts.values()], d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]), m2 = [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2]; if (pinch) spherical.d = Math.max(.5, Math.min(6, spherical.d * pinch / d)); if (mid) panBy(m2[0] - mid[0], m2[1] - mid[1]); pinch = d; mid = m2; moved = 99; need = true; return; }
      const dx = e.clientX - last[0], dy = e.clientY - last[1]; moved += Math.abs(dx) + Math.abs(dy); last = [e.clientX, e.clientY];
      if (e.shiftKey || e.buttons === 2) { panBy(dx, dy); }
      else { spherical.th -= dx * .008; spherical.ph = Math.max(.05, Math.min(Math.PI - .05, spherical.ph - dy * .006)); need = true; }
    });
    const up = e => { const was = pts.size === 1 && moved < 6; pts.delete(e.pointerId); pinch = 0; mid = null; if (pts.size === 1) last = [...pts.values()][0]; if (!pts.size) dragging = false; if (was && e.type === "pointerup") { const m = pick(e); if (m) opt.onSelect(m.userData.id, m.userData.side); else opt.onSelect(null, null); } };
    canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("wheel", e => { e.preventDefault(); spherical.d = Math.max(.5, Math.min(6, spherical.d * (1 + e.deltaY * .0012))); need = true; }, { passive: false });
    canvas.addEventListener("contextmenu", e => e.preventDefault());
    canvas.style.touchAction = "none";
    paint();
    return {
      setShift(f) { shift = f; need = true; }, setActive(a) { off = !a; canvas.style.display = a ? "" : "none"; if (a) { size(); need = true; } }, selectIds, setColor(m) { state.color = m; paint(); },
      clear() { sel.ids = null; paint(); }, reset() { sel.ids = null; paint(); flyTo(DEF.target, DEF.dist, VIEWS.schraeg[0], Math.PI / 2 - VIEWS.schraeg[1]); },
      zoom(f) { flyTo([tgt.x, tgt.y, tgt.z], Math.max(.5, Math.min(6, spherical.d * f))); },
      view(n) { const v = VIEWS[n]; flyTo([tgt.x, tgt.y, tgt.z], spherical.d, v[0], Math.PI / 2 - v[1]); },
      resize: size, dispose() { cancelAnimationFrame(raf); ro.disconnect(); r.dispose(); canvas.remove(); },
      _dbg: { spherical, tgt, cam, meshes }
    };
  }
  T.Body3D = { mount };
})();
