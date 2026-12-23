'use client'

import { useRouter } from 'next/navigation'
import { useId, useRef, useState } from 'react'
import Image from 'next/image'
import Container from '@/components/common/Container'
import Link from 'next/link'
import { Calendar, Clock, Filter, ArrowRight, FileText, ChevronDown } from 'lucide-react'
import type { Category } from '@/lib/types/database'
import type { PostSummary } from '@/lib/db/posts'
import { formatPostDate } from '@/lib/post-date'

interface BlogFiltersProps {
  posts: PostSummary[]
  categories: Category[]
  selectedCategory: string
  page: number
  totalPages: number
  term: string
  total: number
}

export default function BlogFilters({ posts, categories, selectedCategory, page, totalPages, term, total }: BlogFiltersProps) {
  const router = useRouter()
  const [filtersOpen, setFiltersOpen] = useState(false)
  const filtersId = useId()
  const filtersToggle = useRef<HTMLButtonElement>(null)
  const allCategories = [{ slug: '', title: 'Todos' }, ...categories]
  const selectedTitle = allCategories.find(category => category.slug === selectedCategory)?.title ?? 'Todos'
  const urlFor = (category: string, number = 1, search = term) => {
    const params = new URLSearchParams()
    if (category) params.set('categoria', category)
    if (search) params.set('q', search)
    if (number > 1) params.set('pagina', String(number))
    return `/blog${params.size ? `?${params}` : ''}`
  }

  return (
    <>
      {/* ═══════ Filtros ═══════ */}
      <div className="bg-brand-deep px-4 pb-4">
        <form role="search" action="/blog" className="mx-auto flex max-w-xl gap-2"
          onSubmit={event => {
            event.preventDefault()
            const value = new FormData(event.currentTarget).get('q')
            router.push(urlFor(selectedCategory, 1, String(value ?? '').trim()), { scroll: false })
          }}>
          {selectedCategory && <input type="hidden" name="categoria" value={selectedCategory} />}
          <input key={term} type="search" name="q" maxLength={80} defaultValue={term}
            aria-label="Buscar artículos" placeholder="Buscar artículos…"
            className="min-w-0 flex-1 rounded-xl border border-border-strong bg-brand-night px-4 text-base text-white focus:border-accent" />
          <button type="submit" className="btn-brand min-h-11 px-4">Buscar</button>
        </form>
        <p role="status" className="text-center text-sm text-muted">
          {term && <span className="mt-3 block break-words">{total} {total === 1 ? 'resultado' : 'resultados'} para «{term}».{' '}
            <Link href={urlFor(selectedCategory, 1, '')} scroll={false} className="text-accent underline">Limpiar búsqueda</Link>
          </span>}
        </p>
      </div>
      <section aria-label="Filtros del blog" className="sticky top-[73px] z-20 border-y border-border-subtle bg-brand-dusk py-2 md:static md:py-4">
        <Container>
          <button
            ref={filtersToggle}
            type="button"
            aria-expanded={filtersOpen}
            aria-controls={filtersId}
            onClick={() => setFiltersOpen(open => !open)}
            className="flex min-h-11 w-full items-center gap-2 text-left text-fluid-sm font-semibold text-white md:hidden"
          >
            <Filter className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate">Filtrar: {selectedTitle}</span>
            <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${filtersOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>
          <div id={filtersId} className={`${filtersOpen ? 'flex' : 'hidden md:flex'} max-h-[min(50dvh,20rem)] flex-wrap items-center justify-center gap-2 overflow-y-auto md:max-h-none md:overflow-visible`}>
            <span className="hidden md:inline-flex items-center gap-1.5 text-fluid-xs text-muted mr-3 uppercase tracking-wider font-semibold">
              <Filter className="w-3.5 h-3.5" />
              Filtros
            </span>
            {allCategories.map((category) => {
              const active = selectedCategory === category.slug
              return (
                <button
                  key={category.slug}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setFiltersOpen(false)
                    filtersToggle.current?.focus()
                    router.push(urlFor(category.slug), { scroll: false })
                  }}
                  className={
                    'min-h-11 md:min-h-0 px-4 py-1.5 rounded-full text-fluid-xs font-semibold transition-all ' +
                    (active
                      ? 'bg-accent text-accent-fg'
                      : 'text-muted border border-border-subtle hover:text-white hover:border-border-strong bg-brand-night')
                  }
                >
                  {category.title}
                </button>
              )
            })}
          </div>
        </Container>
      </section>

      {/* ═══════ Posts ═══════ */}
      <section className="relative pt-6 pb-fluid-xl bg-brand-deep">
        <Container>
          {posts.length === 0 ? (
            <div className="text-center py-fluid-lg max-w-md mx-auto space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-accent-muted border border-border-subtle flex items-center justify-center mx-auto">
                <FileText className="w-6 h-6 text-muted" />
              </div>
              <p className="text-fluid-lg text-muted">{term ? 'Prueba con menos palabras o cambia de categoría.' : 'No hay artículos en esta categoría todavía.'}</p>
              <button
                onClick={() => router.push('/blog', { scroll: false })}
                className="btn-ghost text-fluid-sm px-6 py-2.5"
              >
                Ver todos los artículos
              </button>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {posts.map((post, index) => (
                <article
                  key={post.id}
                  className="surface-card hover-lift relative rounded-2xl overflow-hidden group flex flex-col focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent"
                >
                  <div className="relative aspect-video bg-brand-night overflow-hidden">
                    {post.main_image_url ? (
                      <Image
                        src={thumbnail(post.main_image_url)}
                        loading={index === 0 ? 'eager' : 'lazy'}
                        fetchPriority={index === 0 ? 'high' : 'auto'}
                        alt={post.main_image_alt || post.title}
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="absolute inset-0 bg-gradient-to-br from-brand-violet/20 to-brand-deep flex items-center justify-center">
                        <FileText className="w-12 h-12 text-accent/30" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-brand-deep/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>

                  <div className="p-6 flex flex-col flex-1">
                    <span className="self-start inline-block text-fluid-xs font-bold px-3 py-1 rounded-full bg-accent-soft text-accent border border-accent/20 uppercase tracking-wider">
                      {post.category?.title || 'Sin categoría'}
                    </span>

                    <h2 className="text-fluid-lg font-semibold text-white mt-4 mb-3 tracking-tight leading-snug">
                      <Link
                        href={`/blog/${post.slug}`}
                        aria-label={`Leer artículo: ${post.title}`}
                        className="after:absolute after:inset-0 hover:text-accent transition-colors"
                      >
                        {post.title}
                      </Link>
                    </h2>

                    <p className="text-fluid-sm text-muted mb-4 line-clamp-3 leading-relaxed flex-1">
                      {post.excerpt}
                    </p>

                    <div className="flex items-center gap-4 text-fluid-xs text-subtle mb-5">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5" />
                        {formatPostDate(post.published_at)}
                      </span>
                      {post.read_time && (
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5" />
                          {post.read_time}
                        </span>
                      )}
                    </div>

                    <span
                      aria-hidden="true"
                      className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-xl font-semibold text-fluid-sm border border-border-strong text-accent group-hover:bg-accent group-hover:text-accent-fg transition-colors"
                    >
                      Leer artículo
                      <ArrowRight className="w-4 h-4" />
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
          {totalPages > 1 && (
            <nav aria-label="Páginas del blog" className="mt-10 flex flex-wrap justify-center gap-3">
              {Array.from({ length: totalPages }, (_, index) => index + 1).map(number => (
                <Link key={number} href={urlFor(selectedCategory, number)} aria-current={page === number ? 'page' : undefined} className={page === number ? 'btn-brand min-h-11 px-4' : 'btn-ghost min-h-11 px-4'}>
                  <span className="sr-only">Página </span>{number}
                </Link>
              ))}
            </nav>
          )}
        </Container>
      </section>
    </>
  )
}

const editorial = 'https://htkqpdaiscaytwuejmfa.supabase.co/storage/v1/object/public/media/blog/editorial/2026-12-19/'
const covers = new Set(['equilibrio-prevenir-caidas.webp', 'biotina-analitica-tiroides.webp', 'pasos-diarios-longevidad.webp', 'hashimoto-entrenamiento-fuerza.webp'])

function thumbnail(src: string) {
  const file = src.slice(editorial.length)
  return src.startsWith(editorial) && covers.has(file) ? `/blog/thumbs/${file}` : src
}
