import { useCallback, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  BedDouble,
  CalendarDays,
  CheckCircle2,
  Coffee,
  Fan,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  Search,
  Send,
  Snowflake,
  Users,
  Wifi,
  Wind,
  X,
} from 'lucide-react'
import logo from '../assets/kamalamai-logo.png'
import Footer from '../components/Footer'
import { rooms } from '../data/rooms'
import { siteInfo } from '../data/site'
import { useRoomSocket } from '../hooks/useRoomSocket'
import { formatNpr } from '../utils/pricing'

const buildingImage =
  'https://images.unsplash.com/photo-1605276374104-dee2a0ed3cd6?auto=format&fit=crop&w=900&q=85'

const pages = [
  { id: 'home', label: 'Home' },
  { id: 'rooms', label: 'Rooms' },
  { id: 'contact', label: 'Help' },
]

const routeIds = [...pages.map((page) => page.id), 'booking']

const serviceNotes = [
  {
    title: 'Fair Prices',
    text: 'Every room shows its nightly NPR price before guests ask.',
    icon: BedDouble,
  },
  {
    title: 'Honest Comfort',
    text: 'AC, fan, WiFi, beds, and guest limits stay visible on each room.',
    icon: Wind,
  },
  {
    title: 'Warm Help',
    text: 'Call, WhatsApp, or send a message before booking.',
    icon: Coffee,
  },
]

const pageIds = new Set(routeIds)

const initialFilters = {
  checkIn: '',
  checkOut: '',
  guests: '2',
  comfort: 'all',
  availableOnly: true,
}

const reveal = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0 },
}

function getPageFromHash() {
  if (typeof window === 'undefined') return 'home'

  const hash = window.location.hash.replace('#', '')
  return pageIds.has(hash) ? hash : 'home'
}

