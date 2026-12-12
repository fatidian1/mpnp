import { ConverterRegistry, parseArgs } from '@base';
import { describe, it, expect } from 'vitest';

describe('Outdated, Audit, Prune, Dedupe, List, Explain, SBOM', () => {
  const registry = ConverterRegistry.createDefault();

  it('translates inspection and maintenance commands', async () => {
    const cases: [string[], string][] = [
      [['outdated', '--long', '-g'], 'pnpm outdated --long -g'],
      [['audit', '--json'], 'pnpm audit --json'],
      [['audit', 'fix'], 'pnpm audit --fix'],
      [['audit', '--ignore', 'GHSA-xxxx-yyyy-zzzz'], 'pnpm audit --ignore=GHSA-xxxx-yyyy-zzzz'],
      [['prune', '--production'], 'pnpm prune --prod'],
      [['dedupe', '--check'], 'pnpm dedupe --check'],
      [['dedupe', '--dry-run'], 'pnpm dedupe --check'],
      [['find-dupes'], 'pnpm dedupe'],
      [['ls', '--all'], 'pnpm list --depth=Infinity'],
      [['ll'], 'pnpm list --long'],
      [['explain', 'lodash'], 'pnpm why lodash'],
      [['sbom'], 'pnpm sbom --sbom-format=spdx'],
      [['sbom', '--sbom-type=cyclonedx'], 'pnpm sbom --sbom-format=cyclonedx'],
    ];

    for (const [tokens, expected] of cases) {
      const result = await registry.convert(parseArgs(tokens));
      expect.assert(result.type === 'pnpm');
      expect(result.command.toString()).toBe(expected);
    }
  });

  it('forwards pnpm audit subcommands (deprecations, engines, signatures)', async () => {
    for (const sub of ['deprecations', 'engines', 'signatures']) {
      const result = await registry.convert(parseArgs(['audit', sub, '--json']));
      expect.assert(result.type === 'pnpm');
      expect(result.command.toString()).toBe(`pnpm audit ${sub} --json`);
    }
  });
});
