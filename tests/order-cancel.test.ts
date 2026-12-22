import test from 'node:test'
import assert from 'node:assert/strict'
import { canCustomerCancel } from '../src/lib/order-cancel'

const base = { status: 'pending', payment_status: 'pending', payment_method: 'ramburs', awb_number: null, invoice: null }

test('clientul poate anula o comanda neprocesata', () => {
  assert.equal(canCustomerCancel(base), true)
  assert.equal(canCustomerCancel({ ...base, status: 'processing', payment_method: 'card', payment_status: 'paid' }), true)
})
test('nu se poate anula dupa AWB, factura, expediere sau anulare', () => {
  assert.equal(canCustomerCancel({ ...base, awb_number: '1ONB1' }), false)
  assert.equal(canCustomerCancel({ ...base, invoice: { number: '0001' } }), false)
  for (const status of ['shipped', 'delivered', 'cancelled']) assert.equal(canCustomerCancel({ ...base, status }), false)
  assert.equal(canCustomerCancel({ ...base, payment_status: 'refunded' }), false)
})
test('platile incasate non-card nu se anuleaza automat', () => {
  assert.equal(canCustomerCancel({ ...base, payment_method: 'transfer', payment_status: 'paid' }), false)
  assert.equal(canCustomerCancel(null), false)
})
