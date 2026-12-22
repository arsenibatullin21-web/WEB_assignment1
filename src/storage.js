const fs = require('node:fs/promises');
const path = require('node:path');

function createStorage(file = path.join(__dirname, '..', 'data', 'courses.json')) {
  let queue = Promise.resolve();

  async function readAll() {
    await fs.mkdir(path.dirname(file), { recursive: true });
    try {
        await fs.writeFile(file, '[]', { flag: 'wx' });
    } catch (error) {
        if (error.code !== 'EEXIST') throw error;
    }

    const records = JSON.parse(await fs.readFile(file, 'utf8'));
    if (!Array.isArray(records)) throw new Error('Invalid storage format');
    return records;
  }

  async function writeAll(records) {
    const temporary = file + '.tmp';
    await fs.writeFile(temporary, JSON.stringify(records, null, 2) + '\n');
    await fs.rename(temporary, file);
  }
  // Serialize read-modify-write operations to prevent concurrent updates being lost.
  function transaction(action) {
    const result = queue.then(async () => action(await readAll(), writeAll));
    queue = result.catch(() => {});
    return result;
  }
  return { readAll, writeAll, transaction };
}
module.exports = { createStorage };
