const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const morgan = require('morgan')
const { prisma } = require('./db')
const { authenticateAdmin, requireAdmin: createRequireAdmin, signAdminToken } = require('./auth')
const {
  notifyBookingCancelled,
  notifyBookingConfirmed,
  notifyInquiryReceived,
} = require('./notifications')
const logger = require('./utils/logger')

const app = express()
const requireAdmin = createRequireAdmin({ prisma })
app.disable('etag')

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

app.use(helmet())
app.use(cors({
  origin: process.env.CLIENT_ORIGIN ? process.env.CLIENT_ORIGIN.split(',') : true,
  credentials: true,
}))
app.use(express.json({ limit: '1mb' }))
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'))
app.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store')
  next()
})

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'kamalamai-api' })
})

app.get('/api/rooms', asyncHandler(async (req, res) => {
  const { checkIn, checkOut } = parseStayRange(req.query.checkIn, req.query.checkOut, { allowMissing: true })
  res.json(await getAvailability(checkIn, checkOut))
}))

app.post('/api/bookings', asyncHandler(async (req, res) => {
  const booking = await createBooking(req.body, { source: 'website', status: 'CONFIRMED' })
  await sendNotificationSafe(() => notifyBookingConfirmed(booking), `Booking confirmation notification failed for ${booking.reference}`)
  res.status(201).json({ booking: serializeBooking(booking) })
}))

app.post('/api/bookings/cancel', asyncHandler(async (req, res) => {
  const booking = await findBookingForGuestDetails(req.body)
  const cancelled = await cancelBooking(booking.id, req.body.cancelReason || 'Cancelled by guest')
  await sendNotificationSafe(() => notifyBookingCancelled(cancelled), `Booking cancellation notification failed for ${cancelled.reference}`)
  res.json({ booking: serializeBooking(cancelled) })
}))

app.post('/api/bookings/:reference/cancel', asyncHandler(async (req, res) => {
  const booking = await findBookingForGuest(req.params.reference, req.body.phone)
  const cancelled = await cancelBooking(booking.id, req.body.cancelReason || 'Cancelled by guest')
  if (booking.status !== 'CANCELLED') {
    await sendNotificationSafe(() => notifyBookingCancelled(cancelled), `Booking cancellation notification failed for ${cancelled.reference}`)
  }
  res.json({ booking: serializeBooking(cancelled) })
}))

app.get('/api/bookings/:reference', asyncHandler(async (req, res) => {
  const booking = await findBookingForGuest(req.params.reference, req.query.phone)
  res.json({ booking: serializeBooking(booking) })
}))

app.post('/api/inquiries', asyncHandler(async (req, res) => {
  const inquiry = await createInquiry(req.body, { source: 'website' })
  await sendNotificationSafe(() => notifyInquiryReceived(inquiry), `Inquiry notification failed for #${inquiry.id}`)
  res.status(201).json({ inquiry: serializeInquiry(inquiry) })
}))

app.post('/api/views', asyncHandler(async (req, res) => {
  const path = cleanText(req.body.path, 180) || '/'
  await prisma.viewEvent.create({
    data: {
      path,
      page: cleanText(req.body.page, 80),
      referrer: cleanText(req.body.referrer, 240),
      userAgent: cleanText(req.get('user-agent'), 300),
    },
  })
  res.status(204).send()
}))

app.post('/api/admin/login', asyncHandler(async (req, res) => {
  const admin = await authenticateAdmin(prisma, req.body)
  const token = signAdminToken(admin)
  res.json({ token, admin })
}))

app.get('/api/admin/me', requireAdmin, asyncHandler(async (req, res) => {
  res.json({ admin: req.admin })
}))

app.get('/api/admin/analytics', requireAdmin, asyncHandler(async (_req, res) => {
  res.json(await getAnalytics())
}))

app.get('/api/admin/rooms', requireAdmin, asyncHandler(async (req, res) => {
  const { checkIn, checkOut } = parseStayRange(req.query.checkIn, req.query.checkOut, { allowMissing: true })
  res.json(await getAvailability(checkIn, checkOut))
}))

app.get('/api/admin/blocks', requireAdmin, asyncHandler(async (_req, res) => {
  const blocks = await prisma.roomBlock.findMany({
    include: { roomType: true },
    orderBy: { createdAt: 'desc' },
    take: 250,
  })
  res.json({ blocks: blocks.map(serializeRoomBlock) })
}))

