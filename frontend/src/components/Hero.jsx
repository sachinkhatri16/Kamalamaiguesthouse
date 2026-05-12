import { MapPin } from 'lucide-react'
import AvailabilitySearch from './AvailabilitySearch'
import logo from '../assets/kamalamai-logo.png'
import { siteInfo } from '../data/site'

function Hero() {
  return (
    <section className="hero" id="home">
      <div className="container hero-grid">
        <div className="hero-copy">
          <div className="hero-logo-box">
            <img src={logo} alt="Kamalamai Guest House Pvt Ltd logo" />
          </div>
          <p className="label">
            <MapPin size={16} />
            {siteInfo.location}
          </p>
          <h1>Simple rooms, fair prices, warm service.</h1>
          <p className="hero-text">
            A clean and friendly guest house in Kamalamai with 13 rooms, restaurant service, WiFi, and easy access for travelers.
          </p>
          <div className="hero-buttons">
            <a className="button" href="#rooms">
              View Rooms
            </a>
            <a className="button button-outline" href="#contact">
              Contact Us
            </a>
          </div>
        </div>

        <div className="hero-photo" aria-label="Guest house room preview">
          <img
            src="https://images.unsplash.com/photo-1560448075-bb485b067938?auto=format&fit=crop&w=1100&q=80"
            alt="Simple guest house bedroom"
          />
          <div className="quick-note">
            <strong>13 Rooms</strong>
            <span>AC and Non-AC options available</span>
          </div>
        </div>
      </div>

      <div className="container">
        <AvailabilitySearch />
      </div>
    </section>
  )
}

export default Hero
