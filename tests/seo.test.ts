import test from 'node:test'
import assert from 'node:assert/strict'
import { readAllPages } from '../src/lib/catalog-pagination'
import { categoryPath, offerPolicies, serializeJsonLd } from '../src/lib/seo'

test('catalog reads every page even if Supabase caps rows below the requested size', async () => {
  const source = Array.from({ length: 1007 }, (_, id) => ({ id }))
  const result = await readAllPages(async from => ({ data: source.slice(from, from + 137), error: null }))
  assert.deepEqual(result, source)
})

test('catalog fails the whole request instead of exposing a partial sitemap', async () => {
  await assert.rejects(readAllPages(async from => from === 0
    ? { data: [{ id: 'first' }], error: null }
    : { data: null, error: { message: 'simulated database failure' } }), /Catalog query failed/)
})

test('breadcrumbs resolve old accessory slugs to the canonical category', () => {
  assert.equal(categoryPath('piese-imprimante-3d'), '/accesorii')
  assert.equal(categoryPath('unpublished-category'), undefined)
})

test('JSON-LD safely round-trips catalog text including a closing script tag', () => {
  const value = { description: '</script><script>test</script>' }
  const text = serializeJsonLd(value)
  assert.doesNotMatch(text, /<script|<\/script/)
  assert.deepEqual(JSON.parse(text), value)
})

test('standard goods declare the courier policy independently of stock and restock dates', () => {
  for (const slug of ['filamente-3d', 'componente-electronice', 'accesorii', 'piese-imprimante-3d']) {
    const policy = offerPolicies(slug)
    const shipping = policy.shippingDetails
    assert.ok(shipping)
    assert.equal(shipping['@type'], 'OfferShippingDetails')
    assert.equal(shipping.shippingDestination.addressCountry, 'RO')
    assert.deepEqual(shipping.shippingRate, { '@type': 'MonetaryAmount', value: 25, currency: 'RON' })
    assert.deepEqual(shipping.deliveryTime.transitTime, {
      '@type': 'QuantitativeValue', minValue: 1, maxValue: 2, unitCode: 'DAY',
    })
    assert.match(shipping.shippingSettingsLink, /\/politica-livrare$/)
    assert.equal(policy.hasMerchantReturnPolicy?.merchantReturnDays, 14)
    assert.match(policy.hasMerchantReturnPolicy!.returnFees, /ReturnFeesCustomerResponsibility$/)
    assert.doesNotMatch(JSON.stringify(policy), /aggregateRating|review|handlingTime|availabilityStarts/)
  }
})

test('custom print requests and unknown categories do not inherit standard shipping', () => {
  for (const slug of ['print-3d', 'unknown', undefined]) {
    assert.equal(offerPolicies(slug).shippingDetails, undefined)
    assert.equal(offerPolicies(slug).hasMerchantReturnPolicy, undefined)
  }
})
