import { check, LIMITS } from './policy.mjs';
import { localPath, reportName } from './paths.mjs';

const values = new Map([
  ['--max-files', 'files'], ['--max-file-bytes', 'fileBytes'],
  ['--max-total-bytes', 'totalBytes'], ['--timeout-ms', 'timeoutMs']
]);
export const HELP = [
  'Static Site QA Auditor · Audit statis folder lokal',
  'node bin/qa.mjs <folder> --stable-input [--json | --output nama.json]',
  '  --stable-input     Konfirmasi salinan stabil, hanya baca, tanpa penulis lain.',
  '  --json             JSON ke stdout saja. Ringkasan selalu di stderr.',
  '  --output nama.json Nama baru di reports/ (bawaan ID pekerjaan).',
  '  --show-paths       Sertakan nama relatif berkas dalam JSON.',
  ...Array.from(values, ([flag, key]) => '  ' + flag + ' N   1 sampai ' + LIMITS[key]),
  '  --help             Tampilkan panduan ini.',
  '  --version          Tampilkan versi.'
].join('\n');

export function parseArgs(args) {
  const seen = new Set();
  const limits = { ...LIMITS };
  let folder;
  let output = null;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (!arg.startsWith('-')) {
      check(folder === undefined, 'ARGUMENT');
      folder = arg;
      continue;
    }
    check(!seen.has(arg), 'ARGUMENT');
    seen.add(arg);
    if (values.has(arg)) {
      const key = values.get(arg);
      const value = args[++i];
      check(/^[1-9][0-9]{0,8}$/.test(value) && Number(value) <= LIMITS[key], 'LIMIT');
      limits[key] = Number(value);
    } else if (arg === '--output') output = reportName(args[++i]);
    else check(['--json', '--show-paths', '--stable-input'].includes(arg), 'ARGUMENT');
  }
  check(folder !== undefined && !(seen.has('--json') && output), 'ARGUMENT');
  check(seen.has('--stable-input'), 'SOURCE_POLICY');
  return Object.freeze({
    folder: localPath(folder), stableInput: true, output, json: seen.has('--json'),
    showPaths: seen.has('--show-paths'), limits: Object.freeze(limits)
  });
}
