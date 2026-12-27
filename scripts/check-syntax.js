import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const files = ['playwright.config.js'];
for (const directory of ['mcp', 'src', 'tests', 'scripts']) {
  files.push(...readdirSync(directory).filter((file) => file.endsWith('.js')).map((file) => join(directory, file)));
}

for (const file of files) {
  const result = spawnSync(process.execPath, ['--check', file], { stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
