import { check, knownError } from './policy.mjs';
import { configSchema, matches, serialize } from './contract.mjs';
import { snapshot } from './source.mjs';
import { audit } from './audit.mjs';

let fallback = 'READ_FAILED';
try {
  check(process.permission && !process.permission.has('fs.write') && !process.permission.has('child') &&
    (!process.version.startsWith('v26.') || !process.permission.has('net')), 'RUNTIME');
  const config = JSON.parse(process.argv[2]);
  check(matches(configSchema, config));
  const data = snapshot(config);
  fallback = 'WORKER';
  process.stdout.write(serialize(audit(data, config.limits)));
} catch (error) {
  process.stdout.write(serialize({ error: knownError(error, fallback) }));
}
