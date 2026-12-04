import { PackageManager } from '../types/index.js';
import { CommandParam } from './param.js';
import type { ConverterRegistry } from './registry.js';
import { handleInstall } from '../converters/install.js';
import { handleCache } from '../converters/cache.js';
import { handleInit } from '../converters/init.js';
import { handlePatch } from '../converters/patch.js';
import { handleApproveBuilds } from '../converters/approve-builds.js';
import { handleDiff } from '../converters/diff.js';
import { handleExec } from '../converters/exec.js';
import { handleExplore } from '../converters/explore.js';
import { handleInstallCiTest, handleInstallTest } from '../converters/composite.js';
import { handleUnsupported } from '../converters/unsupported.js';
import { handleVersion } from '../converters/version.js';
import { handleQuery } from '../converters/query.js';

export function configureDefaultRegistry(registry: ConverterRegistry): ConverterRegistry {
  // === GLOBAL FLAGS ===
  registry
    .flag(['workspace', 'w'], (val) => (val !== undefined ? `--filter=${val}` : '--filter'))
    .flag(['workspaces', 'ws'], () => '-r')
    .flag('prefix', (val) => (val !== undefined ? `-C=${val}` : '-C'))
    .flag('package-lock-only', () => '--lockfile-only')
    .flag('legacy-peer-deps', () => '--no-strict-peer-dependencies')
    .flag('production', () => '--prod')
    .flag('omit', (val) =>
      val === 'dev' ? '--prod' : val === 'optional' ? '--no-optional' : val !== undefined ? `--omit=${val}` : '--omit'
    )
    .flag('save-exact', () => '-E')
    .flag('save-dev', () => '-D')
    .flag('save-optional', () => '-O')
    .flag('searchlimit', (val) => (val !== undefined ? `--search-limit=${val}` : '--search-limit'))
    .flag('cache', (val) => (val !== undefined ? `--cache-dir=${val}` : '--cache-dir'))
    .flag(['quiet', 'q'], () => '--loglevel=warn')
    .flag('verbose', () => '--loglevel=debug')
    .dropFlag(
      'save',
      'S',
      'no-update-notifier',
      'update-notifier',
      'no-fund',
      'fund',
      'no-audit',
      'audit',
      'no-description',
      'description',
      'force',
      'f'
    );

  // === 1:1 PASSTHROUGH & ALIAS COMMANDS ===
  registry.passthrough('outdated', 'prune', 'pkg', 'edit', 'pack');
  registry.command(['update', 'up', 'upgrade', 'u', 'udpate'], 'update');
  registry.command(['why', 'explain'], 'why');
  registry.command(['view', 'info', 'show', 'v'], 'view');
  registry.command(['search', 's', 'se', 'find'], 'search');
  registry.command(['owner', 'author'], 'owner');
  registry.command(['docs', 'home'], 'docs');
  registry.command(['bugs', 'issues'], 'bugs');
  registry.command(['rebuild', 'rb'], 'rebuild');
  registry.command(['config', 'c'], 'config');
  registry.command(['dist-tag', 'dist-tags'], 'dist-tag');
  registry.command(['help', 'hlep'], 'help');

  // === COMMAND-SCOPED FLAGS & HANDLERS ===
  registry.command(['dedupe', 'find-dupes', 'ddp'], 'dedupe').flag('dry-run', () => '--check');

  registry
    .command(['ci', 'clean-install', 'ic', 'install-clean', 'isntall-clean'], 'ci')
    .flag(['force', 'f'], () => '--force')
    .handle((cmd, _ctx, translate) => {
      const params = translate(cmd);
      return {
        type: 'pnpm',
        command: cmd.withPM(PackageManager.PNPM).withName('ci').withParams(params),
      };
    });

  registry
    .command(['list', 'ls', 'll', 'la'], 'list')
    .flag(['all', 'a'], () => '--depth=Infinity')
    .handle((cmd, _ctx, translate) => {
      const isLongFormat = cmd.name === 'll' || cmd.name === 'la' || cmd.hasFlag('long', 'l');
      let params = translate(cmd);
      if (isLongFormat && !params.some((p) => p.matchesName('long'))) {
        params = [...params, CommandParam.longFlag('long')];
      }
      return {
        type: 'pnpm',
        command: cmd.withPM(PackageManager.PNPM).withName('list').withParams(params),
      };
    });

  registry.command(['link', 'ln'], 'link').handle((cmd, _ctx, translate) => {
    const positionals = cmd.getPositionals();
    const params = translate(cmd);
    if (positionals.length === 0 && !cmd.hasFlag('global', 'g')) {
      params.push(CommandParam.longFlag('global'));
    }
    return {
      type: 'pnpm',
      command: cmd.withPM(PackageManager.PNPM).withName('link').withParams(params),
    };
  });

  registry.command(['uninstall', 'unlink', 'remove', 'rm', 'r', 'un'], 'remove').handle((cmd, _ctx, translate) => {
    const positionals = cmd.getPositionals();
    if (cmd.name === 'unlink' && positionals.length === 0) {
      return {
        type: 'pnpm',
        command: cmd.withPM(PackageManager.PNPM).withName('unlink').withParams(translate(cmd)),
      };
    }
    return {
      type: 'pnpm',
      command: cmd.withPM(PackageManager.PNPM).withName('remove').withParams(translate(cmd)),
    };
  });

  // Fixed prefix bug: prefix exists in pnpm and points to project root!
  registry.command(['root', 'prefix', 'bin']).handle((cmd, _ctx, translate) => {
    return {
      type: 'pnpm',
      command: cmd.withPM(PackageManager.PNPM).withName(cmd.name).withParams(translate(cmd)),
    };
  });

  registry
    .command(['run', 'run-script', 'rum', 'urn', 'test', 't', 'tst', 'start', 'stop', 'restart'])
    .handle((cmd, _ctx, translate) => {
      let targetName = cmd.name;
      if (targetName === 'run-script' || targetName === 'rum' || targetName === 'urn') {
        targetName = 'run';
      } else if (targetName === 't' || targetName === 'tst') {
        targetName = 'test';
      }
      return {
        type: 'pnpm',
        command: cmd.withPM(PackageManager.PNPM).withName(targetName).withParams(translate(cmd)),
      };
    });

  registry.command(['audit'], 'audit').handle((cmd, _ctx, translate) => {
    const positionals = cmd.getPositionals();
    const hasFix = positionals.includes('fix');
    const filteredParams = cmd.params.filter((p) => !(p.isPositional && p.raw === 'fix'));
    const params = translate(cmd.withParams(filteredParams));
    if (hasFix && !params.some((p) => p.matchesName('fix'))) {
      params.push(CommandParam.longFlag('fix'));
    }
    return {
      type: 'pnpm',
      command: cmd.withPM(PackageManager.PNPM).withName('audit').withParams(params),
    };
  });

  // SBOM converter ensuring required format flag
  registry.command(['sbom'], 'sbom').handle((cmd, _ctx, translate) => {
    let params = translate(cmd);
    const sbomTypeFlag = cmd.getFlagValue('sbom-type');
    const hasFormat = params.some((p) => p.matchesName('sbom-format'));

    if (!hasFormat) {
      const format = sbomTypeFlag === 'cyclonedx' ? 'cyclonedx' : 'spdx';
      params = params.filter((p) => !p.matchesName('sbom-type'));
      params.push(CommandParam.longFlag('sbom-format', format));
    }
    return {
      type: 'pnpm',
      command: cmd.withPM(PackageManager.PNPM).withName('sbom').withParams(params),
    };
  });

  // === COMPLEX DOMAIN COMMANDS ===
  registry
    .command(['install', 'i', 'add', 'isntall', 'isntal', 'in', 'ins', 'inst', 'insta', 'instal', 'isnt', 'isnta'])
    .flag(['force', 'f'], () => '--force')
    .handle(handleInstall);

  registry.command(['cache']).handle(handleCache);
  registry
    .command(['init', 'create', 'innit'])
    .flag(['force', 'f'], () => '--yes')
    .handle(handleInit);
  registry.command(['patch', 'patch-commit']).handle(handlePatch);
  registry
    .command(['approve-scripts', 'deny-scripts', 'approve-builds', 'install-scripts'])
    .handle(handleApproveBuilds);
  registry.command(['publish']).flag(['force', 'f'], () => '--force');
  registry.command(['unpublish']).flag(['force', 'f'], () => '--force');

  // === NEW SPECS & EXTENDED NPM COMMANDS ===
  registry.command(['diff']).handle(handleDiff);
  registry.command(['exec', 'x']).handle(handleExec);
  registry.command(['explore']).handle(handleExplore);
  registry
    .command(['install-ci-test', 'cit', 'clean-install-test', 'sit'])
    .flag(['force', 'f'], () => '--force')
    .handle(handleInstallCiTest);
  registry
    .command(['install-test', 'it'])
    .flag(['force', 'f'], () => '--force')
    .handle(handleInstallTest);
  registry
    .command(['version', 'verison'])
    .flag(['force', 'f'], () => '--no-git-checks')
    .handle(handleVersion);
  registry.command(['query']).handle(handleQuery);

  // === EXPLICIT FAST-FAIL UNSUPPORTED COMMANDS ===
  registry.command(['trust', 'org', 'ogr', 'help-search']).handle(handleUnsupported);

  return registry;
}