app.post('/api/admin/blocks', requireAdmin, asyncHandler(async (req, res) => {
  const block = await createRoomBlock(req.body)
  res.status(201).json({ block: serializeRoomBlock(block) })
}))

app.patch('/api/admin/blocks/:id', requireAdmin, asyncHandler(async (req, res) => {
  const data = {}
  if (req.body.status !== undefined) data.status = cleanEnum(req.body.status, ROOM_BLOCK_STATUSES, 'Room block status')
  if (req.body.reason !== undefined) data.reason = cleanRequired(req.body.reason, 'Reason', 160)
  if (req.body.adminNote !== undefined) data.adminNote = cleanText(req.body.adminNote, 600)

  const block = await prisma.roomBlock.update({
    where: { id: Number(req.params.id) },
    data,
    include: { roomType: true },
  })
  res.json({ block: serializeRoomBlock(block) })
}))

app.post('/api/admin/blocks/:id/release', requireAdmin, asyncHandler(async (req, res) => {
  const block = await prisma.roomBlock.update({
    where: { id: Number(req.params.id) },
    data: {
      status: 'RELEASED',
      adminNote: cleanText(req.body.adminNote, 600),
    },
    include: { roomType: true },
  })
  res.json({ block: serializeRoomBlock(block) })
}))

app.patch('/api/admin/rooms/:id', requireAdmin, asyncHandler(async (req, res) => {
  const data = {}
  if (req.body.name !== undefined) data.name = cleanRequired(req.body.name, 'Room name', 120)
  if (req.body.totalRooms !== undefined) data.totalRooms = positiveInt(req.body.totalRooms, 'Total rooms')
  if (req.body.price !== undefined) data.price = positiveInt(req.body.price, 'Price')
  if (req.body.minGuests !== undefined) data.minGuests = positiveInt(req.body.minGuests, 'Minimum guests')
  if (req.body.capacity !== undefined) data.capacity = positiveInt(req.body.capacity, 'Capacity')
  if (req.body.capacityText !== undefined) data.capacityText = cleanText(req.body.capacityText, 120)
  if (req.body.bedText !== undefined) data.bedText = cleanText(req.body.bedText, 120)
  if (req.body.active !== undefined) data.active = Boolean(req.body.active)

  const room = await prisma.roomType.update({ where: { id: req.params.id }, data })
  res.json({ room })
}))

app.get('/api/admin/bookings', requireAdmin, asyncHandler(async (_req, res) => {
  const bookings = await prisma.booking.findMany({
    include: { roomType: true },
    orderBy: { createdAt: 'desc' },
    take: 250,
  })
  res.json({ bookings: bookings.map(serializeBooking) })
}))

app.post('/api/admin/bookings', requireAdmin, asyncHandler(async (req, res) => {
  const booking = await createBooking(req.body, { source: req.body.source || 'offline', status: req.body.status || 'CONFIRMED' })
  res.status(201).json({ booking: serializeBooking(booking) })
}))

app.post('/api/admin/bookings/:id/cancel', requireAdmin, asyncHandler(async (req, res) => {
  const current = await prisma.booking.findUnique({ where: { id: Number(req.params.id) } })
  const booking = await cancelBooking(Number(req.params.id), req.body.cancelReason || 'Cancelled by admin')
  if (current && current.status !== 'CANCELLED') {
    await sendNotificationSafe(() => notifyBookingCancelled(booking), `Booking cancellation notification failed for ${booking.reference}`)
  }
  res.json({ booking: serializeBooking(booking) })
}))

app.patch('/api/admin/bookings/:id', requireAdmin, asyncHandler(async (req, res) => {
  const current = await prisma.booking.findUnique({ where: { id: Number(req.params.id) } })
  if (!current) throw httpError(404, 'Booking was not found.')

  const data = {}
  if (req.body.status !== undefined) data.status = cleanEnum(req.body.status, BOOKING_STATUSES, 'Booking status')
  if (req.body.adminNote !== undefined) data.adminNote = cleanText(req.body.adminNote, 600)
  if (req.body.status === 'CANCELLED') {
    data.cancelledAt = new Date()
    data.cancelReason = cleanText(req.body.cancelReason, 300) || 'Cancelled by admin'
  }

  const booking = await prisma.booking.update({
    where: { id: Number(req.params.id) },
    data,
    include: { roomType: true },
  })

  if (data.status === 'CONFIRMED' && current.status !== 'CONFIRMED') {
    await sendNotificationSafe(() => notifyBookingConfirmed(booking), `Booking confirmation notification failed for ${booking.reference}`)
  }
  if (data.status === 'CANCELLED' && current.status !== 'CANCELLED') {
    await sendNotificationSafe(() => notifyBookingCancelled(booking), `Booking cancellation notification failed for ${booking.reference}`)
  }

  res.json({ booking: serializeBooking(booking) })
}))

