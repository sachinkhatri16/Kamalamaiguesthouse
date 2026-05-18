const ACTIVE_BOOKING_STATUSES = ['PENDING', 'CONFIRMED']
const BOOKING_STATUSES = ['PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED', 'NO_SHOW']
const INQUIRY_STATUSES = ['OPEN', 'REPLIED', 'CLOSED']
const ROOM_BLOCK_STATUSES = ['ACTIVE', 'RELEASED']

const DINNER_PRICES = {
  chicken: { label: 'Chicken khana', price: 350 },
  veg: { label: 'Veg khana', price: 250 },
}

const AIRPORT_PRICES = {
  pickup: 800,
  drop: 800,
}

module.exports = {
  ACTIVE_BOOKING_STATUSES,
  AIRPORT_PRICES,
  BOOKING_STATUSES,
  DINNER_PRICES,
  INQUIRY_STATUSES,
  ROOM_BLOCK_STATUSES,
}
