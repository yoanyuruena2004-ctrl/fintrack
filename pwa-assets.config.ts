import {
  defineConfig,
  minimal2023Preset as preset,
} from '@vite-pwa/assets-generator/config'

/**
 * Genera todos los iconos PWA + apple-touch-icon + favicons desde el SVG master.
 * Comando: `npm run generate-pwa-assets`
 *
 * Output (en /public):
 *   - favicon.ico
 *   - apple-touch-icon-180x180.png
 *   - pwa-64x64.png
 *   - pwa-192x192.png
 *   - pwa-512x512.png
 *   - maskable-icon-512x512.png
 */
export default defineConfig({
  preset,
  images: ['public/logo.svg'],
})
