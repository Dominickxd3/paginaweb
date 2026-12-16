# 7. Plan por fases

**Estado al 16/12/2026**

| Fase | Estado |
|---|---|
| 1 a 5 | Terminadas, con los cambios de las ADR-12 a ADR-16 |
| 6. Métricas | Hecho el contador propio y anónimo de pedidos. Faltan Google y el consentimiento: se necesitan los accesos y los textos legales |
| 7. Preparación | Hechos los manuales y la integración continua. Faltan servidor, proxy con HTTPS, prueba de carga y respaldos automáticos |
| 8. Producción | Sin empezar. Requiere autorización expresa |

## Contenido de cada fase

| Fase | Entrega | Se da por terminada cuando |
|---|---|---|
| **1. Base** | Repositorio, API con sus capas, SQL Server, entorno local, pruebas e integración continua | Todo arranca con un comando y las pruebas pasan |
| **2. Acceso** | Usuarios, doble factor, roles, sesiones y auditoría | Las pruebas confirman que ningún rol excede su permiso |
| **3. Contenido** | Versiones, vista previa, publicación, reglas de asesores y panel de edición | Se publica un texto y la API lo entrega sin recompilar |
| **4. Multimedia** | Biblioteca, recorte, punto focal, AVIF y WebP, provisionales y papelera | Se reemplaza la portada desde el panel y se puede restaurar |
| **5. Web conectada** | La web actual leyendo de la API, páginas por categoría, SEO y caché | Se ve igual que hoy, conserva las 10 combinaciones y resiste una caída de la API |
| **6. Métricas** | Consentimiento, GA4, Tag Manager, Search Console, PageSpeed y tablero | Los eventos llegan sin datos personales |
| **7. Preparación** | Nginx, carga, seguridad, accesibilidad, respaldos y manuales | Se cumplen los objetivos y se restaura un respaldo |
| **8. Producción** | Despliegue | **Solo con autorización expresa** |

La versión actual de `web/` y los archivos originales siguen disponibles durante todo el proceso.

## Datos y accesos necesarios

| Fase | Qué hace falta |
|---|---|
| 1 | Docker Desktop o un SQL Server 2022 de desarrollo. Docker no está instalado en esta PC |
| 1 | Repositorio de GitHub, si se quiere integración continua desde el inicio |
| 3 | WhatsApp de cada asesor y confirmación de las reglas |
| 4 | Fotos originales en alta resolución y decisión sobre «MECRO» y 981 073 090 |
| 6 | Accesos a GA4, Tag Manager y Search Console; textos legales |
| 7 | Servidor, edición de SQL Server, cuenta de Cloudflare y control del dominio |

## Riesgos

| Riesgo | Respuesta |
|---|---|
| El sistema es grande para una página comercial | Se puede parar tras la fase 5 con una web administrable completa |
| Alguien debe mantenerlo | Definir un responsable de actualizaciones y respaldos antes de la fase 8 |
| Tecnologías muy recientes | Comprobar en la fase 1 que funcionan juntas |
| Fotos generadas tomadas por reales | La API impide publicarlas en secciones de instalaciones, personal y vehículos |
| Google muestra menos visitas que las reales | Contador propio y anónimo de pedidos iniciados |
