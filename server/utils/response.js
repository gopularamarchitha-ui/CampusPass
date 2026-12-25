/**
 * Send a consistent JSON success response across all API endpoints.
 */
function sendSuccess(res, statusCode, message, data = null, meta = undefined) {
  const payload = {
    success: true,
    message,
    data,
  };
  if (meta !== undefined) {
    payload.meta = meta;
  }
  return res.status(statusCode).json(payload);
}

/**
 * Send a consistent JSON error response across all API endpoints.
 */
function sendError(res, statusCode, message, errors = undefined) {
  const payload = {
    success: false,
    message,
  };
  if (errors && errors.length > 0) {
    payload.errors = errors;
  }
  return res.status(statusCode).json(payload);
}

module.exports = { sendSuccess, sendError };
