import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import { z } from 'zod'

function load(name, deps = {}) {
  const { outputText } = ts.transpileModule(fs.readFileSync(`src/lib/${name}.ts`, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  })
  const exports = {}
  vm.runInNewContext(outputText, { exports, require: key => deps[key] })
  return exports
}
const { parseProgramOutput, parseAdjustmentOutput } = load('program-output', { zod: { z } })
const { getThyroidBaseProgram } = load('metodo-tiroides-template', {
  '@/lib/metodo-tiroides': load('metodo-tiroides', { 'lucide-react': {} }),
})

test('acepta la plantilla BASE y reserva la hoja de ruta al servidor', () => {
  const programa = getThyroidBaseProgram()
  const result = parseProgramOutput(programa)
  assert.equal(result.entrenamiento.dias.length, 3)
  assert.equal(result.vision_12_semanas, undefined)
  assert.equal(parseAdjustmentOutput({ programa, resumen_cambios: ['Cambio'] }).resumen_cambios[0], 'Cambio')
})

test('descarta programas incompletos, vacíos o desproporcionados en generación y ajuste', () => {
  for (const change of [
    p => { delete p.nutricion },
    p => { p.entrenamiento.dias = [] },
    p => { p.entrenamiento.dias[0].ejercicios = [] },
    p => { p.entrenamiento.dias[0].ejercicios[0].nombre = '  ' },
    p => { p.mensaje_bienvenida = 'x'.repeat(4001) },
  ]) {
    const programa = getThyroidBaseProgram()
    change(programa)
    assert.throws(() => parseProgramOutput(programa), /Programa incompleto/)
    assert.throws(() => parseAdjustmentOutput({ programa, resumen_cambios: ['Cambio'] }), /Ajuste incompleto/)
  }
  assert.throws(() => parseAdjustmentOutput({ programa: getThyroidBaseProgram(), resumen_cambios: [] }))
})
