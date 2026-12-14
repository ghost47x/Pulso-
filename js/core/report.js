// CSV reports. Values with commas, quotes or line breaks are quoted (RFC 4180).
const csvCell = (v) => { const s = v == null ? '' : String(v); return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const toCSV = (rows) => '﻿' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n'); // BOM so Excel reads Chinese correctly

const Reports = {
  status(sim, machines, lineName) {
    return [['machine', 'type', 'line', 'status', 'temp_c', 'vibration_mm_s', 'load_pct', 'health', 'utilization_pct', 'oee_pct', 'remaining_days'],
      ...machines.map((m) => { const s = sim.state[m.id], d = sim.rulDays(m.id);
        return [m.id, m.type, lineName(m.line), s.status, s.temp.toFixed(1), s.vib.toFixed(2), Math.round(s.load), Math.round(s.health), Math.round(sim.util(m.id) * 100), Math.round(sim.oee(m.id) * 100), Number.isFinite(d) ? d.toFixed(1) : '']; })];
  },
  downtime(sim) {
    return [['machine', 'reason', 'start', 'end', 'minutes', 'planned'],
      ...sim.downtime.map((d) => [d.mid, d.reason, sim.clock(d.start), d.end == null ? '' : sim.clock(d.end), (d.end ?? sim.minute) - d.start, d.reason === 'maint' ? 'yes' : 'no'])];
  },
  oee(history, lines, lineName, sim) {
    const n = history.oee[lines[0]] ? history.oee[lines[0]].length : 0;
    const rows = [['days_ago', ...lines.map((l) => 'oee_pct_' + lineName(l))]];
    for (let i = 0; i < n; i++) rows.push([n - i, ...lines.map((l) => Math.round(history.oee[l][i] * 100))]);
    rows.push([0, ...lines.map((l) => Math.round(sim.lineOee(l) * 100))]);
    return rows;
  },
  bookings(list, providerName) {
    return [['reference', 'machine', 'company', 'date', 'time', 'status', 'contact', 'phone', 'note'],
      ...list.map((b) => [b.id, b.machine, providerName(b.provider), b.date, b.time, b.status, b.contact, b.phone, b.note])];
  },
};

if (typeof module === 'object') module.exports = { toCSV, csvCell, Reports };
