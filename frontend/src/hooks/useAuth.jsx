import { createContext, useContext, useState, useEffect } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { auth } from '../firebase/app'
import { isAdminEmail } from '../firebase/settings'

const AuthContext = createContext(null)

// Remembers that this browser last had an admin signed in, so /admin can show a blank
// placeholder instead of a 404 flash while sign-in is restored.
const ADMIN_HINT_KEY = 'portfolio.adminSession'
const readHint = () => { try { return localStorage.getItem(ADMIN_HINT_KEY) === '1' } catch { return false } }
const writeHint = (on) => {
  try { if (on) localStorage.setItem(ADMIN_HINT_KEY, '1'); else localStorage.removeItem(ADMIN_HINT_KEY) } catch { /* storage blocked */ }
}

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [loading, setLoading] = useState(true)
  const [adminHint] = useState(readHint)

  useEffect(() => {
    return onAuthStateChanged(auth, async u => {
      setUser(u)
      // Mirrors isAdmin() in firestore.rules (in the Lientjie-Petsitting repo): a verified email on settings/admins.
      const admin = Boolean(u?.email && u.emailVerified) && await isAdminEmail(u.email)
      writeHint(admin)
      setIsAdmin(admin)
      setLoading(false)
    })
  }, [])

  return (
    <AuthContext.Provider value={{ user, isAdmin, loading, adminHint }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
