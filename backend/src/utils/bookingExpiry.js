const {
  BOOKING_CONFIRMATION_WINDOW_MS,
} = require('../constants/domain')

function getPendingBookingExpiresAt(createdAt) {
  const createdTime = new Date(createdAt).getTime()
  if (!Number.isFinite(createdTime)) return null
  return new Date(createdTime + BOOKING_CONFIRMATION_WINDOW_MS)
}

function isPendingBookingExpired(booking, now = new Date()) {
  if (!booking || booking.status !== 'PENDING') return false

  const expiresAt = getPendingBookingExpiresAt(booking.createdAt)
  if (!expiresAt) return false

  return expiresAt.getTime() <= now.getTime()
}

module.exports = {
  getPendingBookingExpiresAt,
  isPendingBookingExpired,
}
