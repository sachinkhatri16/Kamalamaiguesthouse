import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  adminCancelBooking,
  adminCreateBlock,
  adminGetAnalytics,
  adminGetBlocks,
  adminGetBookings,
  adminGetInquiries,
  adminGetRooms,
  adminLogin,
  adminUpdateBlock,
  adminUpdateBooking,
  adminUpdateInquiry,
  clearAdminToken,
  getAdminToken,
  setAdminToken,
} from '../../shared/utils/api'
import { roomTypes } from '../../shared/data/rooms'
import { formatNpr } from '../../shared/utils/pricing'
import './admin.css'

const inquiryStatuses = ['OPEN', 'REPLIED', 'CLOSED']
const blockStatuses = ['ACTIVE', 'RELEASED']
const emptyBlock = {
  roomTypeId: 'budget-single',
  checkIn: dateInput(new Date()),
  checkOut: dateInput(addDays(new Date(), 730)),
  quantity: 1,
  reason: 'Maintenance',
  adminNote: '',
}

function AdminPage() {
  const [token, setToken] = useState(getAdminToken())
  const [loginForm, setLoginForm] = useState({ email: '', password: '' })
  const [tab, setTab] = useState('overview')
  const [analytics, setAnalytics] = useState(null)
  const [bookings, setBookings] = useState([])
  const [blocks, setBlocks] = useState([])
  const [inquiries, setInquiries] = useState([])
  const [inventory, setInventory] = useState(null)
  const [blockForm, setBlockForm] = useState(emptyBlock)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [now, setNow] = useState(() => Date.now())
  const inventoryStay = useMemo(() => ({
    checkIn: dateInput(new Date()),
    checkOut: dateInput(addDays(new Date(), 1)),
  }), [])

  const roomOptions = useMemo(() => {
    const liveRooms = inventory?.rooms || analytics?.rooms || []
    return roomTypes.map((room) => ({
      ...room,
      live: liveRooms.find((item) => item.id === room.id),
    }))
  }, [analytics, inventory])

  const blockRoom = roomOptions.find((room) => room.id === blockForm.roomTypeId) || roomOptions[0] || roomTypes[0]
  const onlineBookings = useMemo(() => bookings.filter((booking) => isOnlineBooking(booking)), [bookings])
  const activeInventoryStay = inventoryStay

  const loadAdminData = useCallback(async (activeToken = token) => {
    setLoading(true)
    setError('')
    try {
      const [analyticsData, bookingsData, inquiriesData] = await Promise.all([
        adminGetAnalytics(activeToken),
        adminGetBookings(activeToken),
        adminGetInquiries(activeToken),
      ])
      let blocksData = { blocks: [] }
      try {
        blocksData = await adminGetBlocks(activeToken)
      } catch (blockError) {
        setError(`${blockError.message}. Run migration and restart backend to enable room holds.`)
      }
      setAnalytics(analyticsData)
      setBookings(bookingsData.bookings || [])
      setInquiries(inquiriesData.inquiries || [])
      setBlocks(blocksData.blocks || [])
    } catch (adminError) {
      setError(adminError.message)
      if (adminError.message.toLowerCase().includes('login')) {
        clearAdminToken()
        setToken(null)
      }
    } finally {
      setLoading(false)
    }
  }, [token])

  const loadInventory = useCallback(async (activeToken = token, form = inventoryStay) => {
    if (!activeToken) return
    try {
      const data = await adminGetRooms(activeToken, { checkIn: form.checkIn, checkOut: form.checkOut })
      setInventory(data)
    } catch (adminError) {
      setError(adminError.message)
    }
  }, [inventoryStay, token])

  useEffect(() => {
    if (!token) return
    const timer = window.setTimeout(() => {
      loadAdminData(token)
      loadInventory(token, activeInventoryStay)
    }, 0)
    return () => window.clearTimeout(timer)
  }, [activeInventoryStay, loadAdminData, loadInventory, token])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60 * 1000)
    return () => window.clearInterval(timer)
  }, [])

  async function handleLogin(event) {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      const data = await adminLogin(loginForm)
      setAdminToken(data.token)
      setToken(data.token)
      setMessage(`Logged in as ${data.admin.email}`)
    } catch (loginError) {
      setError(loginError.message)
    } finally {
      setLoading(false)
    }
  }

  function logout() {
    clearAdminToken()
    setToken(null)
    setAnalytics(null)
    setBookings([])
    setBlocks([])
    setInquiries([])
    setInventory(null)
  }

  async function handleBlockCreate(event) {
    event.preventDefault()
    await mutateAdmin(async () => {
      await adminCreateBlock(token, {
        ...blockForm,
        quantity: Number(blockForm.quantity),
      })
      setBlockForm(emptyBlock)
      setMessage('Room hold added.')
    })
  }

  async function updateBookingStatus(booking, status) {
    await mutateAdmin(async () => {
      if (status === 'CANCELLED') {
        await adminCancelBooking(token, booking.id, { cancelReason: 'Cancelled from admin' })
      } else {
        await adminUpdateBooking(token, booking.id, { status })
      }
      setMessage(`Booking ${booking.reference} updated.`)
    })
  }

  async function updateInquiryStatus(inquiry, status) {
    await mutateAdmin(async () => {
      await adminUpdateInquiry(token, inquiry.id, { status })
      setMessage(`Inquiry #${inquiry.id} updated.`)
    })
  }

  async function updateBlockStatus(block, status) {
    await mutateAdmin(async () => {
      await adminUpdateBlock(token, block.id, { status })
      setMessage(`Room hold #${block.id} updated.`)
    })
  }

  async function mutateAdmin(action) {
    setError('')
    setMessage('')
    setLoading(true)
    try {
      await action()
      await Promise.all([loadAdminData(), loadInventory(token, activeInventoryStay)])
    } catch (adminError) {
      setError(adminError.message)
    } finally {
      setLoading(false)
    }
  }

  if (!token) {
    return (
      <main className="admin-shell admin-shell-login">
        <section className="admin-login">
          <div className="admin-login-copy">
            <p className="admin-eyebrow">Hotel operations</p>
            <h1>Kamalamai control room</h1>
            <p>Manage online bookings, offline bookings, room holds, inquiries and daily growth numbers from one place.</p>
          </div>
          <form className="admin-panel admin-form-panel admin-login-panel" onSubmit={handleLogin} autoComplete="off">
            <AdminInput
              autoComplete="off"
              inputMode="email"
              label="Email"
              name="kamalamai-admin-email-entry"
              spellCheck="false"
              type="text"
              value={loginForm.email}
              onChange={(value) => setLoginForm((current) => ({ ...current, email: value }))}
            />
            <AdminInput
              autoComplete="new-password"
              label="Password"
              name="kamalamai-admin-passcode-entry"
              type="password"
              value={loginForm.password}
              onChange={(value) => setLoginForm((current) => ({ ...current, password: value }))}
            />
            {error && <p className="admin-error">{error}</p>}
            <button className="primary-action" type="submit" disabled={loading}>
              {loading ? 'Checking...' : 'Login'}
            </button>
          </form>
        </section>
      </main>
    )
  }

  return (
    <main className="admin-shell">
      <header className="admin-topbar">
        <div>
          <p className="admin-eyebrow">/adminlol</p>
          <h1>Admin dashboard</h1>
          <p>Online bookings, customer cancellations and room holds update availability automatically.</p>
        </div>
        <div className="admin-actions">
          <button className="secondary-action" type="button" onClick={() => loadAdminData()} disabled={loading}>
            Refresh
          </button>
          <button className="reset-action" type="button" onClick={logout}>
            Logout
          </button>
        </div>
      </header>

      <nav className="admin-tabs" aria-label="Admin sections">
        {['overview', 'bookings', 'stock', 'inquiries'].map((item) => (
          <button key={item} className={tab === item ? 'admin-tab-active' : ''} type="button" onClick={() => setTab(item)}>
            {item}
          </button>
        ))}
      </nav>

      {message && <p className="admin-success">{message}</p>}
      {error && <p className="admin-error">{error}</p>}

      {tab === 'overview' && <Overview analytics={analytics} bookings={onlineBookings} blocks={blocks} loading={loading} now={now} />}
      {tab === 'bookings' && (
        <section className="admin-wide">
          <BookingsTable bookings={onlineBookings} now={now} onStatusChange={updateBookingStatus} />
        </section>
      )}

      {tab === 'stock' && (
        <section className="admin-grid">
          <form className="admin-panel admin-form-panel" onSubmit={handleBlockCreate}>
            <PanelTitle title="Hold rooms unavailable" text="Mark rooms as unavailable for maintenance, owner hold, cleaning or repair. Release the hold when ready to sell again." />
            <AdminSelect label="Room" value={blockForm.roomTypeId} onChange={(value) => setBlockForm((current) => ({ ...current, roomTypeId: value }))}>
              {roomOptions.map((room) => (
                <option key={room.id} value={room.id} disabled={(room.live?.availableRooms ?? room.count) < 1}>
                  {room.name} - {stockLabel(room.live, room.count)}
                </option>
              ))}
            </AdminSelect>
            <div className="admin-form-row">
              <AdminSelect label="Rooms to hold" value={blockForm.quantity} onChange={(value) => setBlockForm((current) => ({ ...current, quantity: Number(value) }))}>
                {Array.from({ length: Math.max(blockRoom.live?.availableRooms ?? blockRoom.count, 1) }, (_, index) => index + 1).map((count) => (
                  <option key={count} value={count}>{count} room{count === 1 ? '' : 's'}</option>
                ))}
              </AdminSelect>
              <AdminSelect label="Reason" value={blockForm.reason} onChange={(value) => setBlockForm((current) => ({ ...current, reason: value }))}>
                <option>Maintenance</option>
                <option>Repair</option>
                <option>Cleaning hold</option>
                <option>Owner hold</option>
                <option>Offline hold</option>
              </AdminSelect>
            </div>
            <button className="primary-action" type="submit" disabled={loading || (blockRoom.live?.availableRooms ?? blockRoom.count) < 1}>Hold rooms</button>
          </form>
          <div className="grid gap-5">
            <RoomStockPanel rooms={roomOptions} />
            <BlocksTable blocks={blocks} onStatusChange={updateBlockStatus} />
          </div>
        </section>
      )}

      {tab === 'inquiries' && (
        <section className="admin-wide">
          <InquiriesTable inquiries={inquiries} onStatusChange={updateInquiryStatus} />
        </section>
      )}
    </main>
  )
}

