import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Relative base — the production build works on any static host
  // (Netlify, Vercel, GitHub Pages, a sub-folder, an offline USB drive…)
  // without needing to configure a root path.
  base: './',
  server: {
    port: 3000,
    open: true,
    proxy: {
      // When `npm run server` is running (port 8787), API calls go to it.
      // The app also works fully in-browser (Demo AI Engine) when it is not.
      '/api': {
        target: 'http://localhost:8787',
        changeOrigin: true,
      },
    },
  },
  build: {
    target: 'es2020',
    sourcemap: false,
  },
})
