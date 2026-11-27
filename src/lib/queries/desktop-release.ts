import 'server-only'

/**
 * Dados da última versão publicada do aplicativo de desktop.
 *
 * A tela de download não dizia QUAL versão nem DE QUANDO era o instalador.
 * Em 28/11/2026 a última publicada tinha cinco meses, e nada na tela
 * avisava — o dono instalaria no caixa uma versão sem metade do sistema.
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
}

const REPO = process.env.NEXT_PUBLIC_DESKTOP_REPO || 'MatheusBrazolin/NexSales'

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
      assets?: { name?: string; size?: number }[]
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
    }
  } catch {
    return null
  }
}
