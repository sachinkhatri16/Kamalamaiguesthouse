const { formatDateKey } = require('../utils/date')

function serializeRoomBlock(block) {
  return {
    ...block,
    checkIn: formatDateKey(block.checkIn),
    checkOut: formatDateKey(block.checkOut),
    createdAt: block.createdAt.toISOString(),
    updatedAt: block.updatedAt.toISOString(),
  }
}

module.exports = {
  serializeRoomBlock,
}
