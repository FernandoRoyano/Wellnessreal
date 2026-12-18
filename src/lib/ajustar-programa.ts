// ============================================================
//  Método BASE · Motor de ajuste quirúrgico (compartido)
//  Toma lo que el cliente reporta y progresa el plan vigente SIN
//  empezar de cero. Lo usan el admin (Fernando ajusta a mano) y
//  el check-in de progreso del cliente (cada 4 semanas).
// ============================================================

import { anthropic, MODELO_IA } from '@/lib/anthropic'
import { supabase } from '@/lib/supabase'
import { METODO_BASE_KB } from '@/lib/metodo-base-kb'
import { AJUSTE_JSON_SCHEMA } from '@/lib/programa-schema'
import { parseAdjustmentOutput } from '@/lib/program-output'
import { saveProgramVersion } from '@/lib/save-program-version'
import { construirContextoCliente } from '@/lib/cliente-memoria'
import { queueProgramReview } from '@/lib/thyroid-lifecycle'

export interface ResultadoAjuste {
  programa_id: string
  version: number
  resumen_cambios: string[]
}

export class SinPlanVigenteError extends Error {}

// Genera una versión nueva del plan a partir de lo reportado.
// entregarYa=true la marca como revisada (entrega instantánea, tier 'auto').
export async function generarAjuste({
  cliente_id,
  cambio,
  semana,
  entregarYa = false,
}: {
  cliente_id: string
  cambio: string
  semana?: number
  entregarYa?: boolean
}): Promise<ResultadoAjuste> {
  // --- 1) Registrar lo reportado ---
  const { error: reportError } = await supabase.from('eventos_cliente').insert({
    cliente_id,
    semana: semana ?? null,
    tipo: 'cambio_reportado',
    contenido: { texto: cambio.trim() },
  })
  if (reportError) throw new Error('[Program:adjust] No se pudo registrar el cambio')

  // --- 2) Reconstruir la memoria del cliente ---
  const ctx = await construirContextoCliente(cliente_id)
  if (!ctx.programaVigente) {
    throw new SinPlanVigenteError('Este cliente no tiene un plan vigente que ajustar.')
  }

  // --- 3) Pedir el ajuste quirúrgico ---
  const mensaje = `
Vas a AJUSTAR el plan vigente de este cliente. NO empieces de cero: parte del plan actual y
cámbialo SOLO en lo necesario para responder a lo que ha reportado. Mantén todo lo que funciona,
conserva la continuidad de la progresión y respeta sus lesiones, material, días y preferencias.

${ctx.texto}

LO QUE EL CLIENTE HA REPORTADO AHORA${semana ? ` (semana ${semana})` : ''}:
"${cambio.trim()}"

PLAN VIGENTE ACTUAL (versión ${ctx.programaVigente.version}), en JSON:
${JSON.stringify(ctx.programaVigente.programa)}

Devuelve el plan COMPLETO ya actualizado (no un diff) llamando a la herramienta 'entregar_ajuste',
junto con 'resumen_cambios': una lista breve de qué has cambiado y por qué, en tú, con el tono WellnessReal.
`.trim()

  const respuesta = await anthropic.messages.create({
    model: MODELO_IA,
    max_tokens: 8000,
    system: [{ type: 'text', text: METODO_BASE_KB, cache_control: { type: 'ephemeral' } }],
    tools: [
      {
        name: 'entregar_ajuste',
        description: 'Entrega el plan completo ya ajustado + el resumen de cambios.',
        input_schema: AJUSTE_JSON_SCHEMA as never,
      },
    ],
    tool_choice: { type: 'tool', name: 'entregar_ajuste' },
    messages: [{ role: 'user', content: mensaje }],
  })

  const bloque = respuesta.content.find((c) => c.type === 'tool_use')
  if (!bloque || bloque.type !== 'tool_use' || bloque.name !== 'entregar_ajuste' || respuesta.stop_reason !== 'tool_use') {
    throw new Error('La IA no devolvió el ajuste en el formato esperado.')
  }
  const { programa, resumen_cambios } = parseAdjustmentOutput(bloque.input)
  programa.vision_12_semanas ??= ctx.programaVigente.programa.vision_12_semanas
  const guardado = await saveProgramVersion({
    client: cliente_id, expected: ctx.programaVigente.id, program: programa,
    origin: 'ajuste', model: MODELO_IA, reviewed: entregarYa, week: semana,
    meta: {
      notify_review: !entregarYa,
      input_tokens: respuesta.usage?.input_tokens,
      output_tokens: respuesta.usage?.output_tokens,
      cache_read: respuesta.usage?.cache_read_input_tokens,
      resumen_cambios,
    },
  })

  if (!entregarYa) {
    try { await queueProgramReview(guardado.id) } catch {
      console.error('[ProgramAdjustment:review] Aviso pendiente de reintento', { programId: guardado.id })
    }
  }
  return { programa_id: guardado.id, version: guardado.version, resumen_cambios }
}
