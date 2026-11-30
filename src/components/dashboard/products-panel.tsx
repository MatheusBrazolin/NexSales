'use client'

/**
 * Mais vendidos e estoque baixo no MESMO cartão, alternados por um botão.
 *
 * ERAM DOIS CARTÕES EMPILHADOS na coluna da direita, e nenhum dos dois
 * cabia: o de cima mostrava três produtos, o de baixo aparecia cortado na
 * metade da primeira linha. Duas listas disputando a mesma altura dão duas
 * listas ilegíveis.
 *
 * São a mesma pergunta vista de dois lados — "o que sai" e "o que está
 * acabando" —, então ocupam o mesmo espaço e o dono escolhe qual ver. Cada
 * uma passa a ter a altura inteira da coluna.
 *
 * O número de itens em falta fica no próprio botão: esconder a lista atrás
 * de uma aba não pode esconder o aviso, senão a troca piora o que o cartão
 * de antes fazia bem.
 */

import { useState } from 'react'
import Link from 'next/link'
import { TrendingUp, AlertTriangle, PackageCheck, ArrowRight } from 'lucide-react'
import { Card, CardContent, CardHeader } from '@/components/ui/card'

export interface TopProduct {
  id: string
  name: string
  code: string
  total: number
}

export interface LowStockProduct {
  id: string
  name: string
  stock_quantity: number
  min_stock: number
}

interface ProductsPanelProps {
  topProducts: TopProduct[]
  lowStock: LowStockProduct[]
}

type Aba = 'vendidos' | 'estoque'

export function ProductsPanel({ topProducts, lowStock }: ProductsPanelProps) {
  const [aba, setAba] = useState<Aba>('vendidos')
  const emFalta = lowStock.length

  return (
    <Card className="flex min-h-0 max-h-full flex-col overflow-hidden border-slate-200/80 shadow-sm dark:border-white/8 dark:bg-slate-800/60">
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-3">
        <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-slate-100">
          {aba === 'vendidos' ? (
            <>
              <TrendingUp className="h-4 w-4 shrink-0 text-green-500" aria-hidden />
              Mais vendidos
            </>
          ) : (
            <>
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" aria-hidden />
              Estoque baixo
            </>
          )}
        </h2>

        {/* Controle segmentado: as duas opções ficam visíveis ao mesmo tempo,
            então dá para ver que existe a outra lista sem precisar clicar. */}
        <div
          role="tablist"
          aria-label="O que mostrar"
          className="flex shrink-0 items-center gap-0.5 rounded-lg bg-slate-100 p-0.5 dark:bg-white/5"
        >
          <BotaoAba
            ativa={aba === 'vendidos'}
            onClick={() => setAba('vendidos')}
            label="Vendidos"
          />
          <BotaoAba
            ativa={aba === 'estoque'}
            onClick={() => setAba('estoque')}
            label="Estoque"
            contador={emFalta}
          />
        </div>
      </CardHeader>

      <CardContent className="min-h-0 flex-1 overflow-y-auto pt-0">
        {aba === 'vendidos' ? (
          <ListaVendidos products={topProducts} />
        ) : (
          <ListaEstoque products={lowStock} />
        )}
      </CardContent>
    </Card>
  )
}

function BotaoAba({
  ativa,
  onClick,
  label,
  contador = 0,
}: {
  ativa: boolean
  onClick: () => void
  label: string
  contador?: number
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={ativa}
      onClick={onClick}
      className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
        ativa
          ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-slate-100'
          : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
      }`}
    >
      {label}
      {contador > 0 && (
        <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold tabular-nums text-white">
          {contador}
        </span>
      )}
    </button>
  )
}

const CORES_DO_POSTO = ['bg-amber-400', 'bg-slate-400', 'bg-orange-400']

function ListaVendidos({ products }: { products: TopProduct[] }) {
  if (products.length === 0) {
    return (
      <Vazio
        icone={<TrendingUp className="h-7 w-7 text-slate-300 dark:text-slate-600" aria-hidden />}
        titulo="Sem vendas ainda"
        texto="Assim que as primeiras vendas entrarem, os produtos que mais saem aparecem aqui."
      />
    )
  }

  const maior = products[0].total

  return (
    <div className="space-y-3">
      {products.map((product, indice) => {
        const pct = maior > 0 ? (product.total / maior) * 100 : 0
        return (
          <div
            key={product.id}
            className="nx-enter-fade-up nx-stagger flex items-center gap-3"
            style={{ '--nx-index': indice + 1 } as React.CSSProperties}
          >
            <span
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold tabular-nums ${
                CORES_DO_POSTO[indice]
                  ? `${CORES_DO_POSTO[indice]} text-white`
                  : 'bg-slate-200 text-slate-600 dark:bg-white/10 dark:text-slate-400'
              }`}
            >
              {indice + 1}
            </span>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                  {product.name}
                </p>
                <span className="shrink-0 text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                  {product.total} un.
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
                <div
                  className="h-full rounded-full bg-green-500 transition-[width] duration-500"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function ListaEstoque({ products }: { products: LowStockProduct[] }) {
  if (products.length === 0) {
    return (
      <Vazio
        icone={<PackageCheck className="h-7 w-7 text-green-500" aria-hidden />}
        titulo="Tudo em ordem"
        texto="Nenhum produto abaixo do estoque mínimo."
      />
    )
  }

  return (
    <div className="space-y-2">
      {products.map((product, indice) => {
        // A barra mostra o quanto AINDA TEM em relação ao mínimo: quase
        // vazia quer dizer "falta muito", que é a leitura procurada aqui.
        const minimo = product.min_stock > 0 ? product.min_stock : 1
        const pct = Math.min(100, (product.stock_quantity / minimo) * 100)
        const zerado = product.stock_quantity <= 0

        return (
          <Link
            key={product.id}
            href={`/produtos/${product.id}`}
            className="nx-enter-fade-up nx-stagger group flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 dark:hover:bg-white/5"
            style={{ '--nx-index': indice + 1 } as React.CSSProperties}
          >
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                  {product.name}
                </p>
                <span className="shrink-0 text-xs font-semibold tabular-nums">
                  <span className={zerado ? 'text-red-600 dark:text-red-400' : 'text-amber-600 dark:text-amber-400'}>
                    {product.stock_quantity}
                  </span>
                  <span className="text-slate-400 dark:text-slate-500"> / {product.min_stock}</span>
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
                <div
                  className={`h-full rounded-full transition-[width] duration-500 ${
                    zerado ? 'bg-red-500' : 'bg-amber-500'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
            <ArrowRight
              className="h-3.5 w-3.5 shrink-0 text-slate-300 transition-colors group-hover:text-slate-600 dark:text-slate-600 dark:group-hover:text-slate-300"
              aria-hidden
            />
          </Link>
        )
      })}
    </div>
  )
}

function Vazio({
  icone,
  titulo,
  texto,
}: {
  icone: React.ReactNode
  titulo: string
  texto: string
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 py-8 text-center">
      {icone}
      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{titulo}</p>
      <p className="max-w-[28ch] text-xs text-slate-500 dark:text-slate-400">{texto}</p>
    </div>
  )
}
