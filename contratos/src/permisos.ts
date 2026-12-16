export const permisos = {
  'contenido.ver': 'Ver contenido',
  'contenido.editar': 'Crear y editar borradores',
  'contenido.publicar': 'Publicar, retirar y restaurar',
  'multimedia.revisar': 'Aprobar imágenes provisionales',
  'pedidos.ver': 'Ver pedidos y métricas',
  'pedidos.confirmar': 'Confirmar ventas',
  'usuarios.administrar': 'Usuarios',
  'auditoria.ver': 'Auditoría',
} as const;
export type Permiso = keyof typeof permisos;

export const roles = {
  administrador: { nombre: 'Administrador', permisos: Object.keys(permisos) as Permiso[] },
  publicador: { nombre: 'Publicador', permisos: ['contenido.ver', 'contenido.editar', 'contenido.publicar', 'multimedia.revisar', 'pedidos.ver'] },
  editor: { nombre: 'Editor', permisos: ['contenido.ver', 'contenido.editar'] },
  comercial: { nombre: 'Comercial', permisos: ['contenido.ver', 'pedidos.ver', 'pedidos.confirmar'] },
  analista: { nombre: 'Analista', permisos: ['contenido.ver', 'pedidos.ver'] },
} satisfies Record<string, { nombre: string; permisos: Permiso[] }>;
export type Rol = keyof typeof roles;
export const nombresDeRol = Object.keys(roles) as [Rol, ...Rol[]];
export const puede = (rol: Rol, permiso: Permiso) => (roles[rol].permisos as Permiso[]).includes(permiso);

export const procedencias = {
  corporativa: { nombre: 'Propia de la empresa', provisional: false },
  'marca-aliada': { nombre: 'De una marca aliada', provisional: false },
  'banco-con-licencia': { nombre: 'De un banco de imágenes', provisional: true },
  'generada-con-ia': { nombre: 'Hecha con IA', provisional: true },
  marcador: { nombre: 'De relleno', provisional: true },
} as const;
export type Procedencia = keyof typeof procedencias;
export const nombresDeProcedencia = Object.keys(procedencias) as [Procedencia, ...Procedencia[]];
