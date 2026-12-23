import Container from '@/components/common/Container'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { getPostSummaries, getAllCategories } from '@/lib/db/posts'
import { notFound } from 'next/navigation'
import BlogFilters from './BlogFilters'
import { buildMetadata } from '@/lib/seo'
import { matchesBlogSearch } from '@/lib/blog-content'

const metadata = buildMetadata({
  title: 'Blog | Consejos de Entrenamiento y Nutrición',
  description:
    'Blog de entrenamiento y nutrición sin rodeos. Consejos prácticos, artículos de fitness y guías para ponerte en forma de verdad.',
  path: '/blog',
  keywords: [
    'blog fitness',
    'consejos entrenamiento',
    'nutrición deportiva',
    'artículos fitness',
    'blog entrenamiento online',
  ],
})

export const revalidate = 60

type BlogParams = { categoria?: string; pagina?: string; q?: string }
const searchTerm = (value?: string) => typeof value === 'string' ? value.trim().slice(0, 80) : ''

async function filteredPosts(page: number, categoryId: string | undefined, term: string) {
  if (!term) return getPostSummaries(page, 12, categoryId)
  const matches = []
  for (let batch = 1; ; batch++) {
    const { posts, total } = await getPostSummaries(batch, 100, categoryId)
    matches.push(...posts.filter(post => matchesBlogSearch(
      [post.title, post.slug, post.excerpt, post.category?.title], term
    )))
    if (!posts.length || batch * 100 >= total) break
  }
  return { posts: matches.slice((page - 1) * 12, page * 12), total: matches.length }
}
const pageNumber = (value?: string) => value && /^\d+$/.test(value) && Number(value) > 0 && Number(value) < 10_000 ? Number(value) : 1

export async function generateMetadata({ searchParams }: { searchParams: Promise<BlogParams> }) {
  const params = await searchParams
  const page = pageNumber(params.pagina)
  const query = new URLSearchParams()
  if (params.categoria) query.set('categoria', params.categoria)
  if (page > 1) query.set('pagina', String(page))
  return {
    ...metadata,
    ...(page > 1 ? { title: `Blog · Página ${page}` } : {}),
    alternates: { canonical: `https://wellnessreal.es/blog${query.size ? `?${query}` : ''}` },
    ...(params.categoria || params.q ? { robots: { index: false, follow: true } } : {}),
  }
}

export default async function BlogPage({ searchParams }: { searchParams: Promise<BlogParams> }) {
  const params = await searchParams
  const page = pageNumber(params.pagina)
  const categories = await getAllCategories()
  const category = params.categoria ? categories.find(item => item.slug === params.categoria) : undefined
  if (params.categoria && !category) notFound()
  const term = searchTerm(params.q)
  const { posts, total } = await filteredPosts(page, category?.id, term)
  const totalPages = Math.max(1, Math.ceil(total / 12))
  if (page > totalPages) notFound()

  return (
    <>
      {/* ═══════════════ HERO ═══════════════ */}
      <section className="bg-brand-deep py-5 md:py-8">
        <Container>
          <div className="mx-auto max-w-3xl space-y-3 text-center">
            <h1 className="headline text-fluid-3xl text-white md:text-fluid-4xl">
              <span className="sr-only">Blog: </span>Fitness sin rodeos.
            </h1>
            <p className="text-sm leading-relaxed text-muted md:text-base">
              Guías de fuerza, nutrición, <Link className="text-white underline underline-offset-4" href="/tiroides#guias-tiroides">tiroides</Link> y{' '}
              <Link className="text-white underline underline-offset-4" href="/biohacking-longevidad">longevidad</Link>.
            </p>
          </div>
        </Container>
      </section>

      {/* ═══════════════ POSTS + FILTROS ═══════════════ */}
      <BlogFilters posts={posts} categories={categories} selectedCategory={category?.slug ?? ''} page={page} totalPages={totalPages} term={term} total={total} />

      {/* ═══════════════ LEAD MAGNET ═══════════════ */}
      <section className="relative py-fluid-lg bg-brand-dusk">
        <Container>
          <div className="max-w-3xl mx-auto surface-card-accent rounded-2xl p-fluid-md text-center space-y-5">
            <h2 className="headline text-fluid-3xl text-white">
              ¿Quieres ir <span className="text-gradient-brand">al grano?</span>
            </h2>
            <p className="text-fluid-lg text-muted max-w-xl mx-auto leading-relaxed">
              Descarga la guía gratuita{' '}
              <span className="text-accent font-semibold">&ldquo;Fuerza para la vida real&rdquo;</span>.
              Sin teoría, solo lo que funciona.
            </p>
            <div className="pt-2">
              <Link href="/recurso-gratis" className="btn-brand text-fluid-base">
                Descargar guía gratis
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </Container>
      </section>

      {/* ═══════════════ CTA FINAL ═══════════════ */}
      <section className="relative py-fluid-lg bg-brand-deep">
        <Container>
          <div className="text-center max-w-2xl mx-auto space-y-5">
            <p className="text-fluid-lg text-muted">
              ¿Prefieres un plan personalizado a tu situación?
              {' '}<Link href="/caso-real" className="text-accent underline underline-offset-4">Conoce un caso real de seguimiento.</Link>
            </p>
            <Link href="/valoracion" className="btn-ghost text-fluid-base">
              Solicitar valoración gratuita
            </Link>
          </div>
        </Container>
      </section>
    </>
  )
}
