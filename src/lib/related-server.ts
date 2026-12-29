import { unstable_cache } from 'next/cache'
import type { Product } from '@/types'
import { readAllPages } from './catalog-pagination'
import { publicCatalogClient } from './catalog-server'
import { relatedIds, type Card, type Candidate } from './related'

// Cache only the ranking inputs. Fetch current prices and visibility before rendering.
const candidatesFor = unstable_cache(async (categoryId: string) => {
  const sb = publicCatalogClient()
  return readAllPages<Candidate>((from, to) => sb.from('products')
    .select('id,category_id,name,attributes,stock,is_active')
    .eq('category_id', categoryId).eq('is_active',true)
    .order('id',{ ascending:true }).range(from,to))
}, ['related-by-category-v1'], { revalidate: 900 })

export async function getRelated(product: Product): Promise<Card[]> {
  if (!product.is_active) return []
  try {
    const pool = product.category_id ? await candidatesFor(product.category_id).catch(() => []) : []
    const ids = relatedIds(product, pool)
    if (!ids.length) return []
    const { data, error } = await publicCatalogClient().from('products')
      .select('id,name,price,sale_price,images,stock').eq('is_active', true).in('id', ids)
    if (error || !data) throw new Error('Related products query failed')
    const byId = new Map(data.map(row => [row.id, row]))
    return ids.flatMap(id => byId.get(id) ?? []).slice(0, Math.max(6, product.recommended_ids?.length || 0))
  } catch {
    // An optional recommendation failure must not make the main product unavailable.
    console.warn('Related products unavailable')
    return []
  }
}
