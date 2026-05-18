const { getAnalytics } = require('../../services/analytics.service')

async function getAdminAnalytics(_req, res) {
  res.json(await getAnalytics())
}

module.exports = {
  getAdminAnalytics,
}
