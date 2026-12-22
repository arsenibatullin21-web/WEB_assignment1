const { randomUUID } = require('node:crypto');
const { validate } = require('./validate');
const { parseBody, sendJson, fail } = require('./utils');
const config = require('./config');
const endpoints = ['GET /', 'GET /api/courses?level=beginner', 'GET /api/courses/:id', 'POST /api/courses', 'PUT /api/courses/:id', 'PATCH /api/courses/:id', 'DELETE /api/courses/:id'];

function createHandlers(storage) {
  return {
    info: (_req, res) => sendJson(res, 200, {
        data: { ...config, endpoints }
    }),

    list: async (_req, res, url) => {
      let records = await storage.transaction(async records => records);
      if (url.searchParams.has('level'))
          records = records.filter(record => typeof record.level === 'string' && record.level.toLowerCase() === url.searchParams.get('level').toLowerCase());
      sendJson(res, 200, { count: records.length, data: records });
    },

    get: async (_req, res, _url, id) => {
      const record = await storage.transaction(async records => records.find(record => record.id === id));
      if (!record)
          return fail(res, 404, 'Record not found');
      sendJson(res, 200, { data: record });
    },

    create: async (req, res) => {
      const { data, errors } = validate(await parseBody(req));
      if (errors.length)
          return fail(res, 400, 'Validation failed', errors);

      const now = new Date().toISOString();
      const record = { ...data, id: randomUUID(), createdAt: now, updatedAt: now };
      await storage.transaction(async (records, save) => { records.push(record); await save(records); });
      sendJson(res, 201, { data: record }, { Location: '/api/tasks/' + record.id });
    },

    update: async (req, res, _url, id) => storage.transaction(async (records, save) => {
      const index = records.findIndex(record => record.id === id);
      if (index < 0)
          return fail(res, 404, 'Record not found');

      const { data, errors } = validate(await parseBody(req), req.method === 'PATCH');

      if (errors.length)
          return fail(res, 400, 'Validation failed', errors);

      const old = records[index];
      records[index] = { ...(req.method === 'PATCH' ? old : {}), ...data, id: old.id, createdAt: old.createdAt, updatedAt: new Date().toISOString() };
      await save(records);
      sendJson(res, 200, { data: records[index] });
    }),

    remove: async (_req, res, _url, id) => storage.transaction(async (records, save) => {
      const index = records.findIndex(record => record.id === id);
      if (index < 0)
          return fail(res, 404, 'Record not found');

      records.splice(index, 1);
      await save(records);
      sendJson(res, 204);
    })
  };
}
module.exports = { createHandlers };
