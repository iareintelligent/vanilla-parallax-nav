const { HttpError } = require('../lib/errors');

// Single invocation path shared by REST and MCP.
async function invoke(entry, rawInput) {
  let input;
  try {
    input = entry.schema.input.parse(rawInput);
  } catch (e) {
    throw new HttpError(400, 'invalid_input', `invalid input for ${entry.name}: ${e.message}`, e.issues);
  }
  const result = await entry.handler(input);
  return result;
}

module.exports = { invoke };
