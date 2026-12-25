(function () {
  // Gemeinsamer Lader für das vereinfachte Muskelmodell (ein Mesh pro Muskel, Seite und Sehne).
  const T = window.TSP;
  const GL = "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js";
  const THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js";
  const loadScript = src => new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = () => rej(new Error(src)); document.head.append(s); });
  const caches = {};
  T.ASSET = { model: "models/muscles.glb", joints: "models/joints.glb" };
  T.EXTRA = T.EXTRA || {};
  const base = T.muscById; T.muscById = id => base(id) || T.EXTRA[id];
  T.EXTRA.sonst = { id: "sonst", n: "Kopf, Hals, Rippen und Beckenboden (weitere Muskeln)", g: "sonst", c: null, i: "Viele kleine und tiefe Muskeln, zum Beispiel Kopf, Hals, Zwischenrippen, Zwerchfell und Beckenboden. Für das Laufen von untergeordneter Bedeutung." };
  // Liefert { parts: [{id, side, tendon, geo}] }. geo: Float32 Position und Normal, Weltkoordinaten in Metern, links = +x, vorne = +z.
  T.Anatomy = {
    async load(onProgress, which) {
      const k = which || "model";
      if (caches[k]) return caches[k];
      caches[k] = (async () => {
        if (!window.THREE) await loadScript(THREE_URL);
        if (!window.THREE.GLTFLoader) await loadScript(GL);
        const THREE = window.THREE;
        const gltf = await new Promise((res, rej) => new THREE.GLTFLoader().load(T.ASSET[k], res, p => { if (onProgress && p.total) onProgress(p.loaded / p.total); }, rej));
        gltf.scene.updateMatrixWorld(true);
        const parts = [];
        gltf.scene.traverse(o => {
          if (!o.isMesh) return;
          const [id, side, kind] = String(o.name).split("|");
          const g = o.geometry, n = g.attributes.position.count, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
          const pa = g.attributes.position, na = g.attributes.normal, e = o.matrixWorld.elements;
          const dn = a => { const A = a.array; if (!a.normalized) return 1; return A instanceof Int8Array ? 1 / 127 : A instanceof Int16Array ? 1 / 32767 : A instanceof Uint8Array ? 1 / 255 : A instanceof Uint16Array ? 1 / 65535 : 1; };
          const sp = dn(pa), sn = dn(na);
          for (let i = 0; i < n; i++) {
            const x = pa.getX(i) * sp, y = pa.getY(i) * sp, z = pa.getZ(i) * sp;
            pos[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; pos[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; pos[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
            nor[i * 3] = na.getX(i) * sn; nor[i * 3 + 1] = na.getY(i) * sn; nor[i * 3 + 2] = na.getZ(i) * sn;
          }
          const idx = g.index ? Uint32Array.from(g.index.array) : null;
          parts.push({ id, side: side === "m" ? null : side, tendon: kind === "t", bone: kind === "b", kind, pos, nor, idx });
        });
        return { parts };
      })();
      caches[k].catch(() => { caches[k] = null; });
      return caches[k];
    },
    // Neue Geometrie je Aufruf (Puffer werden geteilt).
    geometry(p) {
      const THREE = window.THREE, g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(p.pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(p.nor, 3));
      if (p.idx) g.setIndex(new THREE.BufferAttribute(p.idx, 1));
      return g;
    }
  };
})();
