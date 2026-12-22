// Clientul isi poate anula singur comanda doar cat timp magazinul nu a trecut-o mai departe:
// fara AWB, fara factura emisa. Platile online cu cardul se ramburseaza automat; alte plati deja
// incasate (ex. transfer bancar) se anuleaza doar prin contactarea magazinului.
export function canCustomerCancel(order: any): boolean {
  if (!order || !['pending', 'processing'].includes(order.status)) return false
  if (order.awb_number || order.invoice) return false
  if (order.payment_status === 'refunded') return false
  if (order.payment_status === 'paid' && order.payment_method !== 'card') return false
  return true
}
