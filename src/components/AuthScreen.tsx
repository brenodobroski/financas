import { FormEvent, useState } from 'react'
import { Wallet, LogIn, UserPlus } from 'lucide-react'
import { supabase } from '../data/supabase'

export function AuthScreen() {
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!supabase) return
    setLoading(true)
    setError(null)
    setMessage(null)

    try {
      if (mode === 'login') {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password })
        if (err) throw err
      } else {
        const { error: err } = await supabase.auth.signUp({ email, password })
        if (err) throw err
        setMessage('Conta criada! Verifique seu e-mail para confirmar (se a confirmação estiver ativada no Supabase).')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao autenticar.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#123524] px-4 py-10">
      <div className="w-full max-w-sm rounded-[32px] bg-white p-7 shadow-[0_24px_60px_rgba(0,0,0,0.28)]">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#d4f97a] text-[#123524] shadow-sm">
            <Wallet className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-bold text-[#123524]">Finanças 2027</h1>
          <p className="mt-1 text-sm text-[#5f7b67]">
            {mode === 'login' ? 'Entre para acessar suas finanças' : 'Crie sua conta isolada'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#3f5f4b]">E-mail</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@exemplo.com"
              className="w-full rounded-2xl border border-[#e0e8df] bg-[#f7faf6] px-4 py-3 text-sm text-[#123524] outline-none focus:border-[#123524] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#3f5f4b]">Senha</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-2xl border border-[#e0e8df] bg-[#f7faf6] px-4 py-3 text-sm text-[#123524] outline-none focus:border-[#123524] focus:bg-white"
            />
          </div>

          {error && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}
          {message && (
            <div className="rounded-2xl border border-[#b9e169] bg-[#eef9d5] px-3.5 py-2.5 text-xs font-medium text-[#123524]">
              {message}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#123524] px-4 py-3.5 text-sm font-bold text-[#d4f97a] transition hover:bg-[#194731] disabled:opacity-60 cursor-pointer"
          >
            {mode === 'login' ? <LogIn className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
            {loading ? 'Aguarde...' : mode === 'login' ? 'Entrar' : 'Criar conta'}
          </button>
        </form>

        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'login' ? 'signup' : 'login')
              setError(null)
              setMessage(null)
            }}
            className="text-xs font-semibold text-[#123524] hover:underline cursor-pointer"
          >
            {mode === 'login' ? 'Não tem conta? Cadastre-se' : 'Já tem conta? Entrar'}
          </button>
        </div>
      </div>
    </div>
  )
}
