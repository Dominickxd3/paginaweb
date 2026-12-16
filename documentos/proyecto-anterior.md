# Landing Page Administrable — Productos Cárnicos

Plataforma informativa administrable con panel de control para gestionar contenido dinámico.

| Capa        | Tecnología                       |
|-------------|----------------------------------|
| Frontend    | React + Vite + Tailwind CSS      |
| Panel Admin | React + Vite + Tailwind CSS      |
| Backend     | Node.js + Express                |
| BD          | SQL Server                       |
| Servidor    | IIS + URL Rewrite + ARR          |
| Auth        | Cookie HttpOnly + JWT            |

## Requisitos

- Node.js >= 18 (v24.11.1 recomendada)
- npm >= 9
- SQL Server 2019+

## Estructura

```
├── backend/       → API Node.js + Express
├── frontend/      → Landing pública React
├── admin/         → Panel administrador React (base: /admin/)
├── sql/migrations → Scripts SQL versionados
└── docs/          → Documentación de despliegue
```

## Instalación Local

### 1. Base de Datos

```sql
-- Ejecutar en SSMS como administrador
CREATE DATABASE landing_carnicos;
GO
```

Ejecutar migraciones desde `sql/migrations/` en orden numérico.

### 2. Backend

```bash
cd backend
cp .env.example .env
# Editar .env: usar DB_USER=landing_app_user, no sa
npm install
npm run dev
```

Servidor inicia en `http://localhost:4000`.
Health check: `http://localhost:4000/api/health`

### 3. Frontend Público

```bash
cd frontend
npm install
npm run dev
```

Servidor inicia en `http://localhost:5173`.

### 4. Panel Admin

```bash
cd admin
npm install
npm run dev
```

Servidor inicia en `http://localhost:5174`.

## Despliegue en Producción (IIS)

### web.config

En producción, se crearán archivos `web.config` separados para:

- **Frontend público** (`/`): rewrite de todas las rutas a `index.html` (SPA)
- **Panel admin** (`/admin/`): rewrite de rutas dentro de `/admin` a `index.html`
- **Reverse proxy** (`/api/`): URL Rewrite + ARR hacia `http://localhost:4000/{R:1}`

**Pendiente:** Crear estos archivos en la fase de despliegue (FASE 4).

### Node.js como Servicio

Usar NSSM (Non-Sucking Service Manager) para ejecutar `backend/src/server.js` como servicio de Windows con reinicio automático.

## Variables de Entorno (Backend)

| Variable        | Descripción                             |
|-----------------|-----------------------------------------|
| `NODE_ENV`      | `development` o `production`            |
| `PORT`          | Puerto del servidor (default 4000)      |
| `HOST`          | Host (default localhost)                |
| `DB_SERVER`     | Servidor SQL Server                     |
| `DB_PORT`       | Puerto SQL Server (default 1433)        |
| `DB_USER`       | Usuario BD (usar `landing_app_user`)    |
| `DB_PASSWORD`   | Contraseña BD                           |
| `DB_NAME`       | Base de datos (`landing_carnicos`)      |
| `JWT_SECRET`    | Clave secreta para firmar JWT           |
| `JWT_EXPIRES_IN`| Expiración del token (default 8h)       |
| `COOKIE_SECRET` | Clave secreta para firmar cookies       |
| `FRONTEND_URL`  | Origen del frontend público             |
| `ADMIN_URL`     | Origen del panel admin                  |
| `LOG_LEVEL`     | Nivel de logging (info, debug, error)   |
| `MAX_FILE_SIZE` | Peso máximo de imágenes en bytes        |

## Seguridad

- **Nunca usar `sa`** en producción. Usar `landing_app_user` con solo `db_datareader` + `db_datawriter`.
- **No exponer SQL Server (puerto 1433)** a internet. Solo Node.js se conecta localmente.
- **Cookies HttpOnly + Secure + SameSite=Strict** para autenticación.
- **Archivos subidos** validados por extensión, MIME, tamaño y sanitizados contra path traversal.
- **Imágenes almacenadas** en `backend/uploads/` con rutas relativas en BD.
