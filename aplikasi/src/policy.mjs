export const TOOL = 'static-site-qa-auditor';
export const VERSION = '0.1.0';
export const PROFILE = 'folder-static-v1';
export const MAX_REPORT = 5 * 1024 * 1024;
export const LIMITS = Object.freeze({
  files: 1800, entries: 2000, depth: 16, pathBytes: 240,
  fileBytes: 16 * 1024 * 1024, totalBytes: 128 * 1024 * 1024,
  htmlBytes: 2 * 1024 * 1024, pages: 200, references: 50000,
  findings: 4000, timeoutMs: 30000
});
export const TYPES = Object.freeze({
  html: 'html', htm: 'html', css: 'css', js: 'js', mjs: 'js',
  png: 'image', jpg: 'image', jpeg: 'image', webp: 'image', ico: 'image',
  txt: 'asset', json: 'asset', woff2: 'asset'
});
export const REJECTIONS = Object.freeze({
  ARGUMENT: 'Periksa opsi dan jumlah argumen.',
  SOURCE_POLICY: 'Gunakan --stable-input hanya untuk salinan lokal yang stabil dan hanya baca.',
  LIMIT: 'Nilai batas harus berupa bilangan bulat positif dalam profil.',
  INPUT_PATH: 'Pilih folder lokal biasa yang tersedia.',
  OUTPUT_PATH: 'Gunakan nama laporan .json baru di area laporan.',
  OVERLAP: 'Lokasi input dan laporan harus terpisah.',
  LINK: 'Tautan, junction, alias dan berkas dengan banyak hardlink ditolak.',
  NAME: 'Ada nama atau jalur yang tidak sesuai profil.',
  COLLISION: 'Nama berkas atau direktori bertabrakan.',
  FILE_TYPE: 'Tipe berkas tidak diizinkan untuk situs statis.',
  NO_HTML: 'Folder tidak berisi halaman HTML.',
  FILE_SIZE: 'Ukuran berkas melampaui batas.',
  TOTAL_SIZE: 'Ukuran total situs melampaui batas.',
  FILE_COUNT: 'Jumlah berkas atau entri melampaui batas.',
  PAGE_COUNT: 'Jumlah halaman HTML melampaui batas.',
  ANALYSIS_LIMIT: 'Batas analisis atau temuan terlampaui.'
});
export const FAILURES = Object.freeze({
  SOURCE_CHANGED: 'Identitas atau isi sumber berubah saat dibaca.',
  READ_FAILED: 'Pembacaan sumber tidak dapat diselesaikan dengan aman.',
  WORKER: 'Proses pemeriksaan berhenti tanpa hasil sah.',
  PROTOCOL: 'Hasil pemeriksaan tidak memenuhi kontrak.',
  TIMEOUT: 'Batas waktu pemeriksaan tercapai.',
  CANCELLED: 'Pemeriksaan dibatalkan.',
  NO_RESULT: 'Tidak ada sasaran yang berhasil diperiksa.',
  OUTPUT_FAILED: 'Laporan tidak dapat disimpan dengan aman.',
  REPORT_LIMIT: 'Laporan melampaui batas ukuran.',
  RUNTIME: 'Gunakan Node.js 26 atau 24 dengan izin pekerja terbatas.'
});
export const MESSAGES = Object.freeze({ ...REJECTIONS, ...FAILURES });
export class AuditError extends Error {
  constructor(code) {
    super(MESSAGES[code] ?? 'Pemeriksaan gagal.');
    this.code = code;
  }
}
export function stop(code) { throw new AuditError(code); }
export function check(condition, code = 'PROTOCOL') { if (!condition) stop(code); }
export function knownError(error, fallback) {
  return error instanceof AuditError && Object.hasOwn(MESSAGES, error.code)
    ? error.code : fallback;
}
export const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;
