import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  server: {
    port: 5174,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://localhost:8081',
        changeOrigin: true,
      },
      '/sitemap.xml': {
        target: 'http://localhost:8081',
        changeOrigin: true,
      },
      '/robots.txt': {
        target: 'http://localhost:8081',
        changeOrigin: true,
      },
      '/healthz': {
        target: 'http://localhost:8081',
        changeOrigin: true,
      },
    },
  },
  preview: {
    port: 4173,
    proxy: {
      '/api': { target: 'http://localhost:8081', changeOrigin: true },
      '/sitemap.xml': { target: 'http://localhost:8081', changeOrigin: true },
      '/robots.txt': { target: 'http://localhost:8081', changeOrigin: true },
    },
  },
})
