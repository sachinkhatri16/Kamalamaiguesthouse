const { prisma } = require('../db')
const { ACTIVE_BOOKING_STATUSES } = require('../constants/domain')
const { getAvailability } = require('./room.service')
const { formatDateKey, parseStayDate } = require('../utils/date')
const { serializeBooking } = require('../serializers/booking.serializer')
const { serializeRoomBlock } = require('../serializers/roomBlock.serializer')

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

module.exports = {
  getAnalytics,
}
