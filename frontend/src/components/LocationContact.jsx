import L from 'leaflet'
import { Mail, MapPin, Phone, Send } from 'lucide-react'
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { siteInfo } from '../data/site'

const pinIcon = L.divIcon({
  className: 'map-pin',
  html: '<span></span>',
  iconSize: [28, 28],
  iconAnchor: [14, 28],
})

function LocationContact() {
  const [lat, lng] = siteInfo.coordinates
  const mapUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`

  return (
    <section className="section contact" id="contact">
      <div className="container">
        <div className="section-heading center">
          <span className="section-label">Get In Touch</span>
          <h2>Need help before booking?</h2>
          <p>Send a message, call us, or open directions to reach the guest house.</p>
        </div>

        <div className="contact-grid">
          <form className="contact-form">
            <h3>Send us a message</h3>
            <label>
              Full name
              <input placeholder="Your name" />
            </label>
            <label>
              Phone number
              <input placeholder="Your phone number" />
            </label>
            <label>
              Message
              <textarea placeholder="Tell us what you need" />
            </label>
            <button className="button" type="button">
              <Send size={16} />
              Send Message
            </button>

            <div className="contact-lines">
              {(siteInfo.phoneNumbers || [siteInfo.phone]).map((phone) => (
                <a key={phone} href={`tel:${phone.replace(/\s/g, '')}`}>
                  <Phone size={16} />
                  {phone}
                </a>
              ))}
              <a href={`mailto:${siteInfo.email}`}>
                <Mail size={16} />
                {siteInfo.email}
              </a>
              <span>
                <MapPin size={16} />
                {siteInfo.address}
              </span>
            </div>
          </form>

          <div className="map-card">
            <MapContainer center={siteInfo.coordinates} zoom={15} scrollWheelZoom={false}>
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <Marker position={siteInfo.coordinates} icon={pinIcon}>
                <Popup>{siteInfo.name}</Popup>
              </Marker>
            </MapContainer>
            <a className="button map-button" href={mapUrl} target="_blank" rel="noreferrer">
              Open Directions
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}

export default LocationContact
