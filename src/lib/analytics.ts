import { getStoredAttribution } from '@/lib/tracking'
import { hasTrackingConsent } from '@/lib/cookie-consent'

declare global {
  interface Window {
    // Firma amplia: cubre 'event'/'config'/'js' y también 'consent' (Consent Mode v2).
    gtag?: (...args: unknown[]) => void
  }
}

function fireEvent(eventName: string, params?: Record<string, unknown>): void {
  if (!hasTrackingConsent()) return
  if (typeof window.gtag !== 'function') return
  window.gtag('event', eventName, params)
}

/** Valoración form submitted */
export function trackGenerateLead(method: string = 'valoracion_form'): void {
  fireEvent('generate_lead', { method })
}

export function trackBlogCtaClick(
  articleSlug: string,
  destination: string,
  position: 'inline' | 'final',
): void {
  fireEvent('blog_cta_click', {
    article_slug: articleSlug,
    destination,
    cta_position: position,
  })
}

export function trackLeadFormStart(method: string): void {
  // GA4 puede emitir form_start automáticamente; distinguimos el inicio de la solicitud.
  fireEvent(method === 'metodo_tiroides_application' ? 'application_start' : 'form_start', { form_name: method })
}

// Las vistas de oferta solo empiezan a contar cuando se acepta la medición.
export function onTrackingConsent(start: () => void | (() => void)) {
  let active = false
  let stop: void | (() => void)
  const sync = () => {
    const allowed = hasTrackingConsent()
    if (active === allowed) return
    active = allowed
    if (allowed) stop = start()
    else {
      stop?.()
      stop = undefined
    }
  }
  sync()
  window.addEventListener('wr-consent-changed', sync)
  return () => {
    window.removeEventListener('wr-consent-changed', sync)
    stop?.()
  }
}

/** Newsletter/guide form submitted */
export function trackSignUp(method: string): void {
  fireEvent('sign_up', { method })
}

export function trackResourceDownload(resourceId: string, placement?: 'confirmation' | 'popup'): void {
  fireEvent('resource_download_click', { resource_id: resourceId, ...(placement ? { placement } : {}) })
}

export type ThyroidFunnelEvent =
  | 'community_entry_click'
  | 'community_program_visit'
  | 'thyroid_landing_view'
  | 'thyroid_landing_cta_click'
  | 'thyroid_test_start'
  | 'thyroid_test_question'
  | 'thyroid_test_complete'
  | 'thyroid_lead_capture'
  | 'thyroid_result_view'
  | 'thyroid_vsl_landing_view'
  | 'thyroid_vsl_registration'
  | 'thyroid_vsl_view'
  | 'thyroid_vsl_progress'
  | 'thyroid_vsl_cta_click'
  | 'thyroid_valuation_click'
  | 'thyroid_valuation_submit'
  | 'thyroid_offer_view'
  | 'thyroid_sale'
  | 'thyroid_onboarding_complete'
  | 'thyroid_continuity'

const THYROID_ANONYMOUS_KEY = 'wr_thyroid_anonymous_id'
const THYROID_SESSION_KEY = 'wr_thyroid_session_id'
const THYROID_LEAD_KEY = 'wr_thyroid_lead_id'

function getTrackingId(key: string, storage: Storage): string {
  const existing = storage.getItem(key)
  if (existing) return existing
  const value = crypto.randomUUID()
  storage.setItem(key, value)
  return value
}

export function identifyThyroidLead(leadId: string): void {
  if (!hasTrackingConsent()) return
  window.localStorage.setItem(THYROID_LEAD_KEY, leadId)
}

export function getThyroidTrackingContext(): { anonymousId: string; sessionId: string } | null {
  if (!hasTrackingConsent()) return null
  try {
    return {
      anonymousId: getTrackingId(THYROID_ANONYMOUS_KEY, window.localStorage),
      sessionId: getTrackingId(THYROID_SESSION_KEY, window.sessionStorage),
    }
  } catch { return null }
}

export function trackThyroidFunnel(
  event: ThyroidFunnelEvent,
  params?: Record<string, string | number | boolean>,
  persist = true,
): void {
  const safeMetadata = Object.fromEntries(
    Object.entries(params ?? {}).filter(([key]) => [
      'view_type', 'cta_position', 'page', 'percent', 'action', 'position', 'source', 'product', 'value',
    ].includes(key)),
  )
  // El recorrido de la comunidad se mide solo en nuestra base de datos.
  if (!event.startsWith('community_')) fireEvent(event, safeMetadata)
  if (!hasTrackingConsent() || !persist) return

  const attribution = new URLSearchParams(window.location.search)
  const storedAttribution = getStoredAttribution()
  const context = getThyroidTrackingContext()
  if (!context) return
  const article = window.location.pathname?.match(/^\/blog\/([a-z0-9-]{1,100})$/)?.[1]
  if (event === 'community_entry_click' && article) safeMetadata.page = article
  const payload = {
    eventName: event,
    leadId: window.localStorage.getItem(THYROID_LEAD_KEY),
    anonymousId: context?.anonymousId,
    sessionId: context?.sessionId,
    source: attribution.get('utm_source') || storedAttribution.utm_source || null,
    medium: attribution.get('utm_medium') || storedAttribution.utm_medium || null,
    campaign: attribution.get('utm_campaign') || storedAttribution.utm_campaign || null,
    metadata: safeMetadata,
  }
  void fetch('/api/funnel/tiroides/event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    keepalive: true,
  }).catch(() => undefined)
}

/** Contact form submitted */
export function trackContact(): void {
  fireEvent('contact')
}

/** WhatsApp bubble clicked */
export function trackClickWhatsApp(): void {
  fireEvent('click_whatsapp')
}

/** Tarifas page viewed */
export function trackViewPricing(): void {
  fireEvent('view_pricing')
}

/** Plan CTA clicked */
export function trackClickPlan(planName: string): void {
  fireEvent('click_plan', { plan_name: planName })
}
