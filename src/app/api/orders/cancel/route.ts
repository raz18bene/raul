export const dynamic = 'force-dynamic'
import { NextResponse } from 'next/server'
import { getStripe } from '@/lib/stripe'
import { createServiceClient } from '@/lib/supabase'
import { apiError, ApiError, bearer, jsonBody, UUID, verifiedUser } from '@/lib/api-security'
import { canCustomerCancel } from '@/lib/order-cancel'

// Clientul autentificat isi anuleaza propria comanda (inainte de AWB / factura).
// Comenzile platite cu cardul sunt rambursate automat prin Stripe.
export async function POST(req: Request) {
  try {
    const user = await verifiedUser(bearer(req))
    const body = await jsonBody(req)
    if (typeof body.orderId !== 'string' || !UUID.test(body.orderId)) throw new ApiError(400, 'Comandă invalidă.')
    const sb = createServiceClient()
    const { data: order, error } = await sb.from('orders').select('*').eq('id', body.orderId).maybeSingle()
    if (error) throw new ApiError(503, 'Comanda nu poate fi verificată acum.')
    if (!order || order.user_id !== user.id) throw new ApiError(404, 'Comandă negăsită.')
    if (!canCustomerCancel(order)) {
      throw new ApiError(409, 'Comanda nu mai poate fi anulată online. Scrie-ne la technest.prototyping@gmail.com sau pe WhatsApp.')
    }

    // 1) Rezervam anularea, ca adminul sa nu poata emite AWB/factura in paralel.
    const claimed = await sb.from('orders').update({ status: 'cancelled' })
      .eq('id', order.id).eq('status', order.status).is('awb_number', null).is('invoice', null)
      .select('id').maybeSingle()
    if (claimed.error) throw new ApiError(503, 'Comanda nu a putut fi anulată.')
    if (!claimed.data) throw new ApiError(409, 'Comanda a fost procesată între timp și nu mai poate fi anulată online.')

    const revert = async () => { await sb.from('orders').update({ status: order.status }).eq('id', order.id) }

    // 2) Card: rambursare integrala (daca s-a platit) sau expirare sesiune (daca nu s-a platit inca).
    try {
      if (order.payment_method === 'card') {
        const { data: attempts } = await sb.from('payment_attempts').select('*').eq('order_id', order.id).eq('provider', 'stripe')
        const attempt = (attempts || []).find((a: any) => a.provider_id)
        if (order.payment_status === 'paid') {
          if (!attempt?.provider_id) throw new Error('missing payment attempt')
          const session = await getStripe().checkout.sessions.retrieve(attempt.provider_id)
          const pi = typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id
          if (!pi) throw new Error('missing payment intent')
          await getStripe().refunds.create(
            { payment_intent: pi, reason: 'requested_by_customer', metadata: { orderId: order.id, orderNumber: order.order_number } },
            { idempotencyKey: `technest-cancel-${order.id}` },
          )
          await sb.from('orders').update({ payment_status: 'refunded' }).eq('id', order.id)
        } else if (attempt?.provider_id && ['creating', 'open'].includes(attempt.status)) {
          try { await getStripe().checkout.sessions.expire(attempt.provider_id) } catch { /* sesiunea poate fi deja expirata */ }
        }
      }
    } catch {
      await revert()
      throw new ApiError(502, 'Rambursarea nu a putut fi făcută acum. Comanda NU a fost anulată; scrie-ne și o rezolvăm.')
    }
    return NextResponse.json({ success: true, refunded: order.payment_status === 'paid' && order.payment_method === 'card' }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) { return apiError(error) }
}
