import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  publicDir: 'public',
  build: {
    outDir: 'build',
    assetsDir: 'assets',
    emptyOutDir: true
  },
  server: {
    port: 3001,
    open: true
  }
})
