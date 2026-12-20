const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { createApp } = require('../src/server');
test('Courses API works', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'courses-'));
  const file = path.join(dir, 'courses.json');
  const server = createApp({ file });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  async function request(method, url, body) { const response = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json' }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }); return { response, body: (await response.text()) || null }; }
  try {
    assert.equal(JSON.parse((await request('GET', '/')).body).data.variant, 6);
    const created = await request('POST', '/api/courses', { title: 'Node.js', instructor: 'Teacher', level: 'beginner', credits: 4 });
    assert.equal(created.response.status, 201);
    const id = JSON.parse(created.body).data.id;
    assert.equal((await request('GET', '/api/courses?level=BEGINNER')).response.status, 200);
    assert.equal((await request('PATCH', `/api/courses/${id}`, { level: 'advanced' })).response.status, 200);
    assert.equal((await request('PUT', `/api/courses/${id}`, { title: 'Updated', instructor: 'Teacher', level: 'intermediate', credits: 5 })).response.status, 200);
    assert.equal((await request('DELETE', `/api/courses/${id}`)).response.status, 204);
    assert.equal((await request('GET', '/api/tasks')).response.status, 404);
    assert.equal((await request('POST', '/api/courses', { title: 'Bad', level: 'wrong', credits: 11 })).response.status, 400);
  } finally { await new Promise(resolve => server.close(resolve)); await fs.rm(dir, { recursive: true, force: true }); }
});
