const { prisma } = require('../db')
const { INQUIRY_STATUSES } = require('../constants/domain')
const { cleanEnum, cleanRequired, cleanText } = require('../utils/sanitize')

async function listInquiries(options = {}) {
  return prisma.inquiry.findMany({
    orderBy: { createdAt: 'desc' },
    take: options.take || 250,
  })
}

async function createInquiry(input, options = {}) {
  return prisma.inquiry.create({
    data: {
      fullName: cleanRequired(input.fullName, 'Full name', 120),
      email: cleanRequired(input.email, 'Email', 180).toLowerCase(),
      phone: cleanRequired(input.phone, 'Phone', 40),
      message: cleanRequired(input.message, 'Message', 1200),
      source: cleanText(options.source || input.source, 40) || 'website',
      status: cleanEnum(input.status || 'OPEN', INQUIRY_STATUSES, 'Inquiry status'),
      adminNote: cleanText(input.adminNote, 600),
    },
  })
}

async function updateInquiry(id, input) {
  const data = {}
  if (input.status !== undefined) data.status = cleanEnum(input.status, INQUIRY_STATUSES, 'Inquiry status')
  if (input.adminNote !== undefined) data.adminNote = cleanText(input.adminNote, 600)

  return prisma.inquiry.update({
    where: { id },
    data,
  })
}

module.exports = {
  createInquiry,
  listInquiries,
  updateInquiry,
}
