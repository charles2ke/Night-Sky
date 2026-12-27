import { test, expect } from '@playwright/test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

test('MCP server exposes its tools and validates inputs', async () => {
  const client = new Client({ name: 'night-sky-test', version: '1.0.0' });
  const transport = new StdioClientTransport({ command: process.execPath, args: ['mcp/server.js'] });
  await client.connect(transport);
  try {
    const { tools } = await client.listTools();
    expect(tools.map((tool) => tool.name).sort()).toEqual([
      'eclipses', 'galaxies', 'moon_phase', 'on_this_day', 'resolve_place', 'sky_snapshot', 'visible_constellations',
    ]);

    const location = { latitude: 28.4595, longitude: 77.0266, date: '2024-01-25', timezone: 'Asia/Kolkata' };
    for (const [name, args, property] of [
      ['resolve_place', { query: '28.4595, 77.0266' }, 'place'],
      ['moon_phase', location, 'moon'],
      ['sky_snapshot', location, 'stars'],
      ['visible_constellations', location, 'constellations'],
      ['eclipses', { date: '2024-01-25' }, 'upcoming'],
      ['on_this_day', { date: '2024-01-25' }, 'events'],
      ['galaxies', { query: 'Andromeda' }, 'galaxy'],
    ]) {
      const result = await client.callTool({ name, arguments: args });
      expect(result.isError, name).not.toBeTruthy();
      expect(result.structuredContent, name).toHaveProperty(property);
    }

    for (const [name, args] of [
      ['resolve_place', { query: '28.4595, 77.0266'.padEnd(120) }],
      ['galaxies', { query: 'Andromeda'.padEnd(120) }],
      ['moon_phase', { ...location, place: 'x'.repeat(120) }],
      ['moon_phase', { ...location, timezone: 'x'.repeat(100) }],
    ]) {
      const result = await client.callTool({ name, arguments: args });
      expect(result.isError, name).not.toBeTruthy();
    }

    for (const [name, args] of [
      ['resolve_place', { query: '28.4595, 77.0266'.padEnd(121) }],
      ['galaxies', { query: 'Andromeda'.padEnd(121) }],
      ['moon_phase', { ...location, place: 'x'.repeat(121) }],
      ['moon_phase', { ...location, timezone: 'x'.repeat(101) }],
      ['moon_phase', { ...location, latitude: 91 }],
    ]) {
      const result = await client.callTool({ name, arguments: args });
      expect(result.isError, name).toBe(true);
    }
  } finally {
    await client.close();
  }
});
