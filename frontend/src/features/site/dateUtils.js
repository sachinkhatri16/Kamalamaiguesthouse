export const bsMonths = [
  { en: 'Baisakh', np: 'बैशाख' },
  { en: 'Jestha', np: 'जेठ' },
  { en: 'Asar', np: 'असार' },
  { en: 'Shrawan', np: 'श्रावण' },
  { en: 'Bhadra', np: 'भाद्र' },
  { en: 'Asoj', np: 'आश्विन' },
  { en: 'Kartik', np: 'कार्तिक' },
  { en: 'Mangsir', np: 'मंसिर' },
  { en: 'Poush', np: 'पौष' },
  { en: 'Magh', np: 'माघ' },
  { en: 'Falgun', np: 'फाल्गुन' },
  { en: 'Chaitra', np: 'चैत्र' },
]

export const weekLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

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

export function getAdCalendarCells(cursor) {
  const year = cursor.getFullYear()
  const month = cursor.getMonth()
  const firstDay = new Date(year, month, 1)
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cells = Array.from({ length: firstDay.getDay() }, () => null)

  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push({
      day,
      date: new Date(year, month, day),
      key: `ad-${year}-${month}-${day}`,
    })
  }

  return cells
}

export function getBsCalendarCells(cursor) {
  const yearInfo = bsCalendar[cursor.year] ?? bsCalendar[2083]
  const monthDays = yearInfo.monthDays[cursor.month - 1]
  const firstAdDate = bsToAd({ year: cursor.year, month: cursor.month, day: 1 })
  const cells = Array.from({ length: firstAdDate.getDay() }, () => null)

  for (let day = 1; day <= monthDays; day += 1) {
    cells.push({
      day,
      date: bsToAd({ year: cursor.year, month: cursor.month, day }),
      key: `bs-${cursor.year}-${cursor.month}-${day}`,
    })
  }

  return cells
}

export function adToBs(date) {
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

export function moveBsMonth(cursor, direction) {
  let nextYear = cursor.year
  let nextMonth = cursor.month + direction

  if (nextMonth < 1) {
    nextYear -= 1
    nextMonth = 12
  }

  if (nextMonth > 12) {
    nextYear += 1
    nextMonth = 1
  }

  if (!bsCalendar[nextYear]) return cursor
  return { year: nextYear, month: nextMonth, day: 1 }
}

export function formatAdDate(date) {
  return stripTime(date).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function formatBsDate(date) {
  const bsDate = adToBs(date)
  if (!bsDate) return 'BS date unavailable'

  return `${bsMonths[bsDate.month - 1].en} ${toNepaliNumber(bsDate.day)}, ${toNepaliNumber(bsDate.year)} BS`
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

export function toNepaliNumber(value) {
  return String(value)
    .split('')
    .map((digit) => nepaliDigits[Number(digit)] ?? digit)
    .join('')
}

export function startOfToday() {
  return stripTime(new Date())
}

export function startOfMonth(date) {
  const clean = stripTime(date)
  return new Date(clean.getFullYear(), clean.getMonth(), 1)
}

export function addDays(date, days) {
  const next = stripTime(date)
  next.setDate(next.getDate() + days)
  return next
}

export function addMonths(date, months) {
  const next = startOfMonth(date)
  next.setMonth(next.getMonth() + months)
  return next
}

export function compareDates(left, right) {
  return stripTime(left).getTime() - stripTime(right).getTime()
}

export function sameDate(left, right) {
  return compareDates(left, right) === 0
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
