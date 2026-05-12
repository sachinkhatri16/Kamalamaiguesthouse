import { useState } from 'react'
import { Check, Download, Mail, Phone, User, X } from 'lucide-react'
import { DayPicker } from 'react-day-picker'
import 'react-day-picker/style.css'
import { rooms } from '../data/rooms'
import { formatNpr, nightsBetween, roomTotal } from '../utils/pricing'

function BookingDrawer({ room, onClose }) {
  const [step, setStep] = useState(1)
  const [selectedRoomId, setSelectedRoomId] = useState(room?.id ?? rooms[0].id)
  const [range, setRange] = useState()
  const [details, setDetails] = useState({ name: '', phone: '', email: '' })
  const [otp, setOtp] = useState('')

  if (!room) return null

  const selectedRoom = rooms.find((item) => item.id === selectedRoomId) ?? room
  const nights = nightsBetween(range)
  const total = roomTotal(selectedRoom, nights)
  const referenceId = `KGH-${selectedRoom.id.split('-')[1]}-${details.phone.slice(-3) || '000'}`

  return (
    <div className="drawer-layer" role="dialog" aria-modal="true" aria-label="Booking form">
      <button className="drawer-backdrop" type="button" aria-label="Close booking form" onClick={onClose} />
      <aside className="booking-drawer">
        <div className="drawer-head">
          <div>
            <span className="section-label">Booking Request</span>
            <h2>{selectedRoom.name}</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        <div className="step-line" aria-label="Booking progress">
          {[1, 2, 3, 4].map((item) => (
            <span key={item} className={step >= item ? 'active' : ''} />
          ))}
        </div>

        {step === 1 && (
          <div className="drawer-step">
            <label>
              Select room
              <select value={selectedRoomId} onChange={(event) => setSelectedRoomId(event.target.value)}>
                {rooms.map((item) => (
                  <option key={item.id} value={item.id} disabled={!item.available}>
                    {item.name} ({item.category}) - {formatNpr(item.price)}
                  </option>
                ))}
              </select>
            </label>

            <div className="calendar-box">
              <DayPicker mode="range" selected={range} onSelect={setRange} />
            </div>

            <div className="drawer-total">
              <span>{nights} night estimate</span>
              <strong>{formatNpr(total)}</strong>
            </div>

            <button className="button" type="button" onClick={() => setStep(2)}>
              Continue
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="drawer-step">
            <label>
              <User size={16} />
              Full name
              <input value={details.name} onChange={(event) => setDetails({ ...details, name: event.target.value })} />
            </label>
            <label>
              <Phone size={16} />
              Phone number
              <input value={details.phone} onChange={(event) => setDetails({ ...details, phone: event.target.value })} />
            </label>
            <label>
              <Mail size={16} />
              Email
              <input type="email" value={details.email} onChange={(event) => setDetails({ ...details, email: event.target.value })} />
            </label>
            <button className="button" type="button" onClick={() => setStep(3)}>
              Send Code
            </button>
          </div>
        )}

        {step === 3 && (
          <div className="drawer-step">
            <p className="drawer-note">We have sent a code to your email to verify your booking.</p>
            <label>
              6-digit code
              <input className="otp-input" inputMode="numeric" maxLength="6" value={otp} onChange={(event) => setOtp(event.target.value)} />
            </label>
            <button className="button" type="button" onClick={() => setStep(4)}>
              Verify Booking
            </button>
          </div>
        )}

        {step === 4 && (
          <div className="receipt">
            <div className="receipt-icon">
              <Check size={28} />
            </div>
            <span className="section-label">Request Received</span>
            <h3>{referenceId}</h3>
            <p>{selectedRoom.name} for {nights} night</p>
            <div className="drawer-total">
              <span>Total estimate</span>
              <strong>{formatNpr(total)}</strong>
            </div>
            <button className="button button-outline" type="button">
              <Download size={16} />
              Download Receipt
            </button>
          </div>
        )}
      </aside>
    </div>
  )
}

export default BookingDrawer
