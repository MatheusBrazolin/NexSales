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
    <TelaDeDownload release={release} urlDeReserva={FALLBACK_DOWNLOAD_URL} />
  )
}
