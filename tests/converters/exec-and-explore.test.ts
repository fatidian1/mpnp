import { ConverterRegistry, executeResult, parseArgs } from '@base';
import { describe, it, expect } from 'vitest';

describe('Exec, Explore, and Diff Converters', () => {
  const registry = ConverterRegistry.createDefault();
  const silentOpts = {
    stdout: { write: () => true } as unknown as NodeJS.WriteStream,
    stderr: { write: () => true } as unknown as NodeJS.WriteStream,
    dryRun: true,
  };

  describe('npm diff -> git diff', () => {
    it('translates npm diff and its flags to git diff', async () => {
      const base = await registry.convert(parseArgs(['diff']));
      expect.assert(base.type === 'custom');
      expect(base.description).toContain('git diff');

      const nameOnly = await registry.convert(parseArgs(['diff', '--diff-name-only']));
      expect.assert(nameOnly.type === 'custom');
      expect(nameOnly.description).toBe('git diff --name-only');

      const ref = await registry.convert(parseArgs(['diff', '--diff=HEAD~1']));
      expect.assert(ref.type === 'custom');
      expect(ref.description).toBe('git diff HEAD~1');
    });
  });

  describe('npm exec / x', () => {
    it('translates exec and x to custom handler', async () => {
      expect((await registry.convert(parseArgs(['exec', 'cowsay', 'hello']))).type).toBe('custom');
      expect((await registry.convert(parseArgs(['x', 'vitest']))).type).toBe('custom');
    });

    it('forwards translated flags to pnpm dlx while stripping npm-only flags', async () => {
      let output = '';
      const mockStdout = {
        write: (chunk: string) => {
          output += chunk;
          return true;
        },
      } as unknown as NodeJS.WriteStream;

      const cmd = parseArgs([
        'exec',
        '--allow-build',
        'esbuild',
        '-w',
        'web',
        '-p',
        'cowsay',
        '--no-fund',
        'cowsay',
        'hello',
      ]);
      const result = await registry.convert(cmd);
      expect(result.type).toBe('custom');
      const code = await executeResult(result, { stdout: mockStdout, dryRun: true });
      expect(code).toBe(0);
      expect(output.trim()).toBe(
        '[mpnp dry-run] pnpm dlx --allow-build=esbuild --filter=web --package cowsay cowsay hello'
      );
    });
  });

  describe('npm explore', () => {
    it('translates npm explore <pkg> and fails when package name is omitted', async () => {
      const ok = await registry.convert(parseArgs(['explore', 'vitest']));
      expect.assert(ok.type === 'custom');
      expect(ok.description).toContain('Explore package vitest');

      const missing = await registry.convert(parseArgs(['explore']));
      expect(missing.type).toBe('custom');
      expect(await executeResult(missing, silentOpts)).toBe(1);
    });
  });
});
