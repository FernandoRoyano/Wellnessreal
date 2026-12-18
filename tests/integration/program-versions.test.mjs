import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFile, execFileSync } from 'node:child_process'
import { promisify } from 'node:util'
import { randomUUID } from 'node:crypto'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'node:net'

const exec = promisify(execFile)
const binary = name => join(process.env.PG_BIN ?? '', process.platform === 'win32' ? `${name}.exe` : name)

test('PostgreSQL aislado: permisos, rollback, concurrencia y restauración de programas', async t => {
  const root = await mkdtemp(join(tmpdir(), 'wr-programs-'))
  const dir = join(root, 'pg')
  const password = randomUUID()
  const passwordFile = join(root, 'password')
  await writeFile(passwordFile, password + '\n', { mode: 0o600 })
  const socket = createServer()
  await new Promise((resolve, reject) => socket.once('error', reject).listen(0, '127.0.0.1', resolve))
  const port = String(socket.address().port)
  await new Promise(resolve => socket.close(resolve))
  const env = { ...process.env, PGHOST: '127.0.0.1', PGPORT: port, PGUSER: 'postgres',
    PGPASSWORD: password, PGDATABASE: 'postgres', PGCLIENTENCODING: 'UTF8', LC_ALL: 'C' }
  const run = (name, ...args) => exec(binary(name), args, { env, windowsHide: true })
  let started = false
  t.after(async () => {
    if (started) await run('pg_ctl', '-D', dir, '-m', 'fast', '-w', 'stop')
    await rm(root, { recursive: true, force: true })
  })
  await run('initdb', '-D', dir, '-U', 'postgres', '-A', 'scram-sha-256', '--pwfile', passwordFile,
    '--locale=C', '--encoding=UTF8', '--no-sync')
  // Sin tuberías heredadas: en Windows el servidor las mantendría abiertas.
  execFileSync(binary('pg_ctl'), ['-D', dir, '-l', join(root, 'postgres.log'), '-o',
    `-h 127.0.0.1 -p ${port} ${process.platform === 'win32' ? '' : `-k "${root}"`}`, '-w', 'start'],
  { stdio: 'ignore', env, windowsHide: true })
  started = true
  const sql = async (statement, db = 'postgres') =>
    (await run('psql', '-XqAt', '-d', db, '-v', 'ON_ERROR_STOP=1', '-c', statement)).stdout.trim()
  await sql(`create role anon; create role authenticated; create role service_role bypassrls;
    create table member_profiles (id uuid primary key)`)
  for (const migration of ['20260619_onboarding_ia', '20260720_asesoria_grupal', '20261218_program_versions']) {
    await run('psql', '-Xq', '-v', 'ON_ERROR_STOP=1', '-f', `supabase/migrations/${migration}.sql`)
  }
  await sql('grant select,insert,update on all tables in schema public to service_role; grant select on all tables in schema public to anon, authenticated')
  await run('psql', '-Xq', '-v', 'ON_ERROR_STOP=1', '-f', 'supabase/migrations/20261219_thyroid_payments.sql')
  const application = randomUUID()
  await sql(`insert into asesoria_solicitudes(id,nombre,email) values ('${application}','Test','test@example.com')`)
  const receipt = `set role service_role; insert into thyroid_payments
    (session_id,event_id,application_id,installment,amount_cents,currency,paid_at)
    values ('cs_test','evt_test','${application}',1,10000,'eur',now()) on conflict (session_id) do nothing`
  await sql(receipt)
  await sql(receipt)
  assert.equal(await sql('select count(*) from thyroid_payments'), '1')
  assert.equal(await sql("select has_table_privilege('service_role','thyroid_payments','UPDATE,DELETE')"), 'f')
  const onboarding = randomUUID()
  const client = randomUUID()
  await sql(`insert into onboarding_respuestas(id,nombre,email,objetivo_principal) values ('${onboarding}','Test','test@example.com','Test');
    insert into cliente_perfil(id,nombre,email,onboarding_id) values ('${client}','Test','test@example.com','${onboarding}')`)
  const generate = `select id from save_program_version('${client}', null, '{}','generacion','test','{}','${onboarding}',false,1)`
  const original = await sql(`set role service_role; ${generate}`)
  assert.equal(await sql('select estado from onboarding_respuestas'), 'generado')
  for (const role of ['anon', 'authenticated']) {
    assert.equal(await sql(`select has_table_privilege('${role}','thyroid_payments','SELECT,INSERT,UPDATE,DELETE')`), 'f')
    assert.equal(await sql(`set role ${role}; select count(*) from programas_generados`), '0')
    assert.equal(await sql(`select has_function_privilege('${role}', 'save_program_version(uuid,uuid,jsonb,text,text,jsonb,uuid,boolean,integer)', 'execute')`), 'f')
  }
  const adjust = payload => `set role service_role; select version from save_program_version('${client}',
    '${original}', ${payload}, 'ajuste', 'test', '{}', null, true, 4)`
  await assert.rejects(sql(adjust('null')), /not-null|not null|no nulo/i)
  assert.equal(await sql('select id from programas_generados where vigente'), original)
  const results = await Promise.allSettled([sql(adjust("'{}'")), sql(adjust("'{}'"))])
  assert.deepEqual(results.filter(r => r.status === 'fulfilled').map(r => r.value), ['2'])
  assert.match(results.find(r => r.status === 'rejected').reason.message, /Stale program/)
  const check = `select count(*), count(*) filter(where vigente), max(version) filter(where vigente),
    (select semana_actual from cliente_perfil), (select count(*) from eventos_cliente) from programas_generados`
  assert.equal(await sql(check), '2|1|2|4|2')
  const dump = join(root, 'backup.dump')
  await run('pg_dump', '-Fc', '-f', dump, 'postgres')
  await sql('create database restored')
  await run('pg_restore', '--exit-on-error', '-d', 'restored', dump)
  assert.equal(await sql(check, 'restored'), '2|1|2|4|2')
  assert.equal(await sql('select count(*) from thyroid_payments', 'restored'), '1')
})
