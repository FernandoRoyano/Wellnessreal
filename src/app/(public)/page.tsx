import Image from 'next/image'
import Link from 'next/link'
import { ArrowDown, ArrowRight, ArrowUpRight } from 'lucide-react'
import Container from '@/components/common/Container'
import { CommunityLink } from '@/components/comunidad/CommunityLink'
import JsonLd, { localBusinessSchema, webSiteSchema, personSchema } from '@/components/seo/JsonLd'
import { getPostSummaries } from '@/lib/db/posts'
import { getBlogPartner } from '@/lib/blog-partners'
import { THYROID_PROGRAM } from '@/lib/metodo-tiroides'
import { buildMetadata } from '@/lib/seo'
import { planPresets } from '@/lib/validations/proposal'

export const metadata = buildMetadata({
  title: 'Comunidad gratuita de entrenamiento y hábitos | Tiroides',
  description:
    'Aprende con Fernando Royano en la comunidad gratuita para mujeres con hipotiroidismo o Hashimoto: lecciones, recursos y dudas sobre fuerza y hábitos.',
  path: '/',
  keywords: [
    'comunidad gratuita hipotiroidismo',
    'entrenamiento con hipotiroidismo',
    'fuerza y hábitos',
    'Hashimoto entrenamiento',
  ],
})

export const revalidate = 900

const individual = planPresets.personal_12_semanas
const options = [
  {
    name: 'Comunidad gratuita',
    goal: 'Quiero aprender a mi ritmo',
    description: 'Lecciones, recursos descargables y un espacio para plantear dudas generales.',
    price: 'Gratis',
    duration: 'Acceso por email',
    href: '/comunidad/entrar',
  },
  {
    name: THYROID_PROGRAM.name,
    goal: 'Quiero entrenar en grupo',
    description: `Plan de fuerza, seguimiento semanal y dos revisiones individuales en un grupo de ${THYROID_PROGRAM.groupSize}.`,
    price: `${THYROID_PROGRAM.price} €`,
    duration: THYROID_PROGRAM.duration,
    href: '/metodo-tiroides',
  },
  {
    name: 'Entrenamiento individual',
    goal: 'Quiero un plan a medida',
    description: 'Diseño tu entrenamiento según tus horarios, experiencia y material. Lo revisamos cada semana.',
    price: `${individual.price} €`,
    duration: individual.duration,
    href: '/servicios/entrenamiento-online',
  },
]

