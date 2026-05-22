const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const morgan = require('morgan')
const config = require('./config')
const apiRoutes = require('./routes')
const { noStore } = require('./middlewares/cacheControl')
const { errorHandler, notFound } = require('./middlewares/errorHandlers')

const app = express()
const allowedOrigins = [
  'http://localhost:5173',
  'https://kamalamaiguesthouse.tech',
  'https://www.kamalamaiguesthouse.tech',
  'https://kamalamaiguesthouse.pages.dev',
]

app.disable('etag')
app.set('trust proxy', 1)

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true)
    }

    return callback(new Error('Not allowed by CORS'))
  },
  credentials: true,
}))
app.use(helmet())
app.use(express.json({ limit: '1mb' }))
app.use(morgan(config.isProduction ? 'combined' : 'dev'))
app.use(noStore)

app.use('/api', apiRoutes)

app.use(notFound)
app.use(errorHandler)

module.exports = app
