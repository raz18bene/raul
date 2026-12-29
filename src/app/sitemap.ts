import type { MetadataRoute } from 'next'
import { publicCatalogClient } from '@/lib/catalog-server'
import { readAllPages } from '@/lib/catalog-pagination'
import { SITE_URL, STATIC_ROUTES } from '@/lib/site'
import { collections, sections } from '@/lib/collections'
import type { Product } from '@/types'

// A failed refresh throws so ISR can retain the last complete sitemap.
// Never publish a partial HTTP 200 sitemap when a catalog page fails.
export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const sb = publicCatalogClient()
  type Entry = Pick<Product, 'id' | 'name' | 'attributes'> & { categories: { slug: string } | null }
  const products = await readAllPages<Entry>((from, to) => sb.from('products')
    .select('id,name,attributes,categories(slug)').eq('is_active', true)
    .order('id', { ascending: true }).range(from, to)
    .overrideTypes<Entry[], { merge: false }>())
  const groups = collections.filter(group => products.some(p =>
    p.categories?.slug === sections[group.section].category && group.includes(p)))
  return [
    ...STATIC_ROUTES.map(r => ({
      url: `${SITE_URL}${r.path === '/' ? '' : r.path}`,
      changeFrequency: r.changeFrequency,
      priority: r.priority,
    })),
    ...groups.map(group => ({
      url: SITE_URL + group.path,
      changeFrequency: 'daily' as const,
      priority: 0.8,
    })),
    ...products.map(p => ({
      url: `${SITE_URL}/product/${p.id}`,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
  ]
}
