import { describe, it, expect } from 'vitest';
import { parseArgs } from '../src/core/parser.js';
import { ConverterRegistry } from '../src/core/registry.js';
import { executeResult } from '../src/core/executor.js';

describe('pnpm 12.23–12.26 Compatibility', () => {
  const registry = ConverterRegistry.createDefault();

  it('forwards translated flags in npm exec (dlx path) while stripping npm-only flags', async () => {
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

  it('forwards aqua: and crate: package specifiers on install and global add', async () => {
    const aquaCmd = parseArgs(['i', '-D', 'gh@aqua:cli/cli']);
    const aquaRes = await registry.convert(aquaCmd);
    expect(aquaRes.type).toBe('pnpm');
    if (aquaRes.type === 'pnpm') {
      expect(aquaRes.command.toString()).toBe('pnpm add -D gh@aqua:cli/cli');
    }

    const crateCmd = parseArgs(['install', '-g', 'crate:ripgrep@14']);
    const crateRes = await registry.convert(crateCmd);
    expect(crateRes.type).toBe('pnpm');
    if (crateRes.type === 'pnpm') {
      expect(crateRes.command.toString()).toBe('pnpm add -g crate:ripgrep@14');
    }
  });

  it('passes through link --hard, approve, and config set dotted keys', async () => {
    const linkCmd = parseArgs(['link', '../local-pkg', '--hard']);
    const linkRes = await registry.convert(linkCmd);
    expect(linkRes.type).toBe('pnpm');
    if (linkRes.type === 'pnpm') {
      expect(linkRes.command.toString()).toBe('pnpm link ../local-pkg --hard');
    }

    const approveCmd = parseArgs(['approve', '-g', 'esbuild']);
    const approveRes = await registry.convert(approveCmd);
    expect(approveRes.type).toBe('pnpm');
    if (approveRes.type === 'pnpm') {
      expect(approveRes.command.toString()).toBe('pnpm approve -g esbuild');
    }

    const configCmd = parseArgs(['config', 'set', '-g', 'globalPackagesConfig.virtualStoreType', 'project']);
    const configRes = await registry.convert(configCmd);
    expect(configRes.type).toBe('pnpm');
    if (configRes.type === 'pnpm') {
      expect(configRes.command.toString()).toBe('pnpm config set -g globalPackagesConfig.virtualStoreType project');
    }
  });

  it('drops --force/-f on unsupported commands like explain/why/list/outdated while keeping it where pnpm supports it', async () => {
    const explainCmd = parseArgs(['explain', 'react-native-vector-icons', '--json', '--force']);
    const explainRes = await registry.convert(explainCmd);
    expect(explainRes.type).toBe('pnpm');
    if (explainRes.type === 'pnpm') {
      expect(explainRes.command.toString()).toBe('pnpm why react-native-vector-icons --json');
    }

    const lsCmd = parseArgs(['ls', '-f', '--quiet']);
    const lsRes = await registry.convert(lsCmd);
    expect(lsRes.type).toBe('pnpm');
    if (lsRes.type === 'pnpm') {
      expect(lsRes.command.toString()).toBe('pnpm list --loglevel=warn');
    }

    const installCmd = parseArgs(['install', '-f', '--verbose']);
    const installRes = await registry.convert(installCmd);
    expect(installRes.type).toBe('pnpm');
    if (installRes.type === 'pnpm') {
      expect(installRes.command.toString()).toBe('pnpm install --force --loglevel=debug');
    }

    const publishCmd = parseArgs(['publish', '--force']);
    const publishRes = await registry.convert(publishCmd);
    expect(publishRes.type).toBe('pnpm');
    if (publishRes.type === 'pnpm') {
      expect(publishRes.command.toString()).toBe('pnpm publish --force');
    }

    const initCmd = parseArgs(['init', '-f']);
    const initRes = await registry.convert(initCmd);
    expect(initRes.type).toBe('pnpm');
    if (initRes.type === 'pnpm') {
      expect(initRes.command.toString()).toBe('pnpm init --yes');
    }

    const versionCmd = parseArgs(['version', 'patch', '--force']);
    const versionRes = await registry.convert(versionCmd);
    expect(versionRes.type).toBe('pnpm');
    if (versionRes.type === 'pnpm') {
      expect(versionRes.command.toString()).toBe('pnpm version patch --no-git-checks');
    }
  });
});
