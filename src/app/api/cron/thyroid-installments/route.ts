import { NextRequest, NextResponse } from 'next/server'
import { getStripe } from '@/lib/stripe'
import { supabase } from '@/lib/supabase'
import { EmailDeliveryError, sendEmail } from '@/lib/email'
import { THYROID_PROGRAM } from '@/lib/metodo-tiroides'
import { mutateApplication } from '@/lib/asesoria-notes'
import { processThyroidLifecycle } from '@/lib/thyroid-lifecycle'

export const maxDuration = 60

const FIRST_PAID_PATTERN = /\[payment:first_paid_at:([^\]]+)\]/
const SECOND_SENT_MARKER = '[payment:installments:2_sent]'
const SECOND_PAID_MARKER = '[payment:installments:2]'
const CLAIM_PREFIX = '[payment:installments:2_sending:'
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000

function isDue(notes: string) {
  const paidAt = Date.parse(notes.match(FIRST_PAID_PATTERN)?.[1] ?? '')
  return (
    Number.isFinite(paidAt) &&
    Date.now() - paidAt >= THIRTY_DAYS_MS &&
    !notes.includes(SECOND_SENT_MARKER) &&
    !notes.includes(SECOND_PAID_MARKER) &&
    !notes.includes(CLAIM_PREFIX)
  )
}

async function* pendingApplications() {
  let cursor: string | undefined
  while (true) {
    let query = supabase
      .from('asesoria_solicitudes')
      .select('id,nombre,email,notas')
      .eq('estado', 'pagada')
      .like('notas', '%[payment:installments:1]%')
      .not('notas', 'like', `%${SECOND_SENT_MARKER}%`)
      .not('notas', 'like', `%${SECOND_PAID_MARKER}%`)
      .not('notas', 'like', `%${CLAIM_PREFIX}%`)
      .order('id')
      .limit(100)
    if (cursor) query = query.gt('id', cursor)
    const { data, error } = await query
    if (error) throw new Error('[ThyroidInstallments:list] No se pudieron consultar las cuotas')
    if (!data?.length) return
    yield* data
    cursor = data[data.length - 1].id
    if (data.length < 100) return
  }
}

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>'"]/g,
    (character) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        "'": '&#39;',
        '"': '&quot;',
      })[character] ?? character
  )
}

export async function GET(request: NextRequest) {
  if (
    !process.env.CRON_SECRET ||
    request.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`
  ) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  }

  // Ambos procesos son independientes: un fallo de cobro no detiene el acompañamiento.
  let lifecycle: { sent: number; errors: number }
  try {
    lifecycle = await processThyroidLifecycle()
  } catch {
    console.error('[ThyroidLifecycle:cron] No se pudieron procesar los avisos')
    lifecycle = { sent: 0, errors: 1 }
  }
  try {
    let sent = 0
    let errors = lifecycle.errors
    for await (const application of pendingApplications()) {
      if (!isDue(application.notas ?? '')) continue
      try {
        if (await sendReminder(application)) sent += 1
      } catch {
        errors += 1
        console.error('[ThyroidInstallments:reminder] Revisar cuota', { applicationId: application.id })
      }
    }

    return NextResponse.json(
      { success: errors === 0, sent, errors, lifecycle },
      { status: errors ? 500 : 200 }
    )
  } catch {
    console.error('[ThyroidInstallments:cron] Error al consultar cuotas')
    return NextResponse.json({ error: 'No se pudo procesar el segundo pago' }, { status: 500 })
  }
}

async function sendReminder(application: { id: string; email: string; nombre: string }) {
  const { data: receipts, error } = await supabase.from('thyroid_payments')
    .select('installment').eq('application_id', application.id)
  if (error) throw new Error('[ThyroidInstallments:payment] No se pudieron verificar los cobros')
  if (receipts?.some(receipt => receipt.installment !== 1)) return false
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_BASE_URL || 'https://wellnessreal.es'
  const session = await getStripe().checkout.sessions.create(
    {
      mode: 'payment',
      payment_method_types: ['card'],
      customer_email: application.email,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: 'eur',
            unit_amount: THYROID_PROGRAM.installmentPrice * 100,
            product_data: {
              name: THYROID_PROGRAM.name,
              description: `${THYROID_PROGRAM.duration} · pago 2 de 2`,
            },
          },
        },
      ],
      metadata: {
        kind: 'metodo_tiroides',
        asesoria_id: application.id,
        customer_name: application.nombre,
        payment_plan: 'installments',
        installment_index: '2',
      },
      payment_intent_data: {
        metadata: {
          kind: 'metodo_tiroides',
          asesoria_id: application.id,
          payment_plan: 'installments',
          installment_index: '2',
        },
      },
      success_url: `${baseUrl}/metodo-tiroides/pago-confirmado?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/comunidad`,
    },
    { idempotencyKey: `thyroid-installment-2-${application.id}` }
  )
  if (!session.url) throw new Error(`[ThyroidInstallments:checkout] Sin URL para ${application.id}`)

  const claim = `${CLAIM_PREFIX}${crypto.randomUUID()}]`
  const reserved = await mutateApplication(application.id, (current) => {
    const notes = current.notas ?? ''
    if (
      current.estado !== 'pagada' ||
      current.email !== application.email ||
      current.nombre !== application.nombre ||
      !notes.includes('[payment:installments:1]') ||
      !isDue(notes)
    )
      return null
    return { notas: `${notes}\n${claim}` }
  })
  if (!reserved.notas?.includes(claim)) return false

  try {
    await sendEmail({
      idempotencyKey: `thyroid-installment-2-${application.id}`,
      to: application.email,
      subject: 'Segundo y último pago · Método BASE Tiroides',
      html: `<div style="max-width:600px;margin:auto;padding:32px;background:#16122b;color:#fff;font-family:Arial,sans-serif"><p style="color:#fcee21;font-weight:700">WELLNESSREAL</p><h1 style="font-size:24px">Segundo y último pago</h1><p style="color:#d5d0df;line-height:1.7">Hola ${escapeHtml(application.nombre)}. Han pasado 30 días desde el primer pago de tu plaza. Este es el enlace para completar el segundo y último pago de ${THYROID_PROGRAM.installmentPrice} €.</p><a href="${session.url}" style="display:inline-block;margin-top:16px;padding:15px 24px;border-radius:10px;background:#fcee21;color:#16122b;text-decoration:none;font-weight:700">Completar último pago</a><p style="margin-top:24px;color:#8f889e;font-size:12px">No se ha creado ninguna suscripción ni habrá cobros posteriores.</p></div>`,
    })
  } catch (error) {
    // Nunca repetir un envío ambiguo: conservar la reserva para conciliación.
    if (error instanceof EmailDeliveryError && error.status === 429) {
      await mutateApplication(application.id, (current) =>
        current.notas?.includes(claim) ? { notas: current.notas.replace(claim, '').trim() } : null
      )
    }
    throw error
  }
  const result = await mutateApplication(application.id, (current) =>
    current.notas?.includes(claim) ? { notas: current.notas.replace(claim, SECOND_SENT_MARKER) } : null
  )
  if (!result.notas?.includes(SECOND_SENT_MARKER))
    throw new Error('[ThyroidInstallments:confirm] Revisar envío')
  return true
}
