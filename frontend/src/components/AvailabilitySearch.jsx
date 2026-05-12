import { CalendarDays, Search, Users } from 'lucide-react'

function AvailabilitySearch() {
  return (
    <form className="availability-panel" id="availability">
      <label>
        Check-in
        <span>
          <CalendarDays size={16} />
          <input type="date" aria-label="Check-in date" />
        </span>
      </label>

      <label>
        Check-out
        <span>
          <CalendarDays size={16} />
          <input type="date" aria-label="Check-out date" />
        </span>
      </label>

      <label>
        Guests
        <span>
          <Users size={16} />
          <select aria-label="Number of guests" defaultValue="2">
            <option value="1">1 Guest</option>
            <option value="2">2 Guests</option>
            <option value="3">3 Guests</option>
            <option value="4">4 Guests</option>
          </select>
        </span>
      </label>

      <button className="button" type="button">
        <Search size={16} />
        Search Rooms
      </button>
    </form>
  )
}

export default AvailabilitySearch
