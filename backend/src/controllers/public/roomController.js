const { getAvailability } = require('../../services/room.service')
const { parseStayRange } = require('../../utils/date')

async function listRooms(req, res) {
  const { checkIn, checkOut } = parseStayRange(req.query.checkIn, req.query.checkOut, { allowMissing: true })
  res.json(await getAvailability(checkIn, checkOut))
}

module.exports = {
  listRooms,
}
