const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const morgan = require('morgan')
const config = require('./config')
const apiRoutes = require('./routes')
const { noStore } = require('./middlewares/cacheControl')
const { errorHandler, notFound } = require('./middlewares/errorHandlers')

const app = express()

app.disable('etag')

app.use(helmet())
app.use(cors({
  origin: config.clientOrigin,
  credentials: true,
}))
app.use(express.json({ limit: '1mb' }))
app.use(morgan(config.isProduction ? 'combined' : 'dev'))
app.use(noStore)

app.use('/api', apiRoutes)

app.use(notFound)
app.use(errorHandler)

module.exports = app
