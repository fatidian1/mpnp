import { ConverterRegistry, parseArgs } from '@base';
import { describe, it, expect } from 'vitest';

describe('Patch, Edit, and Build Approvals Converters', () => {
  const registry = ConverterRegistry.createDefault();

  describe('npm patch & edit', () => {
    it('translates npm patch subcommands and flags', async () => {
      const cases: [string[], string][] = [
        [['patch', 'lodash@4.17.21'], 'pnpm patch lodash@4.17.21'],
        [['patch', 'add', 'express@4.18.2'], 'pnpm patch express@4.18.2'],
        [['patch', 'commit', '/tmp/patch-1234/lodash'], 'pnpm patch-commit /tmp/patch-1234/lodash'],
        [['patch-commit', '/tmp/patch-1234/lodash'], 'pnpm patch-commit /tmp/patch-1234/lodash'],
        [['patch', 'lodash', '--edit-dir=./custom-patch'], 'pnpm patch lodash --edit-dir=./custom-patch'],
        [['edit', 'lodash'], 'pnpm edit lodash'],
        [['edit', '@scope/pkg/sub', '--editor', 'code --wait'], 'pnpm edit @scope/pkg/sub --editor=code --wait'],
      ];

      for (const [tokens, expected] of cases) {
        const result = await registry.convert(parseArgs(tokens));
        expect.assert(result.type === 'pnpm');
        expect(result.command.toString()).toBe(expected);
      }
    });
  });

  describe('npm approve-scripts / deny-scripts / install-scripts / approve', () => {
    it('translates script approval commands and passthrough approve', async () => {
      const cases: [string[], string][] = [
        [['approve-scripts'], 'pnpm approve-builds'],
        [['approve-scripts', 'esbuild', 'sharp'], 'pnpm approve-builds esbuild sharp'],
        [['deny-scripts', 'malicious-pkg'], 'pnpm approve-builds !malicious-pkg'],
        [['approve-scripts', '--all'], 'pnpm approve-builds --all'],
        [['install-scripts', 'approve', 'esbuild'], 'pnpm approve-builds esbuild'],
        [['install-scripts', 'deny', 'malicious'], 'pnpm approve-builds !malicious'],
        [['install-scripts', 'ls'], 'pnpm permissions list --capability=build'],
        [['install-scripts', 'list'], 'pnpm permissions list --capability=build'],
        [['install-scripts', 'prune'], 'pnpm approve-builds'],
        [['approve', '-g', 'esbuild'], 'pnpm approve -g esbuild'],
      ];

      for (const [tokens, expected] of cases) {
        const result = await registry.convert(parseArgs(tokens));
        expect.assert(result.type === 'pnpm');
        expect(result.command.toString()).toBe(expected);
      }
    });
  });
});
