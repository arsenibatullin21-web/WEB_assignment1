const { fail } = require('./utils');

function createRouter(handlers) {
  async function route(req, res) {
    const url = new URL(req.url, 'http://localhost');
    const path = url.pathname;
    const method = req.method;

    if (path === '/') {
      if (method === 'GET') return handlers.info(req, res);
      return fail(res, 405, 'Method not allowed', undefined, { Allow: 'GET' });
    }

    if (path === '/api/tasks') {
      if (method === 'GET') return handlers.list(req, res, url);
      if (method === 'POST') return handlers.create(req, res);
      return fail(res, 405, 'Method not allowed', undefined, { Allow: 'GET, POST' });
    }

    // /api/tasks/123 -> ['', 'api', 'tasks', '123']
    const parts = path.split('/');
    if (parts.length === 4 && parts[1] === 'api' && parts[2] === 'tasks' && parts[3] !== '') {
      let id;
      try {
        id = decodeURIComponent(parts[3]);
      } catch {
        return fail(res, 400, 'Invalid URL encoding');
      }
      if (method === 'GET') return handlers.get(req, res, id);
      if (method === 'PUT') return handlers.replace(req, res, id);
      if (method === 'PATCH') return handlers.patch(req, res, id);
      if (method === 'DELETE') return handlers.remove(req, res, id);
      return fail(res, 405, 'Method not allowed', undefined, { Allow: 'GET, PUT, PATCH, DELETE' });
    }
    return fail(res, 404, 'Route not found');
  }
  return route;
}
module.exports = { createRouter };
