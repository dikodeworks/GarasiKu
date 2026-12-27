// Cek logika jatuh tempo & kalender dari skrip di index.html.  Jalankan: npm test
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const code = readFileSync('index.html', 'utf8').match(/<script>([\s\S]*)<\/script>/)[1];
const ctx = vm.createContext({ window: { addEventListener() {} } });
vm.runInContext(code, ctx);
const run = (js) => vm.runInContext(js, ctx);
const dates = (due, lead) => run(`generateGoogleCalendarUrl('x', 'y', '${due}', ${lead})`).match(/dates=(.*)$/)[1];
const compact = (js) => run(js).replace(/-/g, '');

// Pajak: jatuh tempo maju dari tanggal lama, bukan dari tanggal bayar
assert.equal(run(`nextTaxDue('2026-11-20', '2026-11-01')`), '2027-11-20'); // bayar lebih awal
assert.equal(run(`nextTaxDue('2026-11-20', '2026-12-27')`), '2027-11-20'); // telat
assert.equal(run(`nextTaxDue('2024-11-20', '2026-12-27')`), '2027-11-20'); // telat beberapa tahun

// Kalender: sebelum jatuh tempo, dan tidak pernah di masa lalu
assert.equal(dates('2099-03-31', 30), '20990301/20990302');
const today = compact('todayISO()');
assert.ok(dates('2020-01-01', 30).startsWith(today));
assert.ok(dates(run('todayISO()'), 7).startsWith(today));

// Pengingat: batas status, urutan, dan hanya servis terakhir per kendaraan
run(`
  const day = n => { const d = new Date(); d.setDate(d.getDate() + n); return toISODate(d); };
  appData = sanitizeData({
    vehicles: [{ id: 'v', model: 'M', type: 'Roda 2' }],
    serviceLogs: [
      { id: 'old', vehicleId: 'v', date: day(-90), nextDate: day(-30), task: 'a' },
      { id: 'new', vehicleId: 'v', date: day(-10), nextDate: day(31), task: 'b' }],
    taxRecords: [{ id: 't', vehicleId: 'v', lastDate: day(-366), dueDate: day(-1) }],
    simRecords: [{ id: 's', type: 'SIM C', issueDate: day(-1), expiryDate: day(30) }, { id: 'tanpa_tanggal' }]
  });`);
assert.equal(run(`getReminders().map(r => r.kind + ':' + r.status).join()`), 'tax:TERLEWAT,sim:SEGERA,service:AMAN');
assert.equal(run(`getReminders()[2].logId`), 'new');

// Foto kwitansi: id tetap terbawa (muat ulang & impor), dibersihkan, dan kosong untuk data lama
const photos = JSON.parse(run(`JSON.stringify(sanitizeData({ serviceLogs: [{ photo: 'p_1' }, { photo: "x')" }, {}] }).serviceLogs.map(s => s.photo))`));
assert.deepEqual(photos, ['p_1', 'x__', '']);
console.log('OK');
