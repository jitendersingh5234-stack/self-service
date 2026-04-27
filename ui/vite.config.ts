import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/capabilities': {
        target: 'https://self-service-api.redpincompany.com',
        changeOrigin: true,
        secure: true,
      },
      '/generate': {
        target: 'https://self-service-api.redpincompany.com',
        changeOrigin: true,
        secure: true,
      },
      '/gitlab': {
        target: 'https://self-service-api.redpincompany.com',
        changeOrigin: true,
        secure: true,
      },
      '/argocd': {
        target: 'https://self-service-api.redpincompany.com',
        changeOrigin: true,
        secure: true,
      },
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        secure: false,
      },
    },
  },
})
