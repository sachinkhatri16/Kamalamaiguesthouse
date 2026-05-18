function healthCheck(_req, res) {
  res.json({ ok: true, service: 'kamalamai-api' })
}

module.exports = {
  healthCheck,
}
