import { copyFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const at = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  base: './',
  build: { target: 'esnext', chunkSizeWarningLimit: 4000 },
  resolve: { dedupe: ['three'] },
  plugins: [{
    // KTX2Loader fetches its transcoder by address, so it has to be in public/.
    name: 'basis-transcoder',
    config: () => {
      mkdirSync(at('./public/basis'), { recursive: true });
      for (const f of ['basis_transcoder.js', 'basis_transcoder.wasm']) copyFileSync(at(`./node_modules/three/examples/jsm/libs/basis/${f}`), at(`./public/basis/${f}`));
    },
  }],
});
