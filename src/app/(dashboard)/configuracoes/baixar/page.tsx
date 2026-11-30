/**
 * Baixar o aplicativo.
 *
 * ERA UM LINK NUM CARTÃO CINZA. A tela pedia que o dono baixasse um
 * executável de 157 MB sem mostrar o produto, sem dizer de onde o arquivo
 * vinha, e com o aviso mais importante — o Windows vai acusar este arquivo
 * de suspeito — escondido como o segundo de três cartõezinhos iguais.
 *
 * Uma página de download de .exe tem UM trabalho além de oferecer o
 * arquivo: provar que não é golpe. Quem baixa um instalador não assinado
 * vai levar um susto do SmartScreen; se a tela não avisar antes, o susto
 * vira desconfiança no sistema inteiro. Então o aviso vem à frente, em
 * primeira pessoa, com os passos exatos — e junto com ele a procedência:
 * endereço verificável e impressão digital.
 *
 * A tela do produto aparece porque isto é uma página de produto. Um botão
 * solto num fundo vazio é o que um site duvidoso entrega.
 */

import { requireAuth } from '@/lib/auth/roles'
import { TelaDeDownload } from './download-view'
import {
  getDesktopRelease,
  FALLBACK_DOWNLOAD_URL,
} from '@/lib/queries/desktop-release'

export const metadata = {
  title: 'Baixar o aplicativo',
}

export default async function BaixarAppPage() {
  await requireAuth()

  const release = await getDesktopRelease()

  return (
    <TelaDeDownload
      release={release}
      url={release?.downloadUrl ?? FALLBACK_DOWNLOAD_URL}
    />
  )
}
