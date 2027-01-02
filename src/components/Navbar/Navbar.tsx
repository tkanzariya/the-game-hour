import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { SiteButton } from '@/components/site'
import { ROUTES } from '@/constants/routes'
import { useSiteData } from '@/hooks/useSiteData'
import { getBookingLabel, getDefaultBookingUrl } from '@/lib/content/booking'
import { getContactInfo, getSiteInfo } from '@/lib/content/company'
import { getMainNavLinks } from '@/lib/navigation'
import { getLogoUrl } from '@/lib/assets'

/** Clear over the page's opening photo, solid once that is scrolled away. */
function useSolid(pathname: string): boolean {
  const [solid, setSolid] = useState(false)

  useEffect(() => {
    const opening = document.querySelector('[data-nav-clear]')
    if (!opening) {
      setSolid(true)
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => setSolid(!entry.isIntersecting),
      { rootMargin: '-80px 0px 0px 0px' },
    )
    observer.observe(opening)
    return () => observer.disconnect()
  }, [pathname])

  return solid
}

export default function Navbar() {
  useSiteData()
  const { pathname } = useLocation()
  const solid = useSolid(pathname)
  const menuRef = useRef<HTMLDialogElement>(null)
  const logo = getLogoUrl('dark')
  const { name } = getSiteInfo()
  const contact = getContactInfo()
  const closeMenu = () => menuRef.current?.close()

  const links = getMainNavLinks().map(({ label, to }) => (
    <Link
      key={to}
      to={to}
      className={pathname === to ? 'is-here' : undefined}
      aria-current={pathname === to ? 'page' : undefined}
      onClick={closeMenu}
    >
      {label}
    </Link>
  ))

  return (
    <header className={solid ? 'g-nav is-solid' : 'g-nav'}>
      <div className="g-nav-in">
        <Link to={ROUTES.home}>
          <img src={logo} alt={`${name}, home`} width={512} height={495} />
        </Link>
        <nav aria-label="Main">{links}</nav>
        <SiteButton href={getDefaultBookingUrl()}>
          {getBookingLabel('bookYourEvent')}
        </SiteButton>
        <button
          type="button"
          className="g-menu-btn"
          aria-haspopup="dialog"
          onClick={() => menuRef.current?.showModal()}
        >
          Menu
        </button>
      </div>

      <dialog ref={menuRef} className="g-menu" aria-label="Menu">
        <div className="g-menu-top">
          <img src={logo} alt="" width={512} height={495} />
          <button type="button" className="g-menu-btn" onClick={closeMenu}>
            Close
          </button>
        </div>
        <nav aria-label="Menu">{links}</nav>
        <div className="g-actions">
          <Link className="g-btn" to={getDefaultBookingUrl()} onClick={closeMenu}>
            {getBookingLabel('bookYourEvent')}
          </Link>
          <a className="g-link" href={`tel:${contact.phone}`}>
            {contact.phoneDisplay}
          </a>
        </div>
      </dialog>
    </header>
  )
}
