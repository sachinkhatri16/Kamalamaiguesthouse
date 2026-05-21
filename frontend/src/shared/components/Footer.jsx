import logo from '../../assets/kamalamai-logo.png'
import { siteInfo } from '../data/site'

function Footer() {
  return (
    <footer className="border-t border-[#d0d2c8] bg-[#253329] px-4 py-10 text-white sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-7xl gap-8 md:grid-cols-[1.1fr_0.8fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <img className="h-12 w-12 rounded bg-white object-cover" src={logo} alt="Kamalamai Guest House logo" />
            <strong>{siteInfo.name}</strong>
          </div>
          <p className="mt-4 max-w-sm leading-7 text-white/70">
            Budget-friendly guest house near New Bus Park with clean rooms, clear pricing and room service.
          </p>
        </div>

        <div>
          <h3 className="font-bold text-white">Quick links</h3>
          <div className="mt-4 grid gap-3 text-sm font-semibold text-white/70">
            <a className="transition hover:text-white" href="#booking">
              Rooms & booking
            </a>
            <a className="transition hover:text-white" href="#services">
              Services
            </a>
            <a className="transition hover:text-white" href="#payment">
              Payment
            </a>
            <a className="transition hover:text-white" href="#cancel">
              Cancel booking
            </a>
          </div>
        </div>

        <div>
          <h3 className="font-bold text-white">Contact</h3>
          <div className="mt-4 grid gap-3 text-sm font-semibold text-white/70">
            {(siteInfo.phoneNumbers || [siteInfo.phone]).map((phone) => (
              <a key={phone} className="transition hover:text-white" href={`tel:${phone.replace(/\s/g, '')}`}>
                {phone}
              </a>
            ))}
            <a className="transition hover:text-white" href={`mailto:${siteInfo.email}`}>
              {siteInfo.email}
            </a>
            <a className="transition hover:text-white" href={siteInfo.mapUrl} target="_blank" rel="noreferrer">
              {siteInfo.address}
            </a>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-8 flex max-w-7xl flex-col gap-2 border-t border-white/15 pt-5 text-sm text-white/55 sm:flex-row sm:items-center sm:justify-between">
        <span>(c) 2026 Kamalamai Guest House Pvt Ltd</span>
        <a className="transition hover:text-white" href="mailto:khatrisachin231@gmail.com">
          Website by KIcode - khatrisachin231@gmail.com
        </a>
      </div>
    </footer>
  )
}

export default Footer
