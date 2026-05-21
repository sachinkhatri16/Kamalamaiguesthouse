const app = require('./app')
const config = require('./config')
const { getJwtSecret } = require('./auth')
const { pool } = require('./db')
const { startPendingBookingExpiryJob } = require('./services/pendingBookingExpiry.service')
const logger = require('./utils/logger')

getJwtSecret()

const server = app.listen(config.port, () => {
  logger.info(`Kamalamai API running on http://localhost:${config.port}`)
})
const stopPendingBookingExpiryJob = startPendingBookingExpiryJob()

async function shutdown(signal) {
  logger.info(`${signal} received, closing API server`)
  stopPendingBookingExpiryJob()
  server.close(async () => {
    await pool.end()
    process.exit(0)
  })
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
