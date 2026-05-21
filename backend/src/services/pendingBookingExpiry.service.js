const { prisma } = require('../db')
const {
  BOOKING_CONFIRMATION_WINDOW_MS,
  PENDING_BOOKING_AUTO_CANCEL_REASON,
} = require('../constants/domain')
const logger = require('../utils/logger')

const DEFAULT_PENDING_EXPIRY_INTERVAL_MS = 5 * 60 * 1000

async function expirePendingBookings(now = new Date()) {
  const expiresBefore = new Date(now.getTime() - BOOKING_CONFIRMATION_WINDOW_MS)

  return prisma.booking.updateMany({
    where: {
      status: 'PENDING',
      createdAt: { lte: expiresBefore },
    },
    data: {
      status: 'CANCELLED',
      cancelledAt: now,
      cancelReason: PENDING_BOOKING_AUTO_CANCEL_REASON,
    },
  })
}

function startPendingBookingExpiryJob(options = {}) {
  const intervalMs = options.intervalMs || DEFAULT_PENDING_EXPIRY_INTERVAL_MS
  const jobLogger = options.logger || logger

  async function runExpiry() {
    try {
      const result = await expirePendingBookings()
      if (result.count > 0) {
        jobLogger.info({ count: result.count }, 'Auto-cancelled expired pending bookings')
      }
    } catch (error) {
      jobLogger.error({ error }, 'Pending booking auto-cancel job failed')
    }
  }

  const timer = setInterval(runExpiry, intervalMs)
  if (typeof timer.unref === 'function') timer.unref()
  runExpiry()

  return () => clearInterval(timer)
}

module.exports = {
  DEFAULT_PENDING_EXPIRY_INTERVAL_MS,
  expirePendingBookings,
  startPendingBookingExpiryJob,
}
