# 8. Manual de uso

## Encender el sistema

Hace falta Node.js 24.11 o más reciente, SQL Server 2019 o más reciente y el «ODBC Driver 18 for SQL Server».

```powershell
npm install
npm run preparar
npm run compilar
npm run crear-administrador -- correo@empresa.pe "Nombre Apellido"
npm run iniciar
```

`preparar` crea la configuración, la base `GrupoPecuarioWeb` y carga la web actual. Se puede repetir sin perder nada. `crear-administrador` muestra una clave temporal una sola vez.

| Qué | Dirección |
|---|---|
| Web pública | http://localhost:3000 |
| Panel | http://localhost:4000 |

La primera vez que entres, el panel pide escanear un código con una aplicación de autenticación, entrega códigos de recuperación y hace cambiar la clave temporal.

## Cambiar la web

1. Abre lo que quieras cambiar y edítalo. A la derecha se ve cómo quedará.
2. **Guardar borrador.** La web todavía no cambia.
3. En **Por publicar**, marca los cambios y publícalos. La web se actualiza en menos de dos minutos.

Para volver atrás, abre **Historial**, restaura una versión y publícala.

## Fotos

- **Reemplazar archivo** cambia la foto en todos los lugares que la usan, y deja esos cambios en Por publicar.
- **Punto que no se corta** indica lo que siempre debe verse, en computadora y en celular.
- Las fotos hechas con IA o de banco son **provisionales**. Con `ENTORNO=produccion` no se publican sin aprobar, y nunca en «Cómo trabajamos», «Nosotros» ni en los asesores: ahí solo se aceptan fotos reales.

## Roles

| Rol | Puede |
|---|---|
| Administrador | Todo, incluidos usuarios y auditoría |
| Publicador | Editar, publicar y aprobar imágenes |
| Editor | Preparar borradores |
| Comercial | Ver pedidos y confirmar ventas |
| Analista | Ver contenido y pedidos |

## Pedidos

Se cuenta cada vez que alguien abre WhatsApp desde la web: producto, tipo de negocio, zona y asesor. No se guardan nombre, teléfono ni dirección de internet. Un pedido iniciado no es una venta: lo confirma el área comercial.

En **Reglas del pedido** se puede pedir que el mensaje lleve un código, para encontrar el pedido en el panel. Viene apagado.

## Si alguien no puede entrar

- **Perdió el teléfono:** entra con un código de recuperación.
- **No tiene códigos u olvidó la clave:** un administrador abre Usuarios y elige «Restablecer acceso».
- **No queda ningún administrador:** `npm run crear-administrador` desde el servidor.

## Respaldo

Copiar siempre las tres cosas juntas: la base `GrupoPecuarioWeb`, la carpeta `api/almacen` y el archivo `api/.env` (en un lugar seguro, separado de los otros dos).

```sql
BACKUP DATABASE GrupoPecuarioWeb TO DISK = N'C:\respaldos\GrupoPecuarioWeb.bak' WITH INIT, CHECKSUM;
```

## Antes de producción

- Poner `ENTORNO=produccion`, `ORIGEN_PANEL` con https y `DOMINIO` para la web.
- Un usuario de SQL Server propio, sin permisos de administrador.
- HTTPS por delante (IIS o Nginx) y el panel accesible solo por VPN o Zero Trust.
- Reemplazar o aprobar las imágenes provisionales y confirmar la lista de cortes.
