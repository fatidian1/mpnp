// @ts-ignore
import defs from '@npmcli/config/lib/definitions/definitions.js';
const PNPM_ONLY_VALUE_FLAGS = [
  'dir',
  'filter',
  'F',
  'store-dir',
  'state-dir',
  'env-file',
  'find-by',
  'allow-build',
  'new-version',
  'minimum-release-age',
  'minimum-release-age-exclude',
  'search-limit',
  'p',
  'out',
  'pack-gzip-level',
  'ignore',
  'edit-dir',
  'patches-dir',
  'save-prefix',
  'save-catalog-name',
  'npmrc-auth-file',
] as const;
const flags = new Set<string>(PNPM_ONLY_VALUE_FLAGS);
const definitions = defs as Record<string, any>;
for (const [key, def] of Object.entries(definitions)) {
  const types = Array.isArray(def.type) ? def.type : [def.type];
  if (types.includes(Boolean)) {
    continue;
  }

  flags.add(key);
  if (def.short) {
    for (const short of Array.isArray(def.short) ? def.short : [def.short]) {
      flags.add(short);
    }
  }
}

export const flagsWithArgument = Array.from(flags);
