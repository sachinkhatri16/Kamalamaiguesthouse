const assert = require('node:assert/strict')
const test = require('node:test')
const {
  calculateRefundDetails,
  refundPercentForDays,
} = require('../src/utils/refundPolicy')

test('refundPercentForDays follows the cancellation timing policy', () => {
  assert.equal(refundPercentForDays(7), 100)
  assert.equal(refundPercentForDays(6), 75)
  assert.equal(refundPercentForDays(3), 75)
  assert.equal(refundPercentForDays(2), 50)
  assert.equal(refundPercentForDays(1), 50)
  assert.equal(refundPercentForDays(0), 0)
})

test('calculateRefundDetails calculates days, percent and refund amount', () => {
  const details = calculateRefundDetails(
    {
      checkIn: new Date('2026-05-19T12:00:00.000Z'),
      grandTotal: 1000,
    },
    new Date('2026-05-15T03:00:00.000Z'),
  )

  assert.equal(details.daysBeforeCheckIn, 4)
  assert.equal(details.refundPercent, 75)
  assert.equal(details.refundAmount, 750)
  assert.equal(details.policyLabel, '3 to 6 days before check-in')
})
