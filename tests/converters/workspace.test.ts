import { ConverterRegistry, parseArgs } from '@base';
import { describe, it, expect } from 'vitest';

describe('Init, Pkg, Link, Run, Cache, Config Converters', () => {
  const registry = ConverterRegistry.createDefault();

  describe('npm init', () => {
    it('translates npm init without args to pnpm init', async () => {
      const result = await registry.convert(parseArgs(['init']));
      expect.assert(result.type === 'pnpm');
      expect(result.command.toString()).toBe('pnpm init');
    });

    it('translates npm init with initializer to pnpm create', async () => {
      const result = await registry.convert(parseArgs(['init', '@vitejs/app', 'my-app']));
      expect.assert(result.type === 'pnpm');
      expect(result.command.toString()).toBe('pnpm create @vitejs/app my-app');
    });

    it('attaches postAction when --scope is provided', async () => {
      const result = await registry.convert(parseArgs(['init', '--scope=myorg']));
      expect.assert(result.type === 'pnpm');
      expect(result.command.toString()).toBe('pnpm init');
      expect(result.postActions?.[0].description).toBe('Set package.json scope to @myorg');
    });
  });

  describe('npm pkg & config', () => {
    it('translates npm pkg get and set', async () => {
      const getRes = await registry.convert(parseArgs(['pkg', 'get', 'scripts.build']));
      expect.assert(getRes.type === 'pnpm');
      expect(getRes.command.toString()).toBe('pnpm pkg get scripts.build');

      const setRes = await registry.convert(parseArgs(['pkg', 'set', 'name=foo']));
      expect.assert(setRes.type === 'pnpm');
      expect(setRes.command.toString()).toBe('pnpm pkg set name=foo');
    });

    it('passes through config set with dotted keys', async () => {
      const res = await registry.convert(
        parseArgs(['config', 'set', '-g', 'globalPackagesConfig.virtualStoreType', 'project'])
      );
      expect.assert(res.type === 'pnpm');
      expect(res.command.toString()).toBe('pnpm config set -g globalPackagesConfig.virtualStoreType project');
    });
  });

  describe('npm link', () => {
    it('translates npm link (no args) to pnpm link --global', async () => {
      const result = await registry.convert(parseArgs(['link']));
      expect.assert(result.type === 'pnpm');
      expect(result.command.toString()).toBe('pnpm link --global');
    });

    it('translates npm link <pkg> and --hard to pnpm link', async () => {
      const basic = await registry.convert(parseArgs(['link', 'my-package']));
      expect.assert(basic.type === 'pnpm');
      expect(basic.command.toString()).toBe('pnpm link my-package');

      const hard = await registry.convert(parseArgs(['link', '../local-pkg', '--hard']));
      expect.assert(hard.type === 'pnpm');
      expect(hard.command.toString()).toBe('pnpm link ../local-pkg --hard');
    });
  });

  describe('npm run & lifecycle', () => {
    it('translates npm run, test, t, start', async () => {
      const cases: [string[], string][] = [
        [['run', 'build'], 'pnpm run build'],
        [['test'], 'pnpm test'],
        [['t'], 'pnpm test'],
        [['start'], 'pnpm start'],
      ];

      for (const [tokens, expected] of cases) {
        const res = await registry.convert(parseArgs(tokens));
        expect.assert(res.type === 'pnpm');
        expect(res.command.toString()).toBe(expected);
      }
    });
  });

  describe('npm cache', () => {
    it('translates npm cache clean, add, ls to pnpm store', async () => {
      const cases: [string[], string][] = [
        [['cache', 'clean'], 'pnpm store prune'],
        [['cache', 'add', 'lodash-4.17.21.tgz'], 'pnpm store add lodash-4.17.21.tgz'],
        [['cache', 'ls'], 'pnpm store status'],
      ];

      for (const [tokens, expected] of cases) {
        const res = await registry.convert(parseArgs(tokens));
        expect.assert(res.type === 'pnpm');
        expect(res.command.toString()).toBe(expected);
      }
    });
  });
});
