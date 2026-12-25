(function () {
  // Verbindung zur Web App (Apps Script). Adresse und Zugangswort liegen nur in diesem Gerät (localStorage).
  const T = window.TSP, LS = window.localStorage;
  const rd = k => { try { return LS.getItem(k); } catch (e) { return null; } };
  const wr = (k, v) => { try { LS.setItem(k, v); } catch (e) {} };
  // Einrichtungslink: #u=<Adresse>&t=<Wort>. Der Teil nach # geht nie an einen Server.
  (function () {
    const h = location.hash.slice(1);
    if (!/(^|&)u=/.test(h)) return;
    const q = new URLSearchParams(h), u = q.get("u"), t = q.get("t");
    if (u && t && /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(u)) { wr("tsp.u", u); wr("tsp.t", t); }
    history.replaceState(null, "", location.pathname + location.search + "#heute");
  })();
  const api = T.api = {};
  api.configured = () => !!(rd("tsp.u") && rd("tsp.t"));
  api.forget = () => { try { LS.removeItem("tsp.u"); LS.removeItem("tsp.t"); LS.removeItem("tsp.cache"); } catch (e) {} };
  api.call = async function (action, extra) {
    const u = rd("tsp.u"), t = rd("tsp.t");
    if (!u || !t) throw { code: "setup" };
    let r;
    try { r = await fetch(u, { method: "POST", body: JSON.stringify(Object.assign({ token: t, action }, extra || {})), redirect: "follow" }); }
    catch (e) { throw { code: "offline" }; }
    let j;
    try { j = await r.json(); } catch (e) { throw { code: "bad_response" }; }
    if (!j.ok) throw { code: j.locked ? "locked" : j.error === "Kein Zugriff" ? "auth" : "server", msg: j.error };
    return j;
  };

  // Verbindung per Einfügen (Home-Bildschirm App hat auf iOS eigenen Speicher, dort lässt sich kein Link öffnen).
  api.pair = function (text) {
    const m = String(text || "").match(/[#&?]?u=(https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec)&t=([^&\s]+)/);
    if (!m) return false;
    wr("tsp.u", decodeURIComponent(m[1])); wr("tsp.t", decodeURIComponent(m[2]));
    return true;
  };
  api.pairCard = function () {
    if (api.configured() || document.getElementById("pairCard")) return;
    const d = document.createElement("div");
    d.id = "pairCard";
    d.style.cssText = "position:fixed;left:16px;right:16px;top:max(16px,env(safe-area-inset-top));z-index:99;background:#1b1c1f;border:1px solid #3a3b40;border-radius:24px;padding:18px;color:#f3f3f1;font:15px/1.4 Inter,system-ui,sans-serif;box-shadow:0 20px 60px #000c";
    d.innerHTML = '<div style="font:700 22px/1.1 \'Barlow Condensed\',sans-serif;margin-bottom:8px">Verbindung einrichten</div>' +
      '<div style="opacity:.75;margin-bottom:10px">Kopiere den Einrichtungslink (Nachrichten, Notizen) und füge ihn hier ein.</div>' +
      '<textarea id="pairTxt" rows="3" placeholder="Link hier einfügen" style="width:100%;box-sizing:border-box;background:#0f1012;color:#f3f3f1;border:1px solid #3a3b40;border-radius:14px;padding:10px;font:13px monospace"></textarea>' +
      '<div style="display:flex;gap:10px;margin-top:10px"><button id="pairPaste" style="flex:1;padding:12px;border-radius:999px;border:1px solid #3a3b40;background:#2a2b2f;color:#f3f3f1;font:600 15px Inter,sans-serif">Einfügen</button>' +
      '<button id="pairSave" style="flex:1;padding:12px;border-radius:999px;border:0;background:#F25C1F;color:#fff;font:600 15px Inter,sans-serif">Speichern</button></div>' +
      '<div id="pairMsg" style="margin-top:8px;color:#f08a6c;min-height:1em"></div>';
    document.body.appendChild(d);
    const txt = d.querySelector("#pairTxt"), msg = d.querySelector("#pairMsg");
    d.querySelector("#pairPaste").onclick = async () => {
      try { txt.value = await navigator.clipboard.readText(); } catch (e) { msg.textContent = "Einfügen nicht erlaubt. Tippe ins Feld und wähle Einfügen."; }
    };
    d.querySelector("#pairSave").onclick = () => {
      if (api.pair(txt.value)) { d.remove(); T.load && T.load(); }
      else msg.textContent = "Das ist kein gültiger Einrichtungslink.";
    };
  };
  document.addEventListener("DOMContentLoaded", () => api.pairCard());
  if (document.readyState !== "loading") api.pairCard();
  api.msg = e => {
    const c = e && e.code;
    if (c === "setup") return "Die App ist noch nicht mit dem Sheet verbunden. Öffne den Einrichtungslink einmal auf diesem Gerät.";
    if (c === "offline") return "Keine Verbindung. Angezeigt wird der zuletzt geladene Stand.";
    if (c === "locked") return "Zugang für 15 Minuten gesperrt (zu viele falsche Versuche). Danach erneut öffnen.";
    if (c === "auth") return "Das Zugangswort stimmt nicht mehr. Öffne den Einrichtungslink neu.";
    if (c === "bad_response") return "Unerwartete Antwort vom Sheet. Später erneut versuchen.";
    return "Fehler beim Zugriff auf das Sheet" + (e && e.msg ? " (" + e.msg + ")" : "") + ".";
  };
  api.cache = { read() { try { return JSON.parse(rd("tsp.cache")); } catch (e) { return null; } }, write(j) { wr("tsp.cache", JSON.stringify(j)); } };
})();
