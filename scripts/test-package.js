import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const directory = mkdtempSync(join(tmpdir(), 'night-sky-package-'));
const npm = process.env.npm_execpath;
if (!npm) throw new Error('Run this check with npm run test:package.');

function runNpm(args, cwd) {
  return execFileSync(process.execPath, [npm, ...args], { cwd, encoding: 'utf8' });
}

try {
  const [packed] = JSON.parse(runNpm(['pack', '--json', '--pack-destination', directory], process.cwd()));
  runNpm(['init', '--yes'], directory);
  runNpm(['install', join(directory, packed.filename)], directory);
  console.log(runNpm(['audit', '--omit=dev', '--audit-level=high'], directory).trim());

  const packageDir = join(directory, 'node_modules', '@charles2ke', 'night-sky-mcp');
  const manifest = JSON.parse(readFileSync(join(packageDir, 'package.json'), 'utf8'));
  const client = new Client({ name: 'night-sky-package-test', version: '1.0.0' });
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [join(packageDir, manifest.bin['night-sky-mcp'])],
  });
  try {
    await client.connect(transport);
    const result = await client.callTool({ name: 'galaxies', arguments: { query: 'Andromeda' } });
    assert.ok(!result.isError, 'Installed CLI failed to query the galaxy catalogue');
    assert.equal(result.structuredContent.galaxy.name, 'Andromeda Galaxy');
  } finally {
    await client.close();
  }
  console.log('Installed package smoke test passed.');
} finally {
  rmSync(directory, { recursive: true, force: true });
}
