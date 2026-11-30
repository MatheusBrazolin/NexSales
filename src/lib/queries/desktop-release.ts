import 'server-only'
import { parseSha512PorArquivo } from '@/lib/utils/latest-yml'

/**
 * Dados da última versão publicada do aplicativo de desktop.
 *
 * A tela de download não dizia QUAL versão nem DE QUANDO era o instalador.
 * Em 28/11/2026 a última publicada tinha cinco meses, e nada na tela
 * avisava — o dono instalaria no caixa uma versão sem metade do sistema.
 *
 * Desde 30/11/2026 traz a PROCEDÊNCIA (endereço e impressão digital, que o
 * electron-builder já publicava e a tela ignorava) e UM ARQUIVO POR
 * SISTEMA: a tela oferecia "Baixar para Windows" a quem estava no Mac.
 *
 * Falha em silêncio de propósito: se a API do GitHub estiver fora do ar ou
 * com limite de requisições estourado, a tela continua oferecendo o
 * download, só sem o detalhe da versão. Deixar de baixar porque não deu
 * para ler o número seria pior.
 */

export type Plataforma = 'windows' | 'mac-arm64' | 'mac-x64'

export interface ArquivoDoApp {
  plataforma: Plataforma
  fileName: string
  sizeMB: number
  downloadUrl: string
  /** Impressão digital publicada pelo electron-builder (base64). */
  sha512: string | null
}

export interface DesktopRelease {
  version: string
  publishedAt: string
  /** Há quantos dias este instalador foi publicado. */
  ageInDays: number
  /** Página da release no GitHub, para quem quiser conferir a origem. */
  releaseUrl: string
  arquivos: ArquivoDoApp[]
}

const REPO = process.env.NEXT_PUBLIC_DESKTOP_REPO || 'MatheusBrazolin/NexSales'

/** Atalho estável, usado quando não deu para ler os dados da release. */
export const FALLBACK_DOWNLOAD_URL =
  process.env.NEXT_PUBLIC_DESKTOP_DOWNLOAD_URL ||
  `https://github.com/${REPO}/releases/latest/download/NexSales-Instalador.exe`

export const RELEASES_URL = `https://github.com/${REPO}/releases/latest`

/**
 * De que sistema é este arquivo, pelo nome.
 *
 * Nome é o que a release expõe. Se algum dia o artifactName mudar no
 * package.json, o arquivo some da tela em vez de aparecer no sistema
 * errado — some é o erro menos pior dos dois.
 */
function classificar(nome: string): Plataforma | null {
  const n = nome.toLowerCase()
  if (n.endsWith('.exe')) return 'windows'
  if (n.endsWith('.dmg')) {
    if (n.includes('arm64')) return 'mac-arm64'
    if (n.includes('x64')) return 'mac-x64'
  }
  return null
}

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

    const hashes = await getHashes(data.tag_name)

    const arquivos: ArquivoDoApp[] = []
    for (const asset of data.assets ?? []) {
      if (!asset.name || !asset.browser_download_url || !asset.size) continue
      const plataforma = classificar(asset.name)
      if (!plataforma) continue
      arquivos.push({
        plataforma,
        fileName: asset.name,
        sizeMB: Math.round(asset.size / 1024 / 1024),
        downloadUrl: asset.browser_download_url,
        sha512: hashes[asset.name] ?? null,
      })
    }

    return {
      version: data.tag_name,
      publishedAt: data.published_at,
      // Calculado aqui, junto do dado, e não na tela: a idade é um fato
      // sobre a release, não uma decisão de renderização.
      ageInDays: Math.floor(
        (Date.now() - new Date(data.published_at).getTime()) / 86_400_000,
      ),
      releaseUrl: data.html_url ?? RELEASES_URL,
      arquivos,
    }
  } catch {
    return null
  }
}

/**
 * Impressões digitais dos dois arquivos de metadados que o
 * electron-builder publica: latest.yml (Windows) e latest-mac.yml (Mac).
 *
 * Buscados em paralelo e com falha isolada: se um não existir — uma
 * release só de Windows, por exemplo — o outro ainda entra.
 */
async function getHashes(tag: string): Promise<Record<string, string>> {
  const nomes = ['latest.yml', 'latest-mac.yml']
  const partes = await Promise.all(
    nomes.map(async (nome) => {
      try {
        const r = await fetch(
          `https://github.com/${REPO}/releases/download/${tag}/${nome}`,
          { next: { revalidate: 3600 } },
        )
        if (!r.ok) return {}
        return parseSha512PorArquivo(await r.text())
      } catch {
        return {}
      }
    }),
  )
  return Object.assign({}, ...partes)
}
