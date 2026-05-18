function serializeInquiry(inquiry) {
  return {
    ...inquiry,
    createdAt: inquiry.createdAt.toISOString(),
    updatedAt: inquiry.updatedAt.toISOString(),
  }
}

module.exports = {
  serializeInquiry,
}
