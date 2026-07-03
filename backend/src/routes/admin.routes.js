const { Router } = require('express');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const createCrudController = require('../controllers/base.controller');

function createAdminRoutes(tableName, options = {}) {
  const router = Router({ mergeParams: true });
  const controller = createCrudController(tableName, options);

  const {
    middlewares = { getAll: [], getById: [], create: [], update: [], remove: [] },
  } = options;

  router.get('/', authenticate, authorize('admin', 'editor'), ...middlewares.getAll, controller.getAll);
  router.get('/:id', authenticate, authorize('admin', 'editor'), ...middlewares.getById, controller.getById);
  router.post('/', authenticate, authorize('admin', 'editor'), ...middlewares.create, controller.create);
  router.put('/:id', authenticate, authorize('admin', 'editor'), ...middlewares.update, controller.update);
  router.delete('/:id', authenticate, authorize('admin', 'editor'), ...middlewares.remove, controller.remove);

  return router;
}

const adminResources = [
  { path: 'hero', table: 'hero_slides' },
  { path: 'nosotros', table: 'nosotros' },
  { path: 'trayectoria', table: 'trayectoria' },
  { path: 'categorias', table: 'categorias' },
  { path: 'productos', table: 'productos' },
  { path: 'abastecemos', table: 'abastecemos_items' },
  { path: 'banner-distribucion', table: 'banner_distribucion' },
  { path: 'contactos', table: 'contactos' },
  { path: 'marcas', table: 'marcas_aliadas' },
  { path: 'redes', table: 'redes_sociales' },
  { path: 'usuarios', table: 'usuarios', auth: 'admin' },
];

function mountAdminRoutes(app) {
  adminResources.forEach(({ path, table, auth }) => {
    const options = {
      orderBy: 'posicion ASC, id ASC',
    };

    if (auth === 'admin') {
      options.middlewares = {
        getAll: [authorize('admin')],
        getById: [authorize('admin')],
        create: [authorize('admin')],
        update: [authorize('admin')],
        remove: [authorize('admin')],
      };
    }

    app.use(`/api/admin/${path}`, createAdminRoutes(table, options));
  });
}

module.exports = { createAdminRoutes, mountAdminRoutes };
