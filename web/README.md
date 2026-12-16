# Web pública

React 19, TypeScript, PrimeReact 10 y SCSS. Los textos, fotos, asesores y reglas se cambian en el panel; aquí está solo el diseño.

| Orden (desde esta carpeta) | Para qué |
|---|---|
| `npm run dev` | Ver los cambios de diseño mientras se editan. Usa los datos de la API si está encendida |
| `npm run build` | Compilar |
| `npm start` | Servir la web con lo publicado en el panel, en http://localhost:3000 |
| `npm test` | Comprobar asesores, mensajes y la resistencia a una caída de la API |

- `servidor.mjs` genera el HTML con los datos de la API. Guarda la última versión buena en `.cache/`: si la API se cae, la web sigue funcionando. Variables: `URL_API`, `DOMINIO`, `PUERTO_WEB` y `DIRECCION_WEB`.
- `dist/index.html` se puede abrir con doble clic. Muestra el contenido inicial, no lo publicado en el panel.
- **Cortes:** los dibujos están en `src/data/mapas.ts`. Cada zona se une por su clave con un corte del panel. Agregar un corte nuevo exige dibujar su zona.
- **PrimeReact debe quedarse en la versión 10 (MIT).** Desde la 11 exige una clave y puede ser de pago.
- Los archivos `public/img/provisional-*` son ficticios: hay que reemplazarlos o aprobarlos antes de publicar.
