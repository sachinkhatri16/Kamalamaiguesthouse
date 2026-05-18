const { prisma } = require('../db')
const { cleanText } = require('../utils/sanitize')

async function recordViewEvent(input) {
  return prisma.viewEvent.create({
    data: {
      path: cleanText(input.path, 180) || '/',
      page: cleanText(input.page, 80),
      referrer: cleanText(input.referrer, 240),
      userAgent: cleanText(input.userAgent, 300),
    },
  })
}

module.exports = {
  recordViewEvent,
}
