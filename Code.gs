/**
 * Backend de Despensa: Google Apps Script enlazado a tu hoja de cálculo.
 * Pasos: Extensiones > Apps Script > pega este archivo > ejecuta setup() una vez.
 */
const SHEETS = {
  items: ['id', 'barcode', 'name', 'brand', 'cat', 'loc', 'qty', 'added', 'expires', 'img'],
  shop: ['id', 'name', 'checked']
};

const prop = k => PropertiesService.getScriptProperties().getProperty(k);
const out = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);

// Ejecuta esta función UNA vez: crea las hojas y genera tu token (míralo en Ver > Registros).
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(SHEETS).forEach(n => {
    const sh = ss.getSheetByName(n) || ss.insertSheet(n);
    sh.getRange(1, 1, 1, SHEETS[n].length).setValues([SHEETS[n]]).setFontWeight('bold');
    sh.setFrozenRows(1);
  });
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('TOKEN')) p.setProperty('TOKEN', Utilities.getUuid().replace(/-/g, '').slice(0, 14));
  Logger.log('TU TOKEN: ' + p.getProperty('TOKEN'));
}

function read(name) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  const data = sh.getDataRange().getValues();
  const head = data.shift();
  const tz = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
  return data.filter(r => r[0] !== '').map(r => {
    const o = {};
    head.forEach((h, i) => {
      let v = r[i];
      if (v instanceof Date) v = Utilities.formatDate(v, tz, 'yyyy-MM-dd');
      if (h === 'checked') v = v === true || v === 'TRUE';
      if (h === 'qty') v = Number(v) || 1;
      o[h] = v;
    });
    return o;
  });
}

function doGet(e) {
  if (e.parameter.token !== prop('TOKEN')) return out({ error: 'Token inválido' });
  return out({ items: read('items'), shop: read('shop') });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const b = JSON.parse(e.postData.contents);
    if (b.token !== prop('TOKEN')) return out({ error: 'Token inválido' });
    const cols = SHEETS[b.s];
    if (!cols) return out({ error: 'Hoja desconocida' });
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(b.s);
    const ids = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), 1).getValues().map(r => r[0]);
    const id = b.row ? b.row.id : b.id;
    const idx = ids.indexOf(id);
    if (b.a === 'del') {
      if (idx > 0) sh.deleteRow(idx + 1);
    } else if (b.a === 'up') {
      const vals = cols.map(c => (b.row[c] === undefined || b.row[c] === null) ? '' : b.row[c]);
      if (idx > 0) sh.getRange(idx + 1, 1, 1, cols.length).setValues([vals]);
      else sh.appendRow(vals);
    }
    return out({ ok: true });
  } catch (err) {
    return out({ error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// Aviso diario por correo (y Telegram si lo configuras). Ejecuta installTrigger() una vez.
function dailyDigest() {
  const warn = Number(prop('WARN') || 3);
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  const rows = read('items').filter(i => i.expires)
    .map(i => Object.assign({}, i, { d: Math.round((new Date(i.expires + 'T00:00:00') - hoy) / 864e5) }))
    .filter(i => i.d <= warn).sort((a, b) => a.d - b.d);
  if (!rows.length) return;
  const txt = rows.map(i => (i.d < 0 ? 'VENCIDO' : i.d === 0 ? 'Vence hoy' : i.d === 1 ? 'Vence mañana' : 'Vence en ' + i.d + ' días')
    + ': ' + i.name + (i.qty > 1 ? ' x' + i.qty : '')).join('\n');
  MailApp.sendEmail(Session.getEffectiveUser().getEmail(), 'Despensa: ' + rows.length + ' por revisar', txt);
  const tg = prop('TG_TOKEN'), chat = prop('TG_CHAT');
  if (tg && chat) UrlFetchApp.fetch('https://api.telegram.org/bot' + tg + '/sendMessage', {
    method: 'post', contentType: 'application/json', payload: JSON.stringify({ chat_id: chat, text: 'Despensa\n' + txt })
  });
}

function installTrigger() {
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('dailyDigest').timeBased().everyDays(1).atHour(8).create();
}
