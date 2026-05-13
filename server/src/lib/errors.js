class HttpError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const notFound      = (msg, details)  => new HttpError(404, 'not_found',  msg, details);
const badRequest    = (msg, details)  => new HttpError(400, 'bad_request', msg, details);
const internal      = (msg, details)  => new HttpError(500, 'internal',   msg, details);

module.exports = { HttpError, notFound, badRequest, internal };
