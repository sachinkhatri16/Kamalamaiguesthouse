const { prisma } = require('../db')
const {
  ACTIVE_BOOKING_STATUSES,
  AIRPORT_PRICES,
  BOOKING_STATUSES,
  DINNER_PRICES,
} = require('../constants/domain')
const { getAvailability } = require('./room.service')
const httpError = require('../utils/httpError')
const {
  cleanEnum,
  cleanRequired,
  cleanText,
  normalizePhone,
  positiveInt,
} = require('../utils/sanitize')
const { formatDateKey, nightsBetween, parseStayRange } = require('../utils/date')

async function listBookings(options = {}) {
  return prisma.booking.findMany({
    include: { roomType: true },
    orderBy: { createdAt: 'desc' },
    take: options.take || 250,
  })
}

async function getBookingById(id) {
  const booking = await prisma.booking.findUnique({
    where: { id },
    include: { roomType: true },
  })
  if (!booking) throw httpError(404, 'Booking was not found.')
  return booking
}

async function createBooking(input, options = {}) {
  const { checkIn, checkOut } = parseStayRange(input.checkIn, input.checkOut)
  const roomTypeId = cleanRequired(input.roomTypeId || input.roomId, 'Room type', 80)
  const roomType = await prisma.roomType.findUnique({ where: { id: roomTypeId } })
  if (!roomType || !roomType.active) throw httpError(404, 'Room type was not found.')

  const guests = positiveInt(input.guests || 1, 'Guests')
  if (guests < roomType.minGuests || guests > roomType.capacity) {
    throw httpError(409, `${roomType.name} accepts ${formatGuestRange(roomType)}.`)
  }

  const availability = await getAvailability(checkIn, checkOut)
  const roomAvailability = availability.rooms.find((room) => room.id === roomTypeId)
  if (!roomAvailability || roomAvailability.availableRooms < 1) {
    throw httpError(409, `${roomType.name} is fully booked for the selected dates.`)
  }

  const status = cleanEnum(options.status || input.status || 'PENDING', BOOKING_STATUSES, 'Booking status')
  const nights = nightsBetween(checkIn, checkOut)
  const dinnerType = cleanText(input.dinnerType, 40) || 'chicken'
  const dinner = DINNER_PRICES[dinnerType] || DINNER_PRICES.chicken
  const dinnerIncluded = Boolean(input.dinnerIncluded)
  const airportPickup = Boolean(input.airportPickup)
  const airportDrop = Boolean(input.airportDrop)
  const totals = calculateTotals({ roomType, guests, nights, dinner, dinnerIncluded, airportPickup, airportDrop })

  return prisma.booking.create({
    data: {
      reference: await makeReference(roomTypeId, input.phone, checkIn),
      roomTypeId,
      fullName: cleanRequired(input.fullName, 'Full name', 120),
      email: cleanRequired(input.email, 'Email', 180).toLowerCase(),
      phone: cleanRequired(input.phone, 'Phone', 40),
      guests,
      checkIn,
      checkOut,
      nights,
      dinnerIncluded,
      dinnerType,
      foodNote: cleanText(input.foodNote, 500),
      airportPickup,
      airportDrop,
      roomTotal: totals.roomTotal,
      dinnerTotal: totals.dinnerTotal,
      airportTotal: totals.airportTotal,
      grandTotal: totals.grandTotal,
      status,
      source: cleanText(options.source || input.source, 40) || 'website',
      message: cleanText(input.message, 1200),
      adminNote: cleanText(input.adminNote, 600),
    },
    include: { roomType: true },
  })
}

async function updateBooking(id, input) {
  const previousBooking = await prisma.booking.findUnique({ where: { id } })
  if (!previousBooking) throw httpError(404, 'Booking was not found.')

  const data = {}
  if (input.status !== undefined) data.status = cleanEnum(input.status, BOOKING_STATUSES, 'Booking status')
  if (input.adminNote !== undefined) data.adminNote = cleanText(input.adminNote, 600)
  if (input.status === 'CANCELLED') {
    data.cancelledAt = new Date()
    data.cancelReason = cleanText(input.cancelReason, 300) || 'Cancelled by admin'
  }

  const booking = await prisma.booking.update({
    where: { id },
    data,
    include: { roomType: true },
  })

  return {
    booking,
    previousBooking,
    status: data.status,
  }
}

async function cancelBooking(id, reason) {
  const booking = await prisma.booking.findUnique({ where: { id }, include: { roomType: true } })
  if (!booking) throw httpError(404, 'Booking was not found.')

  if (booking.status === 'CANCELLED') return booking

  return prisma.booking.update({
    where: { id },
    data: {
      status: 'CANCELLED',
      cancelReason: cleanText(reason, 300) || 'Cancelled',
      cancelledAt: new Date(),
    },
    include: { roomType: true },
  })
}

async function findBookingForGuest(reference, phone) {
  const booking = await prisma.booking.findUnique({
    where: { reference: cleanRequired(reference, 'Reference', 120) },
    include: { roomType: true },
  })
  if (!booking) throw httpError(404, 'Booking was not found.')

  const providedPhone = normalizePhone(phone)
  if (!providedPhone || !normalizePhone(booking.phone).endsWith(providedPhone.slice(-7))) {
    throw httpError(403, 'Reference and phone number do not match.')
  }

  return booking
}

async function findBookingForGuestDetails(input) {
  const fullName = cleanRequired(input.fullName, 'Full name', 120).toLowerCase()
  const email = cleanRequired(input.email, 'Email', 180).toLowerCase()
  const phone = normalizePhone(input.phone)

  if (phone.length < 7 || phone.length > 15) {
    throw httpError(400, 'Phone number is required.')
  }

  const matches = await prisma.booking.findMany({
    where: {
      email,
      status: { in: ACTIVE_BOOKING_STATUSES },
    },
    include: { roomType: true },
    orderBy: { createdAt: 'desc' },
    take: 25,
  })

  const booking = matches.find((item) => (
    item.fullName.trim().toLowerCase() === fullName &&
    normalizePhone(item.phone).endsWith(phone.slice(-7))
  ))

  if (!booking) {
    throw httpError(404, 'Active booking was not found for that name, email, and phone number.')
  }

  return booking
}

async function makeReference(roomTypeId, phone, checkIn) {
  const phoneTail = normalizePhone(phone).slice(-4) || '0000'
  const base = `KGH-${roomTypeId.toUpperCase()}-${formatDateKey(checkIn).replaceAll('-', '')}-${phoneTail}`
  const existing = await prisma.booking.count({ where: { reference: { startsWith: base } } })
  return existing ? `${base}-${existing + 1}` : base
}

function calculateTotals({ roomType, guests, nights, dinner, dinnerIncluded, airportPickup, airportDrop }) {
  const roomTotal = roomType.price * nights
  const dinnerTotal = dinnerIncluded ? dinner.price * guests * nights : 0
  const airportTotal = (airportPickup ? AIRPORT_PRICES.pickup : 0) + (airportDrop ? AIRPORT_PRICES.drop : 0)
  return {
    roomTotal,
    dinnerTotal,
    airportTotal,
    grandTotal: roomTotal + dinnerTotal + airportTotal,
  }
}

function formatGuestRange(roomType) {
  if (roomType.minGuests === roomType.capacity) {
    return `${roomType.capacity} guest${roomType.capacity === 1 ? '' : 's'}`
  }
  return `${roomType.minGuests} to ${roomType.capacity} guests`
}

module.exports = {
  cancelBooking,
  createBooking,
  findBookingForGuest,
  findBookingForGuestDetails,
  getBookingById,
  listBookings,
  updateBooking,
}
