const { randomUUID } = require('node:crypto');
const { validate } = require('./validate');
const { parseBody, sendJson, fail } = require('./utils');
const config = require('./config');

function createHandlers(storage) {
  function info(req, res) {
    const data = {
      fullName: config.fullName,
      group: config.group,
      variant: config.variant,
      variantConfirmed: config.variantConfirmed,
      resource: config.resource,
      endpoints: ['GET /', 'GET /api/tasks?status=todo', 'GET /api/tasks/:id', 'POST /api/tasks', 'PUT /api/tasks/:id', 'PATCH /api/tasks/:id', 'DELETE /api/tasks/:id']
    };
    sendJson(res, 200, { data });
  }

  // Ищем позицию задачи в массиве. -1 означает «не найдена».
  function findIndex(tasks, id) {
    for (let i = 0; i < tasks.length; i++) {
      if (tasks[i].id === id) return i;
    }
    return -1;
  }

  async function list(req, res, url) {
    await storage.transaction(async (tasks) => {
      const status = url.searchParams.get('status');
      let result = tasks;
      if (status !== null) {
        result = [];
        for (const task of tasks) {
          if (typeof task.status === 'string' && task.status.toLowerCase() === status.toLowerCase()) {
            result.push(task);
          }
        }
      }
      sendJson(res, 200, { count: result.length, data: result });
    });
  }

  async function get(req, res, id) {
    await storage.transaction(async (tasks) => {
      const index = findIndex(tasks, id);
      if (index === -1) return fail(res, 404, 'Record not found');
      sendJson(res, 200, { data: tasks[index] });
    });
  }

  async function create(req, res) {
    const body = await parseBody(req);
    const result = validate(body);
    if (result.errors.length > 0) {
      return fail(res, 400, 'Validation failed', result.errors);
    }
    const task = result.data;
    const now = new Date().toISOString();
    task.id = randomUUID();
    task.createdAt = now;
    task.updatedAt = now;
    await storage.transaction(async (tasks, save) => {
      tasks.push(task);
      await save(tasks);
    });
    sendJson(res, 201, { data: task }, { Location: '/api/tasks/' + task.id });
  }

  async function replace(req, res, id) {
    await storage.transaction(async (tasks, save) => {
      const index = findIndex(tasks, id);
      if (index === -1) return fail(res, 404, 'Record not found');
      const body = await parseBody(req);
      const result = validate(body);
      if (result.errors.length > 0) {
        return fail(res, 400, 'Validation failed', result.errors);
      }
      // PUT: новый объект заменяет старые пользовательские поля.
      const replacement = result.data;
      replacement.id = tasks[index].id;
      replacement.createdAt = tasks[index].createdAt;
      replacement.updatedAt = new Date().toISOString();
      tasks[index] = replacement;
      await save(tasks);
      sendJson(res, 200, { data: replacement });
    });
  }

  async function patch(req, res, id) {
    await storage.transaction(async (tasks, save) => {
      const index = findIndex(tasks, id);
      if (index === -1) return fail(res, 404, 'Record not found');
      const body = await parseBody(req);
      const result = validate(body, true);
      if (result.errors.length > 0) {
        return fail(res, 400, 'Validation failed', result.errors);
      }
      // PATCH: меняем только переданные поля.
      const task = tasks[index];
      for (const field of Object.keys(result.data)) {
        task[field] = result.data[field];
      }
      task.updatedAt = new Date().toISOString();
      await save(tasks);
      sendJson(res, 200, { data: task });
    });
  }

  async function remove(req, res, id) {
    await storage.transaction(async (tasks, save) => {
      const index = findIndex(tasks, id);
      if (index === -1) return fail(res, 404, 'Record not found');
      tasks.splice(index, 1);
      await save(tasks);
      sendJson(res, 204);
    });
  }
  return { info, list, get, create, replace, patch, remove };
}
module.exports = { createHandlers };
