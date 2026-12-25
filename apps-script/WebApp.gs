// Web App Schnittstelle für die TSP App (Prototyp). Zugangswort in den Script-Eigenschaften unter APP_TOKEN.
function doPost(e) {
  var out = function (o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); };
  try {
    var b = JSON.parse(e.postData.contents);
    if (b.token !== PropertiesService.getScriptProperties().getProperty('APP_TOKEN')) return out({ ok: false, error: 'Kein Zugriff' });
    var ss = SpreadsheetApp.getActive();
    if (b.action === 'ping') {
      var s = ss.getSheetByName('Einstellungen');
      return out({ ok: true, sheet: ss.getName(), lastSync: s ? String(s.getRange('B13').getValue()) : '' });
    }
    if (b.action === 'sync') { syncAll(); return out({ ok: true, msg: 'syncAll ausgeführt' }); }
    if (b.action === 'kraftTest') { return out({ ok: true }); }
    return out({ ok: false, error: 'Unbekannte Aktion' });
  } catch (err) { return out({ ok: false, error: String(err) }); }
}
