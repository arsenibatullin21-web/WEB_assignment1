const fs = require('node:fs/promises');
const path = require('node:path');

function createStorage(file = path.join(__dirname, '..', 'data', 'tasks.json')) {
  let queue = Promise.resolve();

  async function readAll() {
    await fs.mkdir(path.dirname(file), { recursive: true });
    try {
      // wx создаёт файл только тогда, когда его ещё нет.
      await fs.writeFile(file, '[]', { flag: 'wx' });
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
    }
    const text = await fs.readFile(file, 'utf8');
    const tasks = JSON.parse(text);
    if (!Array.isArray(tasks)) throw new Error('Invalid storage format');
    return tasks;
  }

  async function writeAll(tasks) {
    const text = JSON.stringify(tasks, null, 2);
    const temporaryFile = file + '.tmp';
    await fs.writeFile(temporaryFile, text + '\n');
    await fs.rename(temporaryFile, file);
  }

  // Выполняем операции по очереди, чтобы два запроса не потеряли изменения.
  // action — функция обработчика. Она получает массив tasks и функцию save.
  function transaction(action) {
    async function run() {
      const tasks = await readAll();
      return action(tasks, writeAll);
    }
    const result = queue.then(run);
    // Ошибка одного запроса не должна останавливать очередь следующих запросов.
    queue = result.catch(() => {});
    return result;
  }
  return { readAll, writeAll, transaction };
}
module.exports = { createStorage };
