const logger = require('../utils/logger')
const httpError = require('../utils/httpError')

function notFound(req, _res, next) {
  next(httpError(404, `Route not found: ${req.method} ${req.path}`))
}

function errorHandler(error, _req, res, _next) {
  const status = error.status || 500
  if (status >= 500) logger.error(error)
  res.status(status).json({ error: error.message || 'Server error' })
}

module.exports = {
  errorHandler,
  notFound,
}
