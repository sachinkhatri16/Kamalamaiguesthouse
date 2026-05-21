const { formatDateKey } = require('../utils/date')
const { calculateRefundDetails } = require('../utils/refundPolicy')
const { getPendingBookingExpiresAt } = require('../utils/bookingExpiry')
const { BOOKING_CONFIRMATION_WINDOW_HOURS } = require('../constants/domain')

function serializeBooking(booking) {
  const refundDetails = booking.refundDetails || (
    booking.status === 'CANCELLED'
      ? calculateRefundDetails(booking, booking.cancelledAt || new Date())
      : null
  )
  const pendingExpiresAt = booking.status === 'PENDING'
    ? getPendingBookingExpiresAt(booking.createdAt)
    : null

  return {
    ...booking,
    specialRequests: booking.message || null,
    refundDetails,
    checkIn: formatDateKey(booking.checkIn),
    checkOut: formatDateKey(booking.checkOut),
    createdAt: booking.createdAt.toISOString(),
    updatedAt: booking.updatedAt.toISOString(),
    cancelledAt: booking.cancelledAt ? booking.cancelledAt.toISOString() : null,
    pendingExpiresAt: pendingExpiresAt ? pendingExpiresAt.toISOString() : null,
    pendingConfirmationWindowHours: booking.status === 'PENDING' ? BOOKING_CONFIRMATION_WINDOW_HOURS : null,
  }
}

module.exports = {
  serializeBooking,
}
