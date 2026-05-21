const assert = require('node:assert/strict')
const test = require('node:test')
const {
  getPendingBookingExpiresAt,
  isPendingBookingExpired,
} = require('../src/utils/bookingExpiry')

test('getPendingBookingExpiresAt returns one hour after booking creation', () => {
  const expiresAt = getPendingBookingExpiresAt(new Date('2026-05-20T08:15:00.000Z'))

  assert.equal(expiresAt.toISOString(), '2026-05-20T09:15:00.000Z')
})

test('isPendingBookingExpired only expires pending bookings after the confirmation window', () => {
  const booking = {
    status: 'PENDING',
    createdAt: new Date('2026-05-20T08:00:00.000Z'),
  }

  assert.equal(isPendingBookingExpired(booking, new Date('2026-05-20T08:59:59.000Z')), false)
  assert.equal(isPendingBookingExpired(booking, new Date('2026-05-20T09:00:00.000Z')), true)
  assert.equal(isPendingBookingExpired({ ...booking, status: 'CONFIRMED' }, new Date('2026-05-20T10:00:00.000Z')), false)
})
