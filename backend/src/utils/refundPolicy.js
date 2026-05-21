function calculateRefundDetails(booking, now = new Date()) {
  const daysBeforeCheckIn = daysUntilStay(booking.checkIn, now)
  const refundPercent = refundPercentForDays(daysBeforeCheckIn)
  const grandTotal = Number(booking.grandTotal || 0)
  const refundAmount = Math.round((grandTotal * refundPercent) / 100)

  return {
    daysBeforeCheckIn,
    refundPercent,
    refundAmount,
    policyLabel: refundPolicyLabel(refundPercent),
  }
}

function refundPercentForDays(daysBeforeCheckIn) {
  if (daysBeforeCheckIn >= 7) return 100
  if (daysBeforeCheckIn >= 3) return 75
  if (daysBeforeCheckIn >= 1) return 50
  return 0
}

function refundPolicyLabel(refundPercent) {
  if (refundPercent === 100) return '7 or more days before check-in'
  if (refundPercent === 75) return '3 to 6 days before check-in'
  if (refundPercent === 50) return '1 to 2 days before check-in'
  return 'Same day cancellation or no-show'
}

function daysUntilStay(checkIn, now) {
  const checkInDay = utcDay(checkIn)
  const currentDay = utcDay(now)
  return Math.max(0, Math.round((checkInDay.getTime() - currentDay.getTime()) / 86400000))
}

function utcDay(value) {
  const date = value instanceof Date ? value : new Date(value)
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
}

module.exports = {
  calculateRefundDetails,
  refundPercentForDays,
}
