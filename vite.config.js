import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export const rollupOptions = {
  output: {
    manualChunks(id) {
      if (id.includes('/node_modules/katex/')) return 'math'
      if (id.includes('/node_modules/@supabase/')) return 'supabase'
      if (/\/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react'
    },
  },
}

export default defineConfig({
  plugins: [react()],
  base: './',
  build: { rollupOptions },
  server: {
    watch: { ignored: ['**/.v8-check', '**/.v8-check/**'] },
    proxy: { '^/api/(suk|management|health)(/|$)': 'http://127.0.0.1:4000' },
  },
})
