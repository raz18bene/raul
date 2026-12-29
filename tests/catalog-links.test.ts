import test from 'node:test'
import assert from 'node:assert/strict'
import { availableCollections, collections } from '../src/lib/collections'
import { relatedIds, type Candidate } from '../src/lib/related'

const item = (id: string, attrs: Record<string, string[]> = { Material:['PLA'] }): Candidate =>
  ({ id, name:id, attributes:attrs, category_id:'filamente', is_active:true, stock:5 })

test('subcategory links use catalog attributes, not title fragments or arbitrary filters', () => {
  const product = item('PETG example', { Material:['PLA'], Producator:['Bambu Lab'] })
  assert.deepEqual(availableCollections('filamente-3d', [product]).map(g=>g.slug), ['pla','bambu-lab'])
  assert.deepEqual(availableCollections('accesorii', [product]), [])
  assert.deepEqual(availableCollections('filamente-3d', []), [])
  assert.equal(new Set(collections.map(g => g.path)).size, collections.length)
  const led = (name: string) => availableCollections('componente-electronice', [item(name, {})]).map(g => g.slug)
  assert.deepEqual(led('Matrice de leduri 8x8'), ['leduri'])
  assert.deepEqual(led('DIY LED kit'), ['leduri'])
  assert.deepEqual(led('OLED 128x64'), [])
})

test('recommendations preserve editor order, skip self, inactive and unrelated products', () => {
  const p = { ...item('b'), recommended_ids:['m','m','b','a'] }
  const pool = [p,item('a'),item('m'),item('d'),{...item('c'), stock:0},
    {...item('o'), is_active:false}, item('r',{ Material:['ABS'] }), {...item('t'),category_id:'other'}]
  assert.deepEqual(relatedIds(p,pool), ['m','a','d','c'])
})

test('recommendations rotate ties and filter mismatched printer models', () => {
  const models = (value:string) => ({ Tip:['Nozzle'], 'Model imprimanta':[value] })
  assert.deepEqual(relatedIds(item('b',models('A1')), [item('a',models('A1')), item('c',models('A1')),
    item('d',models('A1 mini')),item('e',models('P1'))]), ['c','a'])
  const pool = Array.from('0123456789',id=>item(id))
  assert.deepEqual(relatedIds(pool[8],pool), ['9','0','1','2','3','4'])
})
