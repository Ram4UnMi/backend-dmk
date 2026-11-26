const express = require('express');
const resources = require('../config/resources');
const crud = require('../services/crudService');
const { ok, okList } = require('../utils/http');

const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

/** Router CRUD generik untuk satu resource (dari konfigurasi resources.js). */
function resourceRouter(resource) {
  const router = express.Router();

  router.get('/', asyncHandler(async (req, res) => {
    const { rows, meta } = await crud.list(resource, req.query);
    okList(res, rows, meta);
  }));

  if (resource.readOnly) return router;

  router.post('/', asyncHandler(async (req, res) => {
    const row = await crud.create(resource, req.body);
    ok(res, row, 201);
  }));

  if (resource.pk) {
    router.get('/:id', asyncHandler(async (req, res) => {
      ok(res, await crud.getById(resource, req.params.id, req.query.include));
    }));
    router.put('/:id', asyncHandler(async (req, res) => {
      ok(res, await crud.update(resource, req.params.id, req.body, { partial: false }));
    }));
    router.patch('/:id', asyncHandler(async (req, res) => {
      ok(res, await crud.update(resource, req.params.id, req.body, { partial: true }));
    }));
    router.delete('/:id', asyncHandler(async (req, res) => {
      ok(res, await crud.remove(resource, req.params.id));
    }));
  }
  return router;
}

function buildResourceRoutes() {
  const router = express.Router();
  for (const resource of resources) {
    router.use('/' + resource.slug, resourceRouter(resource));
  }
  return router;
}

module.exports = { buildResourceRoutes, asyncHandler };
