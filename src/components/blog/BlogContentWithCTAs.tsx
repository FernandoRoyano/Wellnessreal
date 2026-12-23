'use client'
import { CommunityLink } from '@/components/comunidad/CommunityLink'
import { fatigueEntry } from '@/lib/community-entry'

import Link from 'next/link'
import { trackBlogCtaClick } from '@/lib/analytics'
import { sectionTitle, splitBlogSections } from '@/lib/blog-content'
import { attributeArticleLinks, withArticleSource } from '@/lib/article-attribution'

interface Props {
  content: string
  /** Artículos de la categoría tiroides funnelizan a su guía + comunidad, no al embudo general. */
  isThyroid?: boolean
  sourceSlug?: string
  showCtas?: boolean
}

const weeklyQuestions: Record<string, string> = {
  'levotiroxina-y-ejercicio': '¿Entrenas antes o después de desayunar?',
  'mejor-ejercicio-hipotiroidismo': '¿Cómo encajan la fuerza y el cardio en tu semana?',
  'rutina-fuerza-casa-hipotiroidismo': '¿Qué dos días podrías entrenar en casa?',
}

function GuideCtaBanner({ isThyroid, sourceSlug }: { isThyroid?: boolean; sourceSlug: string }) {
  const offerLesson = isThyroid && ['hashimoto-entrenamiento-fuerza', 'cansancio-e-hipotiroidismo'].includes(sourceSlug)
  const cfg = offerLesson
    ? {
        eyebrow: 'Lección gratuita · Comunidad Tiroides',
        title: '¿Cómo adaptarías la sesión de hoy?',
        desc: 'Con un ejemplo de fuerza, aprende cuándo mantener la sesión, acortarla o descansar. Accede con tu correo.',
        href: fatigueEntry,
      }
    : isThyroid
    ? {
        eyebrow: 'Comunidad gratuita',
        title: weeklyQuestions[sourceSlug] ?? '¿Qué puedes hacer esta semana?',
        desc: 'Usa el planificador de la comunidad para elegir cuándo entrenar y anotar una alternativa. Recibe el enlace de acceso por email, sin contraseña.',
        href: '/comunidad/entrar',
      }
    : {
        eyebrow: 'Recurso gratuito',
        title: '¿Quieres aplicar esto a tu caso real?',
        desc: 'Descarga la guía gratuita: “Fuerza para la vida real”.',
        href: '/recurso-gratis#formulario',
      }
  return (
    <div className="my-10 rounded-xl border border-white/15 bg-brand-dusk p-5 md:p-7">
      <div className="flex flex-col sm:flex-row items-center gap-4">
        <div className="flex-1">
          <p className="text-xs font-bold uppercase tracking-widest mb-1 text-accent">
            {cfg.eyebrow}
          </p>
          <h3 className="text-lg font-bold text-white mb-1">{cfg.title}</h3>
          <p className="text-sm text-gray-400">{cfg.desc}</p>
        </div>
        {isThyroid ? <CommunityLink href={cfg.href} source={offerLesson ? 'blog_inline_lesson' : 'blog_inline'} className="btn-brand flex-shrink-0 px-6 py-3 text-sm">{offerLesson ? 'Ver la lección gratis' : 'Entrar en la comunidad gratis'}</CommunityLink> : <Link
          href={withArticleSource(cfg.href, sourceSlug)}
          onClick={() => trackBlogCtaClick(sourceSlug, cfg.href, 'inline')}
          className="flex-shrink-0 px-6 py-3 rounded-lg font-bold text-sm transition hover:scale-105"
          style={{ backgroundColor: '#FCEE21', color: '#16122B' }}
        >
          Descargar gratis
        </Link>}
      </div>
    </div>
  )
}

