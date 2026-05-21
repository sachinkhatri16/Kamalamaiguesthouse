const assert = require('node:assert/strict')
const test = require('node:test')
const { serializeBooking } = require('../src/serializers/booking.serializer')

test('serializeBooking exposes specialRequests from the stored booking message', () => {
  const booking = serializeBooking({
    id: 1,
    reference: 'KGH-BUDGET-20260519-1234',
    roomTypeId: 'budget-single',
    fullName: 'Ram Guest',
    email: 'ram@example.com',
    phone: '9800000000',
    guests: 1,
    checkIn: new Date('2026-05-19T00:00:00.000Z'),
    checkOut: new Date('2026-05-20T00:00:00.000Z'),
    nights: 1,
    roomTotal: 799,
    grandTotal: 799,
    status: 'CONFIRMED',
    source: 'website',
    message: 'Quiet room and early check-in',
    adminNote: null,
    cancelReason: null,
    cancelledAt: null,
    createdAt: new Date('2026-05-18T12:00:00.000Z'),
    updatedAt: new Date('2026-05-18T12:00:00.000Z'),
  })

  assert.equal(booking.message, 'Quiet room and early check-in')
  assert.equal(booking.specialRequests, 'Quiet room and early check-in')
  assert.equal(booking.checkIn, '2026-05-19')
  assert.equal(booking.cancelledAt, null)
})

test('serializeBooking exposes refund details for cancelled bookings', () => {
  const booking = serializeBooking({
    id: 2,
    reference: 'KGH-BUDGET-20260519-5678',
    roomTypeId: 'budget-single',
    fullName: 'Sita Guest',
    email: 'sita@example.com',
    phone: '9800000001',
    guests: 1,
    checkIn: new Date('2026-05-19T00:00:00.000Z'),
    checkOut: new Date('2026-05-20T00:00:00.000Z'),
    nights: 1,
    roomTotal: 1000,
    grandTotal: 1000,
    status: 'CANCELLED',
    source: 'website',
    message: null,
    adminNote: null,
    cancelReason: 'Guest cancelled',
    cancelledAt: new Date('2026-05-17T12:00:00.000Z'),
    createdAt: new Date('2026-05-16T12:00:00.000Z'),
    updatedAt: new Date('2026-05-17T12:00:00.000Z'),
  })

  assert.equal(booking.refundDetails.refundPercent, 50)
  assert.equal(booking.refundDetails.refundAmount, 500)
})

test('serializeBooking exposes pending confirmation expiry details', () => {
  const booking = serializeBooking({
    id: 3,
    reference: 'KGH-BUDGET-20260520-2222',
    roomTypeId: 'budget-single',
    fullName: 'Hari Guest',
    email: 'hari@example.com',
    phone: '9800000002',
    guests: 1,
    checkIn: new Date('2026-05-21T00:00:00.000Z'),
    checkOut: new Date('2026-05-22T00:00:00.000Z'),
    nights: 1,
    roomTotal: 1000,
    grandTotal: 1000,
    status: 'PENDING',
    source: 'website',
    message: null,
    adminNote: null,
    cancelReason: null,
    cancelledAt: null,
    createdAt: new Date('2026-05-20T08:30:00.000Z'),
    updatedAt: new Date('2026-05-20T08:30:00.000Z'),
  })

  assert.equal(booking.pendingExpiresAt, '2026-05-20T12:30:00.000Z')
  assert.equal(booking.pendingConfirmationWindowHours, 4)
})