function Overview({ analytics, bookings, blocks, loading, now }) {
  if (!analytics) {
    return <section className="admin-panel">{loading ? 'Loading analytics...' : 'No analytics yet.'}</section>
  }

  const summary = analytics.summary
  const availableTonight = summary.availableTonight ?? analytics.rooms.reduce((total, room) => total + (room.availableRooms || 0), 0)
  const allBookedRoomTypes = summary.allBookedRoomTypes ?? analytics.rooms.filter((room) => room.availableRooms === 0).length

  return (
    <section className="grid gap-5">
      <div className="admin-metrics">
        <Metric label="Available tonight" value={availableTonight} tone={availableTonight > 0 ? 'good' : 'bad'} />
        <Metric label="Occupied or held" value={`${summary.occupancyTonight}%`} />
        <Metric label="All-booked types" value={allBookedRoomTypes} tone={allBookedRoomTypes ? 'warn' : 'good'} />
        <Metric label="Active bookings" value={summary.activeBookings} />
        <Metric label="Room holds" value={summary.activeBlocks ?? 0} />
        <Metric label="Open inquiries" value={summary.openInquiries} />
        <Metric label="Revenue booked" value={formatNpr(summary.activeRevenue)} />
        <Metric label="Views 30 days" value={summary.last30Views} />
        <Metric label="Booking conversion" value={`${summary.bookingConversionRate}%`} />
        <Metric label="Cancellation rate" value={`${summary.cancellationRate}%`} tone={summary.cancellationRate > 20 ? 'warn' : undefined} />
      </div>

      <div className="admin-grid">
        <RoomStockPanel rooms={analytics.rooms} />

        <div className="admin-panel">
          <PanelTitle title="Views and sources" text="Views come from page visits. Source split shows website versus offline bookings." />
          <div className="admin-list">
            {analytics.viewsByPage.length ? analytics.viewsByPage.map((page) => (
              <div key={page.page} className="admin-list-row">
                <span>{page.page}</span>
                <strong>{page.views}</strong>
              </div>
            )) : <p className="admin-muted">No view data yet.</p>}
          </div>
          <div className="admin-list mt-4">
            {(analytics.bookingsBySource || []).map((source) => (
              <div key={source.source} className="admin-list-row">
                <span>{source.source}</span>
                <strong>{source.bookings}</strong>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="admin-grid">
        <BookingsTable bookings={bookings.slice(0, 8)} compact now={now} />
        <BlocksTable blocks={blocks.slice(0, 8)} compact />
      </div>
    </section>
  )
}

function RoomStockPanel({ rooms }) {
  return (
    <div className="admin-panel">
      <PanelTitle title="Room stock" text="Only confirmed bookings and active holds reduce this count. Pending requests wait for admin confirmation." />
      <div className="admin-room-stock">
        {rooms.map((room) => {
          const available = room.live?.availableRooms ?? room.availableRooms ?? room.count
          const total = room.live?.totalRooms ?? room.totalRooms ?? room.count
          const percent = total ? Math.round(((total - available) / total) * 100) : 0
          return (
            <div key={room.id} className={`admin-stock-row ${available === 0 ? 'admin-stock-row-full' : ''}`}>
              <div>
                <strong>{room.name}</strong>
                <span>{available > 0 ? `${available} out of ${total} available` : `All booked / ${total} total`}</span>
              </div>
              <div className="admin-stock-meter" aria-hidden="true">
                <span style={{ width: `${percent}%` }} />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function BookingsTable({ bookings, compact = false, now, onStatusChange }) {
  return (
    <div className="admin-panel admin-table-panel">
      <PanelTitle
        title={compact ? 'Recent online bookings' : 'Online bookings'}
        text={compact ? 'Latest website booking requests and customer cancellations.' : 'Website bookings wait for admin confirmation. Unconfirmed requests auto-cancel after 4 hours.'}
      />
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Reference</th>
              <th>Guest</th>
              <th>Stay</th>
              <th>Total</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((booking) => (
              <BookingRow key={booking.id} booking={booking} now={now} onStatusChange={onStatusChange} />
            ))}
            {!bookings.length && (
              <tr>
                <td data-label="Bookings" colSpan="6">No online bookings yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function BookingRow({ booking, now, onStatusChange }) {
  const specialRequests = booking.specialRequests || booking.message
  const expiryText = pendingExpiryText(booking, now)
  const expirySoon = isPendingExpirySoon(booking, now)

  return (
    <tr>
      <td data-label="Reference">{booking.reference}</td>
      <td data-label="Guest">
        <strong>{booking.fullName}</strong>
        <span>{booking.email}</span>
        <span>{booking.phone}</span>
        {specialRequests && <span className="admin-note-line">Special requests: {specialRequests}</span>}
      </td>
      <td data-label="Stay">
        <strong>{booking.roomType?.name || booking.roomTypeId}</strong>
        <span>{booking.checkIn} to {booking.checkOut}</span>
        <span>{booking.guests} guest{booking.guests === 1 ? '' : 's'} / {booking.nights} night{booking.nights === 1 ? '' : 's'}</span>
      </td>
      <td data-label="Total">{formatNpr(booking.grandTotal)}</td>
      <td data-label="Status">
        <StatusBadge status={booking.status} />
        {expiryText && <span className={`admin-note-line admin-expiry-line ${expirySoon ? 'admin-expiry-warning' : ''}`}>{expiryText}</span>}
        {booking.cancelReason && <span className="admin-note-line">{booking.cancelReason}</span>}
        {booking.refundDetails && (
          <span className="admin-note-line">
            Refund: {booking.refundDetails.refundPercent}% ({formatNpr(booking.refundDetails.refundAmount)})
          </span>
        )}
      </td>
      <td data-label="Action">
        {onStatusChange ? (
          <div className="admin-booking-actions">
            {booking.status === 'PENDING' && (
              <button className="admin-small-action" type="button" onClick={() => onStatusChange(booking, 'CONFIRMED')}>
                Confirm booking
              </button>
            )}
            {booking.status !== 'CANCELLED' && (
              <button className="admin-small-action admin-danger-action" type="button" onClick={() => onStatusChange(booking, 'CANCELLED')}>
                Cancel booking
              </button>
            )}
            {booking.status === 'CANCELLED' && <span className="admin-muted">Cancelled</span>}
          </div>
        ) : (
          <span className="admin-muted">View only</span>
        )}
      </td>
    </tr>
  )
}

function BlocksTable({ blocks, compact = false, onStatusChange }) {
  return (
    <div className="admin-panel admin-table-panel">
      <PanelTitle title={compact ? 'Recent room holds' : 'Room holds'} text="Release a hold when a room is ready to sell again." />
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Room</th>
              <th>Dates</th>
              <th>Qty</th>
              <th>Reason</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {blocks.map((block) => (
              <tr key={block.id}>
                <td data-label="Room">{block.roomType?.name || block.roomTypeId}</td>
                <td data-label="Dates">{block.checkIn} to {block.checkOut}</td>
                <td data-label="Qty">{block.quantity}</td>
                <td data-label="Reason">
                  <strong>{block.reason}</strong>
                  {block.adminNote && <span>{block.adminNote}</span>}
                </td>
                <td data-label="Status">
                  {onStatusChange ? (
                    <select value={block.status} onChange={(event) => onStatusChange(block, event.target.value)}>
                      {blockStatuses.map((status) => <option key={status}>{status}</option>)}
                    </select>
                  ) : block.status}
                </td>
              </tr>
            ))}
            {!blocks.length && (
              <tr>
                <td data-label="Room holds" colSpan="5">No room holds yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function InquiriesTable({ inquiries, onStatusChange }) {
  return (
    <div className="admin-panel admin-table-panel">
      <PanelTitle title="Inquiries" text="Website inquiries only. Offline questions do not need to be added here." />
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Guest</th>
              <th>Message</th>
              <th>Source</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {inquiries.map((inquiry) => (
              <tr key={inquiry.id}>
                <td data-label="Guest">
                  <strong>{inquiry.fullName}</strong>
                  <span>{inquiry.phone}</span>
                  <span>{inquiry.email}</span>
                </td>
                <td data-label="Message">{inquiry.message}</td>
                <td data-label="Source">{inquiry.source}</td>
                <td data-label="Status">
                  <select value={inquiry.status} onChange={(event) => onStatusChange(inquiry, event.target.value)}>
                    {inquiryStatuses.map((status) => <option key={status}>{status}</option>)}
                  </select>
                </td>
              </tr>
            ))}
            {!inquiries.length && (
              <tr>
                <td data-label="Inquiries" colSpan="4">No inquiries yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function Metric({ label, value, tone }) {
  return (
    <div className={`admin-metric ${tone ? `admin-metric-${tone}` : ''}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}

function StatusBadge({ status }) {
  return (
    <span className={`admin-status-badge admin-status-${String(status).toLowerCase()}`}>
      {statusText(status)}
    </span>
  )
}

function PanelTitle({ title, text }) {
  return (
    <div className="admin-panel-title">
      <h2>{title}</h2>
      <p>{text}</p>
    </div>
  )
}

function AdminInput({ label, onChange, value, ...props }) {
  return (
    <label className="admin-field">
      <span>{label}</span>
      <input value={value} onChange={(event) => onChange(event.target.value)} {...props} />
    </label>
  )
}

function AdminSelect({ children, label, onChange, value }) {
  return (
    <label className="admin-field">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {children}
      </select>
    </label>
  )
}

function isOnlineBooking(booking) {
  return !booking.source || booking.source === 'website'
}

function statusText(status) {
  const labels = {
    PENDING: 'Needs confirmation',
    CONFIRMED: 'Hotel confirmed',
    CANCELLED: 'Cancelled',
    COMPLETED: 'Completed',
    NO_SHOW: 'No show',
  }
  return labels[status] || status
}

function stockLabel(liveRoom, fallbackTotal) {
  if (!liveRoom) return `${fallbackTotal} total`
  if (liveRoom.availableRooms < 1) return `all booked (${liveRoom.totalRooms} total)`
  const unavailable = liveRoom.blockedRooms ? `, ${liveRoom.blockedRooms} unavailable` : ''
  return `${liveRoom.availableRooms}/${liveRoom.totalRooms} left${unavailable}`
}

function pendingExpiryText(booking, now) {
  if (booking.status !== 'PENDING' || !booking.pendingExpiresAt) return ''
  if (!Number.isFinite(now)) return ''

  const expiresAt = new Date(booking.pendingExpiresAt)
  const remainingMs = expiresAt.getTime() - now
  if (!Number.isFinite(remainingMs)) return ''
  if (remainingMs <= 0) return 'Auto-cancel due now'

  const hours = Math.floor(remainingMs / 3600000)
  const minutes = Math.ceil((remainingMs % 3600000) / 60000)
  if (hours > 0) return `Auto-cancels in ${hours}h ${minutes}m`
  return `Auto-cancels in ${minutes}m`
}

function isPendingExpirySoon(booking, now) {
  if (booking.status !== 'PENDING' || !booking.pendingExpiresAt) return false
  if (!Number.isFinite(now)) return false

  const remainingMs = new Date(booking.pendingExpiresAt).getTime() - now
  return Number.isFinite(remainingMs) && remainingMs <= 60 * 60 * 1000
}

function addDays(date, days) {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

function dateInput(date) {
  return date.toISOString().slice(0, 10)
}

export default AdminPage
