/**
 * A tela de download, separada da busca de dados.
 *
 * A rota faz login e busca a release; aqui só se desenha. Separado assim a
 * tela pode ser aberta com dados de exemplo para conferir layout e rolagem
 * sem precisar de sessão nem do banco de producao.
 */

import {
  AlertTriangle,
  MonitorDown,
  ShieldCheck,
  WifiOff,
  MousePointerClick,
  PackageOpen,
} from 'lucide-react'
import { BotaoBaixar, Procedencia } from './download-app'
import type { DesktopRelease } from '@/lib/queries/desktop-release'
import { formatBRDateTime } from '@/lib/utils/datetime'

export function TelaDeDownload({
  release,
  url,
}: {
  release: DesktopRelease | null
  url: string
}) {
  return (

    <div className="h-full min-h-0 overflow-y-auto">
      <div className="mx-auto max-w-4xl space-y-5 pb-2">
        {/* ---------------------------------------------------------------
            O produto, não só o arquivo
        --------------------------------------------------------------- */}
        <section className="nx-enter-rise overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-white/8 dark:bg-slate-800/60">
          <div className="grid gap-6 p-6 sm:p-7 lg:grid-cols-[1fr_auto] lg:items-center">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-primary">
                  <MonitorDown className="h-3 w-3" aria-hidden />
                  Aplicativo para o caixa
                </span>
                <h1 className="font-heading text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                  NexSales para Windows
                </h1>
                <p className="max-w-prose text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  O mesmo sistema do site, numa janela própria no computador do
                  caixa. Mesmo login, mesmos dados — e continua vendendo se a
                  internet cair.
                </p>
              </div>

              <BotaoBaixar
                url={url}
                fileName={release?.fileName ?? 'NexSales-Instalador.exe'}
                sizeMB={release?.sizeMB ?? null}
              />

              {release && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Versão{' '}
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {release.version}
                  </span>
                  {' · publicada em '}
                  {formatBRDateTime(release.publishedAt).split(' às ')[0]}
                </p>
              )}
            </div>

            <TelaDoProduto />
          </div>

          {release && release.ageInDays > 60 && (
            <p className="flex items-start gap-2 border-t border-amber-200 bg-amber-50 px-6 py-3 text-xs text-amber-900 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300">
              <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
              <span>
                Este instalador foi publicado há {release.ageInDays} dias. O
                sistema no site continua atualizado — quem instalar esta versão
                no caixa fica sem o que mudou desde então.
              </span>
            </p>
          )}
        </section>

        {/* ---------------------------------------------------------------
            O aviso do Windows, à frente e não escondido
        --------------------------------------------------------------- */}
        <section className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5 dark:border-amber-500/20 dark:bg-amber-500/8">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-amber-900 dark:text-amber-300">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden />
            O Windows vai dizer que o arquivo é suspeito. É esperado.
          </h2>
          <div className="mt-2.5 space-y-2.5 text-xs leading-relaxed text-amber-900/90 dark:text-amber-200/80">
            <p>
              Este instalador não tem assinatura digital — o certificado custa
              caro e ainda não compramos um. Sem ele, o Windows mostra uma tela
              azul do <strong>SmartScreen</strong> em qualquer programa, seguro
              ou não. O aviso é sobre o certificado que falta, não sobre o que o
              arquivo faz.
            </p>
            <p className="font-medium text-amber-900 dark:text-amber-200">
              Quando a tela azul aparecer: clique em{' '}
              <span className="rounded bg-amber-200/60 px-1.5 py-0.5 dark:bg-amber-500/20">
                Mais informações
              </span>{' '}
              e depois em{' '}
              <span className="rounded bg-amber-200/60 px-1.5 py-0.5 dark:bg-amber-500/20">
                Executar assim mesmo
              </span>
              .
            </p>
          </div>
        </section>

        {/* ---------------------------------------------------------------
            O que acontece depois de clicar
        --------------------------------------------------------------- */}
        <section className="grid gap-3 sm:grid-cols-3">
          <Passo
            numero={1}
            icone={MousePointerClick}
            titulo="Baixe"
            texto="O arquivo vai para a pasta Downloads. O andamento aparece no navegador."
          />
          <Passo
            numero={2}
            icone={PackageOpen}
            titulo="Abra o arquivo"
            texto="Siga o instalador. Ele cria um atalho do NexSales na área de trabalho."
          />
          <Passo
            numero={3}
            icone={WifiOff}
            titulo="Entre uma vez"
            texto="Depois do primeiro login online, o caixa continua vendendo mesmo sem internet."
          />
        </section>

        {/* ---------------------------------------------------------------
            Procedência
        --------------------------------------------------------------- */}
        <section className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-5 dark:border-white/8 dark:bg-white/[0.02]">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            De onde vem este arquivo
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            O instalador é montado automaticamente a cada versão e publicado no
            repositório do projeto no GitHub. Ninguém envia o arquivo à mão.
          </p>
          <div className="mt-3">
            <Procedencia
              releaseUrl={
                release?.releaseUrl ??
                'https://github.com/MatheusBrazolin/NexSales/releases/latest'
              }
              sha512={release?.sha512 ?? null}
            />
          </div>
        </section>

        <p className="text-xs text-slate-400 dark:text-slate-500">
          O dono acompanha as vendas pelo celular ou pelo site. Este download é
          só para instalar o ponto de venda no computador.
        </p>
      </div>
    </div>
  )
}

