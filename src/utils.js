function sendJson(res, status, body, headers = {}) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  for (const name of Object.keys(headers)) {
    res.setHeader(name, headers[name]);
  }
  if (status === 204) {
    res.end();
    return;
  }
  res.end(JSON.stringify(body));
}

function fail(res, status, message, details, headers) {
  const error = { status, message };
  if (details !== undefined) error.details = details;
  sendJson(res, status, { error }, headers);
}

function badRequest(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

async function parseBody(req) {
  // Собираем части запроса в одну строку.
  req.setEncoding('utf8');
  let text = '';
  for await (const chunk of req) { //chunk 1: {"title": chunk 2: "Node.js",chunk 3: ,"credits":4}
    text += chunk;
  }
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    throw badRequest('Invalid JSON');
  }
  if (body === null || Array.isArray(body) || typeof body !== 'object') {
    throw badRequest('Body must be a JSON object');
  }
  return body;
}
module.exports = { sendJson, fail, parseBody };
