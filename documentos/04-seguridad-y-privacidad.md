# 4. Seguridad y privacidad

**Estado:** implementada el 16/12/2026 con los cambios anotados en [06-decisiones.md](06-decisiones.md), ADR-12 a ADR-16. Donde este documento diga otra cosa, valen esas decisiones.

## Acceso al panel

Hay tres barreras independientes: red (Zero Trust o VPN), identidad (clave y doble factor) y permiso (comprobado en la API en cada operación). La web no enlaza el panel, pero ninguna protección depende de eso.

| Control | Propuesta |
|---|---|
| Claves | Argon2id, mínimo 12 caracteres, rechazo de claves comunes |
| Doble factor | Obligatorio para todos, con aplicación TOTP y códigos de recuperación de un solo uso |
| Sesión | JWT de 10 minutos y renovación rotativa; si se reutiliza una renovación, se cierra toda la sesión |
| Cookies | `__Host-`, `HttpOnly`, `Secure` y `SameSite=Strict`; nunca `localStorage` |
| Revocación | Desactivar un usuario o cambiar su rol anula sus sesiones al instante |
| CSRF | Token por sesión y verificación de `Origin` en cada escritura |
| XSS | Escape de React, texto enriquecido sin HTML libre y CSP con nonce |
| Intentos | Límite por cuenta y por dirección, con bloqueo temporal |
| Primer administrador | Se crea con un comando en el servidor, sin clave por defecto |

## Permisos

| Acción | Administrador | Publicador | Editor | Comercial | Analista |
|---|---|---|---|---|---|
| Ver contenido | Sí | Sí | Sí | Sí | Sí |
| Crear y editar borradores | Sí | Sí | Sí | No | No |
| Revisar imágenes provisionales | Sí | Sí | No | No | No |
| Publicar y restaurar | Sí | Sí | No | No | No |
| Confirmar ventas | Sí | No | No | Sí | No |
| Ver métricas | Sí | Sí | No | Sí | Sí |
| Usuarios, integraciones y auditoría | Sí | No | No | No | No |

Son roles iniciales: el administrador podrá ajustarlos. El sistema impide quedarse sin administradores.

## Archivos

1. Límites propuestos: 15 MB por imagen y 80 MB por video.
2. Se aceptan JPG, PNG, WebP, AVIF y MP4. El tipo se comprueba por su contenido real, no por la extensión.
3. Sharp vuelve a codificar cada imagen, elimina metadatos como la ubicación y limita los píxeles.
4. El nombre interno se genera en el servidor.
5. **SVG no se acepta en las cargas**, porque puede contener código. El logo se reemplaza en PNG o WebP; el SVG actual se conserva como recurso inicial.
6. Los archivos de borradores usan enlaces privados que vencen.

El video no se recodifica en la primera versión: debe llegar en MP4 y con imagen de portada.

## Secretos y red

- Los secretos se entregan al servidor como variables o archivos protegidos. El repositorio solo lleva `.env.ejemplo`, sin valores reales.
- La integración continua busca secretos filtrados y dependencias vulnerables.
- SQL Server y Redis solo son accesibles desde la red privada. El almacenamiento no permite acceso público directo.
- El servidor acepta tráfico web únicamente desde Cloudflare.
- **Google Tag Manager puede ejecutar código en la web.** Su acceso debe limitarse a pocas personas y con doble factor.

## Google y consentimiento

| Evento | Cuándo ocurre | ¿Es una venta? |
|---|---|---|
| `producto_consultado` | Se elige un producto | No |
| `pedido_iniciado` | Se modifica el pedido por primera vez | No |
| `clic_whatsapp` | Se abre WhatsApp desde el pedido | No: es una intención |
| `clic_asesor` | Se escribe a un asesor desde Contacto | No: es una intención |

- Los eventos llevan tipo de negocio, ubicación general, producto y código interno del asesor. No incluyen nombres, teléfonos ni mensajes.
- Consent Mode v2 inicia con todo denegado. Google no se carga hasta que el visitante acepta.
- El panel no incluye ninguna etiqueta de Google. El tráfico de la oficina se filtra por dirección IP.
- **Límite:** Google no verá a quien rechace las cookies. Sus cifras serán menores que la realidad y el tablero lo indicará.

**Ventas confirmadas:** un clic no demuestra una venta. Se propone añadir un código corto al mensaje, por ejemplo «Pedido GP-7K4M», para que el equipo comercial marque luego en el panel si se concretó. Esto cambia el mensaje actual, por lo que requiere aprobación.

## Datos personales en Perú

Aplican la Ley 29733 y su reglamento, el [Decreto Supremo 016-2024-JUS](https://www.gob.pe/institucion/anpd/normas-legales/6554453-16-2024-jus), vigente desde finales de marzo de 2025. Hacen falta una política de privacidad, una política de cookies y una revisión legal, sobre todo del registro de bancos de datos y el envío de datos al extranjero (Google y Cloudflare). Esta propuesta no sustituye esa revisión.
