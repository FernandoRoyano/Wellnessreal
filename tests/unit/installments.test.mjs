import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import { randomUUID } from 'node:crypto'

const source = ts.transpileModule(fs.readFileSync('src/app/api/cron/thyroid-installments/route.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText
const due = '[payment:installments:1]\n[payment:first_paid_at:2020-01-01T00:00:00Z]'
class EmailDeliveryError extends Error { status = 429 }

function fixture(notes, send = async () => {}) {
  const rows = notes.map((notas, i) => ({ id: i + 1, nombre: 'Test', email: 'test@example.com', estado: 'pagada', notas }))
  const mails = [], receipts = []
  const deps = {
    'next/server': { NextResponse: Response },
    '@/lib/thyroid-lifecycle': { processThyroidLifecycle: async () => ({ sent: 0, errors: 0 }) },
    '@/lib/metodo-tiroides': { THYROID_PROGRAM: { installmentPrice: 1 } },
    '@/lib/stripe': { getStripe: () => ({ checkout: { sessions: { create: async () => ({ url: 'https://example.com' }) } } }) },
    '@/lib/email': { EmailDeliveryError, sendEmail: async mail => { mails.push(mail); await send() } },
    '@/lib/asesoria-notes': { mutateApplication: async (id, change) => {
      const row = rows[id - 1]
      return { ...Object.assign(row, change(row)) }
    } },
    '@/lib/supabase': { supabase: { from: table => ({
      select() { return this }, eq() { return this }, like() { return this }, not() { return this }, order() { return this },
      limit(n) { this.n = n; return this },
      gt(key, id) { this.after = id; return this },
      get data() { return table === 'thyroid_payments' ? receipts : rows.filter(r => r.id > (this.after ?? 0)).slice(0, this.n) },
    }) } },
  }
  const exports = {}
  vm.runInNewContext(source, { exports, require: name => deps[name], crypto: { randomUUID },
    process: { env: { CRON_SECRET: 'test' } }, console: { error() {} } })
  return { rows, mails, receipts, run: () => exports.GET({ headers: new Headers({ authorization: 'Bearer test' }) }) }
}

test('si Stripe ya confirmó la segunda cuota se omite el correo aunque las notas estén desactualizadas', async () => {
  const f = fixture([due])
  f.receipts.push({ installment: 2 })
  assert.equal((await f.run()).status, 200)
  assert.equal(f.mails.length, 0)
})

test('el recordatorio alcanza la segunda página y omite fechas inválidas, cuotas pagadas y ya avisadas', async () => {
  const f = fixture([...Array(100).fill(due.replace('2020', '2099')), due.replace('2020', 'oops'),
    due + '[payment:installments:2]', due + '[payment:installments:2_sent]', due])
  assert.equal((await f.run()).status, 200)
  assert.equal(f.mails.length, 1)
  assert.match(f.rows.at(-1).notas, /2_sent/)
})

test('dos ejecuciones concurrentes solo envían un correo', async () => {
  const f = fixture([due])
  await Promise.all([f.run(), f.run()])
  assert.equal(f.mails.length, 1)
})

test('un envío ambiguo queda reservado y no bloquea la siguiente solicitud', async () => {
  const f = fixture([due, due], async () => { if (f.mails.length === 1) throw Error('timeout') })
  assert.equal((await f.run()).status, 500)
  await f.run()
  assert.equal(f.mails.length, 2)
  assert.match(f.rows[0].notas, /2_sending/)
  assert.match(f.rows[1].notas, /2_sent/)
})

test('un rechazo 429 permite volver a intentar la entrega', async () => {
  const f = fixture([due], async () => { if (f.mails.length === 1) throw new EmailDeliveryError() })
  assert.equal((await f.run()).status, 500)
  assert.equal((await f.run()).status, 200)
  assert.equal(f.mails.length, 2)
  assert.match(f.rows[0].notas, /2_sent/)
})
