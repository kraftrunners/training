// Web App Schnittstelle für die TSP App (seit v1.23). Zugangswort in den Script-Eigenschaften unter APP_TOKEN.
// Sperre: nach 5 falschen Versuchen werden 15 Minuten lang alle Aufrufe abgewiesen (auch mit richtigem Wort).
// Daten der App (Kraft, Hamstring Test, Fuß Check) liegen im Tab AppDaten: Sammlung, ID, JSON, Stand.

var APP_MAX_FAILS = 5;
var APP_LOCK_SEC = 900;
var APP_COLLECTIONS = ['kraft', 'hamtest', 'fusscheck'];

function appOut_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function appRows_(ss, name, first, last, cols) {
  var s = ss.getSheetByName(name);
  if (!s) return [];
  var n = Math.min(s.getLastRow(), last);
  if (n < first) return [];
  return s.getRange(first, 1, n - first + 1, cols).getDisplayValues();
}

function appData_(ss) {
  var s = ss.getSheetByName('AppDaten');
  if (!s || s.getLastRow() < 2) return [];
  var rows = s.getRange(2, 1, s.getLastRow() - 1, 3).getValues(), out = [];
  rows.forEach(function (r) {
    try { out.push({ c: r[0], id: String(r[1]), d: JSON.parse(r[2]) }); } catch (e) {}
  });
  return out;
}

function appPut_(ss, coll, id, data) {
  if (APP_COLLECTIONS.indexOf(coll) < 0) throw new Error('Unbekannte Sammlung');
  id = String(id);
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(id)) throw new Error('Ungültige ID');
  var json = JSON.stringify(data);
  if (json.length > 40000) throw new Error('Zu groß');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var s = ss.getSheetByName('AppDaten');
    if (!s) {
      s = ss.insertSheet('AppDaten');
      s.getRange(1, 1, 1, 4).setValues([['Sammlung', 'ID', 'JSON', 'Stand']]).setFontWeight('bold');
      s.setFrozenRows(1);
    }
    var n = s.getLastRow(), row = 0;
    if (n >= 2) {
      var keys = s.getRange(2, 1, n - 1, 2).getValues();
      for (var i = 0; i < keys.length; i++) { if (keys[i][0] === coll && String(keys[i][1]) === id) { row = i + 2; break; } }
    }
    if (!row) row = Math.max(n, 1) + 1;
    s.getRange(row, 1, 1, 4).setValues([[coll, id, json, new Date()]]);
  } finally { lock.releaseLock(); }
}

function appFeedback_(ss, text, week) {
  var s = ss.getSheetByName('Feedback');
  if (!s) throw new Error('Tab Feedback fehlt');
  var now = new Date(), t = String(text || '').slice(0, 2000);
  if (/^[=+\-@]/.test(t)) t = ' ' + t;
  var d = Utilities.formatDate(now, 'Europe/Berlin', 'dd.MM.yyyy');
  s.appendRow(['f-' + now.getTime(), d, String(week || ''), t, 'App']);
}

function doPost(e) {
  var cache = CacheService.getScriptCache();
  try {
    var fails = Number(cache.get('fails') || 0);
    if (fails >= APP_MAX_FAILS) return appOut_({ ok: false, error: 'Gesperrt', locked: true });
    var b = JSON.parse(e.postData.contents);
    var token = PropertiesService.getScriptProperties().getProperty('APP_TOKEN');
    if (!token || b.token !== token) {
      cache.put('fails', String(fails + 1), APP_LOCK_SEC);
      return appOut_({ ok: false, error: 'Kein Zugriff' });
    }
    if (fails) cache.remove('fails');
    var ss = SpreadsheetApp.getActive();
    var a = b.action;
    if (a === 'ping') {
      var st = ss.getSheetByName('Einstellungen');
      return appOut_({ ok: true, sheet: ss.getName(), lastSync: st ? String(st.getRange('B13').getValue()) : '' });
    }
    if (a === 'sync') { syncAll(); return appOut_({ ok: true, msg: 'syncAll ausgeführt' }); }
    if (a === 'get') {
      var st2 = ss.getSheetByName('Einstellungen');
      return appOut_({
        ok: true,
        plan: appRows_(ss, 'Plan', 2, 200, 8),
        checks: appRows_(ss, 'Check-ins', 3, 200, 25),
        weeks: appRows_(ss, 'Wochen', 2, 20, 8),
        kraft: appRows_(ss, 'Kraft', 1, 40, 6),
        feedback: appRows_(ss, 'Feedback', 2, 1000, 5),
        appdata: appData_(ss),
        lastSync: st2 ? String(st2.getRange('B13').getValue()) : '',
        stamp: Date.now()
      });
    }
    if (a === 'put') { appPut_(ss, b.collection, b.id, b.data); return appOut_({ ok: true }); }
    if (a === 'feedback') { appFeedback_(ss, b.text, b.week); return appOut_({ ok: true }); }
    return appOut_({ ok: false, error: 'Unbekannte Aktion' });
  } catch (err) {
    return appOut_({ ok: false, error: String(err) });
  }
}
