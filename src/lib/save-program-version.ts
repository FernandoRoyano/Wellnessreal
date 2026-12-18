import { supabase } from '@/lib/supabase'
import type { Programa } from '@/lib/programa-schema'

type VersionInput = {
  client: string
  expected: string | null
  program: Programa
  model: string
  meta: Record<string, unknown>
} & (
  | { origin: 'ajuste'; reviewed: boolean; week?: number }
  | { origin: 'generacion' | 'plantilla-tiroides' | 'plantilla-tiroides-manual'; onboarding: string }
)

export async function saveProgramVersion(input: VersionInput) {
  const { data, error } = await supabase.rpc('save_program_version', {
    p_client: input.client,
    p_expected: input.expected,
    p_origin: input.origin,
    p_model: input.model,
    p_program: input.program,
    p_meta: input.meta,
    p_onboarding: input.origin === 'ajuste' ? null : input.onboarding,
    p_reviewed: input.origin === 'ajuste' && input.reviewed,
    p_week: input.origin === 'ajuste' ? input.week ?? null : null,
  }).single<{ id: string; version: number }>()
  if (error || !data) throw new Error(`[Program:save] No se pudo guardar la versión (${error?.code ?? 'empty'})`)
  return data
}
