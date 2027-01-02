/* A small in-memory stand in for Google Apps Script, so the real apps-script/Code.gs can be run and tested with Node.
   Only the parts Code.gs uses are here. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

function colIndex(letters) { let n = 0; for (const c of letters) n = n * 26 + (c.charCodeAt(0) - 64); return n; }

class Range {
  constructor(sheet, row, col, nr, nc) { Object.assign(this, { sheet, row, col, nr, nc }); }
  getValues() { return Array.from({ length: this.nr }, (_, i) => Array.from({ length: this.nc }, (_, j) => this.sheet.get(this.row + i, this.col + j))); }
  getValue() { return this.sheet.get(this.row, this.col); }
  setValues(v) { v.forEach((r, i) => r.forEach((x, j) => this.sheet.put(this.row + i, this.col + j, x))); return this; }
  setValue(x) { this.sheet.put(this.row, this.col, x); return this; }
  getRow() { return this.row; }
  getNumRows() { return this.nr; }
  setFontWeight() { return this; } setNumberFormat() { return this; } setWrap() { return this; }
  getBackgrounds() { const bg = this.sheet.bg || {}; return Array.from({ length: this.nr }, (_, i) => Array.from({ length: this.nc }, () => bg[this.row + i] || '#ffffff')); }
  setBackgrounds(m) { m.forEach((r, i) => (this.sheet.bg = this.sheet.bg || {})[this.row + i] = r[0]); return this; }
  setBackground(c) { for (let i = 0; i < this.nr; i++) (this.sheet.bg = this.sheet.bg || {})[this.row + i] = c; return this; }
}

class Sheet {
  constructor(name) { this.name = name; this.data = []; this.active = null; }
  get(r, c) { const row = this.data[r - 1]; return row && row[c - 1] !== undefined ? row[c - 1] : ''; }
  put(r, c, x) { while (this.data.length < r) this.data.push([]); const row = this.data[r - 1]; while (row.length < c) row.push(''); row[c - 1] = x; }
  getName() { return this.name; }
  getLastRow() { return this.data.length; }
  getLastColumn() { return this.data.reduce((m, r) => Math.max(m, r.length), 0); }
  getDataRange() { return new Range(this, 1, 1, Math.max(1, this.getLastRow()), Math.max(1, this.getLastColumn())); }
  getRange(a, b, c, d) {
    if (typeof a === 'string') { const m = a.match(/^([A-Z]+)/); const col = colIndex(m[1]); return new Range(this, 1, col, Math.max(1, this.getLastRow()), 1); }
    return new Range(this, a, b, c || 1, d || 1);
  }
  appendRow(r) { this.data.push(r.slice()); }
  deleteRow(i) { this.data.splice(i - 1, 1); }
  setFrozenRows() {} setColumnWidth() {}
  getActiveRange() { return new Range(this, this.active || 2, 1, 1, 1); }
  getActiveRangeList() { const rows = this.activeRows || [this.active || 2]; return { getRanges: () => rows.map(r => new Range(this, r, 1, 1, 1)) }; }
}

function make(opts = {}) {
  const sheets = {};
  const mail = [];
  const cache = {};
  const files = {};
  let clock = opts.now ? new Date(opts.now).getTime() : Date.now();
  const RealDate = Date;
  class FakeDate extends RealDate {
    constructor(...a) { if (a.length === 0) super(clock); else super(...a); }
    static now() { return clock; }
  }
  const ss = {
    getSheetByName: n => sheets[n] || null,
    insertSheet: n => (sheets[n] = new Sheet(n)),
    getSheets: () => Object.values(sheets),
    deleteSheet: s => { delete sheets[s.name]; },
    toast: () => {}
  };
  let activeSheet = null;
  const ui = {
    alerts: [], answer: 'YES',
    alert(msg) { this.alerts.push(String(msg)); return this.answer; },
    ButtonSet: { YES_NO: 'YES_NO' }, Button: { YES: 'YES', NO: 'NO' }
  };
  const fmt = (d, tz, f) => {
    const dt = new RealDate(d);
    if (f === 'yyyy-MM-dd') return dt.toISOString().slice(0, 10);
    if (f === 'EEEE d MMMM') return dt.toLocaleDateString('en-GB', { timeZone: tz === 'GMT' ? 'UTC' : tz, weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '');
    throw new Error('format not mocked: ' + f);
  };
  const geo = {};
  /* place searches: a test sets t.geocode = q => [{ lat, lon, country, types }] (or throws) */
  const gq = { fn: null }, triggers = [];
  const props = {};
  /* outside web calls: every UrlFetchApp.fetch is recorded; a test sets t.fetchReply = (url, opts) => ({ code, body }) */
  const fetches = [];
  const reply = { fn: null };
  const lock = { busy: false };
  const ctx = {
    UrlFetchApp: { fetch: (url, o) => { fetches.push({ url, opts: o || {} }); const r = (reply.fn && reply.fn(url, o)) || { code: 200, body: '{"status":"success"}' }; return { getResponseCode: () => r.code, getContentText: () => r.body }; } },
    console, JSON, Math, Number, String, Array, Object, Error, RegExp, isFinite, Boolean, parseInt, parseFloat,
    Date: FakeDate,
    SpreadsheetApp: { getActive: () => ss, getUi: () => ui, getActiveSheet: () => activeSheet },
    MailApp: { sendEmail: m => { if (/^invalid@/.test(m.to)) throw new Error('Invalid email: ' + m.to); mail.push(m); }, getRemainingDailyQuota: () => 1500 },
    Utilities: { sleep() {}, formatDate: fmt, getUuid: () => crypto.randomUUID(), DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
      computeDigest: (alg, str) => Array.from(crypto.createHash(alg).update(str, 'utf8').digest()).map(b => b > 127 ? b - 256 : b) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, put: (k, v) => { cache[k] = v; }, remove: k => { delete cache[k]; } }) },
    /* a test sets t.lockBusy = true to act as if others hold the lock for longer than anyone waits (Google then throws) */
    LockService: { getScriptLock: () => ({ waitLock() { if (lock.busy) throw new Error('Lock timeout: another process was holding the lock for too long.'); }, tryLock() { return !lock.busy; }, releaseLock() {} }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: s => ({ text: s, setMimeType() { return this; } }) },
    Logger: { log: () => {} },
    /* country lookups: a test sets t.geo = (lat, lon) => 'Country' */
    Maps: { newGeocoder: () => ({
      reverseGeocode: (la, lo) => { const c = geo.fn && geo.fn(la, lo); return { results: c ? [{ address_components: [{ types: ['country'], long_name: c }] }] : [] }; },
      geocode: q => { const list = (gq.fn && gq.fn(q)) || [];
        return { status: list.length ? 'OK' : 'ZERO_RESULTS', results: list.map(c => ({ geometry: { location: { lat: c.lat, lng: c.lon } }, types: c.types || ['locality', 'political'], address_components: [{ types: ['country', 'political'], long_name: c.country || '' }] })) }; } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (props[k] === undefined ? null : props[k]), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) },
    ScriptApp: { requireScopes() {}, AuthMode: { FULL: 'FULL' }, getProjectTriggers: () => triggers.map(h => ({ getHandlerFunction: () => h })), deleteTrigger(t) { const i = triggers.indexOf(t.getHandlerFunction()); if (i >= 0) triggers.splice(i, 1); }, newTrigger: h => ({ timeBased: () => ({ everyMinutes: () => ({ create() { triggers.push(h); } }), everyHours: () => ({ create() { triggers.push(h); } }), everyDays: () => ({ atHour: () => ({ create() { triggers.push(h); } }) }), onWeekDay: () => ({ atHour: () => ({ create() { triggers.push(h); } }) }) }) }), WeekDay: { MONDAY: 'MONDAY' } },
    DriveApp: {
      getFoldersByName: () => ({ hasNext: () => true, next: () => folder }),
      createFolder: () => folder
    }
  };
  const folder = {
    getFilesByName: n => { const ok = n in files; return { hasNext: () => ok, next: () => ({ getBlob: () => ({ getDataAsString: () => files[n] }) }) }; },
    createFile: (n, t) => { files[n] = t; }
  };
  vm.createContext(ctx);
  const code = fs.readFileSync(path.join(__dirname, '..', 'apps-script', 'Code.gs'), 'utf8');
  vm.runInContext(code + '\n;this.__get = n => eval(n);', ctx);
  ctx.__get('setUp')();
  const g = ctx.__get;
  const api = {
    ctx, g, sheets, mail, ui, files, fetches, set geo(f) { geo.fn = f; }, set geocode(f) { gq.fn = f; }, triggers, set fetchReply(f) { reply.fn = f; }, set lockBusy(b) { lock.busy = !!b; },
    clearMail() { mail.length = 0; },
    setNow(d) { clock = new RealDate(d).getTime(); },
    advanceDays(n) { clock += n * 864e5; },
    setSetting(k, v) {
      const st = sheets.Settings; const i = st.data.findIndex(r => r[0] === k);
      if (i >= 0) st.data[i][1] = v; else st.data.push([k, v, '']);
      vm.runInContext('SETTINGS_CACHE = null', ctx);
    },
    post(body) { const r = g('doPost')({ postData: { contents: JSON.stringify(body) } }); return JSON.parse(r.text); },
    get(params) { const r = g('doGet')({ parameter: params }); return JSON.parse(r.text); },
    rows(name) { return g('rows_')(name); },
    setActive(name, row) { activeSheet = sheets[name]; sheets[name].active = row; sheets[name].activeRows = null; },
    setActiveRows(name, rows) { activeSheet = sheets[name]; sheets[name].activeRows = rows; },
    signup(o) {
      return api.post(Object.assign({ action: 'signup', consent: true, adult: true, collabs: 1 }, o));
    },
    mailTo(email) { return mail.filter(m => m.to === email); }
  };
  return api;
}

module.exports = { make };
