import { NextRequest, NextResponse } from 'next/server'
import { getStripe } from '@/lib/stripe'
import { updateProposalByToken } from '@/lib/db/proposals'
import { supabase } from '@/lib/supabase'
import type Stripe from 'stripe'
import { markThyroidLeadAsCustomer, recordThyroidFunnelEvent } from '@/lib/db/thyroid-funnel'
import { mutateApplication } from '@/lib/asesoria-notes'
import { deliverApplicationMessages, enqueueNotice } from '@/lib/thyroid-lifecycle'
import { stopCommunityPurchaseInvitations } from '@/lib/mailerlite'

export const runtime = 'nodejs'

async function recordThyroidRevenue(input: {
  email: string | null
  eventName: 'thyroid_sale' | 'thyroid_continuity'
  value: number | null
  externalId: string
  metadata?: Record<string, unknown>
}) {
  if (!input.email) return
  const leadId = await markThyroidLeadAsCustomer(input.email)
  await recordThyroidFunnelEvent({
    eventName: input.eventName,
    leadId,
    email: input.email,
    value: input.value,
    externalId: input.externalId,
    metadata: input.metadata,
  })
}

export async function POST(request: NextRequest) {
  const body = await request.text()
  const signature = request.headers.get('stripe-signature')

  if (!signature) {
    return NextResponse.json({ error: 'Missing signature' }, { status: 400 })
  }

  const stripe = getStripe()
  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(body, signature, process.env.STRIPE_WEBHOOK_SECRET!)
  } catch {
    return NextResponse.json({ error: 'Webhook signature verification failed' }, { status: 400 })
  }

  try {
    switch (event.type) {
      // --- Pago completado ---
      case 'checkout.session.async_payment_succeeded':
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session
        if (session.payment_status !== 'paid') break
        const paidAt = new Date(event.created * 1000).toISOString()

        // Flujo antiguo: propuestas + contrato (pago único).
        const proposalToken = session.metadata?.proposalToken
        if (proposalToken) {
          await updateProposalByToken(proposalToken, {
            status: 'paid',
            paid_at: paidAt,
            confirmed_by: 'stripe_webhook',
            stripe_payment_intent_id: session.payment_intent as string,
          })
        }

        if (session.metadata?.kind === 'metodo_tiroides') {
          const applicationId = session.metadata.asesoria_id
          if (!applicationId || !session.id || session.currency !== 'eur' || !session.amount_total || session.amount_total < 0) {
            throw new Error('[Stripe:payment] Recibo incompleto')
          }
          {
            const paymentPlan = session.metadata.payment_plan ?? 'one_time'
            const installmentIndex = session.metadata.installment_index ?? '0'
            if (paymentPlan === 'installments' ? !['1', '2'].includes(installmentIndex)
              : paymentPlan !== 'one_time' || installmentIndex !== '0') {
              throw new Error('[Stripe:payment] Plan de pago desconocido')
            }
            const paymentMarker = paymentPlan === 'installments'
              ? `[payment:installments:${installmentIndex}]`
              : '[payment:one_time]'
            // Un reintento puede completar la activación aunque el recibo ya exista.
            const { error: receiptError } = await supabase.from('thyroid_payments').upsert({
              session_id: session.id,
              event_id: event.id,
              application_id: applicationId,
              installment: Number(installmentIndex),
              amount_cents: session.amount_total,
              currency: session.currency,
              paid_at: paidAt,
            }, { onConflict: 'session_id', ignoreDuplicates: true })
            if (receiptError) throw new Error('[Stripe:payment] No se pudo guardar el recibo')
            const application = await mutateApplication(applicationId, (current) => {
              const existingNotes = current.notas?.trim() ?? ''
              if (existingNotes.includes(paymentMarker)) return null
              const firstPaidAtMarker = paymentPlan === 'installments' && installmentIndex === '1'
                ? `[payment:first_paid_at:${paidAt}]` : null
              let notes = [existingNotes, paymentMarker, firstPaidAtMarker].filter(Boolean).join('\n')
              if (paymentPlan !== 'installments' || installmentIndex === '1') {
                notes = enqueueNotice(notes, { key: 'welcome', kind: 'welcome', dueAt: new Date().toISOString() })
              }
              return { estado: 'pagada', notas: notes }
            })

            if (application?.email) {
              const { error: accessError } = await supabase
                .from('cliente_perfil')
                .update({ acceso_manual: true })
                .ilike('email', application.email.replace(/[\\%_]/g, '\\$&'))
              if (accessError) throw new Error('[Stripe:access] No se pudo activar el acceso')
              const { error: dateError } = await supabase.from('cliente_perfil')
                .update({ pagado_en: paidAt })
                .ilike('email', application.email.replace(/[\\%_]/g, '\\$&')).is('pagado_en', null)
              if (dateError) throw new Error('[Stripe:access] No se pudo registrar la fecha de pago')
              await stopCommunityPurchaseInvitations(application.email)
            }
            try {
              await deliverApplicationMessages(applicationId)
            } catch {
              console.error('[Stripe:welcome] Confirmación pendiente de reintento', { applicationId })
            }
          }
          await recordThyroidRevenue({
            email: session.customer_details?.email ?? session.customer_email,
            eventName: 'thyroid_sale',
            value: (session.amount_total ?? 0) / 100,
            externalId: `stripe:${event.id}`,
            metadata: {
              product: 'metodo_tiroides',
              payment_type: session.metadata.payment_plan ?? 'one_time',
              installment_index: session.metadata.installment_index ?? '0',
            },
          })
        }
        break
      }

    }
  } catch (e) {
    console.error('[stripe-webhook]', event.type, event.id, e instanceof Error ? e.name : 'Error')
    // Stripe debe reintentar si falla una actualización crítica de acceso o pago.
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 })
  }

  return NextResponse.json({ received: true })
}
