import logo from '../assets/kamalamai-logo.png'
import { siteInfo } from '../data/site'

function Footer() {
  return (
    <footer className="border-t border-[#D4AF37]/25 bg-[#FDFCF8] px-4 py-10 text-[#2D2D2D] sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-7xl gap-8 md:grid-cols-[1.2fr_0.8fr_1fr]">
        <div>
          <img
            src={logo}
            alt="Kamalamai Guest House Pvt Ltd logo"
            className="h-14 w-44 rounded-md bg-white object-cover object-center shadow-sm"
          />
          <p className="mt-4 max-w-sm leading-7 text-[#2D2D2D]/70">
            Simple rooms, clear prices, and warm service for travelers in Kamalamai, Sindhuli.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-black uppercase tracking-[0.16em] text-[#8B0000]">Quick Links</h3>
          <div className="mt-4 grid gap-3 text-sm font-semibold text-[#2D2D2D]/70">
            <a className="transition-colors hover:text-[#8B0000]" href="#rooms">
              Rooms
            </a>
            <a className="transition-colors hover:text-[#8B0000]" href="#booking">
              My Booking
            </a>
            <a className="transition-colors hover:text-[#8B0000]" href="#contact">
              Contact
            </a>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-black uppercase tracking-[0.16em] text-[#8B0000]">Contact</h3>
          <div className="mt-4 grid gap-3 text-sm font-semibold text-[#2D2D2D]/70">
            <a className="transition-colors hover:text-[#8B0000]" href={`tel:${siteInfo.phone}`}>
              {siteInfo.phone}
            </a>
            <a className="transition-colors hover:text-[#8B0000]" href={`mailto:${siteInfo.email}`}>
              {siteInfo.email}
            </a>
            <span>{siteInfo.address}</span>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-9 flex max-w-7xl flex-col gap-2 border-t border-[#D4AF37]/20 pt-6 text-sm text-[#2D2D2D]/60 sm:flex-row sm:items-center sm:justify-between">
        <span>(c) 2026 Kamalamai Guest House Pvt Ltd</span>
        <span>Simple rooms. Fair prices. Warm service.</span>
      </div>
    </footer>
  )
}

export default Footer