async function LatestPosts() {
  const { posts } = await getPostSummaries(1, 4).catch(error => {
    console.error('[Home:LatestPosts] No se pudo cargar el blog', error.message)
    return { posts: [] }
  })
  const latest = posts.filter(post => !getBlogPartner(post.slug)).slice(0, 3)
  if (!latest.length) return null
  return (
    <section className="bg-brand-deep py-fluid-lg">
      <Container>
        <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
          <h2 className="headline text-fluid-3xl text-white">Lo último del blog</h2>
          <Link href="/blog" className="inline-flex min-h-11 items-center gap-2 font-semibold text-accent hover:underline">
            Ver todos los artículos <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
        <div className="grid gap-7 md:grid-cols-3">
          {latest.map(post => (
            <Link key={post.id} href={`/blog/${post.slug}`} className="group">
              {post.main_image_url && (
                <div className="relative mb-4 aspect-video overflow-hidden rounded-xl">
                  <Image src={post.main_image_url} alt="" fill sizes="(max-width: 767px) 100vw, 400px" className="object-cover" />
                </div>
              )}
              <h3 className="text-fluid-xl leading-snug text-white group-hover:underline">{post.title}</h3>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  )
}

export default function HomePage() {
  return (
    <>
      <JsonLd data={localBusinessSchema()} />
      <JsonLd data={webSiteSchema()} />
      <JsonLd data={personSchema()} />

      <section className="relative isolate bg-brand-deep text-white">
        <Container>
          <div className="max-w-2xl pt-8 pb-5 sm:py-12 lg:max-w-[54%] lg:py-[clamp(4rem,6vw,6rem)]">
            <p className="flex items-center gap-3 text-sm font-bold tracking-widest uppercase">
              <span className="h-0.5 w-9 bg-accent" /> Comunidad gratuita
            </p>
            <h1 className="headline mt-5 text-[clamp(2rem,11.4vw,4.8rem)] leading-[1.04] lg:text-[clamp(3rem,5.9vw,5.25rem)]">
              Entrena con{' '}
              <span className="relative inline-block text-accent">
                hipotiroidismo.
                <svg aria-hidden="true" viewBox="0 0 430 16" className="absolute top-full left-0 w-full fill-current">
                  <path d="M1 12Q184 -8 427 7Q433 9 425 10Q209 3 6 16Z" />
                </svg>
              </span>
            </h1>
            <p className="mt-7 max-w-[32rem] text-base leading-relaxed text-white/90 sm:text-lg lg:mt-10 lg:max-w-[83%]">
              Una comunidad para mujeres con hipotiroidismo o Hashimoto. Aprende a organizar tus sesiones de fuerza y a ajustar el esfuerzo cuando tengas menos energía.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 lg:mt-8">
              <CommunityLink href="/comunidad/entrar" source="home_hero" className="btn-brand w-full px-4 text-fluid-base sm:w-auto sm:px-6">
                Entrar gratis a la comunidad <ArrowRight size={18} aria-hidden="true" />
              </CommunityLink>
              <a href="#aprender" className="inline-flex min-h-11 w-full items-center justify-center gap-2 text-sm font-semibold hover:underline sm:w-auto">
                Ver qué hay dentro <ArrowDown size={16} aria-hidden="true" />
              </a>
            </div>
            <Link href="/sobre-mi" className="mt-3 inline-flex items-center gap-3 lg:mt-10">
              <Image src="/images/fernando-royano-avatar.webp" alt="" width={60} height={60} className="size-13 rounded-full object-cover object-top" />
              <span className="text-sm leading-relaxed text-muted">
                <strong className="block text-base text-white">Fernando Royano <ArrowUpRight size={16} className="inline" aria-hidden="true" /></strong>
                Entrenador · 14 años de experiencia
              </span>
            </Link>
          </div>
        </Container>
        <div className="relative aspect-video lg:absolute lg:inset-y-0 lg:right-0 lg:-z-10 lg:aspect-auto lg:w-[58%]">
          <Image src="/community/editorial/progresion-fuerza.webp" alt="Mujer preparando sus mancuernas para entrenar en casa"
            fill preload sizes="(max-width: 1023px) 100vw, 58vw"
            className="object-cover object-[51%_center] lg:[mask-image:linear-gradient(to_right,transparent,black_39%)]" />
        </div>
      </section>

      <section id="comunidad" className="scroll-mt-24 bg-paper py-fluid-lg text-brand-ink">
        <Container>
          <div id="aprender" className="grid scroll-mt-28 items-center gap-8 lg:grid-cols-2 lg:gap-16">
            <div>
              <p className="text-sm font-bold uppercase tracking-widest text-brand-violet">Dentro de la comunidad</p>
              <h2 className="headline mt-4 text-fluid-4xl leading-[1.07]">Tu primera semana de fuerza</h2>
              <p className="mt-5 text-fluid-lg leading-relaxed">
                Empieza con una lección, reserva dos huecos en tu agenda y comparte tus dudas con otras mujeres.
              </p>
              <figure className="mt-6 border-l-2 border-brand-violet/50 pl-5">
                <blockquote className="text-base leading-relaxed">
                  «Entrenar fuerza no significa empezar con barras enormes ni terminar agotada. Significa enseñar a tu cuerpo a producir fuerza con movimientos que puedas controlar.»
                </blockquote>
                <figcaption>
                  <CommunityLink href="/comunidad/entrar?next=/comunidad/entrena-organizate/por-que-empezar-con-fuerza" source="home_lesson_preview"
                    className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-brand-violet hover:underline">
                    Leer «Por qué empezar con fuerza» <ArrowRight size={16} aria-hidden="true" />
                  </CommunityLink>
                </figcaption>
              </figure>
            </div>
            <figure>
              <Image src="/community/editorial/planificador-vista.webp" alt="Vista del PDF con dos sesiones, una alternativa breve y una tabla para organizar comidas"
                width={1191} height={820} sizes="(max-width: 1023px) 100vw, 576px" className="w-full rounded-xl shadow-lg" />
              <figcaption className="mt-3 text-sm leading-relaxed">
                <CommunityLink href="/comunidad/entrar?next=%2Fcomunidad%23recursos" source="home_resource"
                  className="inline-flex min-h-11 items-center gap-2 font-bold text-brand-violet hover:underline">
                  Acceder al planificador semanal <ArrowRight size={16} aria-hidden="true" />
                </CommunityLink>
                <p>Confirma tu email para acceder gratis a las lecciones y los recursos.</p>
              </figcaption>
            </figure>
          </div>
        </Container>
      </section>

      <section className="scroll-mt-24 bg-brand-dusk py-fluid-lg text-white" id="opciones">
        <Container>
          <h2 className="headline mb-8 text-fluid-4xl leading-[1.07]">¿Qué opción encaja contigo?</h2>
          <ul className="divide-y divide-white/20 border-y border-white/20">
            {options.map(option => {
              const content = (
                <>
                  <div>
                    <p className="mb-2 text-sm text-muted">{option.goal}</p>
                    <h3 className="text-fluid-xl leading-tight group-hover:underline">{option.name}</h3>
                  </div>
                  <p className="max-w-lg leading-relaxed text-white/85">{option.description}</p>
                  <p className="flex items-center gap-3 md:block md:text-right">
                    <strong className="text-xl">{option.price}</strong>
                    <span className="text-sm text-muted md:block">{option.duration}</span>
                  </p>
                  <ArrowUpRight className="absolute top-6 right-0 text-accent md:static" aria-hidden="true" />
                </>
              )
              const style = 'group relative grid items-center gap-3 py-6 pr-7 md:grid-cols-[1fr_1.4fr_auto_auto] md:gap-7 md:pr-0'
              return (
                <li key={option.href}>
                  {option.href === '/comunidad/entrar'
                    ? <CommunityLink href={option.href} source="home_benefits" className={style}>{content}</CommunityLink>
                    : <Link href={option.href} className={style}>{content}</Link>}
                </li>
              )
            })}
          </ul>
          <p className="mt-6 text-base leading-relaxed text-muted">
            También puedes empezar con el <Link href="/tiroides" className="text-white underline underline-offset-4">test de hábitos</Link> o la <Link href="/recurso-gratis" className="text-white underline underline-offset-4">guía de fuerza</Link>. Son recursos educativos y no sustituyen la atención sanitaria.
          </p>
        </Container>
      </section>

      <LatestPosts />
      <section className="bg-paper py-fluid-lg text-brand-deep">
        <Container className="flex flex-wrap items-center justify-between gap-6">
          <h2 className="headline text-fluid-3xl">Empieza a tu ritmo.</h2>
          <CommunityLink href="/comunidad/entrar" source="home_final" className="inline-flex min-h-14 items-center justify-center gap-3 rounded-full bg-brand-deep px-6 py-3 text-center font-bold text-white hover:bg-brand-violet">
            Entrar gratis a la comunidad <ArrowRight size={18} aria-hidden="true" />
          </CommunityLink>
        </Container>
      </section>
    </>
  )
}
