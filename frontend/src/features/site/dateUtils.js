const bsCalendar = {
  2083: {
    adStart: '2026-04-14',
    monthDays: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  },
  2084: {
    adStart: '2027-04-14',
    monthDays: [31, 31, 32, 31, 31, 31, 30, 29, 29, 30, 29, 31],
  },
}

const nepaliDigits = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९']

function adToBs(date) {
  const target = stripTime(date)
  const years = Object.keys(bsCalendar).map(Number)

  for (const year of years) {
    const start = parseDateInput(bsCalendar[year].adStart)
    const nextYear = bsCalendar[year + 1]?.adStart ? parseDateInput(bsCalendar[year + 1].adStart) : addDays(start, 365)

    if (compareDates(target, start) >= 0 && compareDates(target, nextYear) < 0) {
      let dayOfYear = Math.round((target.getTime() - start.getTime()) / 86400000)

      for (let month = 1; month <= 12; month += 1) {
        const monthLength = bsCalendar[year].monthDays[month - 1]
        if (dayOfYear < monthLength) {
          return { year, month, day: dayOfYear + 1 }
        }
        dayOfYear -= monthLength
      }
    }
  }

  return null
}

export function formatBsInput(date) {
  const bsDate = adToBs(date)
  if (!bsDate) return ''

  return `${bsDate.year}-${String(bsDate.month).padStart(2, '0')}-${String(bsDate.day).padStart(2, '0')}`
}

export function parseBsInput(value) {
  const normalized = fromNepaliNumber(value).trim().replace(/[./\s]+/g, '-')
  const match = normalized.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/)
  if (!match) return null

  const [, yearValue, monthValue, dayValue] = match
  const year = Number(yearValue)
  const month = Number(monthValue)
  const day = Number(dayValue)
  const monthDays = bsCalendar[year]?.monthDays
  if (!monthDays || month < 1 || month > 12) return null
  if (day < 1 || day > monthDays[month - 1]) return null

  return { year, month, day }
}

export function startOfToday() {
  return stripTime(new Date())
}

export function addDays(date, days) {
  const next = stripTime(date)
  next.setDate(next.getDate() + days)
  return next
}

export function compareDates(left, right) {
  return stripTime(left).getTime() - stripTime(right).getTime()
}

export function formatDateInput(date) {
  const clean = stripTime(date)
  const year = clean.getFullYear()
  const month = String(clean.getMonth() + 1).padStart(2, '0')
  const day = String(clean.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function bsToAd(bsDate) {
  const yearInfo = bsCalendar[bsDate.year]
  if (!yearInfo) return parseDateInput(bsCalendar[2083].adStart)

  const offset =
    yearInfo.monthDays.slice(0, bsDate.month - 1).reduce((total, days) => total + days, 0) +
    bsDate.day -
    1

  return addDays(parseDateInput(yearInfo.adStart), offset)
}

function fromNepaliNumber(value) {
  return String(value)
    .split('')
    .map((character) => {
      const digit = nepaliDigits.indexOf(character)
      return digit >= 0 ? String(digit) : character
    })
    .join('')
}

function stripTime(date) {
  const clean = new Date(date)
  clean.setHours(12, 0, 0, 0)
  return clean
}

export function parseDateInput(value) {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day, 12)
}
