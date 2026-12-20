import { check } from './policy.mjs';
import { scanCss, inspectWidth } from './css.mjs';

const voidTags = new Set('area base br col embed hr img input link meta source track wbr'.split(' '));
const optional = new Set('html head body p li dt dd rt rp optgroup option colgroup thead tbody tfoot tr td th'.split(' '));
const rawTags = new Set(['script','style','textarea','title','template','noscript']);
const srcTags = new Set('img script video audio source track input iframe embed'.split(' '));
const named = new Map([['amp','&'],['lt','<'],['gt','>'],['quot','"'],['apos',"'"],['nbsp','\u00a0']]);
function decode(s) {
  return s.replace(/&(#x[\da-f]{1,6}|#[0-9]{1,7}|[a-z]{1,6});/gi,(m,e) => {
    if (e[0] !== '#') return named.get(e) ?? m;
    const n = e[1].toLowerCase() === 'x' ? Number.parseInt(e.slice(2),16) : Number(e.slice(1));
    return n > 0 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : '\ufffd';
  });
}
const space = c => c !== undefined && /[\t\n\r\f ]/.test(c);

function sourceSet(value, line, ref) {
  let p = 0;
  while (p < value.length) {
    while (p < value.length && (space(value[p]) || value[p] === ',')) p++;
    const start = p;
    while (p < value.length && !space(value[p])) p++;
    const url = value.slice(start,p);
    if (!url) break;
    if (url.endsWith(',')) {
      let end = url.length;
      while (end && url[end-1] === ',') end--;
      if (end) ref(url.slice(0,end),'asset',line);
    } else {
      ref(url,'asset',line);
      while (p < value.length && value[p] !== ',') p++;
    }
  }
}

