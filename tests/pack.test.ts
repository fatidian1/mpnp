import { describe, it, expect } from 'vitest';
import { parseArgs } from '../src/core/parser.js';
import { ConverterRegistry } from '../src/core/registry.js';

describe('PackCommand Passthrough (pnpm 12.25.0+)', () => {
  const registry = ConverterRegistry.createDefault();

  it('delegates local npm pack (no args) to pnpm pack', async () => {
    const cmd = parseArgs(['pack']);
    const result = await registry.convert(cmd);
    expect(result.type).toBe('pnpm');
    if (result.type === 'pnpm') {
      expect(result.command.toString()).toBe('pnpm pack');
    }
  });

  it('delegates local path npm pack to pnpm pack with destination', async () => {
    const cmd = parseArgs(['pack', './packages/core', '--pack-destination', './dist']);
    const result = await registry.convert(cmd);
    expect(result.type).toBe('pnpm');
    if (result.type === 'pnpm') {
      expect(result.command.toString()).toBe('pnpm pack ./packages/core --pack-destination=./dist');
    }
  });

  it('forwards remote package specs directly to native pnpm pack', async () => {
    const cmd = parseArgs(['pack', 'lodash', '@types/node@^22.0.0', '--json', '--dry-run']);
    const result = await registry.convert(cmd);
    expect(result.type).toBe('pnpm');
    if (result.type === 'pnpm') {
      expect(result.command.toString()).toBe('pnpm pack lodash @types/node@^22.0.0 --json --dry-run');
    }
  });

  it('forwards git/URL specs and workspace/output flags to pnpm pack', async () => {
    const cmd = parseArgs([
      'pack',
      'github:user/repo',
      '--out',
      'dist/%s-%v.tgz',
      '--pack-gzip-level',
      '9',
      '-w',
      'core',
    ]);
    const result = await registry.convert(cmd);
    expect(result.type).toBe('pnpm');
    if (result.type === 'pnpm') {
      expect(result.command.toString()).toBe(
        'pnpm pack github:user/repo --out=dist/%s-%v.tgz --pack-gzip-level=9 --filter=core'
      );
    }
  });
});
