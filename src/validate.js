function validate(body, partial = false) {
  const errors = [];
  const data = {};
  const fields = ['title', 'description', 'status', 'dueDate'];

  // Копируем только разрешённые поля. ID и даты сервера клиент менять не может.
  for (const field of fields) {
    if (Object.hasOwn(body, field)) {
      data[field] = body[field];
    }
  }

  if (!partial && !Object.hasOwn(data, 'title')) {
    errors.push('title is required');
  }
  if (Object.hasOwn(data, 'title')) {
    if (typeof data.title !== 'string') {
      errors.push('title must be a string');
    } else if (data.title.trim().length === 0 || data.title.length > 100) {
      errors.push('title must have 1–100 characters');
    }
  }
  if (Object.hasOwn(data, 'description') && typeof data.description !== 'string') {
    errors.push('description must be a string');
  }
  if (Object.hasOwn(data, 'status')) {
    const allowed = ['todo', 'in-progress', 'done'];
    if (!allowed.includes(data.status)) {
      errors.push('status must be one of: todo, in-progress, done');
    }
  }
  if (Object.hasOwn(data, 'dueDate') && !isValidDate(data.dueDate)) {
    errors.push('dueDate must be a valid date in YYYY-MM-DD format');
  }
  return { data, errors };
}

function isValidDate(value) {
  if (typeof value !== 'string') return false;
  // Четыре цифры года, две месяца и две дня.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return false;
  // JavaScript может превратить 30 февраля в март. Проверяем исходную дату.
  const actualDate = new Date(timestamp).toISOString().slice(0, 10);
  return actualDate === value;
}
module.exports = { validate };
