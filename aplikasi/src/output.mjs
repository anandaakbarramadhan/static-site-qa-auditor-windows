import fs from 'node:fs';
import path from 'node:path';
import { assertNewReport, inspectDirectory, REPORTS } from './paths.mjs';
import { MESSAGES, check } from './policy.mjs';

export function save(name, runId, json) {
  const file = assertNewReport(name);
  const tmp = path.join(REPORTS, '.' + runId + '.tmp');
  if (!fs.existsSync(REPORTS)) fs.mkdirSync(REPORTS, { mode: 0o700 });
  const dir = inspectDirectory(REPORTS, 'OUTPUT_PATH');
  const handle = fs.openSync(tmp, 'wx', 0o600);
  try {
    try {
      fs.writeFileSync(handle, json, 'utf8');
      fs.fsyncSync(handle);
    } finally {
      fs.closeSync(handle);
    }
    const current = inspectDirectory(REPORTS, 'OUTPUT_PATH');
    check(dir.ino === current.ino && dir.dev === current.dev, 'OUTPUT_FAILED');
    // Exclusive publish on the same volume. Never rename over an existing report.
    fs.linkSync(tmp, file);
  } finally {
    fs.unlinkSync(tmp);
  }
}

export function summary(r, name) {
  const { completed, planned, failed, skipped } = r.coverage;
  const stats = { serious: 0, review: 0, warning: 0, info: 0 };
  for (const item of r.result.findings) stats[item.severity]++;
  const lines = [
    'QA statis | ' + r.status + ' | kode ' + r.exitCode,
    r.result.files.length + ' berkas | ' + completed + '/' + planned + ' sasaran selesai | gagal ' +
      failed + ' | dilewati ' + skipped,
    'Serius ' + stats.serious + ' | tinjau ' + stats.review + ' | peringatan ' + stats.warning + ' | info ' + stats.info,
    'Tidak ada rendering. Overflow hanya dinilai dari indikasi statis.'
  ];
  if (r.error) lines.push(r.error + ' | ' + MESSAGES[r.error]);
  for (const f of r.result.findings.slice(0, 8)) {
    lines.push(f.file + (f.line ? ' baris ' + f.line : '') + ' | ' + f.code + ' | ' + f.message);
  }
  if (name) lines.push('Laporan lokal | reports/' + name);
  return lines.join('\n') + '\n';
}
