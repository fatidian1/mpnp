import { defineConfig } from 'tsdown';

export default defineConfig({
  deps: {
    neverBundle: ['#pkg'],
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
