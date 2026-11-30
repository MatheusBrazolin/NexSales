'use client'

/**
 * Botão de download e prova de procedência.
 *
 * O QUE ESTAVA ERRADO: era um link azul e nada mais. O arquivo tem 157 MB e
 * pode levar minutos; a tela não dizia o tamanho em lugar nenhum visível,
 * não dizia o nome do arquivo, não avisava que o Windows ia acusar o
 * instalador de suspeito e não mostrava de onde o arquivo vinha. Clicar
 * levava a um silêncio de dois minutos — e silêncio, num download de
 * executável, se lê como "deu errado" ou "isso é vírus".
 *
 * Nada aqui deixa o download mais rápido: o arquivo sai dos servidores do
 * GitHub e a velocidade é deles. O que dá para fazer é não deixar a pessoa
 * no escuro enquanto espera.
 */

import { useEffect, useState } from 'react'
import {
  Download,
  Check,
  Copy,
  Apple,
  FolderDown,
  ExternalLink,
  Fingerprint,
} from 'lucide-react'

interface BotaoBaixarProps {
  url: string
  fileName: string | null
  sizeMB: number | null
}

type Sistema = 'windows' | 'outro' | 'desconhecido'

export function BotaoBaixar({ url, fileName, sizeMB }: BotaoBaixarProps) {
  const [noApp, setNoApp] = useState(false)
  const [sistema, setSistema] = useState<Sistema>('desconhecido')
  const [comecou, setComecou] = useState(false)

  useEffect(() => {
    const ua = navigator.userAgent
    setNoApp(/electron/i.test(ua))
    // Só para avisar quem está em outro sistema que o arquivo é de Windows.
    // Não bloqueia: quem quiser baixar para levar num pen drive, baixa.
    setSistema(/windows|win32|win64/i.test(ua) ? 'windows' : 'outro')
  }, [])

  if (noApp) {
    return (
      <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400">
        <Check className="h-4 w-4 shrink-0" aria-hidden />
        Você já está usando o aplicativo instalado.
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <a
        href={url}
        rel="noopener"
        onClick={() => setComecou(true)}
        className="nx-enter-rise group inline-flex w-full items-center justify-center gap-2.5 rounded-xl bg-primary px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-primary/20 transition-all hover:bg-primary/90 hover:shadow-primary/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 active:scale-[0.99] sm:w-auto dark:focus-visible:ring-offset-slate-900"
      >
        <Download className="h-5 w-5 transition-transform group-hover:translate-y-0.5" aria-hidden />
        Baixar para Windows
      </a>

      {/* O tamanho fica ao lado do botão, não escondido no rodapé: é a
          informação que decide se a pessoa baixa agora ou mais tarde. */}
      <p className="text-xs text-slate-500 dark:text-slate-400">
        {fileName && <span className="font-mono text-[11px]">{fileName}</span>}
        {fileName && sizeMB && ' · '}
        {sizeMB && (
          <>
            <span className="font-semibold text-slate-700 dark:text-slate-300">{sizeMB} MB</span>
            {' · leva alguns minutos em internet lenta'}
          </>
        )}
      </p>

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

      {sistema === 'outro' && (
        <p className="flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400">
          <Apple className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
          Este computador não é Windows. O arquivo só instala no Windows — baixe
          no computador do caixa.
        </p>
      )}
    </div>
  )
}

/**
 * De onde o arquivo vem e como conferir que é ele mesmo.
 *
 * Esta é a parte que separa um download legítimo de um suspeito: endereço
 * verificável e impressão digital publicada. O SHA-512 já existia no
 * latest.yml de toda release — a tela só não mostrava.
 */
export function Procedencia({
  releaseUrl,
  sha512,
}: {
  releaseUrl: string
  sha512: string | null
}) {
  const [copiado, setCopiado] = useState(false)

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
              Impressão digital do arquivo (SHA-512), para conferir que o que
              você baixou é exatamente o que foi publicado:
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
