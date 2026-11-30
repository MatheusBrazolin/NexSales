import { KpiCards } from '@/components/dashboard/kpi-cards'
import { SalesChart } from '@/components/dashboard/sales-chart'
import { ProductsPanel } from '@/components/dashboard/products-panel'
import { RecentSales } from '@/components/dashboard/recent-sales'
import { getDashboardOverview, type DashboardOverview } from '@/lib/queries/dashboard'
import { requireAdmin } from '@/lib/auth/roles'
import { tryQuery } from '@/lib/supabase/try-query'
import { OfflineBanner } from '@/components/offline/offline-banner'

const VAZIO: DashboardOverview = {
  metrics: {
    todayTotal: 0,
    yesterdayTotal: 0,
    monthTotal: 0,
    lastMonthTotal: 0,
    avgTicket: 0,
    lowStockCount: 0,
    todayCount: 0,
    monthCount: 0,
    recentSales: [],
  },
  chart: [],
  topProducts: [],
  lowStock: [],
}

export default async function DashboardPage() {
  await requireAdmin()

  // Uma ida ao banco, não cinco. Antes eram três consultas que a página
  // esperava mais duas que só começavam depois — e o custo era o número
  // de viagens, não o tamanho delas.
  //
  // Medido em produção, 8 rodadas intercaladas com as outras telas para a
  // variação de rede não favorecer ninguém:
  //
  //   /dashboard  617 ms -> 200 ms
  //   /vendas     277 ms -> 255 ms
  //   /produtos   217 ms -> 235 ms
  //
  // Era a tela mais lenta, o dobro das outras. Passou a ser a mais rápida.
  const { data: overview, offline } = await tryQuery(() => getDashboardOverview(), VAZIO)
  const { metrics } = overview

  return (
    // A tela cabe na tela (regra 7): cabeçalho, indicadores e gráfico ficam
    // parados; as listas de baixo rolam dentro de si. Rolar a página inteira
    // escondia os números do dia — que são o motivo de abrir o dashboard.
    <div className="flex h-full min-h-0 flex-col gap-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold text-slate-900 dark:text-slate-100 tracking-tight">Dashboard</h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm">Visão geral do seu negócio</p>
      </div>

      {offline && (
        <OfflineBanner message="Sem conexão — exibindo zeros. Os dados serão atualizados quando a internet retornar." />
      )}

      <KpiCards
        todayTotal={metrics.todayTotal}
        yesterdayTotal={metrics.yesterdayTotal}
        monthTotal={metrics.monthTotal}
        lastMonthTotal={metrics.lastMonthTotal}
        avgTicket={metrics.avgTicket}
        lowStockCount={metrics.lowStockCount}
        todayCount={metrics.todayCount}
        monthCount={metrics.monthCount}
      />

      <SalesChart data={overview.chart} />

      {/* `lg:grid-rows-[minmax(0,1fr)]` e o que faltava: linha de grade
          dimensiona pelo CONTEUDO por padrao, entao `flex-1` definia a
          altura da grade e a linha estourava assim mesmo. Com minmax(0,1fr)
          a linha obedece a altura e os cartoes rolam por dentro.

          Só a partir de `lg`: no celular as duas colunas viram duas linhas
          empilhadas, e ali rolar a página é o comportamento certo. */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-5 lg:grid-cols-3 lg:grid-rows-[minmax(0,1fr)]">
        <div className="flex min-h-0 flex-col lg:col-span-2">
          <RecentSales sales={metrics.recentSales} />
        </div>
        {/* Um cartão só, com as duas listas alternadas por um botão.
            Eram dois empilhados aqui e nenhum cabia: o de cima mostrava
            três produtos e o de baixo aparecia cortado na primeira linha.

            Sem Suspense: os dados já vieram na mesma chamada, então não
            há nada para esperar — e um esqueleto que pisca por 0 ms é
            pior do que nenhum. */}
        <div className="flex min-h-0 flex-col">
          <ProductsPanel topProducts={overview.topProducts} lowStock={overview.lowStock} />
        </div>
      </div>
    </div>
  )
}
