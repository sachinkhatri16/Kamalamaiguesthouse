import pino from 'pino';

// Create a browser-compatible pino instance
const logger = pino({
  browser: {
    asObject: false,
  },
  level: import.meta.env.PROD ? 'warn' : 'debug',
});

export default logger;
