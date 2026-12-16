# 5. Escalabilidad y operación

**Estado:** plan para producción, todavía sin ejecutar. No modifica infraestructura existente.

## Crecer por etapas

| Etapa | Cuándo | Qué se usa |
|---|---|---|
| A. Lanzamiento | Inicio | Un servidor; dos copias de web y API; un trabajador |
| B. Más tráfico | CPU sostenida sobre 70 % o p95 sobre 400 ms | Más copias detrás de Nginx; Redis y SQL separados |
| C. Alta disponibilidad | Si el negocio no tolera la caída de un servidor | Dos servidores y réplica de SQL Server |

La mayoría de visitas debería resolverse en la caché de Cloudflare. Kubernetes no se justifica en ninguna de estas etapas.

- **API sin estado:** las sesiones revocadas y los límites están en Redis; los archivos, en S3.
- **Balanceo:** Round Robin para la web, cuyas respuestas cuestan parecido. Least Connections para la API, que mezcla consultas rápidas y cargas lentas.
- **Punto débil:** SQL Server es único en las etapas A y B. Si cae, la web sigue con su caché, pero el panel no funciona.

## Edición de SQL Server 2022

Express es gratuita y [limita](https://download.microsoft.com/download/1/4/6/14643560-eaff-4f41-9e86-48bf66f11cd8/SQLServer_2022_Editions_datasheet.pdf) cada base a 10 GB, la memoria a 1410 MB y el procesador a 4 núcleos. Debería alcanzar para empezar, porque las imágenes no se guardan en la base. No trae programador de tareas, así que los respaldos se programan aparte. Si la empresa ya tiene licencia Standard, conviene usarla.

## Comportamiento ante fallos

| Falla | Resultado |
|---|---|
| API | La web muestra la última versión correcta |
| Redis | El contenido se lee de SQL; el acceso al panel se bloquea por seguridad; las tareas esperan |
| Almacenamiento | Las imágenes en caché siguen visibles; se detienen las cargas |
| Google | El tablero muestra el último resumen y su fecha |
| Trabajador | Las tareas quedan en cola y se reintentan |

- `GET /salud/vivo` indica que el proceso funciona; `GET /salud/listo`, que puede recibir tráfico.
- Al apagarse, cada copia deja de aceptar solicitudes, termina las pendientes y cierra conexiones.
- Toda llamada externa tiene tiempo máximo y reintentos limitados.

## Tareas en segundo plano

| Cola | Trabajo |
|---|---|
| `imagenes` | Crear AVIF y WebP en varios anchos |
| `metricas` | Traer datos diarios de Google |
| `limpieza` | Vaciar la papelera y las sesiones vencidas |

## Observación

- **Técnica:** registros JSON con Pino, identificador por solicitud, latencia p50, p95 y p99, errores, CPU, memoria y disponibilidad. Claves, cookies y tokens se ocultan.
- **Comercial:** GA4 y pedidos iniciados, en otra sección del panel.
- Prometheus y Grafana quedan preparados como opción, sin activarse en la etapa A. La disponibilidad se vigila desde fuera del servidor.

## Objetivos propuestos

| Medida | Objetivo |
|---|---|
| LCP, INP y CLS | Hasta 2,5 s, 200 ms y 0,1 |
| API pública, p95 | Hasta 200 ms con 100 usuarios simultáneos |
| Tasa de error | Menor que 0,5 % |
| Cambio publicado visible | Hasta 2 minutos |
| Pérdida máxima de datos | 1 hora |
| Recuperación del servicio | 4 horas |

Son metas, no mediciones. Se comprobarán con k6 y una prueba real de restauración.

## Entornos y entrega

| Entorno | Datos | Entrega |
|---|---|---|
| Desarrollo | De ejemplo | Local |
| Pruebas | De ejemplo, con imágenes provisionales | Automática tras pasar las pruebas |
| Producción | Reales | **Solo con aprobación manual** |

GitHub Actions ejecutará revisión de código, tipos, pruebas unitarias, integración con SQL Server real, compilación, Playwright y análisis de dependencias. Las migraciones se ejecutan como paso separado, con respaldo previo.
