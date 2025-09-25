import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Load environment variables from .env and .env.production automatically

export default defineConfig(({ mode }) => {
  return {
    plugins: [react()],
    server: {
      port: 3000,
      proxy: mode === 'development' ? {
        '/api': {
          target: 'http://localhost:5000',
          changeOrigin: true,
          secure: false,
        },
      } : undefined,
    },
    build: {
      outDir: 'dist',
      sourcemap: true,
    },
    define: {
      // Optionally make the API URL available globally if needed
      'process.env.VITE_API_URL': JSON.stringify(process.env.VITE_API_URL),
    },
  }
})