app.get('/api/admin/inquiries', requireAdmin, asyncHandler(async (_req, res) => {
  const inquiries = await prisma.inquiry.findMany({
    orderBy: { createdAt: 'desc' },
    take: 250,
  })
  res.json({ inquiries: inquiries.map(serializeInquiry) })
}))

app.post('/api/admin/inquiries', requireAdmin, asyncHandler(async (req, res) => {
  const inquiry = await createInquiry(req.body, { source: 'admin' })
  res.status(201).json({ inquiry: serializeInquiry(inquiry) })
}))

app.patch('/api/admin/inquiries/:id', requireAdmin, asyncHandler(async (req, res) => {
  const data = {}
  if (req.body.status !== undefined) data.status = cleanEnum(req.body.status, INQUIRY_STATUSES, 'Inquiry status')
  if (req.body.adminNote !== undefined) data.adminNote = cleanText(req.body.adminNote, 600)

  const inquiry = await prisma.inquiry.update({
    where: { id: Number(req.params.id) },
    data,
  })
  res.json({ inquiry: serializeInquiry(inquiry) })
}))

app.use((req, _res, next) => {
  next(httpError(404, `Route not found: ${req.method} ${req.path}`))
})

app.use((error, _req, res, _next) => {
  const status = error.status || 500
  if (status >= 500) logger.error(error)
  res.status(status).json({ error: error.message || 'Server error' })
})

function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next)
}

async function sendNotificationSafe(action, message) {
  try {
    const results = await action()
    for (const result of results || []) {
      if (result?.skipped) {
        logger.warn({ reason: result.reason }, message)
      }
    }
  } catch (error) {
    logger.error({ error }, message)
  }
}

