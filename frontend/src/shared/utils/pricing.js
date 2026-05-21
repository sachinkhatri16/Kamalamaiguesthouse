export function formatNpr(value) {
  return new Intl.NumberFormat('en-NP', {
    style: 'currency',
    currency: 'NPR',
    maximumFractionDigits: 0,
  }).format(value)
}

export function nightsBetween(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 1

  const start = stripTime(checkIn)
  const end = stripTime(checkOut)
  const nights = Math.round((end.getTime() - start.getTime()) / 86400000)

  return Math.max(1, nights)
}

export function bookingTotal({ room, nights }) {
  const roomTotal = room.price * nights

  return {
    roomTotal,
    grandTotal: roomTotal,
  }
}

function stripTime(date) {
  const clean = new Date(date)
  clean.setHours(12, 0, 0, 0)
  return clean
}
