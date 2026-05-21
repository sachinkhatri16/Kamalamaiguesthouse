const { prisma } = require('../db')
const {
  BOOKING_STATUSES,
  CANCELLABLE_BOOKING_STATUSES,
} = require('../constants/domain')
const { getAvailability } = require('./room.service')
const { expirePendingBookings } = require('./pendingBookingExpiry.service')
const httpError = require('../utils/httpError')
const {
  cleanEnum,
  cleanRequired,
  cleanText,
  normalizePhone,
  positiveInt,
} = require('../utils/sanitize')
const { formatDateKey, nightsBetween, parseStayRange } = require('../utils/date')
const { calculateRefundDetails } = require('../utils/refundPolicy')

async function listBookings(options = {}) {
  await expirePendingBookings()
  return prisma.booking.findMany({
    include: { roomType: true },
    orderBy: { createdAt: 'desc' },
    take: options.take || 250,
  })
}

async function getBookingById(id) {
  await expirePendingBookings()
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
  const totals = calculateTotals({ roomType, nights })
  const specialRequests = cleanText(input.specialRequests ?? input.message, 1200)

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
      roomTotal: totals.roomTotal,
      grandTotal: totals.grandTotal,
      status,
      source: cleanText(options.source || input.source, 40) || 'website',
      message: specialRequests,
      adminNote: cleanText(input.adminNote, 600),
    },
    include: { roomType: true },
  })
}

async function createCartBookings(input, options = {}) {
  const items = normalizeBookingItems(input)
  const { checkIn, checkOut } = parseStayRange(input.checkIn, input.checkOut)
  const roomTypeIds = [...new Set(items.map((item) => item.roomTypeId))]
  const roomTypes = await prisma.roomType.findMany({
    where: {
      id: { in: roomTypeIds },
      active: true,
    },
  })
  const roomTypesById = new Map(roomTypes.map((roomType) => [roomType.id, roomType]))
  const availability = await getAvailability(checkIn, checkOut)
  const availabilityById = new Map(availability.rooms.map((room) => [room.id, room]))
  const requestedByRoomType = new Map()

  for (const item of items) {
    const roomType = roomTypesById.get(item.roomTypeId)
    if (!roomType) throw httpError(404, 'Room type was not found.')
    if (item.guests < roomType.minGuests || item.guests > roomType.capacity) {
      throw httpError(409, `${roomType.name} accepts ${formatGuestRange(roomType)}.`)
    }
    requestedByRoomType.set(item.roomTypeId, (requestedByRoomType.get(item.roomTypeId) || 0) + item.quantity)
  }

  for (const [roomTypeId, quantity] of requestedByRoomType.entries()) {
    const roomType = roomTypesById.get(roomTypeId)
    const roomAvailability = availabilityById.get(roomTypeId)
    if (!roomAvailability || roomAvailability.availableRooms < quantity) {
      throw httpError(409, `${roomType.name} has only ${roomAvailability?.availableRooms || 0} room${roomAvailability?.availableRooms === 1 ? '' : 's'} available for the selected dates.`)
    }
  }

  const totalRooms = items.reduce((total, item) => total + item.quantity, 0)
  const cartSummary = items
    .map((item) => {
      const roomType = roomTypesById.get(item.roomTypeId)
      return `${item.quantity} x ${roomType.name} (${item.guests} guest${item.guests === 1 ? '' : 's'} per room)`
    })
    .join('; ')
  const bookings = []
  let sequence = 1

  for (const item of items) {
    const roomType = roomTypesById.get(item.roomTypeId)
    for (let count = 0; count < item.quantity; count += 1) {
      bookings.push(await createBooking({
        ...input,
        roomTypeId: item.roomTypeId,
        guests: item.guests,
        specialRequests: buildCartSpecialRequests(input, cartSummary, roomType, sequence, totalRooms),
      }, options))
      sequence += 1
    }
  }

  return bookings
}