function HomePage() {
  const [page, setPage] = useState(getPageFromHash)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [filters, setFilters] = useState(initialFilters)
  const [selectedRoom, setSelectedRoom] = useState(null)
  const [contactForm, setContactForm] = useState({ name: '', phone: '', message: '' })
  const [sentMessage, setSentMessage] = useState(null)
  const [bookingLookup, setBookingLookup] = useState({ email: '', reference: '' })
  const [bookingResult, setBookingResult] = useState(null)

  const availableCount = useMemo(() => rooms.filter((room) => room.available).length, [])
  const whatsAppNumber = siteInfo.phone.replace(/\D/g, '')
  const whatsAppHref = `https://wa.me/${whatsAppNumber}?text=${encodeURIComponent(
    'Hello Kamalamai, I would like to ask about room availability.',
  )}`

  const visibleRooms = useMemo(() => {
    return rooms.filter((room) => {
      const guestsMatch = room.guests >= Number(filters.guests)
      const comfortMatch =
        filters.comfort === 'all' ||
        (filters.comfort === 'ac' && room.hasAc) ||
        (filters.comfort === 'fan' && !room.hasAc)
      const availabilityMatch = !filters.availableOnly || room.available

      return guestsMatch && comfortMatch && availabilityMatch
    })
  }, [filters])

  const handleRoomUpdate = useCallback((payload) => {
    console.info('Room update received', payload)
  }, [])

  useRoomSocket(handleRoomUpdate)

  useEffect(() => {
    const handleHashChange = () => {
      setPage(getPageFromHash())
      setMobileOpen(false)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    window.addEventListener('hashchange', handleHashChange)

    if (!window.location.hash) {
      window.history.replaceState(null, '', '#home')
    }

    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  function navigate(nextPage) {
    if (page === nextPage) {
      setMobileOpen(false)
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    window.location.hash = nextPage
  }

  function handleSearch(nextFilters = filters) {
    setFilters(nextFilters)
    navigate('rooms')
  }

  function handleBookRoom(room) {
    setSelectedRoom(room)
    setSentMessage(null)
    setContactForm((current) => ({
      ...current,
      message: `Hello Kamalamai, I would like to ask about ${room.id} - ${room.name}.`,
    }))
    navigate('contact')
  }

  function handleContactSubmit(event) {
    event.preventDefault()
    const reference = selectedRoom ? `${selectedRoom.id}-${contactForm.phone.slice(-3) || '000'}` : 'KGH-HELP-000'

    setSentMessage({
      reference,
      room: selectedRoom?.name ?? 'General help request',
    })
  }

  function handleBookingLookup(event) {
    event.preventDefault()

    const cleanReference = bookingLookup.reference.trim().toUpperCase()
    const foundRoom = rooms.find((room) => cleanReference.includes(room.id))

    if (!foundRoom) {
      setBookingResult({
        ok: false,
        title: 'No matching booking found',
        text: 'Check the reference ID or send us a message for help.',
      })
      return
    }

    setBookingResult({
      ok: true,
      title: `${foundRoom.name} request found`,
      text: foundRoom.available
        ? 'Your request is ready for host confirmation.'
        : 'This room is currently occupied, so our team will confirm the next available option.',
    })
  }

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#FDFCF8] text-[#2D2D2D] selection:bg-[#8B0000] selection:text-white">
      <Header activePage={page} mobileOpen={mobileOpen} onMenuToggle={() => setMobileOpen((value) => !value)} onNavigate={navigate} />

      <AnimatePresence mode="wait">
        <motion.main
          key={page}
          className="w-full overflow-x-clip"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
        >
          {page === 'home' && (
            <HomeView
              availableCount={availableCount}
              filters={filters}
              setFilters={setFilters}
              onSearch={handleSearch}
              onNavigate={navigate}
            />
          )}

          {page === 'rooms' && (
            <RoomsView
              filters={filters}
              setFilters={setFilters}
              rooms={visibleRooms}
              availableCount={availableCount}
              onSearch={handleSearch}
              onBook={handleBookRoom}
            />
          )}

          {page === 'contact' && (
            <ContactView
              contactForm={contactForm}
              sentMessage={sentMessage}
              selectedRoom={selectedRoom}
              setContactForm={setContactForm}
              onSubmit={handleContactSubmit}
            />
          )}

          {page === 'booking' && (
            <BookingView
              bookingLookup={bookingLookup}
              bookingResult={bookingResult}
              setBookingLookup={setBookingLookup}
              onSubmit={handleBookingLookup}
            />
          )}
        </motion.main>
      </AnimatePresence>

      <Footer />

      <a
        className="fixed bottom-6 right-6 z-50 inline-grid h-16 w-16 place-items-center rounded-full bg-[#25D366] text-white shadow-2xl shadow-[#2D2D2D]/25 transition-transform hover:scale-105 active:scale-95"
        href={whatsAppHref}
        target="_blank"
        rel="noreferrer"
        aria-label="Message Kamalamai Guest House on WhatsApp"
      >
        <MessageCircle size={31} />
      </a>
    </div>
  )
}

function Header({ activePage, mobileOpen, onMenuToggle, onNavigate }) {
  return (
    <header className="sticky top-0 z-40 border-b border-[#D4AF37]/25 bg-[#FDFCF8]/95 backdrop-blur-xl">
      <nav className="mx-auto flex h-16 w-full max-w-[1560px] items-center justify-between gap-4 px-4 sm:h-[76px] sm:px-6 lg:px-8">
        <button className="flex items-center gap-3" type="button" onClick={() => onNavigate('home')} aria-label="Kamalamai Guest House home">
          <img
            src={logo}
            alt="Kamalamai Guest House Pvt Ltd logo"
            className="h-10 w-32 rounded-md bg-white object-cover object-center shadow-sm sm:h-12 sm:w-40"
          />
        </button>

        <div className="hidden items-center gap-2 text-sm font-semibold text-[#2D2D2D]/75 md:flex">
          {pages.map((item) => (
            <button
              key={item.id}
              className={`min-h-10 rounded-lg px-4 transition-colors ${
                activePage === item.id ? 'bg-[#8B0000] text-white' : 'hover:bg-[#8B0000]/10 hover:text-[#8B0000]'
              }`}
              type="button"
              onClick={() => onNavigate(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="hidden items-center gap-3 md:flex">
          <button
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[#8B0000] px-5 text-sm font-bold text-white shadow-sm transition-transform hover:-translate-y-0.5 active:translate-y-0"
            type="button"
            onClick={() => onNavigate('booking')}
          >
            Check Booking
          </button>
        </div>

        <button
          className="inline-grid h-11 w-11 place-items-center rounded-lg border border-[#D4AF37]/40 text-[#8B0000] md:hidden"
          type="button"
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          onClick={onMenuToggle}
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </nav>

      {mobileOpen && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="border-t border-[#D4AF37]/20 bg-[#FDFCF8] px-4 py-4 md:hidden"
        >
          <div className="mx-auto grid w-full max-w-[1560px] gap-2">
            {pages.map((item) => (
              <button
                key={item.id}
                className={`rounded-lg px-3 py-3 text-left font-semibold ${
                  activePage === item.id ? 'bg-[#8B0000] text-white' : 'hover:bg-[#8B0000]/10'
                }`}
                type="button"
                onClick={() => onNavigate(item.id)}
              >
                {item.label}
              </button>
            ))}
            <button
              className="mt-2 rounded-lg bg-[#8B0000] px-3 py-3 text-left font-bold text-white"
              type="button"
              onClick={() => onNavigate('booking')}
            >
              Check Booking
            </button>
          </div>
        </motion.div>
      )}
    </header>
  )
}

function HomeView({ availableCount, filters, setFilters, onSearch, onNavigate }) {
  return (
    <>
      <section className="mx-auto grid w-full max-w-[1560px] items-center gap-8 overflow-x-clip px-4 py-10 sm:px-6 sm:py-12 lg:grid-cols-[minmax(0,1fr)_minmax(360px,0.72fr)] lg:gap-14 lg:px-8 lg:py-20 xl:py-24">
        <motion.div initial="hidden" animate="visible" variants={reveal} transition={{ duration: 0.55, ease: 'easeOut' }}>
          <span className="inline-flex items-center gap-2 rounded-lg border border-[#D4AF37]/40 bg-white px-3 py-2 text-xs font-black uppercase tracking-[0.16em] text-[#8B0000]">
            <MapPin size={15} />
            {siteInfo.location}
          </span>
          <h1 className="mt-6 max-w-3xl font-serif text-4xl leading-[1.02] text-[#8B0000] sm:mt-7 sm:text-5xl lg:text-6xl xl:text-7xl">
            Kamalamai Guest House Pvt Ltd
          </h1>
          <p className="mt-5 max-w-2xl text-xl font-light leading-snug text-[#2D2D2D] sm:mt-6 sm:text-2xl lg:text-3xl">
            Simple rooms, fair prices, warm service.
          </p>
          <p className="mt-5 max-w-xl text-base leading-8 text-[#2D2D2D]/70 sm:text-lg">
            A practical place to stay in Kamalamai with AC and fan rooms, visible prices, and quick help before booking.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button
              className="inline-flex min-h-12 items-center justify-center rounded-lg bg-[#8B0000] px-6 font-bold text-white shadow-lg shadow-[#2D2D2D]/10 transition-transform hover:-translate-y-0.5 active:translate-y-0"
              type="button"
              onClick={() => onNavigate('rooms')}
            >
              View Rooms
            </button>
            <button
              className="inline-flex min-h-12 items-center justify-center rounded-lg border border-[#8B0000] px-6 font-bold text-[#8B0000] transition-colors hover:bg-[#8B0000] hover:text-white"
              type="button"
              onClick={() => onNavigate('contact')}
            >
              Ask Before Booking
            </button>
          </div>

          <div className="mt-8 grid max-w-2xl grid-cols-3 divide-x divide-[#D4AF37]/30 border-y border-[#D4AF37]/30 py-4 sm:mt-10">
            <FactNumber value="13" label="Rooms" />
            <FactNumber value={String(availableCount)} label="Ready" />
            <FactNumber value="AC/Fan" label="Options" />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut', delay: 0.1 }}
          className="w-full justify-self-center lg:justify-self-end"
        >
          <div className="relative mx-auto w-full max-w-[420px] rounded-lg border border-[#D4AF37]/40 bg-white p-2 shadow-2xl shadow-[#2D2D2D]/10 sm:max-w-[500px] lg:mx-0 lg:max-w-[520px]">
            <img
              src={buildingImage}
              alt="Guest house building exterior"
              className="aspect-[16/11] w-full rounded-md object-cover sm:aspect-[4/3] lg:aspect-[4/5]"
            />
            <div className="absolute bottom-3 left-3 right-3 rounded-lg bg-[#FDFCF8]/95 p-3 shadow-lg shadow-[#2D2D2D]/10 sm:bottom-4 sm:left-4 sm:right-4 sm:p-4">
              <p className="text-xs font-black uppercase tracking-[0.16em] text-[#D4AF37]">Kamalamai Stay</p>
              <p className="mt-1 font-bold text-[#8B0000]">Easy check-in, clear room choice, local support.</p>
            </div>
          </div>
        </motion.div>
      </section>

      <section className="border-y border-[#D4AF37]/25 bg-white/70 px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto w-full max-w-[1320px]">
          <AvailabilityForm filters={filters} setFilters={setFilters} onSearch={onSearch} />
        </div>
      </section>

      <section className="mx-auto w-full max-w-[1560px] px-4 py-16 sm:px-6 lg:px-8">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.3 }}
          transition={{ staggerChildren: 0.08 }}
          className="grid gap-5 md:grid-cols-3"
        >
          {serviceNotes.map((item) => {
            const Icon = item.icon
            return (
              <motion.article key={item.title} variants={reveal} className="rounded-lg border border-[#D4AF37]/25 bg-white/70 p-6">
                <Icon className="mb-5 text-[#8B0000]" size={26} />
                <h2 className="text-xl font-bold text-[#8B0000]">{item.title}</h2>
                <p className="mt-2 leading-7 text-[#2D2D2D]/70">{item.text}</p>
              </motion.article>
            )
          })}
        </motion.div>
      </section>
    </>
  )
}

function FactNumber({ value, label }) {
  return (
    <div className="px-2 first:pl-0 last:pr-0 sm:px-4">
      <strong className="block text-xl text-[#8B0000] sm:text-2xl">{value}</strong>
      <span className="mt-1 block text-[0.68rem] font-black uppercase tracking-[0.12em] text-[#2D2D2D]/60 sm:text-xs sm:tracking-[0.16em]">{label}</span>
    </div>
  )
}

function AvailabilityForm({ filters, setFilters, onSearch }) {
  function updateFilter(key, value) {
    setFilters((current) => ({ ...current, [key]: value }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    onSearch(filters)
  }

  return (
    <form className="grid gap-4 rounded-lg border border-[#D4AF37]/40 bg-white p-4 shadow-xl shadow-[#2D2D2D]/10 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_0.8fr_0.9fr_auto]" onSubmit={handleSubmit}>
      <FieldLabel icon={CalendarDays} label="Check In">
        <input
          className="input-surface"
          type="date"
          value={filters.checkIn}
          onChange={(event) => updateFilter('checkIn', event.target.value)}
          aria-label="Check in date"
        />
      </FieldLabel>
      <FieldLabel icon={CalendarDays} label="Check Out">
        <input
          className="input-surface"
          type="date"
          value={filters.checkOut}
          onChange={(event) => updateFilter('checkOut', event.target.value)}
          aria-label="Check out date"
        />
      </FieldLabel>
      <FieldLabel icon={Users} label="Guests">
        <select className="input-surface" value={filters.guests} onChange={(event) => updateFilter('guests', event.target.value)} aria-label="Guests">
          <option value="1">1 Guest</option>
          <option value="2">2 Guests</option>
          <option value="3">3 Guests</option>
          <option value="4">4 Guests</option>
        </select>
      </FieldLabel>
      <FieldLabel icon={Snowflake} label="Comfort">
        <select className="input-surface" value={filters.comfort} onChange={(event) => updateFilter('comfort', event.target.value)} aria-label="Comfort type">
          <option value="all">Any Room</option>
          <option value="ac">AC only</option>
          <option value="fan">Fan rooms</option>
        </select>
      </FieldLabel>
      <div className="grid gap-3 sm:col-span-2 sm:grid-cols-[auto_1fr] sm:items-end lg:col-span-1 lg:grid-cols-1 lg:self-end">
        <label className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#FDFCF8] px-3 text-sm font-bold text-[#2D2D2D]/75 ring-1 ring-[#D4AF37]/20">
          <input
            className="h-4 w-4 accent-[#8B0000]"
            type="checkbox"
            checked={filters.availableOnly}
            onChange={(event) => updateFilter('availableOnly', event.target.checked)}
          />
          Available
        </label>
        <button
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[#8B0000] px-7 font-bold text-white transition-transform hover:-translate-y-0.5 active:translate-y-0"
          type="submit"
        >
          <Search size={19} />
          Search
        </button>
      </div>
    </form>
  )
}

function FieldLabel({ icon: Icon, label, children }) {
  return (
    <label className="grid gap-2">
      <span className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-[0.14em] text-[#D4AF37]">
        <Icon size={15} />
        {label}
      </span>
      {children}
    </label>
  )
}

function RoomsView({ filters, setFilters, rooms: visibleRooms, availableCount, onSearch, onBook }) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <PageHeading
        kicker={`${availableCount} of 13 rooms ready today`}
        title="Choose Your Room"
        text="Filter by guests, AC or fan comfort, then send a booking request for the room you like."
      />

      <div className="mb-10">
        <AvailabilityForm filters={filters} setFilters={setFilters} onSearch={onSearch} />
      </div>

      <div className="mb-5 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center sm:gap-4">
        <p className="font-bold text-[#2D2D2D]/70">
          Showing <span className="text-[#8B0000]">{visibleRooms.length}</span> room{visibleRooms.length === 1 ? '' : 's'}
        </p>
        <button className="text-sm font-black text-[#8B0000] underline decoration-[#D4AF37] underline-offset-4" type="button" onClick={() => setFilters(initialFilters)}>
          Reset filters
        </button>
      </div>

      {visibleRooms.length === 0 ? (
        <div className="rounded-lg border border-[#D4AF37]/30 bg-white p-6 text-center sm:p-8">
          <h2 className="text-2xl font-bold text-[#8B0000]">No rooms match this search</h2>
          <p className="mt-3 text-[#2D2D2D]/70">Try fewer guests, any comfort type, or include occupied rooms.</p>
        </div>
      ) : (
        <motion.div
          initial="hidden"
          animate="visible"
          transition={{ staggerChildren: 0.055 }}
          className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3"
        >
          {visibleRooms.map((room) => (
            <RoomCard key={room.id} room={room} onBook={onBook} />
          ))}
        </motion.div>
      )}
    </section>
  )
}

function RoomCard({ room, onBook }) {
  return (
    <motion.article
      variants={reveal}
      whileHover={{ y: room.available ? -6 : 0 }}
      transition={{ duration: 0.28, ease: 'easeOut' }}
      className={`group overflow-hidden rounded-lg border bg-white shadow-sm transition-shadow ${
        room.available ? 'border-[#D4AF37]/25 hover:shadow-xl hover:shadow-[#2D2D2D]/10' : 'border-[#2D2D2D]/10 opacity-75'
      }`}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-[#2D2D2D]/10">
        <img
          src={room.image}
          alt={`${room.name} at Kamalamai Guest House`}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <span
          className={`absolute left-4 top-4 rounded-lg px-3 py-1 text-xs font-black uppercase tracking-[0.12em] ${
            room.available ? 'bg-white/90 text-[#8B0000]' : 'bg-[#2D2D2D]/80 text-white'
          }`}
        >
          {room.available ? room.id : 'Occupied'}
        </span>
      </div>

      <div className="grid gap-5 p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.14em] text-[#D4AF37]">{room.category}</p>
            <h3 className="mt-1 text-xl font-bold leading-tight">{room.name}</h3>
          </div>
          <strong className="text-lg text-[#8B0000] sm:whitespace-nowrap">{formatNpr(room.price)}</strong>
        </div>

        <p className="leading-7 text-[#2D2D2D]/70 sm:min-h-[56px]">{room.summary}</p>

        <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
          <RoomFact icon={Wifi} label="Free WiFi" tone="green" />
          <RoomFact icon={room.hasAc ? Snowflake : Fan} label={room.hasAc ? 'AC Unit' : 'Fan Room'} tone={room.hasAc ? 'blue' : 'muted'} />
          <RoomFact icon={Users} label={`Up to ${room.guests}`} tone="crimson" />
          <RoomFact icon={Coffee} label={room.breakfast} tone="gold" />
        </div>

        {room.available ? (
          <button
            className="inline-flex min-h-12 items-center justify-center rounded-lg border-2 border-[#8B0000] px-5 font-black text-[#8B0000] transition-colors hover:bg-[#8B0000] hover:text-white"
            type="button"
            onClick={() => onBook(room)}
          >
            Book This Room
          </button>
        ) : (
          <span className="inline-flex min-h-12 items-center justify-center rounded-lg border border-[#2D2D2D]/10 bg-[#FDFCF8] px-5 font-bold text-[#2D2D2D]/60">
            Currently Occupied
          </span>
        )}
      </div>
    </motion.article>
  )
}

function RoomFact({ icon: Icon, label, tone }) {
  const tones = {
    green: 'text-emerald-700',
    blue: 'bg-blue-50 text-blue-700',
    muted: 'text-[#2D2D2D]/60',
    crimson: 'text-[#8B0000]',
    gold: 'text-[#D4AF37]',
  }

  return (
    <span className={`inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#FDFCF8] px-3 py-2 font-semibold ${tones[tone] ?? ''}`}>
      <Icon size={16} />
      {label}
    </span>
  )
}

function ContactView({ contactForm, sentMessage, selectedRoom, setContactForm, onSubmit }) {
  return (
    <section className="bg-[#2D2D2D] px-4 py-12 text-white sm:px-6 sm:py-16 lg:px-8">
      <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-[0.9fr_1.1fr] md:items-start lg:gap-12">
        <motion.div initial="hidden" animate="visible" variants={reveal} transition={{ duration: 0.45, ease: 'easeOut' }}>
          <span className="text-xs font-black uppercase tracking-[0.18em] text-[#D4AF37]">Contact & Help</span>
          <h1 className="mt-4 font-serif text-3xl leading-tight text-[#D4AF37] sm:text-5xl">Need help before booking?</h1>
          <p className="mt-5 max-w-md leading-8 text-white/60">
            Send us a message and we will get back to you by email, phone, or WhatsApp as soon as possible.
          </p>

          {selectedRoom && (
            <div className="mt-8 rounded-lg border border-[#D4AF37]/40 bg-white/[0.04] p-4">
              <p className="text-xs font-black uppercase tracking-[0.16em] text-[#D4AF37]">Selected Room</p>
              <p className="mt-2 break-words text-lg font-bold sm:text-xl">{selectedRoom.id} - {selectedRoom.name}</p>
              <p className="mt-1 text-white/60">{formatNpr(selectedRoom.price)} per night</p>
            </div>
          )}

          <div className="mt-9 grid gap-4 text-white/75">
            <a className="inline-flex items-center gap-4 transition-colors hover:text-white" href={`tel:${siteInfo.phone}`}>
              <Phone className="text-[#D4AF37]" size={22} />
              {siteInfo.phone}
            </a>
            <a className="inline-flex items-center gap-4 transition-colors hover:text-white" href={`mailto:${siteInfo.email}`}>
              <Mail className="text-[#D4AF37]" size={22} />
              {siteInfo.email}
            </a>
            <span className="inline-flex items-center gap-4">
              <MapPin className="text-[#D4AF37]" size={22} />
              {siteInfo.address}
            </span>
          </div>
        </motion.div>

        <motion.form
          initial="hidden"
          animate="visible"
          variants={reveal}
          transition={{ duration: 0.45, ease: 'easeOut', delay: 0.05 }}
          className="grid gap-4 rounded-lg border border-white/10 bg-white/[0.04] p-5 sm:p-6"
          onSubmit={onSubmit}
        >
          <input
            className="dark-input"
            type="text"
            name="name"
            placeholder="Full Name"
            autoComplete="name"
            value={contactForm.name}
            onChange={(event) => setContactForm((current) => ({ ...current, name: event.target.value }))}
            required
          />
          <input
            className="dark-input"
            type="tel"
            name="phone"
            placeholder="Phone Number"
            autoComplete="tel"
            value={contactForm.phone}
            onChange={(event) => setContactForm((current) => ({ ...current, phone: event.target.value }))}
            required
          />
          <textarea
            className="dark-input min-h-36 p-4"
            name="message"
            placeholder="Tell us what you need..."
            value={contactForm.message}
            onChange={(event) => setContactForm((current) => ({ ...current, message: event.target.value }))}
            required
          />
          <button
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-5 font-black text-[#2D2D2D] transition-transform hover:-translate-y-0.5 active:translate-y-0"
            type="submit"
          >
            <Send size={18} />
            Send Message (Free)
          </button>
          {sentMessage && (
            <div className="rounded-lg border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-4 py-3 text-sm font-semibold text-[#D4AF37]">
              <p>Message noted for {sentMessage.room}.</p>
              <p className="mt-1">Reference: {sentMessage.reference}</p>
            </div>
          )}
        </motion.form>
      </div>
    </section>
  )
}

function BookingView({ bookingLookup, bookingResult, setBookingLookup, onSubmit }) {
  return (
    <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <PageHeading
        kicker="Booking Status"
        title="Check Your Request"
        text="Enter the email and reference ID from your message confirmation to see the current request status."
      />

      <div className="mx-auto grid max-w-3xl gap-6">
        <form className="grid gap-4 rounded-lg border border-[#D4AF37]/30 bg-white p-4 shadow-xl shadow-[#2D2D2D]/10 sm:p-6" onSubmit={onSubmit}>
          <label className="grid gap-2">
            <span className="text-xs font-black uppercase tracking-[0.14em] text-[#D4AF37]">Email Address</span>
            <input
              className="input-surface"
              type="email"
              placeholder="you@example.com"
              value={bookingLookup.email}
              onChange={(event) => setBookingLookup((current) => ({ ...current, email: event.target.value }))}
              required
            />
          </label>
          <label className="grid gap-2">
            <span className="text-xs font-black uppercase tracking-[0.14em] text-[#D4AF37]">Reference ID</span>
            <input
              className="input-surface"
              placeholder="Example: KGH-101-123"
              value={bookingLookup.reference}
              onChange={(event) => setBookingLookup((current) => ({ ...current, reference: event.target.value }))}
              required
            />
          </label>
          <button
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[#8B0000] px-7 font-bold text-white transition-transform hover:-translate-y-0.5 active:translate-y-0"
            type="submit"
          >
            <Search size={18} />
            Check Status
          </button>
        </form>

        {bookingResult && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className={`rounded-lg border p-5 ${
              bookingResult.ok ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-[#D4AF37]/40 bg-white text-[#2D2D2D]'
            }`}
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
              <CheckCircle2 className={bookingResult.ok ? 'text-emerald-700' : 'text-[#D4AF37]'} size={24} />
              <div>
                <h2 className="text-xl font-bold">{bookingResult.title}</h2>
                <p className="mt-2 leading-7">{bookingResult.text}</p>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </section>
  )
}

function PageHeading({ kicker, title, text }) {
  return (
    <motion.div initial="hidden" animate="visible" variants={reveal} transition={{ duration: 0.45, ease: 'easeOut' }} className="mx-auto mb-10 max-w-3xl text-center">
      <span className="text-xs font-black uppercase tracking-[0.18em] text-[#D4AF37]">{kicker}</span>
      <h1 className="mt-3 font-serif text-3xl text-[#8B0000] sm:text-5xl">{title}</h1>
      <p className="mt-4 text-base leading-7 text-[#2D2D2D]/70 sm:text-lg sm:leading-8">{text}</p>
    </motion.div>
  )
}

export default HomePage
