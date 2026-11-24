/** Genera los iconos PNG de la PWA a partir de public/favicon.svg (npm run icons). */
import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config';

export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, resizeOptions: { background: '#0B0D12' } },
    apple: { ...minimal2023Preset.apple, resizeOptions: { background: '#0B0D12' } },
  },
  images: ['public/favicon.svg'],
});
