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
