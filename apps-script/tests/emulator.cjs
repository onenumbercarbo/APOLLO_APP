// Simula o mínimo do Google Apps Script para executar o Code.gs real no Node.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');

/** Interpreta o valor como a planilha faz: apóstrofo = texto, "=" = fórmula, "12" = número. */
function store(v) {
  if (typeof v !== 'string') return v ?? '';
  if (v.startsWith("'")) return v.slice(1);
  if (/^[=+]/.test(v)) return { formula: v };
  if (v.trim() !== '' && !Number.isNaN(Number(v))) return Number(v);
  return v;
}

class Sheet {
  constructor(name) {
    this.name = name;
    this.d = [];
    this.maxRows = 1000;
    this.maxCols = 26;
  }
  getLastRow() {
    let i = this.d.length;
    while (i && !(this.d[i - 1] || []).some((x) => x !== '' && x != null)) i--;
    return i;
  }
  getLastColumn() {
    let max = 0;
    for (const r of this.d) (r || []).forEach((x, i) => { if (x !== '' && x != null) max = Math.max(max, i + 1); });
    return max;
  }
  getMaxRows() { return this.maxRows; }
  getMaxColumns() { return this.maxCols; }
  insertRowsAfter(_, n) { this.maxRows += n; }
  insertColumnsAfter(_, n) { this.maxCols += n; }
  setFrozenRows() {}
  appendRow(r) {
    const row = this.getLastRow();
    this.maxRows = Math.max(this.maxRows, row + 1);
    this.d[row] = r.map(store);
  }
  deleteRow(i) { this.deleteRows(i, 1); }
  deleteRows(i, n) { this.d.splice(i - 1, n); }
  getRange(r, c, nr = 1, nc = 1) {
    if (r < 1 || c < 1 || nr < 1 || nc < 1 || r + nr - 1 > this.maxRows || c + nc - 1 > this.maxCols) {
      throw new Error(`Intervalo fora da planilha: ${this.name} ${[r, c, nr, nc]}`);
    }
    const s = this;
    const set = (i, j, v) => { (s.d[r - 1 + i] ??= [])[c - 1 + j] = v; };
    return {
      getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => {
        const v = (s.d[r - 1 + i] || [])[c - 1 + j] ?? '';
        return v.formula ? '#AVALIADA' : v;
      })),
      setValues(v) {
        if (v.length !== nr || v.some((x) => x.length !== nc)) throw new Error('Dimensões não conferem');
        v.forEach((row, i) => row.forEach((x, j) => {
          if (typeof x === 'string' && x.length > 50000) throw new Error('Célula grande demais');
          set(i, j, store(x));
        }));
      },
      setValue: (v) => set(0, 0, store(v)),
      clearContent() { for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) set(i, j, ''); },
    };
  }
}

function createServer({ props = {}, file = path.join(__dirname, '../Code.gs'), fetch } = {}) {
  const sheets = {};
  const cache = {};
  const logs = [];
  const errors = [];
  const clock = { offset: 0 };
  let locked = false;
  class FakeDate extends Date {
    constructor(...a) { a.length ? super(...a) : super(Date.now() + clock.offset); }
    static now() { return Date.now() + clock.offset; }
  }
  const ss = {
    getSheetByName: (n) => sheets[n] || null,
    insertSheet: (n) => (sheets[n] = new Sheet(n)),
  };
  const ctx = {
    console: { error: (m) => errors.push(m) },
    Date: FakeDate,
    Logger: { log: (m) => logs.push(m) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] ?? null, setProperty: (k, v) => { props[k] = v; } }) },
    SpreadsheetApp: { getActiveSpreadsheet: () => ss, flush() {} },
    LockService: { getScriptLock: () => ({
      tryLock() { if (locked) throw new Error('Trava aninhada'); locked = true; return true; },
      releaseLock() { locked = false; },
    }) },
    CacheService: { getScriptCache: () => ({ get: (k) => cache[k] ?? null, put: (k, v) => { cache[k] = v; } }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (text) => ({ text, setMimeType() { return this; } }) },
    Utilities: {
      getUuid: () => crypto.randomUUID(),
      DigestAlgorithm: { SHA_256: 1 },
      Charset: { UTF_8: 1 },
      computeDigest: (_, t) => [...crypto.createHash('sha256').update(t, 'utf8').digest()].map((b) => (b > 127 ? b - 256 : b)),
    },
    UrlFetchApp: { fetch: (url, opts) => {
      if (locked) throw new Error('Chamada de rede dentro da trava');
      return fetch(url, opts);
    } },
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(file, 'utf8'), ctx);
  return {
    ctx, sheets, props, logs, errors, clock,
    post: (body) => JSON.parse(ctx.doPost({ postData: { contents: typeof body === 'string' ? body : JSON.stringify(body) } }).text),
  };
}

module.exports = { createServer, Sheet };
