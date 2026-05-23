import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  BedDouble,
  Bus,
  CalendarCheck,
  CalendarX,
  Car,
  Check,
  Clock,
  Coffee,
  Landmark,
  MapPin,
  Menu,
  MessageCircle,
  Plane,
  QrCode,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Utensils,
  Wifi,
  Wine,
  X,
} from 'lucide-react'
import logo from '../../assets/kamalamai-logo.png'
import buildingFrontImage from '../../assets/WhatsApp Image 2026-05-21 at 5.20.13 PM.jpeg'
import homeAboutImage from '../../assets/optimized/20260510_191136-web.jpg'
import inquiryImage from '../../assets/optimized/20260510_191136-web.jpg'
import siddharthaBankQr from '../../assets/qr_busines/WhatsApp Image 2026-05-19 at 5.53.28 PM.jpeg'
import businessQr from '../../assets/qr_busines/WhatsApp Image 2026-05-19 at 5.53.29 PM.jpeg'
import Footer from '../../shared/components/Footer'
import { roomTypes, sharedRoomFacilities, totalRoomCount } from '../../shared/data/rooms'
import { guestServices, nearbyPlaces, siteInfo } from '../../shared/data/site'
import { cancelGuestBooking, createBooking, createInquiry, getRooms, trackView } from '../../shared/utils/api'
import { formatNpr, nightsBetween } from '../../shared/utils/pricing'
import {
  addDays,
  bsToAd,
  compareDates,
  formatBsInput,
  formatDateInput,
  parseBsInput,
  parseDateInput,
  startOfToday,
} from './dateUtils'

const pages = [
  { id: 'home', label: 'Home' },
  { id: 'booking', label: 'Rooms & Booking' },
  { id: 'cancel', label: 'Cancel Booking' },
  { id: 'services', label: 'Services' },
  { id: 'payment', label: 'Payment' },
  { id: 'inquiry', label: 'Inquiry' },
]

const pageIds = new Set(pages.map((page) => page.id))

const paymentBankDetails = {
  bankName: 'Siddhartha Bank',
  accountNumber: '55509644990',
  accountOwner: 'Punya Pratap Budhathoki',
}

const termsPdfHref = '/terms-and-conditions.pdf'
const checkInTimeText = '12:00 PM Nepal time'
const checkOutTimeText = '12:00 PM Nepal time'

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0 },
}

