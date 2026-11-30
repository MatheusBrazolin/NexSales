/**
 * Registro de atividades.
 *
 * ERA UMA PILHA DE CARTÕES. Cada evento gastava ~340px para dizer quem,
 * quando, o quê e quanto — cabiam três numa tela inteira, com sete rótulos
 * em maiúsculas por cartão, o mesmo e-mail repetido quatro vezes e dois
 * carimbos de data completos para informar "excluída um minuto depois da
 * venda".
 *
 * Isto é um LOG, e log se lê em tabela: a pergunta que ele responde é
 * "houve algo fora do comum?", e isso se responde varrendo muitas linhas,
 * não lendo três fichas. O detalhe de cada evento abre por linha, para
 * quem for investigar um caso específico.
 */

import { ShieldAlert, Trash2, Tag, ChevronDown } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { getAuditLog, type AuditEntry } from '@/lib/queries/audit'
import { requireAdmin } from '@/lib/auth/roles'
import { tryQuery } from '@/lib/supabase/try-query'
import { OfflineBanner } from '@/components/offline/offline-banner'
import { formatCurrency, formatDate, PAYMENT_LABELS } from '@/lib/utils/format'

export const metadata = {
  title: 'Registro de atividades',
}

export default async function AuditoriaPage() {
  await requireAdmin()

  const { data: entries, offline } = await tryQuery(() => getAuditLog(), [] as AuditEntry[])

  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl">
            Registro de atividades
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Vendas excluídas e preços alterados, com quem fez e quando
          </p>
        </div>

        {/* O aviso virou uma linha. Antes eram três, relidas a cada visita:
            depois da primeira leitura, aquilo é ruído permanente. O texto
            completo continua acessível para quem quiser conferir. */}
        <details className="group max-w-md text-xs">
          <summary className="flex cursor-pointer list-none items-center gap-1.5 text-amber-700 marker:content-none hover:text-amber-800 dark:text-amber-400">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden />
            Este registro não pode ser apagado nem alterado
            <ChevronDown className="h-3 w-3 transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50/60 p-3 leading-relaxed text-amber-900 dark:border-amber-500/20 dark:bg-amber-500/8 dark:text-amber-200/80">
            Ele é gravado pelo próprio banco de dados, na mesma operação que apaga a
            venda ou registra o preço — não há caminho no sistema que faça uma
            dessas coisas sem deixar a linha aqui. Nem o administrador consegue
            removê-la.
          </p>
        </details>
      </div>

      {offline && (
        <OfflineBanner message="Sem conexão — o registro de atividades só pode ser lido online." />
      )}

      {entries.length === 0 ? (
        <Card className="border-slate-200/80 dark:border-white/8 dark:bg-slate-800/60">
          <CardContent className="py-14 text-center">
            <ShieldAlert className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600" />
            <p className="mt-3 text-sm font-medium text-slate-900 dark:text-slate-100">
              Nada registrado
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Quando alguém excluir uma venda ou vender por um preço diferente do
              cadastro, a linha aparece aqui.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card className="flex min-h-0 max-h-full flex-col overflow-hidden border-slate-200/80 shadow-sm dark:border-white/8 dark:bg-slate-800/60">
          <div className="min-h-0 flex-1 overflow-auto">
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-white dark:bg-slate-800">
                <TableRow className="border-slate-100 hover:bg-transparent dark:border-white/5">
                  <TableHead className="h-10 w-[140px] text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Quando
                  </TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    O que aconteceu
                  </TableHead>
                  <TableHead className="hidden text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 sm:table-cell">
                    Quem
                  </TableHead>
                  <TableHead className="text-right text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Valor
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map((entry) => (
                  <LinhaDoRegistro key={entry.id} entry={entry} />
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}
    </div>
  )
}

function LinhaDoRegistro({ entry }: { entry: AuditEntry }) {
  const excluida = entry.action !== 'price_overridden'
  const sale = entry.snapshot.sale
  const itens = entry.snapshot.items ?? []
  const pagamentos = entry.snapshot.payments ?? []
  const alteracoes = entry.snapshot.overrides ?? []

  const valor = excluida
    ? sale?.total_amount
    : alteracoes.reduce((soma, a) => soma + a.difference * a.quantity, 0)

  return (
    <TableRow className="border-slate-100 align-top dark:border-white/5">
      <TableCell className="whitespace-nowrap py-3 text-xs text-slate-500 dark:text-slate-400">
        {formatDate(entry.created_at)}
      </TableCell>

      <TableCell className="py-3">
        <div className="flex items-start gap-2">
          {excluida ? (
            <Trash2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-500" aria-hidden />
          ) : (
            <Tag className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" aria-hidden />
          )}
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {excluida ? 'Venda excluída' : 'Preço alterado na venda'}
            </p>

            {/* Detalhe sob demanda: a tabela responde "houve algo fora do
                comum?"; só quem for investigar um caso precisa do resto. */}
            <details className="group mt-0.5">
              <summary className="flex cursor-pointer list-none items-center gap-1 text-xs text-slate-500 marker:content-none hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200">
                detalhes
                <ChevronDown className="h-3 w-3 transition-transform group-open:rotate-180" aria-hidden />
              </summary>

              <div className="mt-2 space-y-1.5 border-l-2 border-slate-200 pl-3 text-xs text-slate-600 dark:border-white/10 dark:text-slate-400">
                {excluida && sale && (
                  <p>
                    A venda era de {formatDate(sale.created_at)}
                    {entry.snapshot.seller_email && <> · vendida por {entry.snapshot.seller_email}</>}
                  </p>
                )}
                {entry.snapshot.customer_name && <p>Cliente: {entry.snapshot.customer_name}</p>}

                {pagamentos.length > 0 && (
                  <p>
                    Pagamento:{' '}
                    {pagamentos
                      .map((p) => `${PAYMENT_LABELS[p.method]} ${formatCurrency(p.amount)}`)
                      .join(' + ')}
                  </p>
                )}

                {itens.length > 0 && (
                  <p>
                    {itens
                      .map((i) => `${i.quantity}× ${i.product_name}`)
                      .join(', ')}
                  </p>
                )}

                {alteracoes.map((a, i) => (
                  <p key={i}>
                    {a.quantity}× {a.product_name}: {formatCurrency(a.list_price)} →{' '}
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {formatCurrency(a.charged)}
                    </span>
                  </p>
                ))}

                {entry.reason && <p className="italic">Motivo: “{entry.reason}”</p>}

                {entry.entity_id && excluida === false && (
                  <a
                    href={`/vendas/${entry.entity_id}`}
                    className="inline-block font-medium text-primary hover:underline"
                  >
                    Ver a venda
                  </a>
                )}
              </div>
            </details>
          </div>
        </div>
      </TableCell>

      <TableCell className="hidden py-3 text-xs text-slate-600 dark:text-slate-400 sm:table-cell">
        {/* Só o nome antes do @: o domínio é o mesmo em todas as linhas e
            só empurrava a coluna de valor para fora. */}
        {(entry.actor_email ?? 'desconhecido').split('@')[0]}
      </TableCell>

      <TableCell className="py-3 text-right text-sm font-medium tabular-nums text-slate-900 dark:text-slate-100">
        {valor !== undefined && valor !== 0 ? formatCurrency(Math.abs(valor)) : '—'}
      </TableCell>
    </TableRow>
  )
}
