import 'server-only'
import { parseSha512 } from '@/lib/utils/latest-yml'

/**
 * Dados da última versão publicada do aplicativo de desktop.
 *
 * A tela de download não dizia QUAL versão nem DE QUANDO era o instalador.
 * Em 28/11/2026 a última publicada tinha cinco meses, e nada na tela
 * avisava — o dono instalaria no caixa uma versão sem metade do sistema.
 *
 * Desde 30/11/2026 também traz a PROCEDÊNCIA: o endereço de onde o arquivo
 * sai e a impressão digital (SHA-512) que o electron-builder já publica no
 * latest.yml. Baixar um .exe de 157 MB que o Windows vai marcar como
 * suspeito exige poder conferir de onde ele veio — sem isso a tela pede
 * confiança cega, e é exatamente assim que golpe funciona.
 *
 * Falha em silêncio de propósito: se a API do GitHub estiver fora do ar ou
 * com limite de requisições estourado, a tela continua oferecendo o
 * download, só sem o detalhe da versão. Deixar de baixar porque não deu
 * para ler o número seria pior.
 */

export interface DesktopRelease {
  version: string
  publishedAt: string
  sizeMB: number | null
  /** Há quantos dias este instalador foi publicado. */
  ageInDays: number
  /** Nome exato do arquivo que vai cair na pasta Downloads. */
  fileName: string | null
  /** Endereço do arquivo nesta versão, não o atalho /latest/. */
  downloadUrl: string | null
  /** Página da release no GitHub, para quem quiser conferir a origem. */
  releaseUrl: string
  /** Impressão digital publicada pelo electron-builder (base64). */
  sha512: string | null
}

const REPO = process.env.NEXT_PUBLIC_DESKTOP_REPO || 'MatheusBrazolin/NexSales'

/** Atalho estável, usado quando não deu para ler os dados da release. */
export const FALLBACK_DOWNLOAD_URL =
  process.env.NEXT_PUBLIC_DESKTOP_DOWNLOAD_URL ||
  `https://github.com/${REPO}/releases/latest/download/NexSales-Instalador.exe`

export async function getDesktopRelease(): Promise<DesktopRelease | null> {
  try {
    const response = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json' },
      // Uma consulta por hora basta: a release muda quando alguém publica,
      // não a cada visita. Também mantém a tela longe do limite da API.
      next: { revalidate: 3600 },
    })

    if (!response.ok) return null

    const data = (await response.json()) as {
      tag_name?: string
      published_at?: string
      html_url?: string
      assets?: { name?: string; size?: number; browser_download_url?: string }[]
    }

    if (!data.tag_name || !data.published_at) return null

    const exe = data.assets?.find((a) => a.name?.toLowerCase().endsWith('.exe'))

    return {
      version: data.tag_name,
      publishedAt: data.published_at,
      sizeMB: exe?.size ? Math.round(exe.size / 1024 / 1024) : null,
      // Calculado aqui, junto do dado, e não na tela: a idade é um fato
      // sobre a release, não uma decisão de renderização.
      ageInDays: Math.floor(
        (Date.now() - new Date(data.published_at).getTime()) / 86_400_000,
      ),
      fileName: exe?.name ?? null,
      downloadUrl: exe?.browser_download_url ?? null,
      releaseUrl: data.html_url ?? `https://github.com/${REPO}/releases/latest`,
      sha512: await getSha512(data.tag_name),
    }
  } catch {
    return null
  }
}

/**
 * Lê o SHA-512 do latest.yml — o mesmo arquivo que o atualizador automático
 * usa para conferir o download. Já está publicado em toda release; a tela
 * só não mostrava.
 *
 * Erro aqui não derruba o resto: a procedência some, o download fica.
 */
async function getSha512(tag: string): Promise<string | null> {
  try {
    const r = await fetch(
      `https://github.com/${REPO}/releases/download/${tag}/latest.yml`,
      { next: { revalidate: 3600 } },
    )
    if (!r.ok) return null
    return parseSha512(await r.text())
  } catch {
    return null
  }
}
