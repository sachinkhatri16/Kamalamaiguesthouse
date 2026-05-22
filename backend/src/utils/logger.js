const pino = require('pino')
const util = require('util')
const config = require('../config')

const logger = pino({
  level: config.logLevel,
  transport: !config.isProduction ? {
    target: 'pino-pretty',
    options: {
      colorize: true,
      translateTime: 'SYS:standard',
    },
  } : undefined,
})

// Monkeypatch console functions to route through Pino
console.log = (...args) => {
  logger.info(util.format(...args))
}
console.info = (...args) => {
  logger.info(util.format(...args))
}
console.warn = (...args) => {
  logger.warn(util.format(...args))
}
console.error = (...args) => {
  if (args[0] instanceof Error) {
    logger.error(args[0], ...args.slice(1))
  } else {
    logger.error(util.format(...args))
  }
}
console.debug = (...args) => {
  logger.debug(util.format(...args))
}

module.exports = logger

