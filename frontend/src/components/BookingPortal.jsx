import { MessageCircle, Search } from 'lucide-react'

function BookingPortal() {
  return (
    <section className="section booking-portal" id="my-booking">
      <div className="container portal-box">
        <div>
          <span className="section-label">My Booking</span>
          <h2>Check your booking without login.</h2>
          <p>Enter your email and reference ID to see status or send a message to the host.</p>
        </div>
        <form>
          <input type="email" placeholder="Email address" aria-label="Email address" />
          <input placeholder="Reference ID" aria-label="Reference ID" />
          <button className="button" type="button">
            <Search size={16} />
            Check Status
          </button>
          <button className="button button-outline" type="button">
            <MessageCircle size={16} />
            Message Host
          </button>
        </form>
      </div>
    </section>
  )
}

export default BookingPortal
