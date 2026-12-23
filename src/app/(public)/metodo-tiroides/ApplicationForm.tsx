'use client'

import { startTransition, useActionState, useEffect, useRef } from 'react'
import { ArrowRight, CheckCircle2, Loader2, ShieldCheck } from 'lucide-react'
import { applyToThyroidProgram, type ThyroidApplicationState } from './actions'
import { getThyroidTrackingContext, trackGenerateLead, trackLeadFormStart } from '@/lib/analytics'
import { hasTrackingConsent } from '@/lib/cookie-consent'
import { getAttributionForSubmit } from '@/lib/tracking'

const INITIAL_STATE: ThyroidApplicationState = { success: false }
const FIELD_CLASS =
  'w-full scroll-mt-32 rounded-xl border border-border-subtle bg-brand-night px-4 py-3.5 text-white placeholder:text-dim focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25'

export default function ApplicationForm() {
  const [state, action, pending] = useActionState(applyToThyroidProgram, INITIAL_STATE)
  const trackedSuccess = useRef(false)
  const trackedStart = useRef(false)
  const formRef = useRef<HTMLFormElement>(null)
  const successRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (state.success && !trackedSuccess.current) {
      trackedSuccess.current = true
      trackGenerateLead('metodo_tiroides_application')
    }
  }, [state.success])

  useEffect(() => {
    if (state.success) {
      successRef.current?.focus()
      return
    }

    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [state])

  if (state.success) {
    return (
      <div
        id="solicitud-formulario"
        ref={successRef}
        tabIndex={-1}
        className="scroll-mt-24 rounded-2xl border border-success/30 bg-success/10 p-8 text-center"
        role="status"
        aria-live="polite"
      >
        <CheckCircle2 className="mx-auto h-12 w-12 text-success" aria-hidden="true" />
        <h3 className="headline mt-4 text-fluid-2xl text-white">Solicitud recibida</h3>
        <p className="mx-auto mt-3 max-w-md text-fluid-sm leading-relaxed text-muted">
          La revisaré personalmente y te escribiré por WhatsApp para acordar una videollamada.
          Solicitar plaza no implica pagar ni reservar nada todavía.
        </p>
      </div>
    )
  }

  const fieldError = (name: keyof NonNullable<ThyroidApplicationState['fieldErrors']>) =>
    state.fieldErrors?.[name]?.[0]

  return (
    <form
      id="solicitud-formulario"
      method="post"
      onInput={() => {
        if (trackedStart.current || !hasTrackingConsent()) return
        trackedStart.current = true
        trackLeadFormStart('metodo_tiroides_application')
      }}
      ref={formRef}
      onSubmit={event => {
        // Evita que React vacíe los campos cuando la acción devuelve un error de validación.
        event.preventDefault()
        if (pending) return
        const formData = new FormData(event.currentTarget)
        formData.set('_attribution', JSON.stringify(getAttributionForSubmit()))
        formData.set('_origin', new URLSearchParams(window.location.search).get('origen') === 'comunidad' ? 'community' : 'public')
        formData.set('_funnel', JSON.stringify(getThyroidTrackingContext()))
        startTransition(() => action(formData))
      }}
      aria-busy={pending}
      aria-describedby={state.error ? 'application-form-error' : undefined}
      className="scroll-mt-24 space-y-4 rounded-[1.75rem] border border-accent/25 bg-brand-dusk p-6 shadow-2xl md:p-8"
    >
      <div>
        <p className="text-fluid-xs font-semibold uppercase tracking-[0.18em] text-accent">
          Solicitud de plaza
        </p>
        <h2 className="headline mt-2 text-fluid-2xl text-white">Cuéntame desde dónde empiezas</h2>
        <p className="mt-2 text-fluid-sm text-muted">
          Revisaré tu objetivo y disponibilidad y te escribiré por WhatsApp para acordar una videollamada. Solicitar plaza es gratis.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombre" error={fieldError('name')} errorId="application-name-error">
          <input
            name="name"
            minLength={2}
            maxLength={100}
            autoComplete="name"
            required
            aria-invalid={Boolean(fieldError('name'))}
            aria-describedby={fieldError('name') ? 'application-name-error' : undefined}
            className={FIELD_CLASS}
            placeholder="Tu nombre"
          />
        </Field>
        <Field label="Email" error={fieldError('email')} errorId="application-email-error">
          <input
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            spellCheck={false}
            required
            aria-invalid={Boolean(fieldError('email'))}
            aria-describedby={fieldError('email') ? 'application-email-error' : undefined}
            className={FIELD_CLASS}
            placeholder="tu@email.com"
          />
        </Field>
      </div>
      <Field
        label="Teléfono (con prefijo de país)"
        error={fieldError('phone')}
        errorId="application-phone-error"
      >
        <input name="phone" type="tel" inputMode="tel" autoComplete="tel" required minLength={9} maxLength={30}
          aria-invalid={Boolean(fieldError('phone'))}
          aria-describedby={fieldError('phone') ? 'application-phone-error application-phone-help' : 'application-phone-help'}
          className={FIELD_CLASS} placeholder="+34 600 000 000" />
      </Field>
      <p id="application-phone-help" className="text-fluid-xs text-subtle">Usa un número con WhatsApp. Por ejemplo, +34 si es de España.</p>
      <Field
        label="¿Qué quieres conseguir en estas 12 semanas?"
        error={fieldError('goal')}
        errorId="application-goal-error"
      >
        <textarea
          name="goal"
          rows={4}
          required
          minLength={20}
          maxLength={1500}
          aria-invalid={Boolean(fieldError('goal'))}
          aria-describedby={fieldError('goal') ? 'application-goal-error application-goal-help' : 'application-goal-help'}
          className={`${FIELD_CLASS} resize-y`}
          placeholder="Cuéntamelo con tus palabras…"
        />
      </Field>
      <p id="application-goal-help" className="text-fluid-xs text-subtle">Mínimo 20 caracteres. Por ejemplo: «Quiero ganar fuerza y entrenar dos días por semana».</p>
      <Field
        label="Días que puedes entrenar"
        error={fieldError('days')}
        errorId="application-days-error"
      >
        <select
          name="days"
          defaultValue=""
          required
          aria-invalid={Boolean(fieldError('days'))}
          aria-describedby={fieldError('days') ? 'application-days-error' : undefined}
          className={FIELD_CLASS}
        >
          <option value="" disabled>Elige una opción</option>
          <option value="1">1 día</option>
          <option value="2">2 días</option>
          <option value="3">3 días</option>
          <option value="4+">4 o más días</option>
        </select>
      </Field>
      <Field
        label="Lesiones o limitaciones que deba conocer (opcional)"
        error={fieldError('limitations')}
        errorId="application-limitations-error"
      >
        <textarea
          name="limitations"
          maxLength={1000}
          rows={3}
          aria-invalid={Boolean(fieldError('limitations'))}
          aria-describedby={fieldError('limitations') ? 'application-limitations-error' : undefined}
          className={`${FIELD_CLASS} resize-y`}
          placeholder="No hace falta compartir analíticas ni medicación."
        />
      </Field>

      {state.error && (
        <p
          id="application-form-error"
          role="alert"
          className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-fluid-sm text-danger"
        >
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="btn-brand w-full py-4 text-fluid-base disabled:opacity-60"
      >
        {pending ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Enviando…
          </>
        ) : (
          <>
            Solicitar mi plaza <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </>
        )}
      </button>
      <p className="flex items-center justify-center gap-1.5 text-center text-fluid-xs text-subtle">
        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Solicitar no es pagar. Hablamos
        antes y decides después. No compartas analíticas ni medicación.
      </p>
    </form>
  )
}

function Field({
  label,
  error,
  errorId,
  children,
}: {
  label: string
  error?: string
  errorId: string
  children: React.ReactNode
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-fluid-xs font-semibold text-white/80">{label}</span>
      {children}
      {error && (
        <span id={errorId} className="mt-1 block text-fluid-xs text-danger">
          {error}
        </span>
      )}
    </label>
  )
}
