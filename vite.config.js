import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    // Uncomment proxy if running both backends locally:
    // proxy: {
    //   '/api/v1/ba':  { target: 'http://localhost:8000', changeOrigin: true },
    //   '/auth':       { target: 'http://localhost:8001', changeOrigin: true },
    //   '/epics':      { target: 'http://localhost:8001', changeOrigin: true },
    //   '/tasks':      { target: 'http://localhost:8001', changeOrigin: true },
    //   '/subtasks':   { target: 'http://localhost:8001', changeOrigin: true },
    //   '/blockers':   { target: 'http://localhost:8001', changeOrigin: true },
    //   '/requirements': { target: 'http://localhost:8001', changeOrigin: true },
    //   '/traceability': { target: 'http://localhost:8001', changeOrigin: true },
    // }
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
  }
})
