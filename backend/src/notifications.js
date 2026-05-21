const config = require('./config')
const { BOOKING_CONFIRMATION_WINDOW_HOURS } = require('./constants/domain')

const TELEGRAM_API_BASE = 'https://api.telegram.org'

async function notifyBookingConfirmed(booking, options = {}) {
  return Promise.all([
    sendTelegramMessage(buildBookingTelegramMessage(booking, 'confirmed'), options),
  ])
}

async function notifyBookingPaymentPending(booking, options = {}) {
  return Promise.all([
    sendTelegramMessage(buildBookingTelegramMessage(booking, 'payment pending'), options),
  ])
}

async function notifyBookingCancelled(booking, options = {}) {
  return Promise.all([
    sendTelegramMessage(buildBookingTelegramMessage(booking, 'cancelled'), options),
  ])
}

async function notifyInquiryReceived(inquiry, options = {}) {
  return Promise.all([
    sendTelegramMessage(buildInquiryTelegramMessage(inquiry), options),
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
    status === 'payment pending' ? `Action: Await payment, then confirm manually in admin within ${BOOKING_CONFIRMATION_WINDOW_HOURS} hours.` : null,
    specialRequests ? `Special requests: ${specialRequests}` : null,
    booking.cancelReason ? `Cancel reason: ${booking.cancelReason}` : null,
    booking.refundDetails ? `Refund: ${booking.refundDetails.refundPercent}% (NPR ${booking.refundDetails.refundAmount})` : null,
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

function getEnv(env, configKey, envKey) {
  return String(env?.[configKey] || env?.[envKey] || '').trim()
}

module.exports = {
  buildBookingTelegramMessage,
  buildInquiryTelegramMessage,
  notifyBookingCancelled,
  notifyBookingConfirmed,
  notifyBookingPaymentPending,
  notifyInquiryReceived,
  sendTelegramMessage,
}
