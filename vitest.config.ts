import { defineConfig } from 'vitest/config';

import { flagsWithArgument } from '#flags';

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  define: {
    FLAGS_WITH_ARGUMENT: JSON.stringify(flagsWithArgument),
  },
  test: {
    environment: 'node',
  },
});
