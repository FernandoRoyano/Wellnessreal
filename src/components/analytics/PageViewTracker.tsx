'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { hasTrackingConsent } from '@/lib/cookie-consent'

const GA_ID = process.env.NEXT_PUBLIC_GA_ID
const privateRoute = /^\/(?:comunidad|admin|cliente|studio|programa)(?:\/|$)/

function cleanUrl(value: string): string | undefined {
  try {
    const url = new URL(value)
    return privateRoute.test(url.pathname) ? url.origin : `${url.origin}${url.pathname}`
  } catch {
    return undefined
  }
}

// GA4 solo envía la vista inicial. Sin esto, la navegación interna (blog, test,
// programa) no aparecería en Analytics. Nunca envía en /comunidad ni sin consentimiento.
export default function PageViewTracker() {
  const pathname = usePathname()
  const lastSent = useRef<string | null>(null)
  const configured = useRef(false)

  useEffect(() => {
    const send = () => {
      if (!pathname || privateRoute.test(pathname) || !hasTrackingConsent()) {
        lastSent.current = null
        return
      }
      if (!GA_ID || !window.gtag) return
      const page = window.location.origin + pathname
      if (lastSent.current === page) return
      const referrer = lastSent.current ?? cleanUrl(document.referrer)
      // La primera página pública puede llegar tras iniciar sesión en la comunidad.
      if (!configured.current) {
        window.gtag('js', new Date())
        window.gtag('config', GA_ID, { send_page_view: false })
        configured.current = true
      }
      lastSent.current = page
      window.gtag('event', 'page_view', {
        page_location: page,
        page_referrer: referrer,
        page_title: document.title,
      })
    }

    send()
    window.addEventListener('wr-consent-changed', send)
    return () => window.removeEventListener('wr-consent-changed', send)
  }, [pathname])

  return null
}
