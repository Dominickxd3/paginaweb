# Web administrable de Grupo Pecuario

Página pública, panel para administrarla y API, con SQL Server.

| Carpeta | Contenido |
|---|---|
| `web` | Página pública (React, generada en el servidor) |
| `panel` | Panel administrable (React y PrimeReact) |
| `api` | API (NestJS, TypeORM y SQL Server) |
| `contratos` | Datos, reglas y permisos que comparten las tres partes |
| `documentos` | Arquitectura, seguridad, decisiones y manual |

## Empezar

Requisitos: Node.js 24.11 o más reciente, SQL Server 2019 o más reciente y «ODBC Driver 18 for SQL Server».

```powershell
npm install
npm run preparar
npm run compilar
npm run crear-administrador -- correo@empresa.pe "Nombre Apellido"
npm run iniciar
```

La web queda en http://localhost:3000 y el panel en http://localhost:4000. El [manual](documentos/08-manual.md) explica cómo usarlo y qué respaldar.

`npm run probar` ejecuta todas las pruebas. Las de la API crean y borran la base `GrupoPecuarioWeb_Pruebas`.

## Estado

Las carpetas `frontend`, `backend`, `admin`, `sql` y `PNG WEB` son del proyecto anterior y no se usan aquí: su guía está en [proyecto-anterior.md](documentos/proyecto-anterior.md).

Funciona en local. Faltan las métricas de Google y la puesta en producción: el detalle está en el [plan por fases](documentos/07-plan-por-fases.md). Las fotos de los cortes y de la portada son provisionales.
