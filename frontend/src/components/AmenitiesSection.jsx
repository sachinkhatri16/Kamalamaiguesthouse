import { Car, Coffee, HandPlatter, Shirt, ShieldCheck, Users, Wifi, Map } from 'lucide-react'
import { amenities } from '../data/site'

const icons = [HandPlatter, Users, Wifi, Car, Coffee, Shirt, Map, ShieldCheck]

function AmenitiesSection() {
  return (
    <section className="section compact" id="amenities">
      <div className="container">
        <div className="feature-strip">
          {amenities.slice(0, 3).map((item, index) => {
            const Icon = icons[index]
            return (
              <div className="top-feature" key={item}>
                <Icon size={24} />
                <h3>{item}</h3>
                <p>Useful service for a comfortable and easy stay.</p>
              </div>
            )
          })}
        </div>

        <div className="section-heading">
          <span className="section-label">Why Book Our Hotel?</span>
          <h2>Helpful facilities without unnecessary show.</h2>
          <p>Everything is kept clear, simple, and useful for guests visiting Kamalamai.</p>
        </div>

        <div className="amenity-grid">
          {amenities.map((item, index) => {
            const Icon = icons[index]
            return (
              <div className="amenity-item" key={item}>
                <Icon size={18} />
                <span>{item}</span>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export default AmenitiesSection
