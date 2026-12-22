const fields = ['title', 'instructor', 'level', 'credits'];

function validate(body, partial = false) {
  const errors = [];
  const data = {};

  for (const key of fields)
      if (Object.hasOwn(body, key))
          data[key] = body[key];
  if (!partial && !Object.hasOwn(data, 'title'))
      errors.push('title is required');
  if (Object.hasOwn(data, 'title') && (typeof data.title !== 'string' || data.title.trim().length === 0 || data.title.length > 100))
      errors.push('title must be a string of 1–100 characters');
  if (!partial && !Object.hasOwn(data, 'instructor'))
      errors.push('instructor is required');
  if (Object.hasOwn(data, 'instructor') && typeof data.instructor !== 'string')
      errors.push('instructor must be a string');
  if (!partial && !Object.hasOwn(data, 'level'))
      errors.push('level is required');
  if (Object.hasOwn(data, 'level') && !['beginner', 'intermediate', 'advanced'].includes(data.level))
      errors.push('level must be one of: beginner, intermediate, advanced');
  if (!partial && !Object.hasOwn(data, 'credits'))
      errors.push('credits is required');
  if (Object.hasOwn(data, 'credits') && (!Number.isInteger(data.credits) || data.credits < 1 || data.credits > 10))
      errors.push('credits must be an integer from 1 to 10');
  return { data, errors };
}

module.exports = { validate };
