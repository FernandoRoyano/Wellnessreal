import { z } from 'zod'
import type { Ajuste, Programa } from '@/lib/programa-schema'

const text = z.string().trim().min(1).max(4000)
const list = z.array(text).max(50)
const exercise = z.object({
  nombre: text, series_reps: text, rir: text, alternativa: text,
  nota: z.string().max(4000).optional(),
})

// La hoja de ruta la proporciona el servidor, no el modelo.
const program: z.ZodType<Programa> = z.object({
  mensaje_bienvenida: text,
  punto_partida: z.object({
    objetivo_principal: text, objetivos_secundarios: list, donde_entrena: text,
    dias_tiempo: text, consideraciones: text,
  }),
  entrenamiento: z.object({
    introduccion: text, regla_rir: text, progresion: text, calentamiento: list,
    dias: z.array(z.object({
      nombre: text, ejercicios: z.array(exercise).min(1).max(30),
    })).min(1).max(7),
    vuelta_calma: list,
  }),
  nutricion: z.object({
    introduccion: text, reglas: list.min(1), dia_tipo: list.min(1), notas: z.string().max(4000),
  }),
  seguimiento: z.object({ introduccion: text, que_registrar: list.min(1) }),
})

const adjustment: z.ZodType<Ajuste> = z.object({ resumen_cambios: list.min(1), programa: program })

export function parseProgramOutput(input: unknown): Programa {
  const result = program.safeParse(input)
  if (!result.success) throw new Error('[Program:generate] Programa incompleto o inválido')
  return result.data
}

export function parseAdjustmentOutput(input: unknown): Ajuste {
  const result = adjustment.safeParse(input)
  if (!result.success) throw new Error('[Program:adjust] Ajuste incompleto o inválido')
  return result.data
}
