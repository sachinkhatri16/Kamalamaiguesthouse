const logger = require('../utils/logger')

async function sendNotificationSafe(action, message) {
  try {
    const results = await action()
    for (const result of results || []) {
      if (result?.skipped) {
        logger.warn({ reason: result.reason }, message)
      }
    }
  } catch (error) {
    logger.error({ error }, message)
  }
}

module.exports = {
  sendNotificationSafe,
}
