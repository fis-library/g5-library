// Formato de error común: {"code": "...", "message": "..."} y, según el caso, campos extra.
class ApiError extends Error {
  constructor(status, code, message, extra = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

module.exports = ApiError;
