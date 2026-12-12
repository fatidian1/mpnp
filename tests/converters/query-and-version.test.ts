import { ConverterRegistry, executeResult, parseArgs } from '@base';
import { describe, it, expect } from 'vitest';

function createBufferStdout(): { stream: NodeJS.WriteStream; read: () => string } {
  let output = '';
  return {
    stream: {
      write: (chunk: string) => {
        output += chunk;
        return true;
      },
    } as unknown as NodeJS.WriteStream,
    read: () => output,
  };
}

describe('Query, Version, Global Flags, Unsupported, and Aliases', () => {
  const registry = ConverterRegistry.createDefault();
  const silentOpts = {
    stdout: { write: () => true } as unknown as NodeJS.WriteStream,
    stderr: { write: () => true } as unknown as NodeJS.WriteStream,
    dryRun: true,
  };

  describe('npm query', () => {
    it('queries :root, package name, .prod, and .dev via @pnpm/napi', async () => {
      const rootBuf = createBufferStdout();
      const rootRes = await registry.convert(parseArgs(['query', ':root']));
      expect(rootRes.type).toBe('custom');
      expect(await executeResult(rootRes, { stdout: rootBuf.stream })).toBe(0);
      const rootItems = JSON.parse(rootBuf.read()) as { name: string }[];
      expect(rootItems[0]?.name).toBe('@fatidian1/mpnp');

      const vitestBuf = createBufferStdout();
      const vitestRes = await registry.convert(parseArgs(['query', 'vitest']));
      expect(await executeResult(vitestRes, { stdout: vitestBuf.stream })).toBe(0);
      const vitestItems = JSON.parse(vitestBuf.read()) as { name: string; dev: boolean }[];
      expect(vitestItems[0]?.name).toBe('vitest');
      expect(vitestItems[0]?.dev).toBe(true);

      const prodBuf = createBufferStdout();
      const prodRes = await registry.convert(parseArgs(['query', '.prod']));
      expect(await executeResult(prodRes, { stdout: prodBuf.stream })).toBe(0);
      const prodItems = JSON.parse(prodBuf.read()) as { name: string; dev: boolean }[];
      expect(prodItems.some((item) => item.name === '@pnpm/napi' && !item.dev)).toBe(true);
      expect(prodItems.some((item) => item.name === 'vitest')).toBe(false);
    });
  });

  describe('npm version', () => {
    it('prints JSON with real pnpm engineVersion and process.versions when called without args', async () => {
      const buf = createBufferStdout();
      const res = await registry.convert(parseArgs(['version']));
      expect(res.type).toBe('custom');
      expect(await executeResult(res, { stdout: buf.stream })).toBe(0);
      const parsed = JSON.parse(buf.read()) as Record<string, string>;
      expect(parsed['@fatidian1/mpnp']).toBeDefined();
      expect(parsed.pnpm).toMatch(/^\d+\.\d+\.\d+/);
      expect(parsed.node).toBe(process.versions.node);
    });

    it('forwards bump args and -ws/-r to pnpm version', async () => {
      const bump = await registry.convert(parseArgs(['version', 'patch', '-w', 'my-pkg']));
      expect.assert(bump.type === 'pnpm');
      expect(bump.command.toString()).toBe('pnpm version patch --filter=my-pkg');

      const recursive = await registry.convert(parseArgs(['version', '-ws']));
      expect.assert(recursive.type === 'pnpm');
      expect(recursive.command.toString()).toBe('pnpm version -r');
    });
  });

  describe('global --force, --quiet, --verbose handling', () => {
    it('strips --force/-f where pnpm rejects it and preserves/maps where supported', async () => {
      const cases: [string[], string][] = [
        [['explain', 'react-native-vector-icons', '--json', '--force'], 'pnpm why react-native-vector-icons --json'],
        [['ls', '-f', '--quiet'], 'pnpm list --loglevel=warn'],
        [['install', '-f', '--verbose'], 'pnpm install --force --loglevel=debug'],
        [['publish', '--force'], 'pnpm publish --force'],
        [['init', '-f'], 'pnpm init --yes'],
        [['version', 'patch', '--force'], 'pnpm version patch --no-git-checks'],
      ];

      for (const [tokens, expected] of cases) {
        const res = await registry.convert(parseArgs(tokens));
        expect.assert(res.type === 'pnpm');
        expect(res.command.toString()).toBe(expected);
      }
    });
  });

  describe('prefix, root, bin, unsupported fast-fail, and aliases', () => {
    it('preserves prefix, root, and bin commands', async () => {
      for (const name of ['prefix', 'root', 'bin']) {
        const res = await registry.convert(parseArgs([name]));
        expect.assert(res.type === 'pnpm');
        expect(res.command.toString()).toBe(`pnpm ${name}`);
      }
    });

    it('rejects trust, org, help-search with exit code 1', async () => {
      for (const tokens of [
        ['trust', 'github'],
        ['org', 'ls', 'myorg'],
        ['help-search', 'install'],
      ]) {
        const res = await registry.convert(parseArgs(tokens));
        expect(res.type).toBe('custom');
        expect(await executeResult(res, silentOpts)).toBe(1);
      }
    });

    it('covers all standard npm aliases', () => {
      const aliases = [
        'author',
        'home',
        'issues',
        'ln',
        'rb',
        'c',
        'u',
        'udpate',
        'dist-tags',
        'hlep',
        'isntal',
        'verison',
        'rum',
        'urn',
        'install-clean',
        'isntall-clean',
        'clean-install-test',
        'sit',
      ];
      for (const alias of aliases) {
        expect(registry.has(alias)).toBe(true);
      }
    });
  });
});