function HomePage() {
  const [page, setPage] = useState(getPageFromHash)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [bookingCart, setBookingCart] = useState([])
  const [roomAvailability, setRoomAvailability] = useState({})
  const [availabilityError, setAvailabilityError] = useState('')
  const [dateMode, setDateMode] = useState('AD')
  const [checkIn, setCheckIn] = useState(() => startOfToday())
  const [checkOut, setCheckOut] = useState(() => addDays(startOfToday(), 1))
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', specialRequests: '' })
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [inquiryForm, setInquiryForm] = useState({ fullName: '', email: '', phone: '', message: '' })
  const [errors, setErrors] = useState({})
  const [inquiryErrors, setInquiryErrors] = useState({})
  const [preparedBooking, setPreparedBooking] = useState(null)
  const [preparedInquiry, setPreparedInquiry] = useState(null)
  const [bookingSaving, setBookingSaving] = useState(false)
  const [inquirySaving, setInquirySaving] = useState(false)
  const [cancelForm, setCancelForm] = useState({ fullName: '', email: '', phone: '', roomTypeId: '', cancelReason: '' })
  const [cancelErrors, setCancelErrors] = useState({})
  const [cancelResult, setCancelResult] = useState(null)

  const nights = nightsBetween(checkIn, checkOut)
  const cartItems = useMemo(
    () => bookingCart
      .map((item) => buildCartItem(item, roomAvailability[item.roomTypeId]))
      .filter(Boolean),
    [bookingCart, roomAvailability],
  )
  const totals = useMemo(() => bookingCartTotal(cartItems, nights), [cartItems, nights])
  const genericWhatsAppHref = makeWhatsAppHref(
    `Hello ${siteInfo.shortName}, I would like to ask about room availability.`,
  )

  useEffect(() => {
    setBookingCart((current) => current
      .map((item) => {
        const cartItem = buildCartItem(item, roomAvailability[item.roomTypeId])
        if (!cartItem) return null
        return {
          ...item,
          guests: clamp(Number(item.guests), cartItem.minGuests, cartItem.capacity),
          quantity: clamp(Number(item.quantity), 1, Math.max(cartItem.availableRooms, 1)),
        }
      })
      .filter(Boolean))
  }, [roomAvailability])

  useEffect(() => {
    const canManageScroll = 'scrollRestoration' in window.history
    const previousScrollRestoration = canManageScroll ? window.history.scrollRestoration : null
    if (canManageScroll) window.history.scrollRestoration = 'manual'

    const scrollToTop = (behavior) => {
      window.setTimeout(() => window.scrollTo({ top: 0, behavior }), 0)
    }

    const handleHashChange = (behavior = 'smooth') => {
      const hash = window.location.hash.replace('#', '')
      if (hash === 'home-location' || hash === 'location') {
        window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#home`)
        setPage('home')
        setMobileOpen(false)
        scrollToTop(behavior)
        return
      }

      setPage(getPageFromHash())
      setMobileOpen(false)
      scrollToTop(behavior)
    }

    const onHashChange = () => handleHashChange('smooth')

    window.addEventListener('hashchange', onHashChange)
    handleHashChange('auto')
    return () => {
      window.removeEventListener('hashchange', onHashChange)
      if (canManageScroll) window.history.scrollRestoration = previousScrollRestoration
    }
  }, [])

  useEffect(() => {
    let active = true

    async function loadAvailability() {
      try {
        const data = await getRooms({
          checkIn: formatDateInput(checkIn),
          checkOut: formatDateInput(checkOut),
        })
        if (!active) return
        setRoomAvailability(Object.fromEntries((data.rooms || []).map((room) => [room.id, room])))
        setAvailabilityError('')
      } catch (error) {
        if (!active) return
        setAvailabilityError(error.message)
      }
    }

    loadAvailability()
    return () => {
      active = false
    }
  }, [checkIn, checkOut])

  useEffect(() => {
    if (typeof window === 'undefined') return
    trackView({
      page,
      path: `${window.location.pathname}${window.location.hash || '#home'}`,
      referrer: document.referrer,
    })
  }, [page])

  function navigate(nextPage) {
    setPage(nextPage)
    setMobileOpen(false)
    if (typeof window !== 'undefined') {
      window.location.hash = nextPage
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  async function refreshAvailability() {
    const data = await getRooms({
      checkIn: formatDateInput(checkIn),
      checkOut: formatDateInput(checkOut),
    })
    setRoomAvailability(Object.fromEntries((data.rooms || []).map((room) => [room.id, room])))
    setAvailabilityError('')
  }

  function updateForm(key, value) {
    setForm((current) => ({ ...current, [key]: value }))
    setPreparedBooking(null)
    setErrors((current) => ({ ...current, [key]: undefined }))
  }

  function updateInquiry(key, value) {
    setInquiryForm((current) => ({ ...current, [key]: value }))
    setPreparedInquiry(null)
    setInquiryErrors((current) => ({ ...current, [key]: undefined }))
  }

  function updateCancelForm(key, value) {
    setCancelForm((current) => ({ ...current, [key]: value }))
    setCancelResult(null)
    setCancelErrors((current) => ({ ...current, [key]: undefined, submit: undefined }))
  }

  function updateTermsAccepted(value) {
    setAcceptedTerms(value)
    setPreparedBooking(null)
    setErrors((current) => ({ ...current, terms: undefined }))
  }

  function setCartRoomQuantity(roomTypeId, quantity) {
    setPreparedBooking(null)
    setErrors((current) => ({ ...current, cart: undefined, room: undefined }))
    const nextQuantity = Number(quantity)

    setBookingCart((current) => {
      const room = roomTypes.find((item) => item.id === roomTypeId)
      if (!room) return current

      const availability = roomAvailability[roomTypeId]
      const availableRooms = availability?.availableRooms ?? room.count
      const existing = current.find((item) => item.roomTypeId === roomTypeId)
      if (!Number.isFinite(nextQuantity) || nextQuantity < 1) {
        return current.filter((item) => item.roomTypeId !== roomTypeId)
      }

      if (existing) {
        return current.map((item) => (
          item.roomTypeId === roomTypeId
            ? { ...item, quantity: clamp(nextQuantity, 1, Math.max(availableRooms, 1)) }
            : item
        ))
      }

      return [
        ...current,
        {
          roomTypeId,
          quantity: clamp(nextQuantity, 1, Math.max(availableRooms, 1)),
          guests: room.minGuests ?? 1,
        },
      ]
    })
  }

  function updateCartQuantity(roomTypeId, quantity) {
    setPreparedBooking(null)
    setErrors((current) => ({ ...current, cart: undefined, room: undefined }))
    setBookingCart((current) => current.map((item) => {
      if (item.roomTypeId !== roomTypeId) return item
      const cartItem = buildCartItem(item, roomAvailability[roomTypeId])
      const maxQuantity = Math.max(cartItem?.availableRooms ?? 1, 1)
      return { ...item, quantity: clamp(Number(quantity), 1, maxQuantity) }
    }))
  }

  function updateCartGuests(roomTypeId, guestsPerRoom) {
    setPreparedBooking(null)
    setErrors((current) => ({ ...current, cart: undefined, room: undefined }))
    setBookingCart((current) => current.map((item) => {
      if (item.roomTypeId !== roomTypeId) return item
      const cartItem = buildCartItem(item, roomAvailability[roomTypeId])
      if (!cartItem) return item
      return { ...item, guests: clamp(Number(guestsPerRoom), cartItem.minGuests, cartItem.capacity) }
    }))
  }

  function removeCartItem(roomTypeId) {
    setPreparedBooking(null)
    setErrors((current) => ({ ...current, cart: undefined, room: undefined }))
    setBookingCart((current) => current.filter((item) => item.roomTypeId !== roomTypeId))
  }

  function handleCheckInChange(date) {
    setPreparedBooking(null)
    setErrors((current) => ({ ...current, date: undefined }))
    setCheckIn(date)
    if (compareDates(date, checkOut) >= 0) setCheckOut(addDays(date, 1))
  }

  function handleCheckOutChange(date) {
    setPreparedBooking(null)
    setErrors((current) => ({ ...current, date: undefined }))
    if (compareDates(date, checkIn) > 0) setCheckOut(date)
  }

  function validateBooking() {
    const nextErrors = {}
    const cleanPhone = form.phone.replace(/\D/g, '')
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())

    if (!form.fullName.trim()) nextErrors.fullName = 'Full name is required.'
    if (!emailOk) nextErrors.email = 'Enter a valid email address.'
    if (cleanPhone.length < 7 || cleanPhone.length > 15) nextErrors.phone = 'Enter a valid phone number.'
    if (cartItems.length < 1) nextErrors.cart = 'Add at least one room to the booking.'
    for (const item of cartItems) {
      if (item.quantity > item.availableRooms) {
        nextErrors.cart = `${item.name} has only ${item.availableRooms} room${item.availableRooms === 1 ? '' : 's'} available for these dates.`
        break
      }
      if (item.guests < item.minGuests || item.guests > item.capacity) {
        nextErrors.cart = `${item.name} accepts ${guestRangeText(item)} per room.`
        break
      }
    }
    if (compareDates(checkIn, startOfToday()) < 0) nextErrors.date = 'Check-in date cannot be in the past.'
    if (compareDates(checkOut, checkIn) <= 0) nextErrors.date = 'Check-out must be after check-in.'
    if (!acceptedTerms) nextErrors.terms = 'Please accept the terms and conditions before booking.'

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  async function handleBookingSubmit(event) {
    event.preventDefault()

    if (!validateBooking()) {
      setPreparedBooking(null)
      return
    }

    setBookingSaving(true)
    setPreparedBooking(null)
    setErrors((current) => ({ ...current, submit: undefined }))

    try {
      const response = await createBooking({
        fullName: form.fullName,
        email: form.email,
        phone: form.phone,
        items: cartItems.map((item) => ({
          roomTypeId: item.roomTypeId,
          quantity: item.quantity,
          guests: item.guests,
        })),
        checkIn: formatDateInput(checkIn),
        checkOut: formatDateInput(checkOut),
        specialRequests: form.specialRequests,
      })

      const bookings = response.bookings || (response.booking ? [response.booking] : [])
      setPreparedBooking({
        reference: bookings.map((booking) => booking.reference).join(', '),
        bookings,
        booking: bookings[0],
      })
      setCancelForm((current) => ({ ...current, fullName: form.fullName, email: form.email, phone: form.phone, roomTypeId: cartItems[0]?.roomTypeId ?? current.roomTypeId }))
      await refreshAvailability()
    } catch (error) {
      setErrors((current) => ({ ...current, submit: error.message }))
    } finally {
      setBookingSaving(false)
    }
  }

  function resetBooking() {
    const today = startOfToday()
    const tomorrow = addDays(today, 1)

    setBookingCart([])
    setDateMode('AD')
    setCheckIn(today)
    setCheckOut(tomorrow)
    setForm({ fullName: '', email: '', phone: '', specialRequests: '' })
    setAcceptedTerms(false)
    setErrors({})
    setPreparedBooking(null)
    setCancelForm({ fullName: '', email: '', phone: '', roomTypeId: '', cancelReason: '' })
    setCancelErrors({})
    setCancelResult(null)
  }

  async function handleCancelSubmit(event) {
    event?.preventDefault()

    const nextErrors = {}
    const cleanPhone = cancelForm.phone.replace(/\D/g, '')
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cancelForm.email.trim())
    if (!cancelForm.fullName.trim()) nextErrors.fullName = 'Full name is required.'
    if (!emailOk) nextErrors.email = 'Enter the booking email address.'
    if (cleanPhone.length < 7 || cleanPhone.length > 15) nextErrors.phone = 'Enter the booking phone number.'
    if (!cancelForm.roomTypeId) nextErrors.roomTypeId = 'Select the booked room type.'

    setCancelErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setBookingSaving(true)
    setCancelResult(null)

    try {
      const response = await cancelGuestBooking({
        fullName: cancelForm.fullName,
        email: cancelForm.email,
        phone: cancelForm.phone,
        roomTypeId: cancelForm.roomTypeId,
        cancelReason: cancelForm.cancelReason,
      })
      setCancelResult(response.booking)
      await refreshAvailability()
    } catch (error) {
      setCancelErrors((current) => ({ ...current, submit: error.message }))
    } finally {
      setBookingSaving(false)
    }
  }

  async function handleInquirySubmit(event) {
    event.preventDefault()

    const nextErrors = {}
    const cleanPhone = inquiryForm.phone.replace(/\D/g, '')
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inquiryForm.email.trim())

    if (!inquiryForm.fullName.trim()) nextErrors.fullName = 'Full name is required.'
    if (!emailOk) nextErrors.email = 'Enter a valid email address.'
    if (cleanPhone.length < 7 || cleanPhone.length > 15) nextErrors.phone = 'Enter a valid phone number.'
    if (!inquiryForm.message.trim()) nextErrors.message = 'Write your question or request.'

    setInquiryErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      setPreparedInquiry(null)
      return
    }

    setInquirySaving(true)
    setPreparedInquiry(null)

    try {
      const response = await createInquiry(inquiryForm)
      setPreparedInquiry({
        id: response.inquiry.id,
      })
    } catch (error) {
      setInquiryErrors((current) => ({ ...current, submit: error.message }))
    } finally {
      setInquirySaving(false)
    }
  }

  function resetInquiry() {
    setInquiryForm({ fullName: '', email: '', phone: '', message: '' })
    setInquiryErrors({})
    setPreparedInquiry(null)
  }

  return (
    <div className="min-h-screen bg-[#eef0eb] text-[#20251f] selection:bg-[#405f46] selection:text-white">
      <Header
        currentPage={page}
        mobileOpen={mobileOpen}
        onMenuToggle={() => setMobileOpen((value) => !value)}
        onNavigate={navigate}
      />

      <main>
        {page === 'home' && <HomeLanding onNavigate={navigate} />}
        {page === 'booking' && (
          <BookingPage
            checkIn={checkIn}
            checkOut={checkOut}
            dateMode={dateMode}
            errors={errors}
            form={form}
            cartItems={cartItems}
            termsAccepted={acceptedTerms}
            availabilityError={availabilityError}
            bookingSaving={bookingSaving}
            nights={nights}
            onCancel={resetBooking}
            onDateModeChange={setDateMode}
            onCheckInChange={handleCheckInChange}
            onCheckOutChange={handleCheckOutChange}
            onCartGuestsChange={updateCartGuests}
            onCartQuantityChange={updateCartQuantity}
            onCartRemove={removeCartItem}
            onRoomQuantitySelect={setCartRoomQuantity}
            onFormChange={updateForm}
            onTermsAcceptedChange={updateTermsAccepted}
            onNavigate={navigate}
            onSubmit={handleBookingSubmit}
            preparedBooking={preparedBooking}
            roomAvailability={roomAvailability}
            totals={totals}
          />
        )}
        {page === 'cancel' && (
          <CancelBookingPage
            errors={cancelErrors}
            form={cancelForm}
            onChange={updateCancelForm}
            onSubmit={handleCancelSubmit}
            result={cancelResult}
            saving={bookingSaving}
          />
        )}
        {page === 'services' && <ServicesPage onNavigate={navigate} />}
        {page === 'payment' && <PaymentPage />}
        {page === 'inquiry' && (
          <InquiryPage
            errors={inquiryErrors}
            form={inquiryForm}
            onCancel={resetInquiry}
            onChange={updateInquiry}
            onSubmit={handleInquirySubmit}
            preparedInquiry={preparedInquiry}
            saving={inquirySaving}
          />
        )}
      </main>

      <Footer />

      <a
        className="fixed bottom-5 right-5 z-50 inline-grid h-14 w-14 place-items-center rounded-full bg-[#2f684d] text-white shadow-lg transition hover:-translate-y-1 focus:outline-none focus:ring-2 focus:ring-[#2f684d] focus:ring-offset-2 focus:ring-offset-[#eef0eb]"
        href={genericWhatsAppHref}
        target="_blank"
        rel="noreferrer"
        aria-label="Message Kamalamai Guest House on WhatsApp"
      >
        <MessageCircle size={26} aria-hidden="true" />
      </a>
    </div>
  )
}

