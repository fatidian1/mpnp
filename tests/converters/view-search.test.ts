import { ConverterRegistry, parseArgs } from '@base';
import { describe, it, expect } from 'vitest';

describe('ViewConverter & SearchConverter', () => {
  const registry = ConverterRegistry.createDefault();

  describe('npm view / info / show / v', () => {
    it('translates view aliases and strips npm-only flags', async () => {
      const cases: [string[], string][] = [
        [['info', 'lodash', 'version', '--no-update-notifier'], 'pnpm view lodash version'],
        [['info', 'lodash', 'versions', '--json', '--no-update-notifier'], 'pnpm view lodash versions --json'],
        [['view', 'lodash'], 'pnpm view lodash'],
        [['show', 'lodash', 'version'], 'pnpm view lodash version'],
        [['v', 'lodash'], 'pnpm view lodash'],
        [['info', 'lodash', '--no-fund', '--no-audit'], 'pnpm view lodash'],
        [['view', 'lodash', '-w', 'web'], 'pnpm view lodash --filter=web'],
      ];

      for (const [tokens, expected] of cases) {
        const result = await registry.convert(parseArgs(tokens));
        expect.assert(result.type === 'pnpm');
        expect(result.command.toString()).toBe(expected);
      }
    });
  });

  describe('npm search / s / se / find', () => {
    it('translates search aliases and flags', async () => {
      const cases: [string[], string][] = [
        [['search', '--json', '--no-update-notifier', 'lodash'], 'pnpm search --json lodash'],
        [['search', 'lodash', '--searchlimit', '10'], 'pnpm search lodash --search-limit=10'],
        [['search', '--searchlimit=5', 'lodash'], 'pnpm search --search-limit=5 lodash'],
        [['search', 'lodash', '--no-description'], 'pnpm search lodash'],
      ];

      for (const [tokens, expected] of cases) {
        const result = await registry.convert(parseArgs(tokens));
        expect.assert(result.type === 'pnpm');
        expect(result.command.toString()).toBe(expected);
      }

      for (const alias of ['s', 'se', 'find']) {
        const result = await registry.convert(parseArgs([alias, 'lodash']));
        expect.assert(result.type === 'pnpm');
        expect(result.command.toString()).toBe('pnpm search lodash');
      }
    });
  });

  describe('general flag cleanup', () => {
    it('drops --no-update-notifier, --no-fund, --no-audit, -S, --save on install', async () => {
      const cases: [string[], string][] = [
        [['install', 'lodash', '--no-update-notifier'], 'pnpm add lodash'],
        [['install', 'lodash', '--no-fund', '--no-audit'], 'pnpm add lodash'],
        [['install', 'lodash', '-S'], 'pnpm add lodash'],
        [['install', 'lodash', '--save'], 'pnpm add lodash'],
      ];

      for (const [tokens, expected] of cases) {
        const result = await registry.convert(parseArgs(tokens));
        expect.assert(result.type === 'pnpm');
        expect(result.command.toString()).toBe(expected);
      }
    });
  });
});