async function updateBooking(id, input) {
  await expirePendingBookings()
  const previousBooking = await prisma.booking.findUnique({ where: { id }, include: { roomType: true } })
  if (!previousBooking) throw httpError(404, 'Booking was not found.')

  const data = {}
  if (input.status !== undefined) data.status = cleanEnum(input.status, BOOKING_STATUSES, 'Booking status')
  if (input.adminNote !== undefined) data.adminNote = cleanText(input.adminNote, 600)
  if (data.status === 'CONFIRMED' && previousBooking.status !== 'CONFIRMED') {
    if (previousBooking.status !== 'PENDING') {
      throw httpError(409, 'Only pending bookings can be confirmed.')
    }
    const availability = await getAvailability(previousBooking.checkIn, previousBooking.checkOut)
    const roomAvailability = availability.rooms.find((room) => room.id === previousBooking.roomTypeId)
    if (!roomAvailability || roomAvailability.availableRooms < 1) {
      throw httpError(409, `${previousBooking.roomType?.name || 'Room'} is already fully booked for those dates.`)
    }
  }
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
  await expirePendingBookings()
  const booking = await prisma.booking.findUnique({ where: { id }, include: { roomType: true } })
  if (!booking) throw httpError(404, 'Booking was not found.')

  if (booking.status === 'CANCELLED') return booking

  const refundDetails = calculateRefundDetails(booking)
  const cancelled = await prisma.booking.update({
    where: { id },
    data: {
      status: 'CANCELLED',
      cancelReason: cleanText(reason, 300) || 'Cancelled',
      cancelledAt: new Date(),
    },
    include: { roomType: true },
  })

  return {
    ...cancelled,
    refundDetails,
  }
}

async function findBookingForGuest(reference, phone) {
  await expirePendingBookings()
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
  await expirePendingBookings()
  const fullName = cleanRequired(input.fullName, 'Full name', 120).toLowerCase()
  const email = cleanRequired(input.email, 'Email', 180).toLowerCase()
  const phone = normalizePhone(input.phone)
  const roomTypeId = cleanRequired(input.roomTypeId || input.roomId, 'Room type', 80)

  if (phone.length < 7 || phone.length > 15) {
    throw httpError(400, 'Phone number is required.')
  }

  const matches = await prisma.booking.findMany({
    where: {
      email,
      roomTypeId,
      status: { in: CANCELLABLE_BOOKING_STATUSES },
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
    throw httpError(404, 'Active booking was not found for that name, email, phone number, and room type.')
  }

  return booking
}

async function makeReference(roomTypeId, phone, checkIn) {
  const phoneTail = normalizePhone(phone).slice(-4) || '0000'
  const base = `KGH-${roomTypeId.toUpperCase()}-${formatDateKey(checkIn).replaceAll('-', '')}-${phoneTail}`
  const existing = await prisma.booking.count({ where: { reference: { startsWith: base } } })
  return existing ? `${base}-${existing + 1}` : base
}

function calculateTotals({ roomType, nights }) {
  const roomTotal = roomType.price * nights
  return {
    roomTotal,
    grandTotal: roomTotal,
  }
}

function formatGuestRange(roomType) {
  if (roomType.minGuests === roomType.capacity) {
    return `${roomType.capacity} guest${roomType.capacity === 1 ? '' : 's'}`
  }
  return `${roomType.minGuests} to ${roomType.capacity} guests`
}

function normalizeBookingItems(input) {
  if (!Array.isArray(input.items) || input.items.length < 1) {
    return [{
      roomTypeId: cleanRequired(input.roomTypeId || input.roomId, 'Room type', 80),
      quantity: 1,
      guests: positiveInt(input.guests || 1, 'Guests'),
    }]
  }

  return input.items.map((item, index) => ({
    roomTypeId: cleanRequired(item.roomTypeId || item.roomId, `Room type ${index + 1}`, 80),
    quantity: positiveInt(item.quantity || 1, `Room quantity ${index + 1}`),
    guests: positiveInt(item.guests || 1, `Guests ${index + 1}`),
  }))
}

function buildCartSpecialRequests(input, cartSummary, roomType, sequence, totalRooms) {
  const guestRequest = cleanText(input.specialRequests ?? input.message, 800)
  const cartNote = `Booking cart: ${cartSummary}. Room ${sequence} of ${totalRooms}: ${roomType.name}.`
  return [guestRequest, cartNote].filter(Boolean).join('\n\n')
}

module.exports = {
  cancelBooking,
  createBooking,
  createCartBookings,
  findBookingForGuest,
  findBookingForGuestDetails,
  getBookingById,
  listBookings,
  updateBooking,
}
