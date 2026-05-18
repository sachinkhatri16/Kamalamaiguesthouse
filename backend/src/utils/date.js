const httpError = require('./httpError')

function parseStayRange(checkInValue, checkOutValue, options = {}) {
  if (options.allowMissing && (!checkInValue || !checkOutValue)) {
    return { checkIn: null, checkOut: null }
  }

  const checkIn = parseStayDate(checkInValue)
  const checkOut = parseStayDate(checkOutValue)
  if (!checkIn || !checkOut) throw httpError(400, 'Check-in and check-out dates are required.')
  if (checkOut.getTime() <= checkIn.getTime()) throw httpError(400, 'Check-out must be after check-in.')

  return { checkIn, checkOut }
}

function parseStayDate(value) {
  if (!value) return null
  if (value instanceof Date) return value

  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!match) throw httpError(400, 'Use date format YYYY-MM-DD.')

  const [, year, month, day] = match.map(Number)
  return new Date(Date.UTC(year, month - 1, day, 12))
}

function nightsBetween(checkIn, checkOut) {
  return Math.max(1, Math.round((checkOut.getTime() - checkIn.getTime()) / 86400000))
}

function formatDateKey(date) {
  return date.toISOString().slice(0, 10)
}

module.exports = {
  formatDateKey,
  nightsBetween,
  parseStayDate,
  parseStayRange,
}
