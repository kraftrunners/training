(function () {
  // Sync per Knopf: ruft die Web App auf, die syncAll ausführt (Zepp, Intervals.icu, Sheet). Danach lädt die App neu.
  const T = window.TSP;
  const views = [];
  let busy = false;
  const say = (t, err) => views.forEach(v => { v.msg.textContent = t; v.msg.className = v.cls + (err ? " err" : ""); });
  const lock = on => views.forEach(v => { v.btn.disabled = on; v.btn.classList.toggle("busy", on); });
  const last = () => (T.S.lastSync ? "Letzter Sync laut Sheet: " + T.S.lastSync + "." : "");
  async function request() {
    if (busy) return;
    busy = true; lock(true); say("Synchronisiere mit Zepp und Intervals.icu. Das dauert bis zu einer Minute.");
    const t0 = Date.now();
    try {
      await T.api.call("sync");
      say("Sync fertig nach " + Math.round((Date.now() - t0) / 1000) + " Sekunden. Lade neue Daten…");
      await T.load();
      say(last());
    } catch (e) {
      say(T.api.msg(e) + (e && e.code === "server" ? " Details im Apps Script unter Ausführungen." : ""), true);
    }
    busy = false; lock(false);
  }
  T.syncCta = function (host, msgHost) {
    if (!host || host.querySelector(".sync")) return;
    const b = T.el("button", "primary sync"); b.type = "button";
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.4-5.7M20 4v5h-5"/></svg><span>Sync jetzt</span>';
    b.onclick = request;
    const m = T.el("div", "syncmsg"); host.append(b); msgHost.append(m);
    views.push({ btn: b, msg: m, cls: "syncmsg" });
    m.textContent = last();
    T.on("data", () => { if (!busy) m.textContent = last(); });
  };
})();
