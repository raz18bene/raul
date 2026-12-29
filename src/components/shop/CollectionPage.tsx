import { notFound } from 'next/navigation'
import { getCategoryProducts } from '@/lib/catalog-server'
import { collections, sections, type Section } from '@/lib/collections'
import { pageMetadata } from '@/lib/seo'
import ProductsPage from './ProductsPage'

type Params = { params: Promise<{ collection: string }> }

export function collectionRoute(section: Section) {
  const parent = sections[section]
  async function resolve({ params }: Params) {
    const { collection } = await params
    return collections.find(c => c.section === section && c.slug === collection) ?? notFound()
  }

  async function generateMetadata(props: Params) {
    const group = await resolve(props)
    return pageMetadata(group.path, group.title, group.description)
  }

  async function Page(props: Params) {
    const group = await resolve(props)
    const products = (await getCategoryProducts(parent.category)).filter(group.includes)
    if (!products.length) notFound()
    return <ProductsPage key={group.path} categorySlug={parent.category} collectionPath={group.path}
      title={group.title} subtitle={group.description} initialProducts={products} />
  }

  return { Page, generateMetadata }
}
