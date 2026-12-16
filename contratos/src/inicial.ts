import type { Contenido } from './contenido';

/**
 * Contenido de partida. Con él se llena la base de datos la primera vez, y la web lo muestra si nunca pudo leer la API.
 * Los cortes y las fotos «provisional-*» son de EJEMPLO: falta que Grupo Pecuario confirme su lista y envíe sus fotos.
 */
export const contenidoInicial: Contenido = {
  pagina: {
    portada: {
      titulo: 'Carne importada, en frío, hasta la puerta de tu negocio',
      texto: 'Llevamos más de 19 años abasteciendo de proteína animal a todo el Perú.',
      imagen: {
        src: 'img/provisional-camara-fria.webp',
        srcSet: 'img/provisional-camara-fria-720.webp 720w, img/provisional-camara-fria.webp 1121w',
        ancho: 1121,
        alto: 1403,
        alt: 'Manos con guantes colocan un corte de carne congelada en una caja, dentro de una cámara fría'
      },
      manos: {
        src: 'img/provisional-manos.webp',
        srcSet: 'img/provisional-manos-720.webp 720w, img/provisional-manos.webp 1121w',
        ancho: 1121,
        alto: 1403,
        alt: ''
      }
    },
    productos: { titulo: 'Elige la carne y toca el corte que necesitas' },
    cadena: {
      titulo: 'El frío no se corta en el camino',
      pasos: [
        {
          titulo: '01. Importamos',
          texto: 'Seleccionamos proveedores internacionales para abastecer el mercado peruano con productos cárnicos de calidad.',
          imagen: { src: 'img/buque.webp', ancho: 1180, alto: 662, alt: 'Buque de carga con contenedores en alta mar' }
        },
        {
          titulo: '02. Almacenamos',
          texto: 'Resguardamos nuestros productos en almacenes frigoríficos especializados, garantizando condiciones adecuadas de temperatura y preservando la cadena de frío.',
          imagen: {
            src: 'img/almacen.webp',
            srcSet: 'img/almacen-720.webp 720w, img/almacen.webp 1267w',
            ancho: 1267,
            alto: 950,
            alt: 'Dos trabajadores revisan la mercadería en los racks del almacén frío'
          }
        },
        {
          titulo: '03. Distribuimos',
          texto: 'Llevamos nuestros productos hasta tu negocio mediante una operación logística especializada y una flota de vehículos refrigerados.',
          imagen: {
            src: 'img/flota-720.webp',
            ancho: 720,
            alto: 540,
            alt: 'Repartidores junto a los camiones refrigerados',
            foco: { x: 92, y: 50 }
          }
        }
      ]
    },
    provincia: {
      titulo: '¿Tu negocio está en provincia?',
      texto: '{asesor} atiende los pedidos de fuera de Lima.'
    },
    nosotros: {
      titulo: 'Detrás de cada entrega hay un equipo que conoce el producto',
      parrafos: [
        { texto: 'Grupo Pecuario nació para abastecer al mercado peruano con productos cárnicos de calidad y una cadena de frío eficiente.' },
        { texto: 'Con los años nos convertimos en un aliado de mayoristas, distribuidores y negocios de comida. Seguimos creciendo con el mismo compromiso con la calidad.' }
      ],
      imagen: { src: 'img/equipo.webp', ancho: 712, alto: 950, alt: 'Cinco trabajadores de Grupo Pecuario con casco y chaleco en el almacén' }
    },
    contacto: { titulo: 'Escríbele a quien atiende tu tipo de negocio' },
    marcas: { titulo: 'Marcas aliadas' },
    secciones: [
      { id: 'productos', menu: 'Productos', visible: true },
      { id: 'cadena', menu: 'Cómo trabajamos', visible: true },
      { id: 'provincia', menu: '', visible: true },
      { id: 'nosotros', menu: 'Nosotros', visible: true },
      { id: 'contacto', menu: 'Contacto', visible: true },
      { id: 'marcas', menu: '', visible: true }
    ]
  },
  lineas: [
    {
      clave: 'res',
      nombre: 'Res',
      imagen: { src: 'img/provisional-linea-res.webp', ancho: 800, alto: 800, alt: 'Res, foto de ejemplo' },
      cortes: [
        {
          clave: 'bife-ancho',
          nombre: 'Bife ancho',
          zona: 'Parte alta del lomo, sobre las costillas.',
          imagen: { src: 'img/provisional-corte-bife-ancho.webp', ancho: 800, alto: 800, alt: 'Bife ancho, foto de ejemplo' },
          visible: true
        },
        {
          clave: 'bife-angosto',
          nombre: 'Bife angosto',
          zona: 'Parte alta del lomo, detrás del bife ancho.',
          imagen: { src: 'img/provisional-corte-bife-angosto.webp', ancho: 800, alto: 800, alt: 'Bife angosto, foto de ejemplo' },
          visible: true
        },
        {
          clave: 'lomo-fino',
          nombre: 'Lomo fino',
          zona: 'Interior del lomo, bajo el bife angosto.',
          imagen: { src: 'img/provisional-corte-lomo-fino.webp', ancho: 800, alto: 800, alt: 'Lomo fino, foto de ejemplo' },
          visible: true
        },
        {
          clave: 'picana',
          nombre: 'Picaña',
          zona: 'Parte alta de la cadera, con su capa de grasa.',
          imagen: { src: 'img/provisional-corte-picana.webp', ancho: 800, alto: 800, alt: 'Picaña, foto de ejemplo' },
          visible: true
        },
        {
          clave: 'asado-de-tira',
          nombre: 'Asado de tira',
          zona: 'Costillar, cortado a través del hueso.',
          imagen: { src: 'img/provisional-corte-asado-de-tira.webp', ancho: 800, alto: 800, alt: 'Asado de tira, foto de ejemplo' },
          visible: true
        },
        {
          clave: 'entrana-fina',
          nombre: 'Entraña fina',
          zona: 'Músculo del diafragma, junto al costillar.',
          imagen: { src: 'img/provisional-corte-entrana-fina.webp', ancho: 800, alto: 800, alt: 'Entraña fina, foto de ejemplo' },
          visible: true
        },
        {
          clave: 'pecho',
          nombre: 'Pecho',
          zona: 'Parte baja delantera, entre las patas.',
          imagen: { src: 'img/provisional-corte-pecho.webp', ancho: 800, alto: 800, alt: 'Pecho, foto de ejemplo' },
          visible: true
        },
        {
          clave: 'osobuco',
          nombre: 'Osobuco',
          zona: 'Pierna y brazo, con el hueso al centro.',
          imagen: { src: 'img/provisional-corte-osobuco.webp', ancho: 800, alto: 800, alt: 'Osobuco, foto de ejemplo' },
          visible: true
        }
      ]
    },
    {
      clave: 'cerdo',
      nombre: 'Cerdo',
      imagen: { src: 'img/provisional-linea-cerdo.webp', ancho: 800, alto: 800, alt: 'Cerdo, foto de ejemplo' },
      cortes: [
        {
          clave: 'bondiola',
          nombre: 'Bondiola',
          zona: 'Parte alta, entre el cuello y el lomo.',
          imagen: { src: 'img/provisional-corte-bondiola.webp', ancho: 800, alto: 800, alt: 'Bondiola, foto de ejemplo' },
          visible: true
        },
        {
          clave: 'chuleta',
          nombre: 'Chuleta',
          zona: 'Lomo con hueso, a lo largo de la espalda.',
          imagen: { src: 'img/provisional-corte-chuleta.webp', ancho: 800, alto: 800, alt: 'Chuleta, foto de ejemplo' },
          visible: true
        },
        {
          clave: 'costillas',
          nombre: 'Costillas',
          zona: 'Costillar, bajo el lomo.',
          imagen: { src: 'img/producto-cerdo.webp', ancho: 384, alto: 606, alt: 'Costillas, foto de ejemplo' },
          visible: true
        },
        {
          clave: 'panceta',
          nombre: 'Panceta',
          zona: 'Vientre, con capas de carne y grasa.',
          imagen: { src: 'img/provisional-corte-panceta.webp', ancho: 800, alto: 800, alt: 'Panceta, foto de ejemplo' },
          visible: true
        },
        {
          clave: 'pierna',
          nombre: 'Pierna',
          zona: 'Parte trasera del cerdo.',
          imagen: { src: 'img/provisional-corte-pierna.webp', ancho: 800, alto: 800, alt: 'Pierna, foto de ejemplo' },
          visible: true
        }
      ]
    },
    {
      clave: 'aves',
      nombre: 'Aves',
      imagen: { src: 'img/provisional-linea-aves.webp', ancho: 800, alto: 800, alt: 'Aves, foto de ejemplo' },
      cortes: [
        {
          clave: 'pechuga',
          nombre: 'Pechuga',
          zona: 'Parte delantera del ave.',
          imagen: { src: 'img/provisional-corte-pechuga.webp', ancho: 800, alto: 800, alt: 'Pechuga, foto de ejemplo' },
          visible: true
        },
        {
          clave: 'ala',
          nombre: 'Ala',
          zona: 'A los lados del cuerpo.',
          imagen: { src: 'img/provisional-corte-ala.webp', ancho: 800, alto: 800, alt: 'Ala, foto de ejemplo' },
          visible: true
        },
        {
          clave: 'encuentro',
          nombre: 'Encuentro',
          zona: 'Parte superior de la pierna, unida al cuerpo.',
          imagen: { src: 'img/provisional-corte-encuentro.webp', ancho: 800, alto: 800, alt: 'Encuentro, foto de ejemplo' },
          visible: true
        },
        {
          clave: 'pierna',
          nombre: 'Pierna',
          zona: 'Parte inferior, con hueso.',
          imagen: { src: 'img/provisional-corte-pierna-de-ave.webp', ancho: 800, alto: 800, alt: 'Pierna, foto de ejemplo' },
          visible: true
        }
      ]
    },
    {
      clave: 'menudencias',
      nombre: 'Menudencias',
      imagen: { src: 'img/provisional-linea-menudencias.webp', ancho: 800, alto: 800, alt: 'Menudencias, foto de ejemplo' },
      cortes: [
        {
          clave: 'higado',
          nombre: 'Hígado',
          zona: 'Interior, detrás de las costillas.',
          imagen: { src: 'img/producto-menudencias.webp', ancho: 384, alto: 606, alt: 'Hígado, foto de ejemplo' },
          visible: true
        },
        {
          clave: 'corazon',
          nombre: 'Corazón',
          zona: 'Interior del pecho.',
          imagen: { src: 'img/provisional-corte-corazon.webp', ancho: 800, alto: 800, alt: 'Corazón, foto de ejemplo' },
          visible: true
        },
        {
          clave: 'mondongo',
          nombre: 'Mondongo',
          zona: 'Estómago de la res, en la parte baja.',
          imagen: { src: 'img/provisional-corte-mondongo.webp', ancho: 800, alto: 800, alt: 'Mondongo, foto de ejemplo' },
          visible: true
        },
        {
          clave: 'rinon',
          nombre: 'Riñón',
          zona: 'Interior, bajo el lomo.',
          imagen: { src: 'img/provisional-corte-rinon.webp', ancho: 800, alto: 800, alt: 'Riñón, foto de ejemplo' },
          visible: true
        },
        {
          clave: 'lengua',
          nombre: 'Lengua',
          zona: 'Cabeza de la res.',
          imagen: { src: 'img/provisional-corte-lengua.webp', ancho: 800, alto: 800, alt: 'Lengua, foto de ejemplo' },
          visible: true
        }
      ]
    }
  ],
  especiales: [
    {
      clave: 'cortes-argentinos',
      nombre: 'Cortes argentinos',
      detalle: 'Picaña, entraña fina, bife angosto y bife ancho.',
      imagen: { src: 'img/provisional-corte-bife-angosto.webp', ancho: 800, alto: 800, alt: 'Bife angosto crudo, foto de ejemplo' },
      producto: 'cortes argentinos',
      accion: 'Pedir cortes argentinos'
    },
    {
      clave: 'costillas-americanas',
      nombre: 'Costillas americanas',
      detalle: 'Costillas de cerdo importadas de Estados Unidos.',
      imagen: { src: 'img/producto-cerdo.webp', ancho: 384, alto: 606, alt: 'Costillar de cerdo crudo' },
      producto: 'costillas americanas',
      accion: 'Pedir costillas'
    },
    {
      clave: 'productos-procesados',
      nombre: 'Productos procesados',
      detalle: 'Consulta con tu asesor qué tenemos disponible.',
      imagen: { src: 'img/procesados.webp', ancho: 626, alto: 418, alt: 'Carne fileteada sobre una tabla de madera' },
      producto: 'productos procesados',
      accion: 'Pedir procesados'
    }
  ],
  asesores: [
    {
      clave: 'horeca',
      nombre: 'Alexandra Román',
      area: 'Ventas Horeca',
      imagen: { src: 'img/alexandra-roman.webp', ancho: 303, alto: 520, alt: 'Alexandra Román' },
      whatsapp: '51970630528'
    },
    {
      clave: 'corporativa',
      nombre: 'Lesly Quispe',
      area: 'Ventas corporativas',
      imagen: { src: 'img/lesly-quispe.webp', ancho: 271, alto: 520, alt: 'Lesly Quispe' },
      whatsapp: '51970630528'
    },
    {
      clave: 'provincia',
      nombre: 'Jefferson Paz',
      area: 'Ventas provincia',
      imagen: { src: 'img/jefferson-paz.webp', ancho: 386, alto: 520, alt: 'Jefferson Paz' },
      whatsapp: '51970630528'
    },
    {
      clave: 'online',
      nombre: 'Mirian Flores',
      area: 'Ventas online',
      imagen: { src: 'img/mirian-flores.webp', ancho: 266, alto: 520, alt: 'Mirian Flores' },
      whatsapp: '51970630528'
    }
  ],
  marcas: [
    {
      clave: 'dom-porquito',
      nombre: 'Dom Porquito',
      imagen: { src: 'img/marca-dom-porquito.webp', ancho: 308, alto: 160, alt: 'Dom Porquito' },
      ancho: 150
    },
    {
      clave: 'koch-foods',
      nombre: 'Koch Foods',
      imagen: { src: 'img/marca-koch-foods.webp', ancho: 414, alto: 115, alt: 'Koch Foods' },
      ancho: 190
    },
    {
      clave: 'alliz',
      nombre: 'Alliz',
      imagen: { src: 'img/marca-alliz.webp', ancho: 224, alto: 160, alt: 'Alliz' },
      ancho: 120
    },
    {
      clave: 'estrela',
      nombre: 'Estrela Alimentos',
      imagen: { src: 'img/marca-estrela.webp', ancho: 184, alto: 160, alt: 'Estrela Alimentos' },
      ancho: 110
    },
    {
      clave: 'wholestone-farms',
      nombre: 'Wholestone Farms',
      imagen: { src: 'img/marca-wholestone-farms.webp', ancho: 322, alto: 147, alt: 'Wholestone Farms' },
      ancho: 170
    }
  ],
  campanas: [],
  pedido: {
    negocios: [
      { nombre: 'un restaurante', asesor: 'horeca' },
      { nombre: 'un hotel', asesor: 'horeca' },
      { nombre: 'un puesto de mercado', asesor: 'online' },
      { nombre: 'una distribuidora', asesor: 'corporativa' },
      { nombre: 'una empresa', asesor: 'corporativa' }
    ],
    asesorProvincia: 'provincia',
    productos: [
      { nombre: 'cortes de res' },
      { nombre: 'cortes de cerdo' },
      { nombre: 'cortes de aves' },
      { nombre: 'menudencias' },
      { nombre: 'cortes argentinos' },
      { nombre: 'costillas americanas' },
      { nombre: 'productos procesados' },
      { nombre: 'varios productos' }
    ],
    codigoEnMensaje: false
  },
  empresa: {
    razonSocial: 'Grupo Pecuario S.A.C.',
    whatsapp: '51970630528',
    correo: 'ventas@grupopecuario.pe',
    direccion: 'Av. Canto Bello 177',
    distrito: 'San Juan de Lurigancho, Lima',
    busquedaEnMapa: 'Grupo Pecuario SAC, Canto Bello 177, San Juan de Lurigancho 15408',
    facebook: 'https://www.facebook.com/GrupoPecuario/',
    tiktok: 'https://www.tiktok.com/@grupopecuario',
    instagram: 'https://www.instagram.com/grupo.pecuario/'
  },
  apariencia: { azul: '#00458b', azulNoche: '#002f60', rojo: '#d42b34' },
  seo: {
    titulo: 'Grupo Pecuario | Carne importada para negocios en todo el Perú',
    descripcion: 'Abastecemos restaurantes, mercados, distribuidores y hoteles con aves, cerdo, res y menudencias importadas. Haz tu pedido por WhatsApp.',
    imagen: { src: 'img/compartir.jpg', ancho: 1200, alto: 630, alt: 'Grupo Pecuario' }
  }
};
