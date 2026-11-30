'use client'

/**
 * Download do aplicativo: detecta o sistema e oferece o arquivo certo.
 *
 * ANTES OFERECIA SEMPRE O WINDOWS. Quem abria a tela num Mac via um botão
 * azul dizendo "Baixar para Windows" e, abaixo, uma letrinha avisando que
 * aquilo não servia para ele. A tela sabia que o arquivo era inútil e
 * oferecia assim mesmo.
 *
 * Agora o botão principal é o do sistema de quem está olhando, e os outros
 * ficam como alternativa — para quem baixa no notebook e leva num pen
 * drive para o computador do caixa.
 *
 * O aviso de segurança também muda com o sistema: o Windows mostra a tela
 * azul do SmartScreen, o macOS diz que o app "está danificado". São sustos
 * diferentes e exigem instruções diferentes.
 *
 * Nada aqui deixa o download mais rápido: o arquivo sai dos servidores do
 * GitHub e a velocidade é deles. O que dá para fazer é não deixar a pessoa
 * no escuro enquanto espera.
 */

import { createContext, useContext, useEffect, useState } from 'react'
import {
  Download,
  Check,
  Copy,
  FolderDown,
  ExternalLink,
  Fingerprint,
  ShieldCheck,
} from 'lucide-react'
import type { ArquivoDoApp, Plataforma } from '@/lib/queries/desktop-release'
import {
  detectarSistema,
  escolherArquivo,
  type Sistema,
} from '@/lib/utils/detectar-sistema'

export type { Sistema }

interface Contexto {
  sistema: Sistema
  /** O arquivo escolhido para este sistema, se existir na release. */
  escolhido: ArquivoDoApp | null
  /** Os demais, oferecidos como alternativa. */
  outros: ArquivoDoApp[]
  trocar: (p: Plataforma) => void
  /** Falso até o navegador responder; evita decidir no servidor. */
  detectado: boolean
}

const Ctx = createContext<Contexto | null>(null)

function useDownload(): Contexto {
  const c = useContext(Ctx)
  if (!c) throw new Error('Use dentro de <ProvedorDeDownload>')
  return c
}

const ROTULOS: Record<Plataforma, string> = {
  windows: 'Windows',
  'mac-arm64': 'Mac (Apple Silicon)',
  'mac-x64': 'Mac (Intel)',
}

export function ProvedorDeDownload({
  arquivos,
  children,
}: {
  arquivos: ArquivoDoApp[]
  children: React.ReactNode
}) {
  // Começa no Windows para o servidor e o cliente renderizarem a mesma
  // coisa — o React reclama de diferença entre os dois. A detecção roda
  // logo depois de montar e corrige em um quadro.
  const [sistema, setSistema] = useState<Sistema>('windows')
  const [detectado, setDetectado] = useState(false)
  const [manual, setManual] = useState<Plataforma | null>(null)

  useEffect(() => {
    setSistema(detectarSistema(navigator.userAgent, navigator.maxTouchPoints))
    setDetectado(true)
  }, [])

  const escolhido = manual
    ? (arquivos.find((a) => a.plataforma === manual) ?? null)
    : escolherArquivo(sistema, arquivos)

  const outros = arquivos.filter((a) => a.plataforma !== escolhido?.plataforma)

  return (
    <Ctx.Provider value={{ sistema, escolhido, outros, trocar: setManual, detectado }}>
      {children}
    </Ctx.Provider>
  )
}

// ─────────────────────────────────────────────
//  Botão
// ─────────────────────────────────────────────

