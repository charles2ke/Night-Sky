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
    for (const tool of tools) {
      expect(tool.annotations?.readOnlyHint, tool.name).toBe(true);
      expect(tool.description, tool.name).toContain('Returns a JSON object with key');
    }
    const byName = Object.fromEntries(tools.map((tool) => [tool.name, tool]));
    for (const name of ['moon_phase', 'sky_snapshot', 'visible_constellations']) {
      expect(byName[name].description, name).toContain('Provide either place name OR both latitude and longitude');
      expect(byName[name].description, name).toContain('try providing raw coordinates');
      expect(byName[name].description, name).toContain('coordinates do not, even when a place name is also provided');
      expect(byName[name].inputSchema.properties.timezone.description, name).toContain('Supply it explicitly when using coordinates');
    }
    const snapshotInput = byName.sky_snapshot.inputSchema.properties;
    expect(snapshotInput.facing.description).toContain('N, NE, E, SE, S, SW, W, NW');
    expect(snapshotInput.maxStars.description).toContain('1 - 200, default 20');
    expect(byName.sky_snapshot.description).toContain('when.localSiderealTimeDegrees');
    expect(byName.sky_snapshot.description).toContain('The Moon is always included');
    expect(byName.sky_snapshot.description).toContain('regardless of facing or maxStars');
    expect(byName.sky_snapshot.description).toContain('excludes stars below -2 degrees');
    expect(byName.galaxies.description).toContain('distance, diameter, magnitude, group, stars, discovery');
    expect(byName.galaxies.description).not.toContain('galaxy (facts');

    const location = { latitude: 28.4595, longitude: 77.0266, date: '2024-01-25', timezone: 'Asia/Kolkata' };
    const estimated = await client.callTool({
      name: 'moon_phase',
      arguments: { latitude: location.latitude, longitude: location.longitude, date: location.date, place: 'Gurugram' },
    });
    expect(estimated.structuredContent.place.timeZone).toBeNull();
    expect(estimated.structuredContent.when.timeZone).toBe('estimated from longitude');
    const explicit = await client.callTool({ name: 'moon_phase', arguments: location });
    expect(explicit.structuredContent.when.utcOffset).toBe('UTC+05:30');
    expect(estimated.structuredContent.when.utcOffset).toBe('UTC+05:00');

    const snapshot = await client.callTool({ name: 'sky_snapshot', arguments: { ...location, facing: 'N', minAltitude: 90 } });
    expect(snapshot.structuredContent.when).toHaveProperty('localSiderealTimeDegrees');
    expect(snapshot.structuredContent).not.toHaveProperty('localSiderealTimeDegrees');
    expect(snapshot.structuredContent.moon.inView).toBe(false);
    const allDirections = await client.callTool({ name: 'sky_snapshot', arguments: location });
    const north = await client.callTool({ name: 'sky_snapshot', arguments: { ...location, facing: 'N', maxStars: 1 } });
    expect(north.structuredContent.starsAboveMinAltitude).toBe(allDirections.structuredContent.starsAboveMinAltitude);

    const galaxy = await client.callTool({ name: 'galaxies', arguments: { query: 'Andromeda' } });
    for (const key of ['distance', 'diameter', 'magnitude', 'group', 'stars', 'discovery']) {
      expect(galaxy.structuredContent.galaxy).toHaveProperty(key);
    }
    expect(galaxy.structuredContent.galaxy).not.toHaveProperty('facts');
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
