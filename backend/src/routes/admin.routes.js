const express = require('express')
const { prisma } = require('../db')
const { requireAdmin: createRequireAdmin } = require('../auth')
const asyncHandler = require('../middlewares/asyncHandler')
const { getCurrentAdmin, loginAdmin } = require('../controllers/admin/authController')
const { getAdminAnalytics } = require('../controllers/admin/analyticsController')
const { listAdminRooms, updateAdminRoom } = require('../controllers/admin/roomController')
const {
  createAdminRoomBlock,
  listAdminRoomBlocks,
  releaseAdminRoomBlock,
  updateAdminRoomBlock,
} = require('../controllers/admin/roomBlockController')
const {
  cancelAdminBooking,
  createAdminBooking,
  listAdminBookings,
  updateAdminBooking,
} = require('../controllers/admin/bookingController')
const {
  createAdminInquiry,
  listAdminInquiries,
  updateAdminInquiry,
} = require('../controllers/admin/inquiryController')

const router = express.Router()
const requireAdmin = createRequireAdmin({ prisma })

router.post('/login', asyncHandler(loginAdmin))

router.use(requireAdmin)

router.get('/me', getCurrentAdmin)
router.get('/analytics', asyncHandler(getAdminAnalytics))

router.get('/rooms', asyncHandler(listAdminRooms))
router.patch('/rooms/:id', asyncHandler(updateAdminRoom))

router.get('/blocks', asyncHandler(listAdminRoomBlocks))
router.post('/blocks', asyncHandler(createAdminRoomBlock))
router.patch('/blocks/:id', asyncHandler(updateAdminRoomBlock))
router.post('/blocks/:id/release', asyncHandler(releaseAdminRoomBlock))

router.get('/bookings', asyncHandler(listAdminBookings))
router.post('/bookings', asyncHandler(createAdminBooking))
router.post('/bookings/:id/cancel', asyncHandler(cancelAdminBooking))
router.patch('/bookings/:id', asyncHandler(updateAdminBooking))

router.get('/inquiries', asyncHandler(listAdminInquiries))
router.post('/inquiries', asyncHandler(createAdminInquiry))
router.patch('/inquiries/:id', asyncHandler(updateAdminInquiry))

module.exports = router
