import { defineConfig } from 'vite'
import { cpSync } from 'node:fs'
cpSync('node_modules/@mediapipe/tasks-vision/wasm', 'public/wasm', { recursive: true })
export default defineConfig({
  base: './',
  server: { watch: { ignored: ['**/tmp/**', '**/test-results/**'] } },
})
