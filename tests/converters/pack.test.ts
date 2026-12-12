import { ConverterRegistry, parseArgs } from '@base';
import { describe, it, expect } from 'vitest';

describe('PackCommand Passthrough (pnpm 12.25.0+)', () => {
  const registry = ConverterRegistry.createDefault();

  it('forwards local, remote, git, and flag variations directly to pnpm pack', async () => {
    const cases: [string[], string][] = [
      [['pack'], 'pnpm pack'],
      [
        ['pack', './packages/core', '--pack-destination', './dist'],
        'pnpm pack ./packages/core --pack-destination=./dist',
      ],
      [
        ['pack', 'lodash', '@types/node@^22.0.0', '--json', '--dry-run'],
        'pnpm pack lodash @types/node@^22.0.0 --json --dry-run',
      ],
      [
        ['pack', 'github:user/repo', '--out', 'dist/%s-%v.tgz', '--pack-gzip-level', '9', '-w', 'core'],
        'pnpm pack github:user/repo --out=dist/%s-%v.tgz --pack-gzip-level=9 --filter=core',
      ],
    ];

    for (const [tokens, expected] of cases) {
      const result = await registry.convert(parseArgs(tokens));
      expect.assert(result.type === 'pnpm');
      expect(result.command.toString()).toBe(expected);
    }
  });
});
