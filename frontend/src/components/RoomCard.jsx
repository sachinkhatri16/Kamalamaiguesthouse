import { Coffee, Fan, Snowflake, Users, Wifi } from 'lucide-react'
import { formatNpr } from '../utils/pricing'

function RoomCard({ room, onBook }) {
  return (
    <article className="room-card">
      <div className="room-image">
        <img src={room.image} alt={`${room.name} at Kamalamai Guest House`} />
        <span className={room.available ? 'status-badge available' : 'status-badge unavailable'}>
          {room.available ? 'Available' : 'Occupied'}
        </span>
      </div>

      <div className="room-details">
        <div className="room-title-row">
          <div>
            <p className="room-code">{room.id}</p>
            <h3>{room.name} ({room.category})</h3>
          </div>
          <strong className="room-price">{formatNpr(room.price)}</strong>
        </div>

        <p className="room-summary">{room.summary}</p>

        <div className="room-facts" aria-label="Room facts">
          <span>
            <Users size={15} />
            Up to {room.guests}
          </span>
          <span>
            <Wifi size={15} />
            Free WiFi
          </span>
          <span>
            {room.hasAc ? <Snowflake size={15} /> : <Fan size={15} />}
            {room.hasAc ? 'AC Included' : 'Fan Provided'}
          </span>
          <span>
            <Coffee size={15} />
            {room.breakfast}
          </span>
        </div>

        <div className="room-footer">
          <p>
            <span>{room.beds}</span>
            <small>Price is per night. Taxes and extra services can be confirmed at booking.</small>
          </p>
          <button className="button button-small" type="button" onClick={() => onBook(room)} disabled={!room.available}>
            Book Now
          </button>
        </div>
      </div>
    </article>
  )
}

export default RoomCard
