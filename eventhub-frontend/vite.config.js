import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    // Proxy is only useful for local development
    proxy: {
      '/api': {
        target: 'http://localhost:5000', // keep for local dev
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
  define: {
    // Ensure VITE_API_URL is available in your code
    'import.meta.env.VITE_API_URL': JSON.stringify(
      process.env.VITE_API_URL || 'https://event-management-system-id11.onrender.com/api'
    ),
  },
})
