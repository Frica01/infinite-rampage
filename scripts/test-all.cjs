// Run the complete existing suite, even when an earlier test fails. Never mask failures.
const { spawnSync } = require('node:child_process');
const { scripts } = require('../package.json');
const commands = scripts['test:cases'].split(' && ');
const files = commands.map(command => {
  const match = /^node (tests\/[\w.-]+\.(?:cjs|mjs))$/.exec(command);
  if (!match) throw new Error('Invalid test command: ' + command);
  return match[1];
});
if (!files.length || new Set(files).size !== files.length) throw new Error('Missing or duplicate test cases');
const failures = [];
for (const [i, file] of files.entries()) {
  console.log('\n=== [' + (i+1) + '/' + files.length + '] ' + file + ' ===');
  const result = spawnSync(process.execPath, [file], { stdio: 'inherit' });
  if (result.status !== 0 || result.error || result.signal) {
    failures.push({ file, status: result.status, signal: result.signal, error: result.error?.message });
  }
}
console.log('\n=== Test summary: ' + (files.length-failures.length) + '/' + files.length + ' passed ===');
for (const failure of failures) console.error('FAIL ' + JSON.stringify(failure));
if (failures.length) process.exitCode = 1;
