const { prisma } = require('../../db')
const { authenticateAdmin, signAdminToken } = require('../../auth')

async function loginAdmin(req, res) {
  const admin = await authenticateAdmin(prisma, req.body)
  const token = signAdminToken(admin)
  res.json({ token, admin })
}

function getCurrentAdmin(req, res) {
  res.json({ admin: req.admin })
}

module.exports = {
  getCurrentAdmin,
  loginAdmin,
}
