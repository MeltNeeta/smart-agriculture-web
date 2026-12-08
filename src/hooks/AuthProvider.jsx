import { useCallback, useMemo, useState } from 'react'
import { AuthContext } from './authContext'
import { AUTH_USERS } from '../data/mockData'

const STORAGE_KEY = 'saw.auth'

function loadUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function persist(user) {
  try {
    if (user) localStorage.setItem(STORAGE_KEY, JSON.stringify(user))
    else localStorage.removeItem(STORAGE_KEY)
  } catch {
    // localStorage tidak tersedia - sesi hanya hidup di memori
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(loadUser)

  // Autentikasi mock: validasi terhadap akun demo di mockData.
  // Siap diganti implementasi backend tanpa mengubah pemanggil.
  const login = useCallback(async (username, password) => {
    await new Promise((r) => setTimeout(r, 300))
    const found = AUTH_USERS.find(
      (u) =>
        u.username.toLowerCase() === String(username).trim().toLowerCase() &&
        u.password === password,
    )
    if (!found) {
      return { ok: false, message: 'Username atau password salah' }
    }
    const session = { username: found.username, name: found.name, role: found.role }
    setUser(session)
    persist(session)
    return { ok: true }
  }, [])

  const logout = useCallback(() => {
    setUser(null)
    persist(null)
  }, [])

  const value = useMemo(
    () => ({
      user,
      login,
      logout,
      hasControl: user?.role === 'ADMIN',
    }),
    [user, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
