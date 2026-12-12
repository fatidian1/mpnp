import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import pnpmNapi from '@pnpm/napi';

import type { Command } from '@/core/command';
import type { ConversionContext, ConversionResult, ExecutionContext } from '@/types';

interface QueryItem {
  name: string;
  version: string;
  location: string;
  path: string;
  realpath: string;
  dev: boolean;
  [key: string]: unknown;
}

interface LockfileData {
  importers?: Record<string, unknown>;
  packages?: Record<string, unknown>;
}

async function readJsonSafe(filePath: string): Promise<Record<string, unknown> | null> {
  try {
    return JSON.parse(await readFile(filePath, 'utf8')) as Record<string, unknown>;
  } catch {
    return null;
  }
}

async function resolveTargetImporters(cwd: string, allImporters: string[], filters: string[]): Promise<string[]> {
  if (filters.length === 0) {
    return allImporters;
  }

  const normalized = filters.map((f) => f.replace(/^\.\//, ''));
  const checks = await Promise.all(
    allImporters.map(async (id) => {
      if (normalized.includes(id)) {
        return id;
      }
      const pkg = await readJsonSafe(resolve(cwd, id, 'package.json'));
      return typeof pkg?.name === 'string' && filters.includes(pkg.name) ? id : null;
    })
  );

  return checks.filter((id): id is string => id !== null);
}

function filterItems(items: QueryItem[], selector: string, rootItem: QueryItem | null): QueryItem[] {
  if (selector === '.dev') {
    return items.filter((i) => i.dev);
  }
  if (selector === '.prod') {
    return items.filter((i) => !i.dev && i !== rootItem);
  }
  if (selector.startsWith('[name=') && selector.endsWith(']')) {
    const expectedName = selector.slice(6, -1).replace(/['"]/g, '');
    return items.filter((i) => i.name === expectedName);
  }
  if (selector !== '*' && selector !== '') {
    return items.filter((i) => i.name === selector);
  }
  return items;
}

export function handleQuery(command: Command, _ctx: ConversionContext): ConversionResult {
  const positionals = command.getPositionals();
  const selector = positionals[0] || '*';
  const filters = command.params
    .filter((p) => p.isFlag && p.matchesName('workspace', 'w', 'filter', 'F') && p.value)
    .map((p) => p.value!);

  return {
    type: 'custom',
    description: `Query dependency tree for ${selector} via @pnpm/napi`,
    handler: async (execCtx: ExecutionContext) => {
      const rootPkg = await readJsonSafe(resolve(execCtx.cwd, 'package.json'));
      const rootItem: QueryItem | null =
        rootPkg && typeof rootPkg.name === 'string'
          ? {
              ...rootPkg,
              name: rootPkg.name,
              version: typeof rootPkg.version === 'string' ? rootPkg.version : '0.0.0',
              location: '',
              path: execCtx.cwd,
              realpath: execCtx.cwd,
              dev: false,
            }
          : null;

      if (selector === ':root') {
        const out = rootItem ? [rootItem] : [];
        if (execCtx.dryRun) {
          execCtx.stdout.write(`[mpnp dry-run] query :root\n`);
          return 0;
        }
        execCtx.stdout.write(JSON.stringify(out, null, 2) + '\n');
        return 0;
      }

      const lock = await pnpmNapi.readLockfile<LockfileData>({ dir: execCtx.cwd });
      const items: QueryItem[] = [];

      if (rootItem && (selector === '*' || selector === '')) {
        items.push(rootItem);
      }

      if (lock?.packages) {
        const allImporters = Object.keys(lock.importers ?? {});
        const targetImporters = await resolveTargetImporters(execCtx.cwd, allImporters, filters);

        const scopedLock =
          targetImporters.length > 0 && targetImporters.length < allImporters.length
            ? pnpmNapi.filterLockfileByImporters(lock, targetImporters)
            : lock;
        const prodPackages =
          targetImporters.length > 0
            ? (pnpmNapi.filterLockfileByImporters(lock, targetImporters, { includeDevDependencies: false }).packages ??
              {})
            : {};

        for (const key of Object.keys(scopedLock.packages ?? {})) {
          const lastAt = key.lastIndexOf('@');
          if (lastAt <= 0) {
            continue;
          }

          const name = key.slice(0, lastAt);
          const version = key.slice(lastAt + 1).replace(/^(?:tool|runtime):/, '');

          items.push({
            name,
            version,
            location: `node_modules/${name}`,
            path: resolve(execCtx.cwd, 'node_modules', name),
            realpath: resolve(execCtx.cwd, 'node_modules', name),
            dev: !Object.hasOwn(prodPackages, key),
          });
        }
      }

      const results = filterItems(items, selector, rootItem);

      if (execCtx.dryRun) {
        execCtx.stdout.write(`[mpnp dry-run] query ${selector} -> ${results.length} items\n`);
        return 0;
      }

      execCtx.stdout.write(JSON.stringify(results, null, 2) + '\n');
      return 0;
    },
  };
}
