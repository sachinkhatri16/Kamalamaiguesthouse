const { createInquiry } = require('../../services/inquiry.service')
const { sendNotificationSafe } = require('../../services/notification.service')
const { notifyInquiryReceived } = require('../../notifications')
const { serializeInquiry } = require('../../serializers/inquiry.serializer')

async function createWebsiteInquiry(req, res) {
  const inquiry = await createInquiry(req.body, { source: 'website' })
  await sendNotificationSafe(
    () => notifyInquiryReceived(inquiry),
    `Inquiry notification failed for #${inquiry.id}`,
  )
  res.status(201).json({ inquiry: serializeInquiry(inquiry) })
}

module.exports = {
  createWebsiteInquiry,
}
