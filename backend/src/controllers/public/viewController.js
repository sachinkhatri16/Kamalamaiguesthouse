const { recordViewEvent } = require('../../services/viewEvent.service')

async function createViewEvent(req, res) {
  await recordViewEvent({
    path: req.body.path,
    page: req.body.page,
    referrer: req.body.referrer,
    userAgent: req.get('user-agent'),
  })
  res.status(204).send()
}

module.exports = {
  createViewEvent,
}
