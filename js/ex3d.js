(function () {
  // 3D-Übungsfiguren: dasselbe vereinfachte Muskelmodell wie auf der Körperseite, mit Skelett animiert.
  const T = window.TSP, d = Math.PI / 180;
  const R = { pelvis: [0, .80, .06], spine: [0, .93, .05], hip: [.09, .80, .07], knee: [.085, .40, .08], ankle: [.07, 0, .05], sho: [.16, 1.29, .06], elb: [.215, 1.03, .05], floor: -.073 };
  const mir = (p, s) => [p[0] * s, p[1], p[2]];
  const BD = [["pelvis", -1, R.pelvis], ["spine", 0, R.spine], ["thighL", 0, R.hip], ["shankL", 2, R.knee], ["footL", 3, R.ankle], ["thighR", 0, mir(R.hip, -1)], ["shankR", 5, mir(R.knee, -1)], ["footR", 6, mir(R.ankle, -1)], ["uarmL", 1, R.sho], ["farmL", 8, R.elb], ["uarmR", 1, mir(R.sho, -1)], ["farmR", 10, mir(R.elb, -1)]];
  const I = { pelvis: 0, spine: 1, thighL: 2, shankL: 3, footL: 4, thighR: 5, shankR: 6, footR: 7, uarmL: 8, farmL: 9, uarmR: 10, farmR: 11 };
  const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const clamp = v => Math.max(-1, Math.min(1, v));
  const segDist = (px, py, pz, a, b) => { const abx = b[0] - a[0], aby = b[1] - a[1], abz = b[2] - a[2], t = Math.max(0, Math.min(1, ((px - a[0]) * abx + (py - a[1]) * aby + (pz - a[2]) * abz) / (abx * abx + aby * aby + abz * abz))); return Math.hypot(px - a[0] - t * abx, py - a[1] - t * aby, pz - a[2] - t * abz); };

  // Gewichte je Punkt: Beine nach Höhe, Arme nach Nähe, Rest Becken und Wirbelsäule
  const TORSO_MUSCLES = new Set(["latissimus", "pectoralis", "serratus", "teres-rotatoren", "subscapularis", "rhomboid", "trapezius", "levator-scapulae"]);
  function weights(x, y, z, out, id) {
    const W = out.fill(0), left = x >= 0, ax = Math.abs(x);
    const tw = sm(.90, .72, y) * (1 - sm(.17, .22, ax)), sL = sm(-.02, .02, x), kw = sm(.46, .34, y), fw = sm(.055, -.005, y);
    const legs = [[tw * sL, 2], [tw * (1 - sL), 5]];
    let used = 0;
    legs.forEach(([u, b]) => { W[b] += u * (1 - kw); W[b + 1] += u * kw * (1 - fw); W[b + 2] += u * kw * fw; used += u; });
    const r = 1 - used;
    const sh = left ? R.sho : mir(R.sho, -1), el = left ? R.elb : mir(R.elb, -1), wr = left ? [.265, .78, .07] : [-.265, .78, .07];
    const tip = left ? [.285, .58, .09] : [-.285, .58, .09], dA = Math.min(segDist(x, y, z, sh, el), segDist(x, y, z, el, wr), segDist(x, y, z, wr, tip));
    const g = id === "unterarm" && ax > .12 ? 1 : y > .45 ? (TORSO_MUSCLES.has(id) ? 1 - sm(.012, .045, dA) : 1 - sm(.05, .09, dA)) : 0, ew = sm(1.09, .97, y);
    const ub = left ? 8 : 10;
    W[ub] += r * g * (1 - ew); W[ub + 1] += r * g * ew;
    const r2 = r * (1 - g), sw = sm(.88, 1.02, y);
    W[1] += r2 * sw; W[0] += r2 * (1 - sw);
    return W;
  }

  const S = { ready: null, active: [], raf: 0, last: 0 };
  async function ensure() {
    if (S.ready) return S.ready;
    S.ready = (async () => {
      const data = await T.Anatomy.load();
      const THREE = window.THREE, canvas = document.createElement("canvas"); canvas.width = 640; canvas.height = 512;
      const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); r.setPixelRatio(1); r.setSize(640, 512, false);
      const scene = new THREE.Scene();
      scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8a8a, .85));
      const dl = new THREE.DirectionalLight(0xffffff, .8); dl.position.set(-2, 3, 3); scene.add(dl);
      const dl2 = new THREE.DirectionalLight(0xffffff, .35); dl2.position.set(3, 1, -2); scene.add(dl2);
      const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 20);
      const bones = BD.map(([n, p, w]) => { const b = new THREE.Bone(); b.name = n; b.userData.rest = w; return b; });
      BD.forEach(([n, p, w], i) => { if (p < 0) { bones[i].position.set(w[0], w[1], w[2]); scene.add(bones[i]); } else { const q = BD[p][2]; bones[i].position.set(w[0] - q[0], w[1] - q[1], w[2] - q[2]); bones[p].add(bones[i]); } });
      scene.updateMatrixWorld(true);
      const skel = new THREE.Skeleton(bones), meshes = [], W = new Float32Array(12);
      data.parts.forEach(p => {
        const md = T.muscById(p.id); if (!md) return;
        const g = T.Anatomy.geometry(p), n = p.pos.length / 3, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
        for (let i = 0; i < n; i++) {
          weights(p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2], W, p.id);
          const top = [...W.keys()].sort((a, b) => W[b] - W[a]).slice(0, 4); let s = 0; top.forEach(k => s += W[k]); s = s || 1;
          top.forEach((k, j) => { si[i * 4 + j] = k; sw[i * 4 + j] = W[k] / s; });
        }
        g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4));
        const mat = new THREE.MeshStandardMaterial({ color: 0xc9ccd1, roughness: .7, metalness: 0, side: THREE.DoubleSide }); mat.skinning = true;
        const m = new THREE.SkinnedMesh(g, mat); m.frustumCulled = false; m.bind(skel, new THREE.Matrix4());
        m.userData = { id: p.id, g: md.g, tendon: p.tendon || p.bone }; scene.add(m); meshes.push(m);
      });
      const floor = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, .012, 48), new THREE.MeshBasicMaterial({ color: 0xe3e6ea })); floor.position.y = R.floor - .007; scene.add(floor);
      const props = new THREE.Group(); scene.add(props);
      Object.assign(S, { THREE, canvas, r, scene, cam, bones, skel, meshes, props, floor });
      return S;
    })();
    return S.ready;
  }

  // Posen: alle Winkel in Grad. Arme absolut (0 = hängt, 90 = vorgestreckt, 180 = über Kopf), Hüfte relativ zum Rumpf.
  const DEF = { lean: 0, spine: 0, hipL: 0, hipR: 0, kneeL: 0, kneeR: 0, heelL: 0, heelR: 0, shL: 0, shR: 0, elL: 6, elR: 6, abdL: 0, abdR: 0, roll: 0, x: 0, z: 0, ayL: 0, ayR: 0, azL: 0, azR: 0, laL: 0, laR: 0 };
  const P = o => { const p = Object.assign({}, DEF), both = { hip: ["hipL", "hipR"], knee: ["kneeL", "kneeR"], heel: ["heelL", "heelR"], sh: ["shL", "shR"], el: ["elL", "elR"], abd: ["abdL", "abdR"], ay: ["ayL", "ayR"], az: ["azL", "azR"], la: ["laL", "laR"] }; Object.keys(o).forEach(k => { if (both[k]) both[k].forEach(q => p[q] = o[k]); else p[k] = o[k]; }); Object.keys(o).forEach(k => { if (DEF[k] !== undefined) p[k] = o[k]; }); return p; };
  // Reihenfolge: gemeinsame Kürzel zuerst, dann einzelne Seiten (L, R) überschreiben
  const Q = (o, l, r) => { const p = P(o); Object.assign(p, l || {}, r || {}); return p; };
  const bar = (at, plates) => ({ t: "bar", at, plates: plates == null ? .2 : plates });
  const box = (y, z, h, dpt) => ({ t: "box", y, z, h, dpt });
  const EXD = {
    kniebeuge: { name: "Kniebeuge", dur: 1400, hold: 250, view: "side", props: [bar("shoulders")], keys: [P({ lean: 6, hipY: .79, az: .02, sh: -35, el: 125 }), P({ lean: 38, hipY: .42, az: .17, sh: -35, el: 125 })] },
    kreuzheben: { name: "Kreuzheben", dur: 1500, hold: 250, view: "side", props: [bar("hands", .17)], keys: [P({ lean: 52, hipY: .60, az: .17, sh: 0, el: 4 }), P({ lean: 4, hipY: .79, az: .02, sh: 0, el: 4 })] },
    ausfall: { name: "Ausfallschritt rückwärts", dur: 1400, hold: 250, view: "side", keys: [P({ lean: 4, hipY: .79, az: .02, sh: 0, el: 20 }), Q({ lean: 8, hipY: .50, sh: 0, el: 20 }, { azL: -.42, heelL: 62 }, { azR: .30 })] },
    wade: { name: "Wadenheben Multipresse", dur: 1100, hold: 250, view: "side", props: [bar("shoulders")], keys: [P({ lean: 2, hipY: .79, sh: -35, el: 125 }), P({ lean: 2, hipY: .87, ay: .08, heel: 58, sh: -35, el: 125 })] },
    soleus: { name: "Soleus Wadenheben einbeinig", dur: 1300, hold: 250, view: "side", keys: [Q({ lean: 4, hipY: .74, sh: 40, el: 85 }, { azL: -.2, ayL: .30, heelL: 20 }, { azR: .12 }), Q({ lean: 4, hipY: .81, sh: 40, el: 85 }, { azL: -.2, ayL: .37, heelL: 20 }, { azR: .12, ayR: .07, heelR: 45 })] },
    pogo: { name: "Pogo Hops", dur: 300, hold: 40, view: "side", keys: [P({ lean: 3, hipY: .78, sh: 20, el: 70 }), P({ lean: 3, hipY: .90, ay: .11, heel: 55, sh: 20, el: 70 })] },
    sidehop: { name: "Side Hops", dur: 380, hold: 60, view: "front", props: [box(R.floor + .03, 0, .06, .02)], keys: [P({ hipY: .79, x: -.28, sh: 15, el: 40 }), P({ hipY: .90, ay: .10, heel: 25, x: -.14, sh: 15, el: 40 }), P({ hipY: .79, x: .28, sh: 15, el: 40 }), P({ hipY: .90, ay: .10, heel: 25, x: .14, sh: 15, el: 40 })] },
    cmj: { cy: .9, h: 2.4, cz: .38, name: "Countermovement Jumps", dur: 560, hold: 180, view: "side", props: [box(.20, .80, .50, .5)], keys: [P({ lean: 3, hipY: .79, az: .02, sh: 0 }), P({ lean: 30, hipY: .50, az: .17, sh: -50, el: 15 }), P({ lean: 4, hipY: 1.02, ay: .20, heel: 60, sh: 150, el: 8, z: .12 }), P({ lean: 25, hipY: 1.00, az: .12, ay: .50, z: .78, sh: 60, el: 15 }), P({ lean: 4, hipY: 1.28, az: .02, ay: .50, z: .80, sh: 20, el: 8 })] },
    latzug: { cy: 1.1, h: 2.5, cz: .1, name: "Latzug", dur: 1500, hold: 250, view: "side", props: [box(.20, -.05, .40, .38), { t: "cable", to: "hands", from: [2.35, .30] }, bar("hands", .0)], keys: [P({ lean: -8, hip: 78, knee: 88, sh: 170, el: 6 }), P({ lean: -14, hip: 74, knee: 88, sh: 20, el: 130 })] },
    klimmzug: { cy: 1.1, h: 2.5, name: "Klimmzüge", dur: 1700, hold: 250, view: "side", props: [{ t: "pbar", y: 2.12, z: .12 }], keys: [P({ y: 1.05, z: .0, hip: 0, knee: 70, sh: 180, el: 4 }), P({ y: 1.42, z: .0, hip: 0, knee: 70, sh: 140, el: 135 })] },
    rudern: { cy: .75, h: 1.7, cz: .6, name: "Kabelrudern V-Griff", dur: 1400, hold: 250, view: "side", props: [{ t: "cable", to: "hands", from: [.45, 1.45] }], keys: [P({ lean: -2, hip: 92, knee: 14, sh: 85, el: 8 }), P({ lean: -8, hip: 88, knee: 14, sh: -15, el: 105 })] },
    press: { cy: .95, h: 2.4, name: "Military Press", dur: 1400, hold: 250, view: "side", props: [bar("hands", .15)], keys: [P({ lean: 3, hipY: .79, sh: 25, el: 150 }), P({ lean: 0, hipY: .79, sh: 175, el: 8 })] },
    plank: { cy: .45, h: 1.6, cz: .0, name: "Plank", dur: 1800, hold: 300, view: "side", keys: [P({ lean: 82, hip: 0, knee: 0, heel: 84, sh: 0, el: 95, grounds: "hands" }), P({ lean: 81, hip: 0, knee: 0, heel: 84, sh: 0, el: 95, grounds: "hands" })] },
    sideplank: { cy: .45, h: 1.6, name: "Side Plank", dur: 1500, hold: 250, view: "front", keys: [P({ roll: -62, abdL: 90, heel: 0, sh: 0, grounds: "hands" }), P({ roll: -76, abdL: 90, heel: 0, sh: 0, grounds: "hands" })] },
    legext: { name: "Leg Extension", dur: 1500, hold: 300, view: "side", props: [box(.36, -.02, .12, .5), box(.62, -.28, .6, .08)], keys: [P({ lean: -12, hip: 76, y: .50, knee: 95, sh: 20, el: 70 }), P({ lean: -12, hip: 76, y: .50, knee: 5, sh: 20, el: 70 })] },
    legcurl: { name: "Beinbeuger Leg Curl", dur: 1500, hold: 300, view: "side", props: [box(.50, .22, .08, 1.3)], keys: [P({ lean: 90, hip: 0, y: .60, knee: 6, sh: 95, el: 10 }), P({ lean: 90, hip: 0, y: .60, knee: 125, sh: 95, el: 10 })] },
    legcurl1: { name: "Beinbeuger einbeinig", dur: 1500, hold: 300, view: "side", props: [box(.50, .22, .08, 1.3)], keys: [P({ lean: 90, hip: 0, y: .60, knee: 6, sh: 95, el: 10 }), Q({ lean: 90, hip: 0, y: .60, knee: 6, sh: 95, el: 10 }, { kneeL: 120 }), P({ lean: 90, hip: 0, y: .60, knee: 6, sh: 95, el: 10 }), Q({ lean: 90, hip: 0, y: .60, knee: 6, sh: 95, el: 10 }, {}, { kneeR: 120 })] },
    rdl: { name: "Rumänisches Kreuzheben mit Kurzhanteln", dur: 1700, hold: 250, view: "side", props: [{ t: "db" }], keys: [P({ lean: 3, hipY: .785, az: .02, sh: 6, el: 4 }), P({ lean: 62, hipY: .74, az: .17, sh: 0, el: 4 })] },
    brueckebank: { cy: .45, h: 1.7, cz: .2, name: "Brücke mit Fersen auf der Bank", dur: 1500, hold: 1200, view: "side", props: [box(.14, .96, .42, .34)], keys: [P({ lean: -114, hip: 0, knee: 20, heel: -84, sh: 92, el: 4, grounds: "back" }), P({ lean: -116, hip: -4, knee: 20, heel: -84, sh: 92, el: 4, grounds: "back" })] },
    hipthrust: { cy: .55, h: 1.7, cz: .1, name: "Hip Thrust an der Maschine", dur: 1500, hold: 500, view: "side", props: [{ t: "box", y: .40, z: -.50, h: .12, dpt: .24, rx: -20 }, { t: "box", y: .05, z: -.04, h: .10, dpt: .36 }, { t: "feet" }, { t: "bar", at: "hip", plates: 0, w: .5 }], keys: [P({ lean: -50, hip: 68, knee: 67, heel: -25, y: .245, z: -.175, sh: 60, el: 20 }), P({ lean: -88, hip: 2, knee: 67, heel: -25, y: .53, z: -.06, sh: 75, el: 10 })] },
    standthrust: { cy: .85, h: 2.1, cz: .15, name: "Standing Hip Thrust mit Scheiben", dur: 1500, hold: 500, view: "side", props: [{ t: "box", y: .26, z: -.36, h: .10, dpt: .34, w: .45 }, { t: "frame", z: .62 }, bar("hip")], keys: [P({ lean: 12, hipY: .43, az: .36, z: -.34, sh: 52, el: 10 }), P({ lean: -3, hipY: .785, az: .03, z: -.01, sh: 68, el: 25 })] },
    kickback: { cy: .85, h: 2.1, cz: .1, name: "Kickback am Kabel", dur: 1500, hold: 300, view: "side", props: [{ t: "frame", z: .68 }, { t: "cable", to: "footL", from: [.05, .66] }], keys: [Q({ lean: 22, hipY: .77, sh: 62, el: 20 }, { azL: .10, ayL: .10 }, { azR: .04 }), Q({ lean: 28, hipY: .77, sh: 62, el: 16 }, { azL: -.56, ayL: .26, heelL: 45 }, { azR: .04 })] },
    abductor: { cy: .85, h: 2.1, name: "Standing Abductor", dur: 1500, hold: 300, view: "front", props: [{ t: "frame", z: .62 }, { t: "pads" }], keys: [P({ lean: 28, hipY: .62, az: .12, sh: 60, el: 20 }), P({ lean: 28, hipY: .62, az: .12, sh: 60, el: 20, la: 24 })] },
    sideabd: { cy: .4, h: 1.7, name: "Hüftabduktion im Seitliegen", dur: 1500, hold: 300, view: "front", keys: [Q({ roll: -90, y: .11, sh: 90, el: 30 }, { kneeL: 35, hipL: 25 }), Q({ roll: -90, y: .11, sh: 90, el: 30 }, { kneeL: 35, hipL: 25 }, { laR: 34 })] },
    stepdown: { cy: .9, h: 2.1, name: "Step-down", dur: 1700, hold: 250, view: "side", props: [{ t: "box", y: R.floor + .09, z: .08, h: .18, dpt: .34, w: .3, x: -.12 }], keys: [Q({ lean: 3, hipY: .965, sh: 30, el: 15 }, { azL: .16, ayL: .24 }, { azR: .02, ayR: .18 }), Q({ lean: 14, hipY: .75, sh: 45, el: 15 }, { azL: .30, ayL: .03, heelL: -14 }, { azR: .08, ayR: .18 })] },
    legpress: { cy: .7, h: 1.9, cz: .2, name: "Beinpresse", dur: 1700, hold: 250, view: "side", props: [{ t: "box", y: .24, z: -.02, h: .10, dpt: .42 }, { t: "box", y: .56, z: -.38, h: .80, dpt: .08, rx: -40 }, { t: "feet" }], keys: [P({ lean: -40, hip: 78, knee: 14, y: .42, heel: -52, sh: 0, el: 30 }), P({ lean: -40, hip: 112, knee: 92, y: .42, heel: -52, sh: 0, el: 30 })] },
    "test-bruecke": { cy: .45, h: 1.5, cz: .1, name: "Einbeinige Brücke", dur: 1400, hold: 250, view: "side", keys: [Q({ lean: -92, sh: 90, el: 6, grounds: "back" }, { hipL: 23, kneeL: 0 }, { hipR: 23, kneeR: 115 }), Q({ lean: -122, sh: 90, el: 6, grounds: "back" }, { hipL: -28, kneeL: 0 }, { hipR: -28, kneeR: 92 })] },
    "test-rdl": { name: "Einbeiniges Rumänisches Kreuzheben", dur: 1500, hold: 250, view: "side", keys: [Q({ lean: 3, sh: 0, el: 6 }, { hipL: 3, kneeL: 0 }, { hipR: 3, kneeR: 8 }), Q({ lean: 76, sh: 0, el: 6 }, { hipL: 0, kneeL: 0 }, { hipR: 76, kneeR: 10 })] }
  };
  T.Ex3D = { defs: EXD };

  const ease = u => u < .5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u);
  const lerpPose = (a, b, u) => { const o = {}; for (const k in a) o[k] = typeof a[k] === "number" && typeof b[k] === "number" ? a[k] + (b[k] - a[k]) * u : b[k] !== undefined && u >= .5 ? b[k] : a[k]; return o; };
  function poseAt(ex, t) {
    const K = ex.keys.concat([ex.keys[0]]), n = K.length - 1, seg = ex.dur + ex.hold, tot = seg * n, tt = ((t % tot) + tot) % tot, i = Math.min(n - 1, Math.floor(tt / seg)), w = tt - i * seg;
    return lerpPose(K[i], K[i + 1], ease(Math.min(1, w / ex.dur)));
  }
  function ik(dz, dy, lean) {
    const Lt = .40, Ls = .40; let D = Math.hypot(dz, dy); D = Math.max(.08, Math.min(D, Lt + Ls - .002));
    const knee = Math.PI - Math.acos(clamp((Lt * Lt + Ls * Ls - D * D) / (2 * Lt * Ls))), beta = Math.acos(clamp((Lt * Lt + D * D - Ls * Ls) / (2 * Lt * D))), alpha = Math.atan2(dz, dy);
    return { hip: (alpha + beta) / d + lean, knee: knee / d };
  }
  const P3 = () => new S.THREE.Vector3();
  function apply(p) {
    const B = S.bones, THREE = S.THREE;
    let hipL = p.hipL, hipR = p.hipR, kneeL = p.kneeL, kneeR = p.kneeR, ik3 = p.hipY != null;
    if (ik3) { [["L", p.azL, p.ayL], ["R", p.azR, p.ayR]].forEach(([s, az, ay]) => { const r = ik(az, p.hipY - ay, p.lean); if (s === "L") { hipL = r.hip; kneeL = r.knee; } else { hipR = r.hip; kneeR = r.knee; } }); }
    B[I.pelvis].rotation.set(p.lean * d, 0, p.roll * d);
    B[I.spine].rotation.set(p.spine * d, 0, 0);
    const lean = p.lean + p.spine;
    [["L", hipL, kneeL, p.heelL, p.shL, p.elL, p.abdL, 1], ["R", hipR, kneeR, p.heelR, p.shR, p.elR, p.abdR, -1]].forEach(([s, h, k, heel, sh, el, abd, sg]) => {
      const la = p["la" + s] * sg * d; // Abspreizen, bei gebeugtem Knie bleibt der Fuß stehen
      B[I["thigh" + s]].rotation.set(-h * d, 0, la); B[I["shank" + s]].rotation.set(k * d, 0, k > 20 ? -la : 0);
      B[I["foot" + s]].rotation.set((heel - (p.lean - h + k)) * d, 0, 0);
      B[I["uarm" + s]].rotation.set((-sh - lean) * d, 0, abd * sg * d); B[I["farm" + s]].rotation.set(-el * d, 0, 0);
    });
    const pel = B[I.pelvis];
    pel.position.set(R.pelvis[0] + p.x, ik3 ? p.hipY : p.y != null ? p.y : R.pelvis[1], R.pelvis[2] + p.z);
    S.scene.updateMatrixWorld(true);
    if (!ik3 && p.y == null) { // Boden: tiefster Punkt von Füßen (und Händen)
      let mn = 1e9; const v = P3();
      ["L", "R"].forEach((s, i) => { const sx = i ? -1 : 1, b = B[I["foot" + s]]; [[0, -.073, -.02], [0, -.073, .16]].forEach(q => { mn = Math.min(mn, v.set(q[0], q[1], q[2]).applyMatrix4(b.matrixWorld).y); }); if (p.grounds === "hands") { const f = B[I["farm" + s]]; mn = Math.min(mn, v.set(sx * .055, -.33, .02).applyMatrix4(f.matrixWorld).y + .03); } });
      if (p.grounds === "hands") { let mh = 1e9; ["L", "R"].forEach((s, i) => { const f = B[I["farm" + s]]; mh = Math.min(mh, v.set((i ? -1 : 1) * .055, -.33, .02).applyMatrix4(f.matrixWorld).y - .03); }); mn = Math.min(mn, mh); }
      if (p.grounds === "back") mn = Math.min(mn, v.set(0, .30, -.075).applyMatrix4(B[I.spine].matrixWorld).y);
      pel.position.y += R.floor - mn; S.scene.updateMatrixWorld(true);
    }
  }

  // Requisiten
  function buildProps(ex) {
    const THREE = S.THREE, g = S.props; while (g.children.length) g.remove(g.children[0]);
    const mat = new THREE.MeshStandardMaterial({ color: 0x7c828b, roughness: .6 }), dark = new THREE.MeshStandardMaterial({ color: 0x4d5258, roughness: .6 }), plateM = new THREE.MeshStandardMaterial({ color: 0x4d5258, roughness: .6, transparent: true, opacity: .55 });
    (ex.props || []).forEach(pr => {
      let o = null;
      if (pr.t === "bar") { o = new THREE.Group(); const c = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, pr.w || 1.7, 12), mat); c.rotation.z = Math.PI / 2; o.add(c); if (pr.plates > .01) [-.62, .62].forEach(x => { const p = new THREE.Mesh(new THREE.CylinderGeometry(pr.plates * .7, pr.plates * .7, .045, 28), plateM); p.rotation.z = Math.PI / 2; p.position.x = x; o.add(p); }); }
      else if (pr.t === "box") { o = new THREE.Mesh(new THREE.BoxGeometry(pr.w || .7, pr.h, pr.dpt), mat); o.position.set(pr.x || 0, pr.y, pr.z); o.rotation.x = (pr.rx || 0) * d; o.userData.fixed = true; }
      else if (pr.t === "pbar") { o = new THREE.Group(); const c = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, 1.3, 12), mat); c.rotation.z = Math.PI / 2; o.add(c); const br = new THREE.Mesh(new THREE.BoxGeometry(.05, .05, .9), mat); br.position.z = -.45; o.add(br); o.position.set(0, pr.y, pr.z); o.userData.fixed = true; }
      else if (pr.t === "db") { o = new THREE.Group(); [1, -1].forEach(() => { const h = new THREE.Group(), c = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, .2, 10), mat); c.rotation.z = Math.PI / 2; h.add(c); [-.09, .09].forEach(x => { const p = new THREE.Mesh(new THREE.CylinderGeometry(.055, .055, .06, 20), dark); p.rotation.z = Math.PI / 2; p.position.x = x; h.add(p); }); o.add(h); }); }
      else if (pr.t === "frame") { o = new THREE.Group(); [-.24, .24].forEach(x => { const m = new THREE.Mesh(new THREE.BoxGeometry(.04, 1.58, .04), mat); m.position.set(x, .72, 0); o.add(m); }); [.9, 1.12].forEach(y => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, .48, 10), mat); m.rotation.z = Math.PI / 2; m.position.y = y; o.add(m); }); o.position.z = pr.z; o.userData.fixed = true; }
      else if (pr.t === "pads") { o = new THREE.Group(); [1, -1].forEach(() => o.add(new THREE.Mesh(new THREE.BoxGeometry(.05, .26, .14), dark))); }
      else if (pr.t === "feet") { o = new THREE.Mesh(new THREE.BoxGeometry(.6, .5, .04), mat); }
      else if (pr.t === "cable") { o = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, 1, 6), dark); }
      if (o) { o.userData.pr = pr; g.add(o); }
    });
  }
  const hand = () => { const B = S.bones, v = new S.THREE.Vector3(), a = B[I.farmL], b = B[I.farmR]; return v.set(0, 0, 0).add(new S.THREE.Vector3(.055, -.31, .02).applyMatrix4(a.matrixWorld)).add(new S.THREE.Vector3(-.055, -.31, .02).applyMatrix4(b.matrixWorld)).multiplyScalar(.5); };
  function placeProps() {
    const THREE = S.THREE;
    S.props.children.forEach(o => {
      const pr = o.userData.pr;
      if (pr.t === "bar") { const v = pr.at === "hands" ? hand() : pr.at === "hip" ? new THREE.Vector3(0, -.04, .13).applyMatrix4(S.bones[I.pelvis].matrixWorld) : new THREE.Vector3(0, .43, -.07).applyMatrix4(S.bones[I.spine].matrixWorld); o.position.set(0, v.y, v.z); }
      if (pr.t === "db") [[1, I.farmL], [-1, I.farmR]].forEach(([s, b], i) => o.children[i].position.set(s * .055, -.31, .02).applyMatrix4(S.bones[b].matrixWorld));
      if (pr.t === "pads") [[1, I.shankL], [-1, I.shankR]].forEach(([s, b], i) => o.children[i].position.set(s * .085, .04, 0).applyMatrix4(S.bones[b].matrixWorld));
      if (pr.t === "feet") { const f = S.bones[I.footL]; o.position.set(0, -.095, .05).applyMatrix4(f.matrixWorld); o.position.x = 0; f.getWorldQuaternion(o.quaternion); o.rotateX(Math.PI / 2); }
      if (pr.t === "cable") { const h = pr.to === "footL" ? new THREE.Vector3(0, -.02, 0).applyMatrix4(S.bones[I.footL].matrixWorld) : hand(), a = new THREE.Vector3(0, pr.from[0], pr.from[1]), dir = h.clone().sub(a), L = dir.length(); o.scale.set(1, L, 1); o.position.copy(a).add(h).multiplyScalar(.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()); }
    });
  }

  const ORANGE = 0xea580c, ORANGE_T = 0xffc59a, GRAY = 0xc3c7cd, GRAY_T = 0xe4e6e9;
  function paint(ex) {
    if (S.lastEx === ex) return; S.lastEx = ex;
    const ids = ex.ids;
    S.meshes.forEach(m => { const on = ids.has(m.userData.id), u = m.userData; m.material.color.setHex(on ? (u.tendon ? ORANGE_T : ORANGE) : (u.tendon ? GRAY_T : GRAY)); m.material.emissive.setHex(on ? 0xc2410c : 0); m.material.emissiveIntensity = on ? .25 : 0; });
    buildProps(ex.def);
  }
  const VIEWS = { seite: [-90, 6], vorne: [0, 6], hinten: [180, 6], schraeg: [-50, 14], oben: [-90, 78] };
  function frame(ex) {
    const c = S.cam, cy = ex.def.cy || .78, h = ex.def.h || 1.9, w = h * 1.25, cz = ex.def.cz == null ? .12 : ex.def.cz;
    const az = ex.az * d, el = ex.el * d;
    c.left = -w / 2; c.right = w / 2; c.top = h / 2; c.bottom = -h / 2; c.near = .1; c.far = 20;
    c.position.set(5 * Math.sin(az) * Math.cos(el), cy + 5 * Math.sin(el), cz + 5 * Math.cos(az) * Math.cos(el)); c.up.set(0, 1, 0); c.lookAt(0, cy, cz);
    c.updateProjectionMatrix();
  }
  function draw(ex, t) {
    paint(ex); frame(ex);
    apply(poseAt(ex.def, ex.static ? ex.def.dur * .999 : t)); placeProps();
    S.r.render(S.scene, S.cam);
    ex.ctx.clearRect(0, 0, ex.cv.width, ex.cv.height); ex.ctx.drawImage(S.canvas, 0, 0, ex.cv.width, ex.cv.height);
  }
  function loop(now) {
    S.raf = requestAnimationFrame(loop); if (now - S.last < 33) return; S.last = now;
    S.active = S.active.filter(e => e.host.isConnected);
    S.active.forEach(e => { if (e.visible) draw(e, now - e.t0); });
    if (!S.active.length) { cancelAnimationFrame(S.raf); S.raf = 0; }
  }
  const reduced = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  T.Ex3D.mount = async function (host, fig, exInfo) {
    const def = EXD[fig]; if (!def) return null;
    const cv = document.createElement("canvas"); cv.width = 640; cv.height = 512; cv.className = "ex3d"; cv.setAttribute("role", "img"); cv.setAttribute("aria-label", def.name + ", Zielmuskeln orange");
    host.append(cv);
    const msg = document.createElement("p"); msg.className = "hint"; msg.textContent = "Lade 3D-Figur…"; host.append(msg);
    try { await ensure(); } catch (e) { msg.textContent = "3D-Figur konnte nicht geladen werden."; return null; }
    msg.remove();
    const ids = new Set(); (T.ENTRIES || []).forEach(m => { if ((exInfo.m || []).includes(m.g)) ids.add(m.id); });
    const v0 = VIEWS[def.view === "front" ? "vorne" : "seite"];
    const e = { host, cv, ctx: cv.getContext("2d"), def, ids, visible: false, t0: performance.now(), static: reduced(), az: v0[0], el: v0[1], v0 };
    cv.style.touchAction = "pan-y"; cv.style.cursor = "grab";
    let last = null;
    const redraw = () => { if (e.static) draw(e, 0); };
    cv.addEventListener("pointerdown", ev => { last = [ev.clientX, ev.clientY]; cv.setPointerCapture(ev.pointerId); });
    cv.addEventListener("pointermove", ev => { if (!last) return; const dx = ev.clientX - last[0], dy = ev.clientY - last[1]; last = [ev.clientX, ev.clientY]; e.az -= dx * .45; if (ev.pointerType === "mouse") e.el = Math.max(-10, Math.min(85, e.el + dy * .3)); redraw(); });
    const end = () => { last = null; }; cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
    const bar = document.createElement("div"); bar.className = "vbar"; bar.setAttribute("role", "group"); bar.setAttribute("aria-label", "Ansicht");
    [["Seite", "seite"], ["Vorne", "vorne"], ["Hinten", "hinten"], ["Schräg", "schraeg"], ["Oben", "oben"]].forEach(([t, k]) => { const b = document.createElement("button"); b.type = "button"; b.textContent = t; b.onclick = () => { e.az = VIEWS[k][0]; e.el = VIEWS[k][1]; redraw(); }; bar.append(b); });
    host.append(bar);
    const io = new IntersectionObserver(en => { e.visible = en[0].isIntersecting; if (e.visible) draw(e, e.static ? 0 : performance.now() - e.t0); }, { rootMargin: "80px" }); io.observe(host);
    S.active.push(e); if (!S.raf) S.raf = requestAnimationFrame(loop);
    e.draw = t => draw(e, t);
    return e;
  };
  // Prüf- und Vorschauhilfe
  T.Ex3D.sheet = async function (ids, t) { await ensure(); return S; };
  T.Ex3D._S = S;
})();
