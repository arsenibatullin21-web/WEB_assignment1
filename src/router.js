const { fail } = require('./utils');
function createRouter(handlers) {
  return async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    let methods;
    let id;
    if (url.pathname === '/') methods = { GET: handlers.info };
    else if (url.pathname === '/api/courses') methods = { GET: handlers.list, POST: handlers.create };
    else {
      const match = /^\/api\/courses\/([^/]+)$/.exec(url.pathname);
      if (!match) return fail(res, 404, 'Route not found');
      try { id = decodeURIComponent(match[1]); } catch { return fail(res, 400, 'Invalid URL encoding'); }
      methods = { GET: handlers.get, PUT: handlers.update, PATCH: handlers.update, DELETE: handlers.remove };
    }
    if (!Object.hasOwn(methods, req.method)) return fail(res, 405, 'Method not allowed', undefined, { Allow: Object.keys(methods).join(', ') });
    await methods[req.method](req, res, url, id);
  };
}
module.exports = { createRouter };
