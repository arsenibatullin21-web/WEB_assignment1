const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { createApp } = require('../src/server');
test('API acceptance: CRUD, validation, filtering, persistence and errors', async () => {
  const dir = await fs.mkdtemp(path.join(require('node:os').tmpdir(), 'a1-test-'));
  const file = path.join(dir, 'tasks.json');
  let server;
  let base;
  async function start() { server = createApp({ file }); await new Promise(resolve => server.listen(0, '127.0.0.1', resolve)); base = `http://127.0.0.1:${server.address().port}`; }
  async function stop() { await new Promise(resolve => server.close(resolve)); }
  async function request(method, url, body) {
    const response = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json' }, ...(body === undefined ? {} : { body: typeof body === 'string' ? body : JSON.stringify(body) }) });
    const text = await response.text();
    assert.match(response.headers.get('content-type'), /application\/json/);
    return { status: response.status, headers: response.headers, body: text ? JSON.parse(text) : null };
  }
  try {
    await start();
    assert.equal((await request('GET', '/')).body.data.fullName, require('../src/config').fullName);
    assert.equal((await request('GET', '/api/tasks')).body.count, 0);
    for (const value of ['{bad', '[]', 'null', '42']) assert.equal((await request('POST', '/api/tasks', value)).status, 400);
    const invalid = await request('POST', '/api/tasks', { status: 'later', dueDate: '2027-02-30', description: 2 });
    assert.equal(invalid.body.error.details.length, 4);
    const created = await request('POST', '/api/tasks', { title: 'Test', status: 'todo', id: 'client-id', createdAt: 'fake', extra: 'ignored' });
    assert.equal(created.status, 201);
    const id = created.body.data.id;
    assert.notEqual(id, 'client-id');
    assert.equal(created.body.data.extra, undefined);
    assert.equal(created.headers.get('location'), '/api/tasks/' + id);
    assert.equal((await request('GET', '/api/tasks?status=TODO')).body.count, 1);
    assert.equal((await request('GET', '/api/tasks?status=to')).body.count, 0);
    assert.equal((await request('GET', '/api/tasks/' + id)).status, 200);
    const patched = await request('PATCH', '/api/tasks/' + id, { description: 'new', id: 'bad' });
    assert.equal(patched.body.data.title, 'Test');
    assert.equal(patched.body.data.id, id);
    const replaced = await request('PUT', '/api/tasks/' + id, { title: 'Replacement' });
    assert.equal(replaced.body.data.description, undefined);
    assert.equal(replaced.body.data.createdAt, created.body.data.createdAt);
    assert.equal((await request('PUT', '/api/tasks/' + id, {})).status, 400);
    for (const method of ['PUT', 'PATCH']) assert.equal((await request(method, '/api/tasks/missing', '{bad')).status, 404);
    const unsupported = await request('POST', '/api/tasks/' + id, {});
    assert.equal(unsupported.status, 405);
    assert.equal(unsupported.headers.get('allow'), 'GET, PUT, PATCH, DELETE');
    assert.equal((await request('GET', '/unknown')).status, 404);
    await Promise.all(Array.from({ length: 8 }, (_, i) => request('POST', '/api/tasks', { title: 'Concurrent ' + i })));
    assert.equal((await request('GET', '/api/tasks')).body.count, 9);
    await stop(); await start();
    assert.equal((await request('GET', '/api/tasks')).body.count, 9);
    const deleted = await request('DELETE', '/api/tasks/' + id);
    assert.equal(deleted.status, 204); assert.equal(deleted.body, null);
    assert.equal((await request('DELETE', '/api/tasks/' + id)).status, 404);
    await fs.writeFile(file, 'corrupt');
    const failure = await request('GET', '/api/tasks');
    assert.equal(failure.status, 500);
    assert.deepEqual(failure.body, { error: { status: 500, message: 'Internal server error' } });
    assert.equal((await request('GET', '/')).status, 200);
  } finally { if (server?.listening) await stop(); await fs.rm(dir, { recursive: true, force: true }); }
});
