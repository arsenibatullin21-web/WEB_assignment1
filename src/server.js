const http = require('node:http');
const { createStorage } = require('./storage');
const { createHandlers } = require('./handlers');
const { createRouter } = require('./router');
const { fail } = require('./utils');

function createApp(options = {}) {
  // Создаём части приложения по очереди.
  const storage = createStorage(options.file);
  const handlers = createHandlers(storage);
  const route = createRouter(handlers);

  const server = http.createServer(async (req, res) => {
    const start = Date.now();
    res.on('finish', () => {
      const time = new Date().toISOString();
      const duration = Date.now() - start;
      console.log(`[${time}] ${req.method} ${req.url} ${res.statusCode} - ${duration}ms`);
    });

    try {
      await route(req, res);
    } catch (error) {
      if (res.headersSent || res.destroyed) {
        res.destroy();
        return;
      }
      if (error.status === 400) {
        fail(res, 400, error.message);
      } else {
        console.error(error);
        fail(res, 500, 'Internal server error');
      }
    }
  });
  return server;
}

// Этот блок запускается через npm start, но не при импорте в тестах.
if (require.main === module) {
  const port = process.env.PORT || 3000;
  const server = createApp();
  server.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
  });
}
module.exports = { createApp };
