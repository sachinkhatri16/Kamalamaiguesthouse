const {
  createInquiry,
  listInquiries,
  updateInquiry,
} = require('../../services/inquiry.service')
const { serializeInquiry } = require('../../serializers/inquiry.serializer')

async function listAdminInquiries(_req, res) {
  const inquiries = await listInquiries()
  res.json({ inquiries: inquiries.map(serializeInquiry) })
}

async function createAdminInquiry(req, res) {
  const inquiry = await createInquiry(req.body, { source: 'admin' })
  res.status(201).json({ inquiry: serializeInquiry(inquiry) })
}

async function updateAdminInquiry(req, res) {
  const inquiry = await updateInquiry(Number(req.params.id), req.body)
  res.json({ inquiry: serializeInquiry(inquiry) })
}

module.exports = {
  createAdminInquiry,
  listAdminInquiries,
  updateAdminInquiry,
}
