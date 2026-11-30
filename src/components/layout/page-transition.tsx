'use client'

import { usePathname } from 'next/navigation'

/**
 * Fades each route into place.
 *
 * Deliberately CSS, not framer-motion. A JS-driven `initial="hidden"` here
 * would ship every page to the browser as `opacity: 0` and leave the whole
 * app blank until hydration finished — on a slow phone that is a few seconds
 * of nothing, and if hydration ever fails it is permanent.
 *
 * The `key` restarts the animation on every navigation: React swaps the
 * element, the browser sees a fresh node and replays the keyframes.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()

  // `h-full` não é detalhe: sem ele este div fica com altura automática,
  // e o `h-full` de TODA tela que se organiza em coluna (produtos,
  // dashboard, clientes, auditoria) resolve contra ele — ou seja, não
  // significa nada. As telas pareciam caber só quando o conteúdo era
  // pequeno o bastante para caber por acaso.
  //
  // `min-h-0` deixa o filho encolher; sem isso uma lista grande voltaria a
  // empurrar a moldura para fora da tela.
  return (
    <div key={pathname} className="nx-enter-fade-up h-full min-h-0">
      {children}
    </div>
  )
}
