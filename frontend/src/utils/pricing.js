export function formatNpr(value) {
  return new Intl.NumberFormat('en-NP', {
    style: 'currency',
    currency: 'NPR',
    maximumFractionDigits: 0,
  }).format(value)
}

export function nightsBetween(range) {
  if (!range?.from || !range?.to) return 1

  const from = new Date(range.from)
  const to = new Date(range.to)
  from.setHours(12, 0, 0, 0)
  to.setHours(12, 0, 0, 0)

  return Math.max(1, Math.round((to.getTime() - from.getTime()) / 86400000))
}

export function roomTotal(room, nights) {
  const breakfastCharge = room.breakfast === 'Included' ? 0 : 300 * nights
  return room.price * nights + breakfastCharge
}
