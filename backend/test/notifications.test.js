const assert = require('node:assert/strict')
const test = require('node:test')
const {
  buildBookingTelegramMessage,
  buildInquiryTelegramMessage,
  notifyBookingCancelled,
  notifyBookingConfirmed,
  notifyBookingPaymentPending,
  notifyInquiryReceived,
  sendTelegramMessage,
} = require('../src/notifications')

const booking = {
  reference: 'KGH-BUDGET-20260516-1846',
  status: 'CONFIRMED',
  fullName: 'Ram Guest',
  email: 'ram@example.com',
  phone: '9764801846',
  roomTypeId: 'budget-single',
  roomType: { name: 'Budget Single' },
  checkIn: new Date('2026-05-16T12:00:00.000Z'),
  checkOut: new Date('2026-05-17T12:00:00.000Z'),
  guests: 2,
  nights: 1,
  grandTotal: 799,
}

test('buildBookingTelegramMessage includes booking and total details', () => {
  const message = buildBookingTelegramMessage(booking, 'confirmed')

  assert.match(message, /Booking confirmed/)
  assert.match(message, /Status: CONFIRMED/)
  assert.match(message, /Ram Guest/)
  assert.match(message, /ram@example\.com/)
  assert.match(message, /Budget Single/)
  assert.doesNotMatch(message, /Food/)
  assert.doesNotMatch(message, /Airport/)
  assert.match(message, /NPR 799/)
})

test('buildBookingTelegramMessage includes cancellation reason when present', () => {
  const message = buildBookingTelegramMessage({
    ...booking,
    status: 'CANCELLED',
    cancelReason: 'Customer cancelled',
  }, 'cancelled')

  assert.match(message, /Booking cancelled/)
  assert.match(message, /Cancel reason: Customer cancelled/)
})

test('buildBookingTelegramMessage includes special requests when present', () => {
  const message = buildBookingTelegramMessage({
    ...booking,
    specialRequests: 'Early check-in and quiet room please',
  }, 'confirmed')

  assert.match(message, /Special requests: Early check-in and quiet room please/)
})

test('buildBookingTelegramMessage includes refund details when present', () => {
  const message = buildBookingTelegramMessage({
    ...booking,
    status: 'CANCELLED',
    cancelReason: 'Customer cancelled',
    refundDetails: { refundPercent: 75, refundAmount: 599 },
  }, 'cancelled')

  assert.match(message, /Refund: 75% \(NPR 599\)/)
})

test('buildInquiryTelegramMessage creates admin inquiry alert', () => {
  const message = buildInquiryTelegramMessage({
    fullName: 'Sita Guest',
    email: 'sita@example.com',
    phone: '9800000000',
    message: 'Do you have a room tonight?',
  })

  assert.match(message, /New inquiry/)
  assert.match(message, /Sita Guest/)
  assert.match(message, /sita@example\.com/)
  assert.match(message, /Do you have a room tonight/)
})

test('sendTelegramMessage skips without token or chat id', async () => {
  const result = await sendTelegramMessage('Hello', { env: { TELEGRAM_BOT_TOKEN: 'token' } })

  assert.equal(result.skipped, true)
  assert.equal(result.reason, 'Telegram token or chat id missing')
})

test('sendTelegramMessage posts to Telegram when configured', async () => {
  const calls = []
  const result = await sendTelegramMessage('Hello admin', {
    env: notificationEnv(),
    fetch: async (url, options) => {
      calls.push({ url, options })
      return { ok: true, json: async () => ({ ok: true }) }
    },
  })

  assert.equal(result.ok, true)
  assert.equal(calls[0].url, 'https://api.telegram.org/bottoken-value/sendMessage')
  assert.match(calls[0].options.body, /Hello admin/)
  assert.match(calls[0].options.body, /12345/)
})

test('sendTelegramMessage throws when Telegram rejects the request', async () => {
  await assert.rejects(
    sendTelegramMessage('Hello admin', {
      env: notificationEnv(),
      fetch: async () => ({ ok: false, status: 400, text: async () => 'chat not found' }),
    }),
    /Telegram message failed with 400: chat not found/,
  )
})

test('notifyBookingConfirmed sends one Telegram notification', async () => {
  const calls = []
  await notifyBookingConfirmed(booking, {
    env: notificationEnv(),
    fetch: async (url, options) => {
      calls.push({ url, options })
      return { ok: true, json: async () => ({ ok: true }) }
    },
  })

  assert.equal(calls.length, 1)
  assert.equal(calls[0].url, 'https://api.telegram.org/bottoken-value/sendMessage')
  assert.match(calls[0].options.body, /Booking confirmed/)
})

test('notifyBookingPaymentPending sends one Telegram notification', async () => {
  const calls = []
  await notifyBookingPaymentPending({ ...booking, status: 'PENDING' }, {
    env: notificationEnv(),
    fetch: async (url, options) => {
      calls.push({ url, options })
      return { ok: true, json: async () => ({ ok: true }) }
    },
  })

  assert.equal(calls.length, 1)
  assert.equal(calls[0].url, 'https://api.telegram.org/bottoken-value/sendMessage')
  assert.match(calls[0].options.body, /Booking payment pending/)
  assert.match(calls[0].options.body, /Status: PENDING/)
})

test('notifyBookingCancelled sends cancellation notification', async () => {
  const calls = []
  await notifyBookingCancelled({ ...booking, status: 'CANCELLED', cancelReason: 'Prank booking' }, {
    env: notificationEnv(),
    fetch: async (url, options) => {
      calls.push({ url, options })
      return { ok: true, json: async () => ({ ok: true }) }
    },
  })

  assert.equal(calls.length, 1)
  assert.match(calls[0].options.body, /Booking cancelled/)
  assert.match(calls[0].options.body, /Prank booking/)
})

test('notifyInquiryReceived sends inquiry notification', async () => {
  const calls = []
  await notifyInquiryReceived({
    id: 9,
    fullName: 'Sita Guest',
    email: 'sita@example.com',
    phone: '9800000000',
    message: 'Room available?',
  }, {
    env: notificationEnv(),
    fetch: async (url, options) => {
      calls.push({ url, options })
      return { ok: true, json: async () => ({ ok: true }) }
    },
  })

  assert.equal(calls.length, 1)
  assert.match(calls[0].options.body, /New inquiry/)
  assert.match(calls[0].options.body, /Room available/)
})

function notificationEnv() {
  return {
    TELEGRAM_BOT_TOKEN: 'token-value',
    TELEGRAM_CHAT_ID: '12345',
  }
}
