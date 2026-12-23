import Link from 'next/link'
import Image from 'next/image'
import Container from './Container'
import { Mail, MapPin, Phone } from 'lucide-react'
import FooterNewsletterForm from './FooterNewsletterForm'
import WhatsAppBubble from './WhatsAppBubble'

const NAV_LINKS = [
  { href: '/comunidad/entrar', label: 'Comunidad gratuita' },
  { href: '/#opciones', label: 'Comparar opciones' },
  { href: '/metodo-tiroides', label: 'Método BASE Tiroides' },
  { href: '/tiroides', label: 'Información sobre tiroides' },
  { href: '/servicios', label: 'Todos los servicios' },
  { href: '/servicios/entrenamiento-online', label: 'Entrenamiento personalizado' },
  { href: '/blog', label: 'Blog' },
  { href: '/sobre-mi', label: 'Sobre mí' },
  { href: '/contacto', label: 'Contacto' },
] as const

// Iconos de marca como SVG inline (lucide deprecó sus iconos de marca por temas de marca registrada)
const iconClass = 'w-5 h-5'
const InstagramIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={iconClass} aria-hidden>
    <path d="M12 2.16c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.23.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.42.36 1.06.41 2.23.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.23-.22.56-.48.96-.9 1.38-.42.42-.82.68-1.38.9-.42.16-1.06.36-2.23.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.23-.41a3.7 3.7 0 0 1-1.38-.9 3.7 3.7 0 0 1-.9-1.38c-.16-.42-.36-1.06-.41-2.23-.06-1.27-.07-1.65-.07-4.85s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.23.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.16 1.06-.36 2.23-.41C8.42 2.17 8.8 2.16 12 2.16zm0 3.68a6.16 6.16 0 1 0 0 12.32 6.16 6.16 0 0 0 0-12.32zm0 10.16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.41-10.4a1.44 1.44 0 1 0 0 2.88 1.44 1.44 0 0 0 0-2.88z" />
  </svg>
)
const YoutubeIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={iconClass} aria-hidden>
    <path d="M23.5 6.2a3.02 3.02 0 0 0-2.12-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.51A3.02 3.02 0 0 0 .5 6.2C0 8.08 0 12 0 12s0 3.92.5 5.8a3.02 3.02 0 0 0 2.12 2.14c1.88.51 9.38.51 9.38.51s7.5 0 9.38-.51a3.02 3.02 0 0 0 2.12-2.14C24 15.92 24 12 24 12s0-3.92-.5-5.8zM9.55 15.57V8.43L15.82 12l-6.27 3.57z" />
  </svg>
)
const LinkedinIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={iconClass} aria-hidden>
    <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.07 2.07 0 1 1 0-4.14 2.07 2.07 0 0 1 0 4.14zm1.78 13.02H3.55V9h3.57v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.22.79 24 1.77 24h20.45c.98 0 1.78-.78 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z" />
  </svg>
)

const SOCIALS = [
  {
    href: 'https://www.instagram.com/wellnessrealoficial',
    label: 'Instagram',
    Icon: InstagramIcon,
  },
  { href: 'https://www.youtube.com/@wellnessreal', label: 'YouTube', Icon: YoutubeIcon },
  { href: 'https://www.linkedin.com/in/fernando-royano/', label: 'LinkedIn', Icon: LinkedinIcon },
] as const

