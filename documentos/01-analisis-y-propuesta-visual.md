# 1. Análisis y propuesta visual

**Estado:** propuesta, pendiente de aprobación. El análisis cubre la página de inicio de Wholestone Farms, revisada a 1920, 1440, 768 y 390 px.

## Comparación con la referencia

| Aspecto | Wholestone Farms | Qué se adapta a Grupo Pecuario |
|---|---|---|
| Color | Crema, azul, verde y ocre | Secciones con color propio, con la paleta de Grupo Pecuario |
| Letra | Serif de 90 px en el título | Más contraste de tamaños, con Archivo, la letra actual |
| Portada | Video recortado por una curva | Foto a todo el ancho; la curva sale de la órbita del logo |
| Distribución | Contenido centrado de 1140 px | Se mantiene alineada a la izquierda: se lee mejor |
| Espaciado | 80 a 144 px entre secciones | Más aire solo en portada y cadena de frío |
| Animación | Aparición de 1,25 s y contadores | Movimiento según lo que muestra cada foto, sin contadores |
| Navegación | Desaparece al bajar | Siempre visible, con la sección actual marcada |
| Celular | Se desborda: 514 px en una pantalla de 390 | Sin desborde y con botón de pedido fijo |
| Conversión | Sin pedido en el inicio | Pedido desde la portada, repetido en momentos clave |

**Errores de la referencia que se evitan:** botones con contraste cercano a 2,5:1, cifras invisibles hasta que carga el fondo y unos 8 MB de descarga.

Wholestone Farms es una marca aliada. Por eso no se usan su crema, su serif, su sello ni su colina.

## Web pública

El diseño ya está construido en `web/` y sirve de base. Cambia de dónde salen los datos, no su aspecto.

| Elemento | Valor |
|---|---|
| Azul, azul noche y azul hielo | `#00458B`, `#002F60`, `#E3EFF7` |
| Rojo, para pedir y para la curva | `#D42B34` |
| Texto | `#10263D` |
| Letra | Archivo; títulos con ancho de 125 % |
| Forma propia | Curva de la órbita, en portada y cadena de frío |
| Cortes de pantalla | 620, 900 y 1000 px |

Páginas: `/` como inicio, `/productos/:categoria` para posicionar cada categoría en Google, `/privacidad` y `/cookies`.

## Panel privado

La pantalla inicial responde a **qué falta para publicar**. Las métricas tienen su propia sección.

```text
+----------------+---------------------------------------------+
| GRUPO PECUARIO | Por publicar                                |
|                |                                             |
| Contenido      | Portada          vista previa  [Revisar]    |
|   Página       | Costillas        borrador      [Editar]     |
|   Productos    |                                             |
|   Campañas     | Imágenes provisionales sin revisar          |
|   Asesores     | almacen-02       hecha con IA  [Revisar]    |
|   Marcas       |                                             |
| Multimedia     | Últimos cambios                             |
| Métricas       | (quién, qué y cuándo)                       |
| Configuración  |                                             |
| Seguridad      |                                             |
+----------------+---------------------------------------------+
```

El editor muestra el formulario a un lado y la página real al otro:

```text
+--------------------------+-----------------------------------+
| Portada      borrador    |  [Escritorio] [Celular]           |
| Título       [........]  |  +-----------------------------+  |
| Texto        [........]  |  |                             |  |
| Imagen       [Cambiar]   |  |  página real con borrador   |  |
|   Escritorio  foco (+)   |  |                             |  |
|   Celular     foco (+)   |  +-----------------------------+  |
| [Guardar borrador]       |  [Enviar a vista previa]          |
+--------------------------+-----------------------------------+
```

- **Componentes:** PrimeReact DataTable, FileUpload, Dialog, Dropdown, Calendar, Toast y ConfirmDialog, con los mismos colores y medidas.
- **Accesibilidad:** WCAG 2.2 AA. Reordenar y marcar el punto focal también funcionan con teclado, no solo arrastrando.
- **Colores editables:** no se puede publicar una combinación que no alcance el contraste AA.
- **Sin datos falsos:** si Google aún no está conectado, la pantalla lo dice y explica cómo conectarlo.
