import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  BedDouble,
  Bus,
  Check,
  ChevronLeft,
  ChevronRight,
  Coffee,
  MapPin,
  Menu,
  MessageCircle,
  Plane,
  Send,
  Utensils,
  Wine,
  X,
} from 'lucide-react'
import logo from '../assets/kamalamai-logo.png'
import buildingImage from '../assets/20260510_180322.jpg'
import counterImage from '../assets/20260510_180341.jpg'
import inquiryImage from '../assets/20260510_191136.jpg'
import Footer from '../components/Footer'
import { roomTypes, sharedRoomFacilities, totalRoomCount } from '../data/rooms'
import { guestServices, nearbyPlaces, siteInfo } from '../data/site'
import { bookingTotal, formatNpr, nightsBetween } from '../utils/pricing'

const pages = [
  { id: 'home', label: 'Home' },
  { id: 'booking', label: 'Rooms & Booking' },
  { id: 'services', label: 'Services' },
  { id: 'location', label: 'Location' },
  { id: 'inquiry', label: 'Inquiry' },
]

const pageIds = new Set(pages.map((page) => page.id))

const dinnerChoices = {
  chicken: { label: 'Chicken khana', price: 350 },
  veg: { label: 'Veg khana', price: 250 },
  buffet: { label: 'Buffet / menu order', price: 0 },
}

const airportPrices = {
  pickup: 800,
  drop: 800,
}

const bsMonths = [
  { en: 'Baisakh', np: 'बैशाख' },
  { en: 'Jestha', np: 'जेठ' },
  { en: 'Asar', np: 'असार' },
  { en: 'Shrawan', np: 'श्रावण' },
  { en: 'Bhadra', np: 'भाद्र' },
  { en: 'Asoj', np: 'आश्विन' },
  { en: 'Kartik', np: 'कार्तिक' },
  { en: 'Mangsir', np: 'मंसिर' },
  { en: 'Poush', np: 'पौष' },
  { en: 'Magh', np: 'माघ' },
  { en: 'Falgun', np: 'फाल्गुन' },
  { en: 'Chaitra', np: 'चैत्र' },
]

const bsCalendar = {
  2083: {
    adStart: '2026-04-14',
    monthDays: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  },
  2084: {
    adStart: '2027-04-14',
    monthDays: [31, 31, 32, 31, 31, 31, 30, 29, 29, 30, 29, 31],
  },
}

const weekLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const nepaliDigits = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९']

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0 },
}

