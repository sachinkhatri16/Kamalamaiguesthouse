import { Menu, Phone } from 'lucide-react'
import logo from '../assets/kamalamai-logo.png'
import { siteInfo } from '../data/site'

function Header() {
  return (
    <header className="site-header">
      <a className="brand" href="#home" aria-label="Kamalamai Guest House home">
        <img src={logo} alt="Kamalamai Guest House Pvt Ltd logo" />
      </a>

      <nav className="desktop-nav" aria-label="Main navigation">
        <a href="#rooms">Rooms</a>
        <a href="#amenities">Facilities</a>
        <a href="#dining">Dining</a>
        <a href="#contact">Contact</a>
      </nav>

      <div className="header-actions">
        <a className="phone-link" href={`tel:${siteInfo.phone.replace(/\s/g, '')}`}>
          <Phone size={16} />
          {siteInfo.phone}
        </a>
        <a className="button button-small" href="#availability">
          Check Availability
        </a>
        <button className="menu-button" type="button" aria-label="Open menu">
          <Menu size={21} />
        </button>
      </div>
    </header>
  )
}

export default Header