export function BotaoBaixar({ urlDeReserva }: { urlDeReserva: string }) {
  const { escolhido, outros, trocar, sistema } = useDownload()
  const [noApp, setNoApp] = useState(false)
  const [comecou, setComecou] = useState(false)

  useEffect(() => {
    setNoApp(/electron/i.test(navigator.userAgent))
  }, [])

  if (noApp) {
    return (
      <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400">
        <Check className="h-4 w-4 shrink-0" aria-hidden />
        Você já está usando o aplicativo instalado.
      </div>
    )
  }

  const url = escolhido?.downloadUrl ?? urlDeReserva
  const rotulo = escolhido ? ROTULOS[escolhido.plataforma] : 'Windows'

  return (
    <div className="space-y-3">
      <a
        href={url}
        rel="noopener"
        onClick={() => setComecou(true)}
        className="nx-enter-rise group inline-flex w-full items-center justify-center gap-2.5 rounded-xl bg-primary px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-primary/20 transition-all hover:bg-primary/90 hover:shadow-primary/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 active:scale-[0.99] sm:w-auto dark:focus-visible:ring-offset-slate-900"
      >
        <Download className="h-5 w-5 transition-transform group-hover:translate-y-0.5" aria-hidden />
        Baixar para {rotulo}
      </a>

      {/* O tamanho fica ao lado do botão, não escondido no rodapé: é a
          informação que decide se a pessoa baixa agora ou mais tarde. */}
      {escolhido && (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          <span className="font-mono text-[11px]">{escolhido.fileName}</span>
          {' · '}
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            {escolhido.sizeMB} MB
          </span>
          {' · leva alguns minutos em internet lenta'}
        </p>
      )}

      {comecou && (
        <div className="nx-enter-fade-up flex items-start gap-2.5 rounded-xl border border-primary/20 bg-primary/5 px-3.5 py-3 text-xs text-slate-700 dark:border-primary/25 dark:bg-primary/10 dark:text-slate-300">
          <FolderDown className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
          <p className="leading-relaxed">
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              O download começou.
            </span>{' '}
            O andamento aparece no seu navegador, não aqui. Quando terminar, o
            arquivo estará na pasta <strong>Downloads</strong>. Pode fechar esta
            página — o download continua.
          </p>
        </div>
      )}

      {/* As outras versões ficam à vista: é comum baixar no notebook e
          levar num pen drive para o computador do caixa. */}
      {outros.length > 0 && (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
          <span>Também disponível para</span>
          {outros.map((a, i) => (
            <span key={a.plataforma} className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => trocar(a.plataforma)}
                className="font-medium text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                {ROTULOS[a.plataforma]}
              </button>
              {i < outros.length - 1 && <span aria-hidden>·</span>}
            </span>
          ))}
        </p>
      )}

      {sistema === 'outro' && (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Não reconheci este sistema — escolha acima o do computador onde o
          NexSales vai rodar.
        </p>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────
//  Aviso de segurança, por sistema
// ─────────────────────────────────────────────

export function AvisoDoSistema() {
  const { escolhido } = useDownload()
  const ehMac = escolhido?.plataforma.startsWith('mac') ?? false

  return (
    <section className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5 dark:border-amber-500/20 dark:bg-amber-500/8">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-amber-900 dark:text-amber-300">
        <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden />
        {ehMac
          ? 'O Mac vai dizer que o app está danificado. Não está.'
          : 'O Windows vai dizer que o arquivo é suspeito. É esperado.'}
      </h2>

      <div className="mt-2.5 space-y-2.5 text-xs leading-relaxed text-amber-900/90 dark:text-amber-200/80">
        <p>
          Este aplicativo não tem assinatura digital — o certificado custa caro
          e ainda não compramos um. Sem ele,{' '}
          {ehMac
            ? 'o macOS bloqueia qualquer programa baixado fora da App Store, seguro ou não.'
            : 'o Windows mostra uma tela azul do SmartScreen em qualquer programa, seguro ou não.'}{' '}
          O aviso é sobre o certificado que falta, não sobre o que o arquivo faz.
        </p>

        {ehMac ? (
          <div className="space-y-1.5">
            <p className="font-medium text-amber-900 dark:text-amber-200">
              Depois de arrastar o NexSales para a pasta Aplicativos: clique nele
              com o <strong>botão direito</strong> (ou Control + clique) e
              escolha{' '}
              <span className="rounded bg-amber-200/60 px-1.5 py-0.5 dark:bg-amber-500/20">
                Abrir
              </span>
              . Na caixa que aparecer, clique em{' '}
              <span className="rounded bg-amber-200/60 px-1.5 py-0.5 dark:bg-amber-500/20">
                Abrir
              </span>{' '}
              de novo. Só precisa fazer isso na primeira vez.
            </p>
            <p>
              Abrir com dois cliques não funciona — o macOS só oferece a opção
              de prosseguir pelo menu do botão direito.
            </p>
          </div>
        ) : (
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
        )}
      </div>
    </section>
  )
}

// ─────────────────────────────────────────────
//  Procedência
// ─────────────────────────────────────────────

/**
 * De onde o arquivo vem e como conferir que é ele mesmo.
 *
 * Esta é a parte que separa um download legítimo de um suspeito: endereço
 * verificável e impressão digital publicada. O SHA-512 já existia no
 * latest.yml de toda release — a tela só não mostrava. Acompanha o arquivo
 * escolhido: cada sistema tem o seu, e mostrar o errado faria a conferência
 * falhar num arquivo intacto.
 */
export function Procedencia({ releaseUrl }: { releaseUrl: string }) {
  const { escolhido } = useDownload()
  const [copiado, setCopiado] = useState(false)
  const sha512 = escolhido?.sha512 ?? null

  async function copiar() {
    if (!sha512) return
    try {
      await navigator.clipboard.writeText(sha512)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2000)
    } catch {
      // Sem área de transferência (navegador antigo, página sem HTTPS):
      // o valor continua visível na tela para copiar à mão.
    }
  }

  return (
    <div className="space-y-2.5 text-xs">
      <a
        href={releaseUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
      >
        Ver esta versão no GitHub
        <ExternalLink className="h-3 w-3" aria-hidden />
      </a>

      {sha512 && (
        <div className="flex items-start gap-2 text-slate-500 dark:text-slate-400">
          <Fingerprint className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="leading-relaxed">
              Impressão digital de{' '}
              <span className="font-mono text-[10px]">{escolhido?.fileName}</span>{' '}
              (SHA-512), para conferir que o que você baixou é exatamente o que
              foi publicado:
            </p>
            <div className="mt-1.5 flex items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded-md bg-slate-100 px-2 py-1 font-mono text-[10px] text-slate-600 dark:bg-white/5 dark:text-slate-400">
                {sha512}
              </code>
              <button
                type="button"
                onClick={copiar}
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 px-2 py-1 font-medium text-slate-600 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 dark:border-white/10 dark:text-slate-400 dark:hover:bg-white/5"
              >
                {copiado ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" aria-hidden />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" aria-hidden />
                    Copiar
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
