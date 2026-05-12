import RoomCard from './RoomCard'
import { rooms } from '../data/rooms'

function RoomsSection({ onBook }) {
  const availableCount = rooms.filter((room) => room.available).length

  return (
    <section className="section" id="rooms">
      <div className="container">
        <div className="section-heading center">
          <span className="section-label">Available Rooms</span>
          <h2>{availableCount} of 13 rooms are ready to book</h2>
          <p>Choose from simple Non-AC rooms, AC rooms, twin rooms, and family rooms.</p>
        </div>

        <div className="room-list">
          {rooms.map((room) => (
            <RoomCard key={room.id} room={room} onBook={onBook} />
          ))}
        </div>
      </div>
    </section>
  )
}

export default RoomsSection
