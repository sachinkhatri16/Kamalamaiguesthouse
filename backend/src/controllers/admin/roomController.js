const { getAvailability, updateRoomType } = require('../../services/room.service')
const { parseStayRange } = require('../../utils/date')

async function listAdminRooms(req, res) {
  const { checkIn, checkOut } = parseStayRange(req.query.checkIn, req.query.checkOut, { allowMissing: true })
  res.json(await getAvailability(checkIn, checkOut))
}

async function updateAdminRoom(req, res) {
  const room = await updateRoomType(req.params.id, req.body)
  res.json({ room })
}

module.exports = {
  listAdminRooms,
  updateAdminRoom,
}
