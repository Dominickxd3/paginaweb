# 3. Modelo de datos

**Estado:** implementada el 16/12/2026 con los cambios anotados en [06-decisiones.md](06-decisiones.md), ADR-12 a ADR-16. Donde este documento diga otra cosa, valen esas decisiones. Motor: SQL Server 2022.

## Idea central

Cada contenido es un **elemento** con muchas **versiones**. Publicar es señalar cuál es la vigente. Así el historial, la vista previa y la restauración funcionan igual para todos los tipos, sin duplicar tablas. Solo se edita un borrador: las demás versiones no cambian.

Los datos de cada versión se guardan como JSON y se validan con el esquema de su tipo. Las relaciones importantes, como las imágenes usadas y los contenidos enlazados, tienen tablas propias con claves foráneas.

## Contenido y multimedia

```mermaid
erDiagram
  Elemento ||--o{ Version : tiene
  Publicacion ||--|{ PublicacionDetalle : agrupa
  Version ||--o{ PublicacionDetalle : incluida
  Version ||--o{ Referencia : enlaza
  Elemento ||--o{ Referencia : destino
  Version ||--o{ UsoRecurso : muestra
  VersionRecurso ||--o{ UsoRecurso : usada
  Categoria ||--o{ Recurso : ordena
  Recurso ||--|{ VersionRecurso : tiene
  VersionRecurso ||--o{ Variante : genera
  Elemento ||--o{ PedidoIniciado : atiende

  Elemento {
    uniqueidentifier Id PK
    varchar Tipo
    varchar Clave
    uniqueidentifier VersionPublicadaId FK
    datetime2 EliminadoEn
    rowversion VersionFila
  }
  Version {
    uniqueidentifier Id PK
    uniqueidentifier ElementoId FK
    int Numero
    varchar Estado
    nvarchar Datos
    uniqueidentifier CreadoPor FK
    datetime2 CreadoEn
    rowversion VersionFila
  }
  Publicacion {
    uniqueidentifier Id PK
    nvarchar Nota
    uniqueidentifier PublicadoPor FK
    datetime2 PublicadoEn
  }
  Recurso {
    uniqueidentifier Id PK
    uniqueidentifier CategoriaId FK
    varchar Tipo
    nvarchar Nombre
    nvarchar TextoAlternativo
    varchar Procedencia
    nvarchar Licencia
    uniqueidentifier RevisadoPor FK
    datetime2 EliminadoEn
    rowversion VersionFila
  }
  VersionRecurso {
    uniqueidentifier Id PK
    uniqueidentifier RecursoId FK
    int Numero
    varchar ClaveObjeto
    char HashSha256
    int Ancho
    int Alto
    varchar EstadoProceso
  }
  Variante {
    uniqueidentifier Id PK
    uniqueidentifier VersionRecursoId FK
    varchar Formato
    int Ancho
    varchar ClaveObjeto
  }
  UsoRecurso {
    uniqueidentifier Id PK
    uniqueidentifier VersionId FK
    uniqueidentifier VersionRecursoId FK
    varchar Dispositivo
    decimal FocoX
    decimal FocoY
    nvarchar Recorte
  }
  PedidoIniciado {
    uniqueidentifier Id PK
    varchar Codigo
    varchar Negocio
    varchar Ubicacion
    varchar Producto
    uniqueidentifier AsesorId FK
    varchar Estado
    datetime2 CreadoEn
  }
```

## Seguridad y auditoría

```mermaid
erDiagram
  Usuario ||--o{ UsuarioRol : recibe
  Rol ||--o{ UsuarioRol : asigna
  Rol ||--o{ RolPermiso : concede
  Permiso ||--o{ RolPermiso : incluido
  Usuario ||--o{ Sesion : abre
  Usuario ||--o{ CodigoRecuperacion : guarda
  Usuario ||--o{ RegistroAuditoria : realiza

  Usuario {
    uniqueidentifier Id PK
    nvarchar Correo
    nvarchar Nombre
    varchar HashClave
    varbinary SecretoTotpCifrado
    datetime2 BloqueadoHasta
    bit Activo
    rowversion VersionFila
  }
  Sesion {
    uniqueidentifier Id PK
    uniqueidentifier UsuarioId FK
    uniqueidentifier FamiliaId
    char HashToken
    datetime2 ExpiraEn
    datetime2 RevocadaEn
  }
  RegistroAuditoria {
    bigint Id PK
    datetime2 Momento
    uniqueidentifier UsuarioId FK
    varchar Accion
    varchar Entidad
    varchar EntidadId
    nvarchar Antes
    nvarchar Despues
    varchar IdSolicitud
  }
```

Los diagramas muestran los campos principales. Las tablas se agrupan en los esquemas `contenido`, `multimedia`, `seguridad`, `comercial`, `analitica` y `auditoria`.

## Estados del contenido

```mermaid
stateDiagram-v2
  [*] --> borrador
  borrador --> vista_previa: enviar a revisión
  vista_previa --> borrador: pedir cambios
  vista_previa --> publicado: aprobar y publicar
  publicado --> archivado: reemplazar o retirar
```

Restaurar nunca reescribe el pasado: copia una versión archivada en un borrador nuevo.

## Reglas

| Tema | Regla |
|---|---|
| Orden y visibilidad | Se guardan en el contenido `pagina`; reordenar crea una sola versión |
| Imágenes | El contenido apunta a una versión exacta. Reemplazar una imagen prepara borradores; no cambia la web sin aprobación |
| Recorte y punto focal | Se guardan por uso y por dispositivo. El original nunca se altera |
| Borrado de archivos | Solo si ninguna versión de contenido conservada los usa; pasan 30 días en papelera |
| Borrado de contenido | Lógico, mediante `EliminadoEn` |
| Transacciones | Publicar, restaurar y borrar ocurren completos o no ocurren |
| Auditoría | La cuenta de la API puede agregar registros, pero no modificarlos ni borrarlos |
| Fechas | Se guardan en UTC y se muestran en hora de Lima |

## Imágenes provisionales

Todo archivo declara su procedencia: `corporativa`, `marca-aliada`, `banco-con-licencia`, `generada-con-ia` o `marcador`. Las tres últimas se tratan como provisionales.

1. El panel las identifica en la biblioteca, el editor y la vista previa.
2. **En producción no se puede publicar** contenido con una imagen provisional sin revisar.
3. La revisión registra quién la aprobó, cuándo y con qué licencia.
4. Una imagen provisional no puede usarse en producción en secciones que muestran instalaciones, personal o vehículos propios, aunque esté revisada.

## Otras tablas

- **`analitica.ResumenDiario`:** fecha, fuente, métrica, dimensión y valor. Evita consultar a Google en cada visita al panel.
- **`comercial.PedidoIniciado`:** no guarda nombre, teléfono ni dirección IP del cliente.
