const app = require('./app')
const config = require('./config')
const { getJwtSecret } = require('./auth')
const { pool } = require('./db')
const logger = require('./utils/logger')

getJwtSecret()

const server = app.listen(config.port, () => {
  logger.info(`Kamalamai API running on http://localhost:${config.port}`)
})

async function shutdown(signal) {
  logger.info(`${signal} received, closing API server`)
  server.close(async () => {
    await pool.end()
    process.exit(0)
  })
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
