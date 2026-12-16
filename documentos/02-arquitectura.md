# 2. Arquitectura

**Estado:** implementada el 16/12/2026 con los cambios anotados en [06-decisiones.md](06-decisiones.md), ADR-12 a ADR-16. Donde este documento diga otra cosa, valen esas decisiones.

## Vista general

Un monolito modular: una sola API dividida por dominios, con un proceso aparte para las tareas lentas.

```mermaid
flowchart TB
  visitante([Visitante]) --> cf[Cloudflare: CDN y WAF]
  personal([Personal autorizado]) --> zt[Cloudflare Zero Trust o VPN]
  visitante -.->|pedido| wa[WhatsApp]
  cf --> nginx[Nginx]
  zt --> nginx
  subgraph privada[Red privada]
    nginx -->|www| web[Web pública: React con HTML desde el servidor]
    nginx -->|admin| panel[Panel: archivos estáticos]
    nginx -->|/api/v1| api[API: NestJS y Fastify]
    web --> api
    api --> sql[(SQL Server 2022)]
    api --> redis[(Redis)]
    api --> s3[(Almacenamiento S3)]
    redis --> trabajador[Trabajador: BullMQ]
    trabajador --> s3
    trabajador --> sql
  end
  trabajador --> google[APIs de Google]
```

**La web no se conecta al ERP.** Si más adelante se necesitan datos suyos, se recibirán mediante una exportación controlada.

## Organización del repositorio

```text
grupo-pecuario/
  aplicaciones/
    web/                 página pública
    panel/               administración
    api/                 API y trabajador (mismo código, dos arranques)
  paquetes/
    contratos/           esquemas Zod y tipos compartidos
    estilos/             colores y medidas SCSS
  infraestructura/       Docker, Nginx, Prometheus y Grafana
  pruebas/
    extremo-a-extremo/   Playwright
    carga/               k6
  documentos/
```

## Nombres en español

Carpetas, módulos, clases, variables, tablas, rutas, eventos y documentos van en español, sin tildes ni eñes en el código. Solo quedan en inglés los nombres que imponen las herramientas, como `package.json`, `src`, `Dockerfile`, `@Controller` o `useQuery`.

| Concepto | Nombre |
|---|---|
| Capas | `dominio`, `aplicacion`, `infraestructura`, `presentacion` |
| Caso de uso | `PublicarContenido` |
| Repositorio | `RepositorioDeContenido`, implementado por `RepositorioDeContenidoSql` |
| Controlador | `ControladorDeContenido` |
| Datos de entrada | `CrearContenidoDto` |
| Enlace de React | `useAsesores` (React exige el prefijo `use`) |

## Capas de la API

```mermaid
flowchart LR
  p[Presentación: controladores y DTO] --> a[Aplicación: casos de uso]
  a --> d[Dominio: entidades, reglas y puertos]
  i[Infraestructura: SQL, S3, Redis y Google] -->|implementa puertos| d
```

Las flechas son dependencias. El dominio no conoce NestJS, TypeORM ni Google. Una regla de ESLint impedirá los cruces prohibidos y las dependencias circulares.

```text
api/src/modulos/contenido/
  dominio/          version.ts, estado.ts, repositorio-de-contenido.ts
  aplicacion/       publicar-contenido.ts, restaurar-version.ts
  infraestructura/  repositorio-de-contenido-sql.ts
  presentacion/     controlador-de-contenido.ts, crear-contenido.dto.ts
  contenido.modulo.ts
```

## Módulos

| Módulo | Responsabilidad |
|---|---|
| `identidad` | Acceso, doble factor, sesiones, usuarios, roles y permisos |
| `contenido` | Contenido editable, versiones, vista previa y publicación |
| `multimedia` | Archivos, variantes, recorte, punto focal y usos |
| `pedidos` | Reglas de asesores y registro anónimo de pedidos iniciados |
| `metricas` | Datos de Google y resúmenes diarios |
| `auditoria` | Registro inalterable de acciones |
| `salud` | Estado del servicio y métricas técnicas |

Un módulo usa a otro solo mediante lo que este exporta, nunca por sus tablas.

## Patrones: dónde sí y dónde no