export default function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="relative bg-brand-deep text-white border-t border-border-subtle overflow-hidden">
      {/* glow decorativo superior */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-border-strong to-transparent" />
      <div className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-[32rem] h-[32rem] rounded-full bg-accent/5 blur-3xl" />

      <Container>
        {/* ═══════ Newsletter ═══════ */}
        <div className="relative py-fluid-md border-b border-border-subtle">
          <div className="max-w-2xl mx-auto text-center space-y-4">
            <span className="eyebrow justify-center">Newsletter</span>
            <h3 className="headline text-fluid-3xl text-white">
              Entrenamiento explicado con criterio,{' '}
              <span className="text-gradient-brand">directo en tu email.</span>
            </h3>
            <p className="text-fluid-base text-muted max-w-xl mx-auto leading-relaxed">
              Ideas prácticas sobre fuerza, hábitos y progreso para entender qué haces y poder
              adaptarlo a tu vida real.
            </p>

            <FooterNewsletterForm />

          </div>
        </div>

        {/* ═══════ Columnas ═══════ */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 py-fluid-md">
          {/* Brand */}
          <div className="md:col-span-2 space-y-5">
            <Link href="/" aria-label="WellnessReal — inicio" className="inline-flex">
              <Image
                src="/images/logos/wr-640.webp"
                alt="WellnessReal"
                width={4167}
                height={507}
                className="h-auto w-[200px] md:w-[220px] object-contain"
              />
            </Link>
            <p className="text-fluid-base text-muted max-w-md leading-relaxed">
              Entrenamiento de fuerza y hábitos basados en ciencia, explicados para poder aplicarlos
              en una vida real.
            </p>
            <Link
              href="/recurso-gratis"
              className="inline-flex items-center gap-2 text-fluid-sm text-accent hover:gap-3 transition-all"
            >
              Descarga la guía gratis →
            </Link>

            <div className="flex items-center gap-3 pt-1">
              {SOCIALS.map(({ href, label, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="w-11 h-11 rounded-lg bg-accent-muted border border-border-subtle flex items-center justify-center text-muted hover:text-accent hover:border-border-strong transition-colors"
                >
                  <Icon />
                </a>
              ))}
            </div>
          </div>

          {/* Navegación */}
          <div>
            <h4 className="font-display font-bold text-fluid-sm text-white uppercase tracking-[0.2em] mb-5">
              Navegación
            </h4>
            <ul className="space-y-3 text-fluid-base text-muted">
              {NAV_LINKS.map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="inline-flex items-center gap-1 hover:text-accent transition-colors"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contacto */}
          <div>
            <h4 className="font-display font-bold text-fluid-sm text-white uppercase tracking-[0.2em] mb-5">
              Contacto
            </h4>
            <ul className="space-y-4 text-fluid-base text-muted">
              <li className="flex items-start gap-3">
                <span className="shrink-0 mt-0.5 w-8 h-8 rounded-lg bg-accent-muted border border-border-subtle flex items-center justify-center">
                  <MapPin className="w-4 h-4 text-accent" />
                </span>
                <span className="leading-relaxed">
                  Online internacional
                  <br />
                  Presencial en Madrid
                </span>
              </li>
              <li className="flex items-center gap-3">
                <span className="shrink-0 w-8 h-8 rounded-lg bg-accent-muted border border-border-subtle flex items-center justify-center">
                  <Mail className="w-4 h-4 text-accent" />
                </span>
                <a
                  href="mailto:info@wellnessreal.es"
                  className="hover:text-accent transition-colors"
                >
                  info@wellnessreal.es
                </a>
              </li>
              <li className="flex items-center gap-3">
                <span className="shrink-0 w-8 h-8 rounded-lg bg-accent-muted border border-border-subtle flex items-center justify-center">
                  <Phone className="w-4 h-4 text-accent" />
                </span>
                <a href="tel:+34633261963" className="hover:text-accent transition-colors">
                  +34 633 261 963
                </a>
              </li>
              <li><WhatsAppBubble inline /></li>
            </ul>
          </div>
        </div>

        {/* ═══════ Bottom bar ═══════ */}
        <div className="border-t border-border-subtle py-6">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-fluid-xs text-muted">
            <p>© {currentYear} WellnessReal. Todos los derechos reservados.</p>
            <div className="flex flex-wrap justify-center gap-x-6 gap-y-3">
              {/* Acceso discreto para miembros ya registrados de la comunidad.
                  Si hay sesión entra directo; si no, el middleware lleva al login. */}
              <Link href="/comunidad" className="hover:text-accent transition-colors">
                Acceso miembros
              </Link>
              <Link href="/privacidad" className="hover:text-accent transition-colors">
                Privacidad
              </Link>
              <Link href="/politica-editorial" className="hover:text-accent transition-colors">
                Política editorial
              </Link>
              <Link href="/terminos" className="hover:text-accent transition-colors">
                Términos
              </Link>
            </div>
          </div>
        </div>
      </Container>
    </footer>
  )
}