function Header({ currentPage, mobileOpen, onMenuToggle, onNavigate }) {
  return (
    <header className="sticky top-0 z-40 border-b border-[#cdd3c8] bg-[#eef0eb]/96 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <button className="flex items-center gap-3 text-left" type="button" onClick={() => onNavigate('home')}>
          <img className="h-11 w-11 rounded bg-white object-cover" src={logo} alt="Kamalamai Guest House logo" />
          <span className="hidden text-base font-bold text-[#405f46] sm:block">{siteInfo.shortName}</span>
        </button>

        <div className="hidden items-center gap-1 text-sm font-semibold text-[#556052] lg:flex">
          {pages.map((item) => (
            <button
              key={item.id}
              className={`rounded-md px-3 py-2 transition ${
                currentPage === item.id ? 'bg-[#405f46] text-white' : 'hover:bg-white hover:text-[#405f46]'
              }`}
              type="button"
              onClick={() => onNavigate(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <button
          className="inline-grid h-11 w-11 place-items-center rounded-md border border-[#cdd3c8] text-[#405f46] lg:hidden"
          type="button"
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          onClick={onMenuToggle}
        >
          {mobileOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
        </button>
      </nav>

      {mobileOpen && (
        <div className="border-t border-[#cdd3c8] bg-[#eef0eb] px-4 py-4 lg:hidden">
          <div className="grid gap-2">
            {pages.map((item) => (
              <button
                key={item.id}
                className={`rounded-md px-3 py-3 text-left font-semibold ${
                  currentPage === item.id ? 'bg-[#405f46] text-white' : 'text-[#556052] hover:bg-white'
                }`}
                type="button"
                onClick={() => onNavigate(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </header>
  )
}

function HomeLanding({ onNavigate }) {
  const heroRoom = roomTypes[1] ?? roomTypes[0]
  const featureRoom = roomTypes[2] ?? heroRoom

  function scrollToHomeLocation() {
    document.getElementById('location-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <>
      <section className="relative min-h-[500px] overflow-hidden bg-[#211812] text-white sm:min-h-[540px]">
        <img className="absolute inset-0 h-full w-full object-cover object-[58%_center]" src={buildingFrontImage} alt="Kamalamai Guest House building front" decoding="async" fetchPriority="high" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#211812]/88 via-[#211812]/68 to-[#211812]/24" />
        <div className="relative mx-auto grid min-h-[500px] max-w-7xl items-center px-4 py-10 sm:min-h-[540px] sm:px-6 sm:py-12 lg:px-8">
          <motion.div
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            transition={{ duration: 0.55 }}
            className="max-w-[52rem]"
          >
            <p className="inline-flex rounded bg-[#405f46] px-3 py-2 text-sm font-black leading-none text-white">
              {siteInfo.shortName} - {siteInfo.location}
            </p>
            <h1 className="mt-4 break-words font-serif text-[2.45rem] leading-[1.04] sm:text-5xl lg:text-6xl">Budget Hotel Near New Bus Park Kathmandu</h1>
            <p className="mt-4 max-w-3xl text-base leading-7 text-white/88 sm:text-lg sm:leading-8">
              Kamalamai Guest House is a budget hotel and guest house in Kathmandu, located near New Bus Park. We provide comfortable rooms, easy booking, and affordable stays for travelers visiting Kathmandu.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <button className="light-action" type="button" onClick={() => onNavigate('booking')}>
                <CalendarCheck size={18} aria-hidden="true" />
                Book now
              </button>
              <button className="hero-outline-action" type="button" onClick={() => onNavigate('cancel')}>
                <CalendarX size={18} aria-hidden="true" />
                Cancel booking
              </button>
              <button className="hero-outline-action" type="button" onClick={scrollToHomeLocation}>
                <MapPin size={18} aria-hidden="true" />
                View map
              </button>
              <button className="hero-outline-action" type="button" onClick={() => onNavigate('inquiry')}>
                <MessageCircle size={18} aria-hidden="true" />
                Inquiry
              </button>
            </div>
            <div className="mt-7 grid max-w-2xl grid-cols-3 border-y border-white/25 py-3">
              <HeroFact value={String(totalRoomCount)} label="Rooms" />
              <HeroFact value="300m" label="Bus Park" />
              <HeroFact value="24 hr" label="Guest help" />
            </div>
          </motion.div>
        </div>
      </section>

      <section className="bg-[#fbfaf6] px-4 pb-8 pt-8 sm:px-6 sm:pb-10 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[1fr_0.96fr] lg:items-center">
          <motion.div
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            transition={{ duration: 0.45 }}
            className="overflow-hidden rounded-md"
          >
            <img className="aspect-[3/4] w-full object-cover object-center" src={homeAboutImage} alt="Drinks and guest service display at Kamalamai Guest House" loading="lazy" decoding="async" />
          </motion.div>
          <motion.div
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            transition={{ duration: 0.45, delay: 0.08 }}
          >
            <HomeKicker>About us</HomeKicker>
            <h2 className="mt-4 max-w-2xl font-serif text-4xl leading-tight text-[#1f1710] sm:text-5xl">
              A budget hotel in Kathmandu for clean, practical stays
            </h2>
            <p className="mt-4 max-w-2xl leading-7 text-[#63564b]">
              Kamalamai Guest House keeps your stay straightforward: clean private rooms, food and drinks on request, and quick routes to New Bus Park, Thamel, temples and airport connections.
            </p>
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <HomeMiniStat value={`NPR ${roomTypes[0]?.price ?? 799}`} label="Starting price" />
              <HomeMiniStat value={String(totalRoomCount)} label="Total rooms" />
              <HomeMiniStat value="Near" label="New Bus Park" />
            </div>
          </motion.div>
        </div>
      </section>

      <section className="bg-[#fbfaf6] px-4 pb-8 pt-4 sm:px-6 sm:pb-10 sm:pt-6 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[0.88fr_1fr] lg:items-start">
          <motion.div
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            transition={{ duration: 0.45 }}
            className="lg:order-2"
          >
            <img className="aspect-[16/9] w-full rounded-md object-cover lg:max-h-[360px]" src={featureRoom.image} alt={`${featureRoom.name} at Kamalamai Guest House`} loading="lazy" decoding="async" />
          </motion.div>
          <motion.div
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            transition={{ duration: 0.45, delay: 0.08 }}
            className="lg:order-1"
          >
            <HomeKicker>Our philosophy</HomeKicker>
            <h2 className="mt-4 max-w-xl font-serif text-4xl leading-tight text-[#1f1710] sm:text-5xl">
              Comfortable rooms, easy booking and fair pricing
            </h2>
            <p className="mt-4 max-w-2xl leading-7 text-[#63564b]">
              Rooms are arranged for transit guests, families and groups who need comfort without complication. Select your dates, add rooms, and send your request directly from the site.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button className="primary-action" type="button" onClick={() => onNavigate('booking')}>
                Rooms and booking
                <ArrowRight size={18} aria-hidden="true" />
              </button>
              <button className="secondary-action" type="button" onClick={() => onNavigate('inquiry')}>
                Ask a question
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="bg-[#fbfaf6] px-4 pb-14 pt-8 sm:px-6 sm:pb-16 sm:pt-10 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="text-center">
            <HomeKicker align="center">Our values</HomeKicker>
            <h2 className="mt-4 font-serif text-4xl text-[#1f1710] sm:text-5xl">What guests can expect</h2>
          </div>
          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {homeValues.map((item) => (
              <HomeValue key={item.title} {...item} />
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#2d4634] px-3 py-6 text-white sm:px-6 sm:py-9 lg:px-8">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-2 sm:gap-x-8 sm:gap-y-7 md:grid-cols-3 lg:grid-cols-5">
          {homeAmenities.map((item) => (
            <HomeAmenity key={item.label} {...item} />
          ))}
        </div>
      </section>

      <section id="location-section" className="scroll-mt-20 bg-[#fbfaf6] px-4 pb-16 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-10 border-t border-[#e2d8ca] pt-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
          <div>
            <HomeKicker>Location</HomeKicker>
            <h2 className="mt-4 font-serif text-4xl leading-tight text-[#1f1710] sm:text-5xl lg:text-6xl">Hotel Near New Bus Park Kathmandu</h2>
            <p className="mt-5 max-w-3xl text-lg leading-8 text-[#5f675d]">
              Our guest house is located near New Bus Park Kathmandu, making it easy for travelers arriving by bus to find affordable rooms nearby.
            </p>
            <div className="mt-8 grid gap-4 text-[#20251f]">
              {nearbyPlaces.map((place, index) => (
                <div key={place} className="flex items-center gap-4">
                  {index === 0 ? <Bus className="shrink-0 text-[#405f46]" size={24} aria-hidden="true" /> : <MapPin className="shrink-0 text-[#405f46]" size={24} aria-hidden="true" />}
                  <span className="text-lg font-bold leading-7">{place}</span>
                </div>
              ))}
            </div>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a className="primary-action" href={siteInfo.mapUrl} target="_blank" rel="noreferrer">
                <MapPin size={18} aria-hidden="true" />
                Open Google Map
              </a>
              <button className="secondary-action" type="button" onClick={() => onNavigate('booking')}>
                Book now
              </button>
            </div>
          </div>
          <iframe
            className="min-h-[340px] w-full rounded-md border border-[#d7c8b5] lg:min-h-[430px]"
            src={siteInfo.mapEmbedSrc}
            title="Kamalamai Guest House location map"
            allowFullScreen
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </section>
    </>
  )
}

const homeValues = [
  {
    icon: MessageCircle,
    title: 'Hospitality',
    text: 'Helpful check-in, responsive communication and clear guidance during your stay.',
  },
  {
    icon: Bus,
    title: 'Convenience',
    text: 'A guest house near New Bus Park Kathmandu with easy movement around the city.',
  },
  {
    icon: BedDouble,
    title: 'Comfort',
    text: 'Private rooms, simple essentials, daily care and practical prices.',
  },
]

const homeAmenities = [
  { icon: BedDouble, label: 'Private rooms' },
  { icon: Wifi, label: 'Free WiFi' },
  { icon: Check, label: 'Private toilet' },
  { icon: Utensils, label: 'Room service' },
  { icon: Sparkles, label: 'Daily cleaning' },
  { icon: Coffee, label: 'Tea and coffee' },
  { icon: Plane, label: 'Airport help' },
  { icon: Car, label: 'Parking support' },
  { icon: ShieldCheck, label: '24-hour security' },
  { icon: Clock, label: 'Check-in help' },
]

function HomeKicker({ align = 'left', children, tone = 'dark' }) {
  return (
    <p className={`flex items-center gap-2 text-sm font-black ${align === 'center' ? 'justify-center' : ''} ${tone === 'light' ? 'text-white/90' : 'text-[#405f46]'}`}>
      <span className={`h-3 w-3 rotate-45 rounded-[2px] ${tone === 'light' ? 'bg-white' : 'bg-[#405f46]'}`} aria-hidden="true" />
      {children}
    </p>
  )
}

function HomeMiniStat({ label, value }) {
  return (
    <div className="border-l-2 border-[#405f46] pl-4">
      <strong className="block text-xl font-black leading-tight text-[#1f1710] sm:text-2xl">{value}</strong>
      <span className="mt-1 block text-sm font-bold leading-tight text-[#6d6258]">{label}</span>
    </div>
  )
}

function HomeValue({ icon: Icon, text, title }) {
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={fadeUp}
      transition={{ duration: 0.4 }}
      className="text-center"
    >
      <span className="mx-auto grid h-14 w-14 rotate-45 place-items-center rounded-md bg-[#405f46] text-white">
        <Icon className="-rotate-45" size={23} aria-hidden="true" />
      </span>
      <h3 className="mt-6 text-lg font-black text-[#1f1710]">{title}</h3>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#6d6258]">{text}</p>
    </motion.div>
  )
}

function HomeAmenity({ icon: Icon, label }) {
  return (
    <div className="flex min-w-0 items-center gap-2 text-left sm:gap-3">
      <Icon className="h-4 w-4 shrink-0 text-[#dbe8d6] sm:h-[18px] sm:w-[18px]" aria-hidden="true" />
      <span className="min-w-0 text-xs font-bold leading-tight text-white/86 sm:text-sm">{label}</span>
    </div>
  )
}

function HeroFact({ value, label }) {
  return (
    <div className="border-r border-white/25 px-3 first:pl-0 last:border-r-0 last:pr-0">
      <strong className="block text-2xl">{value}</strong>
      <span className="mt-1 block text-sm text-white/72">{label}</span>
    </div>
  )
}

function BookingPage({
  checkIn,
  checkOut,
  dateMode,
  errors,
  form,
  cartItems,
  termsAccepted,
  availabilityError,
  bookingSaving,
  nights,
  onCancel,
  onDateModeChange,
  onCheckInChange,
  onCheckOutChange,
  onCartGuestsChange,
  onCartQuantityChange,
  onCartRemove,
  onRoomQuantitySelect,
  onFormChange,
  onTermsAcceptedChange,
  onNavigate,
  onSubmit,
  preparedBooking,
  roomAvailability,
  totals,
}) {
  return (
    <section className="page-shell booking-page-old">
      <div className="mx-auto max-w-7xl">
        <PageIntro
          eyebrow="Room booking"
          title="Choose rooms for your stay"
          text="Select dates, add one or more rooms, then complete your guest details. Multiple room types can be booked together."
        />

        <form className="mt-9 grid gap-6 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-start" onSubmit={onSubmit} noValidate>
          <div className="grid gap-5 lg:col-start-1">
            <BookingPanel eyebrow="Rooms" title="Add rooms to your booking">
              {availabilityError && <p className="booking-alert">We could not refresh live availability: {availabilityError}</p>}
              {errors.cart && <p className="booking-alert booking-alert-error">{errors.cart}</p>}
              {cartItems.length < 1 && (
                <p className="booking-room-instruction">
                  Please select at least one room to continue. After selecting a room, you can adjust the number of rooms and guests in the Booking Summary.
                </p>
              )}

              <div className="room-cart-grid mt-4" id="room-results">
                {roomTypes.map((room) => {
                  const liveRoom = roomAvailability[room.id]
                  const availableRooms = liveRoom?.availableRooms ?? room.count
                  const totalRooms = liveRoom?.totalRooms ?? room.count
                  const blockedRooms = liveRoom?.blockedRooms ?? 0
                  const selectedItem = cartItems.find((item) => item.roomTypeId === room.id)
                  const selectedQuantity = selectedItem?.quantity ?? 0
                  const selectionOrder = selectedItem
                    ? cartItems.findIndex((item) => item.roomTypeId === room.id) + 1
                    : 0

                  return (
                    <BookingRoomCartCard
                      key={room.id}
                      availableRooms={availableRooms}
                      blockedRooms={blockedRooms}
                      liveRoom={liveRoom}
                      onQuantitySelect={onRoomQuantitySelect}
                      room={room}
                      selectionOrder={selectionOrder}
                      selectedQuantity={selectedQuantity}
                      totalRooms={totalRooms}
                    />
                  )
                })}
              </div>
            </BookingPanel>
          </div>

          <BookingCartPanel
            bookingSaving={bookingSaving}
            cartItems={cartItems}
            checkIn={checkIn}
            checkOut={checkOut}
            dateMode={dateMode}
            errors={errors}
            form={form}
            nights={nights}
            onCancel={onCancel}
            onCheckInChange={onCheckInChange}
            onCheckOutChange={onCheckOutChange}
            onDateModeChange={onDateModeChange}
            onFormChange={onFormChange}
            onGuestsChange={onCartGuestsChange}
            onNavigate={onNavigate}
            onQuantityChange={onCartQuantityChange}
            onRemove={onCartRemove}
            onTermsAcceptedChange={onTermsAcceptedChange}
            preparedBooking={preparedBooking}
            termsAccepted={termsAccepted}
            totals={totals}
          />
        </form>

        <BookingPropertyDetails onNavigate={onNavigate} />
      </div>
    </section>
  )
}

function BookingPanel({ children, eyebrow, title }) {
  return (
    <section className="content-panel">
      <div className="mb-5">
        <p className="hotel-section-kicker">{eyebrow}</p>
        <h2 className="mt-1 text-2xl font-bold text-[#20251f]">{title}</h2>
      </div>
      {children}
    </section>
  )
}

function BookingRoomCartCard({
  availableRooms,
  blockedRooms,
  liveRoom,
  onQuantitySelect,
  room,
  selectionOrder,
  selectedQuantity,
  totalRooms,
}) {
  const price = liveRoom?.price ?? room.price
  const isFullyBooked = availableRooms < 1
  const isSelected = selectedQuantity > 0

  function handleSelect() {
    if (isFullyBooked) return
    onQuantitySelect(room.id, isSelected ? 0 : 1)
  }

  function handleKeyDown(event) {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    handleSelect()
  }

  return (
    <article
      aria-disabled={isFullyBooked ? 'true' : undefined}
      aria-pressed={isSelected}
      className={`room-cart-card ${isSelected ? 'room-cart-card-active' : ''}`}
      onClick={handleSelect}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={isFullyBooked ? -1 : 0}
    >
      <div className="room-cart-image">
        <img src={room.image} alt={`${room.name} room`} loading="lazy" decoding="async" />
        {availableRooms <= 2 && availableRooms > 0 && <span>Last {availableRooms} rooms</span>}
      </div>
      <div className="mt-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-[#20251f]">{room.name}</h3>
          <p className="mt-2 text-sm leading-6 text-[#5f675d]">{room.summary}</p>
        </div>
        {isSelected && <span className="room-cart-count">{selectionOrder}</span>}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <span className="room-detail-pill">{room.capacityText}</span>
        <span className="room-detail-pill">{room.bedText}</span>
      </div>
      <div className="mt-4 grid gap-2 text-sm leading-6 text-[#5f675d]">
        <span>{availableRooms > 0 ? `${availableRooms} of ${totalRooms} rooms available` : 'Fully booked'}</span>
        <span>Check-in from {checkInTimeText}</span>
        <span>Check-out by {checkOutTimeText}</span>
        {blockedRooms > 0 && <span>{blockedRooms} temporarily held</span>}
        {sharedRoomFacilities.slice(0, 2).map((facility) => (
          <span key={facility} className="inline-flex items-center gap-2">
            <Check size={14} aria-hidden="true" />
            {facility}
          </span>
        ))}
      </div>
      <div className="mt-5 flex items-end justify-between gap-3 border-t border-[#cdd3c8] pt-4">
        <div>
          <strong className="block text-xl text-[#405f46]">{formatNpr(price)}</strong>
          <span className="text-xs font-bold uppercase tracking-[0.04em] text-[#5f675d]">Per night</span>
        </div>
        <span className={`room-card-status ${isSelected ? 'room-card-status-selected' : ''}`}>
          {isFullyBooked ? 'Fully booked' : isSelected ? 'Selected' : 'Available'}
        </span>
      </div>
    </article>
  )
}

function BookingPropertyDetails({ onNavigate }) {
  return (
    <section className="booking-property-card">
      <div>
        <p className="hotel-section-kicker">Property details</p>
        <h2>{siteInfo.shortName}</h2>
        <p>
          {siteInfo.shortName} is a budget hotel and guest house near New Bus Park Kathmandu with clean private rooms,
          room service, daily cleaning and easy access to transport around the city.
        </p>
        <div className="booking-property-links">
          <button type="button" onClick={() => onNavigate('home')}>Home</button>
          <button type="button" onClick={() => onNavigate('services')}>Services</button>
          <button type="button" onClick={() => onNavigate('payment')}>Payment</button>
          <button type="button" onClick={() => onNavigate('home')}>Location</button>
        </div>
      </div>
    </section>
  )
}

function TextField({ error, label, name, onChange, placeholder, required = false, type = 'text', value }) {
  return (
    <label className="grid gap-2">
      <span className="field-label">
        {label}
        {required && <span className="text-[#a04438]" aria-hidden="true"> *</span>}
      </span>
      <input
        className={`field-control ${error ? 'field-control-error' : ''}`}
        name={name}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        required={required}
        type={type}
        value={value}
      />
      {error && <span className="text-sm font-semibold text-[#a04438]">{error}</span>}
    </label>
  )
}

function TermsAgreement({ accepted, error, onChange }) {
  return (
    <div className="mt-5">
      <div className={`terms-agreement ${error ? 'terms-agreement-error' : ''}`}>
        <input
          id="booking-terms"
          aria-describedby={error ? 'booking-terms-error' : undefined}
          aria-invalid={error ? 'true' : undefined}
          checked={accepted}
          onChange={(event) => onChange(event.target.checked)}
          required
          type="checkbox"
        />
        <label className="sr-only" htmlFor="booking-terms">
          Accept terms and conditions
        </label>
        <p>
          By selecting this, I acknowledge that I have read and I accept the{' '}
          <a href={termsPdfHref} target="_blank" rel="noreferrer">
            terms & conditions
          </a>
          .
        </p>
      </div>
      {error && <p id="booking-terms-error" className="mt-2 text-sm font-semibold text-[#a04438]">{error}</p>}
    </div>
  )
}

function DateEntryInput({ date, dateMode, label, minDate, onChange }) {
  const [draft, setDraft] = useState(() => formatBsInput(date))

  if (dateMode === 'AD') {
    return (
      <label className="date-entry-field">
        <span>{label} AD</span>
        <input
          type="date"
          className="field-control date-entry-control"
          value={formatDateInput(date)}
          min={formatDateInput(minDate)}
          onChange={(event) => {
            if (!event.target.value) return
            const nextDate = parseDateInput(event.target.value)
            if (!isNaN(nextDate.getTime())) onChange(nextDate)
          }}
        />
      </label>
    )
  }

  return (
    <label className="date-entry-field">
      <span>{label} BS</span>
      <div className="date-entry-wrap">
        <input
          type="text"
          inputMode="numeric"
          className="field-control date-entry-control date-entry-bs"
          placeholder="2083-02-02"
          value={draft}
          onBlur={() => setDraft(formatBsInput(date))}
          onChange={(event) => {
            const nextValue = event.target.value
            setDraft(nextValue)

            const nextBsDate = parseBsInput(nextValue)
            if (!nextBsDate) return

            const nextDate = bsToAd(nextBsDate)
            if (compareDates(nextDate, minDate) >= 0) onChange(nextDate)
          }}
        />
        <span>BS</span>
      </div>
    </label>
  )
}

function BookingCartPanel({
  bookingSaving,
  cartItems,
  checkIn,
  checkOut,
  dateMode,
  errors,
  form,
  nights,
  onCancel,
  onCheckInChange,
  onCheckOutChange,
  onDateModeChange,
  onFormChange,
  onGuestsChange,
  onNavigate,
  onQuantityChange,
  onRemove,
  onTermsAcceptedChange,
  preparedBooking,
  termsAccepted,
  totals,
}) {
  return (
    <aside className="booking-cart-panel lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1">
      <div className="booking-cart-head">
        <div>
          <p className="text-sm font-bold text-[#405f46]">Booking summary</p>
          <h2>Selected rooms</h2>
        </div>
        <span>{totals.roomCount} room{totals.roomCount === 1 ? '' : 's'}</span>
      </div>

      <div className="border-b border-[#deded9] py-4">
        <div className="flex items-center justify-between gap-3">
          <p className="hotel-section-kicker">Stay dates</p>
          <div className="flex items-center gap-2" aria-label="Date calendar type">
            {['AD', 'BS'].map((mode) => (
              <button
                key={mode}
                className={`toggle-button ${dateMode === mode ? 'toggle-button-active' : ''}`}
                type="button"
                onClick={() => onDateModeChange(mode)}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>
        <div className="date-entry-grid mt-4">
          <DateEntryInput
            key={`summary-check-in-${dateMode}-${formatDateInput(checkIn)}`}
            date={checkIn}
            dateMode={dateMode}
            label="Check-in"
            minDate={startOfToday()}
            onChange={onCheckInChange}
          />
          <DateEntryInput
            key={`summary-check-out-${dateMode}-${formatDateInput(checkOut)}`}
            date={checkOut}
            dateMode={dateMode}
            label="Check-out"
            minDate={addDays(checkIn, 1)}
            onChange={onCheckOutChange}
          />
        </div>
        {errors.date && <p className="booking-alert mt-4">{errors.date}</p>}
      </div>

      {cartItems.length < 1 ? (
        <div className="booking-cart-empty">
          <BedDouble size={24} aria-hidden="true" />
          <p>Please select a room from the room list to begin your booking.</p>
        </div>
      ) : (
        <div className="booking-cart-list">
          {cartItems.map((item) => (
            <div key={item.roomTypeId} className="booking-cart-item">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3>{item.name}</h3>
                  <p>{formatNpr(item.price)} x {nights} night{nights === 1 ? '' : 's'}</p>
                </div>
                <button className="cart-icon-action" type="button" onClick={() => onRemove(item.roomTypeId)} aria-label={`Remove ${item.name}`}>
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </div>

              <div className="booking-cart-controls">
                <label>
                  <span>Rooms</span>
                  <select value={item.quantity} onChange={(event) => onQuantityChange(item.roomTypeId, event.target.value)}>
                    {Array.from({ length: Math.max(item.availableRooms, 1) }, (_, index) => index + 1).map((count) => (
                      <option key={count} value={count}>
                        {count}
                      </option>
                    ))}
                  </select>
                  <small>{item.availableRooms} available</small>
                </label>

                <label>
                  <span>Guests per room</span>
                  <select value={item.guests} onChange={(event) => onGuestsChange(item.roomTypeId, event.target.value)}>
                    {guestOptions(item).map((count) => (
                      <option key={count} value={count}>
                        {count}
                      </option>
                    ))}
                  </select>
                  <small>{guestRangeText(item)}</small>
                </label>
              </div>

              <div className="booking-cart-line-total">
                <span>{item.quantity} room{item.quantity === 1 ? '' : 's'} x {item.guests} guest{item.guests === 1 ? '' : 's'}</span>
                <strong>{formatNpr(item.price * item.quantity * nights)}</strong>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="booking-cart-total">
        <span>Total</span>
        <strong>{formatNpr(totals.grandTotal)}</strong>
      </div>
      <p className="mt-3 text-sm leading-6 text-[#5f675d]">
        {nights} night{nights === 1 ? '' : 's'} selected. Extra services are paid separately at the hotel.
      </p>

      <div className="booking-contact-step">
        <div>
          <p className="text-sm font-bold text-[#405f46]">Contact details</p>
          <h3>Complete booking</h3>
        </div>
        <div className="grid gap-3">
          <TextField error={errors.fullName} label="Full name" name="fullName" onChange={(value) => onFormChange('fullName', value)} placeholder="Guest full name" required value={form.fullName} />
          <TextField error={errors.email} label="Email" name="email" onChange={(value) => onFormChange('email', value)} placeholder="guest@example.com" required type="email" value={form.email} />
          <TextField error={errors.phone} label="Phone / WhatsApp number" name="phone" onChange={(value) => onFormChange('phone', value)} placeholder="+977 98..." required type="tel" value={form.phone} />
          <label className="grid gap-2">
            <span className="field-label uppercase tracking-[0.04em]">Special requests</span>
            <textarea
              className="field-control min-h-24 resize-y py-3 text-sm leading-6 placeholder:text-[#8a8f9f]"
              name="specialRequests"
              onChange={(event) => onFormChange('specialRequests', event.target.value)}
              placeholder="Early check-in, bed preference, quiet room..."
              value={form.specialRequests}
            />
          </label>
        </div>
        {errors.submit && <p className="text-sm font-semibold text-[#a04438]">{errors.submit}</p>}
      </div>

      <div className="booking-cart-confirm">
        <TermsAgreement
          accepted={termsAccepted}
          error={errors.terms}
          onChange={onTermsAcceptedChange}
        />
        <button className="primary-action booking-complete-action" type="submit" disabled={bookingSaving || cartItems.length < 1 || Boolean(preparedBooking)}>
          <Send size={18} aria-hidden="true" />
          {preparedBooking ? 'Request sent' : bookingSaving ? 'Saving...' : 'Send booking request'}
        </button>
        <button className="reset-action" type="button" onClick={onCancel}>
          Clear booking form
        </button>
      </div>

      {preparedBooking && (
        <div className="booking-cart-success">
          <p>Payment required to reserve your room.</p>
          <span>
            {preparedBooking.bookings?.length > 1 ? 'References' : 'Reference'}: {preparedBooking.reference}. Your request has been sent to the hotel. A room is reserved only after payment is completed and verified by the hotel. Please complete payment within 1 hour, otherwise the request will be automatically cancelled.
          </span>
          <span>
            The staff will confirm the booking manually after payment verification.
          </span>
          <button className="primary-action booking-payment-action mt-4" type="button" onClick={() => onNavigate('payment')}>
            <QrCode size={18} aria-hidden="true" />
            Proceed to payment
          </button>
        </div>
      )}
    </aside>
  )
}

function CancelBookingPage({ errors, form, onChange, onSubmit, result, saving }) {
  return (
    <section className="page-shell bg-[#fbfaf6]">
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
        <div>
          <PageIntro
            align="left"
            eyebrow="Cancel booking"
            title="Cancel a room booking"
            text="Enter the same guest name, email, phone number and room type used for the booking you want to cancel."
          />
          <div className="mt-8 rounded-md border border-[#2f684d]/20 bg-[#eef0eb] p-5 text-[#315c40]">
            <p className="font-bold">Refund estimate</p>
            <p className="mt-2 text-sm leading-6">
              After cancellation, the room is released back to availability and any eligible refund estimate is shown here.
            </p>
          </div>
          <div className="mt-4 rounded-md border border-[#405f46]/25 bg-white p-5 text-[#303830]">
            <p className="font-bold text-[#405f46]">Staff follow-up</p>
            <p className="mt-2 text-sm leading-6">
              After your cancellation is submitted, our staff will contact you through the refund and payment process.
            </p>
          </div>
        </div>

        <form className="content-panel" onSubmit={onSubmit} noValidate>
          <div className="grid gap-4 md:grid-cols-2">
            <TextField error={errors.fullName} label="Full name" name="cancelFullName" onChange={(value) => onChange('fullName', value)} placeholder="Guest full name" required value={form.fullName} />
            <TextField error={errors.email} label="Email" name="cancelEmail" onChange={(value) => onChange('email', value)} placeholder="guest@example.com" required type="email" value={form.email} />
            <TextField error={errors.phone} label="Phone / WhatsApp number" name="cancelPhone" onChange={(value) => onChange('phone', value)} placeholder="+977 98..." required type="tel" value={form.phone} />
            <label className="grid gap-2">
              <span className="field-label">
                Room type<span className="text-[#a04438]" aria-hidden="true"> *</span>
              </span>
              <select
                className={`field-control ${errors.roomTypeId ? 'field-control-error' : ''}`}
                name="cancelRoomType"
                onChange={(event) => onChange('roomTypeId', event.target.value)}
                required
                value={form.roomTypeId}
              >
                <option value="">Select booked room</option>
                {roomTypes.map((room) => (
                  <option key={room.id} value={room.id}>
                    {room.name}
                  </option>
                ))}
              </select>
              {errors.roomTypeId && <span className="text-sm font-semibold text-[#a04438]">{errors.roomTypeId}</span>}
            </label>
            <label className="grid gap-2 md:col-span-2">
              <span className="field-label">Cancellation reason</span>
              <textarea
                className="field-control min-h-28 py-3"
                onChange={(event) => onChange('cancelReason', event.target.value)}
                placeholder="Optional reason"
                value={form.cancelReason}
              />
            </label>
          </div>

          {errors.submit && <p className="mt-4 text-sm font-semibold text-[#a04438]">{errors.submit}</p>}

          <div className="form-action-area">
            <div className="form-primary-actions">
              <button className="primary-action" type="submit" disabled={saving}>
                {saving ? 'Cancelling...' : 'Cancel booking'}
              </button>
            </div>
          </div>

          {result && (
            <div className="mt-5 rounded-md border border-[#2f684d]/35 bg-[#e8f0e8] p-4 text-[#315c40]">
              <p className="font-bold">Cancellation recorded.</p>
              <p className="mt-1 text-sm">{result.fullName}'s {result.roomType?.name || 'room'} booking has been cancelled and room availability has been updated.</p>
              <p className="mt-2 text-sm">Our staff will contact you shortly about the refund or payment process.</p>
              {result.refundDetails && (
                <p className="mt-2 text-sm font-semibold">
                  Estimated refund: {result.refundDetails.refundPercent}% ({formatNpr(result.refundDetails.refundAmount)})
                </p>
              )}
            </div>
          )}
        </form>
      </div>
    </section>
  )
}

function ServicesPage({ onNavigate }) {
  const serviceIcons = [Utensils, Utensils, Coffee, Wine, Wine, Check, Plane, Check]

  return (
    <section className="page-shell bg-[#fbfaf6]">
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
        <div>
          <PageIntro
            align="left"
            eyebrow="Dining and guest support"
            title="Hotel services"
            text="Meals and drinks can be ordered to your room. Daily cleaning is included, and travel help is available on request."
          />
          <div className="mt-8 grid gap-3">
            {guestServices.map((service, index) => {
              const Icon = serviceIcons[index] ?? Check
              return (
                <div key={service} className="service-line">
                  <Icon className="text-[#405f46]" size={19} aria-hidden="true" />
                  <span className="font-semibold text-[#303830]">{service}</span>
                </div>
              )
            })}
          </div>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button className="primary-action" type="button" onClick={() => onNavigate('booking')}>
              Book now
            </button>
            <button className="secondary-action" type="button" onClick={() => onNavigate('inquiry')}>
              Ask a question
            </button>
          </div>
        </div>

        <img className="aspect-[3/4] w-full rounded-md object-cover object-center" src={homeAboutImage} alt="Drinks and guest service display at Kamalamai Guest House" loading="lazy" decoding="async" />
      </div>
    </section>
  )
}

function PaymentPage() {
  return (
    <section className="page-shell bg-[#fbfaf6]">
      <div className="mx-auto max-w-7xl">
        <PageIntro
          eyebrow="Payment"
          title="Pay by QR or bank account"
          text="Use a QR code or the bank details below to complete your room payment."
        />

        <div className="mt-9 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_360px] lg:items-start">
          <PaymentQrCard
            image={siddharthaBankQr}
            title="Siddhartha Bank QR"
            text="Scan this QR for direct Siddhartha Bank payment."
          />
          <PaymentQrCard
            image={businessQr}
            title="Business QR"
            text="Scan this QR for business account payment."
          />
          <PaymentAccountCard />
        </div>
      </div>
    </section>
  )
}

function PaymentQrCard({ image, text, title }) {
  return (
    <motion.article
      initial="hidden"
      animate="visible"
      variants={fadeUp}
      transition={{ duration: 0.4 }}
      className="content-panel overflow-hidden transition hover:-translate-y-1 hover:border-[#405f46]"
    >
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded bg-[#e8f0e8] text-[#405f46]">
          <QrCode size={20} aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-xl font-bold text-[#20251f]">{title}</h2>
          <p className="mt-1 text-sm leading-6 text-[#5f675d]">{text}</p>
        </div>
      </div>

      <div className="mt-5 rounded-md border border-[#cdd3c8] bg-white p-3">
        <img className="mx-auto aspect-square w-full max-w-sm rounded object-contain" src={image} alt={title} />
      </div>
    </motion.article>
  )
}

function PaymentAccountCard() {
  return (
    <aside className="content-panel bg-[#eef0eb]">
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded bg-white text-[#405f46]">
          <Landmark size={20} aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-xl font-bold text-[#20251f]">Bank account</h2>
          <p className="mt-1 text-sm leading-6 text-[#5f675d]">Use these details for direct bank transfer.</p>
        </div>
      </div>

      <div className="mt-6 grid gap-4 border-t border-[#cdd3c8] pt-5">
        <PaymentDetail label="Bank name" value={paymentBankDetails.bankName} />
        <PaymentDetail label="Account number" value={paymentBankDetails.accountNumber} />
        <PaymentDetail label="Account owner" value={paymentBankDetails.accountOwner} />
      </div>
    </aside>
  )
}

function PaymentDetail({ label, value }) {
  return (
    <div>
      <span className="block text-xs font-black uppercase tracking-[0.05em] text-[#5f675d]">{label}</span>
      <strong className="mt-1 block break-words text-lg text-[#20251f]">{value}</strong>
    </div>
  )
}

function InquiryPage({ errors, form, onCancel, onChange, onSubmit, preparedInquiry, saving }) {
  return (
    <section className="page-shell">
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
        <div>
          <PageIntro
            align="left"
            eyebrow="Inquiry"
            title="Ask before booking"
            text="Send questions about rooms, meals, arrival timing, location or special requests before you book."
          />
          <div className="mt-6 flex items-start gap-3 rounded-md border border-[#2f684d]/20 bg-[#f0f4f0] p-4 text-[#2f684d]">
            <MessageCircle className="mt-0.5 shrink-0" size={18} aria-hidden="true" />
            <p className="text-sm">
              <strong className="block font-semibold">Quick response</strong>
              We will respond by WhatsApp, email or SMS.
            </p>
          </div>
          <img className="mt-8 aspect-[4/3] w-full rounded-md object-cover" src={inquiryImage} alt="Hotel counter and inquiry support" loading="lazy" decoding="async" />
        </div>

        <form className="content-panel" onSubmit={onSubmit} noValidate>
          <div className="grid gap-4 md:grid-cols-2">
            <TextField error={errors.fullName} label="Full name" name="inquiryFullName" onChange={(value) => onChange('fullName', value)} placeholder="Your full name" value={form.fullName} />
            <TextField error={errors.email} label="Email" name="inquiryEmail" onChange={(value) => onChange('email', value)} placeholder="guest@example.com" type="email" value={form.email} />
            <TextField error={errors.phone} label="Phone number" name="inquiryPhone" onChange={(value) => onChange('phone', value)} placeholder="+977 98..." type="tel" value={form.phone} />
            <label className="grid gap-2 md:col-span-2">
              <span className="field-label">Question or request</span>
              <textarea
                className={`field-control min-h-40 py-3 ${errors.message ? 'field-control-error' : ''}`}
                onChange={(event) => onChange('message', event.target.value)}
                placeholder="Ask about rooms, food, timing or location..."
                value={form.message}
              />
              {errors.message && <span className="text-sm font-semibold text-[#a04438]">{errors.message}</span>}
            </label>
          </div>

          <div className="form-action-area">
            <div className="form-primary-actions">
              <button className="primary-action" type="submit" disabled={saving}>
                <Send size={18} aria-hidden="true" />
                {saving ? 'Sending...' : 'Send inquiry'}
              </button>
            </div>
            <button className="reset-action" type="button" onClick={onCancel}>
              Clear inquiry form
            </button>
          </div>
          {errors.submit && <p className="mt-4 text-sm font-semibold text-[#a04438]">{errors.submit}</p>}

          {preparedInquiry && (
            <div className="mt-4 rounded-md border border-[#2f684d]/35 bg-[#e8f0e8] p-4 text-[#315c40]">
              <p className="font-bold">Inquiry sent.</p>
              <p className="mt-1 text-sm">Thank you. We have received your message and will reply soon.</p>
            </div>
          )}
        </form>
      </div>
    </section>
  )
}

function PageIntro({ align = 'center', eyebrow, text, title }) {
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={fadeUp}
      transition={{ duration: 0.4 }}
      className={align === 'center' ? 'mx-auto max-w-3xl text-center' : 'max-w-2xl'}
    >
      <p className="font-bold text-[#405f46]">{eyebrow}</p>
      <h1 className="mt-2 font-serif text-3xl leading-tight text-[#20251f] sm:text-5xl">{title}</h1>
      <p className="mt-3 leading-7 text-[#5f675d] sm:mt-4 sm:leading-8">{text}</p>
    </motion.div>
  )
}

function buildCartItem(item, availability) {
  const room = roomTypes.find((roomType) => roomType.id === item.roomTypeId)
  if (!room) return null

  const quantity = Math.max(1, Number(item.quantity) || 1)
  const price = availability?.price ?? room.price
  const liveRoom = {
    ...room,
    count: availability?.totalRooms ?? room.count,
    price,
    minGuests: availability?.minGuests ?? room.minGuests ?? 1,
    capacity: availability?.capacity ?? room.capacity,
    capacityText: availability?.capacityText ?? room.capacityText,
    bedText: availability?.bedText ?? room.bedText,
  }

  return {
    ...liveRoom,
    roomTypeId: room.id,
    availableRooms: availability?.availableRooms ?? room.count,
    blockedRooms: availability?.blockedRooms ?? 0,
    quantity,
    guests: clamp(Number(item.guests) || liveRoom.minGuests, liveRoom.minGuests, liveRoom.capacity),
  }
}

function bookingCartTotal(cartItems, nights) {
  const roomSubtotal = cartItems.reduce((total, item) => total + item.price * item.quantity, 0)
  const roomCount = cartItems.reduce((total, item) => total + item.quantity, 0)
  const guestCount = cartItems.reduce((total, item) => total + item.quantity * item.guests, 0)
  const roomTotal = roomSubtotal * nights

  return {
    roomCount,
    guestCount,
    roomTotal,
    grandTotal: roomTotal,
  }
}

function getPageFromHash() {
  if (typeof window === 'undefined') return 'home'
  const hash = window.location.hash.replace('#', '')
  return pageIds.has(hash) ? hash : 'home'
}

function makeWhatsAppHref(message) {
  const number = siteInfo.whatsappNumber.replace(/\D/g, '')
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`
}

function guestOptions(room) {
  const min = room.minGuests ?? 1
  const max = room.capacity ?? min
  return Array.from({ length: max - min + 1 }, (_, index) => min + index)
}

function guestRangeText(room) {
  const min = room.minGuests ?? 1
  const max = room.capacity ?? min
  if (min === max) return `${max} guest${max === 1 ? '' : 's'}`
  return `${min} to ${max} guests`
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

export default HomePage
