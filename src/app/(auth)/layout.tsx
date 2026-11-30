/**
 * Moldura das telas de entrada.
 *
 * DUAS CORREÇÕES, as duas apontadas pelo dono.
 *
 * 1. Era uma landing page: manchete de vendas, bullets de funcionalidades,
 *    desenho de um dashboard falso. Material de venda mostrado para quem já
 *    comprou e abre isto toda manhã.
 *
 * 2. Na primeira correção eu tirei o excesso e deixei o VAZIO no lugar —
 *    uma tela branca com um seletor minúsculo no meio, num app que é todo
 *    escuro. Limpar não é esvaziar, e a tela de entrada não pode ter uma
 *    cara que o resto do sistema não tem.
 *
 * Agora: escura como o app, e o que sobrou na tela é grande o bastante
 * para ser o assunto dela.
 */

import Link from 'next/link'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    // `dark` fixo: a entrada acompanha o app, não o tema do sistema
    // operacional de quem abre.
    <div className="dark flex min-h-screen flex-col bg-slate-950 text-slate-100 [color-scheme:dark]">
      {/* Trama discreta e estática. Dá profundidade ao fundo sem virar as
          bolhas de brilho desfocadas que tiramos — ela não se move, não
          brilha e não compete com o formulário. */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 opacity-[0.035]"
        style={{
          backgroundImage:
            'linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          maskImage: 'radial-gradient(ellipse 80% 60% at 50% 40%, black, transparent)',
        }}
      />

      <header className="relative px-6 pt-8 sm:px-10 sm:pt-10">
        <Link
          href="/login"
          className="nx-enter-fade inline-flex items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
        >
          <span
            aria-hidden
            className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-base font-bold text-white"
          >
            N
          </span>
          <span className="text-[15px] font-semibold tracking-tight text-slate-100">
            NexSales
          </span>
        </Link>
      </header>

      <main className="relative flex flex-1 items-center justify-center px-6 py-10 sm:px-10">
        <div className="nx-enter-rise w-full max-w-[420px]">{children}</div>
      </main>

      <footer className="relative px-6 pb-8 sm:px-10 sm:pb-10">
        <p className="text-xs text-slate-600">&copy; {new Date().getFullYear()} NexSales</p>
      </footer>
    </div>
  )
}
