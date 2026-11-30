import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from './useAuth'
import { useToast } from '../context/ToastContext'
import { signInWithGoogle, signOut, isAdminEmail } from '../firebase'

const SECRET_TAPS = 5
const SECRET_WINDOW_MS = 3000

/*
 * The hidden way into the admin: tap the footer copyright line five times within
 * three seconds. There is no visible admin link anywhere on the public site.
 * Anyone who stumbles on it only gets a Google sign-in, and an account that is
 * not on the admin list is signed straight back out. firestore.rules is what
 * actually keeps everyone else out; this only keeps the door out of sight.
 */
export default function useSecretAdminEntry() {
  const { isAdmin } = useAuth()
  const { addToast } = useToast()
  const navigate = useNavigate()
  const taps = useRef([])
  const [goAdmin, setGoAdmin] = useState(false)

  // Navigate only once the app itself knows this is an admin, so /admin opens the panel, not the 404.
  useEffect(() => {
    if (goAdmin && isAdmin) { setGoAdmin(false); navigate('/admin') }
  }, [goAdmin, isAdmin, navigate])

  return async () => {
    const now = Date.now()
    taps.current = [...taps.current.filter(t => now - t < SECRET_WINDOW_MS), now]
    if (taps.current.length < SECRET_TAPS) return
    taps.current = []
    if (isAdmin) { navigate('/admin'); return }
    try {
      const { user } = await signInWithGoogle()
      if (user.emailVerified && await isAdminEmail(user.email)) {
        setGoAdmin(true)
      } else {
        await signOut()
        addToast({ type: 'info', title: 'That account cannot open this.' })
      }
    } catch (err) {
      if (err?.code !== 'auth/popup-closed-by-user' && err?.code !== 'auth/cancelled-popup-request') {
        addToast({ type: 'error', title: 'Sign-in did not work. Please try again.' })
      }
    }
  }
}
