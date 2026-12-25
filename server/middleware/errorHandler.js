/**
 * Module Owner: Gollagari Akash Reddy (Middleware & Authentication)
 * Centralized error-handling middleware with file error logging and consistent JSON responses.
 */
const multer = require('multer');
const { logError } = require('../utils/logger');
const { sendError } = require('../utils/response');

async function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error.';
  let errors = err.errors || undefined;

  if (err instanceof multer.MulterError) {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'Uploaded poster exceeds the maximum allowed size.';
    } else {
      message = `File upload error: ${err.message}`;
    }
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid identifier format for field '${err.path}'.`;
  } else if (err.name === 'ValidationError' && err.errors && !Array.isArray(err.errors)) {
    statusCode = 400;
    message = 'Database validation failed.';
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  } else if (err.code === 11000) {
    statusCode = 409;
    const duplicateField = Object.keys(err.keyPattern || {})[0] || 'record';
    message = `Duplicate value for ${duplicateField}. Record already exists.`;
  } else if (
    err.name === 'MongoServerSelectionError' ||
    err.name === 'MongoNetworkTimeoutError' ||
    (err.message && (err.message.includes('timed out') || err.message.includes('ENOTFOUND')))
  ) {
    statusCode = 503;
    message = 'Cannot reach the MongoDB Atlas database right now. Please check your internet connection or Atlas IP Access List and try again.';
  } else if (err.name === 'MongoNetworkError' || err.code === 'ECONNRESET' || (err.message && err.message.includes('ECONNRESET'))) {
    statusCode = 503;
    message = 'Temporary database connection reset. Please try again.';
  } else if (err.code === 'SQLITE_CONSTRAINT' || (err.message && err.message.includes('SQLITE_CONSTRAINT'))) {
    statusCode = err.message.includes('FOREIGN KEY') ? 400 : 409;
    message = err.message.includes('FOREIGN KEY')
      ? 'Referenced record does not exist or is in use.'
      : 'Duplicate or constraint-violating data.';
  }

  await logError({ ...err, statusCode, message, stack: err.stack }, req);

  if (res.headersSent) {
    return next(err);
  }

  return sendError(res, statusCode, message, errors);
}

module.exports = errorHandler;
