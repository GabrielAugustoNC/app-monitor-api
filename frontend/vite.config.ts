import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/endpoints': 'http://localhost:5000',
      '/results':   'http://localhost:5000',
      '/hubs':      { target: 'http://localhost:5000', ws: true },
    },
  },
})
