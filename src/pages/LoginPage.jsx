import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Leaf, Lock, LogIn, User } from 'lucide-react'
import { Button } from '../components/common/Button'
import { useAuth } from '../hooks/authContext'

const INPUT_CLASS =
  'w-full rounded-lg border border-gray-200 bg-white px-3 py-2 pl-9 text-sm text-forest placeholder:text-gray-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100'

export function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to="/" replace />

  const handleSubmit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const result = await login(username, password)
    setBusy(false)
    if (result.ok) {
      navigate('/', { replace: true })
    } else {
      setError(result.message)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-lg shadow-brand-200">
            <Leaf size={24} />
          </span>
          <h1 className="mt-4 text-xl font-bold text-forest">Smart Agriculture</h1>
          <p className="mt-1 text-sm text-ink-soft">
            Masuk untuk membuka dashboard hidroponik & irigasi
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm"
        >
          <div className="space-y-4">
            <div>
              <label
                htmlFor="username"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-soft"
              >
                Username
              </label>
              <div className="relative">
                <User
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  id="username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin"
                  className={INPUT_CLASS}
                  required
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-soft"
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={INPUT_CLASS}
                  required
                />
              </div>
            </div>

            {error && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-danger">
                {error}
              </p>
            )}

            <Button type="submit" variant="primary" className="w-full" disabled={busy} icon={LogIn}>
              {busy ? 'Memeriksa...' : 'Masuk'}
            </Button>
          </div>

          <div className="mt-5 rounded-lg bg-surface px-3 py-2.5 text-[11px] leading-relaxed text-ink-soft">
            <span className="font-bold text-forest">Akun demo (simulasi):</span>
            <br />
            <code className="font-semibold">admin / admin123</code> - kontrol penuh (ADMIN)
            <br />
            <code className="font-semibold">viewer / viewer123</code> - hanya lihat (VIEWER)
          </div>
        </form>

        <p className="mt-4 text-center text-[11px] text-ink-soft">
          Autentikasi mock frontend - bukan keamanan produksi. Data tetap simulasi (DEMO).
        </p>
      </div>
    </div>
  )
}