async function getAvailability(checkIn, checkOut) {
  const rooms = await prisma.roomType.findMany({
    where: { active: true },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
  })

  const bookedByRoom = new Map()
  const blockedByRoom = new Map()
  if (checkIn && checkOut) {
    const [bookingGroups, blockGroups] = await Promise.all([
      prisma.booking.groupBy({
        by: ['roomTypeId'],
        where: {
          status: { in: ACTIVE_BOOKING_STATUSES },
          checkIn: { lt: checkOut },
          checkOut: { gt: checkIn },
        },
        _count: { _all: true },
      }),
      prisma.roomBlock.groupBy({
        by: ['roomTypeId'],
        where: {
          status: 'ACTIVE',
          checkIn: { lt: checkOut },
          checkOut: { gt: checkIn },
        },
        _sum: { quantity: true },
      }),
    ])

    for (const group of bookingGroups) {
      bookedByRoom.set(group.roomTypeId, group._count._all)
    }

    for (const group of blockGroups) {
      blockedByRoom.set(group.roomTypeId, group._sum.quantity || 0)
    }
  }

  return {
    checkIn: checkIn ? formatDateKey(checkIn) : null,
    checkOut: checkOut ? formatDateKey(checkOut) : null,
    rooms: rooms.map((room) => {
      const bookedRooms = bookedByRoom.get(room.id) || 0
      const blockedRooms = blockedByRoom.get(room.id) || 0
      const usedRooms = Math.min(bookedRooms + blockedRooms, room.totalRooms)
      const availableRooms = Math.max(room.totalRooms - usedRooms, 0)
      return {
        id: room.id,
        name: room.name,
        totalRooms: room.totalRooms,
        bookedRooms,
        blockedRooms,
        usedRooms,
        availableRooms,
        statusLabel: availableRooms > 0 ? `${availableRooms} left` : 'All booked',
        price: room.price,
        minGuests: room.minGuests,
        capacity: room.capacity,
        capacityText: room.capacityText,
        bedText: room.bedText,
      }
    }),
  }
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

  const booking = await prisma.booking.create({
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

  return booking
}

async function createInquiry(input, options = {}) {
  return prisma.inquiry.create({
    data: {
      fullName: cleanRequired(input.fullName, 'Full name', 120),
      email: cleanRequired(input.email, 'Email', 180).toLowerCase(),
      phone: cleanRequired(input.phone, 'Phone', 40),
      message: cleanRequired(input.message, 'Message', 1200),
      source: cleanText(options.source || input.source, 40) || 'website',
      status: cleanEnum(input.status || 'OPEN', INQUIRY_STATUSES, 'Inquiry status'),
      adminNote: cleanText(input.adminNote, 600),
    },
  })
}

async function createRoomBlock(input) {
  const { checkIn, checkOut } = parseStayRange(input.checkIn, input.checkOut)
  const roomTypeId = cleanRequired(input.roomTypeId, 'Room type', 80)
  const roomType = await prisma.roomType.findUnique({ where: { id: roomTypeId } })
  if (!roomType || !roomType.active) throw httpError(404, 'Room type was not found.')

  const quantity = positiveInt(input.quantity || 1, 'Unavailable rooms')
  const availability = await getAvailability(checkIn, checkOut)
  const roomAvailability = availability.rooms.find((room) => room.id === roomTypeId)
  if (!roomAvailability || roomAvailability.availableRooms < quantity) {
    throw httpError(409, `Only ${roomAvailability?.availableRooms || 0} ${roomType.name} room${roomAvailability?.availableRooms === 1 ? '' : 's'} can be blocked for those dates.`)
  }

  return prisma.roomBlock.create({
    data: {
      roomTypeId,
      checkIn,
      checkOut,
      quantity,
      reason: cleanRequired(input.reason || 'Maintenance', 'Reason', 160),
      adminNote: cleanText(input.adminNote, 600),
      status: cleanEnum(input.status || 'ACTIVE', ROOM_BLOCK_STATUSES, 'Room block status'),
    },
    include: { roomType: true },
  })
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

async function getAnalytics() {
  const now = new Date()
  const today = parseStayDate(formatDateKey(now))
  const tomorrow = new Date(today.getTime() + 86400000)
  const last30 = new Date(now.getTime() - 30 * 86400000)

  const [
    totalBookings,
    activeBookings,
    cancelledBookings,
    completedBookings,
    openInquiries,
    totalInquiries,
    totalViews,
    last30Views,
    revenue,
    activeRevenue,
    foodBookings,
    airportBookings,
    activeBlocks,
    currentAvailability,
    bookingsByRoom,
    bookingsBySource,
    viewsByPage,
    recentBookings,
    recentBlocks,
  ] = await Promise.all([
    prisma.booking.count(),
    prisma.booking.count({ where: { status: { in: ACTIVE_BOOKING_STATUSES } } }),
    prisma.booking.count({ where: { status: 'CANCELLED' } }),
    prisma.booking.count({ where: { status: 'COMPLETED' } }),
    prisma.inquiry.count({ where: { status: 'OPEN' } }),
    prisma.inquiry.count(),
    prisma.viewEvent.count(),
    prisma.viewEvent.count({ where: { createdAt: { gte: last30 } } }),
    prisma.booking.aggregate({ where: { status: { not: 'CANCELLED' } }, _sum: { grandTotal: true } }),
    prisma.booking.aggregate({ where: { status: { in: ACTIVE_BOOKING_STATUSES } }, _sum: { grandTotal: true } }),
    prisma.booking.count({ where: { dinnerIncluded: true, createdAt: { gte: last30 } } }),
    prisma.booking.count({ where: { OR: [{ airportPickup: true }, { airportDrop: true }], createdAt: { gte: last30 } } }),
    prisma.roomBlock.count({ where: { status: 'ACTIVE' } }),
    getAvailability(today, tomorrow),
    prisma.booking.groupBy({
      by: ['roomTypeId'],
      where: { createdAt: { gte: last30 } },
      _count: { _all: true },
      _sum: { grandTotal: true },
    }),
    prisma.booking.groupBy({
      by: ['source'],
      where: { createdAt: { gte: last30 } },
      _count: { _all: true },
    }),
    prisma.viewEvent.groupBy({
      by: ['page'],
      where: { createdAt: { gte: last30 } },
      _count: { _all: true },
      orderBy: { _count: { page: 'desc' } },
      take: 12,
    }),
    prisma.booking.findMany({
      include: { roomType: true },
      orderBy: { createdAt: 'desc' },
      take: 8,
    }),
    prisma.roomBlock.findMany({
      include: { roomType: true },
      orderBy: { createdAt: 'desc' },
      take: 8,
    }),
  ])

  const totalRooms = currentAvailability.rooms.reduce((total, room) => total + room.totalRooms, 0)
  const bookedTonight = currentAvailability.rooms.reduce((total, room) => total + room.bookedRooms, 0)
  const blockedTonight = currentAvailability.rooms.reduce((total, room) => total + room.blockedRooms, 0)
  const availableTonight = currentAvailability.rooms.reduce((total, room) => total + room.availableRooms, 0)
  const allBookedRoomTypes = currentAvailability.rooms.filter((room) => room.availableRooms === 0).length
  const last30BookingCount = bookingsByRoom.reduce((total, item) => total + item._count._all, 0)

  return {
    summary: {
      totalBookings,
      activeBookings,
      cancelledBookings,
      completedBookings,
      openInquiries,
      totalInquiries,
      totalViews,
      last30Views,
      activeBlocks,
      revenueTotal: revenue._sum.grandTotal || 0,
      activeRevenue: activeRevenue._sum.grandTotal || 0,
      bookedTonight,
      blockedTonight,
      availableTonight,
      allBookedRoomTypes,
      occupancyTonight: totalRooms ? Math.round(((bookedTonight + blockedTonight) / totalRooms) * 100) : 0,
      cancellationRate: totalBookings ? Math.round((cancelledBookings / totalBookings) * 100) : 0,
      inquiryRate: totalViews ? Math.round((totalInquiries / totalViews) * 100) : 0,
      bookingConversionRate: totalViews ? Math.round((totalBookings / totalViews) * 100) : 0,
      foodAttachRate: last30BookingCount ? Math.round((foodBookings / last30BookingCount) * 100) : 0,
      airportAttachRate: last30BookingCount ? Math.round((airportBookings / last30BookingCount) * 100) : 0,
    },
    rooms: currentAvailability.rooms,
    bookingsByRoom,
    bookingsBySource: bookingsBySource.map((item) => ({
      source: item.source || 'unknown',
      bookings: item._count._all,
    })),
    viewsByPage: viewsByPage.map((item) => ({
      page: item.page || 'unknown',
      views: item._count._all,
    })),
    recentBookings: recentBookings.map(serializeBooking),
    recentBlocks: recentBlocks.map(serializeRoomBlock),
  }
}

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

async function makeReference(roomTypeId, phone, checkIn) {
  const phoneTail = normalizePhone(phone).slice(-4) || '0000'
  const base = `KGH-${roomTypeId.toUpperCase()}-${formatDateKey(checkIn).replaceAll('-', '')}-${phoneTail}`
  const existing = await prisma.booking.count({ where: { reference: { startsWith: base } } })
  return existing ? `${base}-${existing + 1}` : base
}

function formatDateKey(date) {
  return date.toISOString().slice(0, 10)
}

function serializeBooking(booking) {
  return {
    ...booking,
    checkIn: formatDateKey(booking.checkIn),
    checkOut: formatDateKey(booking.checkOut),
    createdAt: booking.createdAt.toISOString(),
    updatedAt: booking.updatedAt.toISOString(),
    cancelledAt: booking.cancelledAt ? booking.cancelledAt.toISOString() : null,
  }
}

function serializeInquiry(inquiry) {
  return {
    ...inquiry,
    createdAt: inquiry.createdAt.toISOString(),
    updatedAt: inquiry.updatedAt.toISOString(),
  }
}

function serializeRoomBlock(block) {
  return {
    ...block,
    checkIn: formatDateKey(block.checkIn),
    checkOut: formatDateKey(block.checkOut),
    createdAt: block.createdAt.toISOString(),
    updatedAt: block.updatedAt.toISOString(),
  }
}

function formatGuestRange(roomType) {
  if (roomType.minGuests === roomType.capacity) {
    return `${roomType.capacity} guest${roomType.capacity === 1 ? '' : 's'}`
  }
  return `${roomType.minGuests} to ${roomType.capacity} guests`
}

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

function httpError(status, message) {
  const error = new Error(message)
  error.status = status
  return error
}

module.exports = app
