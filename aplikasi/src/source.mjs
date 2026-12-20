import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { compare, check, TYPES } from './policy.mjs';
import { inspectDirectory, Names } from './paths.mjs';
import { sha, fileId } from './contract.mjs';

const metadata = new Set(['_headers', '_redirects']);
const nonPublic = new Set(['package.json','package-lock.json','tsconfig.json','composer.json',
  'credentials.json','secrets.json','service-account.json','config.local.json']);

export function classify(name) {
  const basename = path.posix.basename(name).toLowerCase();
  check(!nonPublic.has(basename), 'FILE_TYPE');
  if (metadata.has(basename)) return 'ignored';
  if (basename === 'sitemap.xml') return 'asset';
  const ext = path.posix.extname(basename).slice(1);
  check(Object.hasOwn(TYPES,ext), 'FILE_TYPE');
  return TYPES[ext];
}

function signature(filename, bytes) {
  const ext = path.extname(filename).slice(1).toLowerCase();
  const starts = s => bytes.subarray(0, s.length / 2).toString('hex') === s;
  switch (ext) {
    case 'png': return starts('89504e470d0a1a0a');
    case 'jpg': case 'jpeg': return starts('ffd8ff');
    case 'webp': return starts('52494646') && bytes.subarray(8,12).toString() === 'WEBP';
    case 'woff2': return starts('774f4632');
    case 'ico': return starts('00000100');
    default: return !bytes.includes(0) && !starts('504b0304') && !starts('7f454c46');
  }
}

function stamp(s) {
  return [s.dev, s.ino, s.mode, s.nlink, s.size, s.mtimeNs, s.ctimeNs].join(':');
}
function verifyFile(entry, stat) {
  check(stat.isFile() && !stat.isSymbolicLink() && stat.nlink === 1n &&
    stamp(stat) === entry.stamp, 'SOURCE_CHANGED');
}
function regular(entry) {
  const s = fs.lstatSync(entry.full, {bigint:true});
  verifyFile(entry, s);
  check(path.relative(entry.full, fs.realpathSync.native(entry.full)) === '', 'LINK');
}

// Index every name before reading bytes. Keep only bytes needed by the parsers.
export function inventory(root, limits) {
  const names = new Names();
  const files = [], dirs = [];
  let total = 0, entries = 0, pages = 0;
  const base = inspectDirectory(root);
  function walk(dir, prefix, expected) {
    const info = inspectDirectory(dir);
    check(info.dev === base.dev && stamp(info) === stamp(expected), 'SOURCE_CHANGED');
    dirs.push({ full: dir, stamp: stamp(info) });
    const handle = fs.opendirSync(dir, { bufferSize: 16 });
    try {
      let item;
      while ((item = handle.readSync()) !== null) {
        check(++entries <= limits.entries, 'FILE_COUNT');
        const name = prefix + item.name;
        names.add(name, item.isDirectory());
        const full = path.join(dir, item.name);
        const stat = fs.lstatSync(full, { bigint: true });
        check(!item.isSymbolicLink() && !stat.isSymbolicLink() && stat.dev === base.dev, 'LINK');
        if (stat.isDirectory()) {
          check(item.isDirectory(), 'SOURCE_CHANGED');
          walk(full, name + '/', stat);
        } else {
          check(stat.isFile() && item.isFile(), 'FILE_TYPE');
          check(stat.nlink === 1n, 'LINK');
          const kind = classify(name);
          check(files.length < limits.files, 'FILE_COUNT');
          if (kind === 'html') check(++pages <= limits.pages, 'PAGE_COUNT');
          const bytes = Number(stat.size);
          check(bytes <= limits.fileBytes && (kind !== 'html' || bytes <= limits.htmlBytes), 'FILE_SIZE');
          total += bytes;
          check(total <= limits.totalBytes, 'TOTAL_SIZE');
          files.push({ name, full, bytes, kind, stamp: stamp(stat) });
        }
      }
    } finally { handle.closeSync(); }
  }
  walk(root, '', base);
  check(pages, 'NO_HTML');
  files.sort((a,b) => compare(a.name,b.name));
  return { files, dirs };
}

export function readEntry(entry) {
  regular(entry);
  const flags = fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW ?? 0) | (fs.constants.O_NONBLOCK ?? 0);
  const fd = fs.openSync(entry.full, flags);
  const parsed = ['html','css'].includes(entry.kind);
  const content = parsed ? Buffer.allocUnsafe(entry.bytes) : null;
  const buffer = Buffer.allocUnsafe(65536);
  const digest = createHash('sha256');
  let count = 0;
  try {
    verifyFile(entry, fs.fstatSync(fd, { bigint: true }));
    regular(entry);
    while (true) {
      const size = fs.readSync(fd, buffer, 0, Math.min(buffer.length, entry.bytes - count + 1), null);
      if (!size) break;
      check(count + size <= entry.bytes, 'SOURCE_CHANGED');
      if (count === 0) check(signature(entry.full, buffer.subarray(0, Math.min(16,size))), 'FILE_TYPE');
      digest.update(buffer.subarray(0,size));
      if (parsed) buffer.copy(content, count, 0, size);
      count += size;
    }
    check(count === entry.bytes, 'SOURCE_CHANGED');
    if (!count) check(signature(entry.full, Buffer.alloc(0)), 'FILE_TYPE');
    verifyFile(entry, fs.fstatSync(fd, { bigint: true }));
    regular(entry);
  } finally { fs.closeSync(fd); }
  return { sha256: digest.digest('hex'), content };
}

export function snapshot(config) {
  const { files, dirs } = inventory(config.folder, config.limits);
  const index = new Map();
  const records = [];
  for (const [i, entry] of files.entries()) {
    const { sha256, content } = readEntry(entry);
    const record = { id: fileId(i), kind: entry.kind, path: config.showPaths ? entry.name : null,
      bytes: entry.bytes, sha256 };
    records.push(record);
    index.set(entry.name, { name: entry.name, ...record, content });
  }
  for (const dir of dirs) check(stamp(inspectDirectory(dir.full)) === dir.stamp, 'SOURCE_CHANGED');
  for (const entry of files) verifyFile(entry, fs.lstatSync(entry.full,{ bigint:true }));
  const siteSha256 = sha(JSON.stringify([...index.values()].map(f => [f.name,f.bytes,f.sha256])));
  return { index, siteSha256, records };
}
