const express = require('express')
const adminRoutes = require('./admin.routes')
const publicRoutes = require('./public.routes')

const router = express.Router()

router.use('/admin', adminRoutes)
router.use('/', publicRoutes)

module.exports = router