| Patrón | Uso |
|---|---|
| Repositorio | Acceso a datos de cada módulo |
| Servicio de aplicación | Un caso de uso por operación |
| DTO | Entrada y salida de la API, con esquemas Zod |
| Adaptador | S3, Google y Cloudflare |
| Estrategia | Tratamiento de archivos: imagen o video |
| Fábrica | Elegir el esquema según el tipo de contenido |
| Observador | Al publicar: vaciar la caché |

No se usan CQRS, Event Sourcing ni microservicios: no resuelven ningún problema actual.

## API

| Ruta | Acceso |
|---|---|
| `GET /api/v1/publico/pagina` | Público: contenido publicado |
| `GET /api/v1/publico/productos/:categoria` | Público |
| `POST /api/v1/publico/pedidos` | Público, con límite de uso |
| `POST /api/v1/admin/acceso`, `/acceso/doble-factor`, `/acceso/renovar`, `/acceso/salir` | Acceso al panel |
| `GET`, `POST /api/v1/admin/contenidos/:tipo` | Según permiso |
| `GET`, `PATCH`, `DELETE /api/v1/admin/contenidos/:tipo/:id` | Según permiso |
| `GET /api/v1/admin/contenidos/:tipo/:id/versiones` | Según permiso |
| `POST /api/v1/admin/contenidos/:tipo/:id/versiones/:numero/restaurar` | Según permiso |
| `POST /api/v1/admin/publicaciones` | Según permiso |
| `/api/v1/admin/recursos`, `/usuarios`, `/roles`, `/pedidos`, `/auditoria`, `/metricas` | Según permiso |

- **Tipos de contenido:** `pagina`, `categoria`, `producto`, `asesor`, `regla-de-asignacion`, `marca`, `campana`, `apariencia`, `contacto`, `redes` y `seo`.
- **Listas:** `?pagina=1&tamano=20&orden=-actualizadoEn&estado=borrador&buscar=costilla`, con un máximo de 100 por página.
- **Errores:** formato RFC 9457, con mensaje en español e identificador de la solicitud.
- **Ediciones simultáneas:** cada registro lleva una marca `ETag`. Si otra persona lo cambió antes, la API responde 412 y el panel muestra la diferencia.
- **Separación:** Nginx rechaza `/api/v1/admin` en el dominio público y la API vuelve a comprobarlo.

## Publicar sin recompilar

```mermaid
sequenceDiagram
  actor P as Publicador
  participant A as API
  participant S as SQL Server
  participant R as Redis
  participant C as Cloudflare
  participant W as Web pública
  P->>A: Publicar versiones
  A->>A: Validar permisos, datos e imágenes
  A->>S: Guardar publicación y auditoría en una transacción
  A->>R: Vaciar caché de contenido
  A->>C: Vaciar caché de las páginas afectadas
  A-->>P: Publicado
  Note over W: Siguiente visita
  W->>A: Pedir contenido publicado
  A-->>W: Versión nueva
```

Cada caché dura 60 segundos. Si falla su vaciado, el cambio aparece igual, como máximo un par de minutos después. Una publicación agrupa varios cambios: un asesor nuevo y sus reglas salen juntos.

**Si la API cae**, la web sigue mostrando la última versión correcta y el pedido por WhatsApp funciona, porque las reglas viajan con la página.

## Interfaces

```text
panel/src/
  funcionalidades/
    multimedia/
      componentes/  consultas/  servicios/  esquemas/  estilos/  tipos.ts
    contenido/
    metricas/
  compartido/       componentes y utilidades comunes
  rutas/
```

- **TanStack Query:** todos los datos de la API.
- **Zustand:** solo el pedido en la web y los cambios sin guardar en el panel.
- **React Router:** rutas de ambas aplicaciones, con carga diferida por sección.

## Pedido por WhatsApp

Se conservan las 10 combinaciones actuales. Las reglas pasan a ser contenido editable:

| Prioridad | Ubicación | Negocio | Asesor |
|---|---|---|---|
| 1 | Provincia | Cualquiera | Jefferson Paz |
| 2 | Lima | Restaurante u hotel | Alexandra Román |
| 2 | Lima | Distribuidora o empresa | Lesly Quispe |
| 2 | Lima | Puesto de mercado | Mirian Flores |

No se puede publicar si una combinación queda sin asesor o si dos reglas de igual prioridad se contradicen.
