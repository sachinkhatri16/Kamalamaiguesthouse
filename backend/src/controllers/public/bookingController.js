const {
  cancelBooking,
  createBooking,
  findBookingForGuest,
  findBookingForGuestDetails,
} = require('../../services/booking.service')
const { sendNotificationSafe } = require('../../services/notification.service')
const {
  notifyBookingCancelled,
  notifyBookingConfirmed,
} = require('../../notifications')
const { serializeBooking } = require('../../serializers/booking.serializer')

async function createWebsiteBooking(req, res) {
  const booking = await createBooking(req.body, { source: 'website', status: 'CONFIRMED' })
  await sendNotificationSafe(
    () => notifyBookingConfirmed(booking),
    `Booking confirmation notification failed for ${booking.reference}`,
  )
  res.status(201).json({ booking: serializeBooking(booking) })
}

async function cancelBookingFromDetails(req, res) {
  const booking = await findBookingForGuestDetails(req.body)
  const cancelled = await cancelBooking(booking.id, req.body.cancelReason || 'Cancelled by guest')
  await sendNotificationSafe(
    () => notifyBookingCancelled(cancelled),
    `Booking cancellation notification failed for ${cancelled.reference}`,
  )
  res.json({ booking: serializeBooking(cancelled) })
}

async function cancelBookingByReference(req, res) {
  const booking = await findBookingForGuest(req.params.reference, req.body.phone)
  const cancelled = await cancelBooking(booking.id, req.body.cancelReason || 'Cancelled by guest')
  if (booking.status !== 'CANCELLED') {
    await sendNotificationSafe(
      () => notifyBookingCancelled(cancelled),
      `Booking cancellation notification failed for ${cancelled.reference}`,
    )
  }
  res.json({ booking: serializeBooking(cancelled) })
}

async function getBookingByReference(req, res) {
  const booking = await findBookingForGuest(req.params.reference, req.query.phone)
  res.json({ booking: serializeBooking(booking) })
}

module.exports = {
  cancelBookingByReference,
  cancelBookingFromDetails,
  createWebsiteBooking,
  getBookingByReference,
}
