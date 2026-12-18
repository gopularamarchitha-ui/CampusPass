/**
 * Module Owner: Jayavarapu Navya Sree (Query API, CSV Export & Integration)
 * Request logging middleware writing HTTP access logs to console and server/logs/access.log.
 */
const morgan = require('morgan');
const { logAccess } = require('../utils/logger');

const accessStream = {
  write: (message) => {
    logAccess(message);
  },
};

const requestLogger = morgan(':date[iso] :method :url :status :res[content-length] - :response-time ms', {
  stream: accessStream,
});

module.exports = requestLogger;
