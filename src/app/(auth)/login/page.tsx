'use client'

import { useState, useEffect, useRef, Suspense } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, AlertCircle, Eye, EyeOff, ArrowLeft, Plus, WifiOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { loginSchema, type LoginFormData } from '@/lib/validations/auth.schema'
import { signIn } from './actions'
import {
  getRecentProfiles,
  saveProfile,
  removeProfile,
  getInitials,
  type RecentProfile,
} from '@/lib/utils/recent-profiles'

type Mode = 'profiles' | 'profile-password' | 'full-form'

function LoginPageContent() {
  const [profiles, setProfiles] = useState<RecentProfile[]>([])
  const [mode, setMode] = useState<Mode>('full-form')
  const [selected, setSelected] = useState<string | null>(null)
  const [profilePwd, setProfilePwd] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [capsLock, setCapsLock] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const [isOfflineError, setIsOfflineError] = useState(false)
  const router = useRouter()
  const searchParams = useSearchParams()
  const passwordRef = useRef<HTMLInputElement>(null)

  // Redirect recovery links that land here to the correct reset page
  useEffect(() => {
    const code = searchParams.get('code')
    const type = searchParams.get('type')
    if (code && type === 'recovery') {
      router.replace(`/redefinir-senha?code=${code}`)
    }
  }, [searchParams, router])

  useEffect(() => {
    const saved = getRecentProfiles()
    if (saved.length > 0) {
      setProfiles(saved)
      setMode('profiles')
    }
  }, [])

  useEffect(() => {
    if (mode === 'profile-password') {
      setTimeout(() => passwordRef.current?.focus(), 60)
    }
  }, [mode])

  function handleProfileSelect(username: string) {
    setSelected(username)
    setProfilePwd('')
    setServerError(null)
    setIsOfflineError(false)
    setShowPassword(false)
    setMode('profile-password')
  }

  async function handleProfileLogin(e: React.FormEvent) {
    e.preventDefault()
    if (!selected || !profilePwd || isSubmitting) return
    setIsSubmitting(true)
    setServerError(null)
    try {
      saveProfile(selected)
      const result = await signIn(selected, profilePwd)
      if (result?.error) {
        if (!result.offline) removeProfile(selected)
        setIsOfflineError(result.offline ?? false)
        setServerError(result.error)
      }
    } catch (err: unknown) {
      // Next.js redirect() throws NEXT_REDIRECT — login succeeded, keep the profile
      if (err instanceof Error && (err as { digest?: string }).digest?.startsWith('NEXT_REDIRECT')) {
        throw err
      }
      removeProfile(selected)
    } finally {
      setIsSubmitting(false)
    }
  }

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting: isFormSubmitting },
  } = useForm<LoginFormData>({ resolver: zodResolver(loginSchema) })

  async function onSubmit(data: LoginFormData) {
    setServerError(null)
    try {
      saveProfile(data.username)
      const result = await signIn(data.username, data.password)
      if (result?.error) {
        if (!result.offline) removeProfile(data.username)
        setIsOfflineError(result.offline ?? false)
        setServerError(result.error)
      }
    } catch (err: unknown) {
      // Next.js redirect() throws NEXT_REDIRECT — login succeeded, keep the profile
      if (err instanceof Error && (err as { digest?: string }).digest?.startsWith('NEXT_REDIRECT')) {
        throw err
      }
      removeProfile(data.username)
    }
  }

  /* ── Mode: profile selection ─────────────────────────────────────── */
  if (mode === 'profiles') {
    return (
      <div className="w-full">
        <div className="mb-8">
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-slate-100">
            Quem está acessando?
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">Toque no seu perfil.</p>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {profiles.map((profile, indice) => (
            // Entrada escalonada: os perfis aparecem em cascata, um atrás
            // do outro. É a tela se montando — movimento que conta o que
            // está acontecendo, não enfeite. O atraso sai de --nx-index,
            // em CSS, e `prefers-reduced-motion` desliga tudo.
            <div
              key={profile.username}
              className="nx-enter-fade-up nx-stagger relative group"
              style={{ '--nx-index': indice + 1 } as React.CSSProperties}
            >
              <button
                onClick={() => handleProfileSelect(profile.username)}
                className="w-full flex flex-col items-center gap-2.5 p-3 rounded-2xl transition-colors hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
              >
                <div
                  className="grid h-20 w-20 place-items-center rounded-2xl bg-white/5 text-2xl font-semibold text-slate-300 ring-1 ring-white/10 transition-all duration-200 group-hover:bg-primary/15 group-hover:text-white group-hover:ring-primary/40" 
                >
                  {getInitials(profile.username)}
                </div>
                <p className="text-xs font-medium text-slate-300 truncate w-full text-center leading-tight">
                  {profile.username}
                </p>
              </button>
            </div>
          ))}

          <button
            onClick={() => setMode('full-form')}
            style={{ '--nx-index': profiles.length + 1 } as React.CSSProperties}
            className="nx-enter-fade-up nx-stagger group flex flex-col items-center gap-2.5 p-3 rounded-2xl transition-colors hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          >
            <div className="h-20 w-20 rounded-2xl border-2 border-dashed border-white/15 flex items-center justify-center text-slate-500 transition-all duration-200 group-hover:border-primary/50 group-hover:text-primary">
              <Plus className="h-6 w-6" />
            </div>
            <p className="text-xs text-slate-500">Outra conta</p>
          </button>
        </div>
      </div>
    )
  }

  /* ── Mode: password for selected profile ────────────────────────── */
  if (mode === 'profile-password' && selected) {
    return (
      <div className="w-full">
        <button
          onClick={() => setMode('profiles')}
          className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-700 transition-colors mb-8 -ml-1"
        >
          <ArrowLeft className="h-4 w-4" />
          Trocar perfil
        </button>

        <div className="flex flex-col items-center mb-8">
          <div
            className="grid h-20 w-20 place-items-center rounded-2xl bg-white/5 text-2xl font-semibold text-slate-200 ring-1 ring-white/10" 
          >
            {getInitials(selected)}
          </div>
          <p className="mt-3 text-xl font-semibold text-slate-100">{selected}</p>
          <p className="text-sm text-slate-400 mt-0.5">Digite sua senha para entrar</p>
        </div>

        <form onSubmit={handleProfileLogin} className="space-y-4">
          <div className="relative">
            <Input
              ref={passwordRef}
              type={showPassword ? 'text' : 'password'}
              value={profilePwd}
              onChange={(e) => setProfilePwd(e.target.value)}
              placeholder="Sua senha"
              autoComplete="current-password"
              onKeyUp={(e) => setCapsLock(e.getModifierState('CapsLock'))}
              onKeyDown={(e) => setCapsLock(e.getModifierState('CapsLock'))}
              onBlur={() => setCapsLock(false)}
              className="h-11 border-white/10 bg-slate-900/60 text-slate-100 placeholder:text-slate-500 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:border-primary/60 pr-10"
            />
            <button
              type="button"
              tabIndex={-1}
              aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {capsLock && (
            <p
              role="status"
              className="flex items-center gap-1.5 text-xs font-medium text-amber-400"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden />
              Caps Lock está ligado.
            </p>
          )}

          {serverError && (
            <div className={`flex items-start gap-2 rounded-lg border px-3 py-2.5 text-sm ${isOfflineError ? 'border-amber-500/30 bg-amber-500/10 text-amber-300' : 'border-red-500/30 bg-red-500/10 text-red-300'}`}>
              {isOfflineError
                ? <WifiOff className="h-4 w-4 mt-0.5 shrink-0" />
                : <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />}
              <span>{serverError}</span>
            </div>
          )}

          <Button
            type="submit"
            className="h-11 w-full font-semibold"
            disabled={!profilePwd || isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Entrando...
              </>
            ) : (
              'Entrar'
            )}
          </Button>
        </form>

        <p className="mt-5 text-center">
          <Link href="/esqueceu-senha" className="text-xs text-primary hover:text-primary/80">
            Esqueceu a senha?
          </Link>
        </p>
      </div>
    )
  }

  /* ── Mode: full form ─────────────────────────────────────────────── */
  return (
    <div className="w-full max-w-sm">
      {profiles.length > 0 && (
        <button
          onClick={() => setMode('profiles')}
          className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-700 transition-colors mb-8 -ml-1"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar aos perfis
        </button>
      )}

      <div className="mb-8">
        <h1 className="font-heading text-2xl font-semibold tracking-tight text-slate-100">
          Entrar
        </h1>
        <p className="mt-1.5 text-sm text-slate-400">
          Use seu usuário ou o e-mail cadastrado.
        </p>
      </div>

      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="username" className="text-slate-300 text-sm font-medium">
            Usuário
          </Label>
          <Input
            id="username"
            type="text"
            placeholder="joana ou admin@loja.com"
            // O caixa abre esta tela e digita. Sem isto, ele precisa
            // clicar primeiro — toda manhã, em todo turno.
            autoFocus
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            className="h-11 border-white/10 bg-slate-900/60 text-slate-100 placeholder:text-slate-500 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:border-primary/60"
            {...register('username')}
          />
          {errors.username && (
            <p className="text-red-400 text-xs flex items-center gap-1.5">
              <AlertCircle className="h-3 w-3" />
              {errors.username.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password" className="text-slate-300 text-sm font-medium">
              Senha
            </Label>
            <Link href="/esqueceu-senha" className="text-xs text-primary hover:text-primary/80 font-medium">
              Esqueceu?
            </Link>
          </div>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Sua senha"
              autoComplete="current-password"
              onKeyUp={(e) => setCapsLock(e.getModifierState('CapsLock'))}
              onKeyDown={(e) => setCapsLock(e.getModifierState('CapsLock'))}
              className="h-11 border-white/10 bg-slate-900/60 text-slate-100 placeholder:text-slate-500 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:border-primary/60 pr-10"
              {...register('password')}
            />
            <button
              type="button"
              tabIndex={-1}
              aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {capsLock && (
            <p
              role="status"
              className="flex items-center gap-1.5 text-xs font-medium text-amber-400"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden />
              Caps Lock está ligado.
            </p>
          )}
          {errors.password && (
            <p className="text-red-400 text-xs flex items-center gap-1.5">
              <AlertCircle className="h-3 w-3" />
              {errors.password.message}
            </p>
          )}
        </div>

        {serverError && (
          <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        <Button
          type="submit"
          className="w-full h-11 font-semibold shadow-sm shadow-primary/20 transition-all"
          style={{
            background: 'linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)',
          }}
          disabled={isFormSubmitting}
        >
          {isFormSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Entrando...
            </>
          ) : (
            'Entrar'
          )}
        </Button>
      </form>

    </div>
  )
}

/**
 * Brand lockup shown above the form on narrow screens. Declared at module
 * scope: defining it inside the page component would create a brand-new
 * component type on every render, remounting it and dropping focus.
 */
export default function LoginPage() {
  return (
    <Suspense>
      <LoginPageContent />
    </Suspense>
  )
}
