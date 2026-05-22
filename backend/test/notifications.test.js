const assert = require('node:assert/strict')
const test = require('node:test')
const {
  buildBookingBatchTelegramMessage,
  buildBookingTelegramMessage,
  buildInquiryTelegramMessage,
  notifyBookingCancelled,
  notifyBookingConfirmed,
  notifyBookingPaymentPending,
  notifyBookingsPaymentPending,
  notifyInquiryReceived,
  sendDiscordMessage,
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

test('buildBookingBatchTelegramMessage summarizes multiple bookings', () => {
  const message = buildBookingBatchTelegramMessage([
    { ...booking, reference: 'KGH-BUDGET-20260516-1846', status: 'PENDING', message: 'Quiet room\n\nBooking cart: 3 x Budget Single.' },
    { ...booking, reference: 'KGH-BUDGET-20260516-1846-2', status: 'PENDING' },
    { ...booking, reference: 'KGH-DELUXE-20260516-1846', roomTypeId: 'deluxe', roomType: { name: 'Deluxe Double' }, guests: 3, grandTotal: 1499, status: 'PENDING' },
  ], 'payment pending')

  assert.match(message, /Booking payment pending/)
  assert.match(message, /References: KGH-BUDGET-20260516-1846, KGH-BUDGET-20260516-1846-2, KGH-DELUXE-20260516-1846/)
  assert.match(message, /Rooms: 3/)
  assert.match(message, /- 2 x Budget Single \(2 guests per room, NPR 1598\)/)
  assert.match(message, /- 1 x Deluxe Double \(3 guests per room, NPR 1499\)/)
  assert.match(message, /Total: NPR 3097/)
  assert.match(message, /Special requests: Quiet room/)
  assert.doesNotMatch(message, /Booking cart:/)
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

test('sendDiscordMessage skips without webhook URL', async () => {
  const result = await sendDiscordMessage('Hello', { env: {} })

  assert.equal(result.skipped, true)
  assert.equal(result.reason, 'Discord webhook URL missing')
})

test('sendDiscordMessage posts to Discord when configured', async () => {
  const calls = []
  const result = await sendDiscordMessage('Hello admin', {
    env: notificationEnv(),
    fetch: async (url, options) => {
      calls.push({ url, options })
      return { ok: true, json: async () => ({ ok: true }) }
    },
  })

  assert.equal(result.ok, true)
  assert.equal(calls[0].url, 'https://discord.test/webhook')
  assert.match(calls[0].options.body, /Hello admin/)
  assert.match(calls[0].options.body, /allowed_mentions/)
})

test('sendDiscordMessage throws when Discord rejects the request', async () => {
  await assert.rejects(
    sendDiscordMessage('Hello admin', {
      env: notificationEnv(),
      fetch: async () => ({ ok: false, status: 400, text: async () => 'bad content' }),
    }),
    /Discord message failed with 400: bad content/,
  )
})

test('notifyBookingConfirmed sends Telegram and Discord notifications', async () => {
  const calls = []
  await notifyBookingConfirmed(booking, {
    env: notificationEnv(),
    fetch: async (url, options) => {
      calls.push({ url, options })
      return { ok: true, json: async () => ({ ok: true }) }
    },
  })

  assert.equal(calls.length, 2)
  assert.equal(calls[0].url, 'https://api.telegram.org/bottoken-value/sendMessage')
  assert.match(calls[0].options.body, /Booking confirmed/)
  assert.equal(calls[1].url, 'https://discord.test/webhook')
  assert.match(calls[1].options.body, /Booking confirmed/)
})

test('notifyBookingPaymentPending sends Telegram and Discord notifications', async () => {
  const calls = []
  await notifyBookingPaymentPending({ ...booking, status: 'PENDING' }, {
    env: notificationEnv(),
    fetch: async (url, options) => {
      calls.push({ url, options })
      return { ok: true, json: async () => ({ ok: true }) }
    },
  })

  assert.equal(calls.length, 2)
  assert.equal(calls[0].url, 'https://api.telegram.org/bottoken-value/sendMessage')
  assert.match(calls[0].options.body, /Booking payment pending/)
  assert.match(calls[0].options.body, /Status: PENDING/)
  assert.equal(calls[1].url, 'https://discord.test/webhook')
  assert.match(calls[1].options.body, /Booking payment pending/)
  assert.match(calls[1].options.body, /Status: PENDING/)
})

test('notifyBookingsPaymentPending sends Telegram and Discord notifications for multiple bookings', async () => {
  const calls = []
  await notifyBookingsPaymentPending([
    { ...booking, reference: 'KGH-BUDGET-20260516-1846', status: 'PENDING' },
    { ...booking, reference: 'KGH-BUDGET-20260516-1846-2', status: 'PENDING' },
    { ...booking, reference: 'KGH-BUDGET-20260516-1846-3', status: 'PENDING' },
  ], {
    env: notificationEnv(),
    fetch: async (url, options) => {
      calls.push({ url, options })
      return { ok: true, json: async () => ({ ok: true }) }
    },
  })

  assert.equal(calls.length, 2)
  assert.equal(calls[0].url, 'https://api.telegram.org/bottoken-value/sendMessage')
  assert.match(calls[0].options.body, /References: KGH-BUDGET-20260516-1846, KGH-BUDGET-20260516-1846-2, KGH-BUDGET-20260516-1846-3/)
  assert.equal(calls[1].url, 'https://discord.test/webhook')
  assert.match(calls[1].options.body, /References: KGH-BUDGET-20260516-1846, KGH-BUDGET-20260516-1846-2, KGH-BUDGET-20260516-1846-3/)
})

test('notifyBookingCancelled sends cancellation notifications', async () => {
  const calls = []
  await notifyBookingCancelled({ ...booking, status: 'CANCELLED', cancelReason: 'Prank booking' }, {
    env: notificationEnv(),
    fetch: async (url, options) => {
      calls.push({ url, options })
      return { ok: true, json: async () => ({ ok: true }) }
    },
  })

  assert.equal(calls.length, 2)
  assert.match(calls[0].options.body, /Booking cancelled/)
  assert.match(calls[0].options.body, /Prank booking/)
  assert.equal(calls[1].url, 'https://discord.test/webhook')
  assert.match(calls[1].options.body, /Booking cancelled/)
  assert.match(calls[1].options.body, /Prank booking/)
})

test('notifyInquiryReceived sends inquiry notifications', async () => {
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

  assert.equal(calls.length, 2)
  assert.match(calls[0].options.body, /New inquiry/)
  assert.match(calls[0].options.body, /Room available/)
  assert.equal(calls[1].url, 'https://discord.test/webhook')
  assert.match(calls[1].options.body, /New inquiry/)
  assert.match(calls[1].options.body, /Room available/)
})

function notificationEnv() {
  return {
    DISCORD_WEBHOOK_URL: 'https://discord.test/webhook',
    TELEGRAM_BOT_TOKEN: 'token-value',
    TELEGRAM_CHAT_ID: '12345',
  }
}
