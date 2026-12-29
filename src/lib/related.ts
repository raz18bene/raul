import type { Product } from '@/types'
import { values } from './collections'

export type Candidate = Pick<Product, 'id' | 'category_id' | 'name' | 'attributes' | 'stock' | 'is_active'>
export type Card = Pick<Product,'id' | 'name' | 'price' | 'sale_price' | 'images' | 'stock'>

// Rotate ties through the stable id order, so the first six items don't get every link.
export function relatedIds(source: Candidate & Pick<Product, 'recommended_ids'>, candidates: Candidate[]) {
  const manual = [...new Set(source.recommended_ids || [])].filter(id => id && id !== source.id)
  const shared = (p: Candidate, key: string) => values(source,key).some(v => values(p,key).includes(v))
  const ranked = candidates.flatMap(p => {
    if (!p.is_active || p.category_id !== source.category_id || p.id === source.id || manual.includes(p.id)) return []
    const sameModel = shared(p, 'Model imprimanta')
    if (values(source, 'Model imprimanta').length && !sameModel) return []
    const sameType = ['Grup produse', 'Tip', 'Material'].some(k => shared(p,k))
    if (!sameModel && !sameType) return []
    const score = (p.stock > 0 ? 8 : 0) + (sameType ? 4 : 0) + (shared(p,'Producator') ? 2 : 0)
    return [{ id: p.id, score, wrap: Number(p.id < source.id) }]
  })
  ranked.sort((a,b) => b.score - a.score || a.wrap - b.wrap || a.id.localeCompare(b.id))
  return [...new Set([...manual, ...ranked.slice(0, 6).map(p => p.id)])]
}
