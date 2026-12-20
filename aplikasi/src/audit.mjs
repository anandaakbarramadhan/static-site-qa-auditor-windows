import { check, compare } from './policy.mjs';
import { finding } from './rules.mjs';
import { baseFor, resolveReference } from './references.mjs';
import { scanHtml } from './html.mjs';
import { scanCss } from './css.mjs';

export function audit({ index, records, siteSha256 }, limits) {
  const targets = [], findings = [], pending = [];
  const references = { local: 0, external: 0, skipped: 0 };
  const duplicates = new Map();
  const utf8 = new TextDecoder('utf-8', { fatal:true });
  function add(file, code, line, related) {
    check(findings.length < limits.findings, 'ANALYSIS_LIMIT');
    findings.push(finding(file.id, code, line, related));
  }

  for (const file of index.values()) {
    const issue = (code,line = 0,related = null) => add(file,code,line,related);
    if (duplicates.has(file.sha256)) issue('DUPLICATE_CONTENT',0,duplicates.get(file.sha256));
    else duplicates.set(file.sha256,file.id);
    if (file.kind === 'ignored') issue('IGNORED_METADATA');
    if (!['html','css'].includes(file.kind)) continue;
    const target = {file:file.id, status:'completed'};
    targets.push(target);
    let text;
    try {
      text = utf8.decode(file.content).replace(/\r\n?/g,'\n');
    } catch {
      issue('INVALID_ENCODING');
      target.status = 'failed';
      continue;
    } finally { file.content = null; }
    const ref = (value,kind,line) => {
      check(pending.length < limits.references, 'ANALYSIS_LIMIT');
      pending.push({ file, value, kind, line });
    };
    if (file.kind === 'html') {
      const info = scanHtml(text,ref,issue);
      file.ids = info.ids;
      file.base = baseFor(file.name,info.base);
    } else {
      scanCss(text,1,ref,issue);
      file.base = baseFor(file.name);
    }
  }

  // Defer fragment checks until every document has contributed all its IDs.
  for (const {file,value,kind,line} of pending) {
    const resolution = resolveReference(file.base,value,kind,index);
    references[resolution.type]++;
    if (resolution.code) add(file,resolution.code,line,resolution.related ?? null);
  }
  findings.sort((a,b) => compare(a.file,b.file) || a.line - b.line || compare(a.code,b.code));
  return { siteSha256, files:records, targets, references, findings };
}
