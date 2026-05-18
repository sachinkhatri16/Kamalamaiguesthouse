const { prisma } = require('../db')
const { ROOM_BLOCK_STATUSES } = require('../constants/domain')
const { getAvailability } = require('./room.service')
const httpError = require('../utils/httpError')
const { cleanEnum, cleanRequired, cleanText, positiveInt } = require('../utils/sanitize')
const { parseStayRange } = require('../utils/date')

async function listRoomBlocks(options = {}) {
  return prisma.roomBlock.findMany({
    include: { roomType: true },
    orderBy: { createdAt: 'desc' },
    take: options.take || 250,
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

async function updateRoomBlock(id, input) {
  const data = {}
  if (input.status !== undefined) data.status = cleanEnum(input.status, ROOM_BLOCK_STATUSES, 'Room block status')
  if (input.reason !== undefined) data.reason = cleanRequired(input.reason, 'Reason', 160)
  if (input.adminNote !== undefined) data.adminNote = cleanText(input.adminNote, 600)

  return prisma.roomBlock.update({
    where: { id },
    data,
    include: { roomType: true },
  })
}

async function releaseRoomBlock(id, input) {
  return prisma.roomBlock.update({
    where: { id },
    data: {
      status: 'RELEASED',
      adminNote: cleanText(input.adminNote, 600),
    },
    include: { roomType: true },
  })
}

module.exports = {
  createRoomBlock,
  listRoomBlocks,
  releaseRoomBlock,
  updateRoomBlock,
}
