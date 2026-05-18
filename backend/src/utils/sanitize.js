const httpError = require('./httpError')

function cleanText(value, maxLength) {
  if (value === undefined || value === null) return null
  const text = String(value).trim()
  if (!text) return null
  return text.slice(0, maxLength)
}

function cleanRequired(value, label, maxLength) {
  const text = cleanText(value, maxLength)
  if (!text) throw httpError(400, `${label} is required.`)
  return text
}

function cleanEnum(value, options, label) {
  const text = cleanText(value, 40)
  if (!text || !options.includes(text)) {
    throw httpError(400, `${label} is invalid.`)
  }
  return text
}

function positiveInt(value, label) {
  const number = Number(value)
  if (!Number.isInteger(number) || number < 1) throw httpError(400, `${label} must be a positive number.`)
  return number
}

function normalizePhone(value) {
  return String(value || '').replace(/\D/g, '')
}

module.exports = {
  cleanEnum,
  cleanRequired,
  cleanText,
  normalizePhone,
  positiveInt,
}
