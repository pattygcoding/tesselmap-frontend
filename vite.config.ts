import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(({ command }) => {
  // Infisical injects the shared project environment into `npm run build`; that includes the
  // backend's NODE_ENV (which is `development` in the dev-cloned prod set). Vite would otherwise
  // bake that value into `process.env.NODE_ENV` and ship React's development build, so production
  // builds always force production mode.
  if (command === 'build') process.env.NODE_ENV = 'production';

  return {
    // No `.env` files: Vite runs with `envDir: false`, so only `VITE_*` values already present in
    // the process environment reach `import.meta.env`. Infisical injects them via `npm run dev` /
    // `npm run build`; CI exports them with `Infisical/secrets-action`.
    envDir: false,
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      proxy: {
        '/api': {
          target: 'http://localhost:3001',
          changeOrigin: true,
        },
        '/healthz': {
          target: 'http://localhost:3001',
          changeOrigin: true,
        },
      },
    },
    test: {
      environment: 'jsdom',
      globals: true,
    },
  };
});

