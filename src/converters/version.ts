import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import pnpmNapi from '@pnpm/napi';

import type { Command } from '@/core/command';
import type { CommandParam } from '@/core/param';
import { PackageManager } from '@/types';
import type { ConversionContext, ConversionResult, ExecutionContext } from '@/types';

export function handleVersion(
  command: Command,
  _ctx: ConversionContext,
  translate: (cmd: Command) => CommandParam[]
): ConversionResult {
  const positionals = command.getPositionals();
  const isRecursive = command.hasFlag('recursive', 'r', 'workspaces', 'ws');

  if (positionals.length === 0 && !isRecursive) {
    return {
      type: 'custom',
      description: 'Display project and environment versions JSON',
      handler: async (execCtx: ExecutionContext) => {
        const pkgEntry: Record<string, string> = {};
        try {
          const raw = await readFile(resolve(execCtx.cwd, 'package.json'), 'utf8');
          const parsed = JSON.parse(raw) as { name?: string; version?: string };
          if (parsed.name && parsed.version) {
            pkgEntry[parsed.name] = parsed.version;
          }
        } catch {
          // No package.json in cwd; omit project entry just like npm
        }

        const versionsObj: Record<string, string | undefined> = {
          ...pkgEntry,
          pnpm: pnpmNapi.engineVersion(),
          ...process.versions,
        };

        if (execCtx.dryRun) {
          execCtx.stdout.write(`[mpnp dry-run] print versions: ${JSON.stringify(versionsObj)}\n`);
          return 0;
        }

        execCtx.stdout.write(JSON.stringify(versionsObj, null, 2) + '\n');
        return 0;
      },
    };
  }

  return {
    type: 'pnpm',
    command: command.withPM(PackageManager.PNPM).withName('version').withParams(translate(command)),
  };
}
