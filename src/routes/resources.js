"use strict";
const express = require('express');
const resources = require('../config/resources');
const crud = require('../services/crudService');
const { ok, okList, ApiError } = require('../utils/http');
const { scopeResource, ditolak } = require('../auth/izin');
const { cekRujukan, cekPortInduk } = require('../auth/port');
const { auditCtx } = require('../auth/audit');
const { diRoute } = require('../config/akses');
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
function cekNilaiPembeda(scope, body) {
    if (scope.kolom && body && scope.kolom in body && !scope.nilai.includes(String(body[scope.kolom])))
        throw ditolak();
}
const NONAKTIF = [false, 0, '0', 'false'];
function cekRoleSendiri(req, resource) {
    if (resource.table === 'app_role' && Number(req.params.id) === req.user.role_id && NONAKTIF.includes(req.body?.is_aktif)) {
        throw new ApiError(422, 'VALIDATION_ERROR', 'Validasi gagal.', [{ field: 'is_aktif', message: 'tidak bisa menonaktifkan role sendiri' }]);
    }
}
async function cekTulis(resource, scope, body, id) {
    cekNilaiPembeda(scope, body);
    if (resource.table === 'port')
        await cekPortInduk(id, body, scope.akses);
    await cekRujukan(resource.table, body, scope.akses);
}
/** Router CRUD generik untuk satu resource (dari konfigurasi resources.js). */
function resourceRouter(resource) {
    const router = express.Router();
    router.get('/', asyncHandler(async (req, res) => {
        const scope = await scopeResource(req, resource.table);
        const { rows, meta } = await crud.list(resource, req.query, scope);
        okList(res, rows, meta);
    }));
    if (resource.pk) {
        router.get('/:id', asyncHandler(async (req, res) => {
            const scope = await scopeResource(req, resource.table);
            ok(res, await crud.getById(resource, req.params.id, req.query.include, scope));
        }));
    }
    if (resource.readOnly) {
        router.all(['/', '/:id'], (req, res, next) => next(new ApiError(405, 'METHOD_NOT_ALLOWED', `${resource.table} hanya bisa dibaca lewat endpoint ini; penulisannya lewat service khusus.`)));
        return router;
    }
    router.post('/', asyncHandler(async (req, res) => {
        const scope = await scopeResource(req, resource.table);
        await cekTulis(resource, scope, req.body, null);
        const row = await crud.create(resource, req.body, scope, auditCtx(req));
        ok(res, row, 201);
    }));
    if (resource.pk) {
        const ubah = (partial) => asyncHandler(async (req, res) => {
            const scope = await scopeResource(req, resource.table);
            cekRoleSendiri(req, resource);
            await cekTulis(resource, scope, req.body, req.params.id);
            ok(res, await crud.update(resource, req.params.id, req.body, { partial }, scope, auditCtx(req)));
        });
        router.put('/:id', ubah(false));
        router.patch('/:id', ubah(true));
        router.delete('/:id', asyncHandler(async (req, res) => {
            const scope = await scopeResource(req, resource.table);
            ok(res, await crud.remove(resource, req.params.id, scope, auditCtx(req)));
        }));
    }
    return router;
}
function buildResourceRoutes() {
    const router = express.Router();
    for (const resource of resources) {
        if (!diRoute(resource.table))
            continue;
        router.use('/' + resource.slug, resourceRouter(resource));
    }
    return router;
}
module.exports = { buildResourceRoutes, asyncHandler };
