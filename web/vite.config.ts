import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ isSsrBuild }) => ({
  // Rutas relativas: el resultado funciona en cualquier carpeta del servidor
  base: './',
  plugins: [react()],
  ssr: { noExternal: ['primereact', '@pecuario/contratos'] },
  server: { proxy: Object.fromEntries(['/api', '/recursos'].map((r) => [r, 'http://127.0.0.1:4000'])) },
  build: isSsrBuild
    ? { copyPublicDir: false }
    : // Un solo script clásico, para que dist/index.html también abra con doble clic
      { modulePreload: false, cssCodeSplit: false, rollupOptions: { output: { format: 'iife' } } },
}));
