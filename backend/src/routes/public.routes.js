const express = require('express')
const asyncHandler = require('../middlewares/asyncHandler')
const { healthCheck } = require('../controllers/public/healthController')
const { listRooms } = require('../controllers/public/roomController')
const {
  cancelBookingByReference,
  cancelBookingFromDetails,
  createWebsiteBooking,
  getBookingByReference,
} = require('../controllers/public/bookingController')
const { createWebsiteInquiry } = require('../controllers/public/inquiryController')
const { createViewEvent } = require('../controllers/public/viewController')

const router = express.Router()

router.get('/health', healthCheck)
router.get('/rooms', asyncHandler(listRooms))

router.post('/bookings', asyncHandler(createWebsiteBooking))
router.post('/bookings/cancel', asyncHandler(cancelBookingFromDetails))
router.post('/bookings/:reference/cancel', asyncHandler(cancelBookingByReference))
router.get('/bookings/:reference', asyncHandler(getBookingByReference))

router.post('/inquiries', asyncHandler(createWebsiteInquiry))
router.post('/views', asyncHandler(createViewEvent))

module.exports = router
