import { ConverterRegistry, parseArgs } from '@base';
import { describe, it, expect } from 'vitest';

describe('Install, CI, Remove, Update, and Composite Converters', () => {
  const registry = ConverterRegistry.createDefault();

  describe('npm install / add', () => {
    it('translates npm install / i (no args) to pnpm install', async () => {
      for (const alias of ['install', 'i']) {
        const result = await registry.convert(parseArgs([alias]));
        expect.assert(result.type === 'pnpm');
        expect(result.command.toString()).toBe('pnpm install');
      }
    });

    it('translates npm install <pkg> and flags to pnpm add', async () => {
      const cases: [string[], string][] = [
        [['install', 'lodash'], 'pnpm add lodash'],
        [['i', 'lodash', 'axios', '--save-dev'], 'pnpm add lodash axios -D'],
        [['i', 'lodash', '-D', '--save-exact'], 'pnpm add lodash -D -E'],
        [['install', 'canvas', '--save-optional'], 'pnpm add canvas -O'],
        [['i', 'lodash', '-w', 'frontend'], 'pnpm add lodash --filter=frontend'],
        [['install', '-ws'], 'pnpm install -r'],
        [['install', '--package-lock-only'], 'pnpm install --lockfile-only'],
        [['install', 'react', '--legacy-peer-deps'], 'pnpm add react --no-strict-peer-dependencies'],
        [['install', '--omit=dev'], 'pnpm install --prod'],
        [['install', '--production'], 'pnpm install --prod'],
        [['install', '--cache', '/tmp/custom-cache'], 'pnpm install --cache-dir=/tmp/custom-cache'],
        [['install', '--env-file', '.env.local'], 'pnpm install --env-file=.env.local'],
      ];

      for (const [tokens, expected] of cases) {
        const result = await registry.convert(parseArgs(tokens));
        expect.assert(result.type === 'pnpm');
        expect(result.command.toString()).toBe(expected);
      }
    });

    it('forwards pnpm 12.26–12.29 tool protocols and dependency filters', async () => {
      const cases: [string[], string][] = [
        [['i', '-D', 'gh@aqua:cli/cli'], 'pnpm add -D gh@aqua:cli/cli'],
        [['install', '-g', 'crate:ripgrep@14'], 'pnpm add -g crate:ripgrep@14'],
        [['i', '-D', 'my-tool@gh-release:owner/repo'], 'pnpm add -D my-tool@gh-release:owner/repo'],
        [['i', '-D', 'rustup@tool:*'], 'pnpm add -D rustup@tool:*'],
        [['install', '--filter', '.>eslint'], 'pnpm install --filter=.>eslint'],
        [['install', '-w', 'app>:prod'], 'pnpm install --filter=app>:prod'],
      ];

      for (const [tokens, expected] of cases) {
        const result = await registry.convert(parseArgs(tokens));
        expect.assert(result.type === 'pnpm');
        expect(result.command.toString()).toBe(expected);
      }
    });
  });

  describe('npm ci, uninstall, update', () => {
    it('translates npm ci and flags to pnpm ci', async () => {
      const plain = await registry.convert(parseArgs(['ci']));
      expect.assert(plain.type === 'pnpm');
      expect(plain.command.toString()).toBe('pnpm ci');

      const filtered = await registry.convert(parseArgs(['ci', '--omit=dev', '-w', 'api']));
      expect.assert(filtered.type === 'pnpm');
      expect(filtered.command.toString()).toBe('pnpm ci --prod --filter=api');
    });

    it('translates npm uninstall / rm / standalone unlink', async () => {
      const un = await registry.convert(parseArgs(['uninstall', 'lodash']));
      expect.assert(un.type === 'pnpm');
      expect(un.command.toString()).toBe('pnpm remove lodash');

      const rm = await registry.convert(parseArgs(['rm', 'jest', '-D']));
      expect.assert(rm.type === 'pnpm');
      expect(rm.command.toString()).toBe('pnpm remove jest -D');

      const unlink = await registry.convert(parseArgs(['unlink']));
      expect.assert(unlink.type === 'pnpm');
      expect(unlink.command.toString()).toBe('pnpm unlink');
    });

    it('translates npm update / up', async () => {
      const plain = await registry.convert(parseArgs(['update']));
      expect.assert(plain.type === 'pnpm');
      expect(plain.command.toString()).toBe('pnpm update');

      const scoped = await registry.convert(parseArgs(['up', 'lodash', '-w', 'web']));
      expect.assert(scoped.type === 'pnpm');
      expect(scoped.command.toString()).toBe('pnpm update lodash --filter=web');
    });
  });

  describe('npm install-test & install-ci-test', () => {
    it('translates install-test without packages to pnpm install-test', async () => {
      const result = await registry.convert(parseArgs(['install-test']));
      expect.assert(result.type === 'pnpm');
      expect(result.command.toString()).toBe('pnpm install-test');
    });

    it('translates install-test with packages and install-ci-test to composite handlers', async () => {
      const itRes = await registry.convert(parseArgs(['install-test', 'lodash', '-D']));
      expect.assert(itRes.type === 'custom');
      expect(itRes.description).toContain('Run pnpm add for packages followed by pnpm test');

      expect((await registry.convert(parseArgs(['it', 'axios']))).type).toBe('custom');

      const citRes = await registry.convert(parseArgs(['install-ci-test']));
      expect.assert(citRes.type === 'custom');
      expect(citRes.description).toContain('Run pnpm ci followed by pnpm test');

      expect((await registry.convert(parseArgs(['cit']))).type).toBe('custom');
    });
  });
});
