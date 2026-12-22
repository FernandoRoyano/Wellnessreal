'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { hasTrackingConsent } from '@/lib/cookie-consent'

const PRIVATE_PREFIX = '/comunidad'

function cleanUrl(value: string): string | undefined {
  try {
    const url = new URL(value)
    return `${url.origin}${url.pathname}`
  } catch {
    return undefined
  }
}

// GA4 solo envía la vista inicial. Sin esto, la navegación interna (blog, test,
// programa) no aparecería en Analytics. Nunca envía en /comunidad ni sin consentimiento.
export default function PageViewTracker() {
  const pathname = usePathname()
  const lastSent = useRef<string | null>(null)

  useEffect(() => {
    const send = () => {
      if (!pathname || pathname.startsWith(PRIVATE_PREFIX) || !hasTrackingConsent()) return
      const page = window.location.origin + pathname
      if (lastSent.current === page) return
      const referrer = lastSent.current ?? cleanUrl(document.referrer)
      lastSent.current = page
      window.gtag?.('event', 'page_view', {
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
