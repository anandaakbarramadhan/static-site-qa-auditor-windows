import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { AuditError, check, MAX_REPORT, MESSAGES, stop } from './policy.mjs';
import { configSchema, matches } from './contract.mjs';

const src = fileURLToPath(new URL('./', import.meta.url));

export function supervise(config, script, timeoutMs) {
  check(matches(configSchema, config));
  check([24, 26].includes(Number(process.versions.node.split('.')[0])), 'RUNTIME');
  if (timeoutMs <= 0) stop('TIMEOUT');
  return new Promise((resolve, reject) => {
    const env = process.platform === 'win32' ? { SystemRoot: process.env.SystemRoot } : {};
    const worker = spawn(process.execPath, [
      '--permission', '--max-old-space-size=384',
      '--allow-fs-read=' + src, '--allow-fs-read=' + config.folder,
      fileURLToPath(script), JSON.stringify(config)
    ], { windowsHide: true, stdio: ['ignore','pipe','ignore'], cwd: src, env });
    let problem, size = 0;
    const chunks = [];
    function abort(code) {
      if (!problem) problem = code;
      worker.kill('SIGKILL');
    }
    const cancel = () => abort('CANCELLED');
    const timer = setTimeout(() => abort('TIMEOUT'), timeoutMs);
    process.once('SIGINT', cancel);
    process.once('SIGTERM', cancel);
    worker.on('error', () => { problem ??= 'WORKER'; });
    worker.stdout.on('error', () => abort('WORKER'));
    worker.stdout.on('data', chunk => {
      size += chunk.length;
      if (size > MAX_REPORT) abort('REPORT_LIMIT');
      else chunks.push(chunk);
    });
    worker.once('close', code => {
      clearTimeout(timer);
      process.off('SIGINT', cancel);
      process.off('SIGTERM', cancel);
      if (problem || code !== 0) return reject(new AuditError(problem ?? 'WORKER'));
      try {
        const value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        if (value && Object.hasOwn(value, 'error')) {
          check(Object.keys(value).length === 1 && typeof value.error === 'string' &&
            Object.hasOwn(MESSAGES, value.error));
          return reject(new AuditError(value.error));
        }
        resolve(value);
      } catch {
        reject(new AuditError('PROTOCOL'));
      }
    });
  });
}
