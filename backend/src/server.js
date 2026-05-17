const app = require('./app')
const { getJwtSecret } = require('./auth')
const { pool } = require('./db')
const logger = require('./utils/logger')

const port = Number(process.env.PORT || 4000)

getJwtSecret()

const server = app.listen(port, () => {
  logger.info(`Kamalamai API running on http://localhost:${port}`)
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
