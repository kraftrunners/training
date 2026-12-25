(function () {
  const T = window.TSP;
  const help = T.$("help");
  T.help.forEach(t => T.$("helpList").append(T.el("li", null, t)));
  T.$("helpBtn").onclick = () => { help.hidden = false; T.$("helpClose").focus(); };
  T.$("helpClose").onclick = () => { help.hidden = true; T.$("helpBtn").focus(); };
  help.addEventListener("click", e => { if (e.target === help) help.hidden = true; });
  document.addEventListener("keydown", e => { if (e.key === "Escape") help.hidden = true; });
  window.addEventListener("hashchange", T.route);
  T.route();
  T.load();
  T.watchDb();
})();
(function () {
  const T = window.TSP; let t0 = Date.now();
  document.addEventListener("visibilitychange", () => { if (!document.hidden && Date.now() - t0 > 60000) { t0 = Date.now(); T.load(); } });
})();
