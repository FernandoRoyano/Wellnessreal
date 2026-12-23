'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import Container from './Container'
import { Menu, X } from 'lucide-react'
import { CommunityLink } from '@/components/comunidad/CommunityLink'
import { getThyroidLaunchPhase, THYROID_ACTIONS } from '@/lib/metodo-tiroides'

const navigationItems = [
  { href: '/tiroides', label: 'Test y guías de tiroides' },
  { href: '/servicios/entrenamiento-online', label: 'Entrenamiento' },
  { href: '/blog', label: 'Blog' },
  { href: '/metodo-tiroides', label: 'Método BASE' },
  { href: '/sobre-mi', label: 'Sobre mí' },
]

export default function Header() {
  const pathname = usePathname()
  const isThyroidSalesPage = pathname === '/metodo-tiroides'
  const programAction = THYROID_ACTIONS[getThyroidLaunchPhase()]
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!isMenuOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsMenuOpen(false)
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isMenuOpen])

  return (
    <header
      className={
        'sticky top-0 z-50 transition-all duration-300 ' +
        (scrolled
          ? 'bg-brand-deep border-b border-border-subtle shadow-md'
          : 'bg-brand-deep/95 border-b border-transparent md:bg-brand-deep/60 md:backdrop-blur-sm')
      }
    >
      <Container>
        <div className="flex items-center justify-between gap-4 h-[4.5rem] md:h-20 min-w-0">
          <Link
            href="/"
            onClick={() => setIsMenuOpen(false)}
            className="flex items-center shrink min-w-0"
            aria-label="WellnessReal — inicio"
          >
            <Image
              src="/images/logos/wr-640.webp"
              alt="WellnessReal"
              width={4167}
              height={507}
              priority
              className="h-auto w-[180px] md:w-[210px] object-contain"
            />
          </Link>

          {isThyroidSalesPage ? (
            <a href={programAction.href} className="btn-brand shrink-0 px-4 py-2.5 text-fluid-sm sm:px-6">
              {programAction.shortLabel}
            </a>
          ) : (
            <>
              {/* Navegación general: se oculta en la página de venta para evitar fugas del embudo. */}
              <div className="hidden xl:flex items-center gap-6 shrink-0">
                <nav aria-label="Navegación principal" className="flex items-center gap-6">
                  {navigationItems.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={pathname.startsWith(item.href) ? 'page' : undefined}
                      className={
                        'relative text-fluid-sm font-medium transition-colors group ' +
                        (pathname.startsWith(item.href) ? 'text-white' : 'text-white/75 hover:text-white')
                      }
                    >
                      {item.label}
                      <span
                        aria-hidden="true"
                        className={
                          'absolute -bottom-1.5 left-0 right-0 h-px bg-accent origin-left transition-transform duration-300 ' +
                          (pathname.startsWith(item.href)
                            ? 'scale-x-100'
                            : 'scale-x-0 group-hover:scale-x-100')
                        }
                      />
                    </Link>
                  ))}
                </nav>
                <CommunityLink href="/comunidad/entrar" source="header" className="btn-brand text-fluid-sm px-5 py-2.5">
                  Comunidad gratuita
                </CommunityLink>
              </div>

              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="min-h-11 min-w-11 xl:hidden shrink-0 p-2 rounded-lg text-accent hover:bg-accent-muted transition-colors"
                aria-label={isMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
                aria-expanded={isMenuOpen}
                aria-controls="mobile-navigation"
              >
                {isMenuOpen ? <X size={26} /> : <Menu size={26} />}
              </button>
            </>
          )}
        </div>

        {/* Mobile nav */}
        {!isThyroidSalesPage && isMenuOpen && (
          <nav id="mobile-navigation" aria-label="Navegación principal" className="xl:hidden max-h-[calc(100dvh-4.5rem)] overflow-y-auto py-5 border-t border-border-subtle animate-fade-in md:max-h-[calc(100dvh-5rem)]">
            <div className="flex flex-col gap-1">
              {navigationItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={pathname.startsWith(item.href) ? 'page' : undefined}
                  className={
                    'py-3 px-3 text-fluid-base font-medium rounded-lg transition-colors ' +
                    (pathname.startsWith(item.href)
                      ? 'text-accent bg-accent-muted'
                      : 'text-white/80 hover:text-accent hover:bg-accent-muted')
                  }
                  onClick={() => setIsMenuOpen(false)}
                >
                  {item.label}
                </Link>
              ))}
              <CommunityLink
                href="/comunidad/entrar"
                source="mobile_menu"
                className="btn-brand mt-3 w-full"
                onClick={() => setIsMenuOpen(false)}
              >
                Entrar gratis a la comunidad
              </CommunityLink>
            </div>
          </nav>
        )}
      </Container>
    </header>
  )
}
