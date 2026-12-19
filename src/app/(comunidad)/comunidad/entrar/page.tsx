import type { Metadata } from 'next'
import Image from 'next/image'
import { redirect } from 'next/navigation'
import { BookOpen, Download, MessageCircle } from 'lucide-react'
import { getSessionMember } from '@/lib/db/comunidad'
import { supabaseConfigStatus } from '@/lib/supabase-env'
import { EntrarForm } from './EntrarForm'
import styles from './entrar.module.css'
import { safeInternalPath } from '@/lib/safe-redirect'
import { fatigueLesson } from '@/lib/community-entry'

export const metadata: Metadata = {
  title: 'Entrar · Comunidad Tiroides',
  description: 'Accede a la comunidad gratuita de tiroides de WellnessReal con tu email.',
  robots: { index: false, follow: false },
}

const ERROR_MESSAGES: Record<string, string> = {
  missing_code: 'El enlace no es válido o está incompleto. Pide uno nuevo.',
  auth: 'El enlace ha caducado o ya se ha usado. Pide uno nuevo.',
  callback: 'Algo falló al confirmar el acceso. Inténtalo de nuevo en un momento.',
}

export default async function EntrarPage({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const { error, next: destination } = await searchParams
  const next = safeInternalPath(destination, '/comunidad')
  const lesson = next === fatigueLesson
  const member = await getSessionMember()
  if (member) redirect(next)

  const errorMessage = error ? (ERROR_MESSAGES[error] ?? ERROR_MESSAGES.callback) : undefined
  const cfg = supabaseConfigStatus()

  return (
    <main className={styles.page}>
      <section className={styles.story} aria-label="Comunidad Tiroides WellnessReal">
        <div className={styles.storyInner}>
          <Image src="/images/logos/WR_AUX_normal_bg.png" alt="WellnessReal" width={4167} height={507} priority className={styles.logo} />
          <div className={styles.copy}>
            <p>Comunidad gratuita · Tiroides</p>
            <h1>{lesson ? <>¿Entreno hoy<br /><span>si estoy cansada?</span></> : <>Entrenar con<br /><span>hipotiroidismo</span></>}</h1>
            <p className={styles.lead}>{lesson
              ? 'Si tienes hipotiroidismo o Hashimoto, esta lección te ayuda a decidir cuándo seguir con tu sesión de fuerza, acortarla o descansar.'
              : 'Aprende a organizar dos días de fuerza, adaptar el entrenamiento cuando tienes menos energía y preparar tus preguntas sobre hipotiroidismo o Hashimoto.'}</p>
            <div className={styles.example}>
              <strong>{lesson ? 'Un ejemplo para hoy' : 'Una idea para esta semana'}</strong>
              {lesson ? <><p>Si solo notas algo de cansancio y te encuentras bien, calienta suave de 5 a 10 minutos. Si te mueves con comodidad pero sigues baja de energía, prueba una serie en lugar de dos por ejercicio.</p>
                <p>Ante mareo, dolor preocupante o agotamiento inusual, para y busca orientación sanitaria.</p></> :
                <p>Reserva dos huecos en tu agenda. Para el día que tengas menos tiempo, deja preparados dos ejercicios que ya conozcas. Dentro encontrarás un planificador para organizarlo.</p>}
            </div>
            <a href="#community-access" className={styles.quickAccess}>Ir al acceso gratuito</a>
          </div>

          <div className={styles.features}>
            <div><BookOpen size={18} /><span><strong>Entender</strong><small>Lecciones paso a paso y con fuentes.</small></span></div>
            <div><Download size={18} /><span><strong>Aplicar</strong><small>Recursos que puedes descargar y usar.</small></span></div>
            <div><MessageCircle size={18} /><span><strong>Compartir</strong><small>Preguntas y apoyo sin juicios.</small></span></div>
          </div>
        </div>
      </section>

      <section id="community-access" className={styles.access}>
        <div className={styles.mobileLogo}><Image src="/images/logos/WR_AUX_normal_bg.png" alt="WellnessReal" width={4167} height={507} priority /></div>
        <div className={styles.accessInner}>
          <p className={styles.kicker}>Acceso gratuito · Sin contraseña</p>
          <h2>{lesson ? 'Abre la lección' : 'Entra en la comunidad'}</h2>
          <p className={styles.intro}>{lesson ? 'Confirma el enlace que recibirás para ir a «Entrenar cuando estás cansada».' : 'Recibe por correo tu enlace a las lecciones, el planificador y el foro.'} Si ya eres miembro, usa tu correo habitual.</p>
          {cfg.ok ? <EntrarForm errorMessage={errorMessage} next={next} /> : <ConfigError missing={cfg.missing} />}
          <p className={styles.formNote}>Tu email se utiliza para darte acceso. La suscripción a ideas y ofertas por correo se elige por separado dentro de la comunidad. <a href="/privacidad">Privacidad</a>.</p>
          <ol className={styles.steps} aria-label="Cómo funciona el acceso">
            <li><span>1</span><p>Escribe tu email</p></li>
            <li><span>2</span><p>Abre el enlace que recibirás</p></li>
            <li><span>3</span><p>Confirma y entra</p></li>
          </ol>
          <p className={styles.formNote}>Puedes leer sin participar en el foro. Método BASE Tiroides es un programa de pago independiente.</p>
        </div>
      </section>
    </main>
  )
}

function ConfigError({ missing }: { missing: string[] }) {
  return <div className={styles.configError}><h2>Configuración pendiente</h2><p>Falta configurar el acceso en el servidor:</p><ul>{missing.map(item => <li key={item}><code>{item}</code></li>)}</ul></div>
}
