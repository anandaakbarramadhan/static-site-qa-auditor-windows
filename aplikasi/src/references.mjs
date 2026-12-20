import path from 'node:path';
import { safeSegment } from './paths.mjs';

// Resolve virtual routes only. Never send URL input to fs, a shell or a network API.
function resolvePath(parts, raw) {
  if (raw.startsWith('/')) parts = [];
  const segments = raw.replace(/^\//,'').split('/');
  for (const [i, piece] of segments.entries()) {
    if (!piece && i === segments.length - 1) continue;
    if (!piece) throw Error();
    if (piece === '.') continue;
    if (piece === '..') {
      if (!parts.length) throw Error();
      parts.pop();
      continue;
    }
    const decoded = decodeURIComponent(piece);
    if (!safeSegment(decoded)) throw Error();
    parts.push(decoded);
  }
  return parts;
}
const external = value => /^(?:https?:|\/\/)/i.test(value);
const dynamic = value => /[{}\\]|\$\(|<%|&(?:#[^;]{1,16}|[a-z][\w]{0,24});/i.test(value);
const directory = value => /(?:\/|^\.{1,2}|\/\.{1,2})$/.test(value);
const splitPath = value => value.split(/[?#]/, 1)[0];

export function baseFor(name, raw) {
  const parts = name.split('/');
  if (raw == null) return { parts };
  raw = raw.trim();
  if (external(raw)) return { external: true };
  if (raw.length > 4096 || dynamic(raw) || /^[a-z][\w+.-]*:/i.test(raw)) return { invalid:true };
  const value = splitPath(raw);
  if (!value) return { parts };
  try {
    const dest = resolvePath(parts.slice(0,-1),value);
    if (directory(value)) dest.push('');
    return { parts: dest };
  } catch { return { invalid:true }; }
}

export function resolveReference(base, raw, kind, index) {
  const value = raw.trim();
  if (external(value)) return { type: 'external' };
  if (/^(?:mailto:|tel:|data:|blob:|sms:)/i.test(value)) return { type:'skipped' };
  if (/^[a-z][\w+.-]*:/i.test(value) || /[\x00-\x1f\\]/.test(value)) return { type:'skipped', code:'INVALID_REFERENCE' };
  if (base.external) return { type: 'external' };
  if (base.invalid || value.length > 4096 || dynamic(value)) return { type:'skipped', code:'SKIPPED_REFERENCE' };
  if (kind === 'asset' && !value) return { type:'local', code:'MISSING_ASSET' };
  if (kind === 'asset' && value.startsWith('#')) return { type: 'skipped' };
  try {
    const file = splitPath(value);
    const dest = file ? resolvePath(base.parts.slice(0,-1),file) : base.parts;
    let name = dest.join('/');
    if (!name || name.endsWith('/') || (file && directory(file))) name = path.posix.join(name, 'index.html');
    else if (kind === 'link' && !index.has(name) && index.has(name + '/index.html')) name += '/index.html';
    const target = index.get(name);
    if (!target || target.kind === 'ignored') {
      return { type:'local', code:kind === 'link' ? 'BROKEN_LINK' : 'MISSING_ASSET' };
    }
    if (target.kind === 'html' && value.includes('#') && kind === 'link') {
      const fragment = decodeURIComponent(value.slice(value.indexOf('#')+1));
      if (fragment && !/^top$/i.test(fragment)) {
        if (!target.ids || fragment.includes(':~:text=')) return { type:'skipped', code:'SKIPPED_REFERENCE' };
        if (!target.ids.has(fragment)) return { type:'local', code:'MISSING_FRAGMENT', related:target.id };
      }
    }
    return { type:'local' };
  } catch { return { type:'skipped', code:'INVALID_REFERENCE' }; }
}
