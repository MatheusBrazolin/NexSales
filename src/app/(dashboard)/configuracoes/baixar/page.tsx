import { AlertTriangle, MonitorDown } from 'lucide-react'
import { requireAuth } from '@/lib/auth/roles'
import { DownloadApp, DownloadInfo } from './download-app'
import { getDesktopRelease } from '@/lib/queries/desktop-release'
import { formatBRDateTime } from '@/lib/utils/datetime'

export default async function BaixarAppPage() {
  await requireAuth()

  const release = await getDesktopRelease()

  // Quantos dias tem o instalador que está no ar. Acima de 60, a tela
  // avisa: instalar uma versão velha no caixa significa operar sem o que
  // foi corrigido desde então.
  const diasDesdeAPublicacao = release
    ? Math.floor((Date.now() - new Date(release.publishedAt).getTime()) / 86_400_000)
    : null

  return (
    <div className="max-w-3xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <MonitorDown className="h-5 w-5 text-primary" />
          Baixar o aplicativo
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Versão para Windows, instalável no computador do caixa. Funciona como
          um programa fixo e continua operando mesmo se a internet cair.
        </p>
      </header>

      <div className="rounded-2xl border border-slate-200 dark:border-white/8 bg-gradient-to-br from-slate-50 to-white dark:from-slate-800/60 dark:to-slate-800/40 p-6 shadow-sm">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-medium uppercase tracking-wider text-primary">
            Aplicativo Desktop
          </span>
          <span className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            NexSales para Windows
          </span>
          <span className="text-sm text-slate-500 dark:text-slate-400">
            Mesmo sistema do site, numa janela própria. Login e dados são os
            mesmos — o que você vende aqui aparece em todo lugar.
          </span>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
          <DownloadApp />
          {release && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Versão <span className="font-medium text-slate-700 dark:text-slate-300">{release.version}</span>
              {release.sizeMB && <> · {release.sizeMB} MB</>}
              {' · publicada em '}
              {formatBRDateTime(release.publishedAt).split(' às ')[0]}
            </p>
          )}
        </div>

        {diasDesdeAPublicacao !== null && diasDesdeAPublicacao > 60 && (
          <p className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300">
            <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
            <span>
              Este instalador foi publicado há {diasDesdeAPublicacao} dias. O
              sistema no site continua atualizado — quem instalar esta versão no
              caixa fica sem o que mudou desde então.
            </span>
          </p>
        )}
      </div>

      <DownloadInfo />

      <p className="text-xs text-slate-400 dark:text-slate-500">
        O dono pode acompanhar as vendas pelo celular ou pelo site — o download
        aqui é só para instalar o ponto de venda no computador.
      </p>
    </div>
  )
}
