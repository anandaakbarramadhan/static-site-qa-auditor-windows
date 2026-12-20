// All descriptions are fixed strings. No source URL or snippet enters diagnostics.
export const RULES = Object.freeze({
  HTML_MALFORMED: ['serious', 'Markup tidak lengkap atau tag tidak berpasangan. Periksa struktur HTML.'],
  DOCTYPE_MISSING: ['warning', 'Deklarasi HTML5 tidak ditemukan. Gunakan doctype HTML.'],
  LANG_MISSING: ['warning', 'Tetapkan bahasa utama pada elemen html.'],
  TITLE_MISSING: ['serious', 'Tambahkan judul halaman yang tidak kosong.'],
  TITLE_MULTIPLE: ['warning', 'Gunakan satu judul dokumen.'],
  DESCRIPTION_MISSING: ['warning', 'Lengkapi deskripsi halaman.'],
  VIEWPORT_MISSING: ['warning', 'Periksa metadata viewport untuk tampilan seluler.'],
  CHARSET_MISSING: ['warning', 'Nyatakan charset UTF-8 pada dokumen.'],
  H1_MISSING: ['warning', 'Periksa kebutuhan judul utama H1.'],
  H1_MULTIPLE: ['warning', 'Tinjau hierarki beberapa H1.'],
  ALT_MISSING: ['serious', 'Tambahkan atribut alt. Gambar dekoratif boleh memakai alt kosong.'],
  DUPLICATE_ID: ['serious', 'Gunakan id yang unik dalam satu dokumen.'],
  DUPLICATE_CONTENT: ['info', 'Isi identik dengan berkas lain. Tinjau kebutuhan kedua salinan.'],
  IGNORED_METADATA: ['info', 'Metadata hosting dihitung tetapi tidak dijalankan.'],
  MISSING_ASSET: ['serious', 'Aset lokal tidak ada di indeks. Periksa rujukan pada baris ini.'],
  BROKEN_LINK: ['serious', 'Tujuan tautan lokal tidak ditemukan. Periksa rute dan kapitalisasi.'],
  MISSING_FRAGMENT: ['serious', 'Fragmen lokal tidak cocok dengan id atau anchor tujuan.'],
  INVALID_REFERENCE: ['serious', 'Referensi ambigu atau keluar dari akar. Gunakan jalur lokal yang sah.'],
  SKIPPED_REFERENCE: ['warning', 'Referensi dinamis atau tidak didukung. Periksa secara manual.'],
  INVALID_ENCODING: ['serious', 'Dokumen belum dapat dianalisis. Gunakan UTF-8 yang valid.'],
  OVERFLOW_RISK: ['review', 'Lebar tetap atau minimum eksplisit melebihi acuan 390 px. Periksa secara manual.']
});
export const severities = ['info', 'warning', 'serious', 'review'];
export const isBlocking = f => f.severity === 'serious' || f.severity === 'review';

export function finding(file, code, line = 0, related = null) {
  const [severity, message] = RULES[code];
  return { code, severity, file, line, related, message };
}
