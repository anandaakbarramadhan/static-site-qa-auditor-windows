import { check } from './policy.mjs';

// This is a narrow review hint, not computed style or a browser measurement.
export function inspectWidth(text, line, issue) {
  if (text.length > 8192 || /[{}@]|\/\*|["']|(?:^|;)\s*(?:max-width|overflow(?:-x)?|transform|display)\s*:/i.test(text)) return;
  const decl = text.split(';').map(s => s.trim()).filter(s => /^(?:min-)?width\s*:/i.test(s));
  if (decl.length !== 1) return;
  const match = /^(?:min-)?width\s*:\s*([0-9]{1,8}(?:\.[0-9]{1,6})?)px\s*(?:!important)?$/i.exec(decl[0]);
  if (match && Number(match[1]) > 390) issue('OVERFLOW_RISK', line);
}

export function scanCss(text, startLine, ref, issue, blocks = true) {
  let i = 0, line = startLine, depth = 0, boundary = 0, body = 0, widthAt = 0;
  function advance(n = 1) {
    const end = Math.min(i+n, text.length);
    while (i<end) if (text[i++] === '\n') line++;
  }
  function spaces() { while (i < text.length && /\s/.test(text[i])) advance(); }
  function quoted() {
    const q = text[i];
    advance();
    const begin = i;
    while (i < text.length && text[i] !== q) {
      if (text[i] === '\\') advance();
      advance();
    }
    const value = text.slice(begin,i);
    if (i === text.length) return null;
    advance();
    return value;
  }
  while (i < text.length) {
    if (text.startsWith('/*',i)) {
      const end = text.indexOf('*/',i+2);
      if (end < 0) { issue('SKIPPED_REFERENCE',line); break; }
      advance(end+2-i);
    } else if (text[i] === '"' || text[i] === "'") {
      quoted();
    } else if (text[i] === '@' && /^@import\b/i.test(text.slice(i,i+8))) {
      const at = line;
      advance(7); spaces();
      if (text[i] === '"' || text[i] === "'") {
        const value = quoted();
        if (value !== null) ref(value, 'asset', at);
        else issue('SKIPPED_REFERENCE',at);
      }
    } else if ((text[i] === 'u' || text[i] === 'U') &&
       (i === 0 || !/[\w-]/.test(text[i-1])) && text.slice(i,i+4).toLowerCase() === 'url(') {
      const at = line;
      advance(4); spaces();
      let value;
      if (text[i] === '"' || text[i] === "'") value = quoted();
      else {
        const begin = i;
        while (i < text.length && text[i] !== ')') advance();
        value = text.slice(begin,i).trim();
      }
      spaces();
      if (value === null || text[i] !== ')' || /[\\()]/.test(value)) issue('SKIPPED_REFERENCE',at);
      else ref(value,'asset',at);
      if (text[i] === ')') advance();
    } else {
      if (blocks && text[i] === '{') {
        if (depth === 0) {
          const selector = text.slice(boundary,i).trim().toLowerCase();
          widthAt = ['html','body',':root','html, body','html,body'].includes(selector) ? line : 0;
          body = i + 1;
        }
        check(++depth <= 256,'ANALYSIS_LIMIT');
      } else if (blocks && text[i] === '}' && depth > 0) {
        if (--depth === 0) {
          if (widthAt) inspectWidth(text.slice(body,i),widthAt,issue);
          boundary = i + 1;
        }
      } else if (depth === 0 && text[i] === ';') boundary = i + 1;
      advance();
    }
  }
}
