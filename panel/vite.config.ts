import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    react(),
    // El tema de PrimeReact trae su propia letra, que aquí no se usa (700 KB)
    { name: 'tema-sin-letra', enforce: 'pre', transform: (codigo, id) => (id.includes('primereact/resources/themes') ? codigo.replace(/@font-face\s*\{[^}]*\}/g, '') : undefined) },
  ],
  // La vista previa dibuja la web real, que usa su logo y sus iconos
  publicDir: '../web/public',
  build: { rollupOptions: { input: ['index.html', 'vista-previa.html'] }, chunkSizeWarningLimit: 900 },
  // Para editar el panel: ORIGEN_PANEL=http://localhost:5174 en api/.env
  server: { port: 5174, strictPort: true, proxy: Object.fromEntries(['/api', '/recursos'].map((r) => [r, 'http://127.0.0.1:4000'])) },
});
