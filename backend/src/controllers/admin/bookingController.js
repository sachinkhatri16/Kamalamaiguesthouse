const {
  cancelBooking,
  createBooking,
  getBookingById,
  listBookings,
  updateBooking,
} = require('../../services/booking.service')
const { sendNotificationSafe } = require('../../services/notification.service')
const {
  notifyBookingCancelled,
  notifyBookingConfirmed,
} = require('../../notifications')
const { serializeBooking } = require('../../serializers/booking.serializer')

async function listAdminBookings(_req, res) {
  const bookings = await listBookings()
  res.json({ bookings: bookings.map(serializeBooking) })
}

async function createAdminBooking(req, res) {
  const booking = await createBooking(req.body, {
    source: req.body.source || 'offline',
    status: req.body.status || 'CONFIRMED',
  })
  res.status(201).json({ booking: serializeBooking(booking) })
}

async function cancelAdminBooking(req, res) {
  const previousBooking = await getBookingById(Number(req.params.id))
  const booking = await cancelBooking(Number(req.params.id), req.body.cancelReason || 'Cancelled by admin')
  if (previousBooking.status !== 'CANCELLED') {
    await sendNotificationSafe(
      () => notifyBookingCancelled(booking),
      `Booking cancellation notification failed for ${booking.reference}`,
    )
  }
  res.json({ booking: serializeBooking(booking) })
}

async function updateAdminBooking(req, res) {
  const { booking, previousBooking, status } = await updateBooking(Number(req.params.id), req.body)

  if (status === 'CONFIRMED' && previousBooking.status !== 'CONFIRMED') {
    await sendNotificationSafe(
      () => notifyBookingConfirmed(booking),
      `Booking confirmation notification failed for ${booking.reference}`,
    )
  }
  if (status === 'CANCELLED' && previousBooking.status !== 'CANCELLED') {
    await sendNotificationSafe(
      () => notifyBookingCancelled(booking),
      `Booking cancellation notification failed for ${booking.reference}`,
    )
  }

  res.json({ booking: serializeBooking(booking) })
}

module.exports = {
  cancelAdminBooking,
  createAdminBooking,
  listAdminBookings,
  updateAdminBooking,
}
