import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  build: {
    // three.js is ~530 KB and is loaded lazily after first paint, so the default 500 KB warning is expected
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        // vendor code in its own long-cacheable chunks
        manualChunks(id) {
          if (id.includes('node_modules/three')) return 'three'
          if (id.includes('node_modules/gsap')) return 'gsap'
          if (id.includes('node_modules/react')) return 'react'
        },
      },
    },
  },
})
