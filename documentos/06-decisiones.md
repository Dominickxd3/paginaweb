# 6. Decisiones de arquitectura (ADR)

Aceptadas el 16/12/2026, al pedir la implementación. Las ADR-12 a ADR-16 registran lo que cambió al construir y reemplazan a las anteriores donde se contradicen.

## ADR-01. Monolito modular

**Contexto:** un solo negocio y un equipo de mantenimiento todavía por definir.
**Decisión:** una API dividida por dominios y un trabajador que comparte su código.
**Consecuencia:** despliegue y transacciones sencillos. Un módulo podrá separarse si algún día hace falta.

## ADR-02. HTML desde el servidor para la web pública

**Contexto:** el contenido debe cambiar sin recompilar, y Google y WhatsApp deben leerlo.
**Decisión:** la web se genera en el servidor con React y se guarda en caché. El panel es una aplicación estática.
**Consecuencia:** requiere un proceso Node más. Con una web generada solo en el navegador, WhatsApp no mostraría el título ni la imagen actuales al compartir el enlace.

## ADR-03. Versiones en JSON con relaciones reales

**Contexto:** once tipos de contenido necesitan borrador, historial y restauración.
**Decisión:** una tabla común de versiones, validada por esquema, con claves foráneas para imágenes y enlaces.
**Alternativa descartada:** una tabla y un historial por cada tipo, con la misma lógica repetida once veces.
**Consecuencia:** los informes SQL sobre campos internos son menos directos.

## ADR-04. TypeORM

**Decisión:** TypeORM 1.x con el controlador `mssql`, oculto tras los repositorios. Sincronización automática desactivada; solo migraciones revisadas.
**Motivo:** integración con NestJS y migraciones en T-SQL, útiles para `rowversion` y los permisos de auditoría.

## ADR-05. No usar MinIO

**Contexto:** el brief admite MinIO o un servicio compatible con S3. El [repositorio de MinIO](https://github.com/minio/minio) se archivó en 2026 y la edición comunitaria ya no recibe correcciones de seguridad.
**Decisión:** Cloudflare R2 en producción, porque Cloudflare ya forma parte del diseño. SeaweedFS en desarrollo, y también en producción si los archivos deben quedarse en servidores propios.
**Consecuencia:** un adaptador S3 único permite cambiar de proveedor. R2 requiere una cuenta y aprobación de la empresa.

## ADR-06. PrimeReact 10

**Decisión:** fijar la versión 10.9.9, con licencia MIT.
**Motivo:** la 11 exige una clave y puede ser de pago según el tamaño de la empresa.

## ADR-07. NestJS 12 con CommonJS, Jest y TypeScript 6

**Contexto:** NestJS 12 adopta Vitest en proyectos ESM y conserva Jest en CommonJS. Sus herramientas piden TypeScript 6, según su [guía de migración](https://docs.nestjs.com/migration-guide).
**Decisión:** API en CommonJS con Jest, como exige el brief. Las 12 pruebas actuales del pedido pasarán de Vitest a Jest.
**Por comprobar en la fase 1:** si la web, que hoy usa TypeScript 7, debe bajar a la 6 para compartir configuración.

## ADR-08. Esquemas compartidos con Zod

**Decisión:** un paquete `contratos` define cada dato una sola vez para API, web y panel.
**Motivo:** evita que el formulario y la API acepten cosas distintas.

## ADR-09. JWT en cookies y panel con API en el mismo dominio

**Decisión:** el panel llama a `admin.grupopecuario.pe/api/v1/admin`.
**Consecuencia:** no hace falta CORS y las cookies no se comparten con la web pública.

## ADR-10. Métricas desde resúmenes

**Decisión:** el trabajador descarga los datos de Google una vez al día y el panel lee SQL Server.
**Motivo:** las APIs de Google tienen [cuotas](https://developers.google.com/analytics/devguides/reporting/data/v1/quotas) y sus datos llegan con demora. Cada cifra mostrará su fecha de actualización.

## ADR-11. Nombres en español

**Decisión:** código, base de datos, rutas y documentos en español, sin tildes ni eñes en identificadores.
**Excepción:** nombres impuestos por herramientas o estándares.

## ADR-12. Sesión guardada en SQL Server en lugar de JWT y Redis

**Reemplaza:** la parte de JWT de la ADR-09.
**Decisión:** la cookie lleva un código al azar y la base guarda solo su huella.
**Motivo:** desactivar a una persona la saca al instante, algo que un JWT no permite sin una lista aparte. Con una sola API, Redis solo añadía un servicio que mantener.
**Consecuencia:** los límites de intentos viven en memoria. Si un día hay dos API a la vez, hará falta compartirlos.

## ADR-13. Sin trabajador ni cola de tareas

**Reemplaza:** el trabajador de la ADR-01.
**Decisión:** las fotos se procesan al subirlas y la limpieza corre una vez al día dentro de la API.
**Volver a evaluar:** al conectar las métricas de Google (fase 6).

## ADR-14. Archivos en disco

**Reemplaza:** por ahora, la ADR-05.
**Decisión:** las fotos se guardan en la carpeta `CARPETA_ARCHIVOS`, detrás de una interfaz `Almacen`. Solo WebP, en cuatro tamaños; sin AVIF ni video.
**Motivo:** no hay todavía cuenta de Cloudflare aprobada. Cambiar a R2 es escribir otro adaptador.
**Consecuencia:** el respaldo debe incluir la base **y** esa carpeta.

## ADR-15. Punto de enfoque en lugar de recorte, y roles fijos

**Decisión:** cada foto guarda el punto que no debe cortarse, distinto en computadora y celular. Los cinco roles están en `contratos/src/permisos.ts` y no se editan desde el panel.
**Motivo:** el punto de enfoque sirve para todos los tamaños de pantalla sin guardar copias. Unos permisos en código se prueban uno por uno en cada cambio.

## ADR-16. Carpetas y entorno local

**Decisión:** `web`, `panel`, `api` y `contratos` están en la raíz, unidos con espacios de trabajo de npm. El entorno local usa SQL Server 2019 Express con la cuenta de Windows, sin Docker.
**Motivo:** es lo que ya había instalado en la PC. Ninguna consulta depende de la versión 2022.
