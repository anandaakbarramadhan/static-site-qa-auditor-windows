import { HELP, parseArgs } from './options.mjs';
import { job, report, serialize } from './contract.mjs';
import { assertNewReport, verifyAncestors } from './paths.mjs';
import { save, summary } from './output.mjs';
import { check, knownError, TOOL, VERSION } from './policy.mjs';
import { supervise } from './supervisor.mjs';

export async function runCli(args, workerURL, stream = process) {
  if (args.length === 1 && ['--help', '--version'].includes(args[0])) {
    stream.stdout.write((args[0] === '--help' ? HELP : TOOL + ' ' + VERSION) + '\n');
    return 0;
  }
  const task = job();
  let config, record, name = null, json;
  let fallback = 'ARGUMENT';
  try {
    config = parseArgs(args);
    fallback = 'INPUT_PATH';
    verifyAncestors(config.folder);
    fallback = 'OUTPUT_PATH';
    const destination = config.output ?? task.runId + '.json';
    if (!config.json) assertNewReport(destination);
    fallback = 'WORKER';
    const remaining = config.limits.timeoutMs - Math.ceil(performance.now() - task.clock);
    const data = await supervise(config, workerURL, remaining);
    check(performance.now() - task.clock <= config.limits.timeoutMs, 'TIMEOUT');
    fallback = 'PROTOCOL';
    record = report(task, config, data);
    json = serialize(record);
    check(performance.now() - task.clock <= config.limits.timeoutMs, 'TIMEOUT');
    if (!config.json && record.exitCode !== 4) {
      fallback = 'OUTPUT_FAILED';
      save(destination, task.runId, json);
      name = destination;
    }
  } catch (error) {
    record = report(task, config, undefined, knownError(error, fallback));
    json = serialize(record);
  }
  if (args.includes('--json')) stream.stdout.write(json);
  stream.stderr.write(summary(record, name));
  return record.exitCode;
}
