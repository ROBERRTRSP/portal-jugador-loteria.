import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 8765, // Puerto fijo poco usado para evitar conflictos con 3000, 5173, etc.
    strictPort: false,
    open: '/admin/login'
  }
})
