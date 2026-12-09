import { defineConfig } from 'tsup'

export default defineConfig(options => ({
  entry: ['server.ts'],
  splitting: false,
  clean: true,
  sourcemap: false,
  format: ['esm'],
  outDir: 'dist-server',
  target: 'node22',
  tsconfig: 'tsconfig.server.json',
  esbuildOptions(buildOptions) {
    buildOptions.preserveSymlinks = true
  },
  minify: false,
  watch: options.watch,
}))