function HomePage() {
  const [page, setPage] = useState(getPageFromHash)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [selectedRoomId, setSelectedRoomId] = useState('budget-single')
  const [guests, setGuests] = useState(1)
  const [dateMode, setDateMode] = useState('AD')
  const [activeDate, setActiveDate] = useState('checkIn')
  const [checkIn, setCheckIn] = useState(() => startOfToday())
  const [checkOut, setCheckOut] = useState(() => addDays(startOfToday(), 1))
  const [adCursor, setAdCursor] = useState(() => startOfMonth(startOfToday()))
  const [bsCursor, setBsCursor] = useState(() => adToBs(startOfToday()) ?? { year: 2083, month: 2, day: 1 })
  const [dinnerIncluded, setDinnerIncluded] = useState(false)
  const [dinnerType, setDinnerType] = useState('chicken')
  const [foodNote, setFoodNote] = useState('')
  const [airportPickup, setAirportPickup] = useState(false)
  const [airportDrop, setAirportDrop] = useState(false)
  const [form, setForm] = useState({ fullName: '', email: '', phone: '' })
  const [inquiryForm, setInquiryForm] = useState({ fullName: '', email: '', phone: '', message: '' })
  const [errors, setErrors] = useState({})
  const [inquiryErrors, setInquiryErrors] = useState({})
  const [preparedBooking, setPreparedBooking] = useState(null)
  const [preparedInquiry, setPreparedInquiry] = useState(null)

  const selectedRoom = useMemo(
    () => roomTypes.find((room) => room.id === selectedRoomId) ?? roomTypes[0],
    [selectedRoomId],
  )
  const nights = nightsBetween(checkIn, checkOut)
  const dinner = dinnerChoices[dinnerType]
  const totals = bookingTotal({
    room: selectedRoom,
    guests: Number(guests),
    nights,
    dinner: { included: dinnerIncluded, price: dinner.price },
    airport: { pickup: airportPickup, drop: airportDrop, pickupPrice: airportPrices.pickup, dropPrice: airportPrices.drop },
  })
  const genericWhatsAppHref = makeWhatsAppHref(
    `Hello ${siteInfo.shortName}, I want to ask about room availability.`,
  )
  const preparedWhatsAppHref = preparedBooking ? makeWhatsAppHref(preparedBooking.message) : genericWhatsAppHref
  const preparedInquiryHref = preparedInquiry ? makeWhatsAppHref(preparedInquiry.message) : genericWhatsAppHref

  useEffect(() => {
    const handleHashChange = () => {
      setPage(getPageFromHash())
      setMobileOpen(false)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  function navigate(nextPage) {
    setPage(nextPage)
    setMobileOpen(false)
    if (typeof window !== 'undefined') {
      window.location.hash = nextPage
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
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

  function selectDate(date) {
    setPreparedBooking(null)
    setErrors((current) => ({ ...current, date: undefined }))

    if (activeDate === 'checkIn') {
      const nextCheckOut = compareDates(date, checkOut) >= 0 ? addDays(date, 1) : checkOut
      setCheckIn(date)
      setCheckOut(nextCheckOut)
      setActiveDate('checkOut')
      focusCalendar(nextCheckOut)
      return
    }

    if (compareDates(date, checkIn) > 0) {
      setCheckOut(date)
      focusCalendar(date)
    }
  }

  function changeActiveDate(nextActiveDate) {
    setActiveDate(nextActiveDate)
    focusCalendar(nextActiveDate === 'checkIn' ? checkIn : checkOut)
  }

  function changeDateMode(nextMode) {
    setDateMode(nextMode)
    focusCalendar(activeDate === 'checkIn' ? checkIn : checkOut, nextMode)
  }

  function focusCalendar(date, mode = dateMode) {
    if (mode === 'AD') {
      setAdCursor(startOfMonth(date))
      return
    }

    const bsDate = adToBs(date)
    if (bsDate) setBsCursor(bsDate)
  }

  function moveCalendar(direction) {
    if (dateMode === 'AD') {
      setAdCursor((current) => addMonths(current, direction))
      return
    }

    setBsCursor((current) => moveBsMonth(current, direction))
  }

  function validateBooking() {
    const nextErrors = {}
    const cleanPhone = form.phone.replace(/\D/g, '')
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())

    if (!form.fullName.trim()) nextErrors.fullName = 'Full name is required.'
    if (!emailOk) nextErrors.email = 'Enter a valid email address.'
    if (cleanPhone.length < 7 || cleanPhone.length > 15) nextErrors.phone = 'Enter a valid phone number.'
    if (Number(guests) > selectedRoom.capacity) nextErrors.room = `${selectedRoom.name} fits up to ${selectedRoom.capacity} guest${selectedRoom.capacity === 1 ? '' : 's'}.`
    if (compareDates(checkIn, startOfToday()) < 0) nextErrors.date = 'Check-in date cannot be in the past.'
    if (compareDates(checkOut, checkIn) <= 0) nextErrors.date = 'Check-out must be after check-in.'

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  function handleBookingSubmit(event) {
    event.preventDefault()

    if (!validateBooking()) {
      setPreparedBooking(null)
      return
    }

    const reference = makeReference(selectedRoom, form.phone, checkIn)
    const message = buildBookingMessage({
      reference,
      form,
      selectedRoom,
      guests,
      checkIn,
      checkOut,
      nights,
      dinnerIncluded,
      dinner,
      foodNote,
      airportPickup,
      airportDrop,
      totals,
    })

    setPreparedBooking({ reference, message })
  }

  function resetBooking() {
    const today = startOfToday()
    const tomorrow = addDays(today, 1)

    setSelectedRoomId('budget-single')
    setGuests(1)
    setDateMode('AD')
    setActiveDate('checkIn')
    setCheckIn(today)
    setCheckOut(tomorrow)
    setAdCursor(startOfMonth(today))
    setBsCursor(adToBs(today) ?? { year: 2083, month: 2, day: 1 })
    setDinnerIncluded(false)
    setDinnerType('chicken')
    setFoodNote('')
    setAirportPickup(false)
    setAirportDrop(false)
    setForm({ fullName: '', email: '', phone: '' })
    setErrors({})
    setPreparedBooking(null)
  }

  function handleInquirySubmit(event) {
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

    setPreparedInquiry({
      message: [
        `Inquiry: ${siteInfo.shortName}`,
        `Name: ${inquiryForm.fullName.trim()}`,
        `Email: ${inquiryForm.email.trim()}`,
        `Phone: ${inquiryForm.phone.trim()}`,
        `Message: ${inquiryForm.message.trim()}`,
      ].join('\n'),
    })
  }

  function resetInquiry() {
    setInquiryForm({ fullName: '', email: '', phone: '', message: '' })
    setInquiryErrors({})
    setPreparedInquiry(null)
  }

  return (
    <div className="min-h-screen bg-[#f7efe2] text-[#241f1a] selection:bg-[#7a1f2b] selection:text-white">
      <Header
        currentPage={page}
        mobileOpen={mobileOpen}
        onMenuToggle={() => setMobileOpen((value) => !value)}
        onNavigate={navigate}
      />

      <main>
        {page === 'home' && <HomeLanding genericWhatsAppHref={genericWhatsAppHref} onNavigate={navigate} />}
        {page === 'booking' && (
          <BookingPage
            activeDate={activeDate}
            adCursor={adCursor}
            airportPickup={airportPickup}
            airportDrop={airportDrop}
            bsCursor={bsCursor}
            checkIn={checkIn}
            checkOut={checkOut}
            dateMode={dateMode}
            dinnerIncluded={dinnerIncluded}
            dinnerType={dinnerType}
            errors={errors}
            form={form}
            guests={guests}
            nights={nights}
            onActiveDateChange={changeActiveDate}
            onCalendarMove={moveCalendar}
            onCancel={resetBooking}
            onDateModeChange={changeDateMode}
            onDateSelect={selectDate}
            onDinnerIncludedChange={(value) => {
              setDinnerIncluded(value)
              setPreparedBooking(null)
            }}
            onDinnerTypeChange={(value) => {
              setDinnerType(value)
              setPreparedBooking(null)
            }}
            onFoodNoteChange={(value) => {
              setFoodNote(value)
              setPreparedBooking(null)
            }}
            onFormChange={updateForm}
            onGuestsChange={(value) => {
              setGuests(Number(value))
              setPreparedBooking(null)
              setErrors((current) => ({ ...current, room: undefined }))
            }}
            onPickupChange={(value) => {
              setAirportPickup(value)
              setPreparedBooking(null)
            }}
            onDropChange={(value) => {
              setAirportDrop(value)
              setPreparedBooking(null)
            }}
            onRoomChange={(value) => {
              const nextRoom = roomTypes.find((room) => room.id === value) ?? roomTypes[0]
              setSelectedRoomId(value)
              setGuests((current) => Math.min(Number(current), nextRoom.capacity))
              setPreparedBooking(null)
              setErrors((current) => ({ ...current, room: undefined }))
            }}
            onSubmit={handleBookingSubmit}
            preparedBooking={preparedBooking}
            preparedWhatsAppHref={preparedWhatsAppHref}
            selectedRoom={selectedRoom}
            selectedRoomId={selectedRoomId}
            foodNote={foodNote}
            totals={totals}
          />
        )}
        {page === 'services' && <ServicesPage onNavigate={navigate} />}
        {page === 'location' && <LocationPage onNavigate={navigate} />}
        {page === 'inquiry' && (
          <InquiryPage
            errors={inquiryErrors}
            form={inquiryForm}
            onCancel={resetInquiry}
            onChange={updateInquiry}
            onSubmit={handleInquirySubmit}
            preparedInquiry={preparedInquiry}
            preparedInquiryHref={preparedInquiryHref}
          />
        )}
      </main>

      <Footer />

      <a
        className="fixed bottom-5 right-5 z-50 inline-grid h-14 w-14 place-items-center rounded-full bg-[#176f46] text-white shadow-lg transition hover:-translate-y-1 focus:outline-none focus:ring-2 focus:ring-[#176f46] focus:ring-offset-2 focus:ring-offset-[#f7efe2]"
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
    <header className="sticky top-0 z-40 border-b border-[#d9c8ad] bg-[#f7efe2]/96 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <button className="flex items-center gap-3 text-left" type="button" onClick={() => onNavigate('home')}>
          <img className="h-11 w-11 rounded bg-white object-cover" src={logo} alt="Kamalamai Guest House logo" />
          <span className="hidden text-base font-bold text-[#7a1f2b] sm:block">{siteInfo.shortName}</span>
        </button>

        <div className="hidden items-center gap-1 text-sm font-semibold text-[#4f4438] lg:flex">
          {pages.map((item) => (
            <button
              key={item.id}
              className={`rounded-md px-3 py-2 transition ${
                currentPage === item.id ? 'bg-[#7a1f2b] text-white' : 'hover:bg-white hover:text-[#7a1f2b]'
              }`}
              type="button"
              onClick={() => onNavigate(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <button
          className="inline-grid h-11 w-11 place-items-center rounded-md border border-[#d9c8ad] text-[#7a1f2b] lg:hidden"
          type="button"
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          onClick={onMenuToggle}
        >
          {mobileOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
        </button>
      </nav>

      {mobileOpen && (
        <div className="border-t border-[#d9c8ad] bg-[#f7efe2] px-4 py-4 lg:hidden">
          <div className="grid gap-2">
            {pages.map((item) => (
              <button
                key={item.id}
                className={`rounded-md px-3 py-3 text-left font-semibold ${
                  currentPage === item.id ? 'bg-[#7a1f2b] text-white' : 'text-[#4f4438] hover:bg-white'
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

function HomeLanding({ genericWhatsAppHref, onNavigate }) {
  return (
    <>
      <section className="relative min-h-[calc(100svh-4rem)] overflow-hidden bg-[#211d19] text-white">
        <img className="absolute inset-0 h-full w-full object-cover" src={buildingImage} alt="Kamalamai Guest House building exterior" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#211d19]/92 via-[#211d19]/68 to-[#211d19]/25" />
        <div className="relative mx-auto flex min-h-[calc(100svh-4rem)] max-w-7xl items-center px-4 py-16 sm:px-6 lg:px-8">
          <motion.div initial="hidden" animate="visible" variants={fadeUp} transition={{ duration: 0.5 }} className="max-w-2xl">
            <p className="mb-4 inline-flex rounded bg-[#f7efe2] px-3 py-2 text-sm font-bold text-[#7a1f2b]">{siteInfo.location}</p>
            <h1 className="font-serif text-5xl leading-none sm:text-6xl lg:text-7xl">{siteInfo.name}</h1>
            <p className="mt-6 max-w-xl text-xl leading-8 text-white/86">
              Common budget hotel near New Bus Park with 17 rooms, private toilets, fans, room food service, drinks and free cleaning.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <button className="light-action" type="button" onClick={() => onNavigate('booking')}>
                Book a Room
              </button>
              <button className="hero-outline-action" type="button" onClick={() => onNavigate('booking')}>
                View Rooms
              </button>
              <a className="hero-outline-action" href={genericWhatsAppHref} target="_blank" rel="noreferrer">
                <MessageCircle size={19} aria-hidden="true" />
                WhatsApp
              </a>
            </div>
            <div className="mt-10 grid max-w-xl grid-cols-3 border-y border-white/25 py-4">
              <HeroFact value={String(totalRoomCount)} label="Rooms" />
              <HeroFact value="2" label="Buildings" />
              <HeroFact value="300m" label="Bus Park" />
            </div>
          </motion.div>
        </div>
      </section>

      <section className="px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            eyebrow="Simple choices"
            title="Clear rooms, clear food, clear contact"
            text="The website now has separate pages so guests can move directly to booking, room prices, services, location or inquiry."
          />
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            <HomeOption icon={BedDouble} title="Rooms from NPR 799" text="Choose a room and book from the same page." onClick={() => onNavigate('booking')} />
            <HomeOption icon={Utensils} title="Food and drinks" text="Every kind of food is available, with alcohol and other drinks for adult guests." onClick={() => onNavigate('services')} />
            <HomeOption icon={MessageCircle} title="Inquiry first" text="Guests can ask questions before sending a booking request." onClick={() => onNavigate('inquiry')} />
          </div>

          <div className="mt-10 grid gap-3 border-y border-[#d9c8ad] py-6 sm:grid-cols-2 lg:grid-cols-4">
            {guestServices.slice(0, 4).map((service) => (
              <div key={service} className="flex items-start gap-3">
                <Check className="mt-0.5 text-[#176f46]" size={19} aria-hidden="true" />
                <span className="font-semibold leading-6 text-[#372f27]">{service}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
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

function HomeOption({ icon: Icon, onClick, text, title }) {
  return (
    <button className="option-tile text-left" type="button" onClick={onClick}>
      <Icon className="text-[#7a1f2b]" size={24} aria-hidden="true" />
      <span className="mt-4 block text-xl font-bold text-[#241f1a]">{title}</span>
      <span className="mt-2 block leading-7 text-[#625647]">{text}</span>
    </button>
  )
}

function BookingPage({
  activeDate,
  adCursor,
  airportPickup,
  airportDrop,
  bsCursor,
  checkIn,
  checkOut,
  dateMode,
  dinnerIncluded,
  dinnerType,
  errors,
  foodNote,
  form,
  guests,
  nights,
  onActiveDateChange,
  onCalendarMove,
  onCancel,
  onDateModeChange,
  onDateSelect,
  onDinnerIncludedChange,
  onDinnerTypeChange,
  onDropChange,
  onFoodNoteChange,
  onFormChange,
  onGuestsChange,
  onPickupChange,
  onRoomChange,
  onSubmit,
  preparedBooking,
  preparedWhatsAppHref,
  selectedRoom,
  selectedRoomId,
  totals,
}) {
  return (
    <section className="page-shell">
      <div className="mx-auto max-w-7xl">
        <PageIntro
          eyebrow="Rooms and booking"
          title="Choose room and book here"
          text="Pick a room first, then choose date, food, airport pickup or drop, and contact details on the same page."
        />

        <form className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_390px]" onSubmit={onSubmit} noValidate>
          <div className="grid gap-6">
            <BookingPanel number="1" title="Choose room">
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
                {roomTypes.map((room) => (
                  <button
                    key={room.id}
                    className={`room-choice ${selectedRoomId === room.id ? 'room-choice-active' : ''}`}
                    type="button"
                    onClick={() => onRoomChange(room.id)}
                  >
                    <img className="aspect-[4/3] w-full rounded object-cover" src={room.image} alt={`${room.name} room`} />
                    <span className="mt-3 block font-bold">{room.name}</span>
                    <span className="mt-1 block text-sm">{formatNpr(room.price)} per night</span>
                  </button>
                ))}
              </div>
              <div className="mt-4 grid gap-4 md:grid-cols-[1fr_220px]">
                <div className="rounded-md bg-[#f7efe2] p-4">
                  <p className="font-bold text-[#241f1a]">{selectedRoom.name}</p>
                  <p className="mt-1 text-sm leading-6 text-[#625647]">{selectedRoom.summary}</p>
                </div>
                <label className="grid gap-2">
                  <span className="field-label">Guests</span>
                  <select className="field-control" value={guests} onChange={(event) => onGuestsChange(event.target.value)}>
                    {Array.from({ length: 8 }, (_, index) => index + 1).map((count) => (
                      <option key={count} value={count}>
                        {count} guest{count === 1 ? '' : 's'}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {sharedRoomFacilities.map((facility) => (
                  <div key={facility} className="flex items-center gap-3 rounded-md bg-[#fff8ed] px-3 py-3">
                    <Check className="text-[#176f46]" size={17} aria-hidden="true" />
                    <span className="text-sm font-semibold text-[#372f27]">{facility}</span>
                  </div>
                ))}
              </div>
              {errors.room && <p className="mt-3 text-sm font-semibold text-[#b42318]">{errors.room}</p>}
            </BookingPanel>

            <BookingPanel number="2" title="Choose dates">
              <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
                <div className="grid content-start gap-3">
                  <div className="flex rounded-md border border-[#d9c8ad] bg-[#f7efe2] p-1">
                    {['AD', 'BS'].map((mode) => (
                      <button
                        key={mode}
                        className={`min-h-10 flex-1 rounded px-3 text-sm font-bold transition ${
                          dateMode === mode ? 'bg-[#7a1f2b] text-white' : 'text-[#4f4438] hover:bg-white'
                        }`}
                        type="button"
                        onClick={() => onDateModeChange(mode)}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                  <DateSummaryButton active={activeDate === 'checkIn'} date={checkIn} label="Check-in" onClick={() => onActiveDateChange('checkIn')} />
                  <DateSummaryButton active={activeDate === 'checkOut'} date={checkOut} label="Check-out" onClick={() => onActiveDateChange('checkOut')} />
                  {errors.date && <span className="text-sm font-semibold text-[#b42318]">{errors.date}</span>}
                </div>
                <CalendarGrid
                  activeDate={activeDate}
                  adCursor={adCursor}
                  bsCursor={bsCursor}
                  checkIn={checkIn}
                  checkOut={checkOut}
                  dateMode={dateMode}
                  onMove={onCalendarMove}
                  onSelect={onDateSelect}
                />
              </div>
            </BookingPanel>

            <BookingPanel number="3" title="Food, drinks and airport">
              <div className="grid gap-4">
                <div className="rounded-md border border-[#d9c8ad] bg-[#f7efe2] p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-bold text-[#241f1a]">Food order</p>
                      <p className="mt-1 text-sm text-[#625647]">Breakfast and dinner are not free. Every kind of food can be ordered separately.</p>
                    </div>
                    <div className="flex rounded-md border border-[#d9c8ad] bg-white p-1">
                      <button className={`toggle-button ${dinnerIncluded ? 'toggle-button-active' : ''}`} type="button" onClick={() => onDinnerIncludedChange(true)}>
                        Include
                      </button>
                      <button className={`toggle-button ${!dinnerIncluded ? 'toggle-button-active' : ''}`} type="button" onClick={() => onDinnerIncludedChange(false)}>
                        Exclude
                      </button>
                    </div>
                  </div>

                  {dinnerIncluded && (
                    <div className="mt-4 grid gap-3 sm:grid-cols-3">
                      {Object.entries(dinnerChoices).map(([key, option]) => (
                        <button
                          key={key}
                          className={`choice-button ${dinnerType === key ? 'choice-button-active' : ''}`}
                          type="button"
                          onClick={() => onDinnerTypeChange(key)}
                        >
                          <span className="block font-bold">{option.label}</span>
                          <span className="mt-1 block text-sm">
                            {option.price > 0 ? `${formatNpr(option.price)} per guest` : 'Price confirmed by hotel'}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {dinnerIncluded && (
                    <label className="mt-4 grid gap-2">
                      <span className="field-label">Food note</span>
                      <textarea
                        className="field-control min-h-24 py-3"
                        onChange={(event) => onFoodNoteChange(event.target.value)}
                        placeholder="Example: buffet for 2 people, extra rice, tea, cold drinks..."
                        value={foodNote}
                      />
                    </label>
                  )}
                </div>

                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  <InfoLine icon={Wine} text="Alcohol available for adult guests." />
                  <InfoLine icon={Coffee} text="Tea, coffee, soft drinks and other drinks are available." />
                  <InfoLine icon={Utensils} text="Food delivery to rooms is available." />
                  <label className="flex items-start gap-3 rounded-md border border-[#d9c8ad] bg-white p-4">
                    <input className="mt-1 h-5 w-5 accent-[#7a1f2b]" type="checkbox" checked={airportPickup} onChange={(event) => onPickupChange(event.target.checked)} />
                    <span>
                      <span className="block font-bold text-[#241f1a]">Airport pickup</span>
                      <span className="mt-1 block text-sm text-[#625647]">{formatNpr(airportPrices.pickup)} fixed charge.</span>
                    </span>
                  </label>
                  <label className="flex items-start gap-3 rounded-md border border-[#d9c8ad] bg-white p-4">
                    <input className="mt-1 h-5 w-5 accent-[#7a1f2b]" type="checkbox" checked={airportDrop} onChange={(event) => onDropChange(event.target.checked)} />
                    <span>
                      <span className="block font-bold text-[#241f1a]">Airport drop</span>
                      <span className="mt-1 block text-sm text-[#625647]">{formatNpr(airportPrices.drop)} fixed charge.</span>
                    </span>
                  </label>
                </div>
              </div>
            </BookingPanel>

            <BookingPanel number="4" title="Guest contact">
              <div className="grid gap-4 md:grid-cols-3">
                <TextField error={errors.fullName} label="Full name" name="fullName" onChange={(value) => onFormChange('fullName', value)} placeholder="Guest full name" value={form.fullName} />
                <TextField error={errors.email} label="Email" name="email" onChange={(value) => onFormChange('email', value)} placeholder="guest@example.com" type="email" value={form.email} />
                <TextField error={errors.phone} label="Phone number" name="phone" onChange={(value) => onFormChange('phone', value)} placeholder="+977 98..." type="tel" value={form.phone} />
              </div>

              <div className="form-action-area">
                <div className="form-primary-actions">
                  <button className="primary-action" type="submit">
                    <Send size={18} aria-hidden="true" />
                    Prepare Request
                  </button>
                  {preparedBooking && (
                    <a className="whatsapp-action" href={preparedWhatsAppHref} target="_blank" rel="noreferrer">
                      <MessageCircle size={18} aria-hidden="true" />
                      Send on WhatsApp
                    </a>
                  )}
                </div>
                <button className="reset-action" type="button" onClick={onCancel}>
                  Clear booking form
                </button>
              </div>

              {preparedBooking && (
                <div className="mt-4 rounded-md border border-[#176f46]/35 bg-[#eff8f2] p-4 text-[#155d34]">
                  <p className="font-bold">Booking request ready.</p>
                  <p className="mt-1 text-sm">Reference: {preparedBooking.reference}. Send it on WhatsApp or call the hotel to confirm availability.</p>
                </div>
              )}
            </BookingPanel>
          </div>

          <BookingPricePanel airportDrop={airportDrop} airportPickup={airportPickup} dinnerIncluded={dinnerIncluded} dinnerType={dinnerType} guests={guests} nights={nights} selectedRoom={selectedRoom} totals={totals} />
        </form>
      </div>
    </section>
  )
}

function BookingPanel({ children, number, title }) {
  return (
    <section className="content-panel">
      <div className="mb-5 flex items-center gap-3">
        <span className="grid h-9 w-9 place-items-center rounded bg-[#7a1f2b] text-sm font-bold text-white">{number}</span>
        <h2 className="text-2xl font-bold text-[#241f1a]">{title}</h2>
      </div>
      {children}
    </section>
  )
}

function TextField({ error, label, name, onChange, placeholder, type = 'text', value }) {
  return (
    <label className="grid gap-2">
      <span className="field-label">{label}</span>
      <input
        className={`field-control ${error ? 'field-control-error' : ''}`}
        name={name}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        type={type}
        value={value}
      />
      {error && <span className="text-sm font-semibold text-[#b42318]">{error}</span>}
    </label>
  )
}

function DateSummaryButton({ active, date, label, onClick }) {
  return (
    <button className={`date-summary-button ${active ? 'date-summary-button-active' : ''}`} type="button" onClick={onClick}>
      <span className="block text-sm font-bold text-[#7a1f2b]">{label}</span>
      <span className="mt-2 block text-lg font-bold text-[#241f1a]">{formatAdDate(date)}</span>
      <span className="mt-1 block text-sm text-[#625647]">{formatBsDate(date)}</span>
    </button>
  )
}

function CalendarGrid({ activeDate, adCursor, bsCursor, checkIn, checkOut, dateMode, onMove, onSelect }) {
  const today = startOfToday()
  const cells = dateMode === 'AD' ? getAdCalendarCells(adCursor) : getBsCalendarCells(bsCursor)
  const title =
    dateMode === 'AD'
      ? adCursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
      : `${bsMonths[bsCursor.month - 1].np} ${toNepaliNumber(bsCursor.year)} BS`

  return (
    <div className="calendar-panel">
      <div className="mb-4 flex items-center justify-between gap-3">
        <button className="calendar-nav-button" type="button" onClick={() => onMove(-1)} aria-label="Previous month">
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
        <div className="text-center">
          <p className="font-bold text-[#241f1a]">{title}</p>
          <p className="text-sm text-[#625647]">Selecting {activeDate === 'checkIn' ? 'check-in' : 'check-out'}</p>
        </div>
        <button className="calendar-nav-button" type="button" onClick={() => onMove(1)} aria-label="Next month">
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold text-[#625647]">
        {weekLabels.map((day) => (
          <span key={day} className="py-2">
            {day}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map((cell, index) => {
          if (!cell) return <span key={`blank-${index}`} className="aspect-square" />

          const selectedCheckIn = sameDate(cell.date, checkIn)
          const selectedCheckOut = sameDate(cell.date, checkOut)
          const inRange = compareDates(cell.date, checkIn) > 0 && compareDates(cell.date, checkOut) < 0
          const disabled = activeDate === 'checkIn' ? compareDates(cell.date, today) < 0 : compareDates(cell.date, checkIn) <= 0
          const label = dateMode === 'BS' ? toNepaliNumber(cell.day) : cell.day

          return (
            <button
              key={cell.key}
              className={`calendar-day ${selectedCheckIn || selectedCheckOut ? 'calendar-day-selected' : ''} ${inRange ? 'calendar-day-range' : ''}`}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(cell.date)}
            >
              {label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function InfoLine({ icon: Icon, text }) {
  return (
    <div className="flex items-start gap-3 rounded-md border border-[#d9c8ad] bg-white p-4">
      <Icon className="mt-0.5 text-[#7a1f2b]" size={19} aria-hidden="true" />
      <span className="font-semibold leading-6 text-[#372f27]">{text}</span>
    </div>
  )
}

function BookingPricePanel({ airportDrop, airportPickup, dinnerIncluded, dinnerType, guests, nights, selectedRoom, totals }) {
  const dinner = dinnerChoices[dinnerType]

  return (
    <aside className="price-panel lg:sticky lg:top-24">
      <img className="aspect-[4/3] w-full rounded object-cover" src={selectedRoom.image} alt={`${selectedRoom.name} room`} />
      <div className="mt-5">
        <p className="text-sm font-bold text-[#7a1f2b]">{selectedRoom.count} room{selectedRoom.count === 1 ? '' : 's'} in this type</p>
        <h3 className="mt-1 text-2xl font-bold text-[#241f1a]">{selectedRoom.name}</h3>
        <p className="mt-2 text-[#625647]">{selectedRoom.bedText}. Private toilet and fan included.</p>
      </div>

      <div className="mt-6 grid gap-3 border-y border-[#d9c8ad] py-5">
        <PriceLine label={`${formatNpr(selectedRoom.price)} x ${nights} night${nights === 1 ? '' : 's'}`} value={totals.roomTotal} />
        <PriceLine
          label={dinnerIncluded ? `${dinner.label} x ${guests} guest${Number(guests) === 1 ? '' : 's'} x ${nights}` : 'Food excluded'}
          value={totals.dinnerTotal}
          valueText={dinnerIncluded && dinner.price === 0 ? 'Confirm' : undefined}
        />
        <PriceLine
          label={airportPickup || airportDrop ? 'Airport service' : 'Airport service not selected'}
          value={totals.airportTotal}
        />
      </div>

      <div className="mt-5 flex items-end justify-between gap-4">
        <span className="font-bold text-[#372f27]">Estimated total</span>
        <strong className="text-3xl text-[#7a1f2b]">{formatNpr(totals.grandTotal)}</strong>
      </div>
      <p className="mt-3 text-sm leading-6 text-[#625647]">Final room availability, food order and pickup charge are confirmed by the hotel.</p>
    </aside>
  )
}

function PriceLine({ label, value, valueText }) {
  return (
    <div className="flex items-center justify-between gap-4 text-sm">
      <span className="text-[#625647]">{label}</span>
      <strong className="text-[#372f27]">{valueText ?? formatNpr(value)}</strong>
    </div>
  )
}

function ServicesPage({ onNavigate }) {
  const serviceIcons = [Utensils, Utensils, Coffee, Wine, Wine, Check, Plane, Check]

  return (
    <section className="page-shell bg-[#fffaf2]">
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
        <div>
          <PageIntro
            align="left"
            eyebrow="Food, drinks and help"
            title="Hotel services"
            text="Food and drinks can be ordered to rooms. Cleaning is free, and travel help is available by request."
          />
          <div className="mt-8 grid gap-3">
            {guestServices.map((service, index) => {
              const Icon = serviceIcons[index] ?? Check
              return (
                <div key={service} className="service-line">
                  <Icon className="text-[#7a1f2b]" size={19} aria-hidden="true" />
                  <span className="font-semibold text-[#372f27]">{service}</span>
                </div>
              )
            })}
          </div>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button className="primary-action" type="button" onClick={() => onNavigate('booking')}>
              Book With Food Option
            </button>
            <button className="secondary-action" type="button" onClick={() => onNavigate('inquiry')}>
              Ask First
            </button>
          </div>
        </div>

        <img className="aspect-[4/3] w-full rounded-md object-cover" src={counterImage} alt="Drinks counter at Kamalamai Guest House" />
      </div>
    </section>
  )
}

function LocationPage({ onNavigate }) {
  return (
    <section className="page-shell">
      <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[0.85fr_1.15fr]">
        <div>
          <PageIntro
            align="left"
            eyebrow="Location"
            title="Near New Bus Park"
            text="Good for transit guests, city visitors and travelers who need quick movement around Kathmandu."
          />
          <div className="mt-8 grid gap-3">
            {nearbyPlaces.map((place, index) => (
              <div key={place} className="flex items-center gap-3">
                {index === 0 ? <Bus className="text-[#7a1f2b]" size={20} aria-hidden="true" /> : <MapPin className="text-[#7a1f2b]" size={20} aria-hidden="true" />}
                <span className="font-semibold text-[#372f27]">{place}</span>
              </div>
            ))}
          </div>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a className="primary-action" href={siteInfo.mapUrl} target="_blank" rel="noreferrer">
              <MapPin size={18} aria-hidden="true" />
              Open Google Map
            </a>
            <button className="secondary-action" type="button" onClick={() => onNavigate('booking')}>
              <Plane size={18} aria-hidden="true" />
              Request Pickup
            </button>
          </div>
        </div>

        <iframe
          className="min-h-[420px] w-full rounded-md border border-[#d9c8ad]"
          src={siteInfo.mapEmbedSrc}
          title="Kamalamai Guest House map"
          allowFullScreen
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>
    </section>
  )
}

function InquiryPage({ errors, form, onCancel, onChange, onSubmit, preparedInquiry, preparedInquiryHref }) {
  return (
    <section className="page-shell">
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
        <div>
          <PageIntro
            align="left"
            eyebrow="Inquiry"
            title="Ask before booking"
            text="Use this place for room questions, food questions, alcohol or drink questions, pickup timing, or anything unclear."
          />
          <img className="mt-8 aspect-[4/3] w-full rounded-md object-cover" src={inquiryImage} alt="Hotel counter drinks and inquiry support" />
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
                placeholder="Ask about rooms, food, drinks, pickup or location..."
                value={form.message}
              />
              {errors.message && <span className="text-sm font-semibold text-[#b42318]">{errors.message}</span>}
            </label>
          </div>

          <div className="form-action-area">
            <div className="form-primary-actions">
              <button className="primary-action" type="submit">
                <Send size={18} aria-hidden="true" />
                Prepare Inquiry
              </button>
              {preparedInquiry && (
                <a className="whatsapp-action" href={preparedInquiryHref} target="_blank" rel="noreferrer">
                  <MessageCircle size={18} aria-hidden="true" />
                  Send on WhatsApp
                </a>
              )}
            </div>
            <button className="reset-action" type="button" onClick={onCancel}>
              Clear inquiry form
            </button>
          </div>

          {preparedInquiry && (
            <div className="mt-4 rounded-md border border-[#176f46]/35 bg-[#eff8f2] p-4 text-[#155d34]">
              <p className="font-bold">Inquiry ready.</p>
              <p className="mt-1 text-sm">Send it on WhatsApp so the hotel can reply directly.</p>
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
      <p className="font-bold text-[#7a1f2b]">{eyebrow}</p>
      <h1 className="mt-2 font-serif text-4xl leading-tight text-[#241f1a] sm:text-5xl">{title}</h1>
      <p className="mt-4 leading-8 text-[#625647]">{text}</p>
    </motion.div>
  )
}

function SectionHeading({ eyebrow, text, title }) {
  return (
    <div className="mx-auto max-w-3xl text-center">
      <p className="font-bold text-[#7a1f2b]">{eyebrow}</p>
      <h2 className="mt-2 font-serif text-4xl leading-tight text-[#241f1a] sm:text-5xl">{title}</h2>
      <p className="mt-4 leading-8 text-[#625647]">{text}</p>
    </div>
  )
}

function getPageFromHash() {
  if (typeof window === 'undefined') return 'home'
  const hash = window.location.hash.replace('#', '')
  return pageIds.has(hash) ? hash : 'home'
}

function getAdCalendarCells(cursor) {
  const year = cursor.getFullYear()
  const month = cursor.getMonth()
  const firstDay = new Date(year, month, 1)
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cells = Array.from({ length: firstDay.getDay() }, () => null)

  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push({
      day,
      date: new Date(year, month, day),
      key: `ad-${year}-${month}-${day}`,
    })
  }

  return cells
}

function getBsCalendarCells(cursor) {
  const yearInfo = bsCalendar[cursor.year] ?? bsCalendar[2083]
  const monthDays = yearInfo.monthDays[cursor.month - 1]
  const firstAdDate = bsToAd({ year: cursor.year, month: cursor.month, day: 1 })
  const cells = Array.from({ length: firstAdDate.getDay() }, () => null)

  for (let day = 1; day <= monthDays; day += 1) {
    cells.push({
      day,
      date: bsToAd({ year: cursor.year, month: cursor.month, day }),
      key: `bs-${cursor.year}-${cursor.month}-${day}`,
    })
  }

  return cells
}

function bsToAd(bsDate) {
  const yearInfo = bsCalendar[bsDate.year]
  if (!yearInfo) return parseDateInput(bsCalendar[2083].adStart)

  const offset =
    yearInfo.monthDays.slice(0, bsDate.month - 1).reduce((total, days) => total + days, 0) +
    bsDate.day -
    1

  return addDays(parseDateInput(yearInfo.adStart), offset)
}

function adToBs(date) {
  const target = stripTime(date)
  const years = Object.keys(bsCalendar).map(Number)

  for (const year of years) {
    const start = parseDateInput(bsCalendar[year].adStart)
    const nextYear = bsCalendar[year + 1]?.adStart ? parseDateInput(bsCalendar[year + 1].adStart) : addDays(start, 365)

    if (compareDates(target, start) >= 0 && compareDates(target, nextYear) < 0) {
      let dayOfYear = Math.round((target.getTime() - start.getTime()) / 86400000)

      for (let month = 1; month <= 12; month += 1) {
        const monthLength = bsCalendar[year].monthDays[month - 1]
        if (dayOfYear < monthLength) {
          return { year, month, day: dayOfYear + 1 }
        }
        dayOfYear -= monthLength
      }
    }
  }

  return null
}

function moveBsMonth(cursor, direction) {
  let nextYear = cursor.year
  let nextMonth = cursor.month + direction

  if (nextMonth < 1) {
    nextYear -= 1
    nextMonth = 12
  }

  if (nextMonth > 12) {
    nextYear += 1
    nextMonth = 1
  }

  if (!bsCalendar[nextYear]) return cursor
  return { year: nextYear, month: nextMonth, day: 1 }
}

function buildBookingMessage({
  reference,
  form,
  selectedRoom,
  guests,
  checkIn,
  checkOut,
  nights,
  dinnerIncluded,
  dinner,
  foodNote,
  airportPickup,
  airportDrop,
  totals,
}) {
  const foodLine = dinnerIncluded
    ? `${dinner.label}${dinner.price > 0 ? ` (${formatNpr(dinner.price)} per guest)` : ' (price confirmed by hotel)'}`
    : 'Not included'
  const airportLine = [
    airportPickup ? `Pickup ${formatNpr(airportPrices.pickup)}` : null,
    airportDrop ? `Drop ${formatNpr(airportPrices.drop)}` : null,
  ]
    .filter(Boolean)
    .join(', ')

  return [
    `Booking request: ${siteInfo.shortName}`,
    `Reference: ${reference}`,
    `Name: ${form.fullName.trim()}`,
    `Email: ${form.email.trim()}`,
    `Phone: ${form.phone.trim()}`,
    `Room: ${selectedRoom.name} (${formatNpr(selectedRoom.price)} per night)`,
    `Guests: ${guests}`,
    `Check-in: ${formatAdDate(checkIn)} / ${formatBsDate(checkIn)}`,
    `Check-out: ${formatAdDate(checkOut)} / ${formatBsDate(checkOut)}`,
    `Nights: ${nights}`,
    `Food order: ${foodLine}`,
    `Food note: ${foodNote.trim() || 'No extra note'}`,
    `Airport pickup/drop: ${airportLine || 'No'}`,
    `Estimated total: ${formatNpr(totals.grandTotal)}`,
  ].join('\n')
}

function makeReference(room, phone, checkIn) {
  const phoneTail = phone.replace(/\D/g, '').slice(-4) || '0000'
  const dateCode = formatDateInput(checkIn).replaceAll('-', '')
  return `KGH-${room.id.toUpperCase()}-${dateCode}-${phoneTail}`
}

function makeWhatsAppHref(message) {
  const number = siteInfo.whatsappNumber.replace(/\D/g, '')
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`
}

function formatAdDate(date) {
  return stripTime(date).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function formatBsDate(date) {
  const bsDate = adToBs(date)
  if (!bsDate) return 'BS date unavailable'

  return `${bsMonths[bsDate.month - 1].en} ${toNepaliNumber(bsDate.day)}, ${toNepaliNumber(bsDate.year)} BS`
}

function toNepaliNumber(value) {
  return String(value)
    .split('')
    .map((digit) => nepaliDigits[Number(digit)] ?? digit)
    .join('')
}

function startOfToday() {
  return stripTime(new Date())
}

function startOfMonth(date) {
  const clean = stripTime(date)
  return new Date(clean.getFullYear(), clean.getMonth(), 1)
}

function addDays(date, days) {
  const next = stripTime(date)
  next.setDate(next.getDate() + days)
  return next
}

function addMonths(date, months) {
  const next = startOfMonth(date)
  next.setMonth(next.getMonth() + months)
  return next
}

function compareDates(left, right) {
  return stripTime(left).getTime() - stripTime(right).getTime()
}

function sameDate(left, right) {
  return compareDates(left, right) === 0
}

function stripTime(date) {
  const clean = new Date(date)
  clean.setHours(12, 0, 0, 0)
  return clean
}

function parseDateInput(value) {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day, 12)
}

function formatDateInput(date) {
  const clean = stripTime(date)
  const year = clean.getFullYear()
  const month = String(clean.getMonth() + 1).padStart(2, '0')
  const day = String(clean.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export default HomePage
