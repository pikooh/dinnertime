import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'

export default defineConfig({
  // Relative paths, so the build works under /dinnertime/ on GitHub Pages or anywhere else.
  base: './',
  plugins: [svelte()],
})
