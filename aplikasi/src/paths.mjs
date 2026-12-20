import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { check, LIMITS } from './policy.mjs';

export const HOME = fileURLToPath(new URL('../', import.meta.url));
export const REPORTS = path.resolve(HOME, 'reports');
const reserved = /^(?:con|prn|aux|nul|com[0-9]|lpt[0-9]) *(?:\.|$)/i;
const allowed = /^[a-zA-Z0-9_() -][a-zA-Z0-9_(). -]*$/;

export function safeSegment(name) {
  return allowed.test(name) && !reserved.test(name) && name.trim() === name && !name.endsWith('.');
}

export function virtualName(name) {
  const pieces = name.split('/');
  check(Buffer.byteLength(name) <= LIMITS.pathBytes && pieces.length <= LIMITS.depth &&
    pieces.every(safeSegment), 'NAME');
  return name;
}

// A folded prefix must keep its original spelling, even for implicit directories.
export class Names {
  #seen = new Map();
  add(name, isDir) {
    const parts = virtualName(name).split('/');
    let prefix = '';
    for (const [i, part] of parts.entries()) {
      prefix = prefix ? prefix + '/' + part : part;
      const key = prefix.toLowerCase();
      const last = i === parts.length - 1;
      const old = this.#seen.get(key);
      if (old) check(old.name === prefix && old.dir && (!last || (!old.explicit && isDir)), 'COLLISION');
      this.#seen.set(key, { name: prefix, dir: !last || isDir, explicit: last || !!old?.explicit });
    }
  }
}

function inside(a, b) {
  const relative = path.relative(a, b);
  return relative === '' || (!relative.startsWith('..' + path.sep) && relative !== '..' && !path.isAbsolute(relative));
}
export function separate(root, out = REPORTS) {
  check(!inside(root, out) && !inside(out, root), 'OVERLAP');
}

export function localPath(raw) {
  check(typeof raw === 'string' && raw.length > 0 && raw.length <= 2048 &&
    !/[\x00-\x1f\x7f*?"<>|]/.test(raw) && !/^[\\/]{2}/.test(raw), 'INPUT_PATH');
  const windows = process.platform === 'win32';
  const tail = windows ? raw.replace(/^[A-Za-z]:[\\/]/, '') : raw;
  check(!tail.includes(':') && (windows || !raw.includes('\\')), 'INPUT_PATH');
  for (const part of tail.split(/[\\/]/)) {
    if (part === '' || part === '.') continue;
    check(part !== '..' && !/[. ]$/.test(part) && !reserved.test(part) && !part.includes('~'), 'INPUT_PATH');
  }
  const root = path.resolve(raw);
  check(root !== path.parse(root).root && !/^[\\/]{2}/.test(root), 'INPUT_PATH');
  separate(root);
  return root;
}

function plainDirectory(dir, code) {
  const stat = fs.lstatSync(dir, { bigint: true, throwIfNoEntry: false });
  check(stat && !stat.isSymbolicLink(), stat ? 'LINK' : code);
  check(stat.isDirectory(), code);
  return stat;
}

export function inspectDirectory(dir, code = 'INPUT_PATH') {
  const stat = plainDirectory(dir, code);
  const actual = fs.realpathSync.native(dir);
  check(path.relative(actual, dir) === '', 'LINK');
  return stat;
}

export function verifyAncestors(dir, code = 'INPUT_PATH') {
  let here = checkedSiteRoot(dir, code);
  for (const segment of path.relative(here, dir).split(path.sep)) {
    here = path.join(here, segment); assertSiteRootDirectory(here);
    // Intermediate directories may allow traversal but not opening a handle.
    // lstat each component and compare the physical path of the full root.
    if (here === dir) inspectDirectory(here, code);
    else plainDirectory(here, code);
  }
}

export function reportName(value) {
  check(typeof value === 'string' && /^[A-Za-z0-9_-]{1,80}\.json$/.test(value) &&
    safeSegment(value), 'OUTPUT_PATH');
  return value;
}

export function assertNewReport(name) {
  const file = path.join(REPORTS, reportName(name));
  verifyAncestors(path.dirname(REPORTS), 'OUTPUT_PATH');
  if (fs.lstatSync(REPORTS, { throwIfNoEntry: false })) {
    inspectDirectory(REPORTS, 'OUTPUT_PATH');
    check(!fs.lstatSync(file, { throwIfNoEntry: false }), 'OUTPUT_PATH');
  }
  return file;
}

// The Windows launcher checks every ancestor up to the volume root.
// Start the existing per-component checks at the app's verified read boundary.
import siteRootFs from 'node:fs';
import siteRootPaths from 'node:path';
import {fileURLToPath as siteRootFromUrl} from 'node:url';

function rejectSiteRoot() {
  throw Object.assign(new Error('INPUT_PATH'), {code:'INPUT_PATH'});
}
function assertSiteRootDirectory(dir) {
  const item=siteRootFs.lstatSync(dir);
  if (!item.isDirectory() || item.isSymbolicLink() ||
      siteRootPaths.relative(dir,siteRootFs.realpathSync.native(dir))!=='') rejectSiteRoot();
}
function checkedSiteRoot(full,code) {
  const p=siteRootPaths, base=p.dirname(p.dirname(siteRootFromUrl(import.meta.url)));
  const a=process.argv, perm=process.permission;
  if (code!=='INPUT_PATH' || !a[1] || a.length!==5 ||
      p.relative(base,process.cwd())!=='' ||
      p.relative(p.join(base,'bin','qa.mjs'),a[1])!=='' ||
      !['./masukan/contoh','./masukan/situs'].includes(a[2]) ||
      a[3]!=='--stable-input' || a[4]!=='--json' ||
      typeof full!=='string' || full!==p.resolve(base,a[2])) rejectSiteRoot();
  if (!perm || !perm.has('child') || !perm.has('fs.read',base) || !perm.has('fs.read',full) ||
      ['fs.read','fs.write','net','worker','addon'].some(k=>perm.has(k))) rejectSiteRoot();
  const flags=['--permission','--allow-fs-read=.','--allow-child-process'];
  if (process.execArgv.length!==flags.length || flags.some((x,i)=>process.execArgv[i]!==x) ||
      process.env.NODE_PATH || process.env.NODE_OPTIONS) rejectSiteRoot();
  for(let up=p.dirname(base);;up=p.dirname(up)) {
    if(perm.has('fs.read',up)) rejectSiteRoot();
    if(p.dirname(up)===up) break;
  }
  assertSiteRootDirectory(base);
  return base;
}
