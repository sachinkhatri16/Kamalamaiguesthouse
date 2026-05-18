const { formatDateKey } = require('../utils/date')

function serializeBooking(booking) {
  return {
    ...booking,
    checkIn: formatDateKey(booking.checkIn),
    checkOut: formatDateKey(booking.checkOut),
    createdAt: booking.createdAt.toISOString(),
    updatedAt: booking.updatedAt.toISOString(),
    cancelledAt: booking.cancelledAt ? booking.cancelledAt.toISOString() : null,
  }
}

module.exports = {
  serializeBooking,
}
