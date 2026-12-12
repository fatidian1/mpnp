import { defineConfig } from 'tsdown';

import { flagsWithArgument } from '#flags';

export default defineConfig({
  deps: {
    neverBundle: ['#pkg'],
  },
  define: {
    FLAGS_WITH_ARGUMENT: JSON.stringify(flagsWithArgument),
  },
  minify: true,
  entry: ['src/index.ts', 'src/cli/*.ts'],
  inputOptions: {
    experimental: {
      importAttributes: true,
    },
    preserveEntrySignatures: 'allow-extension',
  },
  dts: {
    entry: 'src/index.ts',
  },
});
