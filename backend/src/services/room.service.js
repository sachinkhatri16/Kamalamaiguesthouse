const { prisma } = require('../db')
const { AVAILABILITY_BOOKING_STATUSES } = require('../constants/domain')
const { expirePendingBookings } = require('./pendingBookingExpiry.service')
const { cleanRequired, cleanText, positiveInt } = require('../utils/sanitize')
const { formatDateKey } = require('../utils/date')

async function getAvailability(checkIn, checkOut) {
  await expirePendingBookings()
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
          status: { in: AVAILABILITY_BOOKING_STATUSES },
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

async function updateRoomType(id, input) {
  const data = {}
  if (input.name !== undefined) data.name = cleanRequired(input.name, 'Room name', 120)
  if (input.totalRooms !== undefined) data.totalRooms = positiveInt(input.totalRooms, 'Total rooms')
  if (input.price !== undefined) data.price = positiveInt(input.price, 'Price')
  if (input.minGuests !== undefined) data.minGuests = positiveInt(input.minGuests, 'Minimum guests')
  if (input.capacity !== undefined) data.capacity = positiveInt(input.capacity, 'Capacity')
  if (input.capacityText !== undefined) data.capacityText = cleanText(input.capacityText, 120)
  if (input.bedText !== undefined) data.bedText = cleanText(input.bedText, 120)
  if (input.active !== undefined) data.active = Boolean(input.active)

  return prisma.roomType.update({ where: { id }, data })
}

module.exports = {
  getAvailability,
  updateRoomType,
}
