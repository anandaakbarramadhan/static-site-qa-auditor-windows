import { createHash, randomUUID } from 'node:crypto';
import { LIMITS, TOOL, VERSION, PROFILE, MESSAGES, REJECTIONS, check, MAX_REPORT } from './policy.mjs';
import { isBlocking, RULES, severities } from './rules.mjs';
import { Names } from './paths.mjs';

const object = properties => ({ type: 'object', additionalProperties: false,
  required: Object.keys(properties), properties });
const str = (maxLength = 256) => ({ type: 'string', maxLength });
const integer = (maximum, minimum = 0) => ({ type: 'integer', minimum, maximum });
const array = (items, maxItems) => ({ type: 'array', items, maxItems });
const choices = (...values) => ({ enum: values });
const literal = value => ({ const: value });
const maybe = schema => ({ anyOf: [schema, { type: 'null' }] });
const id = { type: 'string', pattern: '^F[0-9]{4}$' };
const hash = { type: 'string', pattern: '^[0-9a-f]{64}$' };
const limits = object(Object.fromEntries(Object.entries(LIMITS).map(([k,v]) =>
  [k, ['fileBytes','totalBytes','files','timeoutMs'].includes(k) ? integer(v, 1) : literal(v)])));
const schema = { $schema: 'https://json-schema.org/draft/2020-12/schema' };
export const configSchema = { ...schema, ...object({
  folder: { ...str(4096), minLength: 1 }, stableInput: literal(true), limits,
  json: { type: 'boolean' }, showPaths: { type: 'boolean' },
  output: maybe({ type: 'string', pattern: '^[A-Za-z0-9_-]{1,80}\\.json$' })
}) };
const resultShape = object({
  siteSha256: maybe(hash),
  files: array(object({ id, path: maybe(str(LIMITS.pathBytes)), bytes: integer(LIMITS.fileBytes),
    kind: choices('html','css','js','image','asset','ignored'), sha256: hash }), LIMITS.files),
  targets: array(object({ file: id, status: choices('completed','failed','skipped') }), LIMITS.files),
  references: object({ local: integer(LIMITS.references), external: integer(LIMITS.references),
    skipped: integer(LIMITS.references) }),
  findings: array(object({ code: choices(...Object.keys(RULES)), severity: choices(...severities),
    file: id, line: integer(LIMITS.fileBytes + 1), related: maybe(id), message: str() }), LIMITS.findings)
});
export const reportSchema = { ...schema, ...object({
  schemaVersion: literal(1), runId: { type: 'string', pattern: '^[a-f0-9-]{36}$' },
  startedAt: str(32), durationMs: integer(Number.MAX_SAFE_INTEGER),
  tool: object({ name: literal(TOOL), version: literal(VERSION), node: str(24), profile: literal(PROFILE) }),
  input: literal('folder'), limits, status: choices('complete','rejected','partial','failed'),
  exitCode: integer(4), error: maybe(choices(...Object.keys(MESSAGES))),
  coverage: object(Object.fromEntries(['planned','completed','failed','skipped'].map(k => [k,integer(LIMITS.files)]))),
  scope: object({ rendering: literal(false), scriptsExecuted: literal(false),
    overflow: literal('static-hint-only'), externalLinks: literal('count-only') }),
  result: resultShape
}) };

// Validate only the vocabulary used by the two local schemas, never a supplied schema.
export function matches(rule, v) {
  if (Object.hasOwn(rule, 'const')) return v === rule.const;
  if (rule.enum) return rule.enum.includes(v);
  if (rule.anyOf) return rule.anyOf.some(r => matches(r, v));
  switch (rule.type) {
    case 'null': return v === null;
    case 'integer': return Number.isSafeInteger(v) && v >= rule.minimum && v <= rule.maximum;
    case 'string': return typeof v === 'string' && v.length <= (rule.maxLength ?? 512) &&
      v.length >= (rule.minLength ?? 0) && (!rule.pattern || new RegExp(rule.pattern).test(v));
    case 'boolean': return typeof v === 'boolean';
    case 'array': return Array.isArray(v) && v.length <= rule.maxItems && v.every(x => matches(rule.items, x));
    case 'object': return v !== null && typeof v === 'object' && !Array.isArray(v) &&
      Object.keys(v).length === rule.required.length &&
      rule.required.every(k => Object.hasOwn(v, k) && matches(rule.properties[k], v[k]));
    default: return false;
  }
}

export const emptyResult = () => ({ siteSha256: null, files: [], targets: [], findings: [],
  references: { local: 0, external: 0, skipped: 0 } });
export const fileId = i => 'F' + String(i + 1).padStart(4, '0');
export const sha = bytes => createHash('sha256').update(bytes).digest('hex');
export const job = () => ({ runId: randomUUID(), startedAt: new Date().toISOString(), clock: performance.now() });

export function validateResult(data, config) {
  check(matches(resultShape, data) && data.siteSha256 && data.files.length <= config.limits.files);
  const ids = new Set();
  const targets = new Set();
  const names = new Names();
  let bytes = 0, pages = 0;
  for (const [i, f] of data.files.entries()) {
    check(f.id === fileId(i) && f.bytes <= config.limits.fileBytes);
    if (config.showPaths) {
      check(f.path !== null);
      names.add(f.path, false);
    } else check(f.path === null);
    ids.add(f.id);
    bytes += f.bytes;
    if (f.kind === 'html') { pages++; check(f.bytes <= LIMITS.htmlBytes); }
    if (f.kind === 'html' || f.kind === 'css') targets.add(f.id);
  }
  check(pages > 0 && pages <= LIMITS.pages && bytes <= config.limits.totalBytes);
  for (const t of data.targets) check(targets.delete(t.file));
  check(targets.size === 0 && Object.values(data.references).reduce((a,b) => a + b, 0) <= LIMITS.references);
  for (const f of data.findings) {
    const [severity, message] = RULES[f.code];
    check(ids.has(f.file) && (!f.related || ids.has(f.related)) && f.severity === severity && f.message === message);
  }
}

export function report(task, config, data = emptyResult(), error = null) {
  if (error) {
    check(Object.hasOwn(MESSAGES, error));
    data = emptyResult();
  } else validateResult(data, config);
  const coverage = { planned: data.targets.length, completed: 0, failed: 0, skipped: 0 };
  for (const t of data.targets) coverage[t.status]++;
  if (!error && !coverage.completed) error = 'NO_RESULT';
  const exitCode = error ? (Object.hasOwn(REJECTIONS, error) ? 2 : 4)
    : coverage.completed < coverage.planned ? 3 : data.findings.some(isBlocking) ? 1 : 0;
  const result = {
    schemaVersion: 1, runId: task.runId, startedAt: task.startedAt,
    durationMs: Math.round(performance.now() - task.clock),
    tool: { name: TOOL, version: VERSION, node: process.version, profile: PROFILE },
    input: 'folder', limits: config?.limits ?? LIMITS,
    status: ['complete','complete','rejected','partial','failed'][exitCode],
    exitCode, error, coverage,
    scope: { rendering: false, scriptsExecuted: false, overflow: 'static-hint-only', externalLinks: 'count-only' },
    result: data
  };
  check(matches(reportSchema, result));
  return result;
}
export function serialize(value) {
  const text = JSON.stringify(value) + '\n';
  check(Buffer.byteLength(text) <= MAX_REPORT, 'REPORT_LIMIT');
  return text;
}