// Bounded lexical scanner for the static profile. No script evaluation or DOM.
export function scanHtml(text, ref, issue) {
  const ids = new Set(), stack = [];
  const info = { ids, base:null };
  let i = 0, line = 1, tags = 0, broken = false;
  let doctype = false, lang = false, titles = 0, title = false, h1 = 0;
  let description = false, viewport = false, charset = false;

  function invalid(at) {
    if (!broken) issue('HTML_MALFORMED',at);
    broken = true;
  }
  function to(end) {
    while (i < end && i < text.length) if (text[i++] === '\n') line++;
  }
  function spaces() { while (space(text[i])) to(i+1); }
  function attributes(at) {
    const a = Object.create(null);
    let count = 0;
    while (i < text.length) {
      spaces();
      if (text[i] === '>') { i++; return a; }
      if (text.startsWith('/>',i)) { i += 2; return a; }
      if (i === text.length || text[i] === '<') break;
      const start = i;
      while (i < text.length && !/[\s=<>/"']/.test(text[i])) i++;
      if (i === start) { invalid(line); to(i+1); continue; }
      check(++count <= 512, 'ANALYSIS_LIMIT');
      const name = text.slice(start,i).toLowerCase();
      spaces();
      let value = '';
      if (text[i] === '=') {
        i++; spaces();
        const quote = text[i];
        if (quote === '"' || quote === "'") {
          const end = text.indexOf(quote, ++i);
          if (end < 0) { invalid(at); i = text.length; break; }
          value = text.slice(i,end);
          to(end+1);
        } else {
          const pos = i;
          while (i < text.length && !space(text[i]) && text[i] !== '>' && text[i] !== '<') i++;
          if (i === pos) invalid(at);
          value = text.slice(pos,i);
        }
      }
      if (Object.hasOwn(a,name)) invalid(at);
      else a[name] = decode(value);
    }
    invalid(at);
    return null;
  }

  function processTag(tag, a, at) {
    if (tag === 'html') lang ||= !!a.lang?.trim();
    if (tag === 'base' && info.base === null && 'href' in a) info.base = a.href;
    if (tag === 'meta') {
      const name = a.name?.toLowerCase();
      if (a.content?.trim()) {
        if (name === 'description') description = true;
        if (name === 'viewport') viewport = true;
        if (a['http-equiv']?.toLowerCase() === 'content-type' && /charset\s*=\s*utf-?8/i.test(a.content)) charset = true;
      }
      if (/^utf-?8$/i.test(a.charset?.trim() ?? '')) charset = true;
    }
    if (tag === 'h1') h1++;
    if (tag === 'img' && !('alt' in a)) issue('ALT_MISSING',at);
    if (a.id) {
      if (ids.has(a.id)) issue('DUPLICATE_ID',at);
      ids.add(a.id);
    }
    if (tag === 'a' && a.name) ids.add(a.name);
    if (srcTags.has(tag) && 'src' in a) ref(a.src,'asset',at);
    if ((tag === 'a' || tag === 'area') && 'href' in a) ref(a.href,'link',at);
    if (tag === 'link' && 'href' in a) {
      const linked = /(?:^|\s)(?:canonical|alternate|next|prev)(?:\s|$)/i.test(a.rel ?? '');
      ref(a.href,linked ? 'link' : 'asset',at);
    }
    if (tag === 'video' && 'poster' in a) ref(a.poster,'asset',at);
    if (tag === 'object' && 'data' in a) ref(a.data,'asset',at);
    if ((tag === 'img' || tag === 'source') && a.srcset) sourceSet(a.srcset,at,ref);
    if (tag === 'link' && a.imagesrcset) sourceSet(a.imagesrcset,at,ref);
    if (a.style) {
      if (tag === 'body' || tag === 'html') inspectWidth(a.style,at,issue);
      scanCss(a.style,at,ref,issue,false);
    }
  }

  while (i < text.length) {
    const open = text.indexOf('<',i);
    if (open < 0) break;
    to(open);
    const at = line;
    if (text.startsWith('<!--',i)) {
      const end = text.indexOf('-->',i+4);
      if (end < 0) { invalid(at); break; }
      to(end+3);
      continue;
    }
    if (text.startsWith('<!',i) || text.startsWith('<?',i)) {
      const end = text.indexOf('>',i+2);
      if (end < 0) { invalid(at); break; }
      if (/^<!doctype\s+html(?:\s|>)/i.test(text.slice(i,end+1))) doctype = true;
      to(end+1);
      continue;
    }
    const closing = text[i+1] === '/';
    i += closing ? 2 : 1;
    if (i >= text.length || !/[a-z]/i.test(text[i])) { if (closing) invalid(at); continue; }
    const from = i;
    while (i < text.length && /[a-z0-9:_-]/i.test(text[i])) i++;
    const tag = text.slice(from,i).toLowerCase();
    check(++tags <= 100000 && tag.length <= 256,'ANALYSIS_LIMIT');
    const a = attributes(at);
    if (!a) continue;
    if (closing) {
      while (stack.length && optional.has(stack.at(-1).tag) && stack.at(-1).tag !== tag) stack.pop();
      if (stack.at(-1)?.tag === tag) stack.pop();
      else if (!optional.has(tag)) invalid(at);
      continue;
    }
    processTag(tag,a,at);
    if (voidTags.has(tag)) continue;
    if (rawTags.has(tag)) {
      // tag comes from a fixed set. Jump over inert text, script and style bodies.
      const close = new RegExp('</' + tag + '\\s*>','ig');
      close.lastIndex = i;
      const end = close.exec(text);
      if (!end) { invalid(at); break; }
      const body = text.slice(i,end.index);
      if (tag === 'title') { titles++; title ||= !!decode(body).trim(); }
      if (tag === 'style') scanCss(body,line,ref,issue);
      to(close.lastIndex);
      continue;
    }
    if (optional.has(tag) && stack.at(-1)?.tag === tag) stack.pop();
    if (tag === 'body' && stack.at(-1)?.tag === 'head') stack.pop();
    check(stack.length < 512,'ANALYSIS_LIMIT');
    stack.push({tag,at});
  }
  const unfinished = stack.find(x => !optional.has(x.tag));
  if (unfinished) invalid(unfinished.at);
  if (!doctype) issue('DOCTYPE_MISSING');
  if (!lang) issue('LANG_MISSING');
  if (!title) issue('TITLE_MISSING');
  if (titles > 1) issue('TITLE_MULTIPLE');
  if (!description) issue('DESCRIPTION_MISSING');
  if (!viewport) issue('VIEWPORT_MISSING');
  if (!charset) issue('CHARSET_MISSING');
  if (!h1) issue('H1_MISSING');
  if (h1 > 1) issue('H1_MULTIPLE');
  return info;
}
