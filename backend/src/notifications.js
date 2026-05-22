const config = require('./config')
const { BOOKING_CONFIRMATION_WINDOW_LABEL } = require('./constants/domain')

const TELEGRAM_API_BASE = 'https://api.telegram.org'

async function notifyBookingConfirmed(booking, options = {}) {
  return sendNotificationMessage(buildBookingTelegramMessage(booking, 'confirmed'), options)
}

async function notifyBookingPaymentPending(booking, options = {}) {
  return sendNotificationMessage(buildBookingTelegramMessage(booking, 'payment pending'), options)
}

async function notifyBookingsPaymentPending(bookings, options = {}) {
  const bookingList = normalizeBookings(bookings)
  if (bookingList.length < 1) return []
  if (bookingList.length === 1) return notifyBookingPaymentPending(bookingList[0], options)

  return sendNotificationMessage(buildBookingBatchTelegramMessage(bookingList, 'payment pending'), options)
}

async function notifyBookingCancelled(booking, options = {}) {
  return sendNotificationMessage(buildBookingTelegramMessage(booking, 'cancelled'), options)
}

async function notifyInquiryReceived(inquiry, options = {}) {
  return sendNotificationMessage(buildInquiryTelegramMessage(inquiry), options)
}

async function sendNotificationMessage(text, options = {}) {
  return Promise.all([
    sendTelegramMessage(text, options),
    sendDiscordMessage(text, options),
  ])
}

async function sendTelegramMessage(text, options = {}) {
  const env = options.env || config
  const token = getEnv(env, 'telegramBotToken', 'TELEGRAM_BOT_TOKEN')
  const chatId = getEnv(env, 'telegramChatId', 'TELEGRAM_CHAT_ID')
  if (!token || !chatId) return { skipped: true, reason: 'Telegram token or chat id missing' }

  const fetchImpl = options.fetch || fetch
  const response = await fetchImpl(`${TELEGRAM_API_BASE}/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      disable_web_page_preview: true,
      text,
    }),
  })

  if (!response.ok) {
    const details = await response.text().catch(() => '')
    throw new Error(`Telegram message failed with ${response.status}${details ? `: ${details}` : ''}`)
  }

  return response.json().catch(() => ({ ok: true }))
}

async function sendDiscordMessage(text, options = {}) {
  const env = options.env || config
  const webhookUrl = getEnv(env, 'discordWebhookUrl', 'DISCORD_WEBHOOK_URL')
  if (!webhookUrl) return { skipped: true, reason: 'Discord webhook URL missing' }

  const fetchImpl = options.fetch || fetch
  const response = await fetchImpl(webhookUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      allowed_mentions: { parse: [] },
      content: text,
    }),
  })

  if (!response.ok) {
    const details = await response.text().catch(() => '')
    throw new Error(`Discord message failed with ${response.status}${details ? `: ${details}` : ''}`)
  }

  return response.json().catch(() => ({ ok: true }))
}

function buildBookingTelegramMessage(booking, status) {
  const specialRequests = booking.specialRequests || booking.message

  return [
    `Booking ${status}`,
    `Reference: ${booking.reference}`,
    `Status: ${booking.status || status}`,
    `Guest: ${booking.fullName}`,
    `Phone: ${booking.phone}`,
    `Email: ${booking.email}`,
    `Room: ${booking.roomType?.name || booking.roomTypeId}`,
    `Stay: ${formatDateKey(booking.checkIn)} to ${formatDateKey(booking.checkOut)}`,
    `Nights: ${booking.nights}`,
    `Guests: ${booking.guests}`,
    `Total: NPR ${booking.grandTotal}`,
    status === 'payment pending' ? `Action: Await payment, then confirm manually in admin within ${BOOKING_CONFIRMATION_WINDOW_LABEL}.` : null,
    specialRequests ? `Special requests: ${specialRequests}` : null,
    booking.cancelReason ? `Cancel reason: ${booking.cancelReason}` : null,
    booking.refundDetails ? `Refund: ${booking.refundDetails.refundPercent}% (NPR ${booking.refundDetails.refundAmount})` : null,
  ].filter(Boolean).join('\n')
}

function buildBookingBatchTelegramMessage(bookings, status) {
  const bookingList = normalizeBookings(bookings)
  const firstBooking = bookingList[0] || {}
  const references = bookingList.map((booking) => booking.reference).filter(Boolean).join(', ')
  const totalGuests = bookingList.reduce((total, booking) => total + Number(booking.guests || 0), 0)
  const grandTotal = bookingList.reduce((total, booking) => total + Number(booking.grandTotal || 0), 0)
  const specialRequests = cleanCartNote(firstBooking.specialRequests || firstBooking.message)

  return [
    `Booking ${status}`,
    `References: ${references}`,
    `Status: ${firstBooking.status || status}`,
    `Guest: ${firstBooking.fullName}`,
    `Phone: ${firstBooking.phone}`,
    `Email: ${firstBooking.email}`,
    `Stay: ${formatDateKey(firstBooking.checkIn)} to ${formatDateKey(firstBooking.checkOut)}`,
    `Nights: ${firstBooking.nights}`,
    `Rooms: ${bookingList.length}`,
    `Guests: ${totalGuests}`,
    'Room details:',
    ...summarizeBookingRooms(bookingList),
    `Total: NPR ${grandTotal}`,
    status === 'payment pending' ? `Action: Await payment, then confirm manually in admin within ${BOOKING_CONFIRMATION_WINDOW_LABEL}.` : null,
    specialRequests ? `Special requests: ${specialRequests}` : null,
  ].filter(Boolean).join('\n')
}

function buildInquiryTelegramMessage(inquiry) {
  return [
    'New inquiry',
    `Name: ${inquiry.fullName}`,
    `Email: ${inquiry.email}`,
    `Phone: ${inquiry.phone}`,
    `Message: ${inquiry.message}`,
  ].join('\n')
}

function formatDateKey(value) {
  const date = value instanceof Date ? value : new Date(value)
  return date.toISOString().slice(0, 10)
}

function summarizeBookingRooms(bookings) {
  const roomSummary = new Map()

  for (const booking of bookings) {
    const roomName = booking.roomType?.name || booking.roomTypeId
    const guests = Number(booking.guests || 0)
    const key = `${roomName}|${guests}`
    const current = roomSummary.get(key) || { count: 0, guests, roomName, total: 0 }
    current.count += 1
    current.total += Number(booking.grandTotal || 0)
    roomSummary.set(key, current)
  }

  return Array.from(roomSummary.values()).map((room) => (
    `- ${room.count} x ${room.roomName} (${room.guests} guest${room.guests === 1 ? '' : 's'} per room, NPR ${room.total})`
  ))
}

function normalizeBookings(bookings) {
  if (!Array.isArray(bookings)) return bookings ? [bookings] : []
  return bookings.filter(Boolean)
}

function cleanCartNote(message) {
  return String(message || '')
    .split('\n\n')
    .filter((part) => !part.startsWith('Booking cart:'))
    .join('\n\n')
    .trim()
}

function getEnv(env, configKey, envKey) {
  return String(env?.[configKey] || env?.[envKey] || '').trim()
}

module.exports = {
  buildBookingBatchTelegramMessage,
  buildBookingTelegramMessage,
  buildInquiryTelegramMessage,
  notifyBookingCancelled,
  notifyBookingConfirmed,
  notifyBookingPaymentPending,
  notifyBookingsPaymentPending,
  notifyInquiryReceived,
  sendDiscordMessage,
  sendNotificationMessage,
  sendTelegramMessage,
}
