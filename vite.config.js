import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { '/api': 'http://localhost:8000' },
  },
  build: {
    target: ['chrome88', 'edge88', 'firefox78', 'safari14'],
    rolldownOptions: {
      input: ['index.html', 'field-assist/index.html', 'aura/index.html', 'botuga/index.html', 'visionary/index.html', 'repair-guide/index.html'],
    },
  },
})
