import { defineConfig, type UserConfig } from 'tsdown';
const common: UserConfig = {
  deps: {
    neverBundle: ['@pnpm/napi'],
  },
  platform: 'node',
  format: 'esm',
  target: 'node22',
  minify: true,
};
export default defineConfig([
  {
    ...common,
    entry: {
      index: 'src/index.ts',
    },
    dts: true,
    sourcemap: true,
  },
  {
    ...common,
    entry: {
      'bin/*': 'src/cli/*.ts',
    },
    dts: false,
    banner: '#!/usr/bin/env node\n',
  },
]);