function Passo({
  numero,
  icone: Icone,
  titulo,
  texto,
}: {
  numero: number
  icone: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>
  titulo: string
  texto: string
}) {
  return (
    <div
      className="nx-enter-fade-up nx-stagger rounded-xl border border-slate-200/80 bg-white p-4 dark:border-white/8 dark:bg-slate-800/60"
      style={{ '--nx-index': numero } as React.CSSProperties}
    >
      <div className="flex items-center gap-2">
        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold tabular-nums text-primary">
          {numero}
        </span>
        <Icone className="h-4 w-4 text-slate-400 dark:text-slate-500" aria-hidden />
      </div>
      <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
        {titulo}
      </p>
      <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
        {texto}
      </p>
    </div>
  )
}

/**
 * Miniatura do PDV, desenhada em CSS.
 *
 * Não é uma foto: um print de verdade teria que ser recortado, pesaria
 * algumas centenas de KB e envelheceria a cada mudança de tela. Isto custa
 * zero byte e dá à página a cara de produto que ela precisa ter.
 *
 * Decorativa — nada aqui é informação que exista só na imagem.
 */
function TelaDoProduto() {
  return (
    <div
      aria-hidden
      className="nx-enter-fade-up hidden w-[260px] shrink-0 select-none overflow-hidden rounded-xl border border-slate-200 bg-slate-900 shadow-xl shadow-slate-900/10 lg:block dark:border-white/10"
    >
      {/* Barra da janela */}
      <div className="flex items-center gap-1.5 border-b border-white/5 bg-slate-800 px-3 py-2">
        <span className="h-2 w-2 rounded-full bg-red-400/70" />
        <span className="h-2 w-2 rounded-full bg-amber-400/70" />
        <span className="h-2 w-2 rounded-full bg-emerald-400/70" />
        <span className="ml-1.5 text-[9px] font-medium text-slate-400">NexSales</span>
      </div>

      <div className="flex h-[160px]">
        {/* Menu lateral */}
        <div className="w-10 shrink-0 space-y-1.5 border-r border-white/5 bg-slate-800/50 p-2">
          <div className="h-1.5 w-full rounded-full bg-primary/70" />
          <div className="h-1.5 w-3/4 rounded-full bg-white/10" />
          <div className="h-1.5 w-full rounded-full bg-white/10" />
          <div className="h-1.5 w-2/3 rounded-full bg-white/10" />
        </div>

        {/* Itens da venda */}
        <div className="flex-1 space-y-2 p-2.5">
          <div className="h-1.5 w-1/3 rounded-full bg-white/15" />
          {[90, 70, 80].map((largura, i) => (
            <div key={i} className="flex items-center gap-1.5">
              <div className="h-3.5 w-3.5 shrink-0 rounded bg-white/8" />
              <div className="h-1.5 rounded-full bg-white/10" style={{ width: `${largura}%` }} />
            </div>
          ))}
          <div className="!mt-3 space-y-1.5 rounded-md bg-emerald-500/10 p-2">
            <div className="h-1.5 w-1/4 rounded-full bg-emerald-400/40" />
            <div className="h-2.5 w-1/2 rounded-full bg-emerald-400/70" />
          </div>
        </div>
      </div>
    </div>
  )
}
