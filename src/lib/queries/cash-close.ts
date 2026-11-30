import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { brDayRangeUTC, todayBRISO } from '@/lib/utils/datetime'
import type { Database, PaymentMethod } from '@/types/database'

export interface PaymentBreakdown {
  method: PaymentMethod
  count: number
  total: number
}

export interface SaleItemSummary {
  productCode: string
  productName: string
  quantity: number
  unitPrice: number
  subtotal: number
}

export interface SaleRow {
  id: string
  created_at: string
  total_amount: number
  /** Forma predominante — a etiqueta da venda. */
  payment_method: PaymentMethod
  /** Quanto desta venda voltou em devolução. Zero quando não houve. */
  returned: number
  /** Como a venda foi efetivamente paga. Uma linha quando a forma é única. */
  payments: { method: PaymentMethod; amount: number }[]
  notes: string | null
  items: SaleItemSummary[]
}

export interface CashCloseSummary {
  /** ISO date YYYY-MM-DD that was queried */
  date: string
  /** Number of sales in the window */
  count: number
  /** Sum of total_amount in the window */
  total: number
  /** Average ticket = total / count, or 0 when count is 0 */
  averageTicket: number
  /** Per-method aggregation, sorted by total desc */
  byPayment: PaymentBreakdown[]
  /** Raw sales list, each with its items */
  sales: SaleRow[]
  /** Quanto voltou em devoluções no dia. Já descontado de total e byPayment. */
  refunds: number
}

interface RawProduct {
  name: string
  code: string
}

interface RawSaleItem {
  quantity: number
  unit_price: number
  subtotal: number
  products: RawProduct | null
}

interface RawSale {
  id: string
  created_at: string
  total_amount: number
  payment_method: string
  notes: string | null
  sale_items: RawSaleItem[] | null
  sale_payments: { method: string; amount: number }[] | null
}

/**
 * Aggregate all sales for a single local-day window (00:00 → 23:59:59.999),
 * including each sale's line items (product, quantity, prices).
 *
 * Pass an explicit `client` (e.g. the service-role client) for contexts that
 * have no user session — like the daily-report cron. Defaults to the
 * cookie-based server client used by the cash-close page.
 */
export async function getCashClose(
  localDate: string,
  client?: SupabaseClient<Database>,
): Promise<CashCloseSummary> {
  // localDate is the BRT calendar day the operator picked. Translate that
  // into the UTC instants that bound the day in São Paulo so the query
  // catches sales rung up after 21:00 local (which are already "tomorrow"
  // in UTC).
  const { start, end } = brDayRangeUTC(localDate)

  const supabase = client ?? (await createClient())

  // Devoluções do dia, pela forma em que o dinheiro voltou.
  //
  // Sem isto o fechamento contradizia o relatório de lucro: a mesma venda
  // devolvida aparecia como R$ 23,98 aqui e R$ 0,00 lá. Duas telas sobre
  // o mesmo dia dizendo coisas diferentes é pior que uma errada.
  const { data: devolucoes } = await supabase
    .from('sale_returns')
    .select('sale_id, refund_method, total_amount')
    .gte('created_at', start)
    .lte('created_at', end)

  const estornoPorForma = new Map<PaymentMethod, number>()
  // Por venda também: sem isto a lista mostraria a venda pelo valor cheio
  // embaixo de um total zerado, e o leitor não saberia por quê.
  const estornoPorVenda = new Map<string, number>()
  for (const r of devolucoes ?? []) {
    const metodo = r.refund_method as PaymentMethod
    estornoPorForma.set(metodo, (estornoPorForma.get(metodo) ?? 0) + Number(r.total_amount))
    estornoPorVenda.set(r.sale_id, (estornoPorVenda.get(r.sale_id) ?? 0) + Number(r.total_amount))
  }
  const totalEstornado = [...estornoPorForma.values()].reduce((a, b) => a + b, 0)

  const { data, error } = await supabase
    .from('sales')
    .select(
      // sale_payments entra aqui porque o fechamento confere DINHEIRO. Agrupar
      // pela etiqueta da venda jogaria uma venda mista inteira numa forma só, e
      // o caixa procuraria no dinheiro um valor que entrou no cartão.
      'id, created_at, total_amount, payment_method, notes, sale_items(quantity, unit_price, subtotal, products(code, name)), sale_payments(method, amount)',
    )
    .gte('created_at', start)
    .lte('created_at', end)
    .order('created_at', { ascending: true })

  if (error) throw new Error(error.message)

  const rows = (data ?? []) as unknown as RawSale[]

  const sales: SaleRow[] = rows.map((row) => ({
    id: row.id,
    created_at: row.created_at,
    total_amount: Number(row.total_amount),
    payment_method: row.payment_method as PaymentMethod,
    returned: estornoPorVenda.get(row.id) ?? 0,
    payments: (row.sale_payments ?? []).map((p) => ({
      method: p.method as PaymentMethod,
      amount: Number(p.amount),
    })),
    notes: row.notes,
    items: (row.sale_items ?? []).map((item) => ({
      productCode: item.products?.code ?? '—',
      productName: item.products?.name ?? '(produto removido)',
      quantity: item.quantity,
      unitPrice: Number(item.unit_price),
      subtotal: Number(item.subtotal),
    })),
  }))

  const byPaymentMap = new Map<PaymentMethod, PaymentBreakdown>()
  let total = 0
  for (const sale of sales) {
    total += sale.total_amount

    // Uma linha por forma de pagamento. Venda de forma única tem uma linha
    // só, e o resultado é idêntico ao de antes; venda mista distribui cada
    // parcela na sua forma, que é o que o operador tem na gaveta.
    //
    // A venda sem linha de pagamento (total zero) não entra em forma
    // nenhuma — nada foi pago nela.
    for (const payment of sale.payments) {
      const current = byPaymentMap.get(payment.method) ?? {
        method: payment.method,
        count: 0,
        total: 0,
      }
      byPaymentMap.set(payment.method, {
        method: payment.method,
        count: current.count + 1,
        total: current.total + payment.amount,
      })
    }
  }

  // O estorno sai da forma em que foi devolvido. Uma forma que só teve
  // devolução (venda noutro dia, estorno hoje) entra com saldo negativo —
  // que é exatamente o que aconteceu na gaveta.
  for (const [metodo, valor] of estornoPorForma) {
    const atual = byPaymentMap.get(metodo) ?? { method: metodo, count: 0, total: 0 }
    byPaymentMap.set(metodo, { ...atual, total: atual.total - valor })
  }

  const byPayment = Array.from(byPaymentMap.values())
    .filter((p) => Math.abs(p.total) >= 0.005 || p.count > 0)
    .sort((a, b) => b.total - a.total)
  const count = sales.length
  total -= totalEstornado
  const averageTicket = count > 0 ? total / count : 0

  return { date: localDate, count, total, averageTicket, byPayment, sales, refunds: totalEstornado }
}

/** YYYY-MM-DD of "today" in São Paulo, regardless of where the code runs. */
export function todayLocalISO(): string {
  return todayBRISO()
}