/** Segundo CTA (~70%): comunidad como entrada; BASE como continuación contextual. */
function SecondCtaBanner({ isThyroid, sourceSlug }: { isThyroid?: boolean; sourceSlug: string }) {
  const cfg = isThyroid
    ? {
        eyebrow: 'Siguiente paso opcional · De pago',
        title: '¿Quieres convertirlo en un plan para tu semana?',
        desc: 'Conoce Método BASE Tiroides: 12 semanas de fuerza, organización y seguimiento.',
        href: '/metodo-tiroides',
        cta: 'Ver el programa',
        track: 'blog_inline_metodo_tiroides',
      }
    : {
        eyebrow: 'Comunidad gratuita · Tiroides',
        title: '¿Convives con hipotiroidismo o Hashimoto?',
        desc: 'Tenemos un espacio para mujeres que quieren aprender sobre fuerza y hábitos: lecciones, recursos y dudas generales, a tu ritmo.',
        href: '/comunidad/entrar',
        cta: 'Entrar gratis',
      }
  return (
    <div className="my-10 p-6 md:p-8 rounded-xl" style={{ backgroundColor: '#1a1535', border: '2px solid #662D91' }}>
      <div className="flex flex-col sm:flex-row items-center gap-4">
        <div className="flex-1">
          <p className="text-xs font-bold uppercase tracking-widest mb-1" style={{ color: '#FCEE21' }}>
            {cfg.eyebrow}
          </p>
          <h3 className="text-lg font-bold text-white mb-1">{cfg.title}</h3>
          <p className="text-sm text-gray-400">{cfg.desc}</p>
        </div>
        {isThyroid ? <Link
          href={withArticleSource(cfg.href, sourceSlug)}
          onClick={() => trackBlogCtaClick(sourceSlug, cfg.href, 'inline')}
          className="flex-shrink-0 px-6 py-3 rounded-lg font-bold text-sm transition hover:scale-105 border-2 border-[#FCEE21] text-[#FCEE21] hover:bg-[#FCEE21] hover:text-[#16122B]"
        >
          {cfg.cta}
        </Link> : <CommunityLink
          href={withArticleSource(cfg.href, sourceSlug)}
          source="blog_inline_community"
          onClick={() => trackBlogCtaClick(sourceSlug, cfg.href, 'inline')}
          className="btn-brand flex-shrink-0 px-6 py-3 text-sm"
        >{cfg.cta}</CommunityLink>}
      </div>
    </div>
  )
}

export default function BlogContentWithCTAs({ content, isThyroid, sourceSlug = 'unknown', showCtas = true }: Props) {
  // Las tablas anchas se desplazan dentro del artículo, también con el teclado.
  const attributedContent = attributeArticleLinks(content, sourceSlug)
    .replace(/<table(?=[\s>])/gi, '<table tabindex="0"')
  const sections = splitBlogSections(attributedContent)
  const total = sections.length

  const headings = sections.map(sectionTitle)
  const indexed = headings.filter(Boolean).length >= 4
  if ((!showCtas || total < 4) && !indexed) {
    return (
      <article
        className="prose prose-invert prose-lg mx-auto max-w-3xl markdown-content"
        dangerouslySetInnerHTML={{ __html: attributedContent }}
      />
    )
  }

  const guideIndex = Math.max(2, Math.floor(total * 0.3))
  const valoracionIndex = Math.min(total - 1, Math.max(guideIndex + 1, Math.floor(total * 0.7)))

  const contents = (
    <ol className="list-decimal pl-5 pb-4">
      {headings.map((title, index) => title && (
        <li key={index}><a className="block py-2 hover:underline" href={`#wr-apartado-${index}`}>{title}</a></li>
      ))}
    </ol>
  )

  return (
    <div className="relative mx-auto max-w-3xl">
      {indexed && (
        <div className="xl:absolute xl:inset-y-0 xl:right-full xl:mr-7 xl:w-48">
          <details className="mb-6 rounded-xl border border-current/25 px-5 xl:hidden">
            <summary className="cursor-pointer py-4 font-semibold">En este artículo</summary>
            <nav aria-label="Índice del artículo">{contents}</nav>
          </details>
          <nav aria-label="Índice del artículo" className="sticky top-28 hidden max-h-[calc(100dvh-9rem)] overflow-y-auto px-2 text-sm xl:block">
            <p className="mb-3 font-bold">En este artículo</p>
            {contents}
          </nav>
        </div>
      )}
      {sections.map((chunk, index) => (
        <div key={index} id={indexed && headings[index] ? `wr-apartado-${index}` : undefined} className="scroll-mt-28">
          <div
            className="prose prose-invert prose-lg max-w-none markdown-content"
            dangerouslySetInnerHTML={{ __html: chunk }}
          />
          {showCtas && index === guideIndex - 1 && <GuideCtaBanner isThyroid={isThyroid} sourceSlug={sourceSlug} />}
          {showCtas && index === valoracionIndex - 1 && valoracionIndex !== guideIndex && (
            <SecondCtaBanner isThyroid={isThyroid} sourceSlug={sourceSlug} />
          )}
        </div>
      ))}
    </div>
  )
}
